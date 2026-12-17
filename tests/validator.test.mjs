import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { computeIso7064Mod97, isValidLeiChecksum } from "../src/lei.mjs";
import { loadDoraPackage, parseZipPackageBytes } from "../src/loader.mjs";
import { validateDoraPackage } from "../src/validator.mjs";
import {
  ACTION_ROOT,
  buildZipBuffer,
  loadValidFixtureEntriesMap,
  TEST_LEIS,
} from "./helpers.mjs";

const validateMutatedZip = (
  mutateFn,
  archiveName = "DORA_ROI_2027_VALID.zip"
) => {
  const stem = archiveName.replace(/\.zip$/iu, "");
  const entries = loadValidFixtureEntriesMap(stem);
  mutateFn(entries, stem);
  const zipBuf = buildZipBuffer(entries);
  const pkg = parseZipPackageBytes(zipBuf, archiveName);

  return validateDoraPackage(pkg);
};

const ruleCodesOf = (report) =>
  new Set(report.diagnostics.map((diag) => diag.ruleCode));

describe("EBA DORA RoI deterministic validator (ITS (EU) 2024/2956 / DPM 4.0)", () => {
  it("passes the clean 15-table extracted fixture directory with 0 errors and 0 warnings", () => {
    const { packageData } = loadDoraPackage(
      ACTION_ROOT,
      "fixtures/valid-dora-roi"
    );
    const report = validateDoraPackage(packageData);

    assert.equal(report.summary.verdict, "READY FOR NCA");
    assert.equal(report.summary.blockingCount, 0);
    assert.equal(report.summary.warningCount, 0);
    assert.equal(report.summary.templatesDeclaredCount, 15);
    assert.equal(report.summary.templatesPresentCount, 15);
    assert.equal(report.summary.leiCount, 3);
    assert.deepEqual(report.diagnostics, []);
  });

  it("passes the clean 15-table ZIP archive with 0 errors and 0 warnings", () => {
    const report = validateMutatedZip(() => {});

    assert.equal(report.summary.verdict, "READY FOR NCA");
    assert.equal(report.summary.blockingCount, 0);
    assert.equal(report.summary.warningCount, 0);
    assert.equal(report.summary.templatesDeclaredCount, 15);
    assert.equal(report.summary.templatesPresentCount, 15);
  });

  it("validates ISO 17442 LEI Mod-97-10 checksums locally", () => {
    assert.equal(computeIso7064Mod97(TEST_LEIS.deutscheBank), 1);
    assert.equal(isValidLeiChecksum(TEST_LEIS.deutscheBank), true);
    assert.equal(isValidLeiChecksum(TEST_LEIS.sap), true);
    assert.equal(isValidLeiChecksum(TEST_LEIS.bloomberg), true);
    assert.equal(isValidLeiChecksum(TEST_LEIS.invalidChecksum), false);
    assert.equal(isValidLeiChecksum("TOO_SHORT"), false);
  });

  it("detects Error 103 for missing manifests, wrong ZIP root folder, backslashes, and OS artifacts", () => {
    const missingManifest = validateMutatedZip((entries, stem) => {
      entries.delete(`${stem}/META-INF/reportPackage.json`);
      entries.set(`${stem}/reports/report.json`, Buffer.from('{"bad":true}'));
      entries.set("__MACOSX/.DS_Store", Buffer.from("junk"));
      entries.set(`${stem}/reports/Thumbs.db`, Buffer.from("thumbs"));
    });

    assert.equal(missingManifest.summary.verdict, "WILL BE REJECTED");
    assert.equal(ruleCodesOf(missingManifest).has("Error 103"), true);
    assert.equal(
      missingManifest.diagnostics.filter((d) => d.ruleCode === "Error 103")
        .length,
      3
    );

    const wrongRootEntries = loadValidFixtureEntriesMap("WRONG_FOLDER_NAME");
    const wrongRootZip = buildZipBuffer(wrongRootEntries);
    const wrongRootReport = validateDoraPackage(
      parseZipPackageBytes(wrongRootZip, "EXPECTED_STEM.zip")
    );

    assert.equal(ruleCodesOf(wrongRootReport).has("Error 103"), true);
    assert.match(
      wrongRootReport.diagnostics[0].message,
      /do not match the archive filename stem/u
    );
  });

  it("enforces calibrated Error 808: all 15 templates must be reported=true and never recommends reported=false", () => {
    const report = validateMutatedZip((entries, stem) => {
      entries.set(
        `${stem}/reports/FilingIndicators.csv`,
        Buffer.from(
          [
            "templateID,reported",
            "B_01.01,true",
            "B_01.02,true",
            "B_01.03,false",
            "B_02.01,TRUE",
            "B_02.02,true",
            "B_02.03,0",
            "B_03.01,true",
            "B_03.02,true",
            "B_03.03,true",
            "B_04.01,true",
            "B_05.01,true",
            "B_05.02,true",
            "B_06.01,true",
            "B_07.01,true",
          ].join("\n") + "\n"
        )
      );
    });

    const err808 = report.diagnostics.filter((d) => d.ruleCode === "Error 808");

    assert.ok(err808.length >= 4);
    assert.ok(
      err808.some(
        (d) =>
          d.message.includes("B_01.03") && d.message.includes("reported=false")
      )
    );
    assert.ok(
      err808.some(
        (d) => d.message.includes("B_02.01") && d.message.includes("TRUE")
      )
    );
    assert.ok(err808.some((d) => d.message.includes("B_99.01")));

    for (const diag of err808) {
      assert.doesNotMatch(
        diag.guidance,
        /set .* to reported=false|change .* to reported=false/iu
      );
    }
  });

  it("detects Error 703 for exact and case-insensitive duplicate templateID rows in FilingIndicators.csv", () => {
    const report = validateMutatedZip((entries, stem) => {
      const original = entries
        .get(`${stem}/reports/FilingIndicators.csv`)
        .toString("utf-8");
      entries.set(
        `${stem}/reports/FilingIndicators.csv`,
        Buffer.from(`${original}B_01.01,true\nb_02.01,true\n`)
      );
    });

    const err703 = report.diagnostics.filter((d) => d.ruleCode === "Error 703");

    assert.equal(err703.length, 2);
    assert.ok(err703.some((d) => d.message.includes("B_01.01")));
    assert.ok(err703.some((d) => d.message.includes("b_02.01")));
  });

  it("detects Error 720 for non-lowercase CSV filenames inside reports/ and missing declared table files", () => {
    const report = validateMutatedZip((entries, stem) => {
      const b0101 = entries.get(`${stem}/reports/b_01.01.csv`);
      entries.delete(`${stem}/reports/b_01.01.csv`);
      entries.set(`${stem}/reports/B_01.01.csv`, b0101);
      entries.delete(`${stem}/reports/b_99.01.csv`);
      entries.set(`${stem}/reports/stray_notes.csv`, Buffer.from("a,b\n1,2\n"));
    });

    const err720 = report.diagnostics.filter((d) => d.ruleCode === "Error 720");

    assert.equal(err720.length, 3);
    assert.ok(err720.some((d) => d.message.includes("B_01.01.csv")));
    assert.ok(err720.some((d) => d.message.includes("reports/b_99.01.csv")));
    assert.ok(err720.some((d) => d.message.includes("stray_notes.csv")));
  });

  it("detects Error 809 for UTF-8 BOM, semicolon delimiters, invalid UTF-8 bytes, and replacement chars", () => {
    const report = validateMutatedZip((entries, stem) => {
      const fi = entries.get(`${stem}/reports/FilingIndicators.csv`);
      entries.set(
        `${stem}/reports/FilingIndicators.csv`,
        Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), fi])
      );

      entries.set(
        `${stem}/reports/b_01.03.csv`,
        Buffer.from("c0010;c0020;c0030;c0040\n")
      );

      entries.set(
        `${stem}/reports/b_99.01.csv`,
        Buffer.concat([
          Buffer.from("c0010,c0020,c0030,c0040\nDEF-1,"),
          Buffer.from([0xff, 0xfe]),
          Buffer.from(",test,note\n"),
        ])
      );
    });

    const err809 = report.diagnostics.filter((d) => d.ruleCode === "Error 809");

    assert.ok(err809.some((d) => d.column === "UTF-8 BOM"));
    assert.ok(err809.some((d) => d.column === "CSV Delimiter"));
    assert.ok(err809.some((d) => d.column === "UTF-8 Encoding"));
  });

  it("detects Error 714 and Error 306 for invalid parameters.csv entityID, non-ISO dates, and unprefixed baseCurrency", () => {
    const report = validateMutatedZip((entries, stem) => {
      entries.set(
        `${stem}/reports/parameters.csv`,
        Buffer.from(
          [
            "name,value",
            `entityID,${TEST_LEIS.deutscheBank}`,
            "refPeriod,31/12/2026",
            "baseCurrency,EUR",
            "",
          ].join("\n")
        )
      );

      const b0202 = entries
        .get(`${stem}/reports/b_02.02.csv`)
        .toString("utf-8")
        .replace("2025-01-01", "01.01.2025")
        .replace("2028-12-31", "2026-02-30");
      entries.set(`${stem}/reports/b_02.02.csv`, Buffer.from(b0202));
    });

    const codes = ruleCodesOf(report);

    assert.equal(codes.has("Error 714"), true);
    assert.equal(codes.has("Error 306"), true);

    const err306 = report.diagnostics.filter((d) => d.ruleCode === "Error 306");
    assert.ok(err306.some((d) => d.message.includes("31/12/2026")));
    assert.ok(err306.some((d) => d.message.includes("01.01.2025")));
    assert.ok(err306.some((d) => d.message.includes("2026-02-30")));
  });

  it("detects Error 305 for formatted numbers and unprefixed country/currency enums", () => {
    const report = validateMutatedZip((entries, stem) => {
      entries.set(
        `${stem}/reports/b_02.01.csv`,
        Buffer.from(
          [
            "c0010,c0020,c0030,c0040,c0050",
            'CTR-2026-001,eba_CO:x1,,EUR,"€420,000"',
            "CTR-2026-002,eba_CO:x2,,eba_CU:EUR,185 000",
            "",
          ].join("\n")
        )
      );

      const b0101 = entries
        .get(`${stem}/reports/b_01.01.csv`)
        .toString("utf-8")
        .replace("eba_GA:DE", "DE");
      entries.set(`${stem}/reports/b_01.01.csv`, Buffer.from(b0101));
    });

    const err305 = report.diagnostics.filter((d) => d.ruleCode === "Error 305");

    assert.ok(
      err305.some(
        (d) =>
          d.template === "B_02.01" &&
          d.column === "c0040" &&
          d.message.includes("eba_CU:")
      )
    );
    assert.ok(
      err305.some(
        (d) =>
          d.template === "B_02.01" &&
          d.column === "c0050" &&
          d.message.includes("€420,000")
      )
    );
    assert.ok(
      err305.some(
        (d) =>
          d.template === "B_02.01" &&
          d.column === "c0050" &&
          d.message.includes("185 000")
      )
    );
    assert.ok(
      err305.some(
        (d) =>
          d.template === "B_01.01" &&
          d.column === "c0030" &&
          d.message.includes("eba_GA:")
      )
    );
  });

  it("detects VR_2 and VR_16 for invalid LEI Mod-97 checksums while allowing EUID providers", () => {
    const report = validateMutatedZip((entries, stem) => {
      const params = entries
        .get(`${stem}/reports/parameters.csv`)
        .toString("utf-8")
        .replace(TEST_LEIS.deutscheBank, TEST_LEIS.invalidChecksum);
      entries.set(`${stem}/reports/parameters.csv`, Buffer.from(params));

      const b0101 = entries
        .get(`${stem}/reports/b_01.01.csv`)
        .toString("utf-8")
        .replace(TEST_LEIS.deutscheBank, TEST_LEIS.invalidChecksum);
      entries.set(`${stem}/reports/b_01.01.csv`, Buffer.from(b0101));

      const b0501 = entries
        .get(`${stem}/reports/b_05.01.csv`)
        .toString("utf-8");
      entries.set(
        `${stem}/reports/b_05.01.csv`,
        Buffer.from(
          `${b0501}${TEST_LEIS.invalidChecksum},eba_qCO:qx2000,,,Bad LEI Corp,Bad LEI Corp,eba_CT:x212,eba_GA:DE,eba_CU:EUR,10000,,\nDE-EUID-99999,EUID,,,Local EUID Vendor,Local EUID Vendor,eba_CT:x212,eba_GA:DE,eba_CU:EUR,5000,,\n`
        )
      );
    });

    const vr2 = report.diagnostics.filter((d) => d.ruleCode === "VR_2");
    const vr16 = report.diagnostics.filter((d) => d.ruleCode === "VR_16");

    assert.equal(vr2.length, 2);
    assert.equal(vr16.length, 1);
    assert.equal(
      report.diagnostics.some((d) => d.message.includes("DE-EUID-99999")),
      false
    );
  });

  it("detects R805 duplicate primary keys, R807 orphan foreign keys, v8855_m, v8872_m, and B_05.02-RANK", () => {
    const report = validateMutatedZip((entries, stem) => {
      // R805 duplicate contract key in B_02.01
      const b0201 = entries
        .get(`${stem}/reports/b_02.01.csv`)
        .toString("utf-8");
      entries.set(
        `${stem}/reports/b_02.01.csv`,
        Buffer.from(`${b0201}CTR-2026-001,eba_CO:x1,,eba_CU:EUR,420000\n`)
      );

      // R807 orphan contract & provider in B_05.02 + non-consecutive rank 3 (B_05.02-RANK)
      entries.set(
        `${stem}/reports/b_05.02.csv`,
        Buffer.from(
          [
            "c0010,c0020,c0030,c0040,c0050,c0060,c0070",
            `CTR-2026-001,${TEST_LEIS.sap},eba_qCO:qx2000,eba_TA:S01,1,,`,
            `CTR-2026-001,ORPHAN-PROVIDER-99,EUID,eba_TA:S01,3,,`,
            `CTR-MISSING-999,${TEST_LEIS.sap},eba_qCO:qx2000,eba_TA:S01,1,,`,
            "",
          ].join("\n")
        )
      );

      // v8855_m: Ultimate Parent in B_05.01.c0110 missing standalone master row in c0010
      const b0501 = entries
        .get(`${stem}/reports/b_05.01.csv`)
        .toString("utf-8");
      entries.set(
        `${stem}/reports/b_05.01.csv`,
        Buffer.from(
          `${b0501}PRV-SUB-01,EUID,,,Subsidiary Cloud,Subsidiary Cloud,eba_CT:x212,eba_GA:DE,eba_CU:EUR,50000,MISSING-ULT-PARENT,EUID\n`
        )
      );

      // v8872_m: B_02.02.c0140 = eba_BT:x28 with blank c0150 and c0160
      const b0202 = entries
        .get(`${stem}/reports/b_02.02.csv`)
        .toString("utf-8")
        .replace("eba_BT:x28,eba_GA:DE,eba_GA:DE", "eba_BT:x28,,");
      entries.set(`${stem}/reports/b_02.02.csv`, Buffer.from(b0202));
    });

    const codes = ruleCodesOf(report);

    assert.equal(codes.has("R805"), true);
    assert.equal(codes.has("R807"), true);
    assert.equal(codes.has("v8855_m"), true);
    assert.equal(codes.has("v8872_m"), true);
    assert.equal(codes.has("B_05.02-RANK"), true);

    const v8872 = report.diagnostics.filter((d) => d.ruleCode === "v8872_m");
    assert.equal(v8872.length, 2);
    assert.ok(v8872.some((d) => d.column === "c0150"));
    assert.ok(v8872.some((d) => d.column === "c0160"));
  });
});
