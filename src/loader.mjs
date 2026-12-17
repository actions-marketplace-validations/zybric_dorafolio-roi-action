import {
  lstatSync,
  readdirSync,
  readFileSync,
  realpathSync,
  statSync,
} from "node:fs";
import path from "node:path";

import {
  DORA_TEMPLATE_CODES,
  MAX_ARCHIVE_BYTES,
  MAX_ARCHIVE_ENTRIES,
  MAX_ARCHIVE_UNCOMPRESSED_BYTES,
  MAX_SINGLE_FILE_BYTES,
  MAX_WALK_DEPTH,
} from "./constants.mjs";
import { isPathInsideRoot, resolveSafeWorkspacePath } from "./security.mjs";
import { decodeUtf8WithDiagnostics, parseCsvText } from "./utils.mjs";
import { readZipEntries } from "./zip.mjs";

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

const isValidReportJson = (text) => {
  try {
    const parsed = JSON.parse(text);

    return (
      typeof parsed?.documentInfo?.documentType === "string" &&
      parsed.documentInfo.documentType.includes("xbrl-csv")
    );
  } catch {
    return false;
  }
};

const matrixToTable = (code, filePath, fileName, matrix) => {
  const headerRow = matrix[0] ?? [];
  const columns = headerRow.map((h) => h.trim().replaceAll(/\s+/gu, " "));
  const rows = [];

  for (let rowIndex = 1; rowIndex < matrix.length; rowIndex += 1) {
    const rawCells = matrix[rowIndex] ?? [];

    if (!rawCells.some((cell) => cell.trim().length > 0)) {
      continue;
    }

    const values = {};

    for (const [colIndex, colName] of columns.entries()) {
      if (colName.length > 0) {
        values[colName] = (rawCells[colIndex] ?? "").trim();
      }
    }

    rows.push({
      rowNumber: rowIndex + 1,
      values,
    });
  }

  return {
    code,
    columns,
    fileName,
    filePath,
    rows,
  };
};

const parseParametersRows = (matrix) => {
  const parameters = {};
  const parameterRows = {};

  for (let rowIndex = 0; rowIndex < matrix.length; rowIndex += 1) {
    const row = matrix[rowIndex] ?? [];
    const key = (row[0] ?? "").trim();
    const value = (row[1] ?? "").trim();

    if (key.length === 0 || (rowIndex === 0 && key.toLowerCase() === "name")) {
      continue;
    }

    parameters[key] = value;
    parameterRows[key] = rowIndex + 1;
  }

  return { parameterRows, parameters };
};

const parseFilingIndicatorRows = (matrix, filePath) => {
  if (matrix.length === 0) {
    return { filePath, rawHeaders: [], rows: [] };
  }

  const rawHeaders = (matrix[0] ?? []).map((item) => item.trim());
  const hasHeader =
    (rawHeaders[0] ?? "").toLowerCase().includes("template") ||
    (rawHeaders[1] ?? "").toLowerCase().includes("reported");
  const startIndex = hasHeader ? 1 : 0;
  const rows = [];

  for (let rowIndex = startIndex; rowIndex < matrix.length; rowIndex += 1) {
    const row = matrix[rowIndex] ?? [];
    const templateId = (row[0] ?? "").trim();
    const reported = (row[1] ?? "").trim();

    if (templateId.length === 0 && reported.length === 0) {
      continue;
    }

    rows.push({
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

const isInReportsFolder = (segments) =>
  segments.length >= 2 && segments.at(-2)?.toLowerCase() === "reports";

const ingestEntry = (entry, state) => {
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

  if (isDirectory || normalizedPath.endsWith("/")) {
    return;
  }

  const lowerPath = normalizedPath.toLowerCase();
  const fileName = segments.at(-1) ?? normalizedPath;
  const lowerFile = fileName.toLowerCase();
  const inReports = isInReportsFolder(segments);

  if (lowerPath.endsWith("meta-inf/reportpackage.json")) {
    const decoded = decodeUtf8WithDiagnostics(bytes);
    recordEncodingIfNeeded(state, normalizedPath, decoded, false);
    state.hasReportPackageJson = true;
    state.reportPackageJsonPath = normalizedPath;
    state.reportPackageJsonValid = isValidReportPackageJson(decoded.text);

    return;
  }

  if (lowerPath.endsWith("reports/report.json")) {
    const decoded = decodeUtf8WithDiagnostics(bytes);
    recordEncodingIfNeeded(state, normalizedPath, decoded, false);
    state.hasReportJson = true;
    state.reportJsonPath = normalizedPath;
    state.reportJsonValid = isValidReportJson(decoded.text);

    return;
  }

  if (
    lowerPath.endsWith("reports/parameters.csv") ||
    lowerFile === "parameters.csv"
  ) {
    const decoded = decodeUtf8WithDiagnostics(bytes);
    const parsedCsv = parseCsvText(decoded.text);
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

    const { parameterRows, parameters } = parseParametersRows(parsedCsv.rows);
    state.hasParametersCsv = true;
    state.parametersPath = normalizedPath;
    state.parameters = parameters;
    state.parameterRows = parameterRows;

    return;
  }

  if (
    lowerPath.endsWith("reports/filingindicators.csv") ||
    lowerFile === "filingindicators.csv"
  ) {
    const decoded = decodeUtf8WithDiagnostics(bytes);
    const parsedCsv = parseCsvText(decoded.text);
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

    state.hasFilingIndicators = true;
    state.filingIndicatorsPath = normalizedPath;
    state.filingIndicators = parseFilingIndicatorRows(
      parsedCsv.rows,
      normalizedPath
    );

    return;
  }

  if (lowerFile.endsWith(".csv")) {
    const decoded = decodeUtf8WithDiagnostics(bytes);
    const parsedCsv = parseCsvText(decoded.text);
    recordEncodingIfNeeded(
      state,
      normalizedPath,
      decoded,
      parsedCsv.delimiter === ";"
    );

    const code = matchTemplateCodeFromFileName(fileName);

    if (code) {
      const expectedName = `${code.toLowerCase()}.csv`;

      if (fileName !== expectedName) {
        state.filenameIssues.push({
          actualName: fileName,
          expectedName,
          filePath: normalizedPath,
          reason: `Template CSV "${fileName}" must use exact lowercase EBA filename "${expectedName}".`,
        });
      }

      if (!inReports) {
        state.filenameIssues.push({
          actualName: fileName,
          expectedName: `reports/${expectedName}`,
          filePath: normalizedPath,
          reason: `Template CSV "${normalizedPath}" must be placed inside the "reports/" directory.`,
        });
      }

      state.tables[code] = matrixToTable(
        code,
        normalizedPath,
        fileName,
        parsedCsv.rows
      );

      return;
    }

    if (inReports) {
      state.filenameIssues.push({
        actualName: fileName,
        expectedName: "b_01.01.csv..b_99.01.csv",
        filePath: normalizedPath,
        reason: `Unexpected or invalid CSV filename "${fileName}" inside reports/. Expected b_01.01.csv through b_99.01.csv, parameters.csv, or FilingIndicators.csv.`,
      });
    }
  }

  state.unrecognizedFiles.push(normalizedPath);
};

export const parsePackageFromEntries = (
  entries,
  { packageName, sourceKind, targetRelativePath = packageName }
) => {
  const state = {
    backslashesFound: false,
    encodingIssues: [],
    filenameIssues: [],
    filingIndicators: null,
    filingIndicatorsPath: null,
    hasFilingIndicators: false,
    hasParametersCsv: false,
    hasReportJson: false,
    hasReportPackageJson: false,
    osArtifacts: [],
    parameterRows: {},
    parameters: {},
    parametersPath: null,
    reportJsonPath: null,
    reportJsonValid: false,
    reportPackageJsonPath: null,
    reportPackageJsonValid: false,
    rootFolderSet: new Set(),
    tables: {},
    unrecognizedFiles: [],
  };

  for (const entry of entries) {
    ingestEntry(entry, state);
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
      archiveName: packageName,
      backslashesFound: state.backslashesFound,
      filingIndicatorsPath: state.filingIndicatorsPath,
      hasFilingIndicators: state.hasFilingIndicators,
      hasParametersCsv: state.hasParametersCsv,
      hasReportJson: state.hasReportJson,
      hasReportPackageJson: state.hasReportPackageJson,
      osArtifacts: state.osArtifacts,
      parametersPath: state.parametersPath,
      rawEntryPaths: entries.map((item) => item.rawPath),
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
        if (dirent.name === "__MACOSX") {
          entries.push({
            bytes: new Uint8Array(0),
            isDirectory: true,
            rawPath: `${relPath}/`,
          });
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
