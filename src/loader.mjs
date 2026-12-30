import {
  lstatSync,
  readdirSync,
  readFileSync,
  realpathSync,
  statSync,
} from "node:fs";
import path from "node:path";

import {
  ALLOWED_ATTACHMENT_EXTENSIONS,
  DORA_TEMPLATE_CODES,
  MAX_ARCHIVE_BYTES,
  MAX_ARCHIVE_ENTRIES,
  MAX_ARCHIVE_UNCOMPRESSED_BYTES,
  MAX_SINGLE_FILE_BYTES,
  MAX_WALK_DEPTH,
  OFFICIAL_EBA_DORA_4_0_EXTENDS_URI,
} from "./constants.mjs";
import { isPathInsideRoot, resolveSafeWorkspacePath } from "./security.mjs";
import {
  decodeUtf8WithDiagnostics,
  extractRawCsvFirstLine,
  parseCsvText,
} from "./utils.mjs";
import {
  createAttachmentZipBudget,
  inspectAttachmentZipBytes,
  readZipEntries,
} from "./zip.mjs";

const TEMPLATE_CODE_LOOKUP = new Map(
  DORA_TEMPLATE_CODES.map((code) => [
    code.toUpperCase().replaceAll(".", "_"),
    code,
  ])
);

const TEMPLATE_CODE_PATTERN =
  /^b[_-]?(?<major>\d{2})[._-](?<minor>\d{2})\.csv$/iu;
const IGNORED_WALK_DIRS = new Set([".git", "node_modules"]);

const matchTemplateCodeFromFileName = (fileName) => {
  const match = fileName.match(TEMPLATE_CODE_PATTERN);
  const { major, minor } = match?.groups ?? {};

  if (!major || !minor) {
    return null;
  }

  return TEMPLATE_CODE_LOOKUP.get(`B_${major}_${minor}`.toUpperCase()) ?? null;
};

const isOsArtifactPath = (normalizedPath) => {
  const segments = normalizedPath.split("/").filter(Boolean);

  for (const segment of segments) {
    const lower = segment.toLowerCase();

    if (
      segment === "__MACOSX" ||
      lower === ".ds_store" ||
      lower === "thumbs.db" ||
      segment.startsWith("._")
    ) {
      return true;
    }
  }

  return false;
};

const isValidReportPackageJson = (text) => {
  try {
    const parsed = JSON.parse(text);

    return (
      typeof parsed?.documentInfo?.documentType === "string" &&
      parsed.documentInfo.documentType.includes("report-package")
    );
  } catch {
    return false;
  }
};

const sanitizeLoaderDisplay = (raw, maxLen = 180) => {
  const cleaned = String(raw ?? "")
    .replaceAll(/[\u0000-\u001F\u007F]/gu, " ")
    .replaceAll(/\s+/gu, " ")
    .trim();

  return cleaned.length > maxLen
    ? `${cleaned.slice(0, maxLen - 3)}...`
    : cleaned;
};

const isPlainJsonObject = (value) =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const classifyInvalidExtendsUri = (uri) => {
  const display = sanitizeLoaderDisplay(uri);
  const trimmed = uri.trim();

  if (trimmed === OFFICIAL_EBA_DORA_4_0_EXTENDS_URI) {
    return { kind: "extends_whitespace", value: display };
  }

  if (/\/dora\/3\.5(?:\/|$)/iu.test(trimmed)) {
    return { kind: "extends_legacy_3_5", value: display };
  }

  if (/\/dora\/4\.2(?:\/|$)/iu.test(trimmed)) {
    return { kind: "extends_unapplied_4_2", value: display };
  }

  if (/\/dora\/4\.[34](?:\/|$)/iu.test(trimmed)) {
    return { kind: "extends_nonexistent_4_3_4_4", value: display };
  }

  if (/^https:\/\/www\.eba\.europa\.eu\//iu.test(trimmed)) {
    return { kind: "extends_https_protocol", value: display };
  }

  return { kind: "extends_invalid_uri", value: display };
};

const inspectReportJson = (text) => {
  let parsed;

  try {
    parsed = JSON.parse(text);
  } catch {
    return { issues: [{ kind: "invalid_json" }], valid: false };
  }

  if (!isPlainJsonObject(parsed)) {
    return { issues: [{ kind: "invalid_structure" }], valid: false };
  }

  const docInfo = Object.hasOwn(parsed, "documentInfo")
    ? parsed.documentInfo
    : undefined;

  if (!isPlainJsonObject(docInfo)) {
    return { issues: [{ kind: "invalid_document_info" }], valid: false };
  }

  const issues = [];
  const docType = Object.hasOwn(docInfo, "documentType")
    ? docInfo.documentType
    : undefined;

  if (typeof docType !== "string" || !docType.includes("xbrl-csv")) {
    issues.push({ kind: "invalid_document_type" });
  }

  const extendsValue = Object.hasOwn(docInfo, "extends")
    ? docInfo.extends
    : undefined;

  if (!Array.isArray(extendsValue) || extendsValue.length === 0) {
    issues.push({ kind: "extends_missing_or_empty" });
  } else if (extendsValue.length > 1) {
    issues.push({ count: extendsValue.length, kind: "extends_multiple" });
  } else {
    const soleEntry = extendsValue[0];

    if (typeof soleEntry !== "string" || soleEntry.length === 0) {
      issues.push({ kind: "extends_non_string" });
    } else if (soleEntry !== OFFICIAL_EBA_DORA_4_0_EXTENDS_URI) {
      issues.push(classifyInvalidExtendsUri(soleEntry));
    }
  }

  return { issues, valid: issues.length === 0 };
};

const normalizeColumnHeader = (header) => {
  const collapsed = header.trim().replaceAll(/\s+/gu, " ");

  return /^c\d{4}$/iu.test(collapsed) ? collapsed.toLowerCase() : collapsed;
};

const matrixToTable = (
  code,
  filePath,
  fileName,
  matrix,
  csvStructuralErrors
) => {
  const headerRow = matrix[0] ?? [];
  const rawHeaders = [...headerRow];
  const columns = headerRow.map(normalizeColumnHeader);
  const rows = [];

  for (let rowIndex = 1; rowIndex < matrix.length; rowIndex += 1) {
    const rawCells = matrix[rowIndex] ?? [];

    if (!rawCells.some((cell) => cell.trim().length > 0)) {
      continue;
    }

    if (
      csvStructuralErrors &&
      headerRow.length > 0 &&
      rawCells.length !== headerRow.length
    ) {
      csvStructuralErrors.push({
        actualColumns: rawCells.length,
        expectedColumns: headerRow.length,
        filePath,
        kind: "ragged_row",
        rowNumber: rowIndex + 1,
      });
    }

    const values = Object.create(null);
    const rawValues = Object.create(null);

    for (const [colIndex, colName] of columns.entries()) {
      if (colName.length === 0) {
        continue;
      }

      const rawCell = rawCells[colIndex] ?? "";
      const cellValue = rawCell.trim();
      const existingValue = Object.hasOwn(values, colName)
        ? values[colName]
        : undefined;

      if (
        existingValue === undefined ||
        (existingValue.length === 0 && cellValue.length > 0)
      ) {
        values[colName] = cellValue;
        rawValues[colName] = rawCell;
      }
    }

    rows.push({
      rawValues,
      rowNumber: rowIndex + 1,
      values,
    });
  }

  return {
    code,
    columns,
    fileName,
    filePath,
    rawHeaders,
    rows,
  };
};

const parseParametersRows = (matrix, filePath, csvStructuralErrors) => {
  const parameters = Object.create(null);
  const rawParameters = Object.create(null);
  const parameterRows = Object.create(null);
  const duplicateParameters = [];
  const seenTrimmedKeys = new Map();
  const headerLength = matrix[0]?.length ?? 0;

  for (let rowIndex = 0; rowIndex < matrix.length; rowIndex += 1) {
    const row = matrix[rowIndex] ?? [];

    if (
      csvStructuralErrors &&
      rowIndex > 0 &&
      headerLength > 0 &&
      row.length !== headerLength
    ) {
      csvStructuralErrors.push({
        actualColumns: row.length,
        expectedColumns: headerLength,
        filePath,
        kind: "ragged_row",
        rowNumber: rowIndex + 1,
      });
    }

    const rawKey = row[0] ?? "";
    const trimmedKey = rawKey.trim();
    const rawValue = row[1] ?? "";
    const value = rawValue.trim();

    if (
      trimmedKey.length === 0 ||
      (rowIndex === 0 && trimmedKey.toLowerCase() === "name")
    ) {
      continue;
    }

    const firstRowNumber = seenTrimmedKeys.get(trimmedKey);

    if (firstRowNumber === undefined) {
      seenTrimmedKeys.set(trimmedKey, rowIndex + 1);
    } else {
      duplicateParameters.push({
        firstRowNumber,
        key: trimmedKey,
        rowNumber: rowIndex + 1,
      });
    }

    if (!Object.hasOwn(parameters, rawKey)) {
      parameters[rawKey] = value;
      rawParameters[rawKey] = rawValue;
      parameterRows[rawKey] = rowIndex + 1;
    }
  }

  return { duplicateParameters, parameterRows, parameters, rawParameters };
};

const parseFilingIndicatorRows = (matrix, filePath) => {
  if (matrix.length === 0) {
    return { filePath, rawHeaders: [], rows: [] };
  }

  const rawHeaders = [...(matrix[0] ?? [])];
  const hasHeader =
    (rawHeaders[0] ?? "").trim().toLowerCase().includes("template") ||
    (rawHeaders[1] ?? "").trim().toLowerCase().includes("reported");
  const startIndex = hasHeader ? 1 : 0;
  const rows = [];

  for (let rowIndex = startIndex; rowIndex < matrix.length; rowIndex += 1) {
    const row = matrix[rowIndex] ?? [];

    if (!row.some((cell) => cell.trim().length > 0)) {
      continue;
    }

    const templateId = row[0] ?? "";
    const reported = row[1] ?? "";

    rows.push({
      rawColumnCount: row.length,
      reported,
      rowNumber: rowIndex + 1,
      templateId,
    });
  }

  return { filePath, rawHeaders, rows };
};

const recordEncodingIfNeeded = (
  state,
  filePath,
  decoded,
  semicolonDelimiter = false
) => {
  if (
    decoded.hasUtf8Bom ||
    decoded.invalidUtf8 ||
    decoded.hasReplacementChar ||
    semicolonDelimiter
  ) {
    state.encodingIssues.push({
      filePath,
      hasReplacementChar: decoded.hasReplacementChar,
      hasUtf8Bom: decoded.hasUtf8Bom,
      invalidUtf8: decoded.invalidUtf8,
      semicolonDelimiter,
    });
  }
};

const isCanonicalReportsFolder = (segments, sourceKind) => {
  if (sourceKind === "zip") {
    return segments.length === 3 && segments[1] === "reports";
  }

  return (
    (segments.length === 2 && segments[0] === "reports") ||
    (segments.length === 3 && segments[1] === "reports")
  );
};

const isCanonicalMetaInfFolder = (segments, sourceKind) => {
  if (sourceKind === "zip") {
    return segments.length === 3 && segments[1] === "META-INF";
  }

  return (
    (segments.length === 2 && segments[0] === "META-INF") ||
    (segments.length === 3 && segments[1] === "META-INF")
  );
};

const isNestedNonCanonicalPath = (segments, sourceKind) =>
  sourceKind === "zip" ? segments.length > 3 : segments.length > 3;

const getMetadataPathCanonicalRank = (
  expectedDir,
  expectedFile,
  normalizedPath
) => {
  const segments = normalizedPath.split("/").filter(Boolean);

  if (
    segments.length === 3 &&
    segments[1] === expectedDir &&
    segments[2] === expectedFile
  ) {
    return 3;
  }

  if (
    segments.length === 2 &&
    segments[0] === expectedDir &&
    segments[1] === expectedFile
  ) {
    return 2;
  }

  if (
    segments.length === 3 &&
    segments[1]?.toLowerCase() === expectedDir.toLowerCase() &&
    segments[2]?.toLowerCase() === expectedFile.toLowerCase()
  ) {
    return 1;
  }

  return 0;
};

const getTablePathCanonicalRank = (code, normalizedPath) => {
  const canonical = `${code.toLowerCase()}.csv`;
  const segments = normalizedPath.split("/").filter(Boolean);
  const baseName = segments.at(-1) ?? normalizedPath;

  if (baseName !== canonical) {
    return 0;
  }

  if (
    segments.length === 3 &&
    segments[1] === "reports" &&
    segments[2] === canonical
  ) {
    return 3;
  }

  if (
    segments.length === 2 &&
    segments[0] === "reports" &&
    segments[1] === canonical
  ) {
    return 2;
  }

  return 1;
};

const recordSeenKeyPath = (state, key, normalizedPath) => {
  const existing = state.seenEntryPathsByKey.get(key);

  if (existing) {
    existing.push(normalizedPath);
  } else {
    state.seenEntryPathsByKey.set(key, [normalizedPath]);
  }
};

const shouldReplaceMetadataEntry = (state, key, candidateRank) => {
  const existingRank = state.metadataRankByKey.get(key);

  if (existingRank === undefined || candidateRank > existingRank) {
    state.metadataRankByKey.set(key, candidateRank);

    return true;
  }

  return false;
};

const shouldReplaceTableEntry = (state, code, candidatePath) => {
  const existing = Object.hasOwn(state.tables, code)
    ? state.tables[code]
    : undefined;

  if (!existing) {
    return true;
  }

  return (
    getTablePathCanonicalRank(code, candidatePath) >
    getTablePathCanonicalRank(code, existing.filePath)
  );
};

const ALLOWED_TOP_LEVEL_PACKAGE_DIRS = new Set([
  "META-INF",
  "attachments",
  "reports",
]);

const resolvePackageTopDirIndex = (entries) => {
  const distinctRoots = new Set();
  let hasWrappedCanonical = false;
  let hasTopLevelCanonical = false;

  for (const entry of entries) {
    const normalized = entry.rawPath.replaceAll("\\", "/").replace(/^\/+/u, "");

    if (isOsArtifactPath(normalized)) {
      continue;
    }

    const isDir = Boolean(entry.isDirectory) || normalized.endsWith("/");
    const segments = normalized.split("/").filter(Boolean);

    if (segments.length === 0) {
      continue;
    }

    const isFolderAtRoot = segments.length >= 2 || isDir;

    if (isFolderAtRoot && segments[0]) {
      distinctRoots.add(segments[0]);
    }

    const firstLower = (segments[0] ?? "").toLowerCase();

    if (
      isFolderAtRoot &&
      (firstLower === "meta-inf" ||
        firstLower === "reports" ||
        firstLower === "attachments")
    ) {
      hasTopLevelCanonical = true;
    }

    const secondLower = (segments[1] ?? "").toLowerCase();

    if (
      (segments.length >= 3 || (isDir && segments.length >= 2)) &&
      (secondLower === "meta-inf" || secondLower === "reports")
    ) {
      hasWrappedCanonical = true;
    }
  }

  if (distinctRoots.size === 1 && hasWrappedCanonical) {
    return 1;
  }

  return hasTopLevelCanonical ? 0 : 1;
};

const ingestAttachmentOrTopDir = ({
  bytes,
  isDirectory,
  normalizedPath,
  rawPath,
  segments,
  state,
  topDirIndex,
}) => {
  if (segments.length <= topDirIndex) {
    return false;
  }

  const topDir = segments[topDirIndex] ?? "";
  const topDirIsFolder =
    segments.length >= topDirIndex + 2 ||
    isDirectory ||
    normalizedPath.endsWith("/");

  if (!topDirIsFolder) {
    return false;
  }

  if (topDir === "attachments") {
    if (
      segments.length === topDirIndex + 1 &&
      (isDirectory || normalizedPath.endsWith("/"))
    ) {
      return true;
    }

    if (
      isDirectory ||
      normalizedPath.endsWith("/") ||
      segments.length > topDirIndex + 2
    ) {
      state.attachmentIssues.push({
        kind: "nested_directory",
        path: normalizedPath,
      });

      return true;
    }

    const fileName = segments[topDirIndex + 1] ?? "";

    if (
      rawPath.includes("\\") ||
      fileName.startsWith(".") ||
      fileName.trim().length === 0 ||
      /[\u0000-\u001F\u007F]/u.test(fileName)
    ) {
      state.attachmentIssues.push({
        kind: "dotfile_or_invalid_name",
        path: normalizedPath,
      });

      return true;
    }

    const lastDot = fileName.lastIndexOf(".");

    if (lastDot <= 0 || lastDot === fileName.length - 1) {
      state.attachmentIssues.push({
        detail: "(no extension)",
        kind: "disallowed_extension",
        path: normalizedPath,
      });

      return true;
    }

    const ext = fileName.slice(lastDot).toLowerCase();

    if (!ALLOWED_ATTACHMENT_EXTENSIONS.has(ext)) {
      state.attachmentIssues.push({
        detail: ext,
        kind: "disallowed_extension",
        path: normalizedPath,
      });

      return true;
    }

    if (ext === ".zip" && bytes) {
      state.attachmentIssues.push(
        ...inspectAttachmentZipBytes(
          bytes,
          normalizedPath,
          state.attachmentZipBudget
        )
      );
    }

    return true;
  }

  if (!ALLOWED_TOP_LEVEL_PACKAGE_DIRS.has(topDir)) {
    const prefix = topDirIndex > 0 ? `${segments[0]}/` : "";
    const dirKey = `${prefix}${topDir}/`;

    if (!state.disallowedTopLevelDirs.has(dirKey)) {
      state.disallowedTopLevelDirs.add(dirKey);
      state.attachmentIssues.push({
        detail: topDir,
        kind: "disallowed_top_level_dir",
        path: dirKey,
      });
    }

    if (topDir.toLowerCase() === "attachments") {
      return true;
    }
  }

  return false;
};

const ingestEntry = (entry, state, sourceKind, topDirIndex) => {
  const { bytes, isDirectory, rawPath } = entry;

  if (rawPath.includes("\\")) {
    state.backslashesFound = true;
  }

  const normalizedPath = rawPath.replaceAll("\\", "/").replace(/^\/+/u, "");

  if (isOsArtifactPath(normalizedPath)) {
    state.osArtifacts.push(rawPath);

    return;
  }

  const segments = normalizedPath.split("/").filter(Boolean);

  if (segments.length > 1 && segments[0]) {
    state.rootFolderSet.add(segments[0]);
  } else if (
    segments.length === 1 &&
    !isDirectory &&
    !normalizedPath.endsWith("/")
  ) {
    state.rootFolderSet.add("");
  }

  if (
    ingestAttachmentOrTopDir({
      bytes,
      isDirectory,
      normalizedPath,
      rawPath,
      segments,
      state,
      topDirIndex,
    })
  ) {
    return;
  }

  if (isDirectory || normalizedPath.endsWith("/")) {
    return;
  }

  const seenCount = state.seenRawPathCounts.get(normalizedPath) ?? 0;
  state.seenRawPathCounts.set(normalizedPath, seenCount + 1);

  const fileName = segments.at(-1) ?? normalizedPath;
  const parentDirLower = segments.at(-2)?.toLowerCase() ?? "";
  const lowerFile = fileName.toLowerCase();
  const inCanonicalReports = isCanonicalReportsFolder(segments, sourceKind);
  const inAnyReports = segments.length >= 2 && parentDirLower === "reports";

  if (parentDirLower === "meta-inf" && lowerFile === "reportpackage.json") {
    recordSeenKeyPath(state, "reportPackage.json", normalizedPath);

    if (
      isNestedNonCanonicalPath(segments, sourceKind) ||
      !isCanonicalMetaInfFolder(segments, sourceKind)
    ) {
      state.nonCanonicalPaths.push(normalizedPath);
    }

    if (fileName !== "reportPackage.json") {
      state.filenameIssues.push({
        actualName: fileName,
        expectedName: "reportPackage.json",
        filePath: normalizedPath,
        reason: `Manifest file "${fileName}" must use exact casing "reportPackage.json" inside META-INF/.`,
      });
    }

    const decoded = decodeUtf8WithDiagnostics(bytes);
    recordEncodingIfNeeded(state, normalizedPath, decoded, false);

    const rank = getMetadataPathCanonicalRank(
      "META-INF",
      "reportPackage.json",
      normalizedPath
    );

    if (shouldReplaceMetadataEntry(state, "reportPackage.json", rank)) {
      state.hasReportPackageJson = true;
      state.reportPackageJsonPath = normalizedPath;
      state.reportPackageJsonValid = isValidReportPackageJson(decoded.text);
    }

    return;
  }

  if (parentDirLower === "reports" && lowerFile === "report.json") {
    recordSeenKeyPath(state, "report.json", normalizedPath);

    if (isNestedNonCanonicalPath(segments, sourceKind) || !inCanonicalReports) {
      state.nonCanonicalPaths.push(normalizedPath);
    }

    if (fileName !== "report.json") {
      state.filenameIssues.push({
        actualName: fileName,
        expectedName: "report.json",
        filePath: normalizedPath,
        reason: `Report descriptor "${fileName}" must use exact lowercase filename "report.json" inside reports/.`,
      });
    }

    const decoded = decodeUtf8WithDiagnostics(bytes);
    recordEncodingIfNeeded(state, normalizedPath, decoded, false);

    const rank = getMetadataPathCanonicalRank(
      "reports",
      "report.json",
      normalizedPath
    );

    if (shouldReplaceMetadataEntry(state, "report.json", rank)) {
      const inspected = inspectReportJson(decoded.text);
      state.hasReportJson = true;
      state.reportJsonPath = normalizedPath;
      state.reportJsonValid = inspected.valid;
      state.reportJsonIssues = inspected.issues;
    }

    return;
  }

  if (lowerFile === "footnotes.csv") {
    recordSeenKeyPath(state, "FootNotes.csv", normalizedPath);

    if (isNestedNonCanonicalPath(segments, sourceKind) || !inCanonicalReports) {
      state.nonCanonicalPaths.push(normalizedPath);
    }

    const decoded = decodeUtf8WithDiagnostics(bytes);
    const parsedCsv = parseCsvText(decoded.text, { trimCells: false });
    recordEncodingIfNeeded(
      state,
      normalizedPath,
      decoded,
      parsedCsv.delimiter === ";"
    );

    if (fileName !== "FootNotes.csv") {
      state.filenameIssues.push({
        actualName: fileName,
        expectedName: "FootNotes.csv",
        filePath: normalizedPath,
        reason: `Footnotes file "${fileName}" must use exact casing "FootNotes.csv" inside reports/.`,
      });
    }

    const rank = getMetadataPathCanonicalRank(
      "reports",
      "FootNotes.csv",
      normalizedPath
    );

    if (shouldReplaceMetadataEntry(state, "FootNotes.csv", rank)) {
      if (parsedCsv.unclosedQuote) {
        state.csvStructuralErrors.push({
          filePath: normalizedPath,
          kind: "unclosed_quote",
          rowNumber: parsedCsv.rows.length || 1,
        });
      }

      state.hasFootNotesCsv = true;
      state.footNotesCsvPath = normalizedPath;
    }

    return;
  }

  if (lowerFile === "parameters.csv") {
    recordSeenKeyPath(state, "parameters.csv", normalizedPath);

    if (isNestedNonCanonicalPath(segments, sourceKind) || !inCanonicalReports) {
      state.nonCanonicalPaths.push(normalizedPath);
    }

    const decoded = decodeUtf8WithDiagnostics(bytes);
    const parsedCsv = parseCsvText(decoded.text, { trimCells: false });
    recordEncodingIfNeeded(
      state,
      normalizedPath,
      decoded,
      parsedCsv.delimiter === ";"
    );

    if (fileName !== "parameters.csv") {
      state.filenameIssues.push({
        actualName: fileName,
        expectedName: "parameters.csv",
        filePath: normalizedPath,
        reason: `Parameters file "${fileName}" must use exact lowercase filename "parameters.csv".`,
      });
    }

    const rank = getMetadataPathCanonicalRank(
      "reports",
      "parameters.csv",
      normalizedPath
    );

    if (shouldReplaceMetadataEntry(state, "parameters.csv", rank)) {
      if (parsedCsv.unclosedQuote) {
        state.csvStructuralErrors.push({
          filePath: normalizedPath,
          kind: "unclosed_quote",
          rowNumber: parsedCsv.rows.length || 1,
        });
      }

      const { duplicateParameters, parameterRows, parameters, rawParameters } =
        parseParametersRows(
          parsedCsv.rows,
          normalizedPath,
          state.csvStructuralErrors
        );
      state.duplicateParameters = duplicateParameters;
      state.hasParametersCsv = true;
      state.parametersPath = normalizedPath;
      state.parametersRawHeaderLine = extractRawCsvFirstLine(
        decoded.text,
        decoded.hasUtf8Bom
      );
      state.parameters = parameters;
      state.rawParameters = rawParameters;
      state.parameterRows = parameterRows;
    }

    return;
  }

  if (lowerFile === "filingindicators.csv") {
    recordSeenKeyPath(state, "FilingIndicators.csv", normalizedPath);

    if (isNestedNonCanonicalPath(segments, sourceKind) || !inCanonicalReports) {
      state.nonCanonicalPaths.push(normalizedPath);
    }

    const decoded = decodeUtf8WithDiagnostics(bytes);
    const parsedCsv = parseCsvText(decoded.text, { trimCells: false });
    recordEncodingIfNeeded(
      state,
      normalizedPath,
      decoded,
      parsedCsv.delimiter === ";"
    );

    if (fileName !== "FilingIndicators.csv") {
      state.filenameIssues.push({
        actualName: fileName,
        expectedName: "FilingIndicators.csv",
        filePath: normalizedPath,
        reason: `Filing indicators file "${fileName}" must use exact casing "FilingIndicators.csv".`,
      });
    }

    const rank = getMetadataPathCanonicalRank(
      "reports",
      "FilingIndicators.csv",
      normalizedPath
    );

    if (shouldReplaceMetadataEntry(state, "FilingIndicators.csv", rank)) {
      if (parsedCsv.unclosedQuote) {
        state.csvStructuralErrors.push({
          filePath: normalizedPath,
          kind: "unclosed_quote",
          rowNumber: parsedCsv.rows.length || 1,
        });
      }

      state.hasFilingIndicators = true;
      state.filingIndicatorsPath = normalizedPath;
      state.filingIndicators = parseFilingIndicatorRows(
        parsedCsv.rows,
        normalizedPath
      );
    }

    return;
  }

  if (lowerFile.endsWith(".csv")) {
    const decoded = decodeUtf8WithDiagnostics(bytes);
    const parsedCsv = parseCsvText(decoded.text, { trimCells: false });
    recordEncodingIfNeeded(
      state,
      normalizedPath,
      decoded,
      parsedCsv.delimiter === ";"
    );

    const code = matchTemplateCodeFromFileName(fileName);

    if (code) {
      recordSeenKeyPath(state, code, normalizedPath);
      const expectedName = `${code.toLowerCase()}.csv`;

      if (fileName !== expectedName) {
        state.filenameIssues.push({
          actualName: fileName,
          expectedName,
          filePath: normalizedPath,
          reason: `Template CSV "${fileName}" must use exact lowercase EBA filename "${expectedName}".`,
        });
      }

      if (isNestedNonCanonicalPath(segments, sourceKind)) {
        state.nonCanonicalPaths.push(normalizedPath);
      } else if (!inCanonicalReports) {
        state.filenameIssues.push({
          actualName: fileName,
          expectedName: `reports/${expectedName}`,
          filePath: normalizedPath,
          reason: `Template CSV "${normalizedPath}" must be placed inside the "reports/" directory.`,
        });
      }

      if (shouldReplaceTableEntry(state, code, normalizedPath)) {
        if (parsedCsv.unclosedQuote) {
          state.csvStructuralErrors.push({
            filePath: normalizedPath,
            kind: "unclosed_quote",
            rowNumber: parsedCsv.rows.length || 1,
          });
        }

        state.tables[code] = matrixToTable(
          code,
          normalizedPath,
          fileName,
          parsedCsv.rows,
          state.csvStructuralErrors
        );
      }

      return;
    }

    if (inAnyReports) {
      state.filenameIssues.push({
        actualName: fileName,
        expectedName: "b_01.01.csv..b_99.01.csv",
        filePath: normalizedPath,
        reason: `Unexpected or invalid CSV filename "${fileName}" inside reports/. Expected b_01.01.csv through b_99.01.csv, parameters.csv, or FilingIndicators.csv.`,
      });

      return;
    }
  }

  state.unrecognizedFiles.push(normalizedPath);
};

export const parsePackageFromEntries = (
  entries,
  {
    archiveByteLength,
    packageName,
    sourceKind,
    targetRelativePath = packageName,
  }
) => {
  const state = {
    attachmentIssues: [],
    attachmentZipBudget: createAttachmentZipBudget(),
    backslashesFound: false,
    csvStructuralErrors: [],
    disallowedTopLevelDirs: new Set(),
    duplicateParameters: [],
    encodingIssues: [],
    filenameIssues: [],
    filingIndicators: null,
    filingIndicatorsPath: null,
    footNotesCsvPath: null,
    hasFilingIndicators: false,
    hasFootNotesCsv: false,
    hasParametersCsv: false,
    hasReportJson: false,
    hasReportPackageJson: false,
    metadataRankByKey: new Map(),
    nonCanonicalPaths: [],
    osArtifacts: [],
    parameterRows: Object.create(null),
    parameters: Object.create(null),
    parametersPath: null,
    parametersRawHeaderLine: undefined,
    rawParameters: Object.create(null),
    reportJsonIssues: [],
    reportJsonPath: null,
    reportJsonValid: false,
    reportPackageJsonPath: null,
    reportPackageJsonValid: false,
    rootFolderSet: new Set(),
    seenEntryPathsByKey: new Map(),
    seenRawPathCounts: new Map(),
    tables: Object.create(null),
    unrecognizedFiles: [],
  };

  const topDirIndex = resolvePackageTopDirIndex(entries);

  for (const entry of entries) {
    ingestEntry(entry, state, sourceKind, topDirIndex);
  }

  const duplicateEntries = [];
  const reportedDuplicatePaths = new Set();

  for (const [key, paths] of state.seenEntryPathsByKey.entries()) {
    if (paths.length > 1) {
      duplicateEntries.push({ key, paths });

      for (const itemPath of paths) {
        reportedDuplicatePaths.add(itemPath);
      }
    }
  }

  for (const [entryPath, count] of state.seenRawPathCounts.entries()) {
    if (count > 1 && !reportedDuplicatePaths.has(entryPath)) {
      duplicateEntries.push({
        key: entryPath,
        paths: Array.from({ length: count }, () => entryPath),
      });
    }
  }

  const rootFolders = [...state.rootFolderSet].sort((a, b) =>
    a.localeCompare(b)
  );
  const stem = path.posix.basename(packageName).replace(/\.zip$/iu, "");
  const rootFolderMatchesStem =
    sourceKind !== "zip"
      ? true
      : rootFolders.length === 1 &&
        rootFolders[0] !== "" &&
        rootFolders[0] === stem;

  return {
    encodingIssues: state.encodingIssues,
    filenameIssues: state.filenameIssues,
    filingIndicators: state.filingIndicators,
    manifest: {
      ...(typeof archiveByteLength === "number" ? { archiveByteLength } : {}),
      archiveName: packageName,
      ...(state.attachmentIssues.length > 0
        ? { attachmentIssues: state.attachmentIssues }
        : {}),
      backslashesFound: state.backslashesFound,
      csvStructuralErrors: state.csvStructuralErrors,
      duplicateEntries,
      ...(state.duplicateParameters.length > 0
        ? { duplicateParameters: state.duplicateParameters }
        : {}),
      filingIndicatorsPath: state.filingIndicatorsPath,
      ...(state.footNotesCsvPath
        ? { footNotesCsvPath: state.footNotesCsvPath }
        : {}),
      hasFilingIndicators: state.hasFilingIndicators,
      ...(state.hasFootNotesCsv ? { hasFootNotesCsv: true } : {}),
      hasParametersCsv: state.hasParametersCsv,
      hasReportJson: state.hasReportJson,
      hasReportPackageJson: state.hasReportPackageJson,
      nonCanonicalPaths: state.nonCanonicalPaths,
      osArtifacts: state.osArtifacts,
      parametersPath: state.parametersPath,
      ...(state.parametersRawHeaderLine === undefined
        ? {}
        : { parametersRawHeaderLine: state.parametersRawHeaderLine }),
      rawEntryPaths: entries.map((item) => item.rawPath),
      ...(state.reportJsonIssues.length > 0
        ? { reportJsonIssues: state.reportJsonIssues }
        : {}),
      reportJsonPath: state.reportJsonPath,
      reportJsonValid: state.reportJsonValid,
      reportPackageJsonPath: state.reportPackageJsonPath,
      reportPackageJsonValid: state.reportPackageJsonValid,
      rootFolderMatchesStem,
      rootFolders,
      sourceKind,
    },
    packageName,
    parameterRows: state.parameterRows,
    parameters: state.parameters,
    rawParameters: state.rawParameters,
    tables: state.tables,
    targetRelativePath,
    unrecognizedFiles: state.unrecognizedFiles,
  };
};

export const parseZipPackageBytes = (
  bytes,
  archiveName,
  targetRelativePath
) => {
  if (bytes.byteLength > MAX_ARCHIVE_BYTES) {
    throw new Error(
      `ZIP archive "${archiveName}" exceeds maximum size limit of ${Math.round(MAX_ARCHIVE_BYTES / (1024 * 1024))} MB.`
    );
  }

  const entries = readZipEntries(bytes);

  return parsePackageFromEntries(entries, {
    archiveByteLength: bytes.byteLength,
    packageName: path.basename(archiveName),
    sourceKind: "zip",
    targetRelativePath: targetRelativePath ?? path.basename(archiveName),
  });
};

const walkDirectoryEntries = (rootDir, realWorkspaceRoot) => {
  const entries = [];
  let totalBytes = 0;

  const visit = (currentDir, depth) => {
    if (depth > MAX_WALK_DEPTH) {
      throw new Error(
        `Directory depth exceeded maximum limit (${MAX_WALK_DEPTH}) while scanning report package.`
      );
    }

    const dirEntries = readdirSync(currentDir, { withFileTypes: true }).sort(
      (a, b) => a.name.localeCompare(b.name)
    );

    for (const dirent of dirEntries) {
      if (IGNORED_WALK_DIRS.has(dirent.name)) {
        continue;
      }

      const fullPath = path.join(currentDir, dirent.name);
      const lstat = lstatSync(fullPath);

      if (lstat.isSymbolicLink()) {
        const realLinkTarget = realpathSync(fullPath);

        if (!isPathInsideRoot(realWorkspaceRoot, realLinkTarget)) {
          throw new Error(
            `Security error: symlink "${dirent.name}" escapes the workspace root.`
          );
        }
      }

      const relPath = path
        .relative(rootDir, fullPath)
        .split(path.sep)
        .join("/");

      if (lstat.isDirectory()) {
        entries.push({
          bytes: new Uint8Array(0),
          isDirectory: true,
          rawPath: `${relPath}/`,
        });

        if (dirent.name === "__MACOSX") {
          continue;
        }

        visit(fullPath, depth + 1);
        continue;
      }

      if (!lstat.isFile()) {
        continue;
      }

      if (entries.length >= MAX_ARCHIVE_ENTRIES) {
        throw new Error(
          `Directory exceeds maximum entry limit of ${MAX_ARCHIVE_ENTRIES} files.`
        );
      }

      if (lstat.size > MAX_SINGLE_FILE_BYTES) {
        throw new Error(
          `File "${relPath}" exceeds maximum single-file size limit of ${Math.round(MAX_SINGLE_FILE_BYTES / (1024 * 1024))} MB.`
        );
      }

      totalBytes += lstat.size;

      if (totalBytes > MAX_ARCHIVE_UNCOMPRESSED_BYTES) {
        throw new Error(
          `Directory exceeds maximum total size limit of ${Math.round(MAX_ARCHIVE_UNCOMPRESSED_BYTES / (1024 * 1024))} MB.`
        );
      }

      const buf = readFileSync(fullPath);

      entries.push({
        bytes: new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength),
        isDirectory: false,
        rawPath: relPath,
      });
    }
  };

  visit(rootDir, 0);

  return entries;
};

const hasPackageIndicators = (dirPath) => {
  const items = readdirSync(dirPath, { withFileTypes: true });
  const lowerNames = new Set(items.map((item) => item.name.toLowerCase()));

  if (lowerNames.has("meta-inf") || lowerNames.has("reports")) {
    return true;
  }

  return items.some(
    (item) => item.isFile() && item.name.toLowerCase().endsWith(".csv")
  );
};

export const loadDoraPackage = (workspaceRoot, rawTargetPath) => {
  const safeTarget = resolveSafeWorkspacePath(workspaceRoot, rawTargetPath, {
    label: "path",
    mustExist: true,
  });
  const targetStat = statSync(safeTarget.absolutePath);

  if (targetStat.isFile()) {
    if (!safeTarget.absolutePath.toLowerCase().endsWith(".zip")) {
      throw new Error(
        `Unsupported file "${safeTarget.relativePath}". Provide an EBA DORA RoI xBRL-CSV .zip archive or an extracted report package directory.`
      );
    }

    if (targetStat.size > MAX_ARCHIVE_BYTES) {
      throw new Error(
        `ZIP archive "${safeTarget.relativePath}" exceeds maximum size limit of ${Math.round(MAX_ARCHIVE_BYTES / (1024 * 1024))} MB.`
      );
    }

    const bytes = readFileSync(safeTarget.absolutePath);

    return {
      packageData: parseZipPackageBytes(
        bytes,
        path.basename(safeTarget.absolutePath),
        safeTarget.relativePath
      ),
      realRoot: safeTarget.realRoot,
      resolvedPath: safeTarget.relativePath,
    };
  }

  if (!targetStat.isDirectory()) {
    throw new Error(
      `Target path "${safeTarget.relativePath}" is neither a .zip file nor a directory.`
    );
  }

  if (!hasPackageIndicators(safeTarget.absolutePath)) {
    const topItems = readdirSync(safeTarget.absolutePath, {
      withFileTypes: true,
    });
    const zipCandidates = topItems
      .filter(
        (item) => item.isFile() && item.name.toLowerCase().endsWith(".zip")
      )
      .sort((a, b) => a.name.localeCompare(b.name));

    if (zipCandidates.length === 1) {
      const zipFile = zipCandidates[0];
      const zipRel = safeTarget.relativePath
        ? `${safeTarget.relativePath}/${zipFile.name}`
        : zipFile.name;
      const safeZip = resolveSafeWorkspacePath(safeTarget.realRoot, zipRel, {
        label: "path",
        mustExist: true,
      });
      const bytes = readFileSync(safeZip.absolutePath);

      return {
        packageData: parseZipPackageBytes(
          bytes,
          zipFile.name,
          safeZip.relativePath
        ),
        realRoot: safeTarget.realRoot,
        resolvedPath: safeZip.relativePath,
      };
    }
  }

  const entries = walkDirectoryEntries(
    safeTarget.absolutePath,
    safeTarget.realRoot
  );
  const displayName = safeTarget.relativePath || ".";

  return {
    packageData: parsePackageFromEntries(entries, {
      packageName: displayName,
      sourceKind: "directory",
      targetRelativePath: displayName,
    }),
    realRoot: safeTarget.realRoot,
    resolvedPath: displayName,
  };
};
