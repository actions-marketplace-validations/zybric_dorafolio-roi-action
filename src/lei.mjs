import {
  ACTION_VERSION,
  GLEIF_API_BASE_URL,
  GLEIF_CONCURRENCY,
  GLEIF_TIMEOUT_MS,
  MAX_GLEIF_LOOKUPS,
} from "./constants.mjs";

const LEI_FORMAT_PATTERN = /^[A-Z0-9]{18}[0-9]{2}$/u;
const LEI_CHECK_DIGITS_MIN = 2;
const LEI_CHECK_DIGITS_MAX = 98;

const hasValidLeiCheckDigitRange = (lei) => {
  const checkDigits = Number(lei.slice(18, 20));

  return (
    checkDigits >= LEI_CHECK_DIGITS_MIN && checkDigits <= LEI_CHECK_DIGITS_MAX
  );
};

export const normalizeLei = (raw) =>
  String(raw ?? "")
    .trim()
    .toUpperCase()
    .replaceAll(/\s+/gu, "");

export const isValidLeiSyntax = (raw) =>
  typeof raw === "string" &&
  LEI_FORMAT_PATTERN.test(raw) &&
  hasValidLeiCheckDigitRange(raw);

export const computeIso7064Mod97 = (lei) => {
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

export const isValidLeiChecksum = (raw) => computeIso7064Mod97(raw) === 1;

const FICTIONAL_SAMPLE_LEI_PREFIX = "999900";

export const isFictionalSampleLei = (raw) => {
  const normalized = normalizeLei(raw);

  return (
    isValidLeiSyntax(normalized) &&
    normalized.startsWith(FICTIONAL_SAMPLE_LEI_PREFIX) &&
    !normalized.includes("DUMMY")
  );
};

export const partitionLiveGleifLeis = (leis) => {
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

export const normalizeLegalName = (value) =>
  String(value ?? "")
    .normalize("NFKC")
    .trim()
    .toUpperCase()
    .replaceAll(/[.'"‘’“”`´]/gu, "")
    .replaceAll(/[,;:/()\-–—_]/gu, " ")
    .replaceAll(/\s+/gu, " ")
    .trim();

export const isRenewalWithinDays = (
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

export const evaluateGleifDrift = ({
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

export const fetchGleifRecordsBatch = async (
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
