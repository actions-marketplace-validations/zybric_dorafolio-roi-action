import { ISO_COUNTRY_CODES } from "./constants.mjs";
import { isValidLeiChecksum, isValidLeiSyntax } from "./lei.mjs";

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

export const extractArchiveBaseStem = (archiveName) => {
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

export const validateNcaZipFileName = (archiveName) => {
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

export const buildInnerDirMismatchMessage = (expectedStem, rootFolders) => {
  if (rootFolders.length === 1 && rootFolders[0] === "") {
    return `${CBI_INNER_DIR_MISMATCH_VERBATIM}. ZIP entries sit at archive root instead of inside a single top-level directory "${expectedStem}/".`;
  }

  return `${CBI_INNER_DIR_MISMATCH_VERBATIM}. Found inner root directory [${rootFolders.join(", ") || "none"}], expected exact case-sensitive "${expectedStem}".`;
};
