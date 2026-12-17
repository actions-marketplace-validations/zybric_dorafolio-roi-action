import {
  DORA_TEMPLATE_CODE_SET,
  DORA_TEMPLATE_CODES,
  ISO_COUNTRY_CODES,
  ISO_CURRENCY_CODES,
  PRIMARY_KEY_COLUMNS,
} from "./constants.mjs";
import {
  evaluateGleifDrift,
  isValidLeiChecksum,
  isValidLeiSyntax,
  normalizeLei,
} from "./lei.mjs";
import { isStrictIsoDate } from "./utils.mjs";

const ENTITY_ID_PARAM_PATTERN = /^rs:(?<lei>[A-Z0-9]{20})\.(?:IND|CON)$/u;
const PLAIN_NUMBER_PATTERN = /^-?\d+(?:\.\d+)?$/u;
const PLAIN_INTEGER_PATTERN = /^-?\d+$/u;
const LEI_TYPE_INDICATORS = new Set(["", "LEI", "EBA_QCO:QX2000"]);

const readCell = (values, candidates) => {
  for (const key of candidates) {
    const direct = values[key];

    if (direct !== undefined) {
      return direct.trim();
    }

    const lowerTarget = key.toLowerCase();

    for (const [colName, cellValue] of Object.entries(values)) {
      if (colName.toLowerCase() === lowerTarget) {
        return cellValue.trim();
      }
    }
  }

  return "";
};

const hasColumn = (table, colName) =>
  table.columns.some((col) => col.toLowerCase() === colName.toLowerCase());

const isTruthyDataStorageFlag = (raw) => {
  const lower = String(raw ?? "")
    .trim()
    .toLowerCase();

  return (
    lower === "true" ||
    lower === "yes" ||
    lower === "y" ||
    lower === "1" ||
    lower === "eba_bt:x28"
  );
};

const isBooleanToken = (raw) => {
  const lower = String(raw ?? "")
    .trim()
    .toLowerCase();

  return (
    lower === "true" ||
    lower === "false" ||
    lower === "yes" ||
    lower === "no" ||
    lower === "eba_bt:x28" ||
    lower === "eba_bt:x29"
  );
};

const isLeiIdType = (rawType) => {
  const upper = String(rawType ?? "")
    .trim()
    .toUpperCase();

  return LEI_TYPE_INDICATORS.has(upper) || upper.includes("LEI");
};

const pushDiag = (acc, item) => {
  acc.diagnostics.push({
    column: item.column ?? null,
    filePath: item.filePath ?? null,
    guidance: item.guidance,
    id: `${item.ruleCode}-${item.template}-${item.rowNumber ?? 0}-${acc.diagnostics.length + 1}`,
    message: item.message,
    rowNumber: item.rowNumber ?? null,
    ruleCode: item.ruleCode,
    severity: item.severity,
    template: item.template,
  });
};

const validatePackageStructure = (pkg, acc) => {
  const { manifest } = pkg;
  let has103Error = false;

  if (!manifest.hasReportPackageJson || !manifest.reportPackageJsonValid) {
    has103Error = true;
    pushDiag(acc, {
      column: "META-INF/reportPackage.json",
      filePath: manifest.reportPackageJsonPath ?? "META-INF/reportPackage.json",
      guidance:
        'Include a valid META-INF/reportPackage.json manifest with documentInfo.documentType set to "https://xbrl.org/report-package/2023".',
      message: manifest.hasReportPackageJson
        ? "META-INF/reportPackage.json is malformed or missing a valid XBRL Report Package 1.0 documentType URI."
        : "Missing required META-INF/reportPackage.json manifest inside the report package.",
      ruleCode: "Error 103",
      severity: "blocking",
      template: "Package Root",
    });
  }

  if (!manifest.hasReportJson || !manifest.reportJsonValid) {
    has103Error = true;
    pushDiag(acc, {
      column: "reports/report.json",
      filePath: manifest.reportJsonPath ?? "reports/report.json",
      guidance:
        'Include a valid reports/report.json descriptor with documentInfo.documentType set to "https://xbrl.org/2021/xbrl-csv" and the EBA DORA 4.0 extends URI.',
      message: manifest.hasReportJson
        ? "reports/report.json is invalid JSON or lacks a valid xBRL-CSV documentType declaration."
        : "Missing required reports/report.json taxonomy descriptor inside reports/.",
      ruleCode: "Error 103",
      severity: "blocking",
      template: "Package Root",
    });
  }

  if (manifest.osArtifacts.length > 0) {
    has103Error = true;
    pushDiag(acc, {
      column: "OS Artifacts",
      filePath: manifest.osArtifacts[0],
      guidance:
        "Remove stray OS artifacts (.DS_Store, __MACOSX/, Thumbs.db) before packaging the DORA RoI submission.",
      message: `Found ${manifest.osArtifacts.length} stray OS artifact(s) (${manifest.osArtifacts.slice(0, 3).join(", ")}) that trigger EBA Error 103 rejections.`,
      ruleCode: "Error 103",
      severity: "blocking",
      template: "Package Root",
    });
  }

  if (manifest.sourceKind === "zip") {
    if (manifest.backslashesFound) {
      has103Error = true;
      pushDiag(acc, {
        column: "ZIP Paths",
        filePath: manifest.archiveName,
        guidance:
          "Repackage the ZIP archive using POSIX forward slashes (/) instead of Windows backslashes (\\).",
        message:
          "ZIP archive contains Windows backslash (\\) path separators, violating the XBRL Report Package 1.0 container specification.",
        ruleCode: "Error 103",
        severity: "blocking",
        template: "Package Root",
      });
    }

    if (!manifest.rootFolderMatchesStem) {
      has103Error = true;
      const expectedStem = (manifest.archiveName ?? "").replace(/\.zip$/iu, "");
      pushDiag(acc, {
        column: "ZIP Root Folder",
        filePath: manifest.archiveName,
        guidance: `Wrap META-INF/ and reports/ inside exactly one top-level directory named "${expectedStem}/" matching the .zip filename stem.`,
        message:
          manifest.rootFolders.length === 1 && manifest.rootFolders[0] === ""
            ? "ZIP entries sit at archive root instead of inside a single top-level directory matching the archive stem."
            : `ZIP top-level folder(s) [${manifest.rootFolders.join(", ") || "none"}] do not match the archive filename stem "${expectedStem}".`,
        ruleCode: "Error 103",
        severity: "blocking",
        template: "Package Root",
      });
    }
  }

  if (!has103Error) {
    acc.passedChecks += 1;
  }
};

const validateEncodingAndDelimiters = (pkg, acc) => {
  let has809Error = false;

  for (const issue of pkg.encodingIssues) {
    if (issue.hasUtf8Bom) {
      has809Error = true;
      pushDiag(acc, {
        column: "UTF-8 BOM",
        filePath: issue.filePath,
        guidance: `Re-save "${issue.filePath}" as UTF-8 without BOM (remove leading 0xEF 0xBB 0xBF bytes).`,
        message: `UTF-8 Byte Order Mark (BOM) detected in "${issue.filePath}". EBA xBRL-CSV requires UTF-8 without BOM.`,
        rowNumber: 1,
        ruleCode: "Error 809",
        severity: "blocking",
        template: issue.filePath,
      });
    }

    if (issue.invalidUtf8 || issue.hasReplacementChar) {
      has809Error = true;
      pushDiag(acc, {
        column: "UTF-8 Encoding",
        filePath: issue.filePath,
        guidance: `Convert "${issue.filePath}" to valid UTF-8 encoding and remove any corrupted/replacement (U+FFFD) characters.`,
        message: issue.invalidUtf8
          ? `Invalid UTF-8 byte sequence detected in "${issue.filePath}".`
          : `Unicode replacement character (U+FFFD) detected in "${issue.filePath}", indicating a corrupted character encoding.`,
        rowNumber: 1,
        ruleCode: "Error 809",
        severity: "blocking",
        template: issue.filePath,
      });
    }

    if (issue.semicolonDelimiter) {
      has809Error = true;
      pushDiag(acc, {
        column: "CSV Delimiter",
        filePath: issue.filePath,
        guidance: `Export "${issue.filePath}" using standard comma (",") delimiters instead of regional Excel semicolons (";").`,
        message: `Semicolon (";") delimiter detected in "${issue.filePath}". EBA xBRL-CSV requires RFC 4180 comma (",") delimiters.`,
        rowNumber: 1,
        ruleCode: "Error 809",
        severity: "blocking",
        template: issue.filePath,
      });
    }
  }

  if (!has809Error) {
    acc.passedChecks += 1;
  }
};

const validateFilenamesAndTablePresence = (pkg, acc) => {
  let has720Error = false;

  for (const issue of pkg.filenameIssues) {
    has720Error = true;
    pushDiag(acc, {
      column: "Filename",
      filePath: issue.filePath,
      guidance: `Rename "${issue.filePath}" to exact lowercase EBA xBRL-CSV filename "${issue.expectedName}".`,
      message: issue.reason,
      ruleCode: "Error 720",
      severity: "blocking",
      template: issue.actualName,
    });
  }

  const declaredCodes = new Set();

  if (pkg.filingIndicators) {
    for (const row of pkg.filingIndicators.rows) {
      const upper = row.templateId.trim().toUpperCase();

      if (DORA_TEMPLATE_CODE_SET.has(upper)) {
        declaredCodes.add(upper);
      }
    }
  }

  for (const code of DORA_TEMPLATE_CODES) {
    if (!pkg.tables[code]) {
      const expectedFile = `reports/${code.toLowerCase()}.csv`;
      const declaredNote = declaredCodes.has(code)
        ? `${code} is declared in FilingIndicators.csv, but `
        : "";
      has720Error = true;
      pushDiag(acc, {
        column: code,
        filePath: expectedFile,
        guidance: `Add "${expectedFile}" as a UTF-8 (no BOM) CSV file containing at least its official header row. Do not set ${code} to reported=false in FilingIndicators.csv (that triggers EBA Error 808).`,
        message: `${declaredNote}required table file "${expectedFile}" is missing from reports/.`,
        ruleCode: "Error 720",
        severity: "blocking",
        template: code,
      });
    }
  }

  if (!has720Error) {
    acc.passedChecks += 1;
  }
};

const validateFilingIndicators = (pkg, acc) => {
  if (!pkg.filingIndicators) {
    pushDiag(acc, {
      column: "reports/FilingIndicators.csv",
      filePath: "reports/FilingIndicators.csv",
      guidance:
        "Add reports/FilingIndicators.csv with headers templateID,reported and declare all 15 ITS (EU) 2024/2956 templates (B_01.01 through B_99.01) as exact lowercase reported=true. Submit empty tables as header-only UTF-8 (no BOM) CSV files.",
      message:
        "Missing reports/FilingIndicators.csv. EBA Error 808 ('All filing indicators have to be sent as true') rejects packages without all 15 templates declared as reported=true.",
      ruleCode: "Error 808",
      severity: "blocking",
      template: "FilingIndicators.csv",
    });

    return 0;
  }

  const filePath =
    pkg.filingIndicators.filePath ?? "reports/FilingIndicators.csv";
  const seenRowByUpperCode = new Map();
  const declaredValidCodes = new Set();
  let has808Error = false;
  let has703Error = false;

  for (const row of pkg.filingIndicators.rows) {
    const rawId = row.templateId.trim();
    const upperCode = rawId.toUpperCase();
    const firstRow = seenRowByUpperCode.get(upperCode);

    if (firstRow !== undefined) {
      has703Error = true;
      pushDiag(acc, {
        column: "templateID",
        filePath,
        guidance: `Remove duplicate templateID row "${rawId}" on line ${row.rowNumber} in reports/FilingIndicators.csv so each template appears exactly once.`,
        message: `Duplicate templateID "${rawId}" on row ${row.rowNumber} in FilingIndicators.csv (first declared on row ${firstRow}).`,
        rowNumber: row.rowNumber,
        ruleCode: "Error 703",
        severity: "blocking",
        template: "FilingIndicators.csv",
      });
      continue;
    }

    seenRowByUpperCode.set(upperCode, row.rowNumber);

    if (!DORA_TEMPLATE_CODE_SET.has(upperCode)) {
      has808Error = true;
      pushDiag(acc, {
        column: "templateID",
        filePath,
        guidance:
          "Use exact uppercase ITS (EU) 2024/2956 template codes from B_01.01 through B_99.01.",
        message: `Unrecognized templateID "${rawId}" in FilingIndicators.csv.`,
        rowNumber: row.rowNumber,
        ruleCode: "Error 808",
        severity: "blocking",
        template: "FilingIndicators.csv",
      });
      continue;
    }

    declaredValidCodes.add(upperCode);

    if (rawId !== upperCode) {
      has808Error = true;
      pushDiag(acc, {
        column: "templateID",
        filePath,
        guidance: `Change templateID "${rawId}" to exact uppercase "${upperCode}" in reports/FilingIndicators.csv.`,
        message: `Template code "${rawId}" in FilingIndicators.csv must use exact uppercase "${upperCode}".`,
        rowNumber: row.rowNumber,
        ruleCode: "Error 808",
        severity: "blocking",
        template: "FilingIndicators.csv",
      });
    }

    const reportedRaw = row.reported.trim();

    if (reportedRaw !== "true") {
      has808Error = true;
      const isFalseFlag = reportedRaw.toLowerCase() === "false";
      pushDiag(acc, {
        column: "reported",
        filePath,
        guidance: isFalseFlag
          ? `Change ${upperCode} to exact lowercase reported=true in reports/FilingIndicators.csv and include a header-only UTF-8 (no BOM) reports/${upperCode.toLowerCase()}.csv file if the table is empty.`
          : `Set the reported column for ${upperCode} to exact lowercase "true" in reports/FilingIndicators.csv (EBA Error 808 rejects "${reportedRaw}").`,
        message: isFalseFlag
          ? `Template ${upperCode} is set to reported=${reportedRaw}. EBA Error 808 ('All filing indicators have to be sent as true') rejects reported=false even for empty tables.`
          : `Template ${upperCode} has invalid reported flag "${reportedRaw}". EBA Error 808 requires exact lowercase "true".`,
        rowNumber: row.rowNumber,
        ruleCode: "Error 808",
        severity: "blocking",
        template: "FilingIndicators.csv",
      });
    }
  }

  const missingTemplates = DORA_TEMPLATE_CODES.filter(
    (code) => !declaredValidCodes.has(code)
  );

  if (missingTemplates.length > 0) {
    has808Error = true;
    pushDiag(acc, {
      column: "templateID",
      filePath,
      guidance:
        "Declare all 15 ITS (EU) 2024/2956 templates (B_01.01 through B_99.01) in reports/FilingIndicators.csv with exact lowercase reported=true, submitting empty tables as header-only UTF-8 (no BOM) CSV files.",
      message: `FilingIndicators.csv omits ${missingTemplates.length} required template declaration(s): ${missingTemplates.join(", ")}.`,
      ruleCode: "Error 808",
      severity: "blocking",
      template: "FilingIndicators.csv",
    });
  }

  if (!has808Error) {
    acc.passedChecks += 1;
  }

  if (!has703Error) {
    acc.passedChecks += 1;
  }

  return declaredValidCodes.size;
};

const validateParameters = (pkg, acc) => {
  const params = pkg.parameters;
  const rows = pkg.parameterRows ?? {};
  const filePath = pkg.manifest.parametersPath ?? "reports/parameters.csv";

  if (!pkg.manifest.hasParametersCsv || Object.keys(params).length === 0) {
    pushDiag(acc, {
      column: "reports/parameters.csv",
      filePath,
      guidance:
        "Include reports/parameters.csv with entityID (rs:<20-CHAR-LEI>.IND or .CON), refPeriod (YYYY-MM-DD), baseCurrency (iso4217:EUR), decimalsInteger (0), and decimalsMonetary (-3).",
      message:
        "Missing or empty reports/parameters.csv required by EBA DPM 4.0.",
      ruleCode: "Error 714",
      severity: "blocking",
      template: "parameters.csv",
    });

    return null;
  }

  let has714Error = false;
  let paramLei = null;

  const entityId = (params.entityID ?? "").trim();
  const entityMatch = entityId.match(ENTITY_ID_PARAM_PATTERN);

  if (!entityMatch?.groups?.lei) {
    has714Error = true;
    pushDiag(acc, {
      column: "entityID",
      filePath,
      guidance:
        "Format entityID strictly as rs:<20-CHAR-LEI>.IND (individual) or rs:<20-CHAR-LEI>.CON (consolidated), e.g. rs:7LTWFZYICNSX8D621K86.IND.",
      message: entityId
        ? `Invalid entityID "${entityId}" in parameters.csv; expected "rs:<20-CHAR-LEI>.IND" or "rs:<20-CHAR-LEI>.CON".`
        : "Missing required entityID parameter in parameters.csv.",
      rowNumber: rows.entityID ?? null,
      ruleCode: "Error 714",
      severity: "blocking",
      template: "parameters.csv",
    });
  } else {
    const leiPart = normalizeLei(entityMatch.groups.lei);

    if (!isValidLeiChecksum(leiPart)) {
      has714Error = true;
      pushDiag(acc, {
        column: "entityID",
        filePath,
        guidance:
          "Verify the 20-character LEI embedded in parameters.csv entityID against ISO 17442 Mod-97-10 check digits.",
        message: `LEI "${leiPart}" in parameters.csv entityID fails ISO 17442 Mod-97-10 checksum verification.`,
        rowNumber: rows.entityID ?? null,
        ruleCode: "VR_2",
        severity: "blocking",
        template: "parameters.csv",
      });
    } else {
      paramLei = leiPart;
    }
  }

  const refPeriod = (params.refPeriod ?? "").trim();

  if (!refPeriod || !isStrictIsoDate(refPeriod)) {
    has714Error = true;
    pushDiag(acc, {
      column: "refPeriod",
      filePath,
      guidance:
        "Set refPeriod in reports/parameters.csv to a valid ISO 8601 calendar date (YYYY-MM-DD), e.g. 2026-12-31.",
      message: refPeriod
        ? `Invalid refPeriod "${refPeriod}" in parameters.csv; expected strict ISO 8601 date YYYY-MM-DD.`
        : "Missing required refPeriod parameter in parameters.csv.",
      rowNumber: rows.refPeriod ?? null,
      ruleCode: "Error 714",
      severity: "blocking",
      template: "parameters.csv",
    });

    if (refPeriod) {
      pushDiag(acc, {
        column: "refPeriod",
        filePath,
        guidance:
          "Replace regional date formats (DD/MM/YYYY or DD.MM.YYYY) with strict ISO 8601 YYYY-MM-DD.",
        message: `Non-ISO date "${refPeriod}" in parameters.csv refPeriod; expected YYYY-MM-DD.`,
        rowNumber: rows.refPeriod ?? null,
        ruleCode: "Error 306",
        severity: "blocking",
        template: "parameters.csv",
      });
    }
  }

  const baseCurrency = (params.baseCurrency ?? "").trim();
  const currencyMatch = baseCurrency.match(/^iso4217:(?<code>[A-Z]{3})$/u);

  if (
    !currencyMatch?.groups?.code ||
    !ISO_CURRENCY_CODES.has(currencyMatch.groups.code)
  ) {
    has714Error = true;
    const stripped = baseCurrency.replace(/^iso4217:/iu, "").toUpperCase();
    const suggested = ISO_CURRENCY_CODES.has(stripped)
      ? `iso4217:${stripped}`
      : "iso4217:EUR";
    pushDiag(acc, {
      column: "baseCurrency",
      filePath,
      guidance: `Set baseCurrency in reports/parameters.csv using the exact "iso4217:" prefix and ISO 4217 code (e.g. "${suggested}").`,
      message: baseCurrency
        ? `Invalid baseCurrency "${baseCurrency}" in parameters.csv; expected exact "iso4217:<ISO-4217>" (e.g. "iso4217:EUR").`
        : "Missing required baseCurrency parameter in parameters.csv.",
      rowNumber: rows.baseCurrency ?? null,
      ruleCode: "Error 714",
      severity: "blocking",
      template: "parameters.csv",
    });
  }

  for (const intParam of ["decimalsInteger", "decimalsMonetary"]) {
    const val = (params[intParam] ?? "").trim();

    if (val.length > 0 && !PLAIN_INTEGER_PATTERN.test(val)) {
      pushDiag(acc, {
        column: intParam,
        filePath,
        guidance: `Provide an unformatted integer for ${intParam} in reports/parameters.csv (e.g. 0 or -3).`,
        message: `Invalid integer value "${val}" for ${intParam} in parameters.csv.`,
        rowNumber: rows[intParam] ?? null,
        ruleCode: "Error 305",
        severity: "blocking",
        template: "parameters.csv",
      });
    }
  }

  if (!has714Error) {
    acc.passedChecks += 1;
  }

  return paramLei;
};

const validateCountryEnumCell = ({
  column,
  filePath,
  raw,
  rowNumber,
  template,
  acc,
}) => {
  if (!raw) {
    return null;
  }

  if (!raw.startsWith("eba_GA:")) {
    const stripped = raw.replace(/^eba_ga:/iu, "").toUpperCase();
    const suggestion = ISO_COUNTRY_CODES.has(stripped)
      ? `eba_GA:${stripped}`
      : "eba_GA:DE";
    pushDiag(acc, {
      column,
      filePath,
      guidance: `Prefix ISO 3166-1 alpha-2 country codes in ${template}.${column} with exact "eba_GA:" (e.g. "${suggestion}").`,
      message: `Unprefixed or improperly cased country enum "${raw}" in ${template}.${column}; EBA DPM 4.0 requires exact "eba_GA:<ISO2>" prefix.`,
      rowNumber,
      ruleCode: "Error 305",
      severity: "blocking",
      template,
    });

    return ISO_COUNTRY_CODES.has(stripped) ? stripped : null;
  }

  const code = raw.slice("eba_GA:".length);

  if (!ISO_COUNTRY_CODES.has(code)) {
    pushDiag(acc, {
      column,
      filePath,
      guidance: `Use a valid uppercase 2-letter ISO 3166-1 alpha-2 country code prefixed with "eba_GA:" (e.g. eba_GA:DE, eba_GA:LU, eba_GA:IE).`,
      message: `Invalid ISO 3166-1 alpha-2 country code "${raw}" in ${template}.${column}.`,
      rowNumber,
      ruleCode: "Error 305",
      severity: "blocking",
      template,
    });

    return null;
  }

  return code;
};

const validateCurrencyEnumCell = ({
  column,
  filePath,
  raw,
  rowNumber,
  template,
  acc,
}) => {
  if (!raw) {
    return;
  }

  if (!raw.startsWith("eba_CU:")) {
    const stripped = raw.replace(/^(?:eba_cu|iso4217):/iu, "").toUpperCase();
    const suggestion = ISO_CURRENCY_CODES.has(stripped)
      ? `eba_CU:${stripped}`
      : "eba_CU:EUR";
    pushDiag(acc, {
      column,
      filePath,
      guidance: `Prefix ISO 4217 currency codes in ${template}.${column} with exact "eba_CU:" (e.g. "${suggestion}").`,
      message: `Unprefixed or improperly prefixed currency enum "${raw}" in ${template}.${column}; EBA DPM 4.0 requires exact "eba_CU:<ISO3>" prefix.`,
      rowNumber,
      ruleCode: "Error 305",
      severity: "blocking",
      template,
    });

    return;
  }

  const code = raw.slice("eba_CU:".length);

  if (!ISO_CURRENCY_CODES.has(code)) {
    pushDiag(acc, {
      column,
      filePath,
      guidance: `Use a valid uppercase 3-letter ISO 4217 currency code prefixed with "eba_CU:" (e.g. eba_CU:EUR, eba_CU:USD).`,
      message: `Invalid ISO 4217 currency code "${raw}" in ${template}.${column}.`,
      rowNumber,
      ruleCode: "Error 305",
      severity: "blocking",
      template,
    });
  }
};

const validatePlainNumericCell = ({
  column,
  filePath,
  raw,
  rowNumber,
  template,
  acc,
}) => {
  if (!raw) {
    return;
  }

  if (!PLAIN_NUMBER_PATTERN.test(raw)) {
    pushDiag(acc, {
      column,
      filePath,
      guidance: `Format numeric value in ${template}.${column} as a plain unformatted number using "." for decimals with no currency symbols or thousands separators (e.g. 420000 or 420000.50).`,
      message: `Formatted or non-numeric value "${raw}" in ${template}.${column}. Remove currency symbols, spaces, and thousands separators.`,
      rowNumber,
      ruleCode: "Error 305",
      severity: "blocking",
      template,
    });
  }
};

const validateDatesNumbersAndEnums = (pkg, acc) => {
  const beforeCount = acc.diagnostics.length;

  const dateColumnSpecs = [
    { columns: ["c0070", "c0080", "c0090"], template: "B_01.02" },
    { columns: ["c0070", "c0080"], template: "B_02.02" },
    { columns: ["c0070"], template: "B_06.01" },
    { columns: ["c0070"], template: "B_07.01" },
  ];

  for (const spec of dateColumnSpecs) {
    const table = pkg.tables[spec.template];

    if (!table || table.rows.length === 0) {
      continue;
    }

    for (const row of table.rows) {
      for (const col of spec.columns) {
        const val = readCell(row.values, [col]);

        if (val.length > 0 && !isStrictIsoDate(val)) {
          pushDiag(acc, {
            column: col,
            filePath: table.filePath,
            guidance: `Format dates in ${spec.template}.${col} as strict ISO 8601 YYYY-MM-DD (never DD/MM/YYYY or DD.MM.YYYY).`,
            message: `Invalid non-ISO date "${val}" in ${spec.template}.${col}; expected YYYY-MM-DD.`,
            rowNumber: row.rowNumber,
            ruleCode: "Error 306",
            severity: "blocking",
            template: spec.template,
          });
        }
      }
    }
  }

  const countryColumnSpecs = [
    { columns: ["c0030"], template: "B_01.01" },
    { columns: ["c0030"], template: "B_01.02" },
    { columns: ["c0040"], template: "B_01.03" },
    { columns: ["c0120", "c0130", "c0150", "c0160"], template: "B_02.02" },
    { columns: ["c0080"], template: "B_05.01" },
  ];

  for (const spec of countryColumnSpecs) {
    const table = pkg.tables[spec.template];

    if (!table || table.rows.length === 0) {
      continue;
    }

    for (const row of table.rows) {
      for (const col of spec.columns) {
        const val = readCell(row.values, [col]);

        if (
          spec.template === "B_02.02" &&
          col === "c0130" &&
          isBooleanToken(val)
        ) {
          continue;
        }

        validateCountryEnumCell({
          acc,
          column: col,
          filePath: table.filePath,
          raw: val,
          rowNumber: row.rowNumber,
          template: spec.template,
        });
      }
    }
  }

  const b0102 = pkg.tables["B_01.02"];

  if (b0102 && b0102.rows.length > 0) {
    const hasC0110 = hasColumn(b0102, "c0110");

    for (const row of b0102.rows) {
      const c0100 = readCell(row.values, ["c0100"]);
      const c0110 = readCell(row.values, ["c0110"]);

      if (hasC0110) {
        validateCurrencyEnumCell({
          acc,
          column: "c0100",
          filePath: b0102.filePath,
          raw: c0100,
          rowNumber: row.rowNumber,
          template: "B_01.02",
        });
        validatePlainNumericCell({
          acc,
          column: "c0110",
          filePath: b0102.filePath,
          raw: c0110,
          rowNumber: row.rowNumber,
          template: "B_01.02",
        });
      } else if (c0100.length > 0) {
        if (
          c0100.startsWith("eba_CU:") ||
          ISO_CURRENCY_CODES.has(c0100.toUpperCase())
        ) {
          validateCurrencyEnumCell({
            acc,
            column: "c0100",
            filePath: b0102.filePath,
            raw: c0100,
            rowNumber: row.rowNumber,
            template: "B_01.02",
          });
        } else {
          validatePlainNumericCell({
            acc,
            column: "c0100",
            filePath: b0102.filePath,
            raw: c0100,
            rowNumber: row.rowNumber,
            template: "B_01.02",
          });
        }
      }
    }
  }

  const b0201 = pkg.tables["B_02.01"];

  if (b0201) {
    for (const row of b0201.rows) {
      validateCurrencyEnumCell({
        acc,
        column: "c0040",
        filePath: b0201.filePath,
        raw: readCell(row.values, ["c0040"]),
        rowNumber: row.rowNumber,
        template: "B_02.01",
      });
      validatePlainNumericCell({
        acc,
        column: "c0050",
        filePath: b0201.filePath,
        raw: readCell(row.values, ["c0050"]),
        rowNumber: row.rowNumber,
        template: "B_02.01",
      });
    }
  }

  const b0202 = pkg.tables["B_02.02"];

  if (b0202) {
    for (const row of b0202.rows) {
      for (const numCol of ["c0100", "c0110"]) {
        validatePlainNumericCell({
          acc,
          column: numCol,
          filePath: b0202.filePath,
          raw: readCell(row.values, [numCol]),
          rowNumber: row.rowNumber,
          template: "B_02.02",
        });
      }
    }
  }

  const b0501 = pkg.tables["B_05.01"];

  if (b0501) {
    for (const row of b0501.rows) {
      validateCurrencyEnumCell({
        acc,
        column: "c0090",
        filePath: b0501.filePath,
        raw: readCell(row.values, ["c0090"]),
        rowNumber: row.rowNumber,
        template: "B_05.01",
      });
      validatePlainNumericCell({
        acc,
        column: "c0100",
        filePath: b0501.filePath,
        raw: readCell(row.values, ["c0100"]),
        rowNumber: row.rowNumber,
        template: "B_05.01",
      });
    }
  }

  const b0601 = pkg.tables["B_06.01"];

  if (b0601) {
    for (const row of b0601.rows) {
      for (const numCol of ["c0080", "c0090"]) {
        validatePlainNumericCell({
          acc,
          column: numCol,
          filePath: b0601.filePath,
          raw: readCell(row.values, [numCol]),
          rowNumber: row.rowNumber,
          template: "B_06.01",
        });
      }
    }
  }

  if (acc.diagnostics.length === beforeCount) {
    acc.passedChecks += 1;
  }
};

const validatePrimaryKeys = (pkg, acc) => {
  let duplicatesFound = 0;

  for (const code of DORA_TEMPLATE_CODES) {
    const table = pkg.tables[code];

    if (!table || table.rows.length === 0) {
      continue;
    }

    let pkColumns = PRIMARY_KEY_COLUMNS[code];

    if (
      code === "B_02.02" &&
      hasColumn(table, "c0050") &&
      hasColumn(table, "c0060")
    ) {
      pkColumns = ["c0010", "c0020", "c0030", "c0050", "c0060"];
    }

    const seenKeys = new Map();

    for (const row of table.rows) {
      const keyParts = pkColumns.map((col) => readCell(row.values, [col]));

      if (keyParts.every((part) => part.length === 0)) {
        continue;
      }

      const compositeKey = keyParts.join("|").toUpperCase();
      const firstRow = seenKeys.get(compositeKey);

      if (firstRow === undefined) {
        seenKeys.set(compositeKey, row.rowNumber);
      } else {
        duplicatesFound += 1;
        pushDiag(acc, {
          column: pkColumns.join(" + "),
          filePath: table.filePath,
          guidance: `Ensure every primary key (${pkColumns.join(", ")}) in ${code} is unique or deduplicate repeated rows.`,
          message: `Duplicate primary key "${keyParts.join(" / ")}" on row ${row.rowNumber} in ${code} (first seen on row ${firstRow}).`,
          rowNumber: row.rowNumber,
          ruleCode: "R805",
          severity: "blocking",
          template: code,
        });
      }
    }
  }

  if (duplicatesFound === 0) {
    acc.passedChecks += 1;
  }
};

const collectKeySet = (table, columnCandidates) => {
  const result = new Set();

  if (!table) {
    return result;
  }

  for (const row of table.rows) {
    const val = readCell(row.values, columnCandidates);

    if (val.length > 0) {
      result.add(val.toUpperCase());
    }
  }

  return result;
};

const validateForeignKeys = (pkg, acc) => {
  const entityKeys = collectKeySet(pkg.tables["B_01.02"], ["c0010"]);

  for (const key of collectKeySet(pkg.tables["B_01.01"], ["c0010"])) {
    entityKeys.add(key);
  }

  const contractKeys = collectKeySet(pkg.tables["B_02.01"], ["c0010"]);
  const providerKeys = collectKeySet(pkg.tables["B_05.01"], ["c0010"]);
  const functionKeys = collectKeySet(pkg.tables["B_06.01"], ["c0010"]);

  const fkChecks = [
    {
      childColumn: "c0020",
      childTemplate: "B_01.03",
      label: "Head Office Entity LEI",
      parentSet: entityKeys,
      parentTemplate: "B_01.02",
    },
    {
      childColumn: "c0010",
      childTemplate: "B_02.02",
      label: "Contractual Arrangement Reference",
      parentSet: contractKeys,
      parentTemplate: "B_02.01",
    },
    {
      childColumn: "c0010",
      childTemplate: "B_02.03",
      label: "Contractual Arrangement Reference",
      parentSet: contractKeys,
      parentTemplate: "B_02.01",
    },
    {
      childColumn: "c0010",
      childTemplate: "B_03.01",
      label: "Contractual Arrangement Reference",
      parentSet: contractKeys,
      parentTemplate: "B_02.01",
    },
    {
      childColumn: "c0020",
      childTemplate: "B_03.01",
      label: "Receiving Entity LEI",
      parentSet: entityKeys,
      parentTemplate: "B_01.02",
    },
    {
      childColumn: "c0010",
      childTemplate: "B_03.02",
      label: "Contractual Arrangement Reference",
      parentSet: contractKeys,
      parentTemplate: "B_02.01",
    },
    {
      childColumn: "c0020",
      childTemplate: "B_03.02",
      label: "ICT Provider Identifier",
      parentSet: providerKeys,
      parentTemplate: "B_05.01",
    },
    {
      childColumn: "c0010",
      childTemplate: "B_03.03",
      label: "Contractual Arrangement Reference",
      parentSet: contractKeys,
      parentTemplate: "B_02.01",
    },
    {
      childColumn: "c0020",
      childTemplate: "B_03.03",
      label: "Intra-Group Provider Entity LEI",
      parentSet: entityKeys,
      parentTemplate: "B_01.02",
    },
    {
      childColumn: "c0010",
      childTemplate: "B_04.01",
      label: "Contractual Arrangement Reference",
      parentSet: contractKeys,
      parentTemplate: "B_02.01",
    },
    {
      childColumn: "c0020",
      childTemplate: "B_04.01",
      label: "Entity Making Use LEI",
      parentSet: entityKeys,
      parentTemplate: "B_01.02",
    },
    {
      childColumn: "c0010",
      childTemplate: "B_05.02",
      label: "Contractual Arrangement Reference",
      parentSet: contractKeys,
      parentTemplate: "B_02.01",
    },
    {
      childColumn: "c0020",
      childTemplate: "B_05.02",
      label: "ICT Provider / Subcontractor Identifier",
      parentSet: providerKeys,
      parentTemplate: "B_05.01",
    },
    {
      childColumn: "c0020",
      childTemplate: "B_06.01",
      label: "Financial Entity LEI",
      parentSet: entityKeys,
      parentTemplate: "B_01.02",
    },
    {
      childColumn: "c0010",
      childTemplate: "B_07.01",
      label: "Contractual Arrangement Reference",
      parentSet: contractKeys,
      parentTemplate: "B_02.01",
    },
    {
      childColumn: "c0020",
      childTemplate: "B_07.01",
      label: "ICT Provider Identifier",
      parentSet: providerKeys,
      parentTemplate: "B_05.01",
    },
  ];

  const b0202 = pkg.tables["B_02.02"];

  if (b0202 && (hasColumn(b0202, "c0040") || hasColumn(b0202, "c0050"))) {
    fkChecks.push(
      {
        childColumn: "c0020",
        childTemplate: "B_02.02",
        label: "Entity Making Use LEI",
        parentSet: entityKeys,
        parentTemplate: "B_01.02",
      },
      {
        childColumn: "c0030",
        childTemplate: "B_02.02",
        label: "ICT Provider Identifier",
        parentSet: providerKeys,
        parentTemplate: "B_05.01",
      }
    );
  }

  let orphanCount = 0;

  for (const check of fkChecks) {
    const childTable = pkg.tables[check.childTemplate];

    if (!childTable || childTable.rows.length === 0) {
      continue;
    }

    for (const row of childTable.rows) {
      const refValue = readCell(row.values, [check.childColumn]);

      if (refValue.length === 0) {
        continue;
      }

      if (!check.parentSet.has(refValue.toUpperCase())) {
        orphanCount += 1;
        pushDiag(acc, {
          column: check.childColumn,
          filePath: childTable.filePath,
          guidance: `Register "${refValue}" in ${check.parentTemplate} or fix the ${check.label} reference in ${check.childTemplate} row ${row.rowNumber}.`,
          message: `Orphan foreign key: ${check.label} "${refValue}" in ${check.childTemplate}.${check.childColumn} does not exist in ${check.parentTemplate}.`,
          rowNumber: row.rowNumber,
          ruleCode: "R807",
          severity: "blocking",
          template: check.childTemplate,
        });
      }
    }
  }

  const b0401 = pkg.tables["B_04.01"];

  if (b0401 && functionKeys.size > 0) {
    for (const row of b0401.rows) {
      const fnRef = readCell(row.values, ["c0030"]);

      if (fnRef.length > 0 && !functionKeys.has(fnRef.toUpperCase())) {
        orphanCount += 1;
        pushDiag(acc, {
          column: "c0030",
          filePath: b0401.filePath,
          guidance: `Register Function ID "${fnRef}" in B_06.01 or correct the reference in B_04.01.`,
          message: `Orphan foreign key: Function ID "${fnRef}" in B_04.01.c0030 does not exist in B_06.01.`,
          rowNumber: row.rowNumber,
          ruleCode: "R807",
          severity: "blocking",
          template: "B_04.01",
        });
      }
    }
  }

  if (b0202 && hasColumn(b0202, "c0050") && functionKeys.size > 0) {
    for (const row of b0202.rows) {
      const fnRef = readCell(row.values, ["c0050"]);

      if (fnRef.length > 0 && !functionKeys.has(fnRef.toUpperCase())) {
        orphanCount += 1;
        pushDiag(acc, {
          column: "c0050",
          filePath: b0202.filePath,
          guidance: `Register Function ID "${fnRef}" in B_06.01 or correct the reference in B_02.02.c0050.`,
          message: `Orphan foreign key: Function ID "${fnRef}" in B_02.02.c0050 does not exist in B_06.01.`,
          rowNumber: row.rowNumber,
          ruleCode: "R807",
          severity: "blocking",
          template: "B_02.02",
        });
      }
    }
  }

  if (orphanCount === 0) {
    acc.passedChecks += 1;
  }
};

const validateConditionalAndSupplyChainRules = (pkg, acc) => {
  let hasConditionalError = false;

  // v8855_m: B_05.01.c0110 Ultimate Parent MUST have its own standalone master row in B_05.01.c0010
  const b0501 = pkg.tables["B_05.01"];

  if (b0501 && b0501.rows.length > 0) {
    const providerMasterKeys = collectKeySet(b0501, ["c0010"]);

    for (const row of b0501.rows) {
      const ultimateParentId = readCell(row.values, ["c0110"]);

      if (
        ultimateParentId.length > 0 &&
        !providerMasterKeys.has(ultimateParentId.toUpperCase())
      ) {
        hasConditionalError = true;
        pushDiag(acc, {
          column: "c0110",
          filePath: b0501.filePath,
          guidance: `Add a standalone master row for Ultimate Parent Undertaking "${ultimateParentId}" in reports/b_05.01.csv (c0010) to satisfy EBA rule v8855_m.`,
          message: `Ultimate Parent Undertaking "${ultimateParentId}" referenced in B_05.01.c0110 (row ${row.rowNumber}) does not have its own standalone master row in B_05.01.c0010.`,
          rowNumber: row.rowNumber,
          ruleCode: "v8855_m",
          severity: "blocking",
          template: "B_05.01",
        });
      }
    }
  }

  // v8872_m: B_02.02.c0140 data storage = Yes requires populated c0150 (storage location) and c0160 (processing location)
  const b0202 = pkg.tables["B_02.02"];

  if (b0202 && b0202.rows.length > 0) {
    for (const row of b0202.rows) {
      const storageFlag = readCell(row.values, ["c0140"]);

      if (!isTruthyDataStorageFlag(storageFlag)) {
        continue;
      }

      const storageLocation = readCell(row.values, ["c0150"]);
      const processingLocation = readCell(row.values, ["c0160"]);
      const contractRef =
        readCell(row.values, ["c0010"]) || `row ${row.rowNumber}`;

      if (storageLocation.length === 0) {
        hasConditionalError = true;
        pushDiag(acc, {
          column: "c0150",
          filePath: b0202.filePath,
          guidance:
            'Populate B_02.02.c0150 (location of data at rest / storage) with an EBA country code (e.g. "eba_GA:DE") whenever data storage is enabled in c0140.',
          message: `Missing required data storage location (c0150) for contract "${contractRef}" where data storage (c0140="${storageFlag}") is Yes.`,
          rowNumber: row.rowNumber,
          ruleCode: "v8872_m",
          severity: "blocking",
          template: "B_02.02",
        });
      }

      if (processingLocation.length === 0) {
        hasConditionalError = true;
        pushDiag(acc, {
          column: "c0160",
          filePath: b0202.filePath,
          guidance:
            'Populate B_02.02.c0160 (location of management / processing of data) with an EBA country code (e.g. "eba_GA:DE") whenever data storage is enabled in c0140.',
          message: `Missing required data management/processing location (c0160) for contract "${contractRef}" where data storage (c0140="${storageFlag}") is Yes.`,
          rowNumber: row.rowNumber,
          ruleCode: "v8872_m",
          severity: "blocking",
          template: "B_02.02",
        });
      }
    }
  }

  // B_05.02 consecutive supply chain rank validation (1..N with zero gaps)
  const b0502 = pkg.tables["B_05.02"];

  if (b0502 && b0502.rows.length > 0) {
    const byContract = new Map();

    for (const row of b0502.rows) {
      const contractRef = readCell(row.values, ["c0010"]) || "__DEFAULT__";
      const rawRank = readCell(row.values, ["c0050"]);
      const parsedRank = PLAIN_INTEGER_PATTERN.test(rawRank)
        ? Number(rawRank)
        : -1;
      const list = byContract.get(contractRef) ?? [];
      list.push({ rank: parsedRank, rawRank, rowNumber: row.rowNumber });
      byContract.set(contractRef, list);
    }

    for (const [contractRef, entries] of byContract.entries()) {
      const sorted = [...entries].sort((a, b) => a.rank - b.rank);

      for (const [idx, item] of sorted.entries()) {
        const expected = idx + 1;

        if (item.rank !== expected) {
          hasConditionalError = true;
          pushDiag(acc, {
            column: "c0050",
            filePath: b0502.filePath,
            guidance:
              "Renumber ICT service supply chain ranks per contract sequentially starting at 1 (1 = direct provider, 2 = first-tier subcontractor, etc.) with zero gaps.",
            message: `Contract "${contractRef}" has non-consecutive supply chain rank "${item.rawRank || "(blank)"}" on row ${item.rowNumber} (expected ${expected}).`,
            rowNumber: item.rowNumber,
            ruleCode: "B_05.02-RANK",
            severity: "blocking",
            template: "B_05.02",
          });
          break;
        }
      }
    }
  }

  if (!hasConditionalError) {
    acc.passedChecks += 1;
  }
};

const stripCountryPrefix = (raw) =>
  String(raw ?? "")
    .trim()
    .replace(/^eba_GA:/iu, "")
    .toUpperCase();

const validateAndExtractLeis = (pkg, paramLei, acc) => {
  const extracted = [];
  let hasLeiError = false;

  if (paramLei) {
    extracted.push({
      country: null,
      filePath: pkg.manifest.parametersPath ?? "reports/parameters.csv",
      legalName: null,
      lei: paramLei,
      rowNumber: pkg.parameterRows?.entityID ?? 2,
      template: "parameters.csv",
    });
  }

  const sources = [
    {
      countryCol: "c0030",
      leiCol: "c0010",
      nameCol: "c0020",
      ruleCode: "VR_2",
      template: "B_01.01",
    },
    {
      countryCol: "c0030",
      leiCol: "c0010",
      nameCol: "c0020",
      ruleCode: "VR_2",
      template: "B_01.02",
    },
    {
      countryCol: "c0030",
      leiCol: "c0060",
      nameCol: "c0020",
      optional: true,
      ruleCode: "VR_2",
      template: "B_01.02",
    },
    {
      countryCol: "c0080",
      leiCol: "c0010",
      nameCol: "c0050",
      ruleCode: "VR_16",
      template: "B_05.01",
      typeCol: "c0020",
    },
    {
      countryCol: "c0080",
      leiCol: "c0110",
      nameCol: "c0050",
      optional: true,
      ruleCode: "VR_16",
      template: "B_05.01",
      typeCol: "c0120",
    },
  ];

  for (const source of sources) {
    const table = pkg.tables[source.template];

    if (!table || table.rows.length === 0) {
      continue;
    }

    for (const row of table.rows) {
      const rawId = readCell(row.values, [source.leiCol]);

      if (rawId.length === 0) {
        continue;
      }

      if (source.typeCol) {
        const rawType = readCell(row.values, [source.typeCol]);

        if (!isLeiIdType(rawType)) {
          continue;
        }
      }

      const normalized = normalizeLei(rawId);

      if (!isValidLeiSyntax(normalized) || !isValidLeiChecksum(normalized)) {
        hasLeiError = true;
        pushDiag(acc, {
          column: source.leiCol,
          filePath: table.filePath,
          guidance:
            source.template === "B_05.01"
              ? `Provide a valid 20-character ISO 17442 LEI passing Mod-97-10 check digits in ${source.template}.${source.leiCol}, or declare an alternative code type (e.g. EUID) in ${source.typeCol}.`
              : `Provide a valid 20-character ISO 17442 LEI passing Mod-97-10 check digits in ${source.template}.${source.leiCol}.`,
          message: `Invalid LEI "${rawId}" in ${source.template}.${source.leiCol} (row ${row.rowNumber}): fails ISO 17442 format or Mod-97-10 checksum verification.`,
          rowNumber: row.rowNumber,
          ruleCode: source.ruleCode,
          severity: "blocking",
          template: source.template,
        });
        continue;
      }

      const rawCountry = stripCountryPrefix(
        readCell(row.values, [source.countryCol])
      );
      const legalName = source.optional
        ? null
        : readCell(row.values, [source.nameCol]) || null;

      extracted.push({
        country:
          !source.optional && ISO_COUNTRY_CODES.has(rawCountry)
            ? rawCountry
            : null,
        filePath: table.filePath,
        legalName,
        lei: normalized,
        rowNumber: row.rowNumber,
        template: source.template,
      });
    }
  }

  if (!hasLeiError) {
    acc.passedChecks += 1;
  }

  return extracted;
};

const reconcileGleif = (extractedLeis, gleifRecordsByLei, acc) => {
  if (!gleifRecordsByLei || gleifRecordsByLei.size === 0) {
    return [];
  }

  const findings = [];
  const checkedComposite = new Set();

  for (const item of extractedLeis) {
    const record = gleifRecordsByLei.get(item.lei);

    if (!record || record.source === "error") {
      continue;
    }

    const dedupeKey = `${item.template}:${item.rowNumber}:${item.lei}`;

    if (checkedComposite.has(dedupeKey)) {
      continue;
    }

    checkedComposite.add(dedupeKey);

    const drift = evaluateGleifDrift({
      expectedCountry: item.country,
      expectedName: item.legalName,
      record,
    });

    findings.push(drift);

    if (drift.statusIssue) {
      pushDiag(acc, {
        column: "c0010",
        filePath: item.filePath,
        guidance:
          "Renew the lapsed LEI or replace an inactive/retired LEI with the active surviving legal entity LEI.",
        message: record.found
          ? `GLEIF LEI "${item.lei}" has non-ISSUED registration status "${record.registrationStatus ?? "UNKNOWN"}".`
          : `GLEIF LEI "${item.lei}" was not found in the official GLEIF registry.`,
        rowNumber: item.rowNumber,
        ruleCode: "GLEIF-STATUS",
        severity: "blocking",
        template: item.template,
      });
    }

    if (record.found && !drift.nameMatch) {
      pushDiag(acc, {
        column: item.template === "B_05.01" ? "c0050" : "c0020",
        filePath: item.filePath,
        guidance: `Update reported legal name to match the official GLEIF legal name: "${record.legalName ?? ""}".`,
        message: `Legal name drift vs. GLEIF for ${item.lei}: reported "${item.legalName ?? ""}" differs from "${record.legalName ?? ""}".`,
        rowNumber: item.rowNumber,
        ruleCode: "GLEIF-DRIFT",
        severity: "blocking",
        template: item.template,
      });
    }

    if (record.found && !drift.countryMatch) {
      pushDiag(acc, {
        column: item.template === "B_05.01" ? "c0080" : "c0030",
        filePath: item.filePath,
        guidance: `Update country code to match GLEIF jurisdiction "eba_GA:${record.country ?? ""}".`,
        message: `Country code mismatch vs. GLEIF for ${item.lei}: reported "${item.country ?? ""}" differs from "${record.country ?? ""}".`,
        rowNumber: item.rowNumber,
        ruleCode: "GLEIF-DRIFT",
        severity: "blocking",
        template: item.template,
      });
    }

    if (record.found && drift.expiresWithin30Days && !drift.statusIssue) {
      pushDiag(acc, {
        column: "c0010",
        filePath: item.filePath,
        guidance:
          "Schedule LEI renewal outreach before the upcoming GLEIF renewal deadline to avoid NCA rejection.",
        message: `GLEIF LEI "${item.lei}" is due for renewal within 30 days (${record.nextRenewalDate ?? "soon"}).`,
        rowNumber: item.rowNumber,
        ruleCode: "GLEIF-RENEWAL-30D",
        severity: "warning",
        template: item.template,
      });
    }
  }

  return findings;
};

export const validateDoraPackage = (
  pkg,
  { gleifRecordsByLei, validatedAt = new Date().toISOString() } = {}
) => {
  const acc = {
    diagnostics: [],
    passedChecks: 0,
  };

  validatePackageStructure(pkg, acc);
  validateEncodingAndDelimiters(pkg, acc);
  validateFilenamesAndTablePresence(pkg, acc);
  const templatesDeclaredCount = validateFilingIndicators(pkg, acc);
  const paramLei = validateParameters(pkg, acc);
  validateDatesNumbersAndEnums(pkg, acc);
  validatePrimaryKeys(pkg, acc);
  validateForeignKeys(pkg, acc);
  validateConditionalAndSupplyChainRules(pkg, acc);
  const extractedLeis = validateAndExtractLeis(pkg, paramLei, acc);
  const gleifResults = reconcileGleif(extractedLeis, gleifRecordsByLei, acc);

  let blockingCount = 0;
  let warningCount = 0;
  const ruleCounts = {};

  for (const diag of acc.diagnostics) {
    ruleCounts[diag.ruleCode] = (ruleCounts[diag.ruleCode] ?? 0) + 1;

    if (diag.severity === "blocking") {
      blockingCount += 1;
    } else if (diag.severity === "warning") {
      warningCount += 1;
    }
  }

  let verdict = "READY FOR NCA";

  if (blockingCount > 0) {
    verdict = "WILL BE REJECTED";
  } else if (warningCount > 0) {
    verdict = "WARNINGS ONLY";
  }

  let templatesPresentCount = 0;
  let totalRows = 0;

  for (const code of DORA_TEMPLATE_CODES) {
    const table = pkg.tables[code];

    if (table) {
      templatesPresentCount += 1;
      totalRows += table.rows.length;
    }
  }

  const uniqueValidLeis = [...new Set(extractedLeis.map((item) => item.lei))];

  return {
    diagnostics: acc.diagnostics,
    extractedLeis,
    gleifResults,
    packageName: pkg.packageName,
    ruleCounts,
    sourceKind: pkg.manifest.sourceKind,
    summary: {
      blockingCount,
      leiCount: uniqueValidLeis.length,
      passedChecksCount: acc.passedChecks,
      templatesDeclaredCount,
      templatesPresentCount,
      totalRows,
      verdict,
      warningCount,
    },
    uniqueValidLeis,
    validatedAt,
  };
};
