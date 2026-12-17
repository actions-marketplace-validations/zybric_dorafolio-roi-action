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
const ACTION_VERSION = "1.0.0";

const DORAFOLIO_VALIDATOR_URL =
  "https://dorafolio.zybric.com/tools/dora-roi-validator";
const DORAFOLIO_PRICING_URL = "https://dorafolio.zybric.com/pricing";
const GLEIF_API_BASE_URL = "https://api.gleif.org/api/v1/lei-records";

const MAX_ARCHIVE_BYTES = 25 * 1024 * 1024;
const MAX_ARCHIVE_ENTRIES = 250;
const MAX_ARCHIVE_UNCOMPRESSED_BYTES = 50 * 1024 * 1024;
const MAX_SINGLE_FILE_BYTES = 15 * 1024 * 1024;
const MAX_WALK_DEPTH = 10;
const MAX_GLEIF_LOOKUPS = 50;
const GLEIF_TIMEOUT_MS = 8000;
const GLEIF_CONCURRENCY = 5;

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
  "B_03.01": ["c0010", "c0020"],
  "B_03.02": ["c0010", "c0020", "c0030"],
  "B_03.03": ["c0010", "c0020"],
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
  "B_99.01": ["c0010", "c0020", "c0030", "c0040"],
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
  "B_99.01": ["c0010"],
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

const ISO_CURRENCY_CODES = new Set([
  "AED",
  "AUD",
  "BGN",
  "BRL",
  "CAD",
  "CHF",
  "CNY",
  "CZK",
  "DKK",
  "EUR",
  "GBP",
  "HKD",
  "HUF",
  "ILS",
  "INR",
  "ISK",
  "JPY",
  "KRW",
  "MXN",
  "NOK",
  "NZD",
  "PLN",
  "RON",
  "SEK",
  "SGD",
  "TRY",
  "USD",
  "ZAR",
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

const escapeMarkdownCell = (value) =>
  String(value ?? "")
    .replaceAll(/\r?\n/gu, " ")
    .replaceAll(/[\u0000-\u001F\u007F]/gu, "")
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

const parseCsvText = (rawText) => {
  const cleaned = rawText.startsWith("\uFEFF") ? rawText.slice(1) : rawText;

  if (cleaned.trim().length === 0) {
    return { delimiter: ",", rows: [] };
  }

  const firstNewline = cleaned.indexOf("\n");
  const firstLine =
    firstNewline === -1 ? cleaned : cleaned.slice(0, firstNewline);
  const delimiter = detectCsvDelimiter(firstLine);
  const rows = [];
  let currentRow = [];
  let currentField = "";
  let inQuotes = false;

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
      currentRow.push(currentField.trim());
      currentField = "";
    } else if (ch === "\n") {
      currentRow.push(currentField.trim());

      if (currentRow.some((cell) => cell.length > 0)) {
        rows.push(currentRow);
      }

      currentRow = [];
      currentField = "";
    } else if (ch !== "\r") {
      currentField += ch;
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField.trim());

    if (currentRow.some((cell) => cell.length > 0)) {
      rows.push(currentRow);
    }
  }

  return { delimiter, rows };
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

  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }

  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
};

// --- security.mjs ---

const isPathInsideRoot = (realRoot, candidatePath) => {
  const relative = path.relative(realRoot, candidatePath);

  return (
    relative === "" ||
    (!relative.startsWith("..") && !path.isAbsolute(relative))
  );
};

const resolveSafeWorkspacePath = (
  workspaceRoot,
  rawTargetPath,
  { mustExist = true, label = "path" } = {}
) => {
  if (typeof rawTargetPath !== "string" || rawTargetPath.includes("\0")) {
    throw new Error(`Invalid ${label}: path contains forbidden null bytes.`);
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
const ZIP_MAX_COMMENT_LENGTH = 65_535;
const ZIP_UTF8_FLAG = 0x0800;

const ZIP_NAME_UTF8_DECODER = new TextDecoder("utf-8", { fatal: false });
const ZIP_NAME_LATIN1_DECODER = new TextDecoder("latin1");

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
  const normalized = entryName.replaceAll("\\", "/");

  if (normalized.startsWith("/") || /^[A-Za-z]:/u.test(normalized)) {
    return true;
  }

  return normalized.split("/").some((segment) => segment === "..");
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

  const diskNumber = buffer.readUInt16LE(eocdOffset + 4);
  const cdStartDisk = buffer.readUInt16LE(eocdOffset + 6);
  const totalEntries = buffer.readUInt16LE(eocdOffset + 10);
  const cdSize = buffer.readUInt32LE(eocdOffset + 12);
  const cdOffset = buffer.readUInt32LE(eocdOffset + 16);

  if (diskNumber !== 0 || cdStartDisk !== 0) {
    throw new Error("Multi-disk ZIP archives are not supported.");
  }

  if (
    totalEntries === 0xffff ||
    cdSize === 0xffff_ffff ||
    cdOffset === 0xffff_ffff
  ) {
    throw new Error("ZIP64 archives are not supported for DORA RoI packages.");
  }

  if (totalEntries > maxEntries) {
    throw new Error(
      `Archive exceeds maximum entry limit of ${maxEntries} files (found ${totalEntries}).`
    );
  }

  if (cdOffset + cdSize > eocdOffset) {
    throw new Error(
      "Invalid ZIP archive: Central Directory extends beyond archive bounds."
    );
  }

  const entries = [];
  let cursor = cdOffset;
  let totalUncompressed = 0;

  for (let i = 0; i < totalEntries; i += 1) {
    if (cursor + 46 > buffer.byteLength) {
      throw new Error(
        "Invalid ZIP archive: truncated Central Directory entry."
      );
    }

    if (buffer.readUInt32LE(cursor) !== ZIP_CD_SIGNATURE) {
      throw new Error(
        `Invalid ZIP archive: bad Central Directory signature at entry ${i + 1}.`
      );
    }

    const flags = buffer.readUInt16LE(cursor + 8);
    const compressionMethod = buffer.readUInt16LE(cursor + 10);
    const compressedSize = buffer.readUInt32LE(cursor + 20);
    const uncompressedSize = buffer.readUInt32LE(cursor + 24);
    const fileNameLength = buffer.readUInt16LE(cursor + 28);
    const extraLength = buffer.readUInt16LE(cursor + 30);
    const commentLength = buffer.readUInt16LE(cursor + 32);
    const localHeaderOffset = buffer.readUInt32LE(cursor + 42);

    const nameStart = cursor + 46;
    const nameEnd = nameStart + fileNameLength;

    if (nameEnd + extraLength + commentLength > buffer.byteLength) {
      throw new Error("Invalid ZIP archive: truncated entry metadata.");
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

    if (isDirectory) {
      entries.push({
        bytes: new Uint8Array(0),
        isDirectory: true,
        rawPath: rawName,
      });
      continue;
    }

    if (
      uncompressedSize > maxSingleFileBytes ||
      (compressionMethod === 0 && compressedSize > maxSingleFileBytes)
    ) {
      throw new Error(
        `Archive entry "${rawName}" exceeds maximum single-file limit of ${Math.round(maxSingleFileBytes / (1024 * 1024))} MB.`
      );
    }

    if (localHeaderOffset + 30 > buffer.byteLength) {
      throw new Error(
        `Invalid ZIP archive: local header offset out of bounds for "${rawName}".`
      );
    }

    if (buffer.readUInt32LE(localHeaderOffset) !== ZIP_LFH_SIGNATURE) {
      throw new Error(
        `Invalid ZIP archive: invalid Local File Header signature for "${rawName}".`
      );
    }

    const lfhNameLen = buffer.readUInt16LE(localHeaderOffset + 26);
    const lfhExtraLen = buffer.readUInt16LE(localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + lfhNameLen + lfhExtraLen;
    const dataEnd = dataStart + compressedSize;

    if (dataEnd > buffer.byteLength) {
      throw new Error(
        `Invalid ZIP archive: compressed payload out of bounds for "${rawName}".`
      );
    }

    const compressedSlice = buffer.subarray(dataStart, dataEnd);
    let data;

    if (compressionMethod === 0) {
      data = new Uint8Array(compressedSlice);
    } else if (compressionMethod === 8) {
      const inflated = inflateRawSync(compressedSlice, {
        maxOutputLength: Math.min(
          maxSingleFileBytes,
          maxUncompressedBytes - totalUncompressed
        ),
      });
      data = new Uint8Array(
        inflated.buffer,
        inflated.byteOffset,
        inflated.byteLength
      );
    } else {
      throw new Error(
        `Unsupported ZIP compression method ${compressionMethod} for "${rawName}". Only stored (0) and deflate (8) are supported.`
      );
    }

    if (data.byteLength > maxSingleFileBytes) {
      throw new Error(
        `Archive entry "${rawName}" exceeds maximum single-file limit of ${Math.round(maxSingleFileBytes / (1024 * 1024))} MB.`
      );
    }

    totalUncompressed += data.byteLength;

    if (totalUncompressed > maxUncompressedBytes) {
      throw new Error(
        `Archive exceeds maximum total uncompressed size limit of ${Math.round(maxUncompressedBytes / (1024 * 1024))} MB.`
      );
    }

    entries.push({ bytes: data, isDirectory: false, rawPath: rawName });
  }

  return entries;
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

const parsePackageFromEntries = (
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

const LEI_FORMAT_PATTERN = /^[A-Z0-9]{20}$/u;

const normalizeLei = (raw) =>
  String(raw ?? "")
    .trim()
    .toUpperCase()
    .replaceAll(/\s+/gu, "");

const isValidLeiSyntax = (raw) =>
  LEI_FORMAT_PATTERN.test(normalizeLei(raw));

const computeIso7064Mod97 = (lei) => {
  const normalized = normalizeLei(lei);

  if (!LEI_FORMAT_PATTERN.test(normalized)) {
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

const normalizeLegalName = (value) =>
  String(value ?? "")
    .trim()
    .toUpperCase()
    .replaceAll(/[.,'"`]/gu, "")
    .replaceAll(/\s+/gu, " ");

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
  const statusIssue =
    !record.found ||
    (record.registrationStatus !== null &&
      record.registrationStatus.toUpperCase() !== "ISSUED");

  const nameMatch =
    !expectedName || !record.legalName
      ? true
      : normalizeLegalName(expectedName) ===
        normalizeLegalName(record.legalName);

  const countryMatch =
    !expectedCountry || !record.country
      ? true
      : expectedCountry.trim().toUpperCase() ===
        record.country.trim().toUpperCase();

  return {
    countryMatch,
    expectedCountry,
    expectedName,
    expiresWithin30Days: Boolean(record.expiresWithin30Days),
    lei: record.lei,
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
  const uniqueLeis = [...new Set(leis.map(normalizeLei))].filter(
    (lei) => isValidLeiSyntax(lei) && isValidLeiChecksum(lei)
  );
  const limited = uniqueLeis.slice(0, maxLookups);
  const truncated = uniqueLeis.length > limited.length;
  const recordsByLei = new Map();
  const warnings = [];

  if (truncated) {
    warnings.push(
      `Opt-in GLEIF lookup capped at ${maxLookups} unique LEIs (skipped ${uniqueLeis.length - limited.length}).`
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
    truncated,
    warnings,
  };
};

// --- validator.mjs ---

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

const validateDoraPackage = (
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

// --- reports.mjs ---

const sanitizeSarifUri = (
  rawUri,
  fallback = "reports/FilingIndicators.csv"
) => {
  const posix = String(rawUri || fallback)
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
    const ruleId = `EBA-DORA/${diag.ruleCode.replaceAll(/\s+/gu, "-")}`;
    const level = sarifLevelForSeverity(diag.severity);

    if (!rulesById.has(ruleId)) {
      rulesById.set(ruleId, {
        defaultConfiguration: { level },
        fullDescription: {
          text: `EBA DORA Register of Information (ITS (EU) 2024/2956) deterministic check for ${diag.ruleCode}. ${diag.guidance}`,
        },
        helpUri: DORAFOLIO_VALIDATOR_URL,
        id: ruleId,
        name: ruleId.replaceAll(/[^A-Za-z0-9_]/gu, "_"),
        properties: {
          tags: ["compliance", "dora", "eba", "xbrl-csv"],
        },
        shortDescription: {
          text: `EBA DORA RoI ${diag.ruleCode}`,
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
        text: `[${diag.ruleCode}] ${diag.message} Remediation: ${diag.guidance}`,
      },
      partialFingerprints: {
        primaryLocationLineHash: `${artifactUri}:${startLine}:${ruleId}:${diag.column ?? ""}`,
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

const createGitHubIO = ({
  env = process.env,
  stderr = process.stderr,
  stdout = process.stdout,
} = {}) => {
  const info = (message) => {
    stdout.write(`${String(message ?? "")}\n`);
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
