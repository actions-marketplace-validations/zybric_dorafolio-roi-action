import { mkdirSync, realpathSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  ACTION_NAME,
  DORAFOLIO_PRICING_URL,
  DORAFOLIO_VALIDATOR_URL,
} from "./constants.mjs";
import { createGitHubIO, readActionInput } from "./github.mjs";
import { fetchGleifRecordsBatch } from "./lei.mjs";
import { loadDoraPackage } from "./loader.mjs";
import {
  buildJsonReport,
  buildSarifReport,
  buildStepSummaryMarkdown,
  buildSummaryJson,
} from "./reports.mjs";
import { resolveSafeWorkspacePath } from "./security.mjs";
import { parseBooleanInput } from "./utils.mjs";
import { validateDoraPackage } from "./validator.mjs";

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
