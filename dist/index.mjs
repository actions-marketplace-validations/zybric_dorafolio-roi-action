// DoraFolio EBA DORA RoI Validator — Built Artifact
// License: MIT (Copyright (c) 2026 Zybric)
// Generated deterministically by scripts/build.mjs — do not edit manually.
import { randomBytes } from "node:crypto";
import { appendFileSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, realpathSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { inflateRawSync } from "node:zlib";

// --- constants.mjs ---

const ACTION_NAME = "DoraFolio EBA DORA RoI Validator";
const ACTION_VERSION = "1.2.2";

const DORAFOLIO_VALIDATOR_URL = "https://dorafolio.zybric.com/validator";
const DORAFOLIO_PRICING_URL = "https://dorafolio.zybric.com/pricing";
const GLEIF_API_BASE_URL = "https://api.gleif.org/api/v1/lei-records";

const CSSF_MAX_ZIP_BYTES = 20 * 1024 * 1024;
const MAX_ARCHIVE_BYTES = 25 * 1024 * 1024;

const EBA_DEACTIVATED_MARCH_2025_RULE_SET = new Set([
  "e23681_e",
  "v8816_m",
  "v8817_m",
  "v8818_m",
  "v8821_m",
  "v8823_m",
  "v8824_m",
  "v8887_m",
  "v8893_m",
  "v8894_m",
  "v8895_m",
  "v8896_m",
  "v8897_m",
]);
const MAX_ARCHIVE_ENTRIES = 250;
const MAX_ARCHIVE_UNCOMPRESSED_BYTES = 50 * 1024 * 1024;
const MAX_SINGLE_FILE_BYTES = 15 * 1024 * 1024;
const MAX_ATTACHMENT_ZIP_COUNT = 25;
const MAX_ATTACHMENT_ZIP_ENTRIES = 100;
const MAX_TOTAL_ATTACHMENT_ZIP_ENTRIES = 500;
const MAX_ATTACHMENT_ZIP_COMPRESSED_BYTES = 10 * 1024 * 1024;
const MAX_ATTACHMENT_ZIP_UNCOMPRESSED_BYTES = 25 * 1024 * 1024;
const MAX_ATTACHMENT_ZIP_RATIO = 100;
const MAX_WALK_DEPTH = 10;
const MAX_GLEIF_LOOKUPS = 50;
const GLEIF_TIMEOUT_MS = 8000;
const GLEIF_CONCURRENCY = 5;

const OFFICIAL_EBA_DORA_4_0_EXTENDS_URI =
  "http://www.eba.europa.eu/eu/fr/xbrl/crr/fws/dora/4.0/mod/dora.json";

const OFFICIAL_EBA_DORA_4_0_PARAMETERS = new Set([
  "entityID",
  "refPeriod",
  "baseCurrency",
  "decimalsInteger",
  "decimalsMonetary",
  "baseLanguage",
]);

const ALLOWED_ATTACHMENT_EXTENSIONS = new Set([
  ".pdf",
  ".xlsx",
  ".csv",
  ".zip",
]);

const DORA_TEMPLATE_CODES = Object.freeze([
  "B_01.01",
  "B_01.02",
  "B_01.03",
  "B_02.01",
  "B_02.02",
  "B_02.03",
  "B_03.01",
  "B_03.02",
  "B_03.03",
  "B_04.01",
  "B_05.01",
  "B_05.02",
  "B_06.01",
  "B_07.01",
  "B_99.01",
]);

const DORA_TEMPLATE_CODE_SET = new Set(DORA_TEMPLATE_CODES);

const OFFICIAL_DORA_TEMPLATE_HEADERS = Object.freeze({
  "B_01.01": ["c0010", "c0020", "c0030", "c0040", "c0050", "c0060"],
  "B_01.02": [
    "c0010",
    "c0020",
    "c0030",
    "c0040",
    "c0050",
    "c0060",
    "c0070",
    "c0080",
    "c0090",
    "c0100",
    "c0110",
  ],
  "B_01.03": ["c0010", "c0020", "c0030", "c0040"],
  "B_02.01": ["c0010", "c0020", "c0030", "c0040", "c0050"],
  "B_02.02": [
    "c0010",
    "c0020",
    "c0030",
    "c0040",
    "c0050",
    "c0060",
    "c0070",
    "c0080",
    "c0090",
    "c0100",
    "c0110",
    "c0120",
    "c0130",
    "c0140",
    "c0150",
    "c0160",
    "c0170",
    "c0180",
  ],
  "B_02.03": ["c0010", "c0020", "c0030"],
  "B_03.01": ["c0010", "c0020", "c0030"],
  "B_03.02": ["c0010", "c0020", "c0030"],
  "B_03.03": ["c0010", "c0020", "c0031"],
  "B_04.01": ["c0010", "c0020", "c0030", "c0040"],
  "B_05.01": [
    "c0010",
    "c0020",
    "c0030",
    "c0040",
    "c0050",
    "c0060",
    "c0070",
    "c0080",
    "c0090",
    "c0100",
    "c0110",
    "c0120",
  ],
  "B_05.02": ["c0010", "c0020", "c0030", "c0040", "c0050", "c0060", "c0070"],
  "B_06.01": [
    "c0010",
    "c0020",
    "c0030",
    "c0040",
    "c0050",
    "c0060",
    "c0070",
    "c0080",
    "c0090",
    "c0100",
  ],
  "B_07.01": [
    "c0010",
    "c0020",
    "c0030",
    "c0040",
    "c0050",
    "c0060",
    "c0070",
    "c0080",
    "c0090",
    "c0100",
    "c0110",
    "c0120",
  ],
  "B_99.01": [
    "c0010",
    "c0020",
    "c0030",
    "c0040",
    "c0050",
    "c0060",
    "c0070",
    "c0080",
    "c0090",
    "c0100",
    "c0110",
    "c0120",
    "c0130",
    "c0140",
    "c0150",
    "c0160",
    "c0170",
    "c0180",
    "c0190",
  ],
});

const PRIMARY_KEY_COLUMNS = Object.freeze({
  "B_01.01": ["c0010"],
  "B_01.02": ["c0010"],
  "B_01.03": ["c0010"],
  "B_02.01": ["c0010"],
  "B_02.02": ["c0010", "c0020", "c0030"],
  "B_02.03": ["c0010", "c0020"],
  "B_03.01": ["c0010", "c0020"],
  "B_03.02": ["c0010", "c0020"],
  "B_03.03": ["c0010", "c0020"],
  "B_04.01": ["c0010", "c0020", "c0030"],
  "B_05.01": ["c0010"],
  "B_05.02": ["c0010", "c0020", "c0050"],
  "B_06.01": ["c0010"],
  "B_07.01": ["c0010", "c0020"],
  "B_99.01": [],
});

const ISO_COUNTRY_CODES = new Set([
  "AD",
  "AE",
  "AF",
  "AG",
  "AI",
  "AL",
  "AM",
  "AO",
  "AQ",
  "AR",
  "AS",
  "AT",
  "AU",
  "AW",
  "AX",
  "AZ",
  "BA",
  "BB",
  "BD",
  "BE",
  "BF",
  "BG",
  "BH",
  "BI",
  "BJ",
  "BL",
  "BM",
  "BN",
  "BO",
  "BQ",
  "BR",
  "BS",
  "BT",
  "BV",
  "BW",
  "BY",
  "BZ",
  "CA",
  "CC",
  "CD",
  "CF",
  "CG",
  "CH",
  "CI",
  "CK",
  "CL",
  "CM",
  "CN",
  "CO",
  "CR",
  "CU",
  "CV",
  "CW",
  "CX",
  "CY",
  "CZ",
  "DE",
  "DJ",
  "DK",
  "DM",
  "DO",
  "DZ",
  "EC",
  "EE",
  "EG",
  "EH",
  "ER",
  "ES",
  "ET",
  "FI",
  "FJ",
  "FK",
  "FM",
  "FO",
  "FR",
  "GA",
  "GB",
  "GD",
  "GE",
  "GF",
  "GG",
  "GH",
  "GI",
  "GL",
  "GM",
  "GN",
  "GP",
  "GQ",
  "GR",
  "GS",
  "GT",
  "GU",
  "GW",
  "GY",
  "HK",
  "HM",
  "HN",
  "HR",
  "HT",
  "HU",
  "ID",
  "IE",
  "IL",
  "IM",
  "IN",
  "IO",
  "IQ",
  "IR",
  "IS",
  "IT",
  "JE",
  "JM",
  "JO",
  "JP",
  "KE",
  "KG",
  "KH",
  "KI",
  "KM",
  "KN",
  "KP",
  "KR",
  "KW",
  "KY",
  "KZ",
  "LA",
  "LB",
  "LC",
  "LI",
  "LK",
  "LR",
  "LS",
  "LT",
  "LU",
  "LV",
  "LY",
  "MA",
  "MC",
  "MD",
  "ME",
  "MF",
  "MG",
  "MH",
  "MK",
  "ML",
  "MM",
  "MN",
  "MO",
  "MP",
  "MQ",
  "MR",
  "MS",
  "MT",
  "MU",
  "MV",
  "MW",
  "MX",
  "MY",
  "MZ",
  "NA",
  "NC",
  "NE",
  "NF",
  "NG",
  "NI",
  "NL",
  "NO",
  "NP",
  "NR",
  "NU",
  "NZ",
  "OM",
  "PA",
  "PE",
  "PF",
  "PG",
  "PH",
  "PK",
  "PL",
  "PM",
  "PN",
  "PR",
  "PS",
  "PT",
  "PW",
  "PY",
  "QA",
  "RE",
  "RO",
  "RS",
  "RU",
  "RW",
  "SA",
  "SB",
  "SC",
  "SD",
  "SE",
  "SG",
  "SH",
  "SI",
  "SJ",
  "SK",
  "SL",
  "SM",
  "SN",
  "SO",
  "SR",
  "SS",
  "ST",
  "SV",
  "SX",
  "SY",
  "SZ",
  "TC",
  "TD",
  "TF",
  "TG",
  "TH",
  "TJ",
  "TK",
  "TL",
  "TM",
  "TN",
  "TO",
  "TR",
  "TT",
  "TV",
  "TW",
  "TZ",
  "UA",
  "UG",
  "UM",
  "US",
  "UY",
  "UZ",
  "VA",
  "VC",
  "VE",
  "VG",
  "VI",
  "VN",
  "VU",
  "WF",
  "WS",
  "XK",
  "YE",
  "YT",
  "ZA",
  "ZM",
  "ZW",
]);

const EEA_COUNTRY_CODES = new Set([
  "AT",
  "BE",
  "BG",
  "CY",
  "CZ",
  "DE",
  "DK",
  "EE",
  "ES",
  "FI",
  "FR",
  "GR",
  "HR",
  "HU",
  "IE",
  "IS",
  "IT",
  "LI",
  "LT",
  "LU",
  "LV",
  "MT",
  "NL",
  "NO",
  "PL",
  "PT",
  "RO",
  "SE",
  "SI",
  "SK",
]);

const ISO_CURRENCY_CODES = new Set([
  "AED",
  "AFN",
  "ALL",
  "AMD",
  "ANG",
  "AOA",
  "ARS",
  "AUD",
  "AWG",
  "AZN",
  "BAM",
  "BBD",
  "BDT",
  "BGN",
  "BHD",
  "BIF",
  "BMD",
  "BND",
  "BOB",
  "BRL",
  "BSD",
  "BTN",
  "BWP",
  "BYN",
  "BZD",
  "CAD",
  "CDF",
  "CHF",
  "CLP",
  "CNY",
  "COP",
  "CRC",
  "CUP",
  "CVE",
  "CZK",
  "DJF",
  "DKK",
  "DOP",
  "DZD",
  "EGP",
  "ERN",
  "ETB",
  "EUR",
  "FJD",
  "FKP",
  "GBP",
  "GEL",
  "GHS",
  "GIP",
  "GMD",
  "GNF",
  "GTQ",
  "GYD",
  "HKD",
  "HNL",
  "HTG",
  "HUF",
  "IDR",
  "ILS",
  "INR",
  "IQD",
  "IRR",
  "ISK",
  "JMD",
  "JOD",
  "JPY",
  "KES",
  "KGS",
  "KHR",
  "KMF",
  "KPW",
  "KRW",
  "KWD",
  "KYD",
  "KZT",
  "LAK",
  "LBP",
  "LKR",
  "LRD",
  "LSL",
  "LYD",
  "MAD",
  "MDL",
  "MGA",
  "MKD",
  "MMK",
  "MNT",
  "MOP",
  "MRU",
  "MUR",
  "MVR",
  "MWK",
  "MXN",
  "MYR",
  "MZN",
  "NAD",
  "NGN",
  "NIO",
  "NOK",
  "NPR",
  "NZD",
  "OMR",
  "PAB",
  "PEN",
  "PGK",
  "PHP",
  "PKR",
  "PLN",
  "PYG",
  "QAR",
  "RON",
  "RSD",
  "RUB",
  "RWF",
  "SAR",
  "SBD",
  "SCR",
  "SDG",
  "SEK",
  "SGD",
  "SHP",
  "SLE",
  "SLL",
  "SOS",
  "SRD",
  "SSP",
  "STN",
  "SVC",
  "SYP",
  "SZL",
  "THB",
  "TJS",
  "TMT",
  "TND",
  "TOP",
  "TRY",
  "TTD",
  "TWD",
  "TZS",
  "UAH",
  "UGX",
  "USD",
  "UYU",
  "UZS",
  "VES",
  "VND",
  "VUV",
  "WST",
  "XAF",
  "XCD",
  "XCG",
  "XDR",
  "XOF",
  "XPF",
  "YER",
  "ZAR",
  "ZMW",
  "ZWG",
  "ZWL",
]);

// --- utils.mjs ---

const STRICT_UTF8_DECODER = new TextDecoder("utf-8", {
  fatal: true,
  ignoreBOM: true,
});

const LENIENT_UTF8_DECODER = new TextDecoder("utf-8", {
  fatal: false,
  ignoreBOM: true,
});

const readString = (value, fallback = "") =>
  typeof value === "string" ? value.trim() : fallback;

const parseBooleanInput = (raw, defaultValue) => {
  const normalized = readString(raw).toLowerCase();

  if (normalized.length === 0) {
    return defaultValue;
  }

  if (normalized === "true" || normalized === "1" || normalized === "yes") {
    return true;
  }

  if (normalized === "false" || normalized === "0" || normalized === "no") {
    return false;
  }

  throw new Error(
    `Invalid boolean value "${raw}". Expected "true" or "false".`
  );
};

const stripDiagnosticControlChars = (value) =>
  String(value ?? "")
    .replaceAll(/[\r\n\t]+/gu, " ")
    .replaceAll(/[\p{Cc}\p{Cf}]/gu, "");

const escapeMarkdownCell = (value) =>
  String(value ?? "")
    .replaceAll(/\r?\n/gu, " ")
    .replaceAll(/[\p{Cc}\p{Cf}]/gu, "")
    .replaceAll("\\", "\\\\")
    .replaceAll("|", "\\|")
    .replaceAll("`", "\\`")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll("[", "\\[")
    .replaceAll("]", "\\]")
    .trim();

const escapeMarkdownInline = (value) =>
  escapeMarkdownCell(value).replaceAll("*", "\\*").replaceAll("_", "\\_");

const escapeGitHubCommandValue = (value) =>
  String(value ?? "")
    .replaceAll("%", "%25")
    .replaceAll("\r", "%0D")
    .replaceAll("\n", "%0A");

const escapeGitHubCommandProperty = (value) =>
  escapeGitHubCommandValue(value).replaceAll(":", "%3A").replaceAll(",", "%2C");

const decodeUtf8WithDiagnostics = (bytes) => {
  const u8 =
    bytes instanceof Uint8Array
      ? bytes
      : new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  const hasUtf8Bom =
    u8.byteLength >= 3 && u8[0] === 0xef && u8[1] === 0xbb && u8[2] === 0xbf;
  const payload = hasUtf8Bom ? u8.subarray(3) : u8;

  let invalidUtf8 = false;
  let text = "";

  try {
    text = STRICT_UTF8_DECODER.decode(payload);
  } catch {
    invalidUtf8 = true;
    text = LENIENT_UTF8_DECODER.decode(payload);
  }

  const hasReplacementChar = text.includes("\uFFFD");

  return {
    hasReplacementChar,
    hasUtf8Bom,
    invalidUtf8,
    text,
  };
};

const detectCsvDelimiter = (firstLine) => {
  let commaCount = 0;
  let semicolonCount = 0;
  let inQuotes = false;

  for (const ch of firstLine) {
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (!inQuotes) {
      if (ch === ",") {
        commaCount += 1;
      } else if (ch === ";") {
        semicolonCount += 1;
      }
    }
  }

  return semicolonCount > commaCount ? ";" : ",";
};

const parseCsvText = (rawText, { trimCells = true } = {}) => {
  const cleaned = rawText.startsWith("\uFEFF") ? rawText.slice(1) : rawText;

  if (cleaned.trim().length === 0) {
    return { delimiter: ",", rows: [], unclosedQuote: false };
  }

  const firstNewline = cleaned.search(/[\r\n]/u);
  const firstLine =
    firstNewline === -1 ? cleaned : cleaned.slice(0, firstNewline);
  const delimiter = detectCsvDelimiter(firstLine);
  const rows = [];
  let currentRow = [];
  let currentField = "";
  let inQuotes = false;

  const pushCell = () => {
    currentRow.push(trimCells ? currentField.trim() : currentField);
    currentField = "";
  };

  for (let index = 0; index < cleaned.length; index += 1) {
    const ch = cleaned[index] ?? "";

    if (inQuotes) {
      if (ch === '"') {
        if (cleaned[index + 1] === '"') {
          currentField += '"';
          index += 1;
        } else {
          inQuotes = false;
        }
      } else {
        currentField += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      pushCell();
    } else if (ch === "\r" || ch === "\n") {
      if (ch === "\r" && cleaned[index + 1] === "\n") {
        index += 1;
      }

      pushCell();

      if (currentRow.some((cell) => cell.trim().length > 0)) {
        rows.push(currentRow);
      }

      currentRow = [];
    } else {
      currentField += ch;
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    pushCell();

    if (currentRow.some((cell) => cell.trim().length > 0)) {
      rows.push(currentRow);
    }
  }

  return { delimiter, rows, unclosedQuote: inQuotes };
};

const extractRawCsvFirstLine = (text, hasUtf8Bom = false) => {
  const textWithBom =
    hasUtf8Bom && !text.startsWith("\uFEFF") ? `\uFEFF${text}` : text;
  const breakIndex = textWithBom.search(/[\r\n]/u);

  return breakIndex === -1 ? textWithBom : textWithBom.slice(0, breakIndex);
};

const isStrictIsoDate = (raw) => {
  const match = String(raw ?? "")
    .trim()
    .match(/^(?<year>\d{4})-(?<month>\d{2})-(?<day>\d{2})$/u);

  if (!match?.groups) {
    return false;
  }

  const year = Number(match.groups.year);
  const month = Number(match.groups.month);
  const day = Number(match.groups.day);

  if (
    year < 1900 ||
    year > 9999 ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return false;
  }

  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
};

const isValidReportingPeriodDate = (raw) => {
  const str = String(raw ?? "");

  if (str !== str.trim() || !isStrictIsoDate(str)) {
    return false;
  }

  const year = Number(str.slice(0, 4));

  return year >= 1970 && year <= 2999;
};

// --- security.mjs ---

const isPathInsideRoot = (realRoot, candidatePath) => {
  const relative = path.relative(realRoot, candidatePath);

  return (
    relative === "" ||
    (!relative.startsWith("..") && !path.isAbsolute(relative))
  );
};

const hasControlCharacters = (value) => {
  for (const ch of value) {
    const code = ch.codePointAt(0) ?? 0;

    if (code <= 0x1f || code === 0x7f) {
      return true;
    }
  }

  return false;
};

const resolveSafeWorkspacePath = (
  workspaceRoot,
  rawTargetPath,
  { mustExist = true, label = "path" } = {}
) => {
  if (typeof rawTargetPath !== "string" || rawTargetPath.includes("\0")) {
    throw new Error(`Invalid ${label}: path contains forbidden null bytes.`);
  }

  if (hasControlCharacters(rawTargetPath)) {
    throw new Error(
      `Invalid ${label}: path contains forbidden control characters.`
    );
  }

  const trimmed = rawTargetPath.trim();

  if (trimmed.length === 0) {
    throw new Error(`Invalid ${label}: path cannot be empty.`);
  }

  const realRoot = realpathSync(path.resolve(workspaceRoot));
  const resolvedCandidate = path.resolve(realRoot, trimmed);

  if (!isPathInsideRoot(realRoot, resolvedCandidate)) {
    throw new Error(
      `Security error: ${label} "${trimmed}" resolves outside the workspace root.`
    );
  }

  if (existsSync(resolvedCandidate)) {
    const realTarget = realpathSync(resolvedCandidate);

    if (!isPathInsideRoot(realRoot, realTarget)) {
      throw new Error(
        `Security error: ${label} "${trimmed}" escapes the workspace root via symlink.`
      );
    }

    return {
      absolutePath: realTarget,
      realRoot,
      relativePath: path
        .relative(realRoot, realTarget)
        .split(path.sep)
        .join("/"),
    };
  }

  if (mustExist) {
    throw new Error(`Target ${label} does not exist: "${trimmed}".`);
  }

  let cursor = resolvedCandidate;

  while (!existsSync(cursor)) {
    const parent = path.dirname(cursor);

    if (parent === cursor) {
      throw new Error(
        `Security error: unable to verify ancestor directory for ${label} "${trimmed}".`
      );
    }

    cursor = parent;
  }

  const realAncestor = realpathSync(cursor);

  if (!isPathInsideRoot(realRoot, realAncestor)) {
    throw new Error(
      `Security error: ${label} "${trimmed}" escapes the workspace root via parent symlink.`
    );
  }

  const suffix = path.relative(cursor, resolvedCandidate);
  const finalAbsolute = path.resolve(realAncestor, suffix);

  if (!isPathInsideRoot(realRoot, finalAbsolute)) {
    throw new Error(
      `Security error: ${label} "${trimmed}" resolves outside the workspace root.`
    );
  }

  try {
    const stat = lstatSync(resolvedCandidate);

    if (stat.isSymbolicLink()) {
      throw new Error(
        `Security error: ${label} "${trimmed}" is a dangling symlink.`
      );
    }
  } catch (error) {
    if (error?.code !== "ENOENT") {
      throw error;
    }
  }

  return {
    absolutePath: finalAbsolute,
    realRoot,
    relativePath: path
      .relative(realRoot, finalAbsolute)
      .split(path.sep)
      .join("/"),
  };
};

// --- zip.mjs ---

const ZIP_EOCD_SIGNATURE = 0x06_05_4b_50;
const ZIP_CD_SIGNATURE = 0x02_01_4b_50;
const ZIP_LFH_SIGNATURE = 0x04_03_4b_50;
const ZIP64_LOCATOR_SIGNATURE = 0x07_06_4b_50;
const ZIP64_EXTRA_ID = 0x0001;
const ZIP_MAX_COMMENT_LENGTH = 65_535;
const ZIP_ENCRYPTED_FLAG = 0x0001;
const ZIP_DATA_DESCRIPTOR_FLAG = 0x0008;
const ZIP_STRONG_ENCRYPTED_FLAG = 0x0040;
const ZIP_UTF8_FLAG = 0x0800;
const ZIP_WINZIP_AES_METHOD = 99;

const ZIP_NAME_UTF8_DECODER = new TextDecoder("utf-8", { fatal: false });
const ZIP_NAME_LATIN1_DECODER = new TextDecoder("latin1");

const ZIP_CRC32_TABLE = (() => {
  const table = new Uint32Array(256);

  for (let i = 0; i < 256; i += 1) {
    let crc = i;

    for (let j = 0; j < 8; j += 1) {
      crc = (crc & 1) !== 0 ? 0xed_b8_83_20 ^ (crc >>> 1) : crc >>> 1;
    }

    table[i] = crc >>> 0;
  }

  return table;
})();

const computeZipCrc32 = (bytes) => {
  let crc = 0xff_ff_ff_ff;

  for (const byte of bytes) {
    crc = ZIP_CRC32_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  }

  return (crc ^ 0xff_ff_ff_ff) >>> 0;
};

const createArchiveLimitError = (message) => {
  const error = new Error(`ARCHIVE_LIMIT_EXCEEDED: ${message}`);
  error.code = "ARCHIVE_LIMIT_EXCEEDED";

  return error;
};

const findEocdOffset = (buffer) => {
  const minOffset = Math.max(
    0,
    buffer.byteLength - 22 - ZIP_MAX_COMMENT_LENGTH
  );

  for (let offset = buffer.byteLength - 22; offset >= minOffset; offset -= 1) {
    if (buffer.readUInt32LE(offset) === ZIP_EOCD_SIGNATURE) {
      const commentLength = buffer.readUInt16LE(offset + 20);

      if (offset + 22 + commentLength === buffer.byteLength) {
        return offset;
      }
    }
  }

  return -1;
};

const hasUnsafeZipPath = (entryName) => {
  if (entryName.includes("\0")) {
    return true;
  }

  const normalized = entryName.replaceAll("\\", "/");

  if (normalized.startsWith("/") || /^[A-Za-z]:/u.test(normalized)) {
    return true;
  }

  return normalized.split("/").some((segment) => segment === "..");
};

const isZipHeaderEncrypted = (flags, method) =>
  (flags & ZIP_ENCRYPTED_FLAG) !== 0 ||
  (flags & ZIP_STRONG_ENCRYPTED_FLAG) !== 0 ||
  method === ZIP_WINZIP_AES_METHOD;

const hasZip64ExtraField = (buffer, extraStart, extraLen) => {
  let cursor = extraStart;
  const extraEnd = extraStart + extraLen;

  while (cursor + 4 <= extraEnd) {
    const headerId = buffer.readUInt16LE(cursor);
    const dataSize = buffer.readUInt16LE(cursor + 2);
    const fieldEnd = cursor + 4 + dataSize;

    if (fieldEnd > extraEnd) {
      return false;
    }

    if (headerId === ZIP64_EXTRA_ID) {
      return true;
    }

    cursor = fieldEnd;
  }

  return false;
};

const findEmbeddedEocdInComment = (buffer, start, end) => {
  for (let pos = start; pos <= end - 4; pos += 1) {
    if (buffer.readUInt32LE(pos) === ZIP_EOCD_SIGNATURE) {
      return pos;
    }
  }

  return -1;
};

const readZipEntries = (
  rawBytes,
  {
    maxEntries = MAX_ARCHIVE_ENTRIES,
    maxSingleFileBytes = MAX_SINGLE_FILE_BYTES,
    maxUncompressedBytes = MAX_ARCHIVE_UNCOMPRESSED_BYTES,
  } = {}
) => {
  const buffer = Buffer.isBuffer(rawBytes)
    ? rawBytes
    : Buffer.from(rawBytes.buffer, rawBytes.byteOffset, rawBytes.byteLength);

  if (buffer.byteLength < 22) {
    throw new Error(
      "Invalid ZIP archive: file is too small to contain an EOCD header."
    );
  }

  const eocdOffset = findEocdOffset(buffer);

  if (eocdOffset === -1) {
    throw new Error(
      "Invalid ZIP archive: End of Central Directory (EOCD) record not found."
    );
  }

  const eocdCommentLength = buffer.readUInt16LE(eocdOffset + 20);
  const eocdEnd = eocdOffset + 22 + eocdCommentLength;

  if (findEmbeddedEocdInComment(buffer, eocdOffset + 22, eocdEnd) !== -1) {
    throw new Error(
      "Error 103: Invalid ZIP archive: EOCD comment embeds a trailing EOCD signature (Comment-EOCD polyglot)."
    );
  }

  const diskNumber = buffer.readUInt16LE(eocdOffset + 4);
  const cdStartDisk = buffer.readUInt16LE(eocdOffset + 6);
  const diskEntries = buffer.readUInt16LE(eocdOffset + 8);
  const totalEntries = buffer.readUInt16LE(eocdOffset + 10);
  const cdSize = buffer.readUInt32LE(eocdOffset + 12);
  const cdOffset = buffer.readUInt32LE(eocdOffset + 16);

  if (diskNumber !== 0 || cdStartDisk !== 0) {
    throw new Error("Multi-disk ZIP archives are not supported.");
  }

  const hasZip64Locator =
    eocdOffset >= 20 &&
    buffer.readUInt32LE(eocdOffset - 20) === ZIP64_LOCATOR_SIGNATURE;

  if (
    hasZip64Locator ||
    diskEntries === 0xffff ||
    totalEntries === 0xffff ||
    cdSize === 0xffff_ffff ||
    cdOffset === 0xffff_ffff
  ) {
    throw new Error(
      "Error 103: ZIP64 archives are not supported for DORA RoI packages."
    );
  }

  if (diskEntries !== totalEntries) {
    throw new Error(
      `Error 103: Invalid ZIP archive: EOCD disk entry count (${diskEntries}) disagrees with total entry count (${totalEntries}).`
    );
  }

  if (totalEntries > maxEntries) {
    throw createArchiveLimitError(
      `Archive exceeds maximum entry limit of ${maxEntries} files (found ${totalEntries}).`
    );
  }

  const cdEnd = cdOffset + cdSize;

  if (cdOffset > buffer.byteLength || cdEnd !== eocdOffset) {
    throw new Error(
      `Error 103: Invalid ZIP archive: Central Directory end (${cdEnd}) does not match EOCD offset (${eocdOffset}), indicating hidden or shifted bytes.`
    );
  }

  const entries = [];
  let cursor = cdOffset;
  let totalUncompressed = 0;

  for (let i = 0; i < totalEntries; i += 1) {
    if (cursor + 46 > cdEnd) {
      throw new Error(
        "Error 103: Invalid ZIP archive: truncated Central Directory entry."
      );
    }

    if (buffer.readUInt32LE(cursor) !== ZIP_CD_SIGNATURE) {
      throw new Error(
        `Error 103: Invalid ZIP archive: bad Central Directory signature at entry ${i + 1}.`
      );
    }

    const flags = buffer.readUInt16LE(cursor + 8);
    const compressionMethod = buffer.readUInt16LE(cursor + 10);
    const cdCrc32 = buffer.readUInt32LE(cursor + 16);
    const compressedSize = buffer.readUInt32LE(cursor + 20);
    const uncompressedSize = buffer.readUInt32LE(cursor + 24);
    const fileNameLength = buffer.readUInt16LE(cursor + 28);
    const extraLength = buffer.readUInt16LE(cursor + 30);
    const commentLength = buffer.readUInt16LE(cursor + 32);
    const localHeaderOffset = buffer.readUInt32LE(cursor + 42);

    const nameStart = cursor + 46;
    const nameEnd = nameStart + fileNameLength;

    if (nameEnd + extraLength + commentLength > cdEnd) {
      throw new Error(
        "Error 103: Invalid ZIP archive: truncated entry metadata."
      );
    }

    if (
      compressedSize === 0xffff_ffff ||
      uncompressedSize === 0xffff_ffff ||
      localHeaderOffset === 0xffff_ffff ||
      hasZip64ExtraField(buffer, nameEnd, extraLength)
    ) {
      throw new Error(
        "Error 103: ZIP64 archives are not supported for DORA RoI packages."
      );
    }

    const nameBytes = buffer.subarray(nameStart, nameEnd);
    const rawName =
      (flags & ZIP_UTF8_FLAG) !== 0
        ? ZIP_NAME_UTF8_DECODER.decode(nameBytes)
        : ZIP_NAME_LATIN1_DECODER.decode(nameBytes);

    cursor = nameEnd + extraLength + commentLength;

    if (hasUnsafeZipPath(rawName)) {
      throw new Error(
        `Security error: ZIP entry "${rawName}" attempts path traversal outside the archive root.`
      );
    }

    const isDirectory = rawName.endsWith("/") || rawName.endsWith("\\");

    if (
      !isDirectory &&
      (uncompressedSize > maxSingleFileBytes ||
        (compressionMethod === 0 && compressedSize > maxSingleFileBytes))
    ) {
      throw createArchiveLimitError(
        `Archive entry "${rawName}" exceeds maximum single-file limit of ${Math.round(maxSingleFileBytes / (1024 * 1024))} MB.`
      );
    }

    const remainingBudget = maxUncompressedBytes - totalUncompressed;

    if (
      !isDirectory &&
      (remainingBudget < 0 ||
        uncompressedSize > remainingBudget ||
        (compressionMethod === 0 && compressedSize > remainingBudget))
    ) {
      throw createArchiveLimitError(
        `Archive exceeds maximum total uncompressed size limit of ${Math.round(maxUncompressedBytes / (1024 * 1024))} MB.`
      );
    }

    if (localHeaderOffset + 30 > buffer.byteLength) {
      throw new Error(
        `Error 103: Invalid ZIP archive: local header offset out of bounds for "${rawName}".`
      );
    }

    if (buffer.readUInt32LE(localHeaderOffset) !== ZIP_LFH_SIGNATURE) {
      throw new Error(
        `Error 103: Invalid ZIP archive: invalid Local File Header signature for "${rawName}".`
      );
    }

    const lfhFlags = buffer.readUInt16LE(localHeaderOffset + 6);
    const lfhMethod = buffer.readUInt16LE(localHeaderOffset + 8);
    const cdEncrypted = isZipHeaderEncrypted(flags, compressionMethod);
    const lfhEncrypted = isZipHeaderEncrypted(lfhFlags, lfhMethod);

    if (cdEncrypted || lfhEncrypted) {
      throw new Error(
        cdEncrypted === lfhEncrypted
          ? `Error 103: Invalid ZIP archive: entry "${rawName}" is encrypted (general-purpose bit 0/6 or WinZip AES method 99); encrypted archives are forbidden.`
          : `Error 103: Invalid ZIP archive: header encryption mismatch between Local File Header and Central Directory for "${rawName}".`
      );
    }

    const lfhCrc32 = buffer.readUInt32LE(localHeaderOffset + 14);
    const lfhCompressedSize = buffer.readUInt32LE(localHeaderOffset + 18);
    const lfhUncompressedSize = buffer.readUInt32LE(localHeaderOffset + 22);
    const lfhNameLen = buffer.readUInt16LE(localHeaderOffset + 26);
    const lfhExtraLen = buffer.readUInt16LE(localHeaderOffset + 28);
    const lfhNameStart = localHeaderOffset + 30;
    const lfhExtraStart = lfhNameStart + lfhNameLen;
    const dataStart = lfhExtraStart + lfhExtraLen;
    const dataEnd = dataStart + compressedSize;

    if (dataStart > buffer.byteLength || dataEnd > buffer.byteLength) {
      throw new Error(
        `Error 103: Invalid ZIP archive: compressed payload out of bounds for "${rawName}".`
      );
    }

    if (
      lfhCompressedSize === 0xffff_ffff ||
      lfhUncompressedSize === 0xffff_ffff ||
      hasZip64ExtraField(buffer, lfhExtraStart, lfhExtraLen)
    ) {
      throw new Error(
        "Error 103: ZIP64 archives are not supported for DORA RoI packages."
      );
    }

    if (lfhMethod !== compressionMethod) {
      throw new Error(
        `Error 103: Invalid ZIP archive: Local File Header compression method mismatch for "${rawName}".`
      );
    }

    const lfhNameBytes = buffer.subarray(
      lfhNameStart,
      lfhNameStart + lfhNameLen
    );

    if (Buffer.compare(lfhNameBytes, nameBytes) !== 0) {
      throw new Error(
        `Error 103: Invalid ZIP archive: Local File Header filename does not match Central Directory for "${rawName}".`
      );
    }

    const lfhHasDataDescriptor = (lfhFlags & ZIP_DATA_DESCRIPTOR_FLAG) !== 0;
    const cdHasDataDescriptor = (flags & ZIP_DATA_DESCRIPTOR_FLAG) !== 0;

    if (lfhHasDataDescriptor !== cdHasDataDescriptor) {
      throw new Error(
        `Error 103: Invalid ZIP archive: Local File Header data-descriptor flag (bit 3) disagrees with Central Directory for "${rawName}".`
      );
    }

    if (lfhHasDataDescriptor) {
      const allZero =
        lfhCrc32 === 0 && lfhCompressedSize === 0 && lfhUncompressedSize === 0;
      const allMatchCd =
        lfhCrc32 === cdCrc32 &&
        lfhCompressedSize === compressedSize &&
        lfhUncompressedSize === uncompressedSize;

      if (!allZero && !allMatchCd) {
        throw new Error(
          `Error 103: Invalid ZIP archive: Local File Header with data-descriptor bit 3 carries non-zero metadata disagreeing with Central Directory for "${rawName}".`
        );
      }
    } else if (
      lfhCompressedSize !== compressedSize ||
      lfhUncompressedSize !== uncompressedSize ||
      lfhCrc32 !== cdCrc32
    ) {
      throw new Error(
        `Error 103: Invalid ZIP archive: Local File Header metadata mismatch against Central Directory for "${rawName}".`
      );
    }

    if (isDirectory) {
      if (
        compressedSize !== 0 ||
        uncompressedSize !== 0 ||
        lfhCompressedSize !== 0 ||
        lfhUncompressedSize !== 0 ||
        cdCrc32 !== 0 ||
        lfhCrc32 !== 0 ||
        (compressionMethod !== 0 && compressionMethod !== 8)
      ) {
        throw new Error(
          `Error 103: Invalid ZIP archive: directory entry "${rawName}" carries non-zero payload or invalid metadata.`
        );
      }

      entries.push({
        bytes: new Uint8Array(0),
        isDirectory: true,
        rawPath: rawName,
      });
      continue;
    }

    const compressedSlice = buffer.subarray(dataStart, dataEnd);
    const entryBudget = Math.min(maxSingleFileBytes, remainingBudget);
    let data;

    if (compressionMethod === 0) {
      if (compressedSize !== uncompressedSize) {
        throw new Error(
          `Error 103: Invalid ZIP archive: stored entry "${rawName}" compressed size (${compressedSize}) does not match declared uncompressed size (${uncompressedSize}).`
        );
      }

      data = new Uint8Array(compressedSlice);
    } else if (compressionMethod === 8) {
      let inflatedResult;

      try {
        inflatedResult = inflateRawSync(compressedSlice, {
          info: true,
          maxOutputLength: Math.max(1, entryBudget),
        });
      } catch (error) {
        if (
          error &&
          typeof error === "object" &&
          error.code === "ERR_BUFFER_TOO_LARGE"
        ) {
          if (remainingBudget < maxSingleFileBytes) {
            throw createArchiveLimitError(
              `Archive exceeds maximum total uncompressed size limit of ${Math.round(maxUncompressedBytes / (1024 * 1024))} MB.`
            );
          }

          throw createArchiveLimitError(
            `Archive entry "${rawName}" exceeds maximum single-file limit of ${Math.round(maxSingleFileBytes / (1024 * 1024))} MB.`
          );
        }

        throw error;
      }

      if (inflatedResult.engine.bytesWritten !== compressedSlice.byteLength) {
        throw new Error(
          `Error 103: Invalid ZIP archive: trailing bytes after deflate stream in "${rawName}" (consumed ${inflatedResult.engine.bytesWritten} of ${compressedSlice.byteLength} bytes).`
        );
      }

      data = new Uint8Array(
        inflatedResult.buffer.buffer,
        inflatedResult.buffer.byteOffset,
        inflatedResult.buffer.byteLength
      );
    } else {
      throw new Error(
        `Unsupported ZIP compression method ${compressionMethod} for "${rawName}". Only stored (0) and deflate (8) are supported.`
      );
    }

    if (data.byteLength > maxSingleFileBytes) {
      throw createArchiveLimitError(
        `Archive entry "${rawName}" exceeds maximum single-file limit of ${Math.round(maxSingleFileBytes / (1024 * 1024))} MB.`
      );
    }

    if (totalUncompressed + data.byteLength > maxUncompressedBytes) {
      throw createArchiveLimitError(
        `Archive exceeds maximum total uncompressed size limit of ${Math.round(maxUncompressedBytes / (1024 * 1024))} MB.`
      );
    }

    if (data.byteLength !== uncompressedSize) {
      throw new Error(
        `Error 103: Invalid ZIP archive: actual decompressed size (${data.byteLength}) does not match declared uncompressed size (${uncompressedSize}) for "${rawName}".`
      );
    }

    const actualCrc32 = computeZipCrc32(data);

    if (actualCrc32 !== cdCrc32) {
      throw new Error(
        `Error 103: Invalid ZIP archive: CRC32 mismatch for "${rawName}" (expected 0x${cdCrc32.toString(16)}, got 0x${actualCrc32.toString(16)}).`
      );
    }

    totalUncompressed += data.byteLength;

    entries.push({ bytes: data, isDirectory: false, rawPath: rawName });
  }

  if (cursor !== cdEnd) {
    throw new Error(
      `Error 103: Invalid ZIP archive: Central Directory parsed byte range (${cursor - cdOffset} bytes) disagrees with declared Central Directory size (${cdSize} bytes).`
    );
  }

  return entries;
};

const sanitizeZipInnerName = (raw, maxLen = 80) => {
  const cleaned = String(raw ?? "")
    .replaceAll(/[\u0000-\u001F\u007F]/gu, " ")
    .replaceAll(/\s+/gu, " ")
    .trim();

  return cleaned.length > maxLen
    ? `${cleaned.slice(0, maxLen - 3)}...`
    : cleaned;
};

const isLocalFileHeaderMagic = (bytes) =>
  bytes.byteLength >= 4 &&
  bytes[0] === 0x50 &&
  bytes[1] === 0x4b &&
  bytes[2] === 0x03 &&
  bytes[3] === 0x04;

const hasInnerZipMagicSignature = (bytes) =>
  bytes.byteLength >= 4 &&
  bytes[0] === 0x50 &&
  bytes[1] === 0x4b &&
  ((bytes[2] === 0x03 && bytes[3] === 0x04) ||
    (bytes[2] === 0x05 && bytes[3] === 0x06) ||
    (bytes[2] === 0x07 && bytes[3] === 0x08));

const createAttachmentZipBudget = () => ({
  remainingEntries: MAX_TOTAL_ATTACHMENT_ZIP_ENTRIES,
  remainingUncompressedBytes: MAX_ATTACHMENT_ZIP_UNCOMPRESSED_BYTES,
  remainingZipCount: MAX_ATTACHMENT_ZIP_COUNT,
});

const findAttachmentEocdOffset = (buffer) => {
  const minOffset = Math.max(
    0,
    buffer.byteLength - 22 - ZIP_MAX_COMMENT_LENGTH
  );
  let fallback = -1;

  for (let offset = buffer.byteLength - 22; offset >= minOffset; offset -= 1) {
    if (buffer.readUInt32LE(offset) === ZIP_EOCD_SIGNATURE) {
      const commentLength = buffer.readUInt16LE(offset + 20);

      if (offset + 22 + commentLength === buffer.byteLength) {
        return offset;
      }

      if (fallback === -1) {
        fallback = offset;
      }
    }
  }

  return fallback;
};

const findAttachmentEocdInfo = (buffer, normalizedPath) => {
  if (buffer.byteLength < 22) {
    return {
      issue: {
        detail: "Invalid attachment ZIP: file is too small to contain EOCD.",
        kind: "malformed_or_hostile_zip",
        path: normalizedPath,
      },
    };
  }

  const eocdOffset = findAttachmentEocdOffset(buffer);

  if (eocdOffset === -1) {
    return {
      issue: {
        detail:
          "Invalid attachment ZIP: End of Central Directory (EOCD) not found.",
        kind: "malformed_or_hostile_zip",
        path: normalizedPath,
      },
    };
  }

  const commentLength = buffer.readUInt16LE(eocdOffset + 20);
  const eocdEnd = eocdOffset + 22 + commentLength;

  if (eocdEnd !== buffer.byteLength) {
    return {
      issue: {
        detail: `Attachment ZIP EOCD ends at byte ${eocdEnd} instead of archive end (${buffer.byteLength}), indicating trailing bytes.`,
        kind: "malformed_or_hostile_zip",
        path: normalizedPath,
      },
    };
  }

  if (findEmbeddedEocdInComment(buffer, eocdOffset + 22, eocdEnd) !== -1) {
    return {
      issue: {
        detail:
          "Attachment ZIP EOCD comment embeds a trailing EOCD signature (Comment-EOCD polyglot).",
        kind: "malformed_or_hostile_zip",
        path: normalizedPath,
      },
    };
  }

  const diskNumber = buffer.readUInt16LE(eocdOffset + 4);
  const cdStartDisk = buffer.readUInt16LE(eocdOffset + 6);
  const cdDiskEntryCount = buffer.readUInt16LE(eocdOffset + 8);
  const totalEntries = buffer.readUInt16LE(eocdOffset + 10);
  const cdSize = buffer.readUInt32LE(eocdOffset + 12);
  const cdOffset = buffer.readUInt32LE(eocdOffset + 16);

  if (diskNumber !== 0 || cdStartDisk !== 0) {
    return {
      issue: {
        detail: "Multi-disk attachment ZIP archives are forbidden.",
        kind: "malformed_or_hostile_zip",
        path: normalizedPath,
      },
    };
  }

  const hasZip64Locator =
    eocdOffset >= 20 &&
    buffer.readUInt32LE(eocdOffset - 20) === ZIP64_LOCATOR_SIGNATURE;

  if (
    hasZip64Locator ||
    totalEntries === 0xffff ||
    cdDiskEntryCount === 0xffff ||
    cdSize === 0xffff_ffff ||
    cdOffset === 0xffff_ffff
  ) {
    return {
      issue: {
        detail: "ZIP64 attachment archives are not supported.",
        kind: "malformed_or_hostile_zip",
        path: normalizedPath,
      },
    };
  }

  if (cdDiskEntryCount !== totalEntries) {
    return {
      issue: {
        detail: `Attachment ZIP EOCD disk entry count (${cdDiskEntryCount}) disagrees with total entry count (${totalEntries}).`,
        kind: "malformed_or_hostile_zip",
        path: normalizedPath,
      },
    };
  }

  const cdEnd = cdOffset + cdSize;

  if (cdOffset > buffer.byteLength || cdEnd !== eocdOffset) {
    return {
      issue: {
        detail: `Attachment ZIP Central Directory end (${cdEnd}) does not match EOCD offset (${eocdOffset}), indicating hidden or shifted bytes.`,
        kind: "malformed_or_hostile_zip",
        path: normalizedPath,
      },
    };
  }

  return { eocd: { cdEnd, cdOffset, totalEntries } };
};

const parseAttachmentCdRecord = (
  buffer,
  cursor,
  cdEnd,
  index,
  normalizedPath
) => {
  if (cursor + 46 > cdEnd) {
    return {
      issue: {
        detail:
          "Attachment ZIP Central Directory entry extends past declared Central Directory end.",
        kind: "malformed_or_hostile_zip",
        path: normalizedPath,
      },
    };
  }

  if (buffer.readUInt32LE(cursor) !== ZIP_CD_SIGNATURE) {
    return {
      issue: {
        detail: `Invalid attachment ZIP Central Directory signature at entry ${index + 1}.`,
        kind: "malformed_or_hostile_zip",
        path: normalizedPath,
      },
    };
  }

  const cdFlags = buffer.readUInt16LE(cursor + 8);
  const cdMethod = buffer.readUInt16LE(cursor + 10);
  const cdCrc32 = buffer.readUInt32LE(cursor + 16);
  const cdCompressedSize = buffer.readUInt32LE(cursor + 20);
  const cdUncompressedSize = buffer.readUInt32LE(cursor + 24);
  const nameLen = buffer.readUInt16LE(cursor + 28);
  const extraLen = buffer.readUInt16LE(cursor + 30);
  const commentLen = buffer.readUInt16LE(cursor + 32);
  const localHeaderOffset = buffer.readUInt32LE(cursor + 42);
  const nameStart = cursor + 46;
  const nameEnd = nameStart + nameLen;
  const nextCursor = nameEnd + extraLen + commentLen;

  if (nextCursor > cdEnd) {
    return {
      issue: {
        detail:
          "Attachment ZIP Central Directory metadata extends past Central Directory end.",
        kind: "malformed_or_hostile_zip",
        path: normalizedPath,
      },
    };
  }

  if (
    cdCompressedSize === 0xffff_ffff ||
    cdUncompressedSize === 0xffff_ffff ||
    localHeaderOffset === 0xffff_ffff ||
    hasZip64ExtraField(buffer, nameEnd, extraLen)
  ) {
    return {
      issue: {
        detail: "ZIP64 attachment archives are not supported.",
        kind: "malformed_or_hostile_zip",
        path: normalizedPath,
      },
    };
  }

  const nameBytes = buffer.subarray(nameStart, nameEnd);
  const rawName =
    (cdFlags & ZIP_UTF8_FLAG) !== 0
      ? ZIP_NAME_UTF8_DECODER.decode(nameBytes)
      : ZIP_NAME_LATIN1_DECODER.decode(nameBytes);

  return {
    record: {
      cdCompressedSize,
      cdCrc32,
      cdFlags,
      cdMethod,
      cdUncompressedSize,
      localHeaderOffset,
      nameBytes,
      nextCursor,
      rawName,
      safeInnerName: sanitizeZipInnerName(rawName),
    },
  };
};

const validateAttachmentDirectoryEntry = ({
  lfhCompressedSize,
  lfhCrc32,
  lfhUncompressedSize,
  normalizedPath,
  record,
}) => {
  const trimmedBase = record.rawName.replace(/[\\/]+$/u, "").trim();

  if (
    record.cdCompressedSize !== 0 ||
    record.cdUncompressedSize !== 0 ||
    lfhCompressedSize !== 0 ||
    lfhUncompressedSize !== 0 ||
    record.cdCrc32 !== 0 ||
    lfhCrc32 !== 0 ||
    (record.cdMethod !== 0 && record.cdMethod !== 8) ||
    /\.zip$/iu.test(trimmedBase)
  ) {
    return {
      detail: `Directory entry "${record.safeInnerName}" inside attachment ZIP carries non-zero payload, invalid metadata, or a forbidden .zip/ directory name.`,
      kind: "malformed_or_hostile_zip",
      path: normalizedPath,
    };
  }

  return null;
};

const inspectAttachmentEntryPayload = ({
  budget,
  compressedSlice,
  depth,
  normalizedPath,
  record,
  remainingBytes,
}) => {
  const effectiveRemainingBytes = Math.min(
    remainingBytes,
    budget.remainingUncompressedBytes
  );

  if (record.cdUncompressedSize > effectiveRemainingBytes) {
    return {
      actualBytesCount: 0,
      issue: {
        detail: `Attachment ZIP archives exceed maximum total uncompressed size limit of ${Math.round(MAX_ATTACHMENT_ZIP_UNCOMPRESSED_BYTES / (1024 * 1024))} MB.`,
        kind: "malformed_or_hostile_zip",
        path: normalizedPath,
      },
    };
  }

  if (
    record.cdUncompressedSize > 1024 &&
    (record.cdCompressedSize === 0 ||
      record.cdUncompressedSize / record.cdCompressedSize >
        MAX_ATTACHMENT_ZIP_RATIO)
  ) {
    return {
      actualBytesCount: 0,
      issue: {
        detail: `Inner entry "${record.safeInnerName}" exceeds maximum ${MAX_ATTACHMENT_ZIP_RATIO}:1 compression ratio (possible ZIP bomb).`,
        kind: "malformed_or_hostile_zip",
        path: normalizedPath,
      },
    };
  }

  let data;

  if (record.cdMethod === 0) {
    if (record.cdCompressedSize !== record.cdUncompressedSize) {
      return {
        actualBytesCount: 0,
        issue: {
          detail: `Stored inner entry "${record.safeInnerName}" has mismatched compressed and uncompressed sizes.`,
          kind: "malformed_or_hostile_zip",
          path: normalizedPath,
        },
      };
    }

    budget.remainingUncompressedBytes = Math.max(
      0,
      budget.remainingUncompressedBytes - compressedSlice.byteLength
    );
    data = new Uint8Array(compressedSlice);
  } else if (record.cdMethod === 8) {
    const inflateLimit = Math.min(
      effectiveRemainingBytes,
      record.cdUncompressedSize
    );
    let inflatedResult;

    try {
      inflatedResult = inflateRawSync(compressedSlice, {
        info: true,
        maxOutputLength: Math.max(1, inflateLimit),
      });
    } catch (error) {
      const isTooLarge =
        error &&
        typeof error === "object" &&
        error.code === "ERR_BUFFER_TOO_LARGE";

      budget.remainingUncompressedBytes = Math.max(
        0,
        budget.remainingUncompressedBytes - inflateLimit
      );

      return {
        actualBytesCount: 0,
        issue: {
          detail: isTooLarge
            ? `Inner entry "${record.safeInnerName}" exceeds declared or maximum uncompressed size limit (possible ZIP bomb).`
            : `Corrupt DEFLATE stream in inner entry "${record.safeInnerName}".`,
          kind: "malformed_or_hostile_zip",
          path: normalizedPath,
        },
      };
    }

    budget.remainingUncompressedBytes = Math.max(
      0,
      budget.remainingUncompressedBytes - inflatedResult.buffer.byteLength
    );

    if (inflatedResult.engine.bytesWritten !== compressedSlice.byteLength) {
      return {
        actualBytesCount: inflatedResult.buffer.byteLength,
        issue: {
          detail: `Trailing bytes after DEFLATE stream in inner entry "${record.safeInnerName}".`,
          kind: "malformed_or_hostile_zip",
          path: normalizedPath,
        },
      };
    }

    data = new Uint8Array(
      inflatedResult.buffer.buffer,
      inflatedResult.buffer.byteOffset,
      inflatedResult.buffer.byteLength
    );
  } else {
    return {
      actualBytesCount: 0,
      issue: {
        detail: `Unsupported compression method (${record.cdMethod}) on inner entry "${record.safeInnerName}".`,
        kind: "malformed_or_hostile_zip",
        path: normalizedPath,
      },
    };
  }

  if (
    data.byteLength > 1024 &&
    (compressedSlice.byteLength === 0 ||
      data.byteLength / compressedSlice.byteLength > MAX_ATTACHMENT_ZIP_RATIO)
  ) {
    return {
      actualBytesCount: data.byteLength,
      issue: {
        detail: `Inner entry "${record.safeInnerName}" exceeds maximum ${MAX_ATTACHMENT_ZIP_RATIO}:1 compression ratio (possible ZIP bomb).`,
        kind: "malformed_or_hostile_zip",
        path: normalizedPath,
      },
    };
  }

  if (data.byteLength !== record.cdUncompressedSize) {
    return {
      actualBytesCount: data.byteLength,
      issue: {
        detail: `Inner entry "${record.safeInnerName}" decompressed size (${data.byteLength}) disagrees with header (${record.cdUncompressedSize}).`,
        kind: "malformed_or_hostile_zip",
        path: normalizedPath,
      },
    };
  }

  if (computeZipCrc32(data) !== record.cdCrc32) {
    return {
      actualBytesCount: data.byteLength,
      issue: {
        detail: `CRC-32 mismatch on inner entry "${record.safeInnerName}".`,
        kind: "malformed_or_hostile_zip",
        path: normalizedPath,
      },
    };
  }

  if (hasInnerZipMagicSignature(data)) {
    const isInnerXlsxCandidate =
      depth === 0 && /\.xlsx$/iu.test(record.rawName.trim());

    if (isInnerXlsxCandidate && isLocalFileHeaderMagic(data)) {
      const xlsxIssues = inspectAttachmentZipBytes(
        data,
        normalizedPath,
        budget,
        depth + 1,
        true
      );

      if (xlsxIssues.length > 0) {
        return {
          actualBytesCount: data.byteLength,
          issue: xlsxIssues[0] ?? null,
        };
      }

      return { actualBytesCount: data.byteLength, issue: null };
    }

    return {
      actualBytesCount: data.byteLength,
      issue: {
        detail: `Inner entry "${record.safeInnerName}" begins with a ZIP archive signature (PK\\x03\\x04 / PK\\x05\\x06 / PK\\x07\\x08); nested ZIPs are forbidden.`,
        kind: "nested_zip",
        path: normalizedPath,
      },
    };
  }

  return { actualBytesCount: data.byteLength, issue: null };
};

const inspectSingleAttachmentEntry = ({
  budget,
  buffer,
  depth,
  normalizedPath,
  record,
  remainingBytes,
}) => {
  if (hasUnsafeZipPath(record.rawName)) {
    return {
      actualBytesCount: 0,
      issue: {
        detail: `Inner entry "${record.safeInnerName}" contains unsafe path traversal or absolute path.`,
        kind: "malformed_or_hostile_zip",
        path: normalizedPath,
      },
    };
  }

  const { localHeaderOffset } = record;

  if (
    localHeaderOffset + 30 > buffer.byteLength ||
    buffer.readUInt32LE(localHeaderOffset) !== ZIP_LFH_SIGNATURE
  ) {
    return {
      actualBytesCount: 0,
      issue: {
        detail: `Invalid Local File Header for inner entry "${record.safeInnerName}".`,
        kind: "malformed_or_hostile_zip",
        path: normalizedPath,
      },
    };
  }

  const lfhFlags = buffer.readUInt16LE(localHeaderOffset + 6);
  const lfhMethod = buffer.readUInt16LE(localHeaderOffset + 8);
  const cdEncrypted = isZipHeaderEncrypted(record.cdFlags, record.cdMethod);
  const lfhEncrypted = isZipHeaderEncrypted(lfhFlags, lfhMethod);

  if (cdEncrypted || lfhEncrypted) {
    return {
      actualBytesCount: 0,
      issue: {
        detail:
          cdEncrypted === lfhEncrypted
            ? `Inner entry "${record.safeInnerName}" is encrypted (general-purpose bit 0/6 or WinZip AES method 99).`
            : `Header encryption mismatch between Local File Header and Central Directory on inner entry "${record.safeInnerName}".`,
        kind: "encrypted_zip",
        path: normalizedPath,
      },
    };
  }

  const lfhCrc32 = buffer.readUInt32LE(localHeaderOffset + 14);
  const lfhCompressedSize = buffer.readUInt32LE(localHeaderOffset + 18);
  const lfhUncompressedSize = buffer.readUInt32LE(localHeaderOffset + 22);
  const lfhNameLen = buffer.readUInt16LE(localHeaderOffset + 26);
  const lfhExtraLen = buffer.readUInt16LE(localHeaderOffset + 28);
  const lfhNameStart = localHeaderOffset + 30;
  const lfhExtraStart = lfhNameStart + lfhNameLen;
  const dataStart = lfhExtraStart + lfhExtraLen;
  const dataEnd = dataStart + record.cdCompressedSize;

  if (dataStart > buffer.byteLength || dataEnd > buffer.byteLength) {
    return {
      actualBytesCount: 0,
      issue: {
        detail: `Inner entry "${record.safeInnerName}" payload extends past end of attachment ZIP.`,
        kind: "malformed_or_hostile_zip",
        path: normalizedPath,
      },
    };
  }

  if (
    lfhCompressedSize === 0xffff_ffff ||
    lfhUncompressedSize === 0xffff_ffff ||
    hasZip64ExtraField(buffer, lfhExtraStart, lfhExtraLen)
  ) {
    return {
      actualBytesCount: 0,
      issue: {
        detail: "ZIP64 attachment archives are not supported.",
        kind: "malformed_or_hostile_zip",
        path: normalizedPath,
      },
    };
  }

  const lfhNameBytes = buffer.subarray(lfhNameStart, lfhExtraStart);
  const lfhHasDataDescriptor = (lfhFlags & ZIP_DATA_DESCRIPTOR_FLAG) !== 0;
  const cdHasDataDescriptor = (record.cdFlags & ZIP_DATA_DESCRIPTOR_FLAG) !== 0;
  const lfhDataDescriptorValid =
    (lfhCrc32 === 0 && lfhCompressedSize === 0 && lfhUncompressedSize === 0) ||
    (lfhCrc32 === record.cdCrc32 &&
      lfhCompressedSize === record.cdCompressedSize &&
      lfhUncompressedSize === record.cdUncompressedSize);

  if (
    Buffer.compare(lfhNameBytes, record.nameBytes) !== 0 ||
    lfhMethod !== record.cdMethod ||
    lfhHasDataDescriptor !== cdHasDataDescriptor ||
    (lfhHasDataDescriptor
      ? !lfhDataDescriptorValid
      : lfhCompressedSize !== record.cdCompressedSize ||
        lfhUncompressedSize !== record.cdUncompressedSize ||
        lfhCrc32 !== record.cdCrc32)
  ) {
    return {
      actualBytesCount: 0,
      issue: {
        detail: `Local File Header disagrees with Central Directory on inner entry "${record.safeInnerName}".`,
        kind: "malformed_or_hostile_zip",
        path: normalizedPath,
      },
    };
  }

  if (record.rawName.endsWith("/") || record.rawName.endsWith("\\")) {
    return {
      actualBytesCount: 0,
      issue: validateAttachmentDirectoryEntry({
        lfhCompressedSize,
        lfhCrc32,
        lfhUncompressedSize,
        normalizedPath,
        record,
      }),
    };
  }

  if (/\.zip$/iu.test(record.rawName.trim())) {
    return {
      actualBytesCount: 0,
      issue: {
        detail: `Nested ZIP file "${record.safeInnerName}" found inside attachment archive (zip-in-zip is forbidden).`,
        kind: "nested_zip",
        path: normalizedPath,
      },
    };
  }

  return inspectAttachmentEntryPayload({
    budget,
    compressedSlice: buffer.subarray(dataStart, dataEnd),
    depth,
    normalizedPath,
    record,
    remainingBytes,
  });
};

const inspectAttachmentZipBytes = (
  rawBytes,
  normalizedPath,
  budget = createAttachmentZipBudget(),
  depth = 0,
  requireOoxmlXlsx = false
) => {
  if (depth === 0) {
    if (budget.remainingZipCount <= 0) {
      return [
        {
          detail: `Package exceeds maximum limit of ${MAX_ATTACHMENT_ZIP_COUNT} attachment ZIP archives.`,
          kind: "malformed_or_hostile_zip",
          path: normalizedPath,
        },
      ];
    }

    budget.remainingZipCount -= 1;
  }

  const buffer = Buffer.isBuffer(rawBytes)
    ? rawBytes
    : Buffer.from(rawBytes.buffer, rawBytes.byteOffset, rawBytes.byteLength);

  if (buffer.byteLength > MAX_ATTACHMENT_ZIP_COMPRESSED_BYTES) {
    return [
      {
        detail: `Attachment ZIP exceeds maximum compressed size limit of ${Math.round(MAX_ATTACHMENT_ZIP_COMPRESSED_BYTES / (1024 * 1024))} MB.`,
        kind: "malformed_or_hostile_zip",
        path: normalizedPath,
      },
    ];
  }

  const eocdResult = findAttachmentEocdInfo(buffer, normalizedPath);

  if (eocdResult.issue || !eocdResult.eocd) {
    return eocdResult.issue ? [eocdResult.issue] : [];
  }

  const { cdEnd, cdOffset, totalEntries } = eocdResult.eocd;

  if (totalEntries > MAX_ATTACHMENT_ZIP_ENTRIES) {
    return [
      {
        detail: `Attachment ZIP contains ${totalEntries} entries, exceeding the maximum limit of ${MAX_ATTACHMENT_ZIP_ENTRIES}.`,
        kind: "malformed_or_hostile_zip",
        path: normalizedPath,
      },
    ];
  }

  if (totalEntries > budget.remainingEntries) {
    return [
      {
        detail: `Attachment ZIP archives exceed maximum total inner entry limit of ${MAX_TOTAL_ATTACHMENT_ZIP_ENTRIES}.`,
        kind: "malformed_or_hostile_zip",
        path: normalizedPath,
      },
    ];
  }

  budget.remainingEntries -= totalEntries;

  let cursor = cdOffset;
  let totalUncompressed = 0;
  let hasContentTypesXml = false;
  let hasXlWorkbookXml = false;

  for (let i = 0; i < totalEntries; i += 1) {
    const parsed = parseAttachmentCdRecord(
      buffer,
      cursor,
      cdEnd,
      i,
      normalizedPath
    );

    if (parsed.issue || !parsed.record) {
      return parsed.issue ? [parsed.issue] : [];
    }

    const { record } = parsed;
    cursor = record.nextCursor;

    const entryResult = inspectSingleAttachmentEntry({
      budget,
      buffer,
      depth,
      normalizedPath,
      record,
      remainingBytes: MAX_ATTACHMENT_ZIP_UNCOMPRESSED_BYTES - totalUncompressed,
    });

    if (entryResult.issue) {
      return [entryResult.issue];
    }

    if (!record.rawName.endsWith("/") && !record.rawName.endsWith("\\")) {
      const normalizedInner = record.rawName.replace(/^\.\//u, "");

      if (normalizedInner === "[Content_Types].xml") {
        hasContentTypesXml = true;
      } else if (normalizedInner === "xl/workbook.xml") {
        hasXlWorkbookXml = true;
      }
    }

    totalUncompressed += entryResult.actualBytesCount;
  }

  if (cursor !== cdEnd) {
    return [
      {
        detail:
          "Attachment ZIP Central Directory size disagrees with parsed entry bounds.",
        kind: "malformed_or_hostile_zip",
        path: normalizedPath,
      },
    ];
  }

  if (requireOoxmlXlsx && (!hasContentTypesXml || !hasXlWorkbookXml)) {
    return [
      {
        detail:
          "Inner .xlsx entry begins with a ZIP signature but lacks required OOXML workbook parts ([Content_Types].xml and xl/workbook.xml); disguised nested ZIPs are forbidden.",
        kind: "nested_zip",
        path: normalizedPath,
      },
    ];
  }

  return [];
};

// --- loader.mjs ---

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

const parsePackageFromEntries = (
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

const parseZipPackageBytes = (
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

const loadDoraPackage = (workspaceRoot, rawTargetPath) => {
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

// --- lei.mjs ---

const LEI_FORMAT_PATTERN = /^[A-Z0-9]{18}[0-9]{2}$/u;
const LEI_CHECK_DIGITS_MIN = 2;
const LEI_CHECK_DIGITS_MAX = 98;

const hasValidLeiCheckDigitRange = (lei) => {
  const checkDigits = Number(lei.slice(18, 20));

  return (
    checkDigits >= LEI_CHECK_DIGITS_MIN && checkDigits <= LEI_CHECK_DIGITS_MAX
  );
};

const normalizeLei = (raw) =>
  String(raw ?? "")
    .trim()
    .toUpperCase()
    .replaceAll(/\s+/gu, "");

const isValidLeiSyntax = (raw) =>
  typeof raw === "string" &&
  LEI_FORMAT_PATTERN.test(raw) &&
  hasValidLeiCheckDigitRange(raw);

const computeIso7064Mod97 = (lei) => {
  const normalized = normalizeLei(lei);

  if (
    !LEI_FORMAT_PATTERN.test(normalized) ||
    !hasValidLeiCheckDigitRange(normalized)
  ) {
    return -1;
  }

  let remainder = 0;

  for (const char of normalized) {
    const code = char.codePointAt(0) ?? 0;

    if (code >= 48 && code <= 57) {
      remainder = (remainder * 10 + (code - 48)) % 97;
    } else if (code >= 65 && code <= 90) {
      const numeric = code - 55;
      remainder = (remainder * 100 + numeric) % 97;
    } else {
      return -1;
    }
  }

  return remainder;
};

const isValidLeiChecksum = (raw) => computeIso7064Mod97(raw) === 1;

const FICTIONAL_SAMPLE_LEI_PREFIX = "999900";

const isFictionalSampleLei = (raw) => {
  const normalized = normalizeLei(raw);

  return (
    isValidLeiSyntax(normalized) &&
    normalized.startsWith(FICTIONAL_SAMPLE_LEI_PREFIX) &&
    !normalized.includes("DUMMY")
  );
};

const partitionLiveGleifLeis = (leis) => {
  const uniqueValid = [...new Set(leis.map(normalizeLei))].filter(
    (code) => isValidLeiSyntax(code) && isValidLeiChecksum(code)
  );
  const fictionalSampleLeis = [];
  const liveLookupLeis = [];

  for (const code of uniqueValid) {
    if (isFictionalSampleLei(code)) {
      fictionalSampleLeis.push(code);
    } else {
      liveLookupLeis.push(code);
    }
  }

  return { fictionalSampleLeis, liveLookupLeis };
};

const normalizeLegalName = (value) =>
  String(value ?? "")
    .normalize("NFKC")
    .trim()
    .toUpperCase()
    .replaceAll(/[.'"‘’“”`´]/gu, "")
    .replaceAll(/[,;:/()\-–—_]/gu, " ")
    .replaceAll(/\s+/gu, " ")
    .trim();

const isRenewalWithinDays = (
  nextRenewalDate,
  days = 30,
  nowMs = Date.now()
) => {
  if (!nextRenewalDate) {
    return false;
  }

  const parsedMs = Date.parse(nextRenewalDate);

  if (!Number.isFinite(parsedMs)) {
    return false;
  }

  return parsedMs <= nowMs + days * 24 * 60 * 60 * 1000;
};

const evaluateGleifDrift = ({
  expectedCountry,
  expectedName,
  record,
}) => {
  const statusUpper = record.registrationStatus?.trim().toUpperCase() ?? "";
  const lookupFailed =
    (record.source === "error" && statusUpper !== "INVALID_CHECKSUM") ||
    statusUpper === "LOOKUP_UNAVAILABLE" ||
    statusUpper === "RATE_LIMITED";

  const statusIssue =
    !lookupFailed &&
    (!record.found ||
      (record.registrationStatus !== null && statusUpper !== "ISSUED"));

  const nameMatch =
    lookupFailed || !record.found || !expectedName || !record.legalName
      ? true
      : normalizeLegalName(expectedName) ===
        normalizeLegalName(record.legalName);

  const countryMatch =
    lookupFailed || !record.found || !expectedCountry || !record.country
      ? true
      : expectedCountry.trim().toUpperCase() ===
        record.country.trim().toUpperCase();

  return {
    countryMatch,
    expectedCountry,
    expectedName,
    expiresWithin30Days: Boolean(record.expiresWithin30Days),
    lei: record.lei,
    lookupFailed,
    nameMatch,
    record,
    statusIssue,
  };
};

const fetchSingleGleifRecord = async (lei, { fetchImpl, nowMs }) => {
  const url = `${GLEIF_API_BASE_URL}/${encodeURIComponent(lei)}`;

  try {
    const response = await fetchImpl(url, {
      headers: {
        Accept: "application/vnd.api+json, application/json",
        "User-Agent": `dorafolio-roi-action/${ACTION_VERSION}`,
      },
      method: "GET",
      redirect: "error",
      signal: AbortSignal.timeout(GLEIF_TIMEOUT_MS),
    });

    if (response.status === 404) {
      return {
        country: null,
        expiresWithin30Days: false,
        found: false,
        legalName: null,
        lei,
        nextRenewalDate: null,
        registrationStatus: "NOT_FOUND",
        source: "live",
      };
    }

    if (!response.ok) {
      return {
        country: null,
        expiresWithin30Days: false,
        found: false,
        legalName: null,
        lei,
        nextRenewalDate: null,
        registrationStatus: null,
        source: "error",
        statusError: `GLEIF API returned HTTP ${response.status}.`,
      };
    }

    const payload = await response.json();
    const attributes = payload?.data?.attributes;
    const legalName = attributes?.entity?.legalName?.name?.trim() ?? null;
    const country =
      attributes?.entity?.legalAddress?.country?.trim().toUpperCase() ?? null;
    const registrationStatus =
      attributes?.registration?.status?.trim().toUpperCase() ?? null;
    const nextRenewalDate =
      attributes?.registration?.nextRenewalDate?.trim() ?? null;

    return {
      country,
      expiresWithin30Days: isRenewalWithinDays(nextRenewalDate, 30, nowMs),
      found: true,
      legalName,
      lei,
      nextRenewalDate,
      registrationStatus,
      source: "live",
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);

    return {
      country: null,
      expiresWithin30Days: false,
      found: false,
      legalName: null,
      lei,
      nextRenewalDate: null,
      registrationStatus: null,
      source: "error",
      statusError: `Unable to reach api.gleif.org: ${message}`,
    };
  }
};

const fetchGleifRecordsBatch = async (
  leis,
  { fetchImpl = fetch, maxLookups = MAX_GLEIF_LOOKUPS, nowMs = Date.now() } = {}
) => {
  const { fictionalSampleLeis, liveLookupLeis } = partitionLiveGleifLeis(leis);
  const limited = liveLookupLeis.slice(0, maxLookups);
  const truncated = liveLookupLeis.length > limited.length;
  const recordsByLei = new Map();
  const warnings = [];

  if (truncated) {
    warnings.push(
      `Opt-in GLEIF lookup capped at ${maxLookups} unique LEIs (skipped ${liveLookupLeis.length - limited.length}).`
    );
  }

  let cursor = 0;

  const worker = async () => {
    while (cursor < limited.length) {
      const idx = cursor;
      cursor += 1;
      const lei = limited[idx];
      const record = await fetchSingleGleifRecord(lei, { fetchImpl, nowMs });

      recordsByLei.set(lei, record);

      if (record.source === "error" && record.statusError) {
        warnings.push(`GLEIF lookup failed for ${lei}: ${record.statusError}`);
      }
    }
  };

  const workerCount = Math.min(GLEIF_CONCURRENCY, limited.length);
  await Promise.all(Array.from({ length: workerCount }, () => worker()));

  return {
    recordsByLei,
    skippedSampleLeis: fictionalSampleLeis,
    truncated,
    warnings,
  };
};

// --- zip-naming.mjs ---

const CBI_INNER_DIR_MISMATCH_VERBATIM =
  "Validation STOPPED: The inner directory of the OIM-CSV file should be the same as the Filename (minus the .zip)";

const EBA_ZIP_TEMPLATE_LABEL =
  "{20-char-LEI}.{IND|CON}_{CC}_DORA010100_DORA_{YYYY-MM-DD}_{YYYYMMDDHHMMSSsss}.zip";

const CBI_ZIP_TEMPLATE_LABEL = "CCCCCC_YYYYMMDD_DORAREG.zip";

const EBA_ZIP_STEM_PATTERN =
  /^(?<lei>[A-Z0-9]{18}[0-9]{2})\.(?<scope>IND|CON)_(?<country>[A-Z]{2})_DORA010100_DORA_(?<refDate>\d{4}-\d{2}-\d{2})_(?<timestamp>\d{17})$/u;

const CBI_ZIP_STEM_PATTERN =
  /^(?<cCode>[A-Z0-9]{6})_(?<refDateCompact>\d{8})_DORAREG$/u;

const UNDERSCORE_SCOPE_TYPO_PATTERN =
  /^[A-Z0-9]{18}[0-9]{2}_(?:IND|CON)(?:_|$)/iu;

const TIMESTAMP_17_PATTERN =
  /^(?<year>\d{4})(?<month>\d{2})(?<day>\d{2})(?<hour>\d{2})(?<minute>\d{2})(?<second>\d{2})(?<ms>\d{3})$/u;

const ISO_DATE_PARTS_PATTERN =
  /^(?<year>\d{4})-(?<month>\d{2})-(?<day>\d{2})$/u;

const COMPACT_DATE_PARTS_PATTERN =
  /^(?<year>\d{4})(?<month>\d{2})(?<day>\d{2})$/u;

const EBA_DORA_SEGMENT_PATTERN =
  /^(?<prefix>.+?)_DORA010100_DORA_(?<suffix>.*)$/u;

const EBA_PREFIX_PATTERN =
  /^(?<lei>[A-Z0-9]{18}[0-9]{2})\.(?<scope>IND|CON)_(?<country>[A-Z]{2})$/u;

const EBA_SUFFIX_PATTERN =
  /^(?<refDate>\d{4}-\d{2}-\d{2})_(?<timestamp>\d{17})$/u;

const DEFAULT_ZIP_NAMING_GUIDANCE = `Rename the outer .zip and its single matching inner root directory to "${EBA_ZIP_TEMPLATE_LABEL}" (using dot .IND or .CON, never _IND, and refreshing the 17-digit UTC millisecond timestamp on same-day resubmissions), or use the Ireland CBI format "${CBI_ZIP_TEMPLATE_LABEL}".`;

const extractArchiveBaseStem = (archiveName) => {
  const raw = String(archiveName ?? "").trim();

  if (raw.length === 0) {
    return "";
  }

  const baseName = raw.split(/[\\/]/u).pop() ?? raw;

  return baseName.replace(/\.zip$/iu, "");
};

const isValidZipCalendarDateParts = (year, month, day) => {
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day) ||
    year < 1970 ||
    year > 2999 ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return false;
  }

  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
};

const isValidZipCalendarDateIso = (raw) => {
  const match = raw.match(ISO_DATE_PARTS_PATTERN);

  if (!match?.groups) {
    return false;
  }

  return isValidZipCalendarDateParts(
    Number(match.groups.year),
    Number(match.groups.month),
    Number(match.groups.day)
  );
};

const isValidZipCalendarDateCompact = (raw) => {
  const match = raw.match(COMPACT_DATE_PARTS_PATTERN);

  if (!match?.groups) {
    return false;
  }

  return isValidZipCalendarDateParts(
    Number(match.groups.year),
    Number(match.groups.month),
    Number(match.groups.day)
  );
};

const isValidZipUtcTimestamp17 = (raw) => {
  const match = raw.match(TIMESTAMP_17_PATTERN);

  if (!match?.groups) {
    return false;
  }

  const year = Number(match.groups.year);
  const month = Number(match.groups.month);
  const day = Number(match.groups.day);
  const hour = Number(match.groups.hour);
  const minute = Number(match.groups.minute);
  const second = Number(match.groups.second);
  const ms = Number(match.groups.ms);

  return (
    isValidZipCalendarDateParts(year, month, day) &&
    hour <= 23 &&
    minute <= 59 &&
    second <= 59 &&
    ms <= 999
  );
};

const diagnoseInvalidEbaZipStem = (displayName, stem) => {
  if (/DORAREG/iu.test(stem)) {
    return `Invalid Ireland CBI DORA ZIP filename "${displayName}": expected "${CBI_ZIP_TEMPLATE_LABEL}" (6-character uppercase alphanumeric institution C-Code + valid YYYYMMDD date + "_DORAREG").`;
  }

  const issues = [];

  if (UNDERSCORE_SCOPE_TYPO_PATTERN.test(stem)) {
    issues.push(
      'uses an underscore ("_IND"/"_CON") instead of the mandatory dot separator (".IND"/".CON") after the 20-character LEI'
    );
  }

  const doraSegmentMatch = stem.match(EBA_DORA_SEGMENT_PATTERN);

  if (!doraSegmentMatch?.groups) {
    issues.push('is missing the required "_DORA010100_DORA_" module segment');

    if (!/_\d{17}$/u.test(stem)) {
      issues.push(
        "is missing a valid 17-digit UTC millisecond timestamp (YYYYMMDDHHMMSSsss)"
      );
    }

    return `Non-compliant EBA/NCA ZIP filename "${displayName}": ${issues.join("; ")}.`;
  }

  const { prefix, suffix } = doraSegmentMatch.groups;

  if (!UNDERSCORE_SCOPE_TYPO_PATTERN.test(stem)) {
    const prefixMatch = prefix?.match(EBA_PREFIX_PATTERN);

    if (!prefixMatch?.groups) {
      issues.push(
        'has an invalid "{20-char-LEI}.{IND|CON}_{CC}" prefix (expected 20 uppercase alphanumeric LEI characters, dot .IND or .CON, and a 2-letter uppercase ISO country code)'
      );
    } else {
      if (
        prefixMatch.groups.lei &&
        (!isValidLeiSyntax(prefixMatch.groups.lei) ||
          !isValidLeiChecksum(prefixMatch.groups.lei))
      ) {
        issues.push(
          `contains invalid ISO 17442 LEI "${prefixMatch.groups.lei}" (must end with ISO 7064 check digits 02–98 and satisfy Mod-97-10)`
        );
      }

      if (
        prefixMatch.groups.country &&
        !ISO_COUNTRY_CODES.has(prefixMatch.groups.country)
      ) {
        issues.push(
          `contains unrecognized 2-letter ISO country code "${prefixMatch.groups.country}"`
        );
      }
    }
  }

  const suffixMatch = suffix?.match(EBA_SUFFIX_PATTERN);

  if (!suffixMatch?.groups) {
    const hasIsoDatePrefix = /^\d{4}-\d{2}-\d{2}(?:_|$)/u.test(suffix ?? "");

    if (!hasIsoDatePrefix) {
      issues.push(
        'is missing a valid ISO reference date ("YYYY-MM-DD") after "_DORA010100_DORA_"'
      );
    }

    issues.push(
      "is missing or has a malformed 17-digit UTC millisecond timestamp (YYYYMMDDHHMMSSsss)"
    );
  } else {
    const { refDate, timestamp } = suffixMatch.groups;

    if (!refDate || !isValidZipCalendarDateIso(refDate)) {
      issues.push(
        `contains invalid calendar reference date "${refDate ?? ""}" (expected valid YYYY-MM-DD)`
      );
    }

    if (!timestamp || !isValidZipUtcTimestamp17(timestamp)) {
      issues.push(
        `contains invalid 17-digit UTC millisecond timestamp "${timestamp ?? ""}" (expected valid YYYYMMDDHHMMSSsss)`
      );
    }
  }

  if (issues.length === 0) {
    issues.push(
      `does not match the EBA template "${EBA_ZIP_TEMPLATE_LABEL}" or Ireland CBI template "${CBI_ZIP_TEMPLATE_LABEL}"`
    );
  }

  return `Non-compliant EBA/NCA ZIP filename "${displayName}": ${issues.join("; ")}.`;
};

const validateNcaZipFileName = (archiveName) => {
  const displayName = String(archiveName ?? "").trim() || "(unnamed).zip";
  const stem = extractArchiveBaseStem(archiveName);

  if (stem.length === 0) {
    return {
      guidance: DEFAULT_ZIP_NAMING_GUIDANCE,
      message: `Missing ZIP filename stem for "${displayName}". EBA/NCA portals require "${EBA_ZIP_TEMPLATE_LABEL}" (or CBI "${CBI_ZIP_TEMPLATE_LABEL}").`,
      stem,
      valid: false,
    };
  }

  const ebaMatch = stem.match(EBA_ZIP_STEM_PATTERN);

  if (ebaMatch?.groups) {
    const { country, lei, refDate, timestamp } = ebaMatch.groups;

    if (
      lei &&
      isValidLeiSyntax(lei) &&
      isValidLeiChecksum(lei) &&
      country &&
      ISO_COUNTRY_CODES.has(country) &&
      refDate &&
      isValidZipCalendarDateIso(refDate) &&
      timestamp &&
      isValidZipUtcTimestamp17(timestamp)
    ) {
      return {
        format: "eba",
        stem,
        valid: true,
      };
    }
  }

  const cbiMatch = stem.match(CBI_ZIP_STEM_PATTERN);

  if (cbiMatch?.groups) {
    const { refDateCompact } = cbiMatch.groups;

    if (refDateCompact && isValidZipCalendarDateCompact(refDateCompact)) {
      return {
        format: "cbi",
        stem,
        valid: true,
      };
    }

    return {
      guidance: DEFAULT_ZIP_NAMING_GUIDANCE,
      message: `Invalid Ireland CBI DORA ZIP filename "${displayName}": date "${refDateCompact ?? ""}" is not a valid calendar date (expected YYYYMMDD in "${CBI_ZIP_TEMPLATE_LABEL}").`,
      stem,
      valid: false,
    };
  }

  return {
    guidance: DEFAULT_ZIP_NAMING_GUIDANCE,
    message: diagnoseInvalidEbaZipStem(displayName, stem),
    stem,
    valid: false,
  };
};

const buildInnerDirMismatchMessage = (expectedStem, rootFolders) => {
  if (rootFolders.length === 1 && rootFolders[0] === "") {
    return `${CBI_INNER_DIR_MISMATCH_VERBATIM}. ZIP entries sit at archive root instead of inside a single top-level directory "${expectedStem}/".`;
  }

  return `${CBI_INNER_DIR_MISMATCH_VERBATIM}. Found inner root directory [${rootFolders.join(", ") || "none"}], expected exact case-sensitive "${expectedStem}".`;
};

// --- closed-domain-enum.mjs ---

const CLOSED_DOMAIN_ENUM_RULE_CODE = "enumie:InvalidFactValue";

const CDE_VALID_B0102_HIERARCHY_MEMBERS = new Set([
  "x21",
  "x53",
  "x551",
  "x56",
  "x210",
]);

const CDE_VALID_B0201_CONTRACT_TYPE_MEMBERS = new Set(["x1", "x2", "x3"]);

const CDE_VALID_B0401_NATURE_MEMBERS = new Set(["x838", "x839"]);

const CDE_VALID_B0501_PERSON_TYPE_MEMBERS = new Set(["x212", "x213"]);

const CDE_VALID_EBA_BT_MEMBERS = new Set(["x28", "x29"]);

const CDE_VALID_EBA_BT_TRI_STATE_MEMBERS = new Set(["x21", "x28", "x29"]);

const CDE_VALID_EBA_QCO_MEMBERS = new Set([
  "qx2000",
  "qx2001",
  "qx2002",
  "qx2003",
  "qx2004",
  "qx2005",
]);

const CDE_VALID_EBA_TA_ICT_SERVICE_MEMBERS = new Set([
  "S01",
  "S02",
  "S03",
  "S04",
  "S05",
  "S06",
  "S07",
  "S08",
  "S09",
  "S10",
  "S11",
  "S12",
  "S13",
  "S14",
  "S15",
  "S16",
  "S17",
  "S18",
  "S19",
]);

const CDE_LEGACY_PROVIDER_SHORTHANDS = new Set([
  "CRN",
  "EUID",
  "LEI",
  "NIN",
  "PNR",
  "VAT",
]);

const CDE_LEGACY_COMPACT_B0501_PERSON_SHORTHANDS = new Set([
  "individual",
  "individual acting in a business capacity",
  "legal person",
  "legal person, excluding individual acting in a business capacity",
  "x213",
]);

const CDE_LEGACY_COMPACT_BOOLEAN_SHORTHANDS = new Set([
  "0",
  "1",
  "false",
  "no",
  "true",
  "yes",
]);

const CDE_EBA_DOMAIN_LABELS = new Map([
  ["eba_BT", "boolean classification (eba_BT:x28 / eba_BT:x29)"],
  [
    "eba_CO",
    "contractual arrangement type (eba_CO:x1 / eba_CO:x2 / eba_CO:x3)",
  ],
  ["eba_CT", "entity or person category type (eba_CT:x...)"],
  ["eba_CU", "ISO 4217 currency (eba_CU:<ISO3>)"],
  ["eba_GA", "ISO 3166-1 alpha-2 geography (eba_GA:<ISO2>)"],
  ["eba_LA", "licensed activity (eba_LA:x...)"],
  ["eba_RP", "entity group hierarchy (eba_RP:x21/x53/x551/x56/x210)"],
  ["eba_TA", "ICT service or licensed activity type (eba_TA:S01..S19 / x...)"],
  ["eba_ZZ", "EBA DORA assessment / nature classification (eba_ZZ:x...)"],
  ["eba_qCO", "provider identifier code type (eba_qCO:qx2000..qx2005)"],
  ["iso4217", "parameters.csv currency namespace (iso4217:)"],
]);

const CDE_MAX_PREVIEW_SCAN = 96;
const CDE_MAX_PREVIEW_OUTPUT = 64;
const CDE_CSV_FORMULA_TRIGGER_CHARS = new Set(["=", "+", "-", "@", "|"]);

const cdeIsBidiOrInvisibleFormatChar = (code) =>
  code === 0x00_ad ||
  code === 0x03_4f ||
  code === 0x06_1c ||
  code === 0x18_0e ||
  code === 0x20_0b ||
  code === 0x20_0c ||
  code === 0x20_0d ||
  code === 0x20_0e ||
  code === 0x20_0f ||
  code === 0x20_28 ||
  code === 0x20_29 ||
  (code >= 0x20_2a && code <= 0x20_2e) ||
  code === 0x20_60 ||
  (code >= 0x20_66 && code <= 0x20_69) ||
  code === 0xfe_ff;

const cdeFormatUnicodeEscape = (code) =>
  `\\u${code.toString(16).toUpperCase().padStart(4, "0")}`;

const sanitizeEnumValuePreview = (raw) => {
  const str = String(raw ?? "");
  const limit = Math.min(str.length, CDE_MAX_PREVIEW_SCAN);
  let out = "";
  let truncated = str.length > CDE_MAX_PREVIEW_SCAN;

  for (let i = 0; i < limit; i += 1) {
    const ch = str[i] ?? "";
    const code = str.codePointAt(i) ?? 0;

    if (code > 0xff_ff) {
      i += 1;
    }

    let token;

    if (ch === "\t") {
      token = "\\t";
    } else if (ch === "\n") {
      token = "\\n";
    } else if (ch === "\r") {
      token = "\\r";
    } else if (code === 0x00_a0) {
      token = "\\u00A0";
    } else if (ch === "<") {
      token = "\\u003C";
    } else if (ch === ">") {
      token = "\\u003E";
    } else if (out.length === 0 && CDE_CSV_FORMULA_TRIGGER_CHARS.has(ch)) {
      token = cdeFormatUnicodeEscape(code);
    } else if (
      code <= 0x1f ||
      (code >= 0x7f && code <= 0x9f) ||
      cdeIsBidiOrInvisibleFormatChar(code)
    ) {
      token = cdeFormatUnicodeEscape(code);
    } else {
      token = code > 0xff_ff ? String.fromCodePoint(code) : ch;
    }

    if (out.length + token.length > CDE_MAX_PREVIEW_OUTPUT) {
      truncated = true;
      break;
    }

    out += token;
  }

  return truncated ? `${out}...` : out;
};

const cdeIsAsciiWhitespaceOrNbsp = (ch) => {
  if (!ch || ch.length === 0) {
    return false;
  }

  const code = ch.codePointAt(0) ?? 0;

  return (
    code === 0x20 ||
    code === 0x09 ||
    code === 0x0a ||
    code === 0x0b ||
    code === 0x0c ||
    code === 0x0d ||
    code === 0x00_a0 ||
    code === 0x16_80 ||
    (code >= 0x20_00 && code <= 0x20_0a) ||
    code === 0x20_28 ||
    code === 0x20_29 ||
    code === 0x20_2f ||
    code === 0x20_5f ||
    code === 0x30_00 ||
    code === 0xfe_ff
  );
};

const cdeIsEbaPrefixToken = (token) => {
  if (token.toLowerCase() === "iso4217") {
    return true;
  }

  if (token.length < 5 || token.length > 16) {
    return false;
  }

  if (token.slice(0, 4).toLowerCase() !== "eba_") {
    return false;
  }

  for (let i = 4; i < token.length; i += 1) {
    const code = token.codePointAt(i) ?? 0;
    const isUpper = code >= 65 && code <= 90;
    const isLower = code >= 97 && code <= 122;
    const isDigit = code >= 48 && code <= 57;

    if (!isUpper && !isLower && !isDigit) {
      return false;
    }
  }

  return true;
};

const cdeIsXNumericMember = (member) => {
  if (member.length < 2 || member.length > 6 || member[0] !== "x") {
    return false;
  }

  for (let i = 1; i < member.length; i += 1) {
    const code = member.codePointAt(i) ?? 0;

    if (code < 48 || code > 57) {
      return false;
    }
  }

  return true;
};

const cdeIsQxOrXNumericMember = (member) => {
  if (cdeIsXNumericMember(member)) {
    return true;
  }

  if (
    member.length < 3 ||
    member.length > 7 ||
    member[0] !== "q" ||
    member[1] !== "x"
  ) {
    return false;
  }

  for (let i = 2; i < member.length; i += 1) {
    const code = member.codePointAt(i) ?? 0;

    if (code < 48 || code > 57) {
      return false;
    }
  }

  return true;
};

const cdeMakeCountrySpec = (template, column, allowNotApplicable) => ({
  allowedPrefixes: ["eba_GA"],
  column,
  domainSummary: allowNotApplicable
    ? "ISO 3166-1 alpha-2 country code (eba_GA:<ISO2>) or eba_GA:qx2007"
    : "ISO 3166-1 alpha-2 country code (eba_GA:<ISO2>)",
  example: allowNotApplicable ? "eba_GA:DE or eba_GA:qx2007" : "eba_GA:DE",
  isValidMember: (_prefix, member, isoCountries) =>
    (allowNotApplicable && member === "qx2007") ||
    (member.length === 2 && isoCountries.has(member)),
  resolveCanonicalMember: (_prefix, rawMember, isoCountries) => {
    if (allowNotApplicable && rawMember.toLowerCase() === "qx2007") {
      return "qx2007";
    }

    const upper = rawMember.toUpperCase();

    return upper.length === 2 && isoCountries.has(upper) ? upper : null;
  },
  template,
});

const cdeMakeCurrencySpec = (template, column) => ({
  allowedPrefixes: ["eba_CU"],
  column,
  domainSummary: "ISO 4217 currency code (eba_CU:<ISO3>)",
  example: "eba_CU:EUR",
  isValidMember: (_prefix, member) =>
    member.length === 3 && ISO_CURRENCY_CODES.has(member),
  resolveCanonicalMember: (_prefix, rawMember) => {
    const upper = rawMember.toUpperCase();

    return upper.length === 3 && ISO_CURRENCY_CODES.has(upper) ? upper : null;
  },
  template,
});

const cdeMakeFixedSetSpec = (input) => {
  const lowerToCanonical = new Map();

  for (const member of input.members) {
    lowerToCanonical.set(member.toLowerCase(), member);
  }

  return {
    allowCompactLegacyB0501Person: Boolean(input.allowCompactLegacyB0501Person),
    allowCompactLegacyB0501QcoEuid: Boolean(
      input.allowCompactLegacyB0501QcoEuid
    ),
    allowCompactLegacyBareIctService: Boolean(
      input.allowCompactLegacyBareIctService
    ),
    allowCompactLegacyBoolean: Boolean(input.allowCompactLegacyBoolean),
    allowLegacyProviderShorthands: Boolean(input.allowLegacyProviderShorthands),
    allowedPrefixes: [input.prefix],
    column: input.column,
    domainSummary: input.domainSummary,
    example: input.example,
    isValidMember: (_prefix, member) => input.members.has(member),
    resolveCanonicalMember: (_prefix, rawMember) =>
      lowerToCanonical.get(rawMember.toLowerCase()) ?? null,
    template: input.template,
  };
};

const cdeMakeXCodeSpec = (input) => ({
  allowedPrefixes: input.allowedPrefixes,
  column: input.column,
  domainSummary: input.domainSummary,
  example: input.example,
  isValidMember: (_prefix, member) =>
    input.allowQx
      ? cdeIsQxOrXNumericMember(member)
      : cdeIsXNumericMember(member),
  resolveCanonicalMember: (_prefix, rawMember) => {
    const lowered = rawMember.toLowerCase();

    if (
      input.allowQx
        ? cdeIsQxOrXNumericMember(lowered)
        : cdeIsXNumericMember(lowered)
    ) {
      return lowered;
    }

    return null;
  },
  template: input.template,
});

const cdeMakeQcoSpec = (
  template,
  column,
  allowLegacyProviderShorthands,
  allowCompactLegacyB0501QcoEuid = false
) =>
  cdeMakeFixedSetSpec({
    allowCompactLegacyB0501QcoEuid,
    allowLegacyProviderShorthands,
    column,
    domainSummary: "provider identifier code type (eba_qCO:qx2000..qx2005)",
    example: "eba_qCO:qx2000",
    members: CDE_VALID_EBA_QCO_MEMBERS,
    prefix: "eba_qCO",
    template,
  });

const cdeMakeIctServiceSpec = (
  template,
  column,
  allowCompactLegacyBareIctService = false
) =>
  cdeMakeFixedSetSpec({
    allowCompactLegacyBareIctService,
    column,
    domainSummary: "ICT service type (eba_TA:S01..eba_TA:S19)",
    example: "eba_TA:S01",
    members: CDE_VALID_EBA_TA_ICT_SERVICE_MEMBERS,
    prefix: "eba_TA",
    template,
  });

const cdeMakeBooleanSpec = (
  template,
  column,
  allowCompactLegacyBoolean = false
) =>
  cdeMakeFixedSetSpec({
    allowCompactLegacyBoolean,
    column,
    domainSummary:
      "boolean classification (eba_BT:x28 = Yes / eba_BT:x29 = No)",
    example: "eba_BT:x28",
    members: CDE_VALID_EBA_BT_MEMBERS,
    prefix: "eba_BT",
    template,
  });

const cdeMakeTriStateBooleanSpec = (
  template,
  column,
  allowCompactLegacyBoolean = false
) =>
  cdeMakeFixedSetSpec({
    allowCompactLegacyBoolean,
    column,
    domainSummary:
      "boolean classification (eba_BT:x28 = Yes / eba_BT:x29 = No / eba_BT:x21 = Assessment not performed)",
    example: "eba_BT:x28",
    members: CDE_VALID_EBA_BT_TRI_STATE_MEMBERS,
    prefix: "eba_BT",
    template,
  });

const CDE_B0601_CRITICALITY_SPEC = {
  allowedPrefixes: ["eba_BT", "eba_ZZ"],
  column: "c0050",
  domainSummary: "criticality assessment (eba_BT:x28/x29 or eba_ZZ:x...)",
  example: "eba_BT:x28",
  isValidMember: (prefix, member) =>
    prefix === "eba_BT"
      ? CDE_VALID_EBA_BT_MEMBERS.has(member)
      : cdeIsXNumericMember(member),
  resolveCanonicalMember: (prefix, rawMember) => {
    const lowered = rawMember.toLowerCase();

    if (prefix === "eba_BT") {
      return CDE_VALID_EBA_BT_MEMBERS.has(lowered) ? lowered : null;
    }

    return cdeIsXNumericMember(lowered) ? lowered : null;
  },
  template: "B_06.01",
};

const CDE_STATIC_SPECS_BY_TEMPLATE = Object.freeze({
  "B_01.01": [
    cdeMakeCountrySpec("B_01.01", "c0030", false),
    cdeMakeXCodeSpec({
      allowedPrefixes: ["eba_CT"],
      column: "c0040",
      domainSummary: "financial entity type (eba_CT:x...)",
      example: "eba_CT:x12",
      template: "B_01.01",
    }),
  ],
  "B_01.02": [
    cdeMakeCountrySpec("B_01.02", "c0030", false),
    cdeMakeXCodeSpec({
      allowedPrefixes: ["eba_CT"],
      column: "c0040",
      domainSummary: "financial entity type (eba_CT:x...)",
      example: "eba_CT:x12",
      template: "B_01.02",
    }),
    cdeMakeFixedSetSpec({
      column: "c0050",
      domainSummary:
        "entity group hierarchy (eba_RP:x21, x53, x551, x56, x210)",
      example: "eba_RP:x21",
      members: CDE_VALID_B0102_HIERARCHY_MEMBERS,
      prefix: "eba_RP",
      template: "B_01.02",
    }),
  ],
  "B_01.03": [cdeMakeCountrySpec("B_01.03", "c0040", false)],
  "B_02.01": [
    cdeMakeFixedSetSpec({
      column: "c0020",
      domainSummary:
        "contractual arrangement type (eba_CO:x1, eba_CO:x2, eba_CO:x3)",
      example: "eba_CO:x1",
      members: CDE_VALID_B0201_CONTRACT_TYPE_MEMBERS,
      prefix: "eba_CO",
      template: "B_02.01",
    }),
    cdeMakeCurrencySpec("B_02.01", "c0040"),
  ],
  "B_03.02": [cdeMakeQcoSpec("B_03.02", "c0030", true)],
  "B_04.01": [
    cdeMakeFixedSetSpec({
      column: "c0030",
      domainSummary:
        "nature of entity making use (eba_ZZ:x838 = branch, eba_ZZ:x839 = non-branch)",
      example: "eba_ZZ:x839",
      members: CDE_VALID_B0401_NATURE_MEMBERS,
      prefix: "eba_ZZ",
      template: "B_04.01",
    }),
  ],
});

const CDE_B0102_CURRENCY_SPEC = cdeMakeCurrencySpec("B_01.02", "c0100");

const CDE_B0202_OFFICIAL_SPECS = [
  cdeMakeQcoSpec("B_02.02", "c0040", false),
  cdeMakeIctServiceSpec("B_02.02", "c0060"),
  cdeMakeXCodeSpec({
    allowedPrefixes: ["eba_ZZ"],
    column: "c0090",
    domainSummary: "reason for termination (eba_ZZ:x...)",
    example: "eba_ZZ:x799",
    template: "B_02.02",
  }),
  cdeMakeCountrySpec("B_02.02", "c0120", false),
  cdeMakeCountrySpec("B_02.02", "c0130", true),
  cdeMakeBooleanSpec("B_02.02", "c0140", false),
  cdeMakeCountrySpec("B_02.02", "c0150", true),
  cdeMakeCountrySpec("B_02.02", "c0160", true),
  cdeMakeXCodeSpec({
    allowedPrefixes: ["eba_ZZ"],
    column: "c0170",
    domainSummary: "data sensitiveness classification (eba_ZZ:x...)",
    example: "eba_ZZ:x793",
    template: "B_02.02",
  }),
  cdeMakeXCodeSpec({
    allowedPrefixes: ["eba_ZZ"],
    column: "c0180",
    domainSummary: "level of reliance classification (eba_ZZ:x...)",
    example: "eba_ZZ:x796",
    template: "B_02.02",
  }),
];

const CDE_B0202_COMPACT_SPECS = [
  cdeMakeCountrySpec("B_02.02", "c0120", false),
  cdeMakeCountrySpec("B_02.02", "c0130", true),
  cdeMakeBooleanSpec("B_02.02", "c0140", true),
  cdeMakeCountrySpec("B_02.02", "c0150", true),
  cdeMakeCountrySpec("B_02.02", "c0160", true),
];

const CDE_B0501_OFFICIAL_SPECS = [
  cdeMakeQcoSpec("B_05.01", "c0020", true),
  cdeMakeQcoSpec("B_05.01", "c0040", true),
  cdeMakeFixedSetSpec({
    column: "c0070",
    domainSummary:
      "ICT provider type of person (eba_CT:x212 = legal person, eba_CT:x213 = individual)",
    example: "eba_CT:x212",
    members: CDE_VALID_B0501_PERSON_TYPE_MEMBERS,
    prefix: "eba_CT",
    template: "B_05.01",
  }),
  cdeMakeCountrySpec("B_05.01", "c0080", false),
  cdeMakeCurrencySpec("B_05.01", "c0090"),
  cdeMakeQcoSpec("B_05.01", "c0120", true),
];

const CDE_B0501_COMPACT_SPECS = [
  cdeMakeQcoSpec("B_05.01", "c0020", true, true),
  cdeMakeFixedSetSpec({
    allowCompactLegacyB0501Person: true,
    column: "c0070",
    domainSummary:
      "ICT provider type of person (eba_CT:x212 = legal person, eba_CT:x213 = individual)",
    example: "eba_CT:x212",
    members: CDE_VALID_B0501_PERSON_TYPE_MEMBERS,
    prefix: "eba_CT",
    template: "B_05.01",
  }),
  cdeMakeCountrySpec("B_05.01", "c0080", false),
];

const CDE_B0502_OFFICIAL_SPECS = [
  cdeMakeIctServiceSpec("B_05.02", "c0020"),
  cdeMakeQcoSpec("B_05.02", "c0040", true),
  cdeMakeQcoSpec("B_05.02", "c0070", true),
];

const CDE_B0502_COMPACT_5COL_SPECS = [
  cdeMakeIctServiceSpec("B_05.02", "c0020", true),
  cdeMakeQcoSpec("B_05.02", "c0040", true),
];

const CDE_B0502_LEGACY_SPECS = [
  cdeMakeQcoSpec("B_05.02", "c0030", true),
  cdeMakeIctServiceSpec("B_05.02", "c0040"),
  cdeMakeQcoSpec("B_05.02", "c0070", true),
];

const CDE_B0601_LICENSED_ACTIVITY_SPEC = cdeMakeXCodeSpec({
  allowedPrefixes: ["eba_TA", "eba_LA"],
  allowQx: true,
  column: "c0020",
  domainSummary: "licensed activity (eba_TA:x... / eba_LA:x...)",
  example: "eba_TA:x28",
  template: "B_06.01",
});

const CDE_B0601_IMPACT_SPEC = cdeMakeXCodeSpec({
  allowedPrefixes: ["eba_ZZ"],
  column: "c0100",
  domainSummary: "impact of discontinuing function (eba_ZZ:x...)",
  example: "eba_ZZ:x793",
  template: "B_06.01",
});

const CDE_B0701_QCO_ONLY_SPECS = [cdeMakeQcoSpec("B_07.01", "c0030", true)];

const CDE_VALID_B0701_SUBSTITUTABILITY_MEMBERS = new Set([
  "x959",
  "x960",
  "x961",
  "x962",
]);

const CDE_VALID_B0701_NON_SUBSTITUTABLE_REASON_MEMBERS = new Set([
  "x963",
  "x964",
  "x965",
]);

const CDE_VALID_B0701_REINTEGRATION_MEMBERS = new Set([
  "x0",
  "x798",
  "x966",
  "x967",
]);

const CDE_VALID_B0701_DISCONTINUATION_IMPACT_MEMBERS = new Set([
  "x791",
  "x792",
  "x793",
  "x799",
]);

const CDE_B0701_OFFICIAL_SPECS = [
  cdeMakeQcoSpec("B_07.01", "c0030", true),
  cdeMakeIctServiceSpec("B_07.01", "c0040"),
  cdeMakeFixedSetSpec({
    column: "c0050",
    domainSummary:
      "ICT provider substitutability (eba_ZZ:x959, x960, x961, or x962)",
    example: "eba_ZZ:x961",
    members: CDE_VALID_B0701_SUBSTITUTABILITY_MEMBERS,
    prefix: "eba_ZZ",
    template: "B_07.01",
  }),
  cdeMakeFixedSetSpec({
    column: "c0060",
    domainSummary: "reason non-substitutable (eba_ZZ:x963, x964, or x965)",
    example: "eba_ZZ:x963",
    members: CDE_VALID_B0701_NON_SUBSTITUTABLE_REASON_MEMBERS,
    prefix: "eba_ZZ",
    template: "B_07.01",
  }),
  cdeMakeBooleanSpec("B_07.01", "c0080", false),
  cdeMakeFixedSetSpec({
    column: "c0090",
    domainSummary: "reintegration possibility (eba_ZZ:x798, x966, x967, or x0)",
    example: "eba_ZZ:x966",
    members: CDE_VALID_B0701_REINTEGRATION_MEMBERS,
    prefix: "eba_ZZ",
    template: "B_07.01",
  }),
  cdeMakeFixedSetSpec({
    column: "c0100",
    domainSummary:
      "impact of discontinuing ICT services (eba_ZZ:x791, x792, x793, or x799)",
    example: "eba_ZZ:x793",
    members: CDE_VALID_B0701_DISCONTINUATION_IMPACT_MEMBERS,
    prefix: "eba_ZZ",
    template: "B_07.01",
  }),
  cdeMakeTriStateBooleanSpec("B_07.01", "c0110", false),
];

const cdeFormatExpectedPrefixes = (prefixes) =>
  prefixes.map((prefix) => `${prefix}:`).join(" or ");

const cdeDescribeSuppliedDomain = (prefix) => {
  const exact = CDE_EBA_DOMAIN_LABELS.get(prefix);

  if (exact) {
    return exact;
  }

  for (const [key, label] of CDE_EBA_DOMAIN_LABELS.entries()) {
    if (key.toLowerCase() === prefix.toLowerCase()) {
      return label;
    }
  }

  return `EBA domain '${prefix}:'`;
};

const cdeFindCaseInsensitiveAllowedPrefix = (allowedPrefixes, candidate) => {
  const lowered = candidate.toLowerCase();

  for (const allowed of allowedPrefixes) {
    if (allowed.toLowerCase() === lowered) {
      return allowed;
    }
  }

  return null;
};

const cdeIsExactValidCell = (spec, rawValue, isoCountries) => {
  if (rawValue !== rawValue.trim()) {
    return false;
  }

  if (
    spec.allowLegacyProviderShorthands &&
    CDE_LEGACY_PROVIDER_SHORTHANDS.has(rawValue)
  ) {
    return true;
  }

  if (
    spec.allowCompactLegacyBoolean &&
    !rawValue.includes(":") &&
    CDE_LEGACY_COMPACT_BOOLEAN_SHORTHANDS.has(rawValue.toLowerCase())
  ) {
    return true;
  }

  if (
    spec.allowCompactLegacyBareIctService &&
    !rawValue.includes(":") &&
    CDE_VALID_EBA_TA_ICT_SERVICE_MEMBERS.has(rawValue)
  ) {
    return true;
  }

  if (
    spec.allowCompactLegacyB0501Person &&
    !rawValue.includes(":") &&
    CDE_LEGACY_COMPACT_B0501_PERSON_SHORTHANDS.has(rawValue.toLowerCase())
  ) {
    return true;
  }

  if (spec.allowCompactLegacyB0501QcoEuid && rawValue === "eba_qCO:EUID") {
    return true;
  }

  const colonIdx = rawValue.indexOf(":");

  if (colonIdx <= 0) {
    return false;
  }

  const prefix = rawValue.slice(0, colonIdx);

  if (!spec.allowedPrefixes.includes(prefix)) {
    return false;
  }

  const member = rawValue.slice(colonIdx + 1);

  return spec.isValidMember(prefix, member, isoCountries);
};

const evaluateClosedDomainEnumCell = ({
  dataRowNumber,
  isoCountries,
  rawValue,
  rowNumber,
  spec,
  tableFile,
}) => {
  const raw = String(rawValue ?? "");
  const trimmed = raw.trim();

  if (trimmed.length === 0) {
    return null;
  }

  if (cdeIsExactValidCell(spec, raw, isoCountries)) {
    return null;
  }

  const preview = sanitizeEnumValuePreview(raw);
  const expectedPrefixList = cdeFormatExpectedPrefixes(spec.allowedPrefixes);
  const location = `${tableFile} (data row ${dataRowNumber}, row ${rowNumber}, ${spec.column})`;

  const hasOuterWhitespace = raw !== trimmed;

  if (hasOuterWhitespace && cdeIsExactValidCell(spec, trimmed, isoCountries)) {
    return {
      column: spec.column,
      dataRowNumber,
      expectedPrefixes: spec.allowedPrefixes,
      failureKind: "outer_whitespace",
      guidance: `Remove leading or trailing whitespace from ${spec.template}.${spec.column} so it equals exact "${trimmed}" with zero padding spaces.`,
      message: `[enumie: InvalidFactValue] The value '${preview}' in ${location} has leading or trailing whitespace; EBA xBRL-CSV closed-domain ${spec.domainSummary} requires exact '${trimmed}' with no surrounding whitespace.`,
      rowNumber,
      sanitizedPreview: preview,
      suppliedPrefix: null,
      tableFile,
      template: spec.template,
    };
  }

  const colonIdx = trimmed.indexOf(":");

  if (colonIdx === -1) {
    let suggested = null;

    for (const prefix of spec.allowedPrefixes) {
      const canonicalMember = spec.resolveCanonicalMember(
        prefix,
        trimmed,
        isoCountries
      );

      if (canonicalMember !== null) {
        suggested = `${prefix}:${canonicalMember}`;
        break;
      }
    }

    return {
      column: spec.column,
      dataRowNumber,
      expectedPrefixes: spec.allowedPrefixes,
      failureKind: "bare_unprefixed",
      guidance: suggested
        ? `Prefix the bare value in ${spec.template}.${spec.column} with exact "${suggested}" (expected ${expectedPrefixList} for ${spec.domainSummary}).`
        : `Replace unprefixed value '${preview}' in ${spec.template}.${spec.column} with a valid closed-domain code prefixed with ${expectedPrefixList} (for example ${spec.example}).`,
      message: suggested
        ? `[enumie: InvalidFactValue] The bare unprefixed value '${preview}' in ${location} is missing its required EBA domain prefix ${expectedPrefixList}; expected '${suggested}' (${spec.domainSummary}).`
        : `[enumie: InvalidFactValue] The unprefixed value '${preview}' in ${location} is missing its required EBA domain prefix ${expectedPrefixList} (${spec.domainSummary}).`,
      rowNumber,
      sanitizedPreview: preview,
      suppliedPrefix: null,
      tableFile,
      template: spec.template,
    };
  }

  if (colonIdx === 0) {
    return {
      column: spec.column,
      dataRowNumber,
      expectedPrefixes: spec.allowedPrefixes,
      failureKind: "malformed_prefix",
      guidance: `Add the required case-sensitive EBA domain prefix ${expectedPrefixList} before ":" in ${spec.template}.${spec.column} (for example ${spec.example}).`,
      message: `[enumie: InvalidFactValue] The value '${preview}' in ${location} has an empty prefix before ':'; expected ${expectedPrefixList} for ${spec.domainSummary}.`,
      rowNumber,
      sanitizedPreview: preview,
      suppliedPrefix: "",
      tableFile,
      template: spec.template,
    };
  }

  const rawPrefix = trimmed.slice(0, colonIdx);
  const rawMember = trimmed.slice(colonIdx + 1);
  const hasSpaceBeforeColon = cdeIsAsciiWhitespaceOrNbsp(
    rawPrefix.at(-1) ?? ""
  );
  const hasSpaceAfterColon = cdeIsAsciiWhitespaceOrNbsp(rawMember[0] ?? "");

  if (hasSpaceBeforeColon || hasSpaceAfterColon) {
    const compactPrefix = rawPrefix.trim();
    const compactMember = rawMember.trim();
    const matchedPrefix = cdeFindCaseInsensitiveAllowedPrefix(
      spec.allowedPrefixes,
      compactPrefix
    );

    if (matchedPrefix !== null) {
      const canonicalMember = spec.resolveCanonicalMember(
        matchedPrefix,
        compactMember,
        isoCountries
      );

      if (canonicalMember !== null) {
        const canonical = `${matchedPrefix}:${canonicalMember}`;

        return {
          column: spec.column,
          dataRowNumber,
          expectedPrefixes: spec.allowedPrefixes,
          failureKind: "whitespace_around_colon",
          guidance: `Remove whitespace around ":" in ${spec.template}.${spec.column} and report exact "${canonical}" with zero spaces after the EBA domain colon.`,
          message: `[enumie: InvalidFactValue] The value '${preview}' in ${location} contains forbidden whitespace around the ':' separator; expected exact '${canonical}' (${spec.domainSummary}).`,
          rowNumber,
          sanitizedPreview: preview,
          suppliedPrefix: compactPrefix,
          tableFile,
          template: spec.template,
        };
      }

      return {
        column: spec.column,
        dataRowNumber,
        expectedPrefixes: spec.allowedPrefixes,
        failureKind: "whitespace_around_colon",
        guidance: `Remove whitespace around ":" and replace invalid member '${sanitizeEnumValuePreview(compactMember)}' in ${spec.template}.${spec.column} with a valid ${spec.domainSummary} code (for example ${spec.example}).`,
        message: `[enumie: InvalidFactValue] The value '${preview}' in ${location} contains forbidden whitespace around ':' and invalid domain member '${sanitizeEnumValuePreview(compactMember)}' for expected ${expectedPrefixList} (${spec.domainSummary}).`,
        rowNumber,
        sanitizedPreview: preview,
        suppliedPrefix: compactPrefix,
        tableFile,
        template: spec.template,
      };
    }

    const isOtherEba = cdeIsEbaPrefixToken(compactPrefix);

    return {
      column: spec.column,
      dataRowNumber,
      expectedPrefixes: spec.allowedPrefixes,
      failureKind: "whitespace_around_colon",
      guidance: isOtherEba
        ? `Remove whitespace around ":" and fix the swapped/wrong EBA domain prefix in ${spec.template}.${spec.column}: supplied '${compactPrefix}:' (${cdeDescribeSuppliedDomain(compactPrefix)}), expected ${expectedPrefixList} (for example ${spec.example}).`
        : `Remove whitespace around ":" and use a valid closed-domain code with prefix ${expectedPrefixList} in ${spec.template}.${spec.column} (for example ${spec.example}).`,
      message: isOtherEba
        ? `[enumie: InvalidFactValue] The value '${preview}' in ${location} contains forbidden whitespace around ':' and wrong domain prefix '${compactPrefix}:' where ${expectedPrefixList} is expected (${spec.domainSummary}).`
        : `[enumie: InvalidFactValue] The value '${preview}' in ${location} contains forbidden whitespace around ':' and invalid prefix '${sanitizeEnumValuePreview(compactPrefix)}:'; expected ${expectedPrefixList} (${spec.domainSummary}).`,
      rowNumber,
      sanitizedPreview: preview,
      suppliedPrefix: compactPrefix,
      tableFile,
      template: spec.template,
    };
  }

  if (spec.allowedPrefixes.includes(rawPrefix)) {
    if (rawMember.length === 0) {
      return {
        column: spec.column,
        dataRowNumber,
        expectedPrefixes: spec.allowedPrefixes,
        failureKind: "empty_member",
        guidance: `Populate a valid domain member after "${rawPrefix}:" in ${spec.template}.${spec.column} (for example ${spec.example}), or leave the cell blank if optional.`,
        message: `[enumie: InvalidFactValue] The value '${preview}' in ${location} is missing a domain member after '${rawPrefix}:'; expected a valid ${spec.domainSummary} code.`,
        rowNumber,
        sanitizedPreview: preview,
        suppliedPrefix: rawPrefix,
        tableFile,
        template: spec.template,
      };
    }

    const canonicalMember = spec.resolveCanonicalMember(
      rawPrefix,
      rawMember,
      isoCountries
    );

    if (canonicalMember !== null && canonicalMember !== rawMember) {
      const canonical = `${rawPrefix}:${canonicalMember}`;

      return {
        column: spec.column,
        dataRowNumber,
        expectedPrefixes: spec.allowedPrefixes,
        failureKind: "wrong_member_casing",
        guidance: `Fix member casing in ${spec.template}.${spec.column} to exact case-sensitive "${canonical}".`,
        message: `[enumie: InvalidFactValue] The value '${preview}' in ${location} has invalid member casing under '${rawPrefix}:'; EBA DPM 4.0 is case-sensitive and requires exact '${canonical}'.`,
        rowNumber,
        sanitizedPreview: preview,
        suppliedPrefix: rawPrefix,
        tableFile,
        template: spec.template,
      };
    }

    return {
      column: spec.column,
      dataRowNumber,
      expectedPrefixes: spec.allowedPrefixes,
      failureKind: "unknown_member",
      guidance: `Replace '${preview}' in ${spec.template}.${spec.column} with a valid closed-domain member of ${spec.domainSummary} (for example ${spec.example}).`,
      message: `[enumie: InvalidFactValue] The value '${preview}' in ${location} is not a valid closed-domain member under '${rawPrefix}:' (expected ${spec.domainSummary}).`,
      rowNumber,
      sanitizedPreview: preview,
      suppliedPrefix: rawPrefix,
      tableFile,
      template: spec.template,
    };
  }

  const matchedCaseInsensitivePrefix = cdeFindCaseInsensitiveAllowedPrefix(
    spec.allowedPrefixes,
    rawPrefix
  );

  if (matchedCaseInsensitivePrefix !== null) {
    const canonicalMember = spec.resolveCanonicalMember(
      matchedCaseInsensitivePrefix,
      rawMember,
      isoCountries
    );
    const canonical =
      canonicalMember !== null
        ? `${matchedCaseInsensitivePrefix}:${canonicalMember}`
        : null;

    return {
      column: spec.column,
      dataRowNumber,
      expectedPrefixes: spec.allowedPrefixes,
      failureKind: "wrong_prefix_casing",
      guidance: canonical
        ? `Fix the case-sensitive EBA prefix in ${spec.template}.${spec.column} from "${rawPrefix}:" to "${matchedCaseInsensitivePrefix}:" -> "${canonical}".`
        : `Fix the case-sensitive EBA prefix in ${spec.template}.${spec.column} from "${rawPrefix}:" to "${matchedCaseInsensitivePrefix}:" and provide a valid ${spec.domainSummary} member (for example ${spec.example}).`,
      message: canonical
        ? `[enumie: InvalidFactValue] The value '${preview}' in ${location} uses wrong-case prefix '${rawPrefix}:'; EBA DPM 4.0 requires exact case-sensitive '${matchedCaseInsensitivePrefix}:' (expected '${canonical}').`
        : `[enumie: InvalidFactValue] The value '${preview}' in ${location} uses wrong-case prefix '${rawPrefix}:' (expected exact '${matchedCaseInsensitivePrefix}:') and invalid member '${sanitizeEnumValuePreview(rawMember)}' (${spec.domainSummary}).`,
      rowNumber,
      sanitizedPreview: preview,
      suppliedPrefix: rawPrefix,
      tableFile,
      template: spec.template,
    };
  }

  if (cdeIsEbaPrefixToken(rawPrefix)) {
    return {
      column: spec.column,
      dataRowNumber,
      expectedPrefixes: spec.allowedPrefixes,
      failureKind: "wrong_domain_prefix",
      guidance: `Check for swapped columns in ${spec.template}: ${spec.column} expects ${expectedPrefixList} (${spec.domainSummary}, e.g. ${spec.example}), not '${rawPrefix}:' (${cdeDescribeSuppliedDomain(rawPrefix)}).`,
      message: `[enumie: InvalidFactValue] Swapped column or wrong EBA domain prefix in ${location}: value '${preview}' uses prefix '${rawPrefix}:' (${cdeDescribeSuppliedDomain(rawPrefix)}), but ${spec.template}.${spec.column} requires ${expectedPrefixList} (${spec.domainSummary}).`,
      rowNumber,
      sanitizedPreview: preview,
      suppliedPrefix: rawPrefix,
      tableFile,
      template: spec.template,
    };
  }

  return {
    column: spec.column,
    dataRowNumber,
    expectedPrefixes: spec.allowedPrefixes,
    failureKind: "malformed_prefix",
    guidance: `Replace '${preview}' in ${spec.template}.${spec.column} with a valid closed-domain code using exact prefix ${expectedPrefixList} (for example ${spec.example}).`,
    message: `[enumie: InvalidFactValue] The value '${preview}' in ${location} uses unrecognized prefix '${sanitizeEnumValuePreview(rawPrefix)}:'; expected ${expectedPrefixList} (${spec.domainSummary}).`,
    rowNumber,
    sanitizedPreview: preview,
    suppliedPrefix: rawPrefix,
    tableFile,
    template: spec.template,
  };
};

const cdeIsLegacyPlainNumericAsset = (raw) =>
  /^-?\d+(?:\.\d+)?$/u.test(String(raw ?? "").trim());

const cdeResolveSpecsForRow = ({ code, columnSet, context, row, table }) => {
  if (code === "B_01.02") {
    const base = CDE_STATIC_SPECS_BY_TEMPLATE["B_01.02"] ?? [];
    const hasC0110 = columnSet.has("c0110");
    const rawC0100 = context.readRawCell(row, ["c0100"]);

    if (
      hasC0110 ||
      (rawC0100.trim().length > 0 && !cdeIsLegacyPlainNumericAsset(rawC0100))
    ) {
      return [...base, CDE_B0102_CURRENCY_SPEC];
    }

    return base;
  }

  if (code === "B_02.02") {
    return context.isOfficialB0202Layout(table, row.values)
      ? CDE_B0202_OFFICIAL_SPECS
      : CDE_B0202_COMPACT_SPECS;
  }

  if (code === "B_05.01") {
    const isOfficialB0501 =
      columnSet.has("c0060") ||
      columnSet.has("c0090") ||
      columnSet.has("c0100") ||
      columnSet.has("c0110") ||
      columnSet.has("c0120");

    return isOfficialB0501 ? CDE_B0501_OFFICIAL_SPECS : CDE_B0501_COMPACT_SPECS;
  }

  if (code === "B_05.02") {
    if (context.isB0502ServiceTypeInC0020(row.values, context.providerKeys)) {
      const hasStandard7Col = columnSet.has("c0060") || columnSet.has("c0070");

      return hasStandard7Col
        ? CDE_B0502_OFFICIAL_SPECS
        : CDE_B0502_COMPACT_5COL_SPECS;
    }

    return CDE_B0502_LEGACY_SPECS;
  }

  if (code === "B_06.01") {
    const specs = [];
    const hasC0050 = columnSet.has("c0050");
    const hasC0100 = columnSet.has("c0100");
    const entityCol = context.resolveB0601EntityColumn(
      row.values,
      context.entityKeys
    );

    if (entityCol === "c0040" && hasC0050) {
      specs.push(CDE_B0601_LICENSED_ACTIVITY_SPEC);
    }

    if (hasC0050) {
      specs.push(CDE_B0601_CRITICALITY_SPEC);
    }

    if (hasC0100) {
      specs.push(CDE_B0601_IMPACT_SPEC);
    }

    return specs;
  }

  if (code === "B_07.01") {
    const isOfficialB0701 =
      columnSet.has("c0050") ||
      columnSet.has("c0090") ||
      columnSet.has("c0100") ||
      columnSet.has("c0110");

    if (isOfficialB0701) {
      return CDE_B0701_OFFICIAL_SPECS;
    }

    return columnSet.has("c0030") ? CDE_B0701_QCO_ONLY_SPECS : [];
  }

  return CDE_STATIC_SPECS_BY_TEMPLATE[code] ?? [];
};

const CDE_TEMPLATE_EVALUATION_ORDER = Object.freeze([
  "B_01.01",
  "B_01.02",
  "B_01.03",
  "B_02.01",
  "B_02.02",
  "B_03.02",
  "B_04.01",
  "B_05.01",
  "B_05.02",
  "B_06.01",
  "B_07.01",
]);

const collectClosedDomainEnumIssues = (pkg, context) => {
  const issues = [];

  for (const code of CDE_TEMPLATE_EVALUATION_ORDER) {
    const table = pkg.tables[code];

    if (!table || table.rows.length === 0) {
      continue;
    }

    const tableFile =
      table.filePath || table.fileName || `reports/${code.toLowerCase()}.csv`;
    const columnSet = new Set(table.columns.map((col) => col.toLowerCase()));

    for (let idx = 0; idx < table.rows.length; idx += 1) {
      const row = table.rows[idx];

      if (!row) {
        continue;
      }

      const dataRowNumber = idx + 1;
      const specs = cdeResolveSpecsForRow({
        code,
        columnSet,
        context,
        row,
        table,
      });

      for (const spec of specs) {
        if (!columnSet.has(spec.column)) {
          continue;
        }

        const rawValue = context.readRawCell(row, [spec.column]);

        const issue = evaluateClosedDomainEnumCell({
          dataRowNumber,
          isoCountries: context.isoCountries,
          rawValue,
          rowNumber: row.rowNumber,
          spec,
          tableFile,
        });

        if (issue !== null) {
          issues.push(issue);
        }
      }
    }
  }

  return issues;
};

// --- validator.mjs ---

const ENTITY_ID_PARAM_PATTERN =
  /^rs:(?<lei>[A-Z0-9]{18}(?:0[2-9]|[1-8][0-9]|9[0-8]))(?:\.(?:IND|CON|SUB))?$/u;
const PLAIN_NUMBER_PATTERN = /^-?\d+(?:\.\d+)?$/u;
const STRICT_NON_NEGATIVE_NUMERIC_PATTERN = /^\d+(?:\.\d+)?$/u;
const EBA_RULE_2_18_MIN_MONETARY_DECIMALS = -4;
const XBRL_DECIMALS_CANONICAL_INTEGER_PATTERN = /^(?:0|-?[1-9][0-9]*)$/u;
const STRICT_NON_NEGATIVE_INTEGER_PATTERN = /^\d+$/u;
const LEI_TYPE_INDICATORS = new Set(["", "LEI", "EBA_QCO:QX2000"]);
const EBA_GA_NOT_APPLICABLE_CODE = "eba_GA:qx2007";
const VALID_EBA_GA_CODE_PATTERN = /^eba_GA:[A-Z]{2}$/u;
const VALID_EBA_CT_CODE_PATTERN = /^eba_CT:x\d+$/u;
const VALID_EBA_QCO_CODE_PATTERN = /^eba_qCO:qx200[0-5]$/u;
const BARE_UPPERCASE_ISO2_PATTERN = /^[A-Z]{2}$/u;
const LEGACY_PROVIDER_CODE_SHORTHANDS = new Set([
  "CRN",
  "EUID",
  "LEI",
  "PNR",
  "VAT",
]);
const BRIS_EUID_COUNTRY_PREFIXES = new Set([...EEA_COUNTRY_CODES, "EL"]);
const MISTYPED_LEI_IN_EUID_PATTERN = /^[A-Z0-9]{18}[0-9]{2}$/u;

const parseXbrlDecimalsValue = (raw) => {
  const value = String(raw ?? "");

  if (value === "#none") {
    return { kind: "none" };
  }

  if (!XBRL_DECIMALS_CANONICAL_INTEGER_PATTERN.test(value)) {
    return { kind: "invalid" };
  }

  if (value === "0") {
    return {
      isBelowMinMonetary: false,
      isZero: true,
      kind: "integer",
      raw: value,
    };
  }

  const isNegative = value.startsWith("-");
  const isBelowMinMonetary =
    isNegative &&
    (value.length > 2 || Number(value) < EBA_RULE_2_18_MIN_MONETARY_DECIMALS);

  return {
    isBelowMinMonetary,
    isZero: false,
    kind: "integer",
    raw: value,
  };
};

const isValidExactEbaGaCode = (raw) =>
  raw === EBA_GA_NOT_APPLICABLE_CODE ||
  (VALID_EBA_GA_CODE_PATTERN.test(raw) && ISO_COUNTRY_CODES.has(raw.slice(7)));

const isFalsyStorageFlag = (raw) => {
  const lower = String(raw ?? "")
    .trim()
    .toLowerCase();

  return (
    lower === "false" ||
    lower === "no" ||
    lower === "n" ||
    lower === "0" ||
    lower === "eba_bt:x29" ||
    lower === "x29"
  );
};

const serializeCompositeKey = (parts) =>
  JSON.stringify(parts.map((part) => String(part ?? "").toUpperCase()));

const isStrictNonNegativeNumeric = (raw) =>
  STRICT_NON_NEGATIVE_NUMERIC_PATTERN.test(raw) && Number.isFinite(Number(raw));

const isStrictNonNegativeInteger = (raw) =>
  STRICT_NON_NEGATIVE_INTEGER_PATTERN.test(raw);

const readCell = (values, candidates) => {
  for (const key of candidates) {
    if (Object.hasOwn(values, key)) {
      const direct = values[key];

      if (direct !== undefined) {
        return direct.trim();
      }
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

const readRawCell = (row, candidates) => {
  const source = row.rawValues ?? row.values;

  for (const key of candidates) {
    if (Object.hasOwn(source, key)) {
      const direct = source[key];

      if (direct !== undefined) {
        return direct;
      }
    }

    const lowerTarget = key.toLowerCase();

    for (const [colName, cellValue] of Object.entries(source)) {
      if (colName.toLowerCase() === lowerTarget) {
        return cellValue;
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
    lower === "eba_bt:x28" ||
    lower === "x28"
  );
};

const ICT_SERVICE_TYPE_PATTERN = /^(?:eba_TA:)?(?:S(?:0?[1-9]|1[0-9])|x\d+)$/iu;

const LINKED_CONTRACT_KEYWORDS = [
  "subsequent",
  "associated",
  "supplementary",
  "linked",
  "sub-contract",
  "subcontract",
  "addendum",
  "order form",
  "call-off",
  "child",
];

const isOverarchingContractType = (rawType) => {
  const normalized = String(rawType ?? "")
    .trim()
    .toLowerCase();

  return (
    normalized === "eba_co:x2" ||
    normalized === "x2" ||
    normalized === "2" ||
    normalized.includes("master") ||
    normalized.includes("overarching") ||
    normalized.includes("framework")
  );
};

const isLinkedContractType = (rawType) => {
  const normalized = String(rawType ?? "")
    .trim()
    .toLowerCase();

  if (normalized.length === 0) {
    return false;
  }

  if (normalized === "eba_co:x3" || normalized === "x3" || normalized === "3") {
    return true;
  }

  return LINKED_CONTRACT_KEYWORDS.some((keyword) =>
    normalized.includes(keyword)
  );
};

const isOfficialB0202Layout = (table, rowValues) => {
  if (
    hasColumn(table, "c0040") ||
    hasColumn(table, "c0050") ||
    hasColumn(table, "c0060")
  ) {
    return true;
  }

  if (!rowValues) {
    return false;
  }

  const c0020 = readCell(rowValues, ["c0020"]);
  const c0030 = readCell(rowValues, ["c0030"]);

  return (
    isValidLeiSyntax(normalizeLei(c0020)) &&
    !ICT_SERVICE_TYPE_PATTERN.test(c0030)
  );
};

const LICENSED_ACTIVITY_PATTERN = /^(?:eba_LA|eba_TA):/iu;
const CRITICALITY_VALUE_PATTERN =
  /^(?:eba_ZZ:|critical|important|non-critical|low|medium|high)/iu;

const resolveB0601EntityColumn = (values, entityKeys) => {
  const c0020 = readCell(values, ["c0020"]);
  const c0040 = readCell(values, ["c0040"]);

  if (LICENSED_ACTIVITY_PATTERN.test(c0020)) {
    return "c0040";
  }

  const c0040Upper = c0040.toUpperCase();

  if (
    c0040.length > 0 &&
    (isValidLeiSyntax(c0040Upper) || Boolean(entityKeys?.has(c0040Upper)))
  ) {
    return "c0040";
  }

  const c0020Upper = c0020.toUpperCase();

  if (
    c0020.length > 0 &&
    (isValidLeiSyntax(c0020Upper) || Boolean(entityKeys?.has(c0020Upper)))
  ) {
    return "c0020";
  }

  if (
    c0040.length > 0 &&
    !CRITICALITY_VALUE_PATTERN.test(c0040) &&
    c0020.length > 0
  ) {
    return "c0040";
  }

  return "c0020";
};

const B0502_CODE_TYPE_PATTERN = /^(?:LEI|EUID|CRN|VAT|eba_qCO:)/iu;

const DORA_INDEFINITE_SENTINEL_DATE = "9999-12-31";

const INDEFINITE_CONTRACT_DATE_TOKENS = new Set([
  "durée indéterminée",
  "evergreen",
  "indefinite",
  "indefinite term",
  "indéterminée",
  "no end date",
  "no expiration",
  "no expiry",
  "no fixed end date",
  "ongoing",
  "open ended",
  "open-ended",
  "openend",
  "perpetual",
  "unbefristet",
  "unlimited",
]);

const isIndefiniteContractDateToken = (raw) => {
  const normalized = String(raw ?? "")
    .trim()
    .toLowerCase()
    .replaceAll(/\s+/gu, " ");

  return INDEFINITE_CONTRACT_DATE_TOKENS.has(normalized);
};

const LINK_TABLE_QAMI_SPECS = Object.freeze([
  { column: "c0030", factVariableId: "480861", template: "B_02.03" },
  { column: "c0030", factVariableId: "480865", template: "B_03.01" },
  { column: "c0031", factVariableId: "480863", template: "B_03.03" },
]);

const VALID_B0102_HIERARCHY_CODES = new Set([
  "eba_RP:x21",
  "eba_RP:x210",
  "eba_RP:x53",
  "eba_RP:x551",
  "eba_RP:x56",
]);

const VALID_B0401_NATURE_CODES = new Set(["eba_ZZ:x838", "eba_ZZ:x839"]);

const B0401_NOT_APPLICABLE_PATTERN = /^(?:not\s+applicable|n\/a)$/iu;
const B0401_BRANCH_NATURE_CODE = "eba_ZZ:x838";

const isB0401BranchNature = (rawNature) =>
  String(rawNature ?? "").trim() === B0401_BRANCH_NATURE_CODE;

const isB0502ServiceTypeInC0020 = (values, providerKeys) => {
  const c0020 = readCell(values, ["c0020"]);

  if (c0020.length === 0) {
    return false;
  }

  if (ICT_SERVICE_TYPE_PATTERN.test(c0020)) {
    return true;
  }

  const c0030 = readCell(values, ["c0030"]);
  const c0020Upper = c0020.toUpperCase();
  const c0020LooksLikeProvider =
    isValidLeiSyntax(c0020Upper) || Boolean(providerKeys?.has(c0020Upper));

  return (
    !c0020LooksLikeProvider &&
    c0030.length > 0 &&
    !B0502_CODE_TYPE_PATTERN.test(c0030)
  );
};

const resolveB0502ServiceType = (values, providerKeys) => {
  if (isB0502ServiceTypeInC0020(values, providerKeys)) {
    return readCell(values, ["c0020"]);
  }

  const c0040 = readCell(values, ["c0040"]);

  if (c0040.length > 0 && ICT_SERVICE_TYPE_PATTERN.test(c0040)) {
    return c0040;
  }

  return "";
};

const isLeiIdType = (rawType) => {
  const upper = String(rawType ?? "")
    .trim()
    .toUpperCase();

  return LEI_TYPE_INDICATORS.has(upper) || upper.includes("LEI");
};

const pushDiag = (acc, item) => {
  const safeRuleCode = stripDiagnosticControlChars(item.ruleCode);
  const safeTemplate = stripDiagnosticControlChars(item.template);
  const severity = EBA_DEACTIVATED_MARCH_2025_RULE_SET.has(safeRuleCode)
    ? "info"
    : item.severity;

  acc.diagnostics.push({
    column:
      item.column == null ? null : stripDiagnosticControlChars(item.column),
    filePath:
      item.filePath == null ? null : stripDiagnosticControlChars(item.filePath),
    guidance: stripDiagnosticControlChars(item.guidance),
    id: `${safeRuleCode}-${safeTemplate}-${item.rowNumber ?? 0}-${acc.diagnostics.length + 1}`,
    message: stripDiagnosticControlChars(item.message),
    rowNumber: item.rowNumber ?? null,
    ruleCode: safeRuleCode,
    severity,
    template: safeTemplate,
  });
};

const VALID_BASE_LANGUAGE_PATTERN = /^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/u;

const sanitizeActionDiagnosticToken = (raw, maxLength = 48) => {
  const cleaned = String(raw ?? "")
    .replaceAll(/[\p{Cc}\p{Cf}]/gu, " ")
    .replaceAll(/\s+/gu, " ")
    .trim();

  if (cleaned.length <= maxLength) {
    return cleaned;
  }

  return `${cleaned.slice(0, Math.max(1, maxLength - 3))}...`;
};

const sanitizeActionParamKey = (raw) => sanitizeActionDiagnosticToken(raw, 48);

const formatActionDecimalsDisplay = (raw) => {
  if (raw.length === 0) {
    return '"(blank)"';
  }

  if (raw.length > 48 || /[\p{Cc}\p{Cf}]/u.test(raw)) {
    return JSON.stringify(sanitizeActionDiagnosticToken(raw, 48));
  }

  return JSON.stringify(raw);
};

const formatActionBoundedIntegerDisplay = (raw) =>
  raw.length > 32 ? `${raw.slice(0, 29)}...` : raw;

const describeInvalidActionEntityId = (entityId) => {
  if (entityId.length === 0) {
    return {
      guidance:
        "Format entityID strictly as rs:<20-CHAR-LEI>.IND (individual), .CON (consolidated), or .SUB (sub-consolidated) with uppercase ISO 17442 LEI and no surrounding whitespace, e.g. rs:7LTWFZYICNSX8D621K86.IND.",
      message: "Missing required entityID parameter in parameters.csv.",
    };
  }

  const safeEntityId = sanitizeActionDiagnosticToken(entityId, 64);

  if (entityId !== entityId.trim()) {
    return {
      guidance:
        "Remove leading and trailing whitespace from entityID in reports/parameters.csv and format strictly as rs:<20-CHAR-LEI>.IND (individual), .CON (consolidated), or .SUB (sub-consolidated) with uppercase ISO 17442 LEI, e.g. rs:7LTWFZYICNSX8D621K86.IND.",
      message: `Invalid entityID "${safeEntityId}" in parameters.csv: contains forbidden leading or trailing whitespace; expected exact "rs:<20-CHAR-LEI>.IND/.CON/.SUB".`,
    };
  }

  const colonIndex = entityId.indexOf(":");

  if (colonIndex === -1) {
    return {
      guidance:
        'Prefix entityID with the exact lowercase "rs:" namespace required by EBA Filing Rule 2.8 and an uppercase 20-character ISO 17442 LEI (e.g. rs:7LTWFZYICNSX8D621K86.IND or rs:7LTWFZYICNSX8D621K86.CON).',
      message: `Invalid entityID "${safeEntityId}" in parameters.csv: missing required lowercase "rs:" namespace prefix per EBA Filing Rule 2.8 (2.8: InappropriateScheme; expected "rs:<20-CHAR-LEI>.IND/.CON/.SUB").`,
    };
  }

  if (!entityId.startsWith("rs:")) {
    const rawPrefix = entityId.slice(0, colonIndex);
    const prefixLabel =
      sanitizeActionDiagnosticToken(rawPrefix, 32) || "(empty)";

    return {
      guidance: `Replace unbound prefix "${prefixLabel}:" with the exact lowercase "rs:" namespace prefix required by EBA Filing Rule 2.8 (e.g. rs:7LTWFZYICNSX8D621K86.IND, .CON, or .SUB).`,
      message: `Invalid entityID "${safeEntityId}" in parameters.csv: EBA Filing Rule 2.8 (2.8: InappropriateScheme / Unbound prefix: ${prefixLabel}). DORA RoI requires the exact lowercase "rs:" namespace prefix (expected "rs:<20-CHAR-LEI>.IND/.CON/.SUB").`,
    };
  }

  const subjectPart = entityId.slice(colonIndex + 1);

  if (/[a-z]/u.test(subjectPart)) {
    return {
      guidance:
        "Convert the reporting subject in parameters.csv entityID to strict uppercase per EBA Filing Rules v5.10 Rule 3.6 (the reporting subject must be written in uppercase when it contains alphabetic characters, e.g. rs:7LTWFZYICNSX8D621K86.IND or rs:7LTWFZYICNSX8D621K86.CON).",
      message: `Invalid entityID "${safeEntityId}" in parameters.csv: reporting subject contains lowercase alphabetic characters. Per EBA Filing Rules v5.10 Rule 3.6, the reporting subject must be written in uppercase when it contains alphabetic characters.`,
    };
  }

  return {
    guidance:
      "Format entityID strictly as rs:<20-CHAR-LEI>.IND (individual), .CON (consolidated), or .SUB (sub-consolidated) with uppercase ISO 17442 LEI and no surrounding whitespace, e.g. rs:7LTWFZYICNSX8D621K86.IND.",
    message: `Invalid entityID "${safeEntityId}" in parameters.csv; expected "rs:<20-CHAR-LEI>.IND/.CON/.SUB" with uppercase ISO 17442 LEI.`,
  };
};

const buildActionReportJsonIssueDiag = (issue, filePath) => {
  switch (issue.kind) {
    case "invalid_json":
    case "invalid_structure":
    case "invalid_document_info":
    case "invalid_document_type": {
      return {
        column: "reports/report.json",
        filePath,
        guidance: `Include a valid reports/report.json descriptor with documentInfo.documentType set to "https://xbrl.org/2021/xbrl-csv" and documentInfo.extends set to ["${OFFICIAL_EBA_DORA_4_0_EXTENDS_URI}"].`,
        message:
          "reports/report.json is invalid JSON or lacks a valid xBRL-CSV documentInfo.documentType declaration.",
        ruleCode: "Error 103",
        severity: "blocking",
        template: "Package Root",
      };
    }
    case "extends_missing_or_empty": {
      return {
        column: "reports/report.json (extends)",
        filePath,
        guidance: `Set documentInfo.extends in reports/report.json to the single-element array ["${OFFICIAL_EBA_DORA_4_0_EXTENDS_URI}"] per EBA Filing Rules v5.10 (p. 60).`,
        message:
          "reports/report.json is missing a valid documentInfo.extends array (EBA Filing Rules v5.10 p. 60 requires exactly one absolute taxonomy entry-point URL).",
        ruleCode: "Error 103",
        severity: "blocking",
        template: "Package Root",
      };
    }
    case "extends_multiple": {
      return {
        column: "reports/report.json (extends)",
        filePath,
        guidance: `Keep exactly one URL in documentInfo.extends (["${OFFICIAL_EBA_DORA_4_0_EXTENDS_URI}"]) per EBA Filing Rules v5.10 p. 60.`,
        message: `reports/report.json declares ${issue.count ?? "multiple"} URLs in documentInfo.extends; EBA Filing Rules v5.10 (p. 60) mandates a single absolute taxonomy URL.`,
        ruleCode: "Error 103",
        severity: "blocking",
        template: "Package Root",
      };
    }
    case "extends_non_string": {
      return {
        column: "reports/report.json (extends)",
        filePath,
        guidance: `Replace the non-string or empty documentInfo.extends entry in reports/report.json with ["${OFFICIAL_EBA_DORA_4_0_EXTENDS_URI}"].`,
        message:
          "reports/report.json contains a non-string or empty element in documentInfo.extends (EBA Filing Rules v5.10 p. 60).",
        ruleCode: "Error 103",
        severity: "blocking",
        template: "Package Root",
      };
    }
    case "extends_https_protocol": {
      return {
        column: "reports/report.json (extends)",
        filePath,
        guidance: `Change https:// to canonical http:// in reports/report.json documentInfo.extends: ["${OFFICIAL_EBA_DORA_4_0_EXTENDS_URI}"] (XBRL taxonomy identifiers are URI strings, not HTTPS URLs).`,
        message: `reports/report.json uses https:// in documentInfo.extends (${JSON.stringify(issue.value ?? "")}); EBA XBRL taxonomy identifiers require exact canonical http:// ("${OFFICIAL_EBA_DORA_4_0_EXTENDS_URI}").`,
        ruleCode: "Error 103",
        severity: "blocking",
        template: "Package Root",
      };
    }
    case "extends_legacy_3_5": {
      return {
        column: "reports/report.json (extends)",
        filePath,
        guidance: `Update reports/report.json documentInfo.extends from retired draft 3.5 to EBA 4.0: ["${OFFICIAL_EBA_DORA_4_0_EXTENDS_URI}"].`,
        message: `reports/report.json references retired legacy DORA 3.5 taxonomy URI (${JSON.stringify(issue.value ?? "")}); Q1 2027 (2026-12-31) submissions require EBA 4.0 ("${OFFICIAL_EBA_DORA_4_0_EXTENDS_URI}").`,
        ruleCode: "Error 103",
        severity: "blocking",
        template: "Package Root",
      };
    }
    case "extends_unapplied_4_2": {
      return {
        column: "reports/report.json (extends)",
        filePath,
        guidance: `Switch reports/report.json documentInfo.extends back to EBA 4.0 (["${OFFICIAL_EBA_DORA_4_0_EXTENDS_URI}"]); EBA explicitly announced Reporting Framework 4.2 will not be applied for DORA.`,
        message: `reports/report.json references unapplied EBA 4.2 URI (${JSON.stringify(issue.value ?? "")}); EBA explicitly stated DORA 4.2 will not be applied and 2026-12-31 reporting remains on EBA 4.0.`,
        ruleCode: "Error 103",
        severity: "blocking",
        template: "Package Root",
      };
    }
    case "extends_nonexistent_4_3_4_4": {
      return {
        column: "reports/report.json (extends)",
        filePath,
        guidance: `Set reports/report.json documentInfo.extends to EBA 4.0 (["${OFFICIAL_EBA_DORA_4_0_EXTENDS_URI}"]); EBA 4.3 and 4.4 taxonomy packages contain 0 DORA modules and 2026-12-31 reporting remains on EBA 4.0.`,
        message: `reports/report.json references non-existent EBA 4.3/4.4 DORA URI (${JSON.stringify(issue.value ?? "")}); EBA 4.3 and 4.4 taxonomy packages contain no DORA module and 2026-12-31 reporting remains on EBA 4.0.`,
        ruleCode: "Error 103",
        severity: "blocking",
        template: "Package Root",
      };
    }
    case "extends_whitespace": {
      return {
        column: "reports/report.json (extends)",
        filePath,
        guidance: `Remove leading/trailing whitespace from documentInfo.extends so it equals ["${OFFICIAL_EBA_DORA_4_0_EXTENDS_URI}"] exactly.`,
        message: `reports/report.json documentInfo.extends contains leading or trailing whitespace (${JSON.stringify(issue.value ?? "")}); exact canonical string "${OFFICIAL_EBA_DORA_4_0_EXTENDS_URI}" is required.`,
        ruleCode: "Error 103",
        severity: "blocking",
        template: "Package Root",
      };
    }
    default: {
      return {
        column: "reports/report.json (extends)",
        filePath,
        guidance: `Set documentInfo.extends in reports/report.json strictly to ["${OFFICIAL_EBA_DORA_4_0_EXTENDS_URI}"] with no trailing slash or whitespace.`,
        message: `reports/report.json declares invalid documentInfo.extends URI (${JSON.stringify(issue.value ?? "")}); expected exact "${OFFICIAL_EBA_DORA_4_0_EXTENDS_URI}" per EBA Filing Rules v5.10 p. 60.`,
        ruleCode: "Error 103",
        severity: "blocking",
        template: "Package Root",
      };
    }
  }
};

const emitActionAttachmentIssue = (issue, acc) => {
  switch (issue.kind) {
    case "disallowed_top_level_dir": {
      const dirName = issue.detail ?? issue.path;
      const caseHint =
        dirName.toLowerCase() === "attachments"
          ? ` Rename "${dirName}/" to exact lowercase "attachments/".`
          : "";
      pushDiag(acc, {
        column: dirName,
        filePath: issue.path,
        guidance: `Keep only META-INF/, reports/, and exact lowercase attachments/ directly inside the archive root folder per EBA Filing Rules v5.10 (pp. 59–61).${caseHint} Remove any other top-level folder.`,
        message: `Disallowed top-level directory "${issue.path}" inside archive root (EBA Filing Rules v5.10 pp. 59–61 permits only META-INF/, reports/, and exact lowercase attachments/).`,
        ruleCode: "EBA-V510-ATTACHMENTS",
        severity: "blocking",
        template: issue.path,
      });

      return;
    }
    case "nested_directory": {
      pushDiag(acc, {
        column: "attachments/",
        filePath: issue.path,
        guidance:
          "Place all attachment files directly inside <root>/attachments/ with zero nested subdirectories per EBA Filing Rules v5.10 (pp. 59–61).",
        message: `Nested subdirectory or path "${issue.path}" inside attachments/ is forbidden by EBA Filing Rules v5.10 (pp. 59–61).`,
        ruleCode: "EBA-V510-ATTACHMENTS",
        severity: "blocking",
        template: issue.path,
      });

      return;
    }
    case "dotfile_or_invalid_name": {
      pushDiag(acc, {
        column: "attachments/",
        filePath: issue.path,
        guidance:
          "Use clean POSIX filenames without leading dots, backslashes, or control characters inside attachments/, ending in .pdf, .xlsx, .csv, or .zip.",
        message: `Invalid or hidden attachment filename "${issue.path}" inside attachments/ violates EBA Filing Rules v5.10 (pp. 59–61).`,
        ruleCode: "EBA-V510-ATTACHMENTS",
        severity: "blocking",
        template: issue.path,
      });

      return;
    }
    case "disallowed_extension": {
      pushDiag(acc, {
        column: issue.detail ?? "attachments/",
        filePath: issue.path,
        guidance:
          "Convert or remove disallowed attachment files; EBA Filing Rules v5.10 (pp. 59–61) allows only .pdf, .xlsx, .csv, and unencrypted flat .zip files inside attachments/ (macro-enabled .xlsm, legacy .xls, .docx, .exe, etc. are blocked).",
        message: `Disallowed attachment file extension "${issue.detail ?? "unknown"}" at "${issue.path}" (EBA Filing Rules v5.10 pp. 59–61 allows only .pdf, .xlsx, .csv, or .zip).`,
        ruleCode: "EBA-V510-ATTACHMENTS",
        severity: "blocking",
        template: issue.path,
      });

      return;
    }
    case "encrypted_zip": {
      pushDiag(acc, {
        column: "attachments/*.zip",
        filePath: issue.path,
        guidance:
          "Repackage the attachment .zip without password protection or encryption (PKWARE ZipCrypto, strong encryption, and WinZip AES are forbidden by EBA Filing Rules v5.10 pp. 59–61).",
        message: `Encrypted attachment ZIP detected at "${issue.path}": ${issue.detail ?? "password-protected or encrypted ZIP entries are forbidden by EBA Filing Rules v5.10 (pp. 59–61)."}`,
        ruleCode: "EBA-V510-ATTACHMENTS",
        severity: "blocking",
        template: issue.path,
      });

      return;
    }
    case "nested_zip": {
      pushDiag(acc, {
        column: "attachments/*.zip",
        filePath: issue.path,
        guidance:
          "Extract any inner .zip archive so attachments/*.zip contains only flat non-ZIP files (EBA Filing Rules v5.10 pp. 59–61 forbids zip-in-zip nesting).",
        message: `Nested ZIP (zip-in-zip) detected inside "${issue.path}": ${issue.detail ?? "nested .zip files are forbidden by EBA Filing Rules v5.10 (pp. 59–61)."}`,
        ruleCode: "EBA-V510-ATTACHMENTS",
        severity: "blocking",
        template: issue.path,
      });

      return;
    }
    default: {
      pushDiag(acc, {
        column: "attachments/*.zip",
        filePath: issue.path,
        guidance:
          "Rebuild the attachment .zip with a standard compliant ZIP tool within bounded size/entry limits (no polyglot trailing data, path traversal, CRC faults, or ZIP-bomb compression ratios).",
        message: `Malformed or unsafe attachment ZIP at "${issue.path}": ${issue.detail ?? "failed bounded ZIP integrity inspection (EBA Filing Rules v5.10 pp. 59–61)."}`,
        ruleCode: "EBA-V510-ATTACHMENTS",
        severity: "blocking",
        template: issue.path,
      });
    }
  }
};

const validateAttachments = (pkg, acc) => {
  const issues = pkg.manifest.attachmentIssues ?? [];

  if (issues.length === 0) {
    acc.passedChecks += 1;

    return;
  }

  for (const issue of issues) {
    emitActionAttachmentIssue(issue, acc);
  }
};

const validatePackageStructure = (pkg, acc) => {
  const { manifest } = pkg;
  let has103Error = false;

  if (
    manifest.sourceKind === "zip" &&
    typeof manifest.archiveByteLength === "number" &&
    manifest.archiveByteLength > CSSF_MAX_ZIP_BYTES
  ) {
    const sizeMb = (manifest.archiveByteLength / (1024 * 1024)).toFixed(2);
    pushDiag(acc, {
      column: "ZIP Size",
      filePath: manifest.archiveName ?? "package.zip",
      guidance:
        "Keep the compressed .zip package at or below 20 MB for CSSF eDesk upload (CSSF ICTO004). Remove unnecessary attachments or contact the CSSF eDesk helpdesk if a larger register is unavoidable.",
      message: `Compressed ZIP archive size is ${sizeMb} MB, exceeding the CSSF eDesk 20 MB upload limit (CSSF ICTO004).`,
      ruleCode: "ICTO004",
      severity: "warning",
      template: "Package Root",
    });
  }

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

  if (!manifest.hasReportJson) {
    has103Error = true;
    pushDiag(acc, {
      column: "reports/report.json",
      filePath: manifest.reportJsonPath ?? "reports/report.json",
      guidance: `Include a valid reports/report.json descriptor with documentInfo.documentType set to "https://xbrl.org/2021/xbrl-csv" and documentInfo.extends set to ["${OFFICIAL_EBA_DORA_4_0_EXTENDS_URI}"].`,
      message:
        "Missing required reports/report.json taxonomy descriptor inside reports/.",
      ruleCode: "Error 103",
      severity: "blocking",
      template: "Package Root",
    });
  } else if (!manifest.reportJsonValid) {
    has103Error = true;
    const reportJsonFilePath = manifest.reportJsonPath ?? "reports/report.json";
    const reportJsonIssues = manifest.reportJsonIssues ?? [];

    if (reportJsonIssues.length > 0) {
      for (const issue of reportJsonIssues) {
        pushDiag(
          acc,
          buildActionReportJsonIssueDiag(issue, reportJsonFilePath)
        );
      }
    } else {
      pushDiag(acc, {
        column: "reports/report.json",
        filePath: reportJsonFilePath,
        guidance: `Include a valid reports/report.json descriptor with documentInfo.documentType set to "https://xbrl.org/2021/xbrl-csv" and documentInfo.extends set to ["${OFFICIAL_EBA_DORA_4_0_EXTENDS_URI}"].`,
        message:
          "reports/report.json is invalid JSON or lacks a valid xBRL-CSV documentType / extends declaration.",
        ruleCode: "Error 103",
        severity: "blocking",
        template: "Package Root",
      });
    }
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

    const zipNameResult = validateNcaZipFileName(manifest.archiveName);

    if (!zipNameResult.valid) {
      has103Error = true;
      pushDiag(acc, {
        column: "ZIP Filename",
        filePath: manifest.archiveName,
        guidance: zipNameResult.guidance,
        message: zipNameResult.message,
        ruleCode: "Error 103",
        severity: "blocking",
        template: "Package Root",
      });
    }

    if (!manifest.rootFolderMatchesStem) {
      has103Error = true;
      const expectedStem = extractArchiveBaseStem(manifest.archiveName);
      pushDiag(acc, {
        column: "ZIP Root Folder",
        filePath: manifest.archiveName,
        guidance: `Wrap META-INF/ and reports/ inside exactly one top-level directory named "${expectedStem}/" matching the outer .zip filename minus .zip character-for-character (case-sensitive).`,
        message: buildInnerDirMismatchMessage(
          expectedStem,
          manifest.rootFolders
        ),
        ruleCode: "Error 103",
        severity: "blocking",
        template: "Package Root",
      });
    }
  }

  const duplicateEntries = manifest.duplicateEntries ?? [];

  for (const dup of duplicateEntries) {
    has103Error = true;
    pushDiag(acc, {
      column: dup.key,
      filePath: dup.paths[0] ?? manifest.archiveName,
      guidance: `Keep exactly one canonical copy of ${dup.key} in the package and remove all duplicate or nested backup copies (${dup.paths.join(", ")}).`,
      message: `Duplicate archive entry detected for "${dup.key}" across ${dup.paths.length} paths (${dup.paths.join(", ")}), which causes shadowed tables/metadata and triggers NCA Error 103 rejections.`,
      ruleCode: "Error 103",
      severity: "blocking",
      template: "Package Root",
    });
  }

  const nonCanonicalPaths = manifest.nonCanonicalPaths ?? [];

  for (const badPath of nonCanonicalPaths) {
    has103Error = true;
    pushDiag(acc, {
      column: "ZIP Paths",
      filePath: badPath,
      guidance:
        'Place all metadata and template files strictly under canonical "<root>/META-INF/" and "<root>/reports/" directories without nested backup or duplicate folders.',
      message: `Non-canonical nested archive path "${badPath}" detected; nested directories cannot shadow or substitute canonical META-INF/ or reports/ entries (EBA Error 103).`,
      ruleCode: "Error 103",
      severity: "blocking",
      template: "Package Root",
    });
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
        guidance: `Convert "${issue.filePath}" strictly to valid UTF-8 encoding (without BOM) and remove any invalid byte sequences (e.g. Latin-1 / Windows-1252) or corrupted replacement (U+FFFD) characters (EBA Technical Check Error 306).`,
        message: issue.invalidUtf8
          ? `Invalid UTF-8 byte sequence detected in "${issue.filePath}" (EBA Error 306: XBRL instance documents must use UTF-8 encoding).`
          : `Unicode replacement character (U+FFFD) detected in "${issue.filePath}", indicating a corrupted non-UTF-8 encoding (EBA Error 306).`,
        rowNumber: 1,
        ruleCode: "Error 306",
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

  for (const err of pkg.manifest.csvStructuralErrors ?? []) {
    has809Error = true;

    if (err.kind === "unclosed_quote") {
      pushDiag(acc, {
        column: "CSV Quotes",
        filePath: err.filePath,
        guidance:
          'Close all RFC-4180 double-quoted fields properly (escape embedded quotes as "") so subsequent CSV rows are not swallowed.',
        message: `Unclosed double quote reached end-of-file in "${err.filePath}" (EBA Error 809), which can silently merge or swallow subsequent rows.`,
        rowNumber: err.rowNumber,
        ruleCode: "Error 809",
        severity: "blocking",
        template: err.filePath,
      });
    } else {
      pushDiag(acc, {
        column: "CSV Columns",
        filePath: err.filePath,
        guidance:
          "Ensure every non-empty CSV data row has the exact same number of comma-separated columns as the header row (quote fields containing commas and use dot decimals rather than unquoted decimal commas).",
        message: `Ragged CSV row ${err.rowNumber ?? "?"} in "${err.filePath}": found ${err.actualColumns ?? "?"} column(s) instead of the ${err.expectedColumns ?? "?"} declared in the header row (EBA Error 809).`,
        rowNumber: err.rowNumber,
        ruleCode: "Error 809",
        severity: "blocking",
        template: err.filePath,
      });
    }
  }

  if (!has809Error) {
    acc.passedChecks += 1;
  }
};

const validateTableHeaders = (pkg, acc) => {
  let has801Error = false;

  for (const code of DORA_TEMPLATE_CODES) {
    const table = pkg.tables[code];

    if (!table) {
      continue;
    }

    const headers = table.rawHeaders ?? table.columns;
    const allowedSet = new Set(OFFICIAL_DORA_TEMPLATE_HEADERS[code]);
    const seen = new Set();
    const invalidHeaders = [];

    if (headers.length === 0) {
      has801Error = true;
      pushDiag(acc, {
        column: "Header Row",
        filePath: table.filePath,
        guidance: `Add the official lowercase EBA DPM 4.0 header row for ${code} (${OFFICIAL_DORA_TEMPLATE_HEADERS[code].join(",")}) on line 1 without trailing commas or UTF-8 BOM.`,
        message: `Missing CSV header row in ${code} (EBA Error 801: All header column codes must be defined in the schema).`,
        rowNumber: 1,
        ruleCode: "Error 801",
        severity: "blocking",
        template: code,
      });
      continue;
    }

    for (const rawHeader of headers) {
      if (rawHeader === "") {
        invalidHeaders.push('"" (empty trailing column)');
        continue;
      }

      if (rawHeader !== rawHeader.trim() || !allowedSet.has(rawHeader)) {
        invalidHeaders.push(JSON.stringify(rawHeader));
        continue;
      }

      if (seen.has(rawHeader)) {
        invalidHeaders.push(`${JSON.stringify(rawHeader)} (duplicate)`);
        continue;
      }

      seen.add(rawHeader);
    }

    if (invalidHeaders.length > 0) {
      has801Error = true;
      pushDiag(acc, {
        column: invalidHeaders.slice(0, 4).join(", "),
        filePath: table.filePath,
        guidance: `Replace line 1 of reports/${code.toLowerCase()}.csv with exact lowercase EBA DPM 4.0 column codes (${OFFICIAL_DORA_TEMPLATE_HEADERS[code].join(",")}), removing uppercase codes, spaces, human-readable labels, helper columns, and trailing commas.`,
        message: `Invalid CSV header column code(s) [${invalidHeaders.join(", ")}] on row 1 of ${code} (EBA Error 801: All header column codes must be defined in the schema).`,
        rowNumber: 1,
        ruleCode: "Error 801",
        severity: "blocking",
        template: code,
      });
    }
  }

  if (!has801Error) {
    acc.passedChecks += 1;
  }
};

const validateLinkTableQamiFacts = (pkg, acc) => {
  let hasQamiError = false;

  for (const spec of LINK_TABLE_QAMI_SPECS) {
    const table = pkg.tables[spec.template];

    if (!table) {
      continue;
    }

    const populatedRows = table.rows.filter((row) =>
      Object.values(row.values).some(
        (val) => String(val ?? "").trim().length > 0
      )
    );

    if (populatedRows.length === 0) {
      continue;
    }

    if (!hasColumn(table, spec.column)) {
      hasQamiError = true;
      pushDiag(acc, {
        column: spec.column,
        filePath: table.filePath,
        guidance: `Add mandatory EBA 4.0 fact column ${spec.column} (eba_met:qAMI, FactVariable ${spec.factVariableId}) to reports/${spec.template.toLowerCase()}.csv and populate exact lowercase "true" on every data row${spec.template === "B_03.03" ? " (note: B_03.03 intentionally uses non-sequential c0031 per EBA 4.0 and CSSF guidance)" : ""}.`,
        message: `Table ${spec.template} contains ${populatedRows.length} populated data row(s) but omits its sole EBA 4.0 fact column ${spec.column} (eba_met:qAMI); Arelle, CSSF, and EU NCAs read 0 XBRL facts without ${spec.column}=true.`,
        rowNumber: 1,
        ruleCode: "EBA-QAMI-FACT",
        severity: "blocking",
        template: spec.template,
      });
      continue;
    }

    for (const row of populatedRows) {
      const rawVal = readRawCell(row, [spec.column]);

      if (rawVal === "true") {
        continue;
      }

      hasQamiError = true;
      const isBlank = rawVal.trim().length === 0;
      pushDiag(acc, {
        column: spec.column,
        filePath: table.filePath,
        guidance: `Set ${spec.template}.${spec.column} (eba_met:qAMI, FactVariable ${spec.factVariableId}) to exact lowercase xBRL-CSV boolean "true" on every populated data row (never blank, uppercase "TRUE", or non-boolean text${spec.template === "B_03.03" ? "; B_03.03 intentionally uses c0031" : ""}).`,
        message: isBlank
          ? `Blank eba_met:qAMI boolean fact in ${spec.template}.${spec.column} (row ${row.rowNumber}): Arelle, CSSF, and EU NCAs read 0 XBRL facts without canonical lowercase "true".`
          : `Non-canonical eba_met:qAMI boolean fact ${JSON.stringify(rawVal)} in ${spec.template}.${spec.column} (row ${row.rowNumber}): EBA 4.0 xBRL-CSV requires exact lowercase "true" or Arelle/CSSF/NCAs read 0 XBRL facts.`,
        rowNumber: row.rowNumber,
        ruleCode: "EBA-QAMI-FACT",
        severity: "blocking",
        template: spec.template,
      });
    }
  }

  if (!hasQamiError) {
    acc.passedChecks += 1;
  }
};

const isDirectoryPackagePayloadPath = (entryPath) =>
  entryPath
    .replaceAll("\\", "/")
    .split("/")
    .filter(Boolean)
    .some((segment) => {
      const lower = segment.toLowerCase();

      return lower === "reports" || lower === "meta-inf";
    });

const validateFilenamesAndTablePresence = (pkg, acc) => {
  let has720Error = false;
  const reportedFilenamePaths = new Set();

  for (const issue of pkg.filenameIssues) {
    has720Error = true;
    reportedFilenamePaths.add(issue.filePath);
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

  for (const strayPath of pkg.unrecognizedFiles ?? []) {
    if (
      pkg.manifest.sourceKind !== "zip" &&
      !isDirectoryPackagePayloadPath(strayPath)
    ) {
      continue;
    }

    if (reportedFilenamePaths.has(strayPath)) {
      continue;
    }

    has720Error = true;
    const fileName = strayPath.split("/").at(-1) ?? strayPath;
    const containerLabel =
      pkg.manifest.sourceKind === "zip"
        ? "ZIP archive"
        : "report package directory";
    pushDiag(acc, {
      column: fileName,
      filePath: strayPath,
      guidance:
        "Remove all non-taxonomy stray files (such as executables, Thumbs.db, Office lock files, backups, or notes) from the xBRL-CSV package.",
      message: `Unexpected non-taxonomy file "${fileName}" found inside ${containerLabel} at "${strayPath}" (EBA Error 720).`,
      ruleCode: "Error 720",
      severity: "blocking",
      template: strayPath,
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

const isExactFilingIndicatorsHeader = (headers) =>
  headers.length === 2 &&
  headers[0] === "templateID" &&
  headers[1] === "reported";

const validateFilingIndicatorsColumns = (filingIndicators, filePath, acc) => {
  let has702Error = false;
  let headerFailed = false;

  if (
    Array.isArray(filingIndicators.rawHeaders) &&
    !isExactFilingIndicatorsHeader(filingIndicators.rawHeaders)
  ) {
    has702Error = true;
    headerFailed = true;

    const { rawHeaders } = filingIndicators;
    const formattedHeaders = rawHeaders
      .map((cell) => JSON.stringify(cell))
      .join(", ");

    let message = `Invalid FilingIndicators.csv header row: found [${formattedHeaders}] instead of the exact case-sensitive, whitespace-free header "templateID,reported" (EBA Error 702).`;

    if (rawHeaders.length === 0) {
      message =
        'Invalid FilingIndicators.csv header row: missing the exact 2-column header "templateID,reported" (EBA Error 702).';
    } else if (rawHeaders.length !== 2) {
      message = `Invalid FilingIndicators.csv header row: found ${rawHeaders.length} column(s) [${formattedHeaders}] instead of the exact 2-column header "templateID,reported" (EBA Error 702).`;
    }

    pushDiag(acc, {
      column: "templateID,reported",
      filePath,
      guidance:
        'Set line 1 of reports/FilingIndicators.csv strictly to "templateID,reported" with exactly 2 comma-separated columns, exact casing, no leading/trailing spaces, no extra helper columns, and no trailing commas.',
      message,
      rowNumber: 1,
      ruleCode: "Error 702",
      severity: "blocking",
      template: "FilingIndicators.csv",
    });
  }

  for (const row of filingIndicators.rows) {
    if (row.rawColumnCount === undefined || row.rawColumnCount === 2) {
      continue;
    }

    if (headerFailed && row.rowNumber === 1) {
      continue;
    }

    has702Error = true;
    pushDiag(acc, {
      column: "templateID,reported",
      filePath,
      guidance:
        'Ensure every non-empty row in reports/FilingIndicators.csv has exactly 2 comma-separated columns ("B_XX.XX,true") with no trailing commas, no extra helper columns, and no missing reported flag.',
      message: `FilingIndicators.csv row ${row.rowNumber} has ${row.rawColumnCount} column(s) instead of exactly 2 ("templateID,reported") required by EBA Error 702.`,
      rowNumber: row.rowNumber,
      ruleCode: "Error 702",
      severity: "blocking",
      template: "FilingIndicators.csv",
    });
  }

  return has702Error;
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
  const has702Error = validateFilingIndicatorsColumns(
    pkg.filingIndicators,
    filePath,
    acc
  );
  const seenRowByUpperCode = new Map();
  const declaredValidCodes = new Set();
  let has808Error = false;
  let has704Error = false;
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

    if (row.templateId !== rawId) {
      has808Error = true;
      pushDiag(acc, {
        column: "templateID",
        filePath,
        guidance: `Remove leading or trailing whitespace from templateID ${JSON.stringify(row.templateId)} and use exact uppercase "${upperCode}" in reports/FilingIndicators.csv.`,
        message: `Whitespace-padded templateID ${JSON.stringify(row.templateId)} in FilingIndicators.csv; expected exact "${upperCode}" without spaces (EBA Error 808).`,
        rowNumber: row.rowNumber,
        ruleCode: "Error 808",
        severity: "blocking",
        template: "FilingIndicators.csv",
      });
    } else if (rawId !== upperCode) {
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

    const rawReported = row.reported;

    if (rawReported === "false") {
      has808Error = true;
      pushDiag(acc, {
        column: "reported",
        filePath,
        guidance: `Change ${upperCode} to exact lowercase reported=true in reports/FilingIndicators.csv and include a header-only UTF-8 (no BOM) reports/${upperCode.toLowerCase()}.csv file if the table is empty.`,
        message: `Template ${upperCode} is set to reported=false. EBA Error 808 ('All filing indicators have to be sent as true') rejects reported=false even for empty tables.`,
        rowNumber: row.rowNumber,
        ruleCode: "Error 808",
        severity: "blocking",
        template: "FilingIndicators.csv",
      });
    } else if (rawReported !== "true") {
      has704Error = true;
      const rawDisplay =
        rawReported.length === 0 ? "(empty)" : JSON.stringify(rawReported);
      pushDiag(acc, {
        column: "reported",
        filePath,
        guidance: `Set the reported column for ${upperCode} in reports/FilingIndicators.csv to exact lowercase English "true" in UTF-8 without BOM (all 15 ITS (EU) 2024/2956 templates must be declared reported=true with header-only CSVs for empty tables).`,
        message: `Template ${upperCode} has invalid reported value ${rawDisplay} in FilingIndicators.csv (EBA Error 704): ESA/CSSF XBRL-CSV requires exact lowercase English "true" (or "false") in UTF-8 without BOM — never localized Excel booleans (e.g. WAHR/VRAI/WAAR), uppercase TRUE/FALSE, numeric 1/0, whitespace-padded, or empty values.`,
        rowNumber: row.rowNumber,
        ruleCode: "Error 704",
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

  if (!has702Error && !has808Error && !has704Error) {
    acc.passedChecks += 1;
  }

  if (!has703Error) {
    acc.passedChecks += 1;
  }

  return declaredValidCodes.size;
};

const describeInvalidParametersHeader = (rawHeaderLine) => {
  if (rawHeaderLine.startsWith("\uFEFF")) {
    return `Invalid parameters.csv header row: line 1 starts with a hidden UTF-8 Byte Order Mark (\\uFEFF / EF BB BF) before "name,value" (ESA Error 723).`;
  }

  if (rawHeaderLine.includes(";")) {
    return `Invalid parameters.csv header row: found European semicolon delimiter ${JSON.stringify(rawHeaderLine)} instead of exact comma-separated "name,value" (ESA Error 723).`;
  }

  const commaParts = rawHeaderLine.split(",");

  if (rawHeaderLine.endsWith(",") || commaParts.length > 2) {
    return `Invalid parameters.csv header row: found trailing comma or extra column(s) in ${JSON.stringify(rawHeaderLine)} instead of exact 2-column "name,value" (ESA Error 723).`;
  }

  if (
    commaParts.length === 2 &&
    (commaParts[0] ?? "").trim().toLowerCase() === "name" &&
    commaParts[1] !== "value"
  ) {
    return `Invalid parameters.csv header row: found ${JSON.stringify(rawHeaderLine)} where column 2 overwrites literal "value" (never replace "value" with an entity name, LEI, or parameter value; ESA Error 723).`;
  }

  return `Invalid parameters.csv header row: found ${rawHeaderLine.length === 0 ? "(empty line)" : JSON.stringify(rawHeaderLine)} instead of exact lowercase, whitespace-free "name,value" (ESA Error 723).`;
};

const validateParametersHeaderLine = (pkg, filePath, acc) => {
  const rawHeaderLine = pkg.manifest.parametersRawHeaderLine;

  if (rawHeaderLine === undefined || rawHeaderLine === "name,value") {
    return false;
  }

  pushDiag(acc, {
    column: "name,value",
    filePath,
    guidance:
      'Set line 1 of reports/parameters.csv strictly to exact lowercase "name,value" in UTF-8 without BOM, using a comma delimiter with zero leading/trailing whitespace, no trailing commas, no extra columns, and without replacing "value" with an entity name or LEI (CSSF / ESA Error 723).',
    message: describeInvalidParametersHeader(rawHeaderLine),
    rowNumber: 1,
    ruleCode: "Error 723",
    severity: "blocking",
    template: "parameters.csv",
  });

  return true;
};

const validateParameters = (pkg, acc) => {
  const params = pkg.parameters;
  const rows = pkg.parameterRows ?? {};
  const filePath = pkg.manifest.parametersPath ?? "reports/parameters.csv";
  const has723Error = validateParametersHeaderLine(pkg, filePath, acc);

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

  const rawEntityId = Object.hasOwn(pkg.rawParameters ?? {}, "entityID")
    ? pkg.rawParameters.entityID
    : (params.entityID ?? "");
  const entityId = rawEntityId;
  const entityMatch = entityId.match(ENTITY_ID_PARAM_PATTERN);

  if (!entityMatch?.groups?.lei) {
    has714Error = true;
    const { guidance, message } = describeInvalidActionEntityId(entityId);
    pushDiag(acc, {
      column: "entityID",
      filePath,
      guidance,
      message,
      rowNumber: rows.entityID ?? null,
      ruleCode: "Error 714",
      severity: "blocking",
      template: "parameters.csv",
    });
  } else {
    const leiPart = entityMatch.groups.lei;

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
      const b0101 = pkg.tables["B_01.01"];

      if (b0101 && b0101.rows.length > 0) {
        const b0101Leis = collectKeySet(b0101, ["c0010", "lei"]);

        if (b0101Leis.size > 0 && !b0101Leis.has(leiPart.toUpperCase())) {
          has714Error = true;
          const reportedList = [...b0101Leis].join(", ");
          pushDiag(acc, {
            column: "entityID",
            filePath,
            guidance: `Align parameters.csv entityID LEI ("${leiPart}") with the reporting entity LEI declared in B_01.01 c0010 (${reportedList}).`,
            message: `Mismatch between parameters.csv entityID LEI "${leiPart}" and B_01.01 c0010 reporting entity LEI (${reportedList}) (EBA Error 714).`,
            rowNumber: rows.entityID ?? null,
            ruleCode: "Error 714",
            severity: "blocking",
            template: "parameters.csv",
          });
        }
      }
    }
  }

  const rawRefPeriod = Object.hasOwn(pkg.rawParameters ?? {}, "refPeriod")
    ? pkg.rawParameters.refPeriod
    : (params.refPeriod ?? "");

  if (!rawRefPeriod || !isValidReportingPeriodDate(rawRefPeriod)) {
    const safeRefPeriod = sanitizeActionDiagnosticToken(rawRefPeriod);

    has714Error = true;
    pushDiag(acc, {
      column: "refPeriod",
      filePath,
      guidance:
        "Set refPeriod in reports/parameters.csv to a valid reporting period ISO 8601 calendar date (YYYY-MM-DD, year 1970–2999) without leading or trailing whitespace, e.g. 2026-12-31.",
      message: rawRefPeriod
        ? `Invalid refPeriod "${safeRefPeriod}" in parameters.csv; expected a valid reporting period ISO 8601 date YYYY-MM-DD (year 1970–2999) with no surrounding whitespace.`
        : "Missing required refPeriod parameter in parameters.csv.",
      rowNumber: rows.refPeriod ?? null,
      ruleCode: "Error 714",
      severity: "blocking",
      template: "parameters.csv",
    });

    if (rawRefPeriod) {
      pushDiag(acc, {
        column: "refPeriod",
        filePath,
        guidance:
          "Format refPeriod in reports/parameters.csv strictly as a valid ISO 8601 calendar date YYYY-MM-DD (year 1970–2999) with no surrounding whitespace (EBA DPM Technical Check Error 320).",
        message: `Invalid reference date "${safeRefPeriod}" in parameters.csv refPeriod; reference date inside an instance must be a valid YYYY-MM-DD calendar date (EBA Error 320).`,
        rowNumber: rows.refPeriod ?? null,
        ruleCode: "Error 320",
        severity: "blocking",
        template: "parameters.csv",
      });
    }
  }

  const rawBaseCurrency = Object.hasOwn(pkg.rawParameters ?? {}, "baseCurrency")
    ? pkg.rawParameters.baseCurrency
    : (params.baseCurrency ?? "");
  const currencyMatch = rawBaseCurrency.match(/^iso4217:(?<code>[A-Z]{3})$/u);

  if (
    !currencyMatch?.groups?.code ||
    !ISO_CURRENCY_CODES.has(currencyMatch.groups.code)
  ) {
    has714Error = true;
    const stripped = rawBaseCurrency
      .trim()
      .replace(/^iso4217:/iu, "")
      .toUpperCase();
    const suggested = ISO_CURRENCY_CODES.has(stripped)
      ? `iso4217:${stripped}`
      : "iso4217:EUR";
    pushDiag(acc, {
      column: "baseCurrency",
      filePath,
      guidance: `Set baseCurrency in reports/parameters.csv using the exact "iso4217:" prefix and ISO 4217 code without surrounding whitespace (e.g. "${suggested}").`,
      message: rawBaseCurrency
        ? `Invalid baseCurrency "${rawBaseCurrency}" in parameters.csv; expected exact "iso4217:<ISO-4217>" (e.g. "iso4217:EUR").`
        : "Missing required baseCurrency parameter in parameters.csv.",
      rowNumber: rows.baseCurrency ?? null,
      ruleCode: "Error 714",
      severity: "blocking",
      template: "parameters.csv",
    });
  }

  if (Object.hasOwn(params, "baseLanguage")) {
    const rawBaseLanguage = Object.hasOwn(
      pkg.rawParameters ?? {},
      "baseLanguage"
    )
      ? pkg.rawParameters.baseLanguage
      : (params.baseLanguage ?? "");

    if (
      rawBaseLanguage.length === 0 ||
      rawBaseLanguage.length > 20 ||
      !VALID_BASE_LANGUAGE_PATTERN.test(rawBaseLanguage)
    ) {
      has714Error = true;
      pushDiag(acc, {
        column: "baseLanguage",
        filePath,
        guidance:
          'Set optional baseLanguage in reports/parameters.csv to a valid lowercase ISO 639 / BCP 47 language code (such as "en", "de", or "fr") without surrounding whitespace, or omit baseLanguage to inherit the EBA 4.0 dora.json default ("en").',
        message: `Invalid baseLanguage ${JSON.stringify(sanitizeActionParamKey(rawBaseLanguage) || "(blank)")} in reports/parameters.csv (EBA Error 714).`,
        rowNumber: rows.baseLanguage ?? null,
        ruleCode: "Error 714",
        severity: "blocking",
        template: "parameters.csv",
      });
    }
  }

  const duplicateParams = pkg.manifest.duplicateParameters ?? [];
  let hasDuplicateParamError = false;

  if (duplicateParams.length > 0) {
    hasDuplicateParamError = true;

    for (const dup of duplicateParams) {
      const safeKey = sanitizeActionParamKey(dup.key);
      pushDiag(acc, {
        column: safeKey,
        filePath,
        guidance: `Remove duplicate parameter row "${safeKey}" from reports/parameters.csv so each EBA 4.0 parameter appears at most once (OIM xBRL-CSV xbrlce:duplicateParameter / EBA Error 714).`,
        message: `Duplicate parameter "${safeKey}" on row ${dup.rowNumber} in reports/parameters.csv (first defined on row ${dup.firstRowNumber}; forbidden by OIM xBRL-CSV xbrlce:duplicateParameter / EBA Error 714).`,
        rowNumber: dup.rowNumber,
        ruleCode: "xbrlce:duplicateParameter",
        severity: "blocking",
        template: "parameters.csv",
      });
    }
  }

  const unreferencedKeys = Object.keys(params).filter(
    (key) => !OFFICIAL_EBA_DORA_4_0_PARAMETERS.has(key)
  );
  let hasUnreferencedParamError = false;

  if (unreferencedKeys.length > 0) {
    hasUnreferencedParamError = true;
    const maxListed = 10;
    const displayed = unreferencedKeys
      .slice(0, maxListed)
      .map((key) => sanitizeActionParamKey(key));
    const extraCount = unreferencedKeys.length - displayed.length;
    const formattedList =
      extraCount > 0
        ? `${displayed.join(", ")} (+${extraCount} more)`
        : displayed.join(", ");
    const firstKey = unreferencedKeys[0];

    pushDiag(acc, {
      column: displayed.slice(0, 4).join(", "),
      filePath,
      guidance: `Remove unreferenced parameter(s) (${formattedList}) from reports/parameters.csv—such as COREP/FINREP leftovers (decimalsPercentage, decimalsPure) or wrong-case keys—keeping only the 6 exact EBA 4.0 dora.json parameters (entityID, refPeriod, baseCurrency, decimalsInteger, decimalsMonetary, optional baseLanguage).`,
      message: `Unreferenced parameter(s) [${formattedList}] in reports/parameters.csv are forbidden by EBA Filing Rules v5.9/v5.10 (p. 60) and EBA 4.0 dora.json ("final": { "parameters": true }).`,
      rowNumber: firstKey ? (rows[firstKey] ?? null) : null,
      ruleCode: "xbrlce:unreferencedParameter",
      severity: "blocking",
      template: "parameters.csv",
    });
  }

  let hasDecimalsError = false;
  const rawParams = pkg.rawParameters ?? {};

  for (const [paramKey, trimmedParamValue] of Object.entries(params)) {
    if (!paramKey.toLowerCase().startsWith("decimals")) {
      continue;
    }

    const rawVal = Object.hasOwn(rawParams, paramKey)
      ? rawParams[paramKey]
      : trimmedParamValue;
    const val = String(rawVal ?? "");
    const parsed = parseXbrlDecimalsValue(val);

    if (parsed.kind === "invalid") {
      hasDecimalsError = true;
      const safeParamKey =
        sanitizeActionDiagnosticToken(paramKey, 48) || "(blank)";
      pushDiag(acc, {
        column: safeParamKey,
        filePath,
        guidance: `Set "${safeParamKey}" in reports/parameters.csv to a canonical integer (such as 0 or -3) or the exact literal "#none" without leading or trailing whitespace per OIM xBRL-CSV 1.0 Section 3.1.9 (never INF, floats like -3.0, signed zero like -0/+0, leading zeros, plain "none", or blank).`,
        message: `Invalid decimals value ${formatActionDecimalsDisplay(val)} for parameter "${safeParamKey}" in reports/parameters.csv (xbrlce:invalidDecimalsValue).`,
        rowNumber: rows[paramKey] ?? null,
        ruleCode: "xbrlce:invalidDecimalsValue",
        severity: "blocking",
        template: "parameters.csv",
      });

      continue;
    }

    if (parsed.kind !== "integer") {
      continue;
    }

    if (paramKey === "decimalsMonetary" && parsed.isBelowMinMonetary) {
      hasDecimalsError = true;
      const displayVal = formatActionBoundedIntegerDisplay(parsed.raw);
      pushDiag(acc, {
        column: "decimalsMonetary",
        filePath,
        guidance:
          'Set "decimalsMonetary" in reports/parameters.csv to a canonical integer >= -4 (such as -4, -3 for thousands, or 0 for exact units) or "#none" per EBA Filing Rule 2.18.',
        message: `Decimals value is too low: decimalsMonetary=${displayVal} in reports/parameters.csv violates EBA Filing Rule 2.18 (minimum precision for monetary items is >= -4 or "#none").`,
        rowNumber: rows[paramKey] ?? null,
        ruleCode: "EBA-2.18",
        severity: "blocking",
        template: "parameters.csv",
      });
    } else if (paramKey === "decimalsInteger" && !parsed.isZero) {
      hasDecimalsError = true;
      const displayVal = formatActionBoundedIntegerDisplay(parsed.raw);
      pushDiag(acc, {
        column: "decimalsInteger",
        filePath,
        guidance:
          'Set "decimalsInteger" in reports/parameters.csv to "0" or "#none" per EBA Filing Rule 2.18 / IntegerItemType.Decimals.',
        message: `Decimal value is not equal to zero: decimalsInteger=${displayVal} in reports/parameters.csv violates EBA Filing Rule 2.18 / IntegerItemType.Decimals (integer items require 0 or "#none").`,
        rowNumber: rows[paramKey] ?? null,
        ruleCode: "EBA-2.18",
        severity: "blocking",
        template: "parameters.csv",
      });
    }
  }

  if (
    !has723Error &&
    !has714Error &&
    !hasDuplicateParamError &&
    !hasUnreferencedParamError &&
    !hasDecimalsError
  ) {
    acc.passedChecks += 1;
  }

  return paramLei;
};

const validateMandatoryEntityTables = (pkg, acc) => {
  const b0101 = pkg.tables["B_01.01"];

  if (b0101 && b0101.rows.length === 0) {
    pushDiag(acc, {
      column: "c0010",
      filePath: b0101.filePath,
      guidance:
        "Populate at least one reporting entity row with a valid 20-character ISO 17442 LEI in mandatory table B_01.01 (EBA VR_2).",
      message:
        "Mandatory table B_01.01 contains 0 data rows; a DORA Register of Information must declare the reporting financial entity (EBA VR_2).",
      rowNumber: null,
      ruleCode: "VR_2",
      severity: "blocking",
      template: "B_01.01",
    });
  }

  const b0102 = pkg.tables["B_01.02"];

  if (b0102 && b0102.rows.length === 0) {
    pushDiag(acc, {
      column: "c0010",
      filePath: b0102.filePath,
      guidance:
        "Populate at least one financial entity row with a valid 20-character ISO 17442 LEI and Total Assets (c0110) in mandatory table B_01.02 (EBA VR_12).",
      message:
        "Mandatory table B_01.02 contains 0 data rows; a DORA Register of Information must list at least one financial entity within scope (EBA VR_12).",
      rowNumber: null,
      ruleCode: "VR_12",
      severity: "blocking",
      template: "B_01.02",
    });
  }
};

const validateCountryEnumCell = ({
  allowNotApplicableCode = false,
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

  if (allowNotApplicableCode && raw === EBA_GA_NOT_APPLICABLE_CODE) {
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
      guidance: allowNotApplicableCode
        ? `Use a valid uppercase 2-letter ISO 3166-1 alpha-2 country code prefixed with "eba_GA:" (e.g. eba_GA:DE, eba_GA:LU, eba_GA:IE) or "eba_GA:qx2007" (Not applicable).`
        : `Use a valid uppercase 2-letter ISO 3166-1 alpha-2 country code prefixed with "eba_GA:" (e.g. eba_GA:DE, eba_GA:LU, eba_GA:IE).`,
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

  if (!isStrictNonNegativeNumeric(raw)) {
    pushDiag(acc, {
      column,
      filePath,
      guidance: `Format numeric value in ${template}.${column} as a plain non-negative number using "." for decimals with no currency symbols, thousands separators, scientific/hex notation, or placeholders like "Not applicable"/"N/A"/"TBD" (e.g. 420000 or 420000.50; CSSF / ESA Error 305).`,
      message: `Invalid numeric fact "${raw}" in ${template}.${column}: numeric field must not be reported with strings, placeholders, currency formatting, scientific/hex notation, or negative values (ESA Error 305).`,
      rowNumber,
      ruleCode: "Error 305",
      severity: "blocking",
      template,
    });
  }
};

const validateStrictIntegerCell = ({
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

  if (!isStrictNonNegativeInteger(raw)) {
    pushDiag(acc, {
      column,
      filePath,
      guidance: `Report a strict whole non-negative integer (digits only, e.g. 0, 30, 90) in ${template}.${column} — never fractional floats (100.5), decimal suffixes (90.0), scientific notation (1e2), hex (0x10), negative values, or placeholders like "Not applicable"/"N/A"/"None"/"-" (CSSF / ESA Error 331).`,
      message: `Invalid integer value "${raw}" in ${template}.${column} on row ${rowNumber}: integer-type metric must be reported with a whole integer (ESA Error 331).`,
      rowNumber,
      ruleCode: "Error 331",
      severity: "blocking",
      template,
    });
  }
};

const normalizeB0502NodeId = (raw) => {
  const trimmed = String(raw ?? "").trim();

  if (trimmed.length === 0) {
    return "";
  }

  const compactLei = normalizeLei(trimmed);

  if (isValidLeiSyntax(compactLei)) {
    return compactLei;
  }

  return trimmed.replaceAll(/\s+/gu, " ").toUpperCase();
};

const canonicalizeB0502Rank = (rawRank) => {
  const trimmed = String(rawRank ?? "").trim();

  if (/^-?\d+$/u.test(trimmed)) {
    const parsed = Number(trimmed);

    return Object.is(parsed, -0) ? "0" : String(parsed);
  }

  return trimmed.toUpperCase();
};

const collectDirectProviderKeys = (pkg) => {
  const directKeys = new Set();

  for (const row of pkg.tables["B_03.02"]?.rows ?? []) {
    const providerId = readCell(row.values, ["c0020"]);

    if (providerId.length > 0) {
      directKeys.add(providerId.toUpperCase());
    }
  }

  const b0202 = pkg.tables["B_02.02"];

  if (b0202) {
    for (const row of b0202.rows) {
      if (!isOfficialB0202Layout(b0202, row.values)) {
        continue;
      }

      const providerId = readCell(row.values, ["c0030"]);

      if (providerId.length > 0) {
        directKeys.add(providerId.toUpperCase());
      }
    }
  }

  const providerKeys = collectKeySet(pkg.tables["B_05.01"], ["c0010"]);

  for (const row of pkg.tables["B_05.02"]?.rows ?? []) {
    if (canonicalizeB0502Rank(readCell(row.values, ["c0050"])) !== "1") {
      continue;
    }

    const providerCol = isB0502ServiceTypeInC0020(row.values, providerKeys)
      ? "c0030"
      : "c0020";
    const providerId = readCell(row.values, [providerCol]);

    if (providerId.length > 0) {
      directKeys.add(providerId.toUpperCase());
    }
  }

  return directKeys;
};

const validateDatesNumbersAndEnums = (pkg, acc) => {
  const beforeCount = acc.diagnostics.length;

  const dateColumnSpecs = [
    { columns: ["c0060"], template: "B_01.01" },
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
          const isIndefiniteB0202EndDate =
            spec.template === "B_02.02" &&
            col === "c0080" &&
            isIndefiniteContractDateToken(val);

          pushDiag(acc, {
            column: col,
            filePath: table.filePath,
            guidance: isIndefiniteB0202EndDate
              ? `Replace "${val}" in B_02.02.c0080 with the official ITS (EU) 2024/2956 indefinite-contract sentinel date "${DORA_INDEFINITE_SENTINEL_DATE}" (CSSF / ESA Error 330).`
              : `Format every date in ${spec.template}.${col} strictly as a real calendar ISO 8601 date YYYY-MM-DD (never DD-MM-YYYY, YYYY-DD-MM, YYYY/MM/DD, DD.MM.YYYY, timestamps, unpadded dates, or impossible calendar dates like 2025-02-29; use "${DORA_INDEFINITE_SENTINEL_DATE}" where ITS (EU) 2024/2956 specifies a sentinel date; CSSF / ESA Error 330).`,
            message: isIndefiniteB0202EndDate
              ? `Indefinite/open-ended contract marker "${val}" in B_02.02.c0080 (row ${row.rowNumber}): ITS (EU) 2024/2956 requires sentinel ISO 8601 date "${DORA_INDEFINITE_SENTINEL_DATE}" instead of free text (ESA Error 330).`
              : `Invalid date "${val}" in ${spec.template}.${col} (row ${row.rowNumber}): date-type metric must be a valid calendar date in strict YYYY-MM-DD format (ESA Error 330).`,
            rowNumber: row.rowNumber,
            ruleCode: "Error 330",
            severity: "blocking",
            template: spec.template,
          });
        }
      }

      if (spec.template === "B_02.02") {
        const startDate = readCell(row.values, ["c0070"]);
        const endDate = readCell(row.values, ["c0080"]);

        if (
          hasColumn(table, "c0080") &&
          startDate.length > 0 &&
          endDate.length === 0
        ) {
          pushDiag(acc, {
            column: "c0080",
            filePath: table.filePath,
            guidance: `Populate the contractual end date in B_02.02.c0080 as YYYY-MM-DD, or enter the official ITS (EU) 2024/2956 indefinite-contract sentinel date "${DORA_INDEFINITE_SENTINEL_DATE}" if the contract has no fixed end date.`,
            message: `Blank contractual end date (c0080) in B_02.02 (row ${row.rowNumber}): enter a YYYY-MM-DD end date or "${DORA_INDEFINITE_SENTINEL_DATE}" for indefinite/open-ended contracts per ITS (EU) 2024/2956.`,
            rowNumber: row.rowNumber,
            ruleCode: "ISO-8601-DATE",
            severity: "warning",
            template: "B_02.02",
          });
        }

        if (
          startDate.length > 0 &&
          endDate.length > 0 &&
          isStrictIsoDate(startDate) &&
          isStrictIsoDate(endDate) &&
          startDate > endDate
        ) {
          pushDiag(acc, {
            column: "c0070 / c0080",
            filePath: table.filePath,
            guidance:
              "Ensure the contractual start date (c0070) is on or before the contractual end date (c0080) in B_02.02.",
            message: `Inverted contractual date range in B_02.02: start date "${startDate}" (c0070) is after end date "${endDate}" (c0080).`,
            rowNumber: row.rowNumber,
            ruleCode: "ISO-8601-DATE",
            severity: "blocking",
            template: "B_02.02",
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

        validateCountryEnumCell({
          acc,
          allowNotApplicableCode:
            spec.template === "B_02.02" &&
            (col === "c0130" || col === "c0150" || col === "c0160"),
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

        if (c0110.length === 0) {
          pushDiag(acc, {
            column: "c0110",
            filePath: b0102.filePath,
            guidance:
              'Report a plain non-negative numeric value in B_01.02.c0110 (never blank or placeholder strings like "Not applicable"/"N/A"; CSSF / ESA Error 305).',
            message: `Missing mandatory numeric value in B_01.02.c0110 on row ${row.rowNumber} (ESA Error 305).`,
            rowNumber: row.rowNumber,
            ruleCode: "Error 305",
            severity: "blocking",
            template: "B_01.02",
          });
        } else {
          validatePlainNumericCell({
            acc,
            column: "c0110",
            filePath: b0102.filePath,
            raw: c0110,
            rowNumber: row.rowNumber,
            template: "B_01.02",
          });
        }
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
      for (const intCol of ["c0100", "c0110"]) {
        validateStrictIntegerCell({
          acc,
          column: intCol,
          filePath: b0202.filePath,
          raw: readCell(row.values, [intCol]),
          rowNumber: row.rowNumber,
          template: "B_02.02",
        });
      }
    }
  }

  const b0501 = pkg.tables["B_05.01"];

  if (b0501) {
    const hasExpenseColumn = hasColumn(b0501, "c0100");
    const directProviderKeys = collectDirectProviderKeys(pkg);

    for (const row of b0501.rows) {
      const providerId = readCell(row.values, ["c0010"]);
      const currencyVal = readCell(row.values, ["c0090"]);
      const expenseVal = readCell(row.values, ["c0100"]);

      validateCurrencyEnumCell({
        acc,
        column: "c0090",
        filePath: b0501.filePath,
        raw: currencyVal,
        rowNumber: row.rowNumber,
        template: "B_05.01",
      });

      if (expenseVal.length === 0) {
        const isDirectProvider =
          providerId.length > 0 &&
          directProviderKeys.has(providerId.toUpperCase());

        if (hasExpenseColumn && (isDirectProvider || currencyVal.length > 0)) {
          pushDiag(acc, {
            column: "c0100",
            filePath: b0501.filePath,
            guidance:
              'Populate B_05.01.c0100 (b_05.01.0100) with a plain non-negative numeric total annual expense for every direct ICT third-party service provider (never leave blank or use placeholders like "Not applicable"/"N/A"; CSSF / ESA Error 305).',
            message: `Missing mandatory numeric total annual expense (c0100) for direct ICT third-party service provider "${providerId || `row ${row.rowNumber}`}" in B_05.01 (ESA Error 305).`,
            rowNumber: row.rowNumber,
            ruleCode: "Error 305",
            severity: "blocking",
            template: "B_05.01",
          });
        }
      } else {
        validatePlainNumericCell({
          acc,
          column: "c0100",
          filePath: b0501.filePath,
          raw: expenseVal,
          rowNumber: row.rowNumber,
          template: "B_05.01",
        });
      }
    }
  }

  const b0502 = pkg.tables["B_05.02"];

  if (b0502) {
    for (const row of b0502.rows) {
      validateStrictIntegerCell({
        acc,
        column: "c0050",
        filePath: b0502.filePath,
        raw: readCell(row.values, ["c0050"]),
        rowNumber: row.rowNumber,
        template: "B_05.02",
      });
    }
  }

  const b0601 = pkg.tables["B_06.01"];

  if (b0601) {
    for (const row of b0601.rows) {
      for (const intCol of ["c0080", "c0090"]) {
        validateStrictIntegerCell({
          acc,
          column: intCol,
          filePath: b0601.filePath,
          raw: readCell(row.values, [intCol]),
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

const validateError503EntityTypes = (pkg, acc) => {
  let hasWarning = false;
  const entityTypeTargets = [
    { column: "c0040", template: "B_01.01" },
    { column: "c0040", template: "B_01.02" },
    { column: "c0070", template: "B_05.01" },
  ];

  for (const target of entityTypeTargets) {
    const table = pkg.tables[target.template];

    if (!table || table.rows.length === 0) {
      continue;
    }

    for (const row of table.rows) {
      const rawValue = readCell(row.values, [target.column]);

      if (rawValue.length === 0 || VALID_EBA_CT_CODE_PATTERN.test(rawValue)) {
        continue;
      }

      hasWarning = true;
      pushDiag(acc, {
        column: target.column,
        filePath: table.filePath,
        guidance: `Report the complete, case-sensitive EBA DPM code with its "eba_CT:" namespace prefix in ${target.template} ${target.column} (for example eba_CT:x318, eba_CT:x12, or eba_CT:x212 — never bare "${rawValue}"; ESA / CSSF Error 503).`,
        message: `Invalid EBA DPM hierarchy value "${rawValue}" in ${target.template} ${target.column} (row ${row.rowNumber}): extensible main property must use a restricted eba_CT:x... code (ESA / CSSF Error 503).`,
        rowNumber: row.rowNumber,
        ruleCode: "Error 503",
        severity: "warning",
        template: target.template,
      });
    }
  }

  return hasWarning;
};

const validateError503GeographyColumns = (pkg, acc) => {
  let hasWarning = false;
  const geographyTargets = [
    { column: "c0030", template: "B_01.01" },
    { column: "c0030", template: "B_01.02" },
    { column: "c0080", template: "B_05.01" },
  ];

  for (const target of geographyTargets) {
    const table = pkg.tables[target.template];

    if (!table || table.rows.length === 0) {
      continue;
    }

    for (const row of table.rows) {
      const rawCountry = readCell(row.values, [target.column]);

      if (
        rawCountry.length === 0 ||
        isValidExactEbaGaCode(rawCountry) ||
        (BARE_UPPERCASE_ISO2_PATTERN.test(rawCountry) &&
          ISO_COUNTRY_CODES.has(rawCountry))
      ) {
        continue;
      }

      hasWarning = true;
      pushDiag(acc, {
        column: target.column,
        filePath: table.filePath,
        guidance: `Replace "${rawCountry}" in ${target.template} ${target.column} with a case-sensitive prefixed ISO 3166-1 alpha-2 EBA geography code (e.g. eba_GA:LU, eba_GA:DE, eba_GA:IE — never plain country names or wrong-case prefixes; ESA / CSSF Error 503).`,
        message: `Invalid geography hierarchy value "${rawCountry}" in ${target.template} ${target.column} (row ${row.rowNumber}): must use a restricted eba_GA:<ISO2> code from the EBA DPM drop-down list (ESA / CSSF Error 503).`,
        rowNumber: row.rowNumber,
        ruleCode: "Error 503",
        severity: "warning",
        template: target.template,
      });
    }
  }

  return hasWarning;
};

const validateError503B0202CountryKeyCell = ({
  acc,
  column,
  filePath,
  rawCountry,
  rowNumber,
  skipBlank,
}) => {
  if (rawCountry.length === 0) {
    if (skipBlank) {
      return false;
    }

    pushDiag(acc, {
      column,
      filePath,
      guidance: `Mandatory key dimension B_02.02 ${column} cannot be left blank. Enter a prefixed ISO 3166-1 alpha-2 country code (e.g. eba_GA:IE, eba_GA:DE) or the official EBA "Not applicable" code eba_GA:qx2007 when unknown (ESA / CSSF Error 503).`,
      message: `Blank mandatory country key dimension in B_02.02 ${column} (row ${rowNumber}): explicit key dimension must be reported with eba_GA:<ISO2> or eba_GA:qx2007 (ESA / CSSF Error 503).`,
      rowNumber,
      ruleCode: "Error 503",
      severity: "warning",
      template: "B_02.02",
    });

    return true;
  }

  if (isValidExactEbaGaCode(rawCountry)) {
    return false;
  }

  pushDiag(acc, {
    column,
    filePath,
    guidance: `Replace "${rawCountry}" in B_02.02 ${column} with a case-sensitive prefixed EBA geography code (e.g. eba_GA:IE, eba_GA:DE, eba_GA:LU) or eba_GA:qx2007 when unknown — never plain country names, bare 2-letter codes, or free-text "Not applicable"/"N/A" (ESA / CSSF Error 503).`,
    message: `Invalid restricted hierarchy value "${rawCountry}" in B_02.02 ${column} (row ${rowNumber}): must use eba_GA:<ISO2> or eba_GA:qx2007 (ESA / CSSF Error 503).`,
    rowNumber,
    ruleCode: "Error 503",
    severity: "warning",
    template: "B_02.02",
  });

  return true;
};

const validateError503B0202Fields = (pkg, acc) => {
  const b0202 = pkg.tables["B_02.02"];

  if (!b0202 || b0202.rows.length === 0) {
    return false;
  }

  let hasWarning = false;
  const hasC0130 = hasColumn(b0202, "c0130");
  const hasC0150 = hasColumn(b0202, "c0150");
  const hasC0160 = hasColumn(b0202, "c0160");

  for (const row of b0202.rows) {
    if (isOfficialB0202Layout(b0202, row.values)) {
      const rawCodeType = readCell(row.values, ["c0040"]);

      if (
        rawCodeType.length > 0 &&
        !VALID_EBA_QCO_CODE_PATTERN.test(rawCodeType)
      ) {
        hasWarning = true;
        pushDiag(acc, {
          column: "c0040",
          filePath: b0202.filePath,
          guidance: `Replace "${rawCodeType}" in B_02.02 c0040 with an exact restricted EBA identifier scheme code from eba_qCO:qx2000..eba_qCO:qx2005 (for example eba_qCO:qx2000 for LEI — never custom national codes like UK_CRN or LU_VAT or unprefixed values; ESA / CSSF Error 503).`,
          message: `Invalid identifier scheme code "${rawCodeType}" in B_02.02 c0040 (row ${row.rowNumber}): must be one of the restricted eba_qCO:qx2000..eba_qCO:qx2005 EBA hierarchy values (ESA / CSSF Error 503).`,
          rowNumber: row.rowNumber,
          ruleCode: "Error 503",
          severity: "warning",
          template: "B_02.02",
        });
      }
    }

    const skipBlankStorageKeys = isFalsyStorageFlag(
      readCell(row.values, ["c0140"])
    );
    const countryKeys = [
      { column: "c0130", present: hasC0130, skipBlank: false },
      { column: "c0150", present: hasC0150, skipBlank: skipBlankStorageKeys },
      { column: "c0160", present: hasC0160, skipBlank: skipBlankStorageKeys },
    ];

    for (const keySpec of countryKeys) {
      if (!keySpec.present) {
        continue;
      }

      const flagged = validateError503B0202CountryKeyCell({
        acc,
        column: keySpec.column,
        filePath: b0202.filePath,
        rawCountry: readCell(row.values, [keySpec.column]),
        rowNumber: row.rowNumber,
        skipBlank: keySpec.skipBlank,
      });

      if (flagged) {
        hasWarning = true;
      }
    }
  }

  return hasWarning;
};

const validateError503ProviderCodeTypes = (pkg, acc) => {
  let hasWarning = false;
  const providerKeys = collectKeySet(pkg.tables["B_05.01"], ["c0010"]);
  const providerCodeTypeTargets = [
    { columns: () => ["c0030"], template: "B_03.02" },
    { columns: () => ["c0020", "c0120"], template: "B_05.01" },
    {
      columns: (rowValues) =>
        isB0502ServiceTypeInC0020(rowValues, providerKeys)
          ? ["c0040", "c0070"]
          : ["c0030", "c0070"],
      template: "B_05.02",
    },
    { columns: () => ["c0030"], template: "B_07.01" },
  ];

  for (const target of providerCodeTypeTargets) {
    const table = pkg.tables[target.template];

    if (!table || table.rows.length === 0) {
      continue;
    }

    for (const row of table.rows) {
      for (const column of target.columns(row.values)) {
        const rawCodeType = readCell(row.values, [column]);

        if (
          rawCodeType.length === 0 ||
          VALID_EBA_QCO_CODE_PATTERN.test(rawCodeType) ||
          LEGACY_PROVIDER_CODE_SHORTHANDS.has(rawCodeType)
        ) {
          continue;
        }

        hasWarning = true;
        pushDiag(acc, {
          column,
          filePath: table.filePath,
          guidance: `Replace "${rawCodeType}" in ${target.template} ${column} with a restricted EBA identifier scheme code from eba_qCO:qx2000..eba_qCO:qx2005 (e.g. eba_qCO:qx2000 for LEI — never custom national codes like UK_CRN or LU_VAT or unprefixed qx200x; ESA / CSSF Error 503).`,
          message: `Invalid provider identifier scheme "${rawCodeType}" in ${target.template} ${column} (row ${row.rowNumber}): must use a restricted eba_qCO:qx2000..eba_qCO:qx2005 EBA hierarchy value (ESA / CSSF Error 503).`,
          rowNumber: row.rowNumber,
          ruleCode: "Error 503",
          severity: "warning",
          template: target.template,
        });
      }
    }
  }

  return hasWarning;
};

const validateError503B0102Hierarchy = (pkg, acc) => {
  const b0102 = pkg.tables["B_01.02"];

  if (!b0102 || b0102.rows.length === 0) {
    return false;
  }

  let hasBlocking = false;

  for (const row of b0102.rows) {
    const rawValue = readRawCell(row, ["c0050"]);

    if (
      rawValue.trim().length === 0 ||
      VALID_B0102_HIERARCHY_CODES.has(rawValue)
    ) {
      continue;
    }

    hasBlocking = true;
    pushDiag(acc, {
      column: "c0050",
      filePath: b0102.filePath,
      guidance: `Replace ${JSON.stringify(rawValue)} in B_01.02 c0050 with one of the 5 exact case-sensitive EBA 4.0 hierarchy codes: eba_RP:x21 (entity not part of a group), eba_RP:x53 (ultimate parent), eba_RP:x551 (intermediate parent), eba_RP:x56 (subsidiary), or eba_RP:x210 (other entity in scope) — never eba_CT:* prefixes or bare codes (ESA / CSSF Error 503).`,
      message: `Invalid entity hierarchy code ${JSON.stringify(rawValue)} in B_01.02 c0050 (row ${row.rowNumber}): EBA 4.0 restricts B_01.02.c0050 strictly to eba_RP:x21, eba_RP:x53, eba_RP:x551, eba_RP:x56, or eba_RP:x210 (ESA / CSSF Error 503).`,
      rowNumber: row.rowNumber,
      ruleCode: "Error 503",
      severity: "blocking",
      template: "B_01.02",
    });
  }

  return hasBlocking;
};

const validateError503B0401Nature = (pkg, acc) => {
  const b0401 = pkg.tables["B_04.01"];

  if (!b0401 || b0401.rows.length === 0) {
    return false;
  }

  let hasBlocking = false;

  for (const row of b0401.rows) {
    const rawValue = readRawCell(row, ["c0030"]);

    if (
      rawValue.trim().length === 0 ||
      VALID_B0401_NATURE_CODES.has(rawValue)
    ) {
      continue;
    }

    hasBlocking = true;
    pushDiag(acc, {
      column: "c0030",
      filePath: b0401.filePath,
      guidance: `Replace ${JSON.stringify(rawValue)} in B_04.01 c0030 with exact case-sensitive eba_ZZ:x838 (branch of a financial entity) or eba_ZZ:x839 (not a branch) — never eba_BT:* codes or Function IDs (ESA / CSSF Error 503 / VR_67–VR_68).`,
      message: `Invalid nature-of-entity code ${JSON.stringify(rawValue)} in B_04.01 c0030 (row ${row.rowNumber}): EBA 4.0 restricts B_04.01.c0030 strictly to eba_ZZ:x838 or eba_ZZ:x839 (ESA / CSSF Error 503 / VR_67–VR_68).`,
      rowNumber: row.rowNumber,
      ruleCode: "Error 503",
      severity: "blocking",
      template: "B_04.01",
    });
  }

  return hasBlocking;
};

const validateEsaError503HierarchyCodes = (pkg, acc) => {
  const hasEntityTypeWarning = validateError503EntityTypes(pkg, acc);
  const hasGeographyWarning = validateError503GeographyColumns(pkg, acc);
  const hasB0202Warning = validateError503B0202Fields(pkg, acc);
  const hasCodeTypeWarning = validateError503ProviderCodeTypes(pkg, acc);
  const hasB0102HierarchyError = validateError503B0102Hierarchy(pkg, acc);
  const hasB0401NatureError = validateError503B0401Nature(pkg, acc);

  if (
    !hasEntityTypeWarning &&
    !hasGeographyWarning &&
    !hasB0202Warning &&
    !hasCodeTypeWarning &&
    !hasB0102HierarchyError &&
    !hasB0401NatureError
  ) {
    acc.passedChecks += 1;
  }
};

const resolveCompositeKeyColumns = (code, table, rowValues, providerKeys) => {
  if (code === "B_99.01") {
    return {
      requiredColumns: [],
      uniqueColumns: [],
    };
  }

  if (code === "B_04.01") {
    return {
      requiredColumns: PRIMARY_KEY_COLUMNS["B_04.01"],
      uniqueColumns: ["c0010", "c0020", "c0030", "c0040"],
    };
  }

  if (code === "B_05.02") {
    if (isB0502ServiceTypeInC0020(rowValues, providerKeys)) {
      const requiredColumns = ["c0010", "c0020", "c0030", "c0050"];
      const uniqueColumns =
        readCell(rowValues, ["c0060"]).length > 0
          ? ["c0010", "c0020", "c0030", "c0050", "c0060"]
          : requiredColumns;

      return { requiredColumns, uniqueColumns };
    }

    if (hasColumn(table, "c0040")) {
      const requiredColumns = PRIMARY_KEY_COLUMNS["B_05.02"];
      const uniqueColumns = ["c0010", "c0020", "c0040", "c0050"];

      return { requiredColumns, uniqueColumns };
    }
  }

  if (code === "B_02.02" && isOfficialB0202Layout(table, rowValues)) {
    const requiredColumns = PRIMARY_KEY_COLUMNS["B_02.02"];
    const uniqueColumns = [...requiredColumns];

    for (const extraCol of ["c0050", "c0060", "c0150", "c0160"]) {
      if (hasColumn(table, extraCol)) {
        uniqueColumns.push(extraCol);
      }
    }

    return { requiredColumns, uniqueColumns };
  }

  const base = PRIMARY_KEY_COLUMNS[code];

  return { requiredColumns: base, uniqueColumns: base };
};

const validatePrimaryKeys = (pkg, acc) => {
  const providerKeys = collectKeySet(pkg.tables["B_05.01"], ["c0010"]);
  let primaryKeyErrors = 0;

  for (const code of DORA_TEMPLATE_CODES) {
    const table = pkg.tables[code];

    if (!table || table.rows.length === 0) {
      continue;
    }

    if (code === "B_99.01") {
      if (table.rows.length > 1) {
        for (const extraRow of table.rows.slice(1)) {
          primaryKeyErrors += 1;
          pushDiag(acc, {
            column: "c0010..c0190",
            filePath: table.filePath,
            guidance:
              "B_99.01 is the sole closed table in EBA DPM 4.0 Errata 5 (no KeyVariables; 19 fact columns c0010–c0190) and allows at most 1 data row. Consolidate or remove extra rows in reports/b_99.01.csv so it has 0 rows (header-only) or exactly 1 data row.",
            message: `Closed table B_99.01 allows at most 1 data row per EBA 4.0 Errata 5 (found ${table.rows.length} rows; extra data row ${extraRow.rowNumber} will be rejected even when c0010 values are distinct).`,
            rowNumber: extraRow.rowNumber,
            ruleCode: "B_99.01-CLOSED-TABLE",
            severity: "blocking",
            template: "B_99.01",
          });
        }
      }

      continue;
    }

    const seenKeys = new Map();

    for (const row of table.rows) {
      const { requiredColumns, uniqueColumns } = resolveCompositeKeyColumns(
        code,
        table,
        row.values,
        providerKeys
      );
      const requiredKeyParts = requiredColumns.map((col) =>
        readCell(row.values, [col])
      );
      const missingColumns = requiredColumns.filter(
        (_, index) => (requiredKeyParts[index] ?? "").length === 0
      );

      if (missingColumns.length > 0) {
        primaryKeyErrors += 1;
        pushDiag(acc, {
          column: missingColumns.join(" + "),
          filePath: table.filePath,
          guidance: `Populate all required primary key columns in ${code} (${requiredColumns.join(", ")}) before packaging; EBA Error 805 rejects open-table rows with empty key values.`,
          message: `Empty primary key column(s) (${missingColumns.join(", ")}) on row ${row.rowNumber} in ${code}.`,
          rowNumber: row.rowNumber,
          ruleCode: "Error 805",
          severity: "blocking",
          template: code,
        });
        continue;
      }

      const uniqueKeyParts = uniqueColumns.map((col) =>
        readCell(row.values, [col])
      );
      const compositeKey = serializeCompositeKey(uniqueKeyParts);
      const firstRow = seenKeys.get(compositeKey);

      if (firstRow === undefined) {
        seenKeys.set(compositeKey, row.rowNumber);
      } else {
        primaryKeyErrors += 1;
        pushDiag(acc, {
          column: uniqueColumns.join(" + "),
          filePath: table.filePath,
          guidance: `Ensure every primary key (${uniqueColumns.join(", ")}) in ${code} is unique or deduplicate repeated rows.`,
          message: `Duplicate primary key "${uniqueKeyParts.join(" / ")}" on row ${row.rowNumber} in ${code} (first seen on row ${firstRow}).`,
          rowNumber: row.rowNumber,
          ruleCode: "R805",
          severity: "blocking",
          template: code,
        });
      }
    }
  }

  if (primaryKeyErrors === 0) {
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

  const branchKeys = collectKeySet(pkg.tables["B_01.03"], ["c0010"]);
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
      childColumn: "c0020",
      childTemplate: "B_02.03",
      label: "Linked Contractual Arrangement Reference",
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
  let orphanCount = 0;

  for (const check of fkChecks) {
    const childTable = pkg.tables[check.childTemplate];

    if (!childTable || childTable.rows.length === 0) {
      continue;
    }

    for (const row of childTable.rows) {
      let targetColumn = check.childColumn;

      if (
        check.childTemplate === "B_05.02" &&
        check.childColumn === "c0020" &&
        isB0502ServiceTypeInC0020(row.values, providerKeys)
      ) {
        targetColumn = "c0030";
      } else if (
        check.childTemplate === "B_06.01" &&
        check.childColumn === "c0020"
      ) {
        targetColumn = resolveB0601EntityColumn(row.values, entityKeys);
      }

      const refValue = readCell(row.values, [targetColumn]);

      if (refValue.length === 0) {
        continue;
      }

      if (!check.parentSet.has(refValue.toUpperCase())) {
        orphanCount += 1;
        pushDiag(acc, {
          column: targetColumn,
          filePath: childTable.filePath,
          guidance: `Register "${refValue}" in ${check.parentTemplate} or fix the ${check.label} reference in ${check.childTemplate} row ${row.rowNumber}.`,
          message: `Orphan foreign key: ${check.label} "${refValue}" in ${check.childTemplate}.${targetColumn} does not exist in ${check.parentTemplate}.`,
          rowNumber: row.rowNumber,
          ruleCode: "R807",
          severity: "blocking",
          template: check.childTemplate,
        });
      }
    }
  }

  const b0401 = pkg.tables["B_04.01"];

  if (b0401) {
    for (const row of b0401.rows) {
      const nature = readCell(row.values, ["c0030"]);

      if (!isB0401BranchNature(nature)) {
        continue;
      }

      const branchRef = readCell(row.values, ["c0040"]);

      if (
        branchRef.length > 0 &&
        !B0401_NOT_APPLICABLE_PATTERN.test(branchRef) &&
        !branchKeys.has(branchRef.toUpperCase())
      ) {
        orphanCount += 1;
        pushDiag(acc, {
          column: "c0040",
          filePath: b0401.filePath,
          guidance: `Register branch "${branchRef}" in B_01.03 or correct the Branch Identification Code reference in B_04.01 row ${row.rowNumber}.`,
          message: `Orphan foreign key: Branch Identification Code "${branchRef}" in B_04.01.c0040 does not exist in B_01.03.`,
          rowNumber: row.rowNumber,
          ruleCode: "R807",
          severity: "blocking",
          template: "B_04.01",
        });
      }
    }
  }

  const b0502 = pkg.tables["B_05.02"];

  if (b0502) {
    for (const row of b0502.rows) {
      const recipientRef = readCell(row.values, ["c0060"]);

      if (recipientRef.length === 0) {
        continue;
      }

      const recipientKey = recipientRef.toUpperCase();
      const isDirectRank =
        canonicalizeB0502Rank(readCell(row.values, ["c0050"])) === "1";
      const isKnownRecipient =
        providerKeys.has(recipientKey) ||
        (isDirectRank && entityKeys.has(recipientKey));

      if (!isKnownRecipient) {
        orphanCount += 1;
        pushDiag(acc, {
          column: "c0060",
          filePath: b0502.filePath,
          guidance: isDirectRank
            ? `Register "${recipientRef}" in B_05.01 (or B_01.02 for direct entity recipients) or correct c0060 in B_05.02 row ${row.rowNumber}.`
            : `Register upstream ICT provider "${recipientRef}" in B_05.01 or correct c0060 in B_05.02 row ${row.rowNumber}.`,
          message: `Orphan foreign key: Direct ICT Provider / Recipient Identifier "${recipientRef}" in B_05.02.c0060 does not exist in B_05.01.`,
          rowNumber: row.rowNumber,
          ruleCode: "R807",
          severity: "blocking",
          template: "B_05.02",
        });
      }
    }
  }

  if (b0202) {
    for (const row of b0202.rows) {
      if (!isOfficialB0202Layout(b0202, row.values)) {
        continue;
      }

      const entityRef = readCell(row.values, ["c0020"]);

      if (entityRef.length > 0 && !entityKeys.has(entityRef.toUpperCase())) {
        orphanCount += 1;
        pushDiag(acc, {
          column: "c0020",
          filePath: b0202.filePath,
          guidance: `Register "${entityRef}" in B_01.02 or fix the Entity Making Use LEI reference in B_02.02 row ${row.rowNumber}.`,
          message: `Orphan foreign key: Entity Making Use LEI "${entityRef}" in B_02.02.c0020 does not exist in B_01.02.`,
          rowNumber: row.rowNumber,
          ruleCode: "R807",
          severity: "blocking",
          template: "B_02.02",
        });
      }

      const providerRef = readCell(row.values, ["c0030"]);

      if (
        providerRef.length > 0 &&
        !providerKeys.has(providerRef.toUpperCase())
      ) {
        orphanCount += 1;
        pushDiag(acc, {
          column: "c0030",
          filePath: b0202.filePath,
          guidance: `Register "${providerRef}" in B_05.01 or fix the ICT Provider Identifier reference in B_02.02 row ${row.rowNumber}.`,
          message: `Orphan foreign key: ICT Provider Identifier "${providerRef}" in B_02.02.c0030 does not exist in B_05.01.`,
          rowNumber: row.rowNumber,
          ruleCode: "R807",
          severity: "blocking",
          template: "B_02.02",
        });
      }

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

  // Error 807: B_05.01.c0110 Ultimate Parent MUST have its own standalone master row in B_05.01.c0010 (CSSF EBA.807)
  const b0501 = pkg.tables["B_05.01"];

  if (b0501 && b0501.rows.length > 0) {
    const providerMasterKeys = collectKeySet(b0501, ["c0010"]);

    for (const row of b0501.rows) {
      const ultimateParentId = readCell(row.values, ["c0110"]);

      if (
        ultimateParentId.length > 0 &&
        !providerMasterKeys.has(ultimateParentId.toUpperCase())
      ) {
        const safeUltimateParentId =
          sanitizeActionDiagnosticToken(ultimateParentId);

        hasConditionalError = true;
        pushDiag(acc, {
          column: "c0110",
          filePath: b0501.filePath,
          guidance: `Add a standalone master row for Ultimate Parent Undertaking "${safeUltimateParentId}" in reports/b_05.01.csv (c0010) to satisfy EBA Error 807 (CSSF EBA.807 foreign-key constraint).`,
          message: `Ultimate Parent Undertaking "${safeUltimateParentId}" referenced in B_05.01.c0110 (row ${row.rowNumber}) does not have its own standalone master row in B_05.01.c0010 (EBA Error 807: parent B_05.01 c0010 missing key-foreign).`,
          rowNumber: row.rowNumber,
          ruleCode: "Error 807",
          severity: "blocking",
          template: "B_05.01",
        });
      }
    }
  }

  // v8872_m: B_01.01.c0020 reporting entity name mandatory when any of c0030/c0040/c0050/c0060 is populated
  const b0101 = pkg.tables["B_01.01"];

  if (b0101 && b0101.rows.length > 0) {
    for (const row of b0101.rows) {
      const entityName = readCell(row.values, ["c0020"]);

      if (entityName.length > 0) {
        continue;
      }

      const hasOtherDescriptiveCell = ["c0030", "c0040", "c0050", "c0060"].some(
        (col) => readCell(row.values, [col]).length > 0
      );

      if (!hasOtherDescriptiveCell) {
        continue;
      }

      hasConditionalError = true;
      pushDiag(acc, {
        column: "c0020",
        filePath: b0101.filePath,
        guidance:
          "Populate B_01.01.c0020 with the official legal name of the reporting financial entity whenever any of c0030, c0040, c0050, or c0060 is reported (EBA 4.0 Errata 5 rule v8872_m).",
        message: `Rule v8872_m: B_01.01 c0020 (name of the reporting entity) is mandatory when any of c0030, c0040, c0050, or c0060 is populated (row ${row.rowNumber}).`,
        rowNumber: row.rowNumber,
        ruleCode: "v8872_m",
        severity: "blocking",
        template: "B_01.01",
      });
    }
  }

  // B_02.02.c0140 data storage = Yes requires populated c0150 (storage location) and c0160 (processing location)
  const b0202 = pkg.tables["B_02.02"];

  if (b0202 && b0202.rows.length > 0) {
    for (const row of b0202.rows) {
      const storageFlag = readCell(row.values, ["c0140"]);

      if (!isTruthyDataStorageFlag(storageFlag)) {
        continue;
      }

      const storageLocation = stripCountryPrefix(
        readCell(row.values, ["c0150"])
      );
      const processingLocation = stripCountryPrefix(
        readCell(row.values, ["c0160"])
      );
      const contractRef =
        readCell(row.values, ["c0010"]) || `row ${row.rowNumber}`;

      if (storageLocation.length === 0) {
        hasConditionalError = true;
        pushDiag(acc, {
          column: "c0150",
          filePath: b0202.filePath,
          guidance:
            'Populate B_02.02.c0150 (location of storage of data at rest) with an EBA country code (e.g. "eba_GA:DE") whenever data storage is enabled in c0140.',
          message: `Missing required location of storage of data at rest (c0150) for contract "${contractRef}" where data storage (c0140="${storageFlag}") is Yes.`,
          rowNumber: row.rowNumber,
          ruleCode: "B_02.02-C0150",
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
          ruleCode: "B_02.02-C0160",
          severity: "blocking",
          template: "B_02.02",
        });
      }
    }
  }

  // B_01.02 mandatory currency (v8803_m) and Total Assets c0110 (v8804_m / B_01.02-ASSETS)
  const b0102 = pkg.tables["B_01.02"];

  if (b0102 && b0102.rows.length > 0) {
    for (const row of b0102.rows) {
      const rawCurrency = readCell(row.values, ["c0100"]);
      const totalAssets = readCell(row.values, ["c0110"]);

      if (totalAssets.length > 0 && rawCurrency.length === 0) {
        hasConditionalError = true;
        pushDiag(acc, {
          column: "c0100",
          filePath: b0102.filePath,
          guidance:
            "Populate B_01.02.c0100 with a valid EBA ISO 4217 currency code (e.g. eba_CU:EUR) whenever Total Assets (c0110) is reported (EBA 4.0 rule v8803_m).",
          message: `Rule v8803_m: Missing mandatory currency (c0100) for entity "${readCell(row.values, ["c0010"]) || `row ${row.rowNumber}`}" where Total Assets (c0110="${totalAssets}") is reported in B_01.02.`,
          rowNumber: row.rowNumber,
          ruleCode: "v8803_m",
          severity: "blocking",
          template: "B_01.02",
        });
      }

      const isPlainNumber = PLAIN_NUMBER_PATTERN.test(totalAssets);
      const numeric = isPlainNumber ? Number(totalAssets) : Number.NaN;

      if (
        totalAssets.length === 0 ||
        !isPlainNumber ||
        !Number.isFinite(numeric) ||
        numeric < 0
      ) {
        hasConditionalError = true;
        pushDiag(acc, {
          column: "c0110",
          filePath: b0102.filePath,
          guidance:
            "Populate a plain non-negative numeric Total Assets value in B_01.02.c0110 (e.g. 1387000000000 or 0) for every non-exempt financial entity in scope (EBA v8804_m / CSSF 2027 mandatory check).",
          message:
            totalAssets.length === 0
              ? `Blank mandatory Total Assets (c0110) for entity "${readCell(row.values, ["c0010"]) || `row ${row.rowNumber}`}" in B_01.02 (EBA v8804_m).`
              : `Invalid non-numeric or negative Total Assets value "${totalAssets}" in B_01.02.c0110 (EBA v8804_m).`,
          rowNumber: row.rowNumber,
          ruleCode: "B_01.02-ASSETS",
          severity: "blocking",
          template: "B_01.02",
        });
      }
    }
  }

  // B_07.01 substitutability reason (v8825_m) & mandatory fields (v8884_m, v8885_m, v8886_m, v8888_m, v88889_m)
  const b0701 = pkg.tables["B_07.01"];

  if (b0701 && b0701.rows.length > 0) {
    const nonSubstitutableCodes = new Set(["eba_ZZ:x959", "eba_ZZ:x960"]);
    const mandatorySpecs = [
      {
        column: "c0050",
        guidance:
          "Populate B_07.01.c0050 (substitutability assessment) with an exact EBA 4.0 code: eba_ZZ:x959 (Not substitutable), eba_ZZ:x960 (Highly complex), eba_ZZ:x961 (Medium), or eba_ZZ:x962 (Easy) (EBA rule v8884_m).",
        label: "substitutability assessment",
        ruleCode: "v8884_m",
      },
      {
        column: "c0070",
        guidance:
          "Populate B_07.01.c0070 (date of last audit on the ICT TPP) in ISO 8601 YYYY-MM-DD format, or enter sentinel date 9999-12-31 if no audit has been performed yet (EBA rule v8885_m).",
        label: "date of last audit",
        ruleCode: "v8885_m",
      },
      {
        column: "c0080",
        guidance:
          "Populate B_07.01.c0080 (existence of an exit plan) with eba_BT:x28 (Yes) or eba_BT:x29 (No) (EBA rule v8886_m).",
        label: "existence of an exit plan",
        ruleCode: "v8886_m",
      },
      {
        column: "c0090",
        guidance:
          "Informational advisory only (EBA Status: Deactivated Mar 2025): EBA officially deactivated v8887_m in March 2025, so a blank B_07.01.c0090 will not reject your submission. If you choose to populate reintegration possibility, use eba_ZZ:x798 (Easy), eba_ZZ:x966 (Difficult), eba_ZZ:x967 (Highly complex), or eba_ZZ:x0 (Not applicable).",
        label: "reintegration possibility",
        ruleCode: "v8887_m",
      },
      {
        column: "c0100",
        guidance:
          "Populate B_07.01.c0100 (impact of discontinuing ICT services) with eba_ZZ:x791 (Low), eba_ZZ:x792 (Medium), eba_ZZ:x793 (High), or eba_ZZ:x799 (Assessment not performed) (EBA rule v8888_m).",
        label: "impact of discontinuing ICT services",
        ruleCode: "v8888_m",
      },
      {
        column: "c0110",
        guidance:
          "Populate B_07.01.c0110 (identification of alternative ICT third-party providers) with eba_BT:x28 (Yes), eba_BT:x29 (No), or eba_BT:x21 (Assessment not performed) (EBA 4.0 Errata 5 rule v88889_m).",
        label: "identification of alternative ICT providers",
        ruleCode: "v88889_m",
      },
    ];

    for (const row of b0701.rows) {
      const hasAnyValue = Object.values(row.values).some(
        (val) => String(val).trim().length > 0
      );

      if (!hasAnyValue) {
        continue;
      }

      const c0050 = readCell(row.values, ["c0050"]);
      const c0060 = readCell(row.values, ["c0060"]);

      if (nonSubstitutableCodes.has(c0050) && c0060.length === 0) {
        hasConditionalError = true;
        pushDiag(acc, {
          column: "c0060",
          filePath: b0701.filePath,
          guidance:
            "Populate B_07.01.c0060 with an exact EBA 4.0 closed-list code: eba_ZZ:x963 (Lack of alternatives), eba_ZZ:x964 (Difficulties in migrating/reintegrating), or eba_ZZ:x965 (Both) — never free text (EBA rule v8825_m).",
          message: `Rule v8825_m: B_07.01 c0060 (reason for non-substitutability) is mandatory when c0050 is "${c0050}" on row ${row.rowNumber}.`,
          rowNumber: row.rowNumber,
          ruleCode: "v8825_m",
          severity: "blocking",
          template: "B_07.01",
        });
      }

      for (const spec of mandatorySpecs) {
        const value = readCell(row.values, [spec.column]);

        if (value.length === 0) {
          if (spec.ruleCode === "v8887_m") {
            pushDiag(acc, {
              column: spec.column,
              filePath: b0701.filePath,
              guidance: spec.guidance,
              message: `Advisory (${spec.ruleCode} · EBA Status: Deactivated Mar 2025): B_07.01 ${spec.column} (${spec.label}) is blank on row ${row.rowNumber}. Non-blocking notice only.`,
              rowNumber: row.rowNumber,
              ruleCode: spec.ruleCode,
              severity: "info",
              template: "B_07.01",
            });
            continue;
          }

          hasConditionalError = true;
          pushDiag(acc, {
            column: spec.column,
            filePath: b0701.filePath,
            guidance: spec.guidance,
            message: `Rule ${spec.ruleCode}: Mandatory B_07.01 ${spec.column} (${spec.label}) is blank on row ${row.rowNumber}.`,
            rowNumber: row.rowNumber,
            ruleCode: spec.ruleCode,
            severity: "blocking",
            template: "B_07.01",
          });
        }
      }
    }
  }

  // B_02.01 overarching contractual arrangement reference (c0030) for subsequent/associated contracts (EBA v8805_m)
  const b0201 = pkg.tables["B_02.01"];

  if (b0201 && b0201.rows.length > 0) {
    const contractTypeByRef = new Map();

    for (const row of b0201.rows) {
      const ref = readCell(row.values, ["c0010"]);

      if (ref.length === 0) {
        continue;
      }

      const key = ref.toUpperCase();
      const contractType = readCell(row.values, ["c0020"]);
      const existing = contractTypeByRef.get(key);

      if (
        existing === undefined ||
        (!isOverarchingContractType(existing) &&
          isOverarchingContractType(contractType))
      ) {
        contractTypeByRef.set(key, contractType);
      }
    }

    for (const row of b0201.rows) {
      const contractRef = readCell(row.values, ["c0010"]);
      const contractType = readCell(row.values, ["c0020"]);

      if (!isLinkedContractType(contractType)) {
        continue;
      }

      const primaryRef = readCell(row.values, ["c0030"]);

      if (primaryRef.length === 0) {
        hasConditionalError = true;
        pushDiag(acc, {
          column: "c0030",
          filePath: b0201.filePath,
          guidance:
            "Populate B_02.01.c0030 with the overarching contractual arrangement reference number (c0010 where c0020 = eba_CO:x2) for every subsequent or associated arrangement (eba_CO:x3) (EBA v8805_m).",
          message: `Subsequent/associated contract "${contractRef || `row ${row.rowNumber}`}" (${contractType}) is missing its mandatory overarching contract reference (c0030) (EBA v8805_m).`,
          rowNumber: row.rowNumber,
          ruleCode: "B_02.01-C0030",
          severity: "blocking",
          template: "B_02.01",
        });
        continue;
      }

      if (
        contractRef.length > 0 &&
        primaryRef.toUpperCase() === contractRef.toUpperCase()
      ) {
        hasConditionalError = true;
        pushDiag(acc, {
          column: "c0030",
          filePath: b0201.filePath,
          guidance:
            "Reference the distinct overarching contractual arrangement (eba_CO:x2) in B_02.01.c0030 rather than referencing the contract itself.",
          message: `Subsequent/associated contract "${contractRef}" references itself in overarching contract reference c0030.`,
          rowNumber: row.rowNumber,
          ruleCode: "B_02.01-C0030",
          severity: "blocking",
          template: "B_02.01",
        });
        continue;
      }

      const referencedType = contractTypeByRef.get(primaryRef.toUpperCase());

      if (referencedType === undefined) {
        hasConditionalError = true;
        pushDiag(acc, {
          column: "c0030",
          filePath: b0201.filePath,
          guidance: `Register overarching contract "${primaryRef}" in B_02.01.c0010 (with c0020 = eba_CO:x2) or correct c0030 on row ${row.rowNumber}.`,
          message: `Subsequent/associated contract "${contractRef || `row ${row.rowNumber}`}" references overarching contract "${primaryRef}" in c0030, which does not exist in B_02.01.`,
          rowNumber: row.rowNumber,
          ruleCode: "B_02.01-C0030",
          severity: "blocking",
          template: "B_02.01",
        });
        continue;
      }

      if (!isOverarchingContractType(referencedType)) {
        hasConditionalError = true;
        pushDiag(acc, {
          column: "c0030",
          filePath: b0201.filePath,
          guidance: `Update B_02.01.c0030 on row ${row.rowNumber} to reference an overarching contractual arrangement (c0020 = eba_CO:x2), or update "${primaryRef}" c0020 to eba_CO:x2.`,
          message: `Subsequent/associated contract "${contractRef || `row ${row.rowNumber}`}" references "${primaryRef}" in c0030, which has contract type "${referencedType || "(blank)"}" instead of an overarching contractual arrangement (eba_CO:x2).`,
          rowNumber: row.rowNumber,
          ruleCode: "B_02.01-C0030",
          severity: "blocking",
          template: "B_02.01",
        });
      }
    }
  }

  // B_06.01 vs B_02.02 multi-entity function coverage check (CSSF 2027)
  if (b0202 && b0202.rows.length > 0) {
    const b0202Entities = new Map();

    for (const row of b0202.rows) {
      if (!isOfficialB0202Layout(b0202, row.values)) {
        continue;
      }

      const entityId = readCell(row.values, ["c0020"]);

      if (entityId.length === 0) {
        continue;
      }

      const key = entityId.toUpperCase();
      const existing = b0202Entities.get(key) ?? {
        displayId: entityId,
        rows: [],
      };
      existing.rows.push(row.rowNumber);
      b0202Entities.set(key, existing);
    }

    if (b0202Entities.size > 0) {
      const b0102Entities = new Set();
      const entityNames = new Map();

      if (b0102) {
        for (const row of b0102.rows) {
          const entityId = readCell(row.values, ["c0010"]);

          if (entityId.length === 0) {
            continue;
          }

          const key = entityId.toUpperCase();
          b0102Entities.add(key);

          const entityName = readCell(row.values, ["c0020"]);

          if (entityName.length > 0 && !entityNames.has(key)) {
            entityNames.set(key, entityName);
          }
        }
      }

      const scopeEntities = new Set([
        ...b0102Entities,
        ...b0202Entities.keys(),
      ]);

      if (scopeEntities.size > 1) {
        const b0601 = pkg.tables["B_06.01"];
        const b0601Entities = new Set();

        if (b0601) {
          for (const row of b0601.rows) {
            const fnId = readCell(row.values, ["c0010"]);
            const entityCol = resolveB0601EntityColumn(
              row.values,
              scopeEntities
            );
            const entityId = readCell(row.values, [entityCol]);

            if (fnId.length > 0 && entityId.length > 0) {
              b0601Entities.add(entityId.toUpperCase());
            }
          }
        }

        for (const [key, info] of b0202Entities.entries()) {
          if (b0601Entities.has(key)) {
            continue;
          }

          hasConditionalError = true;
          const entityName = entityNames.get(key);
          const entityLabel = entityName
            ? `"${info.displayId}" (${entityName})`
            : `"${info.displayId}"`;
          const preview = info.rows.slice(0, 3).join(", ");
          const rowSummary =
            info.rows.length === 1
              ? `row ${preview}`
              : info.rows.length > 3
                ? `rows ${preview}, ...`
                : `rows ${preview}`;

          pushDiag(acc, {
            column: "c0040",
            filePath: b0601?.filePath ?? "reports/b_06.01.csv",
            guidance: `Define at least one function row in B_06.01 with c0040="${info.displayId}" (and a unique Function ID in c0010) so every financial entity appearing in B_02.02 is covered in this multi-entity Register of Information.`,
            message: `Multi-entity function coverage gap: financial entity ${entityLabel} appears in B_02.02 (${rowSummary}) but has no function defined in B_06.01 (CSSF 2027 strict check).`,
            rowNumber: null,
            ruleCode: "B_06.01-FUNCTIONS",
            severity: "blocking",
            template: "B_06.01",
          });
        }
      }
    }
  }

  // B_05.02 consecutive supply chain rank validation (1..N per contract/service chain with zero gaps)
  const b0502 = pkg.tables["B_05.02"];

  if (b0502 && b0502.rows.length > 0) {
    const providerKeys = collectKeySet(pkg.tables["B_05.01"], ["c0010"]);
    const byChain = new Map();

    for (const row of b0502.rows) {
      const contractRef = readCell(row.values, ["c0010"]) || "__DEFAULT__";
      const serviceType = resolveB0502ServiceType(row.values, providerKeys);
      const chainKey = serializeCompositeKey(
        serviceType ? [contractRef, serviceType] : [contractRef]
      );
      const chainLabel = serviceType
        ? `${contractRef} (${serviceType})`
        : contractRef;
      const rawRank = readCell(row.values, ["c0050"]);
      const isPositiveInt = /^\d+$/u.test(rawRank) && Number(rawRank) >= 1;
      const existing = byChain.get(chainKey) ?? {
        entries: [],
        label: chainLabel,
      };
      existing.entries.push({
        rank: isPositiveInt ? Number(rawRank) : -1,
        rawRank,
        rowNumber: row.rowNumber,
      });
      byChain.set(chainKey, existing);
    }

    for (const { entries, label } of byChain.values()) {
      const sorted = [...entries].sort((a, b) => a.rank - b.rank);

      for (const invalidItem of sorted.filter((item) => item.rank < 1)) {
        hasConditionalError = true;
        pushDiag(acc, {
          column: "c0050",
          filePath: b0502.filePath,
          guidance:
            "Renumber ICT service supply chain ranks per contract sequentially starting strictly at 1 (1 = direct provider, 2 = first-tier subcontractor, etc.) with zero gaps.",
          message: `Contract "${label}" has invalid supply chain rank "${invalidItem.rawRank || "(blank)"}" on row ${invalidItem.rowNumber} (expected positive integer starting at 1).`,
          rowNumber: invalidItem.rowNumber,
          ruleCode: "B_05.02-RANK",
          severity: "blocking",
          template: "B_05.02",
        });
      }

      const distinctRanks = [];

      for (const item of sorted) {
        if (item.rank < 1) {
          continue;
        }

        const last = distinctRanks.at(-1);

        if (!last || last.rank !== item.rank) {
          distinctRanks.push(item);
        }
      }

      const [firstRank] = distinctRanks;

      if (!firstRank) {
        continue;
      }

      if (firstRank.rank !== 1) {
        hasConditionalError = true;
        pushDiag(acc, {
          column: "c0050",
          filePath: b0502.filePath,
          guidance:
            "Assign Rank 1 to the direct ICT third-party service provider for every contract in B_05.02, followed by contiguous subcontractor ranks (2, 3, ...) with zero gaps.",
          message: `Contract "${label}" is missing Rank 1 (direct ICT provider); lowest reported rank is "${firstRank.rawRank}" on row ${firstRank.rowNumber}.`,
          rowNumber: firstRank.rowNumber,
          ruleCode: "B_05.02-RANK",
          severity: "blocking",
          template: "B_05.02",
        });
        continue;
      }

      for (const [idx, item] of distinctRanks.entries()) {
        const expected = idx + 1;

        if (item.rank !== expected) {
          hasConditionalError = true;
          pushDiag(acc, {
            column: "c0050",
            filePath: b0502.filePath,
            guidance:
              "Renumber ICT service supply chain ranks per contract sequentially starting strictly at 1 (1 = direct provider, 2 = first-tier subcontractor, etc.) with zero gaps.",
            message: `Contract "${label}" has non-consecutive supply chain rank "${item.rawRank || "(blank)"}" on row ${item.rowNumber} (expected ${expected}).`,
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

const MAX_CYCLE_PATH_NODES = 8;
const MAX_CYCLES_PER_CHAIN = 25;

const formatBoundedCyclePath = (pathNodes, cycleStart, target) => {
  const cycleLength = pathNodes.length - cycleStart;

  if (cycleLength <= MAX_CYCLE_PATH_NODES) {
    return [...pathNodes.slice(cycleStart), target].join(" -> ");
  }

  const preview = pathNodes.slice(
    cycleStart,
    cycleStart + MAX_CYCLE_PATH_NODES
  );
  const hiddenCount = cycleLength - MAX_CYCLE_PATH_NODES;

  return `${preview.join(" -> ")} -> ... (+${hiddenCount} more) -> ${target}`;
};

const buildB0502ChainAdjacency = (rows, chainHasRank1) => {
  let hasRank1 = chainHasRank1;
  let minPositiveRank = null;

  for (const row of rows) {
    if (row.rank === 1) {
      hasRank1 = true;
    }

    if (
      row.rank >= 1 &&
      (minPositiveRank === null || row.rank < minPositiveRank)
    ) {
      minPositiveRank = row.rank;
    }
  }

  const isRootRank = (rank) =>
    rank === 1 ||
    (!hasRank1 && minPositiveRank !== null && rank === minPositiveRank);

  const providersWithNonSelfEdgeAtRootRank = new Set();

  for (const row of rows) {
    if (
      isRootRank(row.rank) &&
      row.recipientKey.length > 0 &&
      row.providerKey !== row.recipientKey
    ) {
      providersWithNonSelfEdgeAtRootRank.add(row.providerKey);
    }
  }

  const adj = new Map();
  const seenAdjEdges = new Set();

  for (const row of rows) {
    if (row.recipientKey.length === 0) {
      continue;
    }

    const isDirectProviderRootMarker =
      row.providerKey === row.recipientKey &&
      isRootRank(row.rank) &&
      !providersWithNonSelfEdgeAtRootRank.has(row.providerKey);

    if (isDirectProviderRootMarker) {
      continue;
    }

    const edgeKey = serializeCompositeKey([row.providerKey, row.recipientKey]);

    if (seenAdjEdges.has(edgeKey)) {
      continue;
    }

    seenAdjEdges.add(edgeKey);
    const list = adj.get(row.providerKey) ?? [];
    list.push({ rowNumber: row.rowNumber, target: row.recipientKey });
    adj.set(row.providerKey, list);
  }

  return adj;
};

const detectB0502ChainCycles = (
  chainLabel,
  filePath,
  rows,
  chainHasRank1,
  acc
) => {
  const adj = buildB0502ChainAdjacency(rows, chainHasRank1);
  const color = new Map();
  const pathNodes = [];
  const pathIndex = new Map();
  const reportedBackEdges = new Set();
  let cycleCount = 0;
  let emittedCount = 0;

  for (const startNode of adj.keys()) {
    if ((color.get(startNode) ?? 0) !== 0) {
      continue;
    }

    color.set(startNode, 1);
    pathIndex.set(startNode, pathNodes.length);
    pathNodes.push(startNode);

    const frames = [{ edgeIndex: 0, node: startNode }];

    while (frames.length > 0) {
      const top = frames.at(-1);

      if (!top) {
        break;
      }

      const edges = adj.get(top.node) ?? [];

      if (top.edgeIndex >= edges.length) {
        frames.pop();
        pathNodes.pop();
        pathIndex.delete(top.node);
        color.set(top.node, 2);
        continue;
      }

      const edge = edges[top.edgeIndex];
      top.edgeIndex += 1;

      if (!edge) {
        continue;
      }

      const targetColor = color.get(edge.target) ?? 0;

      if (targetColor === 1) {
        if (emittedCount >= MAX_CYCLES_PER_CHAIN) {
          cycleCount += 1;
          continue;
        }

        const backEdgeKey = serializeCompositeKey([top.node, edge.target]);

        if (!reportedBackEdges.has(backEdgeKey)) {
          reportedBackEdges.add(backEdgeKey);
          cycleCount += 1;
          emittedCount += 1;
          const cycleStart = pathIndex.get(edge.target) ?? 0;
          const cyclePath = formatBoundedCyclePath(
            pathNodes,
            cycleStart,
            edge.target
          );

          pushDiag(acc, {
            column: "c0060",
            filePath,
            guidance:
              "Remove the circular subcontracting dependency in B_05.02 so each (contract, ICT service) supply chain forms a strict directed acyclic graph (DAG) rooted at Rank 1.",
            message: `Directed subcontracting cycle detected in B_05.02 chain "${chainLabel}": ${cyclePath} (row ${edge.rowNumber}).`,
            rowNumber: edge.rowNumber,
            ruleCode: "B_05.02-CYCLE",
            severity: "blocking",
            template: "B_05.02",
          });
        }
      } else if (targetColor === 0) {
        color.set(edge.target, 1);
        pathIndex.set(edge.target, pathNodes.length);
        pathNodes.push(edge.target);
        frames.push({ edgeIndex: 0, node: edge.target });
      }
    }
  }

  return cycleCount;
};

const checkB0502DuplicateEdge = ({
  acc,
  canonicalRank,
  chainLabel,
  displayProvider,
  displayRecipient,
  edgeKey,
  filePath,
  rawPrimaryKey,
  rawRank,
  rowNumber,
  seenEdges,
}) => {
  const firstEdge = seenEdges.get(edgeKey);

  if (firstEdge === undefined) {
    const rawPrimaryKeys = new Set();

    if (rawPrimaryKey !== null) {
      rawPrimaryKeys.add(rawPrimaryKey);
    }

    seenEdges.set(edgeKey, {
      canonicalRank,
      rawPrimaryKeys,
      rawRank,
      rowNumber,
    });

    return 0;
  }

  const edgeDesc = displayRecipient
    ? `${displayProvider} -> ${displayRecipient}`
    : displayProvider;

  if (firstEdge.canonicalRank !== canonicalRank) {
    if (rawPrimaryKey !== null) {
      firstEdge.rawPrimaryKeys.add(rawPrimaryKey);
    }

    pushDiag(acc, {
      column: "c0050",
      filePath,
      guidance:
        "Consolidate duplicate B_05.02 subcontracting rows so each (contract, ICT service, provider, recipient) relationship is reported once at a single unambiguous supply-chain rank.",
      message: `Duplicate subcontracting edge "${edgeDesc}" in B_05.02 chain "${chainLabel}" has conflicting ranks: "${rawRank || "(blank)"}" on row ${rowNumber} conflicts with "${firstEdge.rawRank || "(blank)"}" on row ${firstEdge.rowNumber}.`,
      rowNumber,
      ruleCode: "B_05.02-DUP-EDGE",
      severity: "blocking",
      template: "B_05.02",
    });

    return 1;
  }

  if (rawPrimaryKey !== null && firstEdge.rawPrimaryKeys.has(rawPrimaryKey)) {
    return 0;
  }

  if (rawPrimaryKey !== null) {
    firstEdge.rawPrimaryKeys.add(rawPrimaryKey);
  }

  pushDiag(acc, {
    column: "c0050",
    filePath,
    guidance:
      "Remove duplicate B_05.02 subcontracting rows whose provider/recipient identifiers or rank formatting (such as leading zeros or extra spaces) normalize to the same edge.",
    message: `Duplicate subcontracting edge "${edgeDesc}" in B_05.02 chain "${chainLabel}" on row ${rowNumber} duplicates row ${firstEdge.rowNumber} after identifier/rank normalization ("${rawRank || "(blank)"}" vs "${firstEdge.rawRank || "(blank)"}").`,
    rowNumber,
    ruleCode: "B_05.02-DUP-EDGE",
    severity: "blocking",
    template: "B_05.02",
  });

  return 1;
};

const validateB0502SupplyChainGraph = (pkg, acc) => {
  const b0502 = pkg.tables["B_05.02"];

  if (!b0502 || b0502.rows.length === 0) {
    return;
  }

  const providerKeys = collectKeySet(pkg.tables["B_05.01"], ["c0010"]);
  const byChain = new Map();
  let dupEdgeCount = 0;
  const seenEdges = new Map();

  for (const row of b0502.rows) {
    const contractRef = readCell(row.values, ["c0010"]);

    if (contractRef.length === 0) {
      continue;
    }

    const officialLayout = isB0502ServiceTypeInC0020(row.values, providerKeys);
    const serviceType = resolveB0502ServiceType(row.values, providerKeys);
    const rawRank = readCell(row.values, ["c0050"]);
    const isPositiveInt = /^\d+$/u.test(rawRank) && Number(rawRank) >= 1;
    const numericRank = isPositiveInt ? Number(rawRank) : -1;

    const chainKey = serializeCompositeKey(
      serviceType ? [contractRef, serviceType] : [contractRef]
    );
    const chainLabel = serviceType
      ? `${contractRef} (${serviceType})`
      : contractRef;

    const chain = byChain.get(chainKey) ?? {
      hasRank1: false,
      label: chainLabel,
      rows: [],
    };

    if (numericRank === 1) {
      chain.hasRank1 = true;
    }

    byChain.set(chainKey, chain);

    const providerCol = officialLayout ? "c0030" : "c0020";
    const displayProvider = readCell(row.values, [providerCol]);
    const providerKey = normalizeB0502NodeId(displayProvider);

    if (providerKey.length === 0) {
      continue;
    }

    const displayRecipient = readCell(row.values, ["c0060"]);
    const recipientKey = normalizeB0502NodeId(displayRecipient);
    const canonicalRank = canonicalizeB0502Rank(rawRank);

    const { requiredColumns, uniqueColumns } = resolveCompositeKeyColumns(
      "B_05.02",
      b0502,
      row.values,
      providerKeys
    );
    const hasCompletePrimaryKey = requiredColumns.every(
      (col) => readCell(row.values, [col]).length > 0
    );
    const rawPrimaryKey = hasCompletePrimaryKey
      ? serializeCompositeKey(
          uniqueColumns.map((col) => readCell(row.values, [col]))
        )
      : null;

    const edgeKey = serializeCompositeKey([
      contractRef,
      serviceType,
      providerKey,
      recipientKey,
    ]);

    dupEdgeCount += checkB0502DuplicateEdge({
      acc,
      canonicalRank,
      chainLabel,
      displayProvider,
      displayRecipient,
      edgeKey,
      filePath: b0502.filePath,
      rawPrimaryKey,
      rawRank,
      rowNumber: row.rowNumber,
      seenEdges,
    });

    chain.rows.push({
      canonicalRank,
      contractRef,
      displayProvider,
      displayRecipient,
      providerKey,
      rank: numericRank,
      rawRank,
      recipientKey,
      rowNumber: row.rowNumber,
      serviceType,
    });
  }

  let cycleCount = 0;

  for (const { hasRank1, label, rows } of byChain.values()) {
    cycleCount += detectB0502ChainCycles(
      label,
      b0502.filePath,
      rows,
      hasRank1,
      acc
    );
  }

  if (cycleCount === 0 && dupEdgeCount === 0) {
    acc.passedChecks += 1;
  }
};

const stripCountryPrefix = (raw) =>
  String(raw ?? "")
    .trim()
    .replace(/^eba_GA:/iu, "")
    .toUpperCase();

const BRIS_EUID_PATTERN = /^[A-Z]{2}[A-Za-z0-9]*\.[A-Za-z0-9_-]+$/u;

const stripProviderCodeTypePrefix = (rawType) =>
  String(rawType ?? "")
    .trim()
    .replace(/^eba_qCO:/iu, "")
    .toUpperCase();

const isEuidCodeType = (rawType) => {
  const stripped = stripProviderCodeTypePrefix(rawType);

  return (
    stripped === "EUID" ||
    stripped === "QX2001" ||
    stripped === "X2001" ||
    String(rawType ?? "")
      .trim()
      .toUpperCase()
      .includes("EUID")
  );
};

const isExplicitLegalPersonType = (rawType) => {
  const normalized = String(rawType ?? "")
    .trim()
    .toLowerCase();

  if (normalized.length === 0) {
    return false;
  }

  const stripped = normalized.replace(/^eba_ct:/u, "");

  return (
    stripped === "x212" ||
    normalized.includes("legal person") ||
    normalized.includes("excluding individual") ||
    normalized.includes("juristische person")
  );
};

const isIndividualPersonType = (rawType) => {
  const normalized = String(rawType ?? "")
    .trim()
    .toLowerCase();

  if (normalized.length === 0 || isExplicitLegalPersonType(rawType)) {
    return false;
  }

  const stripped = normalized.replace(/^eba_ct:/u, "");

  return (
    stripped === "x213" ||
    normalized.includes("individual") ||
    normalized.includes("natural person") ||
    normalized.includes("natürliche person")
  );
};

const isValidBrisEuid = (rawId) => {
  const trimmed = String(rawId ?? "").trim();

  return (
    BRIS_EUID_PATTERN.test(trimmed) &&
    BRIS_EUID_COUNTRY_PREFIXES.has(trimmed.slice(0, 2))
  );
};

const validateB0501EuidSyntax = ({
  acc,
  country,
  filePath,
  rawId,
  rowNumber,
}) => {
  const trimmed = String(rawId ?? "").trim();

  if (isValidBrisEuid(trimmed)) {
    const prefix = trimmed.slice(0, 2);
    const expectedCountry = prefix === "EL" ? "GR" : prefix;

    if (
      country.length > 0 &&
      ISO_COUNTRY_CODES.has(country) &&
      country !== expectedCountry
    ) {
      pushDiag(acc, {
        column: "c0010 / c0080",
        filePath,
        guidance: `Align B_05.01 c0010 (BRIS EUID) and c0080 (country of headquarters) with the official EU Business Registers Interconnection System (BRIS) record, or use the provider's official 20-character ISO 17442 LEI (c0020 = LEI / eba_qCO:qx2000).`,
        message: `BRIS EUID "${trimmed}" in B_05.01 c0010 has registry country prefix "${prefix}" (${expectedCountry}), which conflicts with declared country "${country}" in c0080 (EBA VR_72).`,
        rowNumber,
        ruleCode: "VR_72",
        severity: "blocking",
        template: "B_05.01",
      });

      return true;
    }

    return false;
  }

  if (BRIS_EUID_PATTERN.test(trimmed)) {
    const prefix = trimmed.slice(0, 2);
    pushDiag(acc, {
      column: "c0010",
      filePath,
      guidance: `EUID is restricted to EEA/BRIS registries (27 EU Member States incl. GR/EL plus IS, LI, NO). Replace "${trimmed}" with a valid 20-character ISO 17442 LEI (c0020 = LEI / eba_qCO:qx2000) for non-EEA providers or enter the provider's official EEA BRIS EUID (EBA VR_72).`,
      message: `Invalid BRIS EUID "${trimmed}" in B_05.01 c0010: country prefix "${prefix}" is not an EEA/BRIS Member State code (EBA VR_72).`,
      rowNumber,
      ruleCode: "VR_72",
      severity: "blocking",
      template: "B_05.01",
    });

    return true;
  }

  const hasDot = trimmed.includes(".");

  if (!hasDot && MISTYPED_LEI_IN_EUID_PATTERN.test(trimmed.toUpperCase())) {
    pushDiag(acc, {
      column: "c0010",
      filePath,
      guidance: `Switch c0020 to LEI (eba_qCO:qx2000) if "${trimmed}" is a 20-character ISO 17442 LEI, or enter the provider's official BRIS EUID (e.g. DEK1101R.HRB123456) (EBA VR_72).`,
      message: `B_05.01 row ${rowNumber} marks "${trimmed}" as EUID (c0020), but the value matches a 20-character LEI without a BRIS "." delimiter (EBA VR_72).`,
      rowNumber,
      ruleCode: "VR_72",
      severity: "blocking",
      template: "B_05.01",
    });

    return true;
  }

  if (!hasDot) {
    pushDiag(acc, {
      column: "c0010",
      filePath,
      guidance:
        'Replace raw VAT, tax, or national registration numbers with the official BRIS EUID containing a "." delimiter (<CountryCode><RegisterCode>.<RegistrationNumber>, e.g. DEK1101R.HRB123456 or LURCS.B123456) (EBA VR_72).',
      message: `Invalid EUID "${trimmed}" in B_05.01 c0010: missing the mandatory BRIS "." separator required by EBA VR_72.`,
      rowNumber,
      ruleCode: "VR_72",
      severity: "blocking",
      template: "B_05.01",
    });

    return true;
  }

  pushDiag(acc, {
    column: "c0010",
    filePath,
    guidance:
      'Enter a valid BRIS EUID starting with the 2-letter uppercase EEA/BRIS country code and register prefix followed by "." and the registration identifier (e.g. DEK1101R.HRB123456) (EBA VR_72).',
    message: `Malformed BRIS EUID "${trimmed}" in B_05.01 c0010 fails EBA VR_72 structural validation.`,
    rowNumber,
    ruleCode: "VR_72",
    severity: "blocking",
    template: "B_05.01",
  });

  return true;
};

const validateNonEeaB0501Row = ({
  acc,
  country,
  filePath,
  legalName,
  personType,
  rawId,
  rawType,
  rowNumber,
}) => {
  const trimmedId = String(rawId ?? "").trim();
  const providerLabel = legalName || trimmedId || `row ${rowNumber}`;
  const isIndividual = isIndividualPersonType(personType);

  if (trimmedId.length === 0) {
    pushDiag(acc, {
      column: "c0010",
      filePath,
      guidance: isIndividual
        ? `Populate a valid national or business identifier (e.g. PNR, NIN, VAT, or CRN) in B_05.01 c0010 with matching c0020 for non-EEA natural person ICT provider "${providerLabel}" (${country}); EUID is not permitted for non-EEA providers.`
        : `Populate a valid 20-character ISO 17442 LEI in B_05.01 c0010 and set c0020 to LEI (eba_qCO:qx2000). Under ITS (EU) 2024/2956 and EBA VR_72, non-EEA third-party ICT providers (${country}) cannot use EUID and must provide a valid 20-character LEI.`,
      message: isIndividual
        ? `Non-EEA natural person ICT provider "${providerLabel}" (${country}) in B_05.01 is missing a required provider identifier (c0010).`
        : `Non-EEA ICT provider "${providerLabel}" (${country}) in B_05.01 is missing a mandatory 20-character LEI (EBA VR_72).`,
      rowNumber,
      ruleCode: isIndividual ? "B_05.01-PROVIDER-ID" : "VR_72",
      severity: "blocking",
      template: "B_05.01",
    });

    return { extractLei: null, handled: true, hasError: true };
  }

  if (isEuidCodeType(rawType)) {
    pushDiag(acc, {
      column: "c0010 / c0020",
      filePath,
      guidance: isIndividual
        ? `Replace EUID "${trimmedId}" with a valid national or business identifier (e.g. PNR, NIN, VAT, or CRN) in B_05.01 c0010 and matching c0020. Under ITS (EU) 2024/2956 and EBA VR_72, EUID is restricted to EEA-established providers and cannot be used for non-EEA individuals (${country}).`
        : `Replace EUID "${trimmedId}" with the provider's valid 20-character ISO 17442 LEI in B_05.01 c0010 and set c0020 to LEI (eba_qCO:qx2000). Under ITS (EU) 2024/2956 and EBA VR_72, EUID is restricted to EEA-established providers; non-EEA ICT providers (${country}) must provide a valid 20-character LEI.`,
      message: `Non-EEA ICT provider "${providerLabel}" (${country}) cannot use EUID "${trimmedId}" in B_05.01 under ITS (EU) 2024/2956 and EBA VR_72.`,
      rowNumber,
      ruleCode: "VR_72",
      severity: "blocking",
      template: "B_05.01",
    });

    return { extractLei: null, handled: true, hasError: true };
  }

  if (isIndividual) {
    return {
      extractLei: null,
      handled: !(rawType.trim().length > 0 && isLeiIdType(rawType)),
      hasError: false,
    };
  }

  if (!isLeiIdType(rawType)) {
    pushDiag(acc, {
      column: "c0010 / c0020",
      filePath,
      guidance: `Provide a valid 20-character ISO 17442 LEI in B_05.01 c0010 and set c0020 to LEI (eba_qCO:qx2000). Under ITS (EU) 2024/2956 and EBA VR_72, non-EEA third-party ICT providers (${country}) cannot use EUID or non-LEI identifiers and must provide a valid 20-character LEI.`,
      message: `Non-EEA ICT provider "${providerLabel}" (${country}) uses non-LEI code type "${rawType}" in B_05.01; ITS (EU) 2024/2956 and EBA VR_72 require a valid 20-character LEI.`,
      rowNumber,
      ruleCode: "VR_72",
      severity: "blocking",
      template: "B_05.01",
    });

    return { extractLei: null, handled: true, hasError: true };
  }

  if (!isValidLeiSyntax(rawId) || !isValidLeiChecksum(rawId)) {
    pushDiag(acc, {
      column: "c0010",
      filePath,
      guidance: `Enter a valid 20-character uppercase ISO 17442 LEI satisfying Mod-97-10 check digits in B_05.01 c0010 (c0020 = LEI / eba_qCO:qx2000). Under ITS (EU) 2024/2956 and EBA VR_72, non-EEA ICT providers (${country}) cannot use EUID and must provide a valid 20-character LEI.`,
      message: `Non-EEA ICT provider "${providerLabel}" (${country}) has invalid LEI "${rawId}" in B_05.01; ITS (EU) 2024/2956 and EBA VR_72 require a valid 20-character LEI.`,
      rowNumber,
      ruleCode: "VR_72",
      severity: "blocking",
      template: "B_05.01",
    });

    return { extractLei: null, handled: true, hasError: true };
  }

  return { extractLei: rawId, handled: true, hasError: false };
};

const validateB0501ProviderRow = ({
  acc,
  country,
  filePath,
  legalName,
  personType,
  rawId,
  rawType,
  rowNumber,
}) => {
  const trimmedId = String(rawId ?? "").trim();
  const isNonEeaCountry =
    country.length > 0 &&
    ISO_COUNTRY_CODES.has(country) &&
    !EEA_COUNTRY_CODES.has(country);

  if (isNonEeaCountry) {
    return validateNonEeaB0501Row({
      acc,
      country,
      filePath,
      legalName,
      personType,
      rawId,
      rawType,
      rowNumber,
    });
  }

  if (
    trimmedId.length === 0 &&
    (legalName.length > 0 || rawType.length > 0 || country.length > 0)
  ) {
    pushDiag(acc, {
      column: "c0010",
      filePath,
      guidance:
        "Populate a valid 20-character ISO 17442 LEI (preferred) or EUID in B_05.01 c0010 with matching identifier type in c0020.",
      message: `ICT provider "${legalName || `row ${rowNumber}`}" in B_05.01 is missing a required LEI or EUID identifier (c0010).`,
      rowNumber,
      ruleCode: "B_05.01-PROVIDER-ID",
      severity: "blocking",
      template: "B_05.01",
    });

    return { extractLei: null, handled: true, hasError: true };
  }

  if (trimmedId.length > 0 && isEuidCodeType(rawType)) {
    const hasError = validateB0501EuidSyntax({
      acc,
      country,
      filePath,
      rawId: trimmedId,
      rowNumber,
    });

    return { extractLei: null, handled: true, hasError };
  }

  if (
    trimmedId.length > 0 &&
    EEA_COUNTRY_CODES.has(country) &&
    isExplicitLegalPersonType(personType) &&
    !isLeiIdType(rawType)
  ) {
    pushDiag(acc, {
      column: "c0010 / c0020",
      filePath,
      guidance: `Provide a valid 20-character ISO 17442 LEI (c0020 = LEI / eba_qCO:qx2000) or official EEA BRIS EUID (c0020 = EUID / eba_qCO:qx2001) in B_05.01 for EEA legal entity ICT provider "${legalName || trimmedId}" (${country}).`,
      message: `EEA legal entity ICT provider "${legalName || trimmedId}" (${country}) uses unsupported identifier code type "${rawType}" in B_05.01; ITS (EU) 2024/2956 and EBA VR_72 require LEI or BRIS EUID for EEA legal persons (eba_CT:x212).`,
      rowNumber,
      ruleCode: "VR_72",
      severity: "blocking",
      template: "B_05.01",
    });

    return { extractLei: null, handled: true, hasError: true };
  }

  return { extractLei: null, handled: false, hasError: false };
};

const isOptionalProviderIdLeiCandidate = (
  rawId,
  rawType,
  b0501CodeTypeById
) => {
  if (rawId.trim().length === 0) {
    return false;
  }

  if (rawType.length > 0) {
    return isLeiIdType(rawType);
  }

  const knownType = b0501CodeTypeById.get(rawId.trim().toUpperCase());

  if (knownType !== undefined && knownType.length > 0) {
    return isLeiIdType(knownType);
  }

  return !isValidBrisEuid(rawId);
};

const validateAndExtractLeis = (pkg, paramLei, acc) => {
  const extracted = [];
  let hasLeiError = false;

  if (paramLei) {
    extracted.push({
      column: "entityID",
      country: null,
      filePath: pkg.manifest.parametersPath ?? "reports/parameters.csv",
      legalName: null,
      lei: paramLei,
      rowNumber: pkg.parameterRows?.entityID ?? 2,
      ruleCode: "VR_2",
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
      ruleCode: "VR_12",
      template: "B_01.02",
    },
    {
      countryCol: "c0030",
      leiCol: "c0060",
      nameCol: "c0020",
      optional: true,
      ruleCode: "VR_23",
      template: "B_01.02",
    },
    {
      leiCol: "c0020",
      optional: true,
      ruleCode: "v8892_m",
      template: "B_01.03",
    },
    {
      countryCol: "c0080",
      leiCol: "c0010",
      nameCol: "c0050",
      ruleCode: "VR_71",
      template: "B_05.01",
      typeCol: "c0020",
    },
    {
      countryCol: "c0080",
      leiCol: "c0110",
      nameCol: "c0050",
      optional: true,
      ruleCode: "VR_71",
      template: "B_05.01",
      typeCol: "c0120",
    },
  ];

  const b0501 = pkg.tables["B_05.01"];
  const providerKeys = collectKeySet(b0501, ["c0010"]);
  const b0501CodeTypeById = new Map();

  if (b0501) {
    for (const row of b0501.rows) {
      const id = readCell(row.values, ["c0010"]).toUpperCase();
      const codeType = readCell(row.values, ["c0020"]);

      if (id.length > 0 && codeType.length > 0 && !b0501CodeTypeById.has(id)) {
        b0501CodeTypeById.set(id, codeType);
      }
    }
  }

  for (const source of sources) {
    const table = pkg.tables[source.template];

    if (!table || table.rows.length === 0) {
      continue;
    }

    for (const row of table.rows) {
      const rawId = readRawCell(row, [source.leiCol]);
      const trimmedId = rawId.trim();

      if (source.template === "B_05.01" && source.leiCol === "c0010") {
        const rawType = readCell(row.values, ["c0020"]);
        const country = stripCountryPrefix(readCell(row.values, ["c0080"]));
        const legalName = readCell(row.values, ["c0050"]);
        const personType = readCell(row.values, ["c0070"]);
        const b0501Result = validateB0501ProviderRow({
          acc,
          country,
          filePath: table.filePath,
          legalName,
          personType,
          rawId,
          rawType,
          rowNumber: row.rowNumber,
        });

        if (b0501Result.hasError) {
          hasLeiError = true;
        }

        if (b0501Result.extractLei) {
          extracted.push({
            column: source.leiCol,
            country: ISO_COUNTRY_CODES.has(country) ? country : null,
            filePath: table.filePath,
            legalName: legalName || null,
            lei: b0501Result.extractLei,
            rowNumber: row.rowNumber,
            ruleCode: source.ruleCode,
            template: source.template,
          });
        }

        if (b0501Result.handled) {
          continue;
        }
      }

      if (trimmedId.length === 0) {
        continue;
      }

      if (source.typeCol) {
        const rawType = readCell(row.values, [source.typeCol]);

        if (source.optional) {
          if (
            !isOptionalProviderIdLeiCandidate(rawId, rawType, b0501CodeTypeById)
          ) {
            continue;
          }
        } else if (!isLeiIdType(rawType)) {
          continue;
        }
      }

      if (!isValidLeiSyntax(rawId) || !isValidLeiChecksum(rawId)) {
        hasLeiError = true;
        pushDiag(acc, {
          column: source.leiCol,
          filePath: table.filePath,
          guidance:
            source.template === "B_05.01"
              ? `Provide a valid 20-character uppercase ISO 17442 LEI passing Mod-97-10 check digits in ${source.template}.${source.leiCol} with no leading/trailing whitespace, or declare an alternative code type (e.g. EUID) in ${source.typeCol} (EBA ${source.ruleCode}).`
              : `Provide a valid 20-character uppercase ISO 17442 LEI passing Mod-97-10 check digits in ${source.template}.${source.leiCol} with no leading/trailing whitespace (EBA ${source.ruleCode}).`,
          message: `Invalid LEI "${rawId}" in ${source.template}.${source.leiCol} (row ${row.rowNumber}): fails strict uppercase ISO 17442 format or Mod-97-10 checksum verification (EBA ${source.ruleCode}).`,
          rowNumber: row.rowNumber,
          ruleCode: source.ruleCode,
          severity: "blocking",
          template: source.template,
        });
        continue;
      }

      const rawCountry = source.countryCol
        ? stripCountryPrefix(readCell(row.values, [source.countryCol]))
        : "";
      const legalName =
        source.optional || !source.nameCol
          ? null
          : readCell(row.values, [source.nameCol]) || null;

      extracted.push({
        column: source.leiCol,
        country:
          !source.optional && ISO_COUNTRY_CODES.has(rawCountry)
            ? rawCountry
            : null,
        filePath: table.filePath,
        legalName,
        lei: rawId,
        rowNumber: row.rowNumber,
        ruleCode: source.ruleCode,
        template: source.template,
      });
    }
  }

  if (b0501 && b0501.rows.length > 0) {
    for (const row of b0501.rows) {
      const rawAdditionalId = readRawCell(row, ["c0030"]);
      const trimmedId = rawAdditionalId.trim();

      if (trimmedId.length === 0) {
        continue;
      }

      const rawAdditionalType = readCell(row.values, ["c0040"]);
      const strippedType = rawAdditionalType
        .trim()
        .replace(/^eba_qCO:/iu, "")
        .toUpperCase();
      const isExplicitLei =
        rawAdditionalType.trim().length > 0 &&
        (strippedType === "LEI" ||
          strippedType === "QX2000" ||
          strippedType === "X2000" ||
          rawAdditionalType.trim().toUpperCase().includes("LEI"));
      const isAdditionalEuid =
        strippedType === "EUID" ||
        strippedType === "QX2002" ||
        strippedType === "X2002" ||
        rawAdditionalType.trim().toUpperCase().includes("EUID");

      if (isExplicitLei) {
        if (
          !isValidLeiSyntax(rawAdditionalId) ||
          !isValidLeiChecksum(rawAdditionalId)
        ) {
          hasLeiError = true;
          pushDiag(acc, {
            column: "c0030",
            filePath: b0501.filePath,
            guidance:
              "Enter a valid 20-character uppercase ISO 17442 LEI satisfying Mod-97-10 check digits in B_05.01.c0030 when c0040 declares LEI (eba_qCO:qx2000) (EBA VR_77).",
            message: `Additional provider LEI "${sanitizeActionDiagnosticToken(rawAdditionalId)}" in B_05.01.c0030 (row ${row.rowNumber}) failed ISO 17442 format or Mod-97-10 checksum verification (EBA VR_77).`,
            rowNumber: row.rowNumber,
            ruleCode: "VR_77",
            severity: "blocking",
            template: "B_05.01",
          });
          continue;
        }

        extracted.push({
          column: "c0030",
          country: null,
          filePath: b0501.filePath,
          legalName: null,
          lei: rawAdditionalId,
          rowNumber: row.rowNumber,
          ruleCode: "VR_77",
          template: "B_05.01",
        });
        continue;
      }

      if (isAdditionalEuid) {
        const country = stripCountryPrefix(readCell(row.values, ["c0080"]));
        const euidPrefix = trimmedId.slice(0, 2);
        const expectedPrefix = country === "GR" ? "EL" : country;

        if (
          !isValidBrisEuid(trimmedId) ||
          rawAdditionalId !== trimmedId ||
          (country.length > 0 &&
            EEA_COUNTRY_CODES.has(country) &&
            euidPrefix !== country &&
            euidPrefix !== expectedPrefix)
        ) {
          const safeCountry = sanitizeActionDiagnosticToken(country);

          hasLeiError = true;
          pushDiag(acc, {
            column: "c0030",
            filePath: b0501.filePath,
            guidance: `Provide a valid EEA BRIS EUID (<EEA-CC><Register>.<Number>, e.g. DEK1101R.HRB123456) in B_05.01.c0030 matching headquarters country ${safeCountry || "c0080"} when c0040 declares EUID (eba_qCO:qx2002) (EBA VR_78).`,
            message: `Additional provider EUID "${sanitizeActionDiagnosticToken(rawAdditionalId)}" in B_05.01.c0030 (row ${row.rowNumber}) failed BRIS EUID validation when c0040 is "${sanitizeActionDiagnosticToken(rawAdditionalType)}" (EBA VR_78).`,
            rowNumber: row.rowNumber,
            ruleCode: "VR_78",
            severity: "blocking",
            template: "B_05.01",
          });
        }
      }
    }
  }

  const b0502 = pkg.tables["B_05.02"];

  if (b0502 && b0502.rows.length > 0) {
    for (const row of b0502.rows) {
      const officialLayout = isB0502ServiceTypeInC0020(
        row.values,
        providerKeys
      );
      const columnPairs = officialLayout
        ? [
            ["c0030", "c0040"],
            ["c0060", "c0070"],
          ]
        : [
            ["c0020", "c0030"],
            ["c0060", "c0070"],
          ];

      for (const [idCol, typeCol] of columnPairs) {
        const rawId = readRawCell(row, [idCol]);
        const rawType = readCell(row.values, [typeCol]);

        if (
          !isOptionalProviderIdLeiCandidate(rawId, rawType, b0501CodeTypeById)
        ) {
          continue;
        }

        if (!isValidLeiSyntax(rawId) || !isValidLeiChecksum(rawId)) {
          hasLeiError = true;
          pushDiag(acc, {
            column: idCol,
            filePath: b0502.filePath,
            guidance: `Provide a valid 20-character uppercase ISO 17442 LEI passing Mod-97-10 check digits in B_05.02.${idCol} with no leading/trailing whitespace, or declare an alternative code type (e.g. EUID) in ${typeCol} (EBA VR_71).`,
            message: `Invalid LEI "${rawId}" in B_05.02.${idCol} (row ${row.rowNumber}): fails strict uppercase ISO 17442 format or Mod-97-10 checksum verification (EBA VR_71).`,
            rowNumber: row.rowNumber,
            ruleCode: "VR_71",
            severity: "blocking",
            template: "B_05.02",
          });
          continue;
        }

        extracted.push({
          column: idCol,
          country: null,
          filePath: b0502.filePath,
          legalName: null,
          lei: rawId,
          rowNumber: row.rowNumber,
          ruleCode: "VR_71",
          template: "B_05.02",
        });
      }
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
  const seenUnavailableLeis = new Set();

  for (const item of extractedLeis) {
    const record = gleifRecordsByLei.get(item.lei);

    if (!record) {
      continue;
    }

    const leiColumn =
      item.column ?? (item.template === "B_01.03" ? "c0020" : "c0010");
    const ruleCode = item.ruleCode ?? "VR_71";
    const dedupeKey = JSON.stringify([
      item.template,
      item.rowNumber,
      leiColumn,
      item.lei,
    ]);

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

    if (drift.lookupFailed) {
      if (!seenUnavailableLeis.has(item.lei)) {
        seenUnavailableLeis.add(item.lei);
        pushDiag(acc, {
          column: leiColumn,
          filePath: item.filePath,
          guidance:
            "Retry live GLEIF reconciliation when api.gleif.org is reachable or within your daily batch quota; do not treat an API timeout or rate limit as a confirmed LEI mismatch.",
          message: `Live GLEIF lookup unavailable for LEI "${item.lei}" (${record.statusError ?? record.registrationStatus ?? "network/API error"}); legal name and status could not be verified.`,
          rowNumber: item.rowNumber,
          ruleCode: "GLEIF-LOOKUP-UNAVAILABLE",
          severity: "warning",
          template: item.template,
        });
      }

      continue;
    }

    if (drift.statusIssue) {
      pushDiag(acc, {
        column: leiColumn,
        filePath: item.filePath,
        guidance:
          "Renew the lapsed LEI or replace an inactive/retired LEI with the active surviving legal entity LEI.",
        message: record.found
          ? `GLEIF LEI "${item.lei}" has non-ISSUED registration status "${record.registrationStatus ?? "UNKNOWN"}" (EBA ${ruleCode}).`
          : `GLEIF LEI "${item.lei}" was not found in the official GLEIF registry (EBA ${ruleCode}).`,
        rowNumber: item.rowNumber,
        ruleCode,
        severity: "blocking",
        template: item.template,
      });
    }

    if (record.found && !drift.nameMatch) {
      pushDiag(acc, {
        column: item.template === "B_05.01" ? "c0050" : "c0020",
        filePath: item.filePath,
        guidance: `Update reported legal name to match the official GLEIF legal name: "${record.legalName ?? ""}".`,
        message: `Legal name drift vs. GLEIF for ${item.lei}: reported "${item.legalName ?? ""}" differs from "${record.legalName ?? ""}" (EBA ${ruleCode}).`,
        rowNumber: item.rowNumber,
        ruleCode,
        severity: "blocking",
        template: item.template,
      });
    }

    if (record.found && !drift.countryMatch) {
      const safeReportedCountry = sanitizeActionDiagnosticToken(
        item.country ?? ""
      );
      const safeRecordCountry = sanitizeActionDiagnosticToken(
        record.country ?? ""
      );

      if (item.template === "B_01.02") {
        pushDiag(acc, {
          column: "c0030",
          filePath: item.filePath,
          guidance: `Update B_01.02.c0030 country code to match GLEIF jurisdiction "eba_GA:${safeRecordCountry}" (EBA VR_16).`,
          message: `Country code mismatch vs. GLEIF for ${item.lei}: reported "${safeReportedCountry}" differs from "${safeRecordCountry}" (EBA VR_16).`,
          rowNumber: item.rowNumber,
          ruleCode: "VR_16",
          severity: "blocking",
          template: item.template,
        });
      } else {
        pushDiag(acc, {
          column: item.template === "B_05.01" ? "c0080" : "c0030",
          filePath: item.filePath,
          guidance: `Update country code to match GLEIF jurisdiction "eba_GA:${safeRecordCountry}".`,
          message: `Country code mismatch vs. GLEIF for ${item.lei}: reported "${safeReportedCountry}" differs from "${safeRecordCountry}" (EBA ${ruleCode}).`,
          rowNumber: item.rowNumber,
          ruleCode,
          severity: "blocking",
          template: item.template,
        });
      }
    }

    if (record.found && drift.expiresWithin30Days && !drift.statusIssue) {
      pushDiag(acc, {
        column: leiColumn,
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

const validateCrossTableLeiConsistency = (extractedLeis, acc) => {
  const byLei = new Map();

  for (const item of extractedLeis) {
    if (item.template === "parameters.csv") {
      continue;
    }

    const list = byLei.get(item.lei) ?? [];
    list.push(item);
    byLei.set(item.lei, list);
  }

  for (const [lei, items] of byLei.entries()) {
    if (items.length < 2) {
      continue;
    }

    const baselineName = items.find(
      (entry) => entry.legalName && entry.legalName.trim().length > 0
    );

    if (baselineName?.legalName) {
      const normalizedBaseName = normalizeLegalName(baselineName.legalName);

      for (const item of items) {
        if (item === baselineName || !item.legalName) {
          continue;
        }

        if (normalizeLegalName(item.legalName) !== normalizedBaseName) {
          const ruleCode = item.ruleCode ?? "VR_71";
          pushDiag(acc, {
            column: item.template === "B_05.01" ? "c0050" : "c0020",
            filePath: item.filePath,
            guidance: `Align the legal name for LEI "${lei}" across B_01.01, B_01.02, and B_05.01 to match the official GLEIF registry record (api.gleif.org).`,
            message: `Cross-table LEI inconsistency for "${lei}": legal name "${item.legalName}" in ${item.template} (row ${item.rowNumber}) conflicts with "${baselineName.legalName}" in ${baselineName.template} (row ${baselineName.rowNumber}) (EBA ${ruleCode}).`,
            rowNumber: item.rowNumber,
            ruleCode,
            severity: "blocking",
            template: item.template,
          });
        }
      }
    }

    const baselineCountry = items.find(
      (entry) => entry.country && entry.country.trim().length > 0
    );

    if (baselineCountry?.country) {
      const normalizedBaseCountry = baselineCountry.country.toUpperCase();

      for (const item of items) {
        if (item === baselineCountry || !item.country) {
          continue;
        }

        if (item.country.toUpperCase() !== normalizedBaseCountry) {
          const ruleCode = item.ruleCode ?? "VR_71";
          pushDiag(acc, {
            column: item.template === "B_05.01" ? "c0080" : "c0030",
            filePath: item.filePath,
            guidance: `Align the country code for LEI "${lei}" across B_01.01, B_01.02, and B_05.01 to match the official GLEIF jurisdiction (api.gleif.org).`,
            message: `Cross-table LEI inconsistency for "${lei}": country "${item.country}" in ${item.template} (row ${item.rowNumber}) conflicts with "${baselineCountry.country}" in ${baselineCountry.template} (row ${baselineCountry.rowNumber}) (EBA ${ruleCode}).`,
            rowNumber: item.rowNumber,
            ruleCode,
            severity: "blocking",
            template: item.template,
          });
        }
      }
    }
  }
};

const DQ_PLACEHOLDER_TEMPLATES = ["B_01.01", "B_01.02", "B_05.01", "B_05.02"];

const DQ_PLACEHOLDER_ID_COLUMNS = {
  "B_01.01": new Set(["c0010"]),
  "B_01.02": new Set(["c0010", "c0060"]),
  "B_05.01": new Set(["c0010", "c0030", "c0110"]),
  "B_05.02": new Set(["c0010", "c0020", "c0030", "c0060"]),
};

const EXACT_PLACEHOLDER_VALUE_PATTERN =
  /^(?:9999999DUMMY99999999|DUMMY|NOT\s+APPLICABLE|N\/A|TBD|NONE|TEST)$/iu;

const EXPLICIT_DUMMY_LEI_PATTERN = /9999999DUMMY99999999/iu;
const STANDALONE_DUMMY_WORD_PATTERN = /\bDUMMY\b/iu;
const EMBEDDED_DUMMY_ID_PATTERN = /DUMMY/iu;

const isDisallowedDqPlaceholder = (rawValue, isIdentifierColumn) => {
  const trimmed = String(rawValue ?? "").trim();

  if (trimmed.length === 0) {
    return false;
  }

  if (
    EXACT_PLACEHOLDER_VALUE_PATTERN.test(trimmed) ||
    EXPLICIT_DUMMY_LEI_PATTERN.test(trimmed)
  ) {
    return true;
  }

  if (isIdentifierColumn) {
    if (
      isFictionalSampleLei(trimmed) &&
      !EMBEDDED_DUMMY_ID_PATTERN.test(trimmed)
    ) {
      return false;
    }

    return EMBEDDED_DUMMY_ID_PATTERN.test(trimmed);
  }

  return STANDALONE_DUMMY_WORD_PATTERN.test(trimmed);
};

const validateDqPlaceholders = (pkg, acc) => {
  let placeholderCount = 0;

  for (const template of DQ_PLACEHOLDER_TEMPLATES) {
    const table = pkg.tables[template];

    if (!table || table.rows.length === 0) {
      continue;
    }

    const idColumns = DQ_PLACEHOLDER_ID_COLUMNS[template];

    for (const row of table.rows) {
      for (const [col, rawVal] of Object.entries(row.values)) {
        const normalizedCol = col.trim().toLowerCase();
        const isIdCol = Boolean(idColumns?.has(normalizedCol));

        if (!isDisallowedDqPlaceholder(rawVal, isIdCol)) {
          continue;
        }

        const displayVal = String(rawVal).trim();
        placeholderCount += 1;

        pushDiag(acc, {
          column: col,
          filePath: table.filePath,
          guidance: `Replace placeholder value "${displayVal}" in ${template}.${col} with verified entity or ICT provider data (or leave optional fields blank where permitted by ITS (EU) 2024/2956) to pass Central Bank of Ireland (CBI) and EBA secondary data quality checks.`,
          message: `Placeholder value "${displayVal}" detected in ${template} ${col} (row ${row.rowNumber}); Central Bank of Ireland (CBI) and EBA secondary data quality checks reject placeholder entries.`,
          rowNumber: row.rowNumber,
          ruleCode: "DQ-PLACEHOLDER",
          severity: "blocking",
          template,
        });
      }
    }
  }

  if (placeholderCount === 0) {
    acc.passedChecks += 1;
  }
};

const validateBaf705LeiDrift = (pkg, acc) => {
  const b0101 = pkg.tables["B_01.01"];
  const b0102 = pkg.tables["B_01.02"];
  const b0101Leis = collectKeySet(b0101, ["c0010"]);
  const b0102Leis = collectKeySet(b0102, ["c0010"]);
  const registeredEntityLeis = new Set([...b0101Leis, ...b0102Leis]);
  const registeredProviderLeis = collectKeySet(pkg.tables["B_05.01"], [
    "c0010",
  ]);

  let driftCount = 0;

  if (b0101 && b0101.rows.length > 0 && b0102 && b0102.rows.length > 0) {
    for (const row of b0101.rows) {
      const reportingLei = normalizeLei(readCell(row.values, ["c0010"]));

      if (isValidLeiSyntax(reportingLei) && !b0102Leis.has(reportingLei)) {
        driftCount += 1;
        pushDiag(acc, {
          column: "c0010",
          filePath: b0102.filePath,
          guidance: `Align the reporting entity LEI in B_01.02.c0010 with B_01.01.c0010 ("${reportingLei}") to resolve BaFin MVP Type 705 / R807 cross-table LEI drift.`,
          message: `BaFin MVP Type 705 / R807 cross-table LEI drift: reporting entity LEI "${reportingLei}" declared in B_01.01.c0010 is missing from B_01.02.c0010.`,
          rowNumber: b0102.rows[0]?.rowNumber ?? 2,
          ruleCode: "BAF-705-LEI-DRIFT",
          severity: "blocking",
          template: "B_01.02",
        });
      }
    }
  }

  const checkEntityLeiCell = (
    template,
    filePath,
    column,
    rowNumber,
    rawValue
  ) => {
    const normalized = normalizeLei(rawValue);

    if (
      normalized.length === 0 ||
      !isValidLeiSyntax(normalized) ||
      registeredEntityLeis.has(normalized)
    ) {
      return;
    }

    driftCount += 1;
    pushDiag(acc, {
      column,
      filePath,
      guidance: `Reconcile entity LEI "${rawValue}" in ${template}.${column} against B_01.01/B_01.02.c0010 (or register the in-scope entity in B_01.02) to clear BaFin MVP Type 705 / R807 rejection.`,
      message: `BaFin MVP Type 705 / R807 cross-table LEI drift: entity LEI "${rawValue}" in ${template}.${column} (row ${rowNumber}) does not match any registered entity LEI in B_01.01/B_01.02.`,
      rowNumber,
      ruleCode: "BAF-705-LEI-DRIFT",
      severity: "blocking",
      template,
    });
  };

  const checkProviderLeiCell = (
    template,
    filePath,
    column,
    rowNumber,
    rawValue,
    allowEntityFallback = false
  ) => {
    const normalized = normalizeLei(rawValue);

    if (normalized.length === 0 || !isValidLeiSyntax(normalized)) {
      return;
    }

    const isKnown =
      registeredProviderLeis.has(normalized) ||
      (allowEntityFallback && registeredEntityLeis.has(normalized));

    if (isKnown) {
      return;
    }

    driftCount += 1;
    pushDiag(acc, {
      column,
      filePath,
      guidance: `Reconcile ICT provider LEI "${rawValue}" in ${template}.${column} against B_05.01.c0010 (or register the provider master row in B_05.01) to clear BaFin MVP Type 705 / R807 rejection.`,
      message: `BaFin MVP Type 705 / R807 cross-table LEI drift: ICT provider LEI "${rawValue}" in ${template}.${column} (row ${rowNumber}) does not match any registered provider LEI in B_05.01.`,
      rowNumber,
      ruleCode: "BAF-705-LEI-DRIFT",
      severity: "blocking",
      template,
    });
  };

  for (const spec of [
    { column: "c0020", template: "B_01.03" },
    { column: "c0020", template: "B_03.01" },
    { column: "c0020", template: "B_03.03" },
    { column: "c0020", template: "B_04.01" },
  ]) {
    const table = pkg.tables[spec.template];

    if (!table) {
      continue;
    }

    for (const row of table.rows) {
      checkEntityLeiCell(
        spec.template,
        table.filePath,
        spec.column,
        row.rowNumber,
        readCell(row.values, [spec.column])
      );
    }
  }

  const b0202 = pkg.tables["B_02.02"];

  if (b0202) {
    for (const row of b0202.rows) {
      if (!isOfficialB0202Layout(b0202, row.values)) {
        continue;
      }

      checkEntityLeiCell(
        "B_02.02",
        b0202.filePath,
        "c0020",
        row.rowNumber,
        readCell(row.values, ["c0020"])
      );
      checkProviderLeiCell(
        "B_02.02",
        b0202.filePath,
        "c0030",
        row.rowNumber,
        readCell(row.values, ["c0030"])
      );
    }
  }

  const b0601 = pkg.tables["B_06.01"];

  if (b0601) {
    for (const row of b0601.rows) {
      const entityCol = resolveB0601EntityColumn(
        row.values,
        registeredEntityLeis
      );

      checkEntityLeiCell(
        "B_06.01",
        b0601.filePath,
        entityCol,
        row.rowNumber,
        readCell(row.values, [entityCol])
      );
    }
  }

  for (const spec of [
    { column: "c0020", template: "B_03.02" },
    { column: "c0020", template: "B_07.01" },
  ]) {
    const table = pkg.tables[spec.template];

    if (!table) {
      continue;
    }

    for (const row of table.rows) {
      checkProviderLeiCell(
        spec.template,
        table.filePath,
        spec.column,
        row.rowNumber,
        readCell(row.values, [spec.column])
      );
    }
  }

  const b0502 = pkg.tables["B_05.02"];

  if (b0502) {
    for (const row of b0502.rows) {
      const providerCol = isB0502ServiceTypeInC0020(
        row.values,
        registeredProviderLeis
      )
        ? "c0030"
        : "c0020";

      checkProviderLeiCell(
        "B_05.02",
        b0502.filePath,
        providerCol,
        row.rowNumber,
        readCell(row.values, [providerCol])
      );

      const isDirectRank =
        canonicalizeB0502Rank(readCell(row.values, ["c0050"])) === "1";

      checkProviderLeiCell(
        "B_05.02",
        b0502.filePath,
        "c0060",
        row.rowNumber,
        readCell(row.values, ["c0060"]),
        isDirectRank
      );
    }
  }

  if (driftCount === 0) {
    acc.passedChecks += 1;
  }
};

const validateClosedDomainEnums = (pkg, acc) => {
  const entityKeys = new Set([
    ...collectKeySet(pkg.tables["B_01.01"], ["c0010"]),
    ...collectKeySet(pkg.tables["B_01.02"], ["c0010"]),
  ]);
  const providerKeys = collectKeySet(pkg.tables["B_05.01"], ["c0010"]);

  const issues = collectClosedDomainEnumIssues(pkg, {
    entityKeys,
    isB0502ServiceTypeInC0020,
    isOfficialB0202Layout,
    isoCountries: ISO_COUNTRY_CODES,
    providerKeys,
    readRawCell,
    resolveB0601EntityColumn,
  });

  if (issues.length === 0) {
    acc.passedChecks += 1;

    return;
  }

  for (const issue of issues) {
    pushDiag(acc, {
      column: issue.column,
      filePath: issue.tableFile,
      guidance: issue.guidance,
      message: issue.message,
      rowNumber: issue.rowNumber,
      ruleCode: CLOSED_DOMAIN_ENUM_RULE_CODE,
      severity: "blocking",
      template: issue.template,
    });
  }
};

const EBA_DPM_LEI_FORMAT_PATTERN = /^[A-Z0-9]{18}[0-9]{2}$/u;
const EBA_STRICT_SIGNED_NUMERIC_PATTERN = /^[+-]?\d+(?:\.\d+)?$/u;

const isStrictNonNegativeDecimal = (raw) => {
  const trimmed = String(raw ?? "").trim();

  if (!EBA_STRICT_SIGNED_NUMERIC_PATTERN.test(trimmed)) {
    return false;
  }

  const numeric = Number(trimmed);

  return Number.isFinite(numeric) && numeric >= 0;
};

const B0101_V88XX_SPECS = [
  {
    column: "c0030",
    guidance:
      "Populate B_01.01.c0030 (country of the reporting entity) with an exact EBA country code (e.g. eba_GA:LU) (EBA rule v8873_m).",
    label: "country of the entity",
    ruleCode: "v8873_m",
    triggerColumns: ["c0020", "c0040", "c0050", "c0060"],
  },
  {
    column: "c0040",
    guidance:
      "Populate B_01.01.c0040 (type of financial entity) with an exact EBA eba_CT:* code (EBA rule v8874_m).",
    label: "type of entity",
    ruleCode: "v8874_m",
    triggerColumns: ["c0020", "c0030", "c0050", "c0060"],
  },
  {
    column: "c0050",
    guidance:
      "Populate B_01.01.c0050 (competent authority) on the reporting entity row (EBA rule v8875_m).",
    label: "competent authority",
    ruleCode: "v8875_m",
    triggerColumns: ["c0020", "c0030", "c0040", "c0060"],
  },
  {
    column: "c0060",
    guidance:
      "Populate B_01.01.c0060 (date of reporting) in strict ISO 8601 YYYY-MM-DD format (EBA rule v8876_m).",
    label: "date of reporting",
    ruleCode: "v8876_m",
    triggerColumns: ["c0020", "c0030", "c0040", "c0050"],
  },
];

const B0102_ALL_FACT_COLS = [
  "c0020",
  "c0030",
  "c0040",
  "c0050",
  "c0060",
  "c0070",
  "c0080",
  "c0090",
  "c0100",
  "c0110",
];

const B0102_V88XX_SPECS = [
  {
    column: "c0020",
    guidance:
      "Populate B_01.02.c0020 (legal name of the entity within scope) (EBA rule v8858_m).",
    label: "name of the entity",
    ruleCode: "v8858_m",
    triggerColumns: B0102_ALL_FACT_COLS.filter((c) => c !== "c0020"),
  },
  {
    column: "c0030",
    guidance:
      "Populate B_01.02.c0030 (country of the entity) with an exact eba_GA:<ISO2> code (EBA rule v8859_m).",
    label: "country of the entity",
    ruleCode: "v8859_m",
    triggerColumns: B0102_ALL_FACT_COLS.filter((c) => c !== "c0030"),
  },
  {
    column: "c0040",
    guidance:
      "Populate B_01.02.c0040 (type of financial entity) with an exact eba_CT:* code (EBA rule v8860_m).",
    label: "type of entity",
    ruleCode: "v8860_m",
    triggerColumns: B0102_ALL_FACT_COLS.filter((c) => c !== "c0040"),
  },
  {
    column: "c0050",
    guidance:
      "Populate B_01.02.c0050 (hierarchy within the group) with one of the 5 allowed eba_RP:* codes (EBA rule v8861_m).",
    label: "hierarchy of the entity within the group",
    ruleCode: "v8861_m",
    triggerColumns: B0102_ALL_FACT_COLS.filter((c) => c !== "c0050"),
  },
  {
    column: "c0060",
    guidance:
      "Populate B_01.02.c0060 with the 20-character LEI of the direct parent undertaking for group subsidiaries/non-ultimate parents (EBA rule v8862_m).",
    label: "LEI of the direct parent undertaking",
    ruleCode: "v8862_m",
    triggerColumns: B0102_ALL_FACT_COLS.filter((c) => c !== "c0060"),
  },
  {
    column: "c0070",
    guidance:
      "Populate B_01.02.c0070 (date of last update) in ISO 8601 YYYY-MM-DD format (EBA rule v8863_m).",
    label: "date of last update",
    ruleCode: "v8863_m",
    triggerColumns: B0102_ALL_FACT_COLS.filter((c) => c !== "c0070"),
  },
  {
    column: "c0080",
    guidance:
      "Populate B_01.02.c0080 (date of integration in the RoI) in ISO 8601 YYYY-MM-DD format (EBA rule v8864_m).",
    label: "date of integration in the RoI",
    ruleCode: "v8864_m",
    triggerColumns: B0102_ALL_FACT_COLS.filter((c) => c !== "c0080"),
  },
  {
    column: "c0090",
    guidance:
      "Populate B_01.02.c0090 (date of deletion in the RoI) with ISO 8601 YYYY-MM-DD, or sentinel 9999-12-31 for active entities not deleted from the RoI (EBA rule v8865_m).",
    label: "date of deletion in the RoI",
    ruleCode: "v8865_m",
    triggerColumns: B0102_ALL_FACT_COLS.filter((c) => c !== "c0090"),
  },
];

const B0201_V88XX_SPECS = [
  {
    column: "c0050",
    guidance:
      "Populate B_02.01.c0050 (annual expense or estimated cost) with a plain non-negative number (EBA rule v8866_m).",
    label: "annual expense or estimated cost",
    ruleCode: "v8866_m",
    triggerColumns: ["c0020", "c0030", "c0040"],
  },
  {
    column: "c0040",
    guidance:
      "Populate B_02.01.c0040 (currency of annual expense) with an exact eba_CU:<ISO3> code (EBA rule v8867_m).",
    label: "currency of annual expense",
    ruleCode: "v8867_m",
    triggerColumns: ["c0020", "c0030", "c0050"],
  },
  {
    column: "c0020",
    guidance:
      "Populate B_02.01.c0020 (type of contractual arrangement) with eba_CO:x1, eba_CO:x2, or eba_CO:x3 (EBA rule v8868_m).",
    label: "type of contractual arrangement",
    ruleCode: "v8868_m",
    triggerColumns: ["c0030", "c0040", "c0050"],
  },
];

const B0202_TRIGGER_POOL = [
  "c0040",
  "c0070",
  "c0080",
  "c0090",
  "c0100",
  "c0110",
  "c0120",
  "c0140",
  "c0170",
  "c0180",
];

const B0202_V88XX_SPECS = [
  {
    column: "c0040",
    guidance:
      "Populate B_02.02.c0040 (type of code to identify the ICT third-party service provider, e.g. eba_qCO:qx2000) (EBA rule v8869_m).",
    label: "type of code to identify ICT provider",
    ruleCode: "v8869_m",
    triggerColumns: B0202_TRIGGER_POOL.filter((c) => c !== "c0040"),
  },
  {
    column: "c0070",
    guidance:
      "Populate B_02.02.c0070 (start date of contractual arrangement) in ISO 8601 YYYY-MM-DD format (EBA rule v8870_m).",
    label: "start date of contractual arrangement",
    ruleCode: "v8870_m",
    triggerColumns: B0202_TRIGGER_POOL.filter((c) => c !== "c0070"),
  },
  {
    column: "c0080",
    guidance:
      "Populate B_02.02.c0080 (end date of contractual arrangement) in ISO 8601 YYYY-MM-DD format, or 9999-12-31 for open-ended contracts (EBA rule v8871_m).",
    label: "end date of contractual arrangement",
    ruleCode: "v8871_m",
    triggerColumns: B0202_TRIGGER_POOL.filter((c) => c !== "c0080"),
  },
];

const B0501_ALL_FACT_COLS = [
  "c0020",
  "c0030",
  "c0040",
  "c0050",
  "c0060",
  "c0070",
  "c0080",
  "c0090",
  "c0100",
  "c0110",
  "c0120",
];

const B0501_V88XX_SPECS = [
  {
    column: "c0020",
    guidance:
      "Populate B_05.01.c0020 (type of code to identify the ICT provider, e.g. eba_qCO:qx2000 for LEI) (EBA rule v8850_m).",
    label: "type of code to identify ICT provider",
    ruleCode: "v8850_m",
    triggerColumns: B0501_ALL_FACT_COLS.filter((c) => c !== "c0020"),
  },
  {
    column: "c0050",
    guidance:
      "Populate B_05.01.c0050 (legal name of the ICT third-party service provider) (EBA rule v8851_m).",
    label: "legal name of the ICT provider",
    ruleCode: "v8851_m",
    triggerColumns: B0501_ALL_FACT_COLS.filter((c) => c !== "c0050"),
  },
  {
    column: "c0060",
    guidance:
      "Populate B_05.01.c0060 (name of the ICT third-party service provider in Latin alphabet) (EBA rule v8852_m).",
    label: "name of the ICT provider in Latin alphabet",
    ruleCode: "v8852_m",
    triggerColumns: B0501_ALL_FACT_COLS.filter((c) => c !== "c0060"),
  },
  {
    column: "c0070",
    guidance:
      "Populate B_05.01.c0070 (type of person: eba_CT:x212 legal person or eba_CT:x213 natural person) (EBA rule v8853_m).",
    label: "type of person of the ICT provider",
    ruleCode: "v8853_m",
    triggerColumns: B0501_ALL_FACT_COLS.filter((c) => c !== "c0070"),
  },
  {
    column: "c0080",
    guidance:
      "Populate B_05.01.c0080 (country of headquarters) with an exact eba_GA:<ISO2> code (EBA rule v8854_m).",
    label: "country of headquarters",
    ruleCode: "v8854_m",
    triggerColumns: B0501_ALL_FACT_COLS.filter((c) => c !== "c0080"),
  },
  {
    column: "c0110",
    guidance:
      "Populate B_05.01.c0110 (identification code of the ultimate parent undertaking; self-reference c0010 when the provider is its own ultimate parent) (EBA rule v8855_m).",
    label: "ultimate parent undertaking identifier",
    ruleCode: "v8855_m",
    triggerColumns: B0501_ALL_FACT_COLS.filter((c) => c !== "c0110"),
  },
];

const B0601_TRIGGER_POOL = [
  "c0020",
  "c0030",
  "c0050",
  "c0060",
  "c0070",
  "c0080",
  "c0090",
  "c0100",
];

const B0601_V88XX_SPECS = [
  {
    column: "c0020",
    guidance:
      "Populate B_06.01.c0020 (licensed activity) with an exact EBA eba_TA:* code (EBA rule v8877_m).",
    label: "licensed activity",
    ruleCode: "v8877_m",
    triggerColumns: B0601_TRIGGER_POOL.filter((c) => c !== "c0020"),
  },
  {
    column: "c0030",
    guidance:
      "Populate B_06.01.c0030 (function name) on every populated B_06.01 row (EBA rule v8878_m).",
    label: "function name",
    ruleCode: "v8878_m",
    triggerColumns: B0601_TRIGGER_POOL.filter((c) => c !== "c0030"),
  },
  {
    column: "c0050",
    guidance:
      "Populate B_06.01.c0050 (criticality or importance assessment: eba_BT:x28, eba_BT:x29, or eba_BT:x21) (EBA rule v8879_m).",
    label: "criticality or importance assessment",
    ruleCode: "v8879_m",
    triggerColumns: B0601_TRIGGER_POOL.filter((c) => c !== "c0050"),
  },
  {
    column: "c0070",
    guidance:
      "Populate B_06.01.c0070 (date of last criticality assessment) in YYYY-MM-DD format, or 9999-12-31 if not yet performed (EBA rule v8880_m).",
    label: "date of last criticality assessment",
    ruleCode: "v8880_m",
    triggerColumns: B0601_TRIGGER_POOL.filter((c) => c !== "c0070"),
  },
  {
    column: "c0080",
    guidance:
      "Populate B_06.01.c0080 (recovery time objective in whole hours) (EBA rule v8881_m).",
    label: "recovery time objective (RTO)",
    ruleCode: "v8881_m",
    triggerColumns: B0601_TRIGGER_POOL.filter((c) => c !== "c0080"),
  },
  {
    column: "c0090",
    guidance:
      "Populate B_06.01.c0090 (recovery point objective in whole hours) (EBA rule v8882_m).",
    label: "recovery point objective (RPO)",
    ruleCode: "v8882_m",
    triggerColumns: B0601_TRIGGER_POOL.filter((c) => c !== "c0090"),
  },
  {
    column: "c0100",
    guidance:
      "Populate B_06.01.c0100 (impact of discontinuing the function: eba_ZZ:x791, x792, x793, or x799) (EBA rule v8883_m).",
    label: "impact of discontinuing the function",
    ruleCode: "v8883_m",
    triggerColumns: B0601_TRIGGER_POOL.filter((c) => c !== "c0100"),
  },
];

const emitMandatoryColumnRuleSpecs = ({
  acc,
  filePath,
  row,
  shouldSkip,
  specs,
  template,
}) => {
  let count = 0;

  for (const spec of specs) {
    if (shouldSkip?.(spec)) {
      continue;
    }

    if (readCell(row.values, [spec.column]).length > 0) {
      continue;
    }

    const hasTrigger = spec.triggerColumns.some(
      (col) => readCell(row.values, [col]).length > 0
    );

    if (!hasTrigger) {
      continue;
    }

    count += 1;
    pushDiag(acc, {
      column: spec.column,
      filePath,
      guidance: spec.guidance,
      message: `Rule ${spec.ruleCode}: Mandatory ${template} ${spec.column} (${spec.label}) is empty on row ${row.rowNumber}.`,
      rowNumber: row.rowNumber,
      ruleCode: spec.ruleCode,
      severity: "warning",
      template,
    });
  }

  return count;
};

const validateEbaMasterV88xxAndSignRules = (pkg, acc) => {
  let warningCount = 0;

  const b0101 = pkg.tables["B_01.01"];

  if (b0101) {
    for (const row of b0101.rows) {
      warningCount += emitMandatoryColumnRuleSpecs({
        acc,
        filePath: b0101.filePath,
        row,
        specs: B0101_V88XX_SPECS,
        template: "B_01.01",
      });

      const rawC0010 = readRawCell(row, ["c0010"]);

      if (
        rawC0010.trim().length > 0 &&
        !EBA_DPM_LEI_FORMAT_PATTERN.test(rawC0010)
      ) {
        warningCount += 1;
        pushDiag(acc, {
          column: "c0010",
          filePath: b0101.filePath,
          guidance:
            "Enter a strict 20-character uppercase alphanumeric LEI matching ^[A-Z0-9]{18}[0-9]{2}$ in B_01.01.c0010 (EBA rule v8890_m).",
          message: `Rule v8890_m: B_01.01.c0010 LEI "${sanitizeActionDiagnosticToken(rawC0010)}" does not match EBA format ^[A-Z0-9]{18}[0-9]{2}$ on row ${row.rowNumber}.`,
          rowNumber: row.rowNumber,
          ruleCode: "v8890_m",
          severity: "warning",
          template: "B_01.01",
        });
      }
    }
  }

  const b0102 = pkg.tables["B_01.02"];

  if (b0102) {
    for (const row of b0102.rows) {
      const hierarchyCode = readCell(row.values, ["c0050"]);
      const skipDirectParent =
        hierarchyCode === "eba_RP:x21" || hierarchyCode === "eba_RP:x53";

      warningCount += emitMandatoryColumnRuleSpecs({
        acc,
        filePath: b0102.filePath,
        row,
        shouldSkip: (spec) => spec.ruleCode === "v8862_m" && skipDirectParent,
        specs: B0102_V88XX_SPECS,
        template: "B_01.02",
      });

      const rawC0010 = readRawCell(row, ["c0010"]);

      if (
        rawC0010.trim().length > 0 &&
        !EBA_DPM_LEI_FORMAT_PATTERN.test(rawC0010)
      ) {
        warningCount += 1;
        pushDiag(acc, {
          column: "c0010",
          filePath: b0102.filePath,
          guidance:
            "Enter a strict 20-character uppercase alphanumeric LEI matching ^[A-Z0-9]{18}[0-9]{2}$ in B_01.02.c0010 (EBA rule v8891_m).",
          message: `Rule v8891_m: B_01.02.c0010 LEI "${sanitizeActionDiagnosticToken(rawC0010)}" does not match EBA format ^[A-Z0-9]{18}[0-9]{2}$ on row ${row.rowNumber}.`,
          rowNumber: row.rowNumber,
          ruleCode: "v8891_m",
          severity: "warning",
          template: "B_01.02",
        });
      }

      const rawC0060 = readRawCell(row, ["c0060"]);

      if (
        rawC0060.trim().length > 0 &&
        !EBA_DPM_LEI_FORMAT_PATTERN.test(rawC0060)
      ) {
        warningCount += 1;
        pushDiag(acc, {
          column: "c0060",
          filePath: b0102.filePath,
          guidance:
            "Enter a strict 20-character uppercase alphanumeric direct parent LEI matching ^[A-Z0-9]{18}[0-9]{2}$ in B_01.02.c0060 (EBA rule v8826_m).",
          message: `Rule v8826_m: B_01.02.c0060 direct parent LEI "${sanitizeActionDiagnosticToken(rawC0060)}" does not match EBA format ^[A-Z0-9]{18}[0-9]{2}$ on row ${row.rowNumber}.`,
          rowNumber: row.rowNumber,
          ruleCode: "v8826_m",
          severity: "warning",
          template: "B_01.02",
        });
      }

      const rawC0110 = readCell(row.values, ["c0110"]);

      if (rawC0110.length > 0 && !isStrictNonNegativeDecimal(rawC0110)) {
        warningCount += 1;
        pushDiag(acc, {
          column: "c0110",
          filePath: b0102.filePath,
          guidance:
            "Report Total Assets (B_01.02.c0110) as a plain non-negative decimal number >= 0 with no currency symbols or text (EBA sign rule v22913_s).",
          message: `Rule v22913_s: B_01.02.c0110 value "${sanitizeActionDiagnosticToken(rawC0110)}" violates {B_01.02, c0110} >= 0 on row ${row.rowNumber}.`,
          rowNumber: row.rowNumber,
          ruleCode: "v22913_s",
          severity: "warning",
          template: "B_01.02",
        });
      }
    }
  }

  const b0103 = pkg.tables["B_01.03"];

  if (b0103) {
    for (const row of b0103.rows) {
      const c0030 = readCell(row.values, ["c0030"]);
      const c0040 = readCell(row.values, ["c0040"]);

      if (c0030.length > 0 && c0040.length === 0) {
        warningCount += 1;
        pushDiag(acc, {
          column: "c0040",
          filePath: b0103.filePath,
          guidance:
            "Populate B_01.03.c0040 (country of the branch, e.g. eba_GA:DE) whenever branch name c0030 is reported (EBA rule v8856_m).",
          message: `Rule v8856_m: B_01.03.c0040 (country of the branch) is mandatory when c0030 is populated on row ${row.rowNumber}.`,
          rowNumber: row.rowNumber,
          ruleCode: "v8856_m",
          severity: "warning",
          template: "B_01.03",
        });
      }

      if (c0040.length > 0 && c0030.length === 0) {
        warningCount += 1;
        pushDiag(acc, {
          column: "c0030",
          filePath: b0103.filePath,
          guidance:
            "Populate B_01.03.c0030 (name of the branch) whenever branch country c0040 is reported (EBA rule v8857_m).",
          message: `Rule v8857_m: B_01.03.c0030 (name of the branch) is mandatory when c0040 is populated on row ${row.rowNumber}.`,
          rowNumber: row.rowNumber,
          ruleCode: "v8857_m",
          severity: "warning",
          template: "B_01.03",
        });
      }
    }
  }

  const b0201 = pkg.tables["B_02.01"];

  if (b0201) {
    for (const row of b0201.rows) {
      warningCount += emitMandatoryColumnRuleSpecs({
        acc,
        filePath: b0201.filePath,
        row,
        specs: B0201_V88XX_SPECS,
        template: "B_02.01",
      });

      const rawC0050 = readCell(row.values, ["c0050"]);

      if (rawC0050.length > 0 && !isStrictNonNegativeDecimal(rawC0050)) {
        warningCount += 1;
        pushDiag(acc, {
          column: "c0050",
          filePath: b0201.filePath,
          guidance:
            "Report annual expense (B_02.01.c0050) as a plain non-negative decimal number >= 0 with no currency symbols or text (EBA sign rule v23716_s).",
          message: `Rule v23716_s: B_02.01.c0050 value "${sanitizeActionDiagnosticToken(rawC0050)}" violates {B_02.01, c0050} >= 0 on row ${row.rowNumber}.`,
          rowNumber: row.rowNumber,
          ruleCode: "v23716_s",
          severity: "warning",
          template: "B_02.01",
        });
      }
    }
  }

  const b0202 = pkg.tables["B_02.02"];

  if (b0202) {
    for (const row of b0202.rows) {
      const officialLayout = isOfficialB0202Layout(b0202, row.values);
      warningCount += emitMandatoryColumnRuleSpecs({
        acc,
        filePath: b0202.filePath,
        row,
        shouldSkip: (spec) => spec.ruleCode === "v8869_m" && !officialLayout,
        specs: B0202_V88XX_SPECS,
        template: "B_02.02",
      });
    }
  }

  const b0501 = pkg.tables["B_05.01"];

  if (b0501) {
    for (const row of b0501.rows) {
      warningCount += emitMandatoryColumnRuleSpecs({
        acc,
        filePath: b0501.filePath,
        row,
        specs: B0501_V88XX_SPECS,
        template: "B_05.01",
      });
    }
  }

  const b0601 = pkg.tables["B_06.01"];

  if (b0601) {
    for (const row of b0601.rows) {
      warningCount += emitMandatoryColumnRuleSpecs({
        acc,
        filePath: b0601.filePath,
        row,
        specs: B0601_V88XX_SPECS,
        template: "B_06.01",
      });
    }
  }

  if (warningCount === 0) {
    acc.passedChecks += 1;
  }
};

const validateEmptyRoiPackage = (pkg, acc) => {
  let integratableRowCount = 0;

  for (const code of DORA_TEMPLATE_CODES) {
    const table = pkg.tables[code];

    if (!table) {
      continue;
    }

    for (const row of table.rows) {
      if (
        Object.values(row.values).some((val) => String(val).trim().length > 0)
      ) {
        integratableRowCount += 1;
      }
    }
  }

  if (integratableRowCount === 0) {
    pushDiag(acc, {
      column: "reports/b_*.csv",
      filePath: "reports/",
      guidance:
        "Populate at least the mandatory entity and register rows across your b_01.01.csv–b_99.01.csv tables before submission; an empty RoI with 0 integratable data rows is rejected by EBA / CSSF (Error 724).",
      message:
        "Empty Register of Information: 0 integratable data rows found across all b_*.csv tables (EBA Error 724: No data was integratable - integrated).",
      rowNumber: null,
      ruleCode: "Error 724",
      severity: "blocking",
      template: "Package Root",
    });

    return;
  }

  acc.passedChecks += 1;
};

const validateLeadingTrailingSpacesEba311 = (pkg, acc) => {
  let spaceIssueCount = 0;

  for (const code of DORA_TEMPLATE_CODES) {
    const table = pkg.tables[code];

    if (!table || table.rows.length === 0) {
      continue;
    }

    for (const row of table.rows) {
      const sourceValues = row.rawValues ?? row.values;

      for (const [col, rawVal] of Object.entries(sourceValues)) {
        const str = String(rawVal ?? "");

        if (str.length === 0 || str === str.trim()) {
          continue;
        }

        spaceIssueCount += 1;
        pushDiag(acc, {
          column: col,
          filePath: table.filePath,
          guidance: `Remove leading or trailing space characters from ${code}.${col} on row ${row.rowNumber} (CSSF / EBA.3.11).`,
          message: `Leading or trailing space character detected in ${code}.${col} (row ${row.rowNumber}): "${sanitizeActionDiagnosticToken(str, 48)}" (EBA.3.11: Fact SHOULD not start or end with space characters).`,
          rowNumber: row.rowNumber,
          ruleCode: "EBA.3.11",
          severity: "warning",
          template: code,
        });
      }
    }
  }

  if (spaceIssueCount === 0) {
    acc.passedChecks += 1;
  }
};

const validateDoraPackage = (
  pkg,
  { gleifRecordsByLei, validatedAt = new Date().toISOString() } = {}
) => {
  const acc = {
    diagnostics: [],
    passedChecks: 0,
  };

  validatePackageStructure(pkg, acc);
  validateAttachments(pkg, acc);
  validateEncodingAndDelimiters(pkg, acc);
  validateEmptyRoiPackage(pkg, acc);
  validateLeadingTrailingSpacesEba311(pkg, acc);
  validateFilenamesAndTablePresence(pkg, acc);
  validateTableHeaders(pkg, acc);
  validateLinkTableQamiFacts(pkg, acc);
  const templatesDeclaredCount = validateFilingIndicators(pkg, acc);
  const paramLei = validateParameters(pkg, acc);
  validateMandatoryEntityTables(pkg, acc);
  validateDatesNumbersAndEnums(pkg, acc);
  validateEsaError503HierarchyCodes(pkg, acc);
  validateClosedDomainEnums(pkg, acc);
  validatePrimaryKeys(pkg, acc);
  validateForeignKeys(pkg, acc);
  validateBaf705LeiDrift(pkg, acc);
  validateDqPlaceholders(pkg, acc);
  validateConditionalAndSupplyChainRules(pkg, acc);
  validateEbaMasterV88xxAndSignRules(pkg, acc);
  validateB0502SupplyChainGraph(pkg, acc);
  const extractedLeis = validateAndExtractLeis(pkg, paramLei, acc);
  validateCrossTableLeiConsistency(extractedLeis, acc);
  const gleifResults = reconcileGleif(extractedLeis, gleifRecordsByLei, acc);

  let blockingCount = 0;
  let warningCount = 0;
  const ruleCounts = Object.create(null);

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

// --- reports.mjs ---

const sanitizeSarifUri = (
  rawUri,
  fallback = "reports/FilingIndicators.csv"
) => {
  const posix = stripDiagnosticControlChars(rawUri || fallback)
    .replaceAll("\\", "/")
    .replace(/^\/+/u, "");

  return posix.length > 0 && !posix.startsWith("..") ? posix : fallback;
};

const sarifLevelForSeverity = (severity) => {
  if (severity === "blocking") {
    return "error";
  }

  if (severity === "warning") {
    return "warning";
  }

  return "note";
};

const buildSarifReport = ({ report, targetRelativePath }) => {
  const rulesById = new Map();
  const results = [];
  const fallbackUri = sanitizeSarifUri(
    targetRelativePath || report.packageName
  );

  for (const diag of report.diagnostics) {
    const safeRuleCode = stripDiagnosticControlChars(diag.ruleCode);
    const safeMessage = stripDiagnosticControlChars(diag.message);
    const safeGuidance = stripDiagnosticControlChars(diag.guidance);
    const safeColumn = stripDiagnosticControlChars(diag.column ?? "");
    const ruleId = `EBA-DORA/${safeRuleCode.replaceAll(/\s+/gu, "-")}`;
    const level = sarifLevelForSeverity(diag.severity);

    if (!rulesById.has(ruleId)) {
      rulesById.set(ruleId, {
        defaultConfiguration: { level },
        fullDescription: {
          text: `EBA DORA Register of Information (ITS (EU) 2024/2956) deterministic check for ${safeRuleCode}. ${safeGuidance}`,
        },
        helpUri: DORAFOLIO_VALIDATOR_URL,
        id: ruleId,
        name: ruleId.replaceAll(/[^A-Za-z0-9_]/gu, "_"),
        properties: {
          tags: ["compliance", "dora", "eba", "xbrl-csv"],
        },
        shortDescription: {
          text: `EBA DORA RoI ${safeRuleCode}`,
        },
      });
    }

    const artifactUri =
      report.sourceKind === "directory" &&
      targetRelativePath &&
      targetRelativePath !== "." &&
      diag.filePath
        ? sanitizeSarifUri(
            `${targetRelativePath}/${diag.filePath}`,
            fallbackUri
          )
        : sanitizeSarifUri(
            report.sourceKind === "zip" ? targetRelativePath : diag.filePath,
            fallbackUri
          );
    const startLine =
      typeof diag.rowNumber === "number" && diag.rowNumber > 0
        ? diag.rowNumber
        : 1;

    results.push({
      level,
      locations: [
        {
          physicalLocation: {
            artifactLocation: { uri: artifactUri },
            region: { startLine },
          },
        },
      ],
      message: {
        text: `[${safeRuleCode}] ${safeMessage} Remediation: ${safeGuidance}`,
      },
      partialFingerprints: {
        primaryLocationLineHash: `${artifactUri}:${startLine}:${ruleId}:${safeColumn}`,
      },
      ruleId,
    });
  }

  return {
    $schema: "https://json.schemastore.org/sarif-2.1.0.json",
    runs: [
      {
        results,
        tool: {
          driver: {
            informationUri: DORAFOLIO_VALIDATOR_URL,
            name: ACTION_NAME,
            rules: [...rulesById.values()],
            version: ACTION_VERSION,
          },
        },
      },
    ],
    version: "2.1.0",
  };
};

const buildJsonReport = ({
  checkGleif,
  gleifWarnings = [],
  report,
  resolvedPath,
}) => ({
  action: ACTION_NAME,
  checkGleif: Boolean(checkGleif),
  diagnostics: report.diagnostics,
  gleifWarnings,
  links: {
    pricing: DORAFOLIO_PRICING_URL,
    validator: DORAFOLIO_VALIDATOR_URL,
  },
  packageName: report.packageName,
  resolvedPath,
  ruleCounts: report.ruleCounts,
  sourceKind: report.sourceKind,
  summary: report.summary,
  uniqueValidLeis: report.uniqueValidLeis,
  validatedAt: report.validatedAt,
  version: ACTION_VERSION,
});

const buildSummaryJson = ({
  checkGleif,
  gleifWarnings = [],
  report,
  reportPath = "",
  resolvedPath,
  sarifPath = "",
}) =>
  JSON.stringify({
    blockingCount: report.summary.blockingCount,
    checkGleif: Boolean(checkGleif),
    gleifWarnings,
    leiCount: report.summary.leiCount,
    packageName: report.packageName,
    passedChecksCount: report.summary.passedChecksCount,
    reportPath,
    resolvedPath,
    ruleCounts: report.ruleCounts,
    sarifPath,
    sourceKind: report.sourceKind,
    templatesDeclaredCount: report.summary.templatesDeclaredCount,
    templatesPresentCount: report.summary.templatesPresentCount,
    totalRows: report.summary.totalRows,
    verdict: report.summary.verdict,
    warningCount: report.summary.warningCount,
  });

const buildStepSummaryMarkdown = ({
  checkGleif,
  gleifWarnings = [],
  report,
  resolvedPath,
}) => {
  const { summary } = report;
  const statusBadge =
    summary.blockingCount === 0 && summary.warningCount === 0
      ? "PASS — READY FOR NCA"
      : summary.blockingCount === 0
        ? "PASS WITH WARNINGS"
        : "FAIL — WILL BE REJECTED";

  const lines = [
    `# ${ACTION_NAME}`,
    "",
    "| Metric | Result |",
    "| --- | --- |",
    `| **Verdict** | **${escapeMarkdownCell(statusBadge)}** |`,
    `| **Target Package** | \`${escapeMarkdownCell(resolvedPath || report.packageName)}\` (${escapeMarkdownCell(report.sourceKind)}) |`,
    `| **Blocking Errors** | **${summary.blockingCount}** |`,
    `| **Warnings** | ${summary.warningCount} |`,
    `| **Passed Rule Groups** | ${summary.passedChecksCount} |`,
    `| **Templates Present / Declared** | ${summary.templatesPresentCount} / 15 present · ${summary.templatesDeclaredCount} / 15 declared |`,
    `| **Data Rows Scanned** | ${summary.totalRows} |`,
    `| **Valid ISO 17442 LEIs** | ${summary.leiCount} (offline Mod-97-10 verified) |`,
    `| **Network / Telemetry Mode** | ${checkGleif ? "Opt-in GLEIF lookup (`api.gleif.org` only)" : "100% Offline (0 outbound network calls)"} |`,
    "",
  ];

  if (gleifWarnings.length > 0) {
    lines.push("> [!WARNING]");
    lines.push("> **Opt-in GLEIF Lookup Warnings**");

    for (const warning of gleifWarnings) {
      lines.push(`> - ${escapeMarkdownInline(warning)}`);
    }

    lines.push("");
  }

  const blockingDiagnostics = report.diagnostics.filter(
    (item) => item.severity === "blocking"
  );
  const warningDiagnostics = report.diagnostics.filter(
    (item) => item.severity === "warning"
  );
  const infoDiagnostics = report.diagnostics.filter(
    (item) => item.severity === "info"
  );

  if (blockingDiagnostics.length > 0) {
    const displayed = blockingDiagnostics.slice(0, 60);
    lines.push(
      `## Blocking EBA DORA RoI Errors (${blockingDiagnostics.length})`
    );
    lines.push("");
    lines.push(
      "| Rule | File / Template | Line | Column | Issue | Remediation |"
    );
    lines.push("| --- | --- | --- | --- | --- | --- |");

    for (const diag of displayed) {
      const target = diag.filePath || diag.template;
      const lineLabel = diag.rowNumber ? String(diag.rowNumber) : "-";
      lines.push(
        `| \`${escapeMarkdownCell(diag.ruleCode)}\` | \`${escapeMarkdownCell(target)}\` | ${lineLabel} | ${escapeMarkdownCell(diag.column || "-")} | ${escapeMarkdownCell(diag.message)} | ${escapeMarkdownCell(diag.guidance)} |`
      );
    }

    if (blockingDiagnostics.length > displayed.length) {
      lines.push("");
      lines.push(
        `_Showing first ${displayed.length} of ${blockingDiagnostics.length} blocking errors._`
      );
    }

    lines.push("");
  }

  if (warningDiagnostics.length > 0) {
    const displayed = warningDiagnostics.slice(0, 30);
    lines.push(`## Warnings (${warningDiagnostics.length})`);
    lines.push("");
    lines.push("| Rule | File / Template | Line | Issue | Remediation |");
    lines.push("| --- | --- | --- | --- | --- |");

    for (const diag of displayed) {
      const target = diag.filePath || diag.template;
      const lineLabel = diag.rowNumber ? String(diag.rowNumber) : "-";
      lines.push(
        `| \`${escapeMarkdownCell(diag.ruleCode)}\` | \`${escapeMarkdownCell(target)}\` | ${lineLabel} | ${escapeMarkdownCell(diag.message)} | ${escapeMarkdownCell(diag.guidance)} |`
      );
    }

    lines.push("");
  }

  if (infoDiagnostics.length > 0) {
    const displayed = infoDiagnostics.slice(0, 20);
    lines.push(`## Informational Advisories (${infoDiagnostics.length})`);
    lines.push("");
    lines.push("| Rule | File / Template | Line | Notice |");
    lines.push("| --- | --- | --- | --- |");

    for (const diag of displayed) {
      const target = diag.filePath || diag.template;
      const lineLabel = diag.rowNumber ? String(diag.rowNumber) : "-";
      lines.push(
        `| \`${escapeMarkdownCell(diag.ruleCode)}\` | \`${escapeMarkdownCell(target)}\` | ${lineLabel} | ${escapeMarkdownCell(diag.message)} |`
      );
    }

    lines.push("");
  }

  if (blockingDiagnostics.length === 0 && warningDiagnostics.length === 0) {
    lines.push("> [!TIP]");
    lines.push(
      "> All deterministic EBA DORA RoI (ITS (EU) 2024/2956 / DPM 4.0) structural, filing indicator, parameter, encoding, date/number/enum, ISO 17442 LEI checksum, and cross-table integrity checks passed with 0 errors."
    );
    lines.push("");
  }

  lines.push("---");
  lines.push(
    "### Need 1-Click Auto-Repair, Auditor PDF Certificates & Year-Round GLEIF Monitoring?"
  );
  lines.push("");
  lines.push(
    `- **Free Browser-Local Validator (0 bytes uploaded):** [DoraFolio DORA RoI Validator](${DORAFOLIO_VALIDATOR_URL})`
  );
  lines.push(
    `- **1-Click Auto-Repair & Audit Readiness:** [DoraFolio Pricing](${DORAFOLIO_PRICING_URL}) — browser-local xBRL-CSV Auto-Repair, Board & Auditor PDF validation certificates, live GLEIF LEI expiry alerts, and a tamper-evident Article 28(3) SHA-256 audit ledger.`
  );

  return `${lines.join("\n")}\n`;
};

// --- github.mjs ---

const readActionInput = (name, env = process.env) => {
  const key = `INPUT_${name.replaceAll(" ", "_").toUpperCase()}`;

  return (env[key] ?? "").trim();
};

const formatAnnotationProps = ({ file, line, title } = {}) => {
  const parts = [];

  if (file) {
    parts.push(`file=${escapeGitHubCommandProperty(file)}`);
  }

  if (typeof line === "number" && line > 0) {
    parts.push(`line=${line}`);
  }

  if (title) {
    parts.push(`title=${escapeGitHubCommandProperty(title)}`);
  }

  return parts.length > 0 ? ` ${parts.join(",")}` : "";
};

const sanitizeLogLine = (value) => {
  let sanitized = "";

  for (const ch of String(value ?? "")) {
    const code = ch.codePointAt(0) ?? 0;

    if (code === 0x0a || code === 0x0d || code === 0x09) {
      sanitized += " ";
    } else if (code >= 0x20 && code !== 0x7f) {
      sanitized += ch;
    }
  }

  return sanitized;
};

const createGitHubIO = ({
  env = process.env,
  stderr = process.stderr,
  stdout = process.stdout,
} = {}) => {
  const info = (message) => {
    stdout.write(`${sanitizeLogLine(message)}\n`);
  };

  const notice = (message, props) => {
    stdout.write(
      `::notice${formatAnnotationProps(props)}::${escapeGitHubCommandValue(message)}\n`
    );
  };

  const warning = (message, props) => {
    stdout.write(
      `::warning${formatAnnotationProps(props)}::${escapeGitHubCommandValue(message)}\n`
    );
  };

  const error = (message, props) => {
    stdout.write(
      `::error${formatAnnotationProps(props)}::${escapeGitHubCommandValue(message)}\n`
    );
  };

  const setOutput = (name, value) => {
    const safeValue = String(value ?? "");
    const outputFile = env.GITHUB_OUTPUT;

    if (!outputFile) {
      return;
    }

    let delimiter = `ghadelimiter_${randomBytes(16).toString("hex")}`;

    while (safeValue.includes(delimiter)) {
      delimiter = `ghadelimiter_${randomBytes(16).toString("hex")}`;
    }

    appendFileSync(
      outputFile,
      `${name}<<${delimiter}\n${safeValue}\n${delimiter}\n`,
      "utf-8"
    );
  };

  const writeStepSummary = (markdown) => {
    const summaryFile = env.GITHUB_STEP_SUMMARY;

    if (!summaryFile) {
      return;
    }

    appendFileSync(summaryFile, String(markdown ?? ""), "utf-8");
  };

  const logStderr = (message) => {
    stderr.write(`${String(message ?? "")}\n`);
  };

  return {
    error,
    info,
    logStderr,
    notice,
    setOutput,
    warning,
    writeStepSummary,
  };
};

// --- index.mjs ---

const resolveAnnotationFile = (diag, report, resolvedPath) => {
  if (report.sourceKind === "directory" && diag.filePath) {
    return resolvedPath && resolvedPath !== "."
      ? `${resolvedPath}/${diag.filePath}`
      : diag.filePath;
  }

  return resolvedPath || diag.filePath || undefined;
};

export const runAction = async ({
  cwd = process.cwd(),
  env = process.env,
  fetchImpl = fetch,
  stderr = process.stderr,
  stdout = process.stdout,
} = {}) => {
  const io = createGitHubIO({ env, stderr, stdout });

  try {
    const workspaceRoot =
      (env.GITHUB_WORKSPACE ?? "").trim().length > 0
        ? env.GITHUB_WORKSPACE.trim()
        : cwd;
    const targetPath = readActionInput("path", env) || ".";
    const failOnError = parseBooleanInput(
      readActionInput("fail-on-error", env),
      true
    );
    const failOnWarning = parseBooleanInput(
      readActionInput("fail-on-warning", env),
      false
    );
    const writeSummary = parseBooleanInput(
      readActionInput("write-summary", env),
      true
    );
    const checkGleif = parseBooleanInput(
      readActionInput("check-gleif", env),
      false
    );
    const reportFileInput = readActionInput("report-file", env);
    const sarifFileInput = readActionInput("sarif-file", env);

    const { packageData, realRoot, resolvedPath } = loadDoraPackage(
      workspaceRoot,
      targetPath
    );

    // Run deterministic offline validation first (zero network calls).
    let report = validateDoraPackage(packageData);
    let gleifWarnings = [];

    if (checkGleif && report.uniqueValidLeis.length > 0) {
      const gleifBatch = await fetchGleifRecordsBatch(report.uniqueValidLeis, {
        fetchImpl,
      });
      gleifWarnings = gleifBatch.warnings;

      for (const warnMsg of gleifWarnings) {
        io.warning(warnMsg);
      }

      report = validateDoraPackage(packageData, {
        gleifRecordsByLei: gleifBatch.recordsByLei,
        validatedAt: report.validatedAt,
      });
    }

    let reportRelativePath = "";

    if (reportFileInput) {
      const safeReport = resolveSafeWorkspacePath(realRoot, reportFileInput, {
        label: "report-file",
        mustExist: false,
      });
      const jsonReport = buildJsonReport({
        checkGleif,
        gleifWarnings,
        report,
        resolvedPath,
      });
      mkdirSync(path.dirname(safeReport.absolutePath), { recursive: true });
      writeFileSync(
        safeReport.absolutePath,
        `${JSON.stringify(jsonReport, null, 2)}\n`,
        "utf-8"
      );
      reportRelativePath = safeReport.relativePath;
      io.info(`JSON validation report written to ${reportRelativePath}`);
    }

    let sarifRelativePath = "";

    if (sarifFileInput) {
      const safeSarif = resolveSafeWorkspacePath(realRoot, sarifFileInput, {
        label: "sarif-file",
        mustExist: false,
      });
      const sarifReport = buildSarifReport({
        report,
        targetRelativePath: resolvedPath,
      });
      mkdirSync(path.dirname(safeSarif.absolutePath), { recursive: true });
      writeFileSync(
        safeSarif.absolutePath,
        `${JSON.stringify(sarifReport, null, 2)}\n`,
        "utf-8"
      );
      sarifRelativePath = safeSarif.relativePath;
      io.info(`SARIF 2.1.0 report written to ${sarifRelativePath}`);
    }

    const summaryJson = buildSummaryJson({
      checkGleif,
      gleifWarnings,
      report,
      reportPath: reportRelativePath,
      resolvedPath,
      sarifPath: sarifRelativePath,
    });

    const summaryMarkdown = buildStepSummaryMarkdown({
      checkGleif,
      gleifWarnings,
      report,
      resolvedPath,
    });

    if (writeSummary) {
      io.writeStepSummary(summaryMarkdown);
    }

    io.setOutput("verdict", report.summary.verdict);
    io.setOutput("blocking-count", String(report.summary.blockingCount));
    io.setOutput("warning-count", String(report.summary.warningCount));
    io.setOutput(
      "passed-checks-count",
      String(report.summary.passedChecksCount)
    );
    io.setOutput(
      "templates-declared-count",
      String(report.summary.templatesDeclaredCount)
    );
    io.setOutput(
      "templates-present-count",
      String(report.summary.templatesPresentCount)
    );
    io.setOutput("lei-count", String(report.summary.leiCount));
    io.setOutput("report-path", reportRelativePath);
    io.setOutput("sarif-path", sarifRelativePath);
    io.setOutput("summary-json", summaryJson);

    const blockingDiagnostics = report.diagnostics.filter(
      (item) => item.severity === "blocking"
    );
    const warningDiagnostics = report.diagnostics.filter(
      (item) => item.severity === "warning"
    );

    for (const diag of blockingDiagnostics.slice(0, 25)) {
      io.error(`[${diag.ruleCode}] ${diag.message} Hint: ${diag.guidance}`, {
        file: resolveAnnotationFile(diag, report, resolvedPath),
        line: diag.rowNumber ?? undefined,
        title: `DORA RoI ${diag.ruleCode}`,
      });
    }

    for (const diag of warningDiagnostics.slice(0, 15)) {
      io.warning(`[${diag.ruleCode}] ${diag.message} Hint: ${diag.guidance}`, {
        file: resolveAnnotationFile(diag, report, resolvedPath),
        line: diag.rowNumber ?? undefined,
        title: `DORA RoI ${diag.ruleCode}`,
      });
    }

    io.info(
      `${ACTION_NAME} complete: ${report.summary.verdict} | Blocking: ${report.summary.blockingCount} | Warnings: ${report.summary.warningCount} | Passed Checks: ${report.summary.passedChecksCount} | Templates: ${report.summary.templatesPresentCount}/15 | Valid LEIs: ${report.summary.leiCount}`
    );

    if (report.summary.blockingCount > 0 || report.summary.warningCount > 0) {
      io.info(
        `Need 1-click browser-local Auto-Repair, Board/Auditor PDF certificates, or live GLEIF alerts? Visit ${DORAFOLIO_PRICING_URL} (free browser validator: ${DORAFOLIO_VALIDATOR_URL})`
      );
    }

    const failureReasons = [];

    if (failOnError && report.summary.blockingCount > 0) {
      failureReasons.push(
        `Found ${report.summary.blockingCount} blocking EBA DORA RoI validation error(s) (fail-on-error is enabled).`
      );
    }

    if (failOnWarning && report.summary.warningCount > 0) {
      failureReasons.push(
        `Found ${report.summary.warningCount} EBA DORA RoI warning(s) (fail-on-warning is enabled).`
      );
    }

    if (failureReasons.length > 0) {
      for (const reason of failureReasons) {
        io.error(reason);
      }

      return {
        exitCode: 1,
        failureReasons,
        gleifWarnings,
        report,
        reportPath: reportRelativePath,
        resolvedPath,
        sarifPath: sarifRelativePath,
        summaryJson,
        summaryMarkdown,
      };
    }

    return {
      exitCode: 0,
      failureReasons: [],
      gleifWarnings,
      report,
      reportPath: reportRelativePath,
      resolvedPath,
      sarifPath: sarifRelativePath,
      summaryJson,
      summaryMarkdown,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    io.error(message);

    return {
      exitCode: 1,
      failureReasons: [message],
    };
  }
};

const isDirectExecution = () => {
  if (!process.argv[1]) {
    return false;
  }

  try {
    return (
      realpathSync(path.resolve(process.argv[1])) ===
      realpathSync(fileURLToPath(import.meta.url))
    );
  } catch {
    return false;
  }
};

if (isDirectExecution()) {
  const result = await runAction();
  process.exitCode = result.exitCode;
}
