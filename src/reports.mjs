import {
  ACTION_NAME,
  ACTION_VERSION,
  DORAFOLIO_PRICING_URL,
  DORAFOLIO_VALIDATOR_URL,
} from "./constants.mjs";
import {
  escapeMarkdownCell,
  escapeMarkdownInline,
  stripDiagnosticControlChars,
} from "./utils.mjs";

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

export const buildSarifReport = ({ report, targetRelativePath }) => {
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

export const buildJsonReport = ({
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

export const buildSummaryJson = ({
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

export const buildStepSummaryMarkdown = ({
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
