import { ISO_CURRENCY_CODES } from "./constants.mjs";

export const CLOSED_DOMAIN_ENUM_RULE_CODE = "enumie:InvalidFactValue";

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

export const collectClosedDomainEnumIssues = (pkg, context) => {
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
