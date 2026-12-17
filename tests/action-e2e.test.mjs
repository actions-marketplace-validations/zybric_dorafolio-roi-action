import assert from "node:assert/strict";
import {
  cpSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import { Writable } from "node:stream";
import { describe, it } from "node:test";

import { runAction } from "../src/index.mjs";
import {
  buildZipBuffer,
  loadValidFixtureEntriesMap,
  TEST_LEIS,
  VALID_FIXTURE_DIR,
} from "./helpers.mjs";

const createMemoryStream = () => {
  const chunks = [];
  const stream = new Writable({
    write(chunk, _enc, cb) {
      chunks.push(chunk.toString("utf-8"));
      cb();
    },
  });

  return {
    stream,
    text: () => chunks.join(""),
  };
};

describe("GitHub Action end-to-end execution", () => {
  it("validates a clean ZIP offline with 0 network calls, sets all outputs, and writes summary + JSON + SARIF", async () => {
    const tmpDir = mkdtempSync(path.join(os.tmpdir(), "dorafolio-e2e-ok-"));

    try {
      const outputFile = path.join(tmpDir, "github-output.txt");
      const summaryFile = path.join(tmpDir, "github-summary.md");
      writeFileSync(outputFile, "", "utf-8");
      writeFileSync(summaryFile, "", "utf-8");

      const zipBuf = buildZipBuffer(
        loadValidFixtureEntriesMap("DORA_ROI_2027_VALID")
      );
      writeFileSync(path.join(tmpDir, "DORA_ROI_2027_VALID.zip"), zipBuf);

      let fetchCallCount = 0;
      const forbiddenFetch = async () => {
        fetchCallCount += 1;
        throw new Error("Network access must not occur when check-gleif=false");
      };

      const stdout = createMemoryStream();
      const stderr = createMemoryStream();

      const res = await runAction({
        cwd: tmpDir,
        env: {
          GITHUB_OUTPUT: outputFile,
          GITHUB_STEP_SUMMARY: summaryFile,
          GITHUB_WORKSPACE: tmpDir,
          "INPUT_FAIL-ON-ERROR": "true",
          INPUT_PATH: "DORA_ROI_2027_VALID.zip",
          "INPUT_REPORT-FILE": "artifacts/report.json",
          "INPUT_SARIF-FILE": "artifacts/report.sarif",
          "INPUT_WRITE-SUMMARY": "true",
        },
        fetchImpl: forbiddenFetch,
        stderr: stderr.stream,
        stdout: stdout.stream,
      });

      assert.equal(fetchCallCount, 0);
      assert.equal(res.exitCode, 0);
      assert.equal(res.report.summary.verdict, "READY FOR NCA");
      assert.equal(res.report.summary.blockingCount, 0);

      const outputText = readFileSync(outputFile, "utf-8");
      assert.match(outputText, /verdict<<ghadelimiter_[\s\S]+READY FOR NCA/u);
      assert.match(outputText, /blocking-count<<ghadelimiter_[\s\S]+0/u);
      assert.match(
        outputText,
        /templates-present-count<<ghadelimiter_[\s\S]+15/u
      );
      assert.match(outputText, /lei-count<<ghadelimiter_[\s\S]+3/u);
      assert.match(
        outputText,
        /report-path<<ghadelimiter_[\s\S]+artifacts\/report\.json/u
      );
      assert.match(
        outputText,
        /sarif-path<<ghadelimiter_[\s\S]+artifacts\/report\.sarif/u
      );

      const summaryMd = readFileSync(summaryFile, "utf-8");
      assert.match(summaryMd, /PASS — READY FOR NCA/u);
      assert.match(summaryMd, /0 outbound network calls/u);
      assert.match(summaryMd, /https:\/\/dorafolio\.zybric\.com\/pricing/u);
      assert.match(
        summaryMd,
        /https:\/\/dorafolio\.zybric\.com\/tools\/dora-roi-validator/u
      );

      const jsonReport = JSON.parse(
        readFileSync(path.join(tmpDir, "artifacts/report.json"), "utf-8")
      );
      assert.equal(jsonReport.summary.verdict, "READY FOR NCA");
      assert.equal(jsonReport.checkGleif, false);

      const sarifReport = JSON.parse(
        readFileSync(path.join(tmpDir, "artifacts/report.sarif"), "utf-8")
      );
      assert.equal(sarifReport.version, "2.1.0");
      assert.equal(
        sarifReport.runs[0].tool.driver.informationUri,
        "https://dorafolio.zybric.com/tools/dora-roi-validator"
      );
      assert.equal(sarifReport.runs[0].results.length, 0);
    } finally {
      rmSync(tmpDir, { force: true, recursive: true });
    }
  });

  it("fails on blocking errors with annotations & remediation, and respects fail-on-error=false and write-summary=false", async () => {
    const tmpDir = mkdtempSync(path.join(os.tmpdir(), "dorafolio-e2e-fail-"));

    try {
      const outputFile = path.join(tmpDir, "github-output.txt");
      const summaryFile = path.join(tmpDir, "github-summary.md");
      writeFileSync(outputFile, "", "utf-8");
      writeFileSync(summaryFile, "", "utf-8");

      const entries = loadValidFixtureEntriesMap("BROKEN_ROI");
      entries.set(
        "BROKEN_ROI/reports/FilingIndicators.csv",
        Buffer.from("templateID,reported\nB_01.01,true\nB_01.03,false\n")
      );
      writeFileSync(
        path.join(tmpDir, "BROKEN_ROI.zip"),
        buildZipBuffer(entries)
      );

      const stdout = createMemoryStream();

      const failedRes = await runAction({
        cwd: tmpDir,
        env: {
          GITHUB_OUTPUT: outputFile,
          GITHUB_STEP_SUMMARY: summaryFile,
          GITHUB_WORKSPACE: tmpDir,
          "INPUT_FAIL-ON-ERROR": "true",
          INPUT_PATH: "BROKEN_ROI.zip",
          "INPUT_SARIF-FILE": "out.sarif",
          "INPUT_WRITE-SUMMARY": "true",
        },
        fetchImpl: async () => {
          throw new Error("No network calls allowed by default");
        },
        stdout: stdout.stream,
      });

      assert.equal(failedRes.exitCode, 1);
      assert.equal(failedRes.report.summary.verdict, "WILL BE REJECTED");
      assert.ok(failedRes.report.summary.blockingCount > 0);
      assert.match(stdout.text(), /::error /u);
      assert.match(stdout.text(), /Error 808/u);
      assert.match(stdout.text(), /https:\/\/dorafolio\.zybric\.com\/pricing/u);

      const sarif = JSON.parse(
        readFileSync(path.join(tmpDir, "out.sarif"), "utf-8")
      );
      assert.ok(sarif.runs[0].results.length > 0);
      assert.ok(
        sarif.runs[0].tool.driver.rules.some(
          (r) => r.id === "EBA-DORA/Error-808"
        )
      );

      const summaryFile2 = path.join(tmpDir, "github-summary-2.md");
      writeFileSync(summaryFile2, "", "utf-8");

      const softRes = await runAction({
        cwd: tmpDir,
        env: {
          GITHUB_STEP_SUMMARY: summaryFile2,
          GITHUB_WORKSPACE: tmpDir,
          "INPUT_FAIL-ON-ERROR": "false",
          INPUT_PATH: "BROKEN_ROI.zip",
          "INPUT_WRITE-SUMMARY": "false",
        },
        fetchImpl: async () => {
          throw new Error("No network calls allowed by default");
        },
        stdout: createMemoryStream().stream,
      });

      assert.equal(softRes.exitCode, 0);
      assert.equal(readFileSync(summaryFile2, "utf-8"), "");
    } finally {
      rmSync(tmpDir, { force: true, recursive: true });
    }
  });

  it("supports opt-in check-gleif=true against mocked api.gleif.org", async () => {
    const tmpDir = mkdtempSync(path.join(os.tmpdir(), "dorafolio-e2e-gleif-"));

    try {
      const pkgDir = path.join(tmpDir, "valid-dora-roi");
      cpSync(VALID_FIXTURE_DIR, pkgDir, { recursive: true });

      const soonDate = new Date(
        Date.now() + 10 * 24 * 60 * 60 * 1000
      ).toISOString();
      const farDate = new Date(
        Date.now() + 180 * 24 * 60 * 60 * 1000
      ).toISOString();

      const requestedUrls = [];
      const mockFetch = async (url) => {
        const u = String(url);
        requestedUrls.push(u);

        if (u.includes(TEST_LEIS.deutscheBank)) {
          return new Response(
            JSON.stringify({
              data: {
                attributes: {
                  entity: {
                    legalAddress: { country: "DE" },
                    legalName: { name: "DEUTSCHE BANK AKTIENGESELLSCHAFT" },
                  },
                  registration: {
                    nextRenewalDate: soonDate,
                    status: "ISSUED",
                  },
                },
              },
            }),
            { status: 200 }
          );
        }

        if (u.includes(TEST_LEIS.sap)) {
          return new Response(
            JSON.stringify({
              data: {
                attributes: {
                  entity: {
                    legalAddress: { country: "DE" },
                    legalName: { name: "SAP SE" },
                  },
                  registration: {
                    nextRenewalDate: farDate,
                    status: "LAPSED",
                  },
                },
              },
            }),
            { status: 200 }
          );
        }

        return new Response(
          JSON.stringify({
            data: {
              attributes: {
                entity: {
                  legalAddress: { country: "US" },
                  legalName: { name: "BLOOMBERG FINANCE L.P." },
                },
                registration: {
                  nextRenewalDate: farDate,
                  status: "ISSUED",
                },
              },
            },
          }),
          { status: 200 }
        );
      };

      const res = await runAction({
        cwd: tmpDir,
        env: {
          GITHUB_WORKSPACE: tmpDir,
          "INPUT_CHECK-GLEIF": "true",
          "INPUT_FAIL-ON-ERROR": "true",
          INPUT_PATH: "valid-dora-roi",
        },
        fetchImpl: mockFetch,
        stdout: createMemoryStream().stream,
      });

      assert.equal(requestedUrls.length, 3);
      assert.ok(
        requestedUrls.every((u) => u.startsWith("https://api.gleif.org/"))
      );
      assert.equal(res.exitCode, 1);
      assert.ok(
        res.report.diagnostics.some((d) => d.ruleCode === "GLEIF-STATUS")
      );
      assert.ok(
        res.report.diagnostics.some((d) => d.ruleCode === "GLEIF-RENEWAL-30D")
      );
    } finally {
      rmSync(tmpDir, { force: true, recursive: true });
    }
  });

  it("executes built dist/index.mjs bundle identically in offline mode", async () => {
    const distModule = await import("../dist/index.mjs");
    const tmpDir = mkdtempSync(path.join(os.tmpdir(), "dorafolio-dist-"));

    try {
      cpSync(VALID_FIXTURE_DIR, path.join(tmpDir, "roi"), { recursive: true });
      const res = await distModule.runAction({
        cwd: tmpDir,
        env: {
          GITHUB_WORKSPACE: tmpDir,
          INPUT_PATH: "roi",
          "INPUT_WRITE-SUMMARY": "false",
        },
        fetchImpl: async () => {
          throw new Error("dist bundle must not call fetch by default");
        },
        stdout: createMemoryStream().stream,
      });

      assert.equal(res.exitCode, 0);
      assert.equal(res.report.summary.verdict, "READY FOR NCA");
      assert.equal(existsSync(path.join(tmpDir, "roi")), true);
    } finally {
      rmSync(tmpDir, { force: true, recursive: true });
    }
  });
});
