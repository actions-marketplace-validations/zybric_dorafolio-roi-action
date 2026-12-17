import assert from "node:assert/strict";
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";

import { MAX_SINGLE_FILE_BYTES } from "../src/constants.mjs";
import { loadDoraPackage, parseZipPackageBytes } from "../src/loader.mjs";
import { resolveSafeWorkspacePath } from "../src/security.mjs";
import { readZipEntries } from "../src/zip.mjs";
import {
  buildZipBuffer,
  loadValidFixtureEntriesMap,
  VALID_FIXTURE_DIR,
} from "./helpers.mjs";

describe("ZIP reader and workspace security loader", () => {
  it("reads both stored and deflate-compressed ZIP archives cleanly", () => {
    const entriesMap = loadValidFixtureEntriesMap("DORA_ROI_2027_VALID");

    for (const compress of [false, true]) {
      const zipBuf = buildZipBuffer(entriesMap, { compress });
      const entries = readZipEntries(zipBuf);

      assert.equal(entries.length, 19);

      const pkg = parseZipPackageBytes(zipBuf, "DORA_ROI_2027_VALID.zip");

      assert.equal(pkg.manifest.sourceKind, "zip");
      assert.equal(pkg.manifest.rootFolderMatchesStem, true);
      assert.equal(pkg.manifest.hasReportPackageJson, true);
      assert.equal(pkg.manifest.reportPackageJsonValid, true);
      assert.equal(pkg.manifest.hasReportJson, true);
      assert.equal(pkg.manifest.reportJsonValid, true);
      assert.equal(Object.keys(pkg.tables).length, 15);
    }
  });

  it("rejects ZIP slip path traversal entries", () => {
    const zipBuf = buildZipBuffer({
      "../escape.csv": "a,b\n1,2\n",
    });

    assert.throws(
      () => readZipEntries(zipBuf),
      /path traversal outside the archive root/u
    );
  });

  it("rejects archives exceeding entry count or uncompressed byte limits", () => {
    const manyEntries = {};

    for (let i = 0; i < 12; i += 1) {
      manyEntries[`pkg/file-${i}.csv`] = "a,b\n1,2\n";
    }

    const zipMany = buildZipBuffer(manyEntries);

    assert.throws(
      () => readZipEntries(zipMany, { maxEntries: 5 }),
      /maximum entry limit/u
    );

    const bigZip = buildZipBuffer({
      "pkg/large.csv": "A".repeat(4096),
    });

    assert.throws(
      () =>
        readZipEntries(bigZip, {
          maxSingleFileBytes: 1024,
          maxUncompressedBytes: 2048,
        }),
      /maximum single-file limit/u
    );
  });

  it("rejects a stored entry whose header claims 10 bytes but carries more than 15 MB", () => {
    const oversizedPayload = Buffer.alloc(MAX_SINGLE_FILE_BYTES + 1, 0x41);
    const spoofedZip = buildZipBuffer(
      { "pkg/spoofed.csv": oversizedPayload },
      { compress: false }
    );

    // Forge both Local File Header and Central Directory uncompressed size fields to 10 bytes.
    spoofedZip.writeUInt32LE(10, 22);
    const cdOffset = spoofedZip.readUInt32LE(spoofedZip.byteLength - 6);
    spoofedZip.writeUInt32LE(10, cdOffset + 24);

    assert.throws(
      () => readZipEntries(spoofedZip),
      /maximum single-file limit/u
    );
  });

  it("rejects workspace path traversal and symlink escapes", () => {
    const tmpBase = mkdtempSync(path.join(os.tmpdir(), "dorafolio-sec-"));
    const workspace = path.join(tmpBase, "workspace");
    const outside = path.join(tmpBase, "outside");

    try {
      mkdirSync(workspace, { recursive: true });
      mkdirSync(outside, { recursive: true });
      const secretFile = path.join(outside, "secret.zip");
      writeFileSync(secretFile, "secret", "utf-8");
      symlinkSync(secretFile, path.join(workspace, "escape.zip"));

      assert.throws(
        () => resolveSafeWorkspacePath(workspace, "../outside/secret.zip"),
        /outside the workspace root/u
      );

      assert.throws(
        () => resolveSafeWorkspacePath(workspace, "escape.zip"),
        /escapes the workspace root via symlink/u
      );

      assert.throws(
        () => resolveSafeWorkspacePath(workspace, "bad\0path.zip"),
        /null bytes/u
      );
    } finally {
      rmSync(tmpBase, { force: true, recursive: true });
    }
  });

  it("loads extracted directories and auto-detects a single ZIP archive in root", () => {
    const tmpWork = mkdtempSync(path.join(os.tmpdir(), "dorafolio-load-"));

    try {
      const extractedDir = path.join(tmpWork, "pkg-dir");
      cpSync(VALID_FIXTURE_DIR, extractedDir, { recursive: true });

      const dirLoaded = loadDoraPackage(tmpWork, "pkg-dir");

      assert.equal(dirLoaded.packageData.manifest.sourceKind, "directory");
      assert.equal(Object.keys(dirLoaded.packageData.tables).length, 15);

      const zipOnlyDir = path.join(tmpWork, "zip-only");
      mkdirSync(zipOnlyDir, { recursive: true });
      const zipBuf = buildZipBuffer(
        loadValidFixtureEntriesMap("SINGLE_SUBMISSION")
      );
      writeFileSync(path.join(zipOnlyDir, "SINGLE_SUBMISSION.zip"), zipBuf);

      const autoZipLoaded = loadDoraPackage(zipOnlyDir, ".");

      assert.equal(autoZipLoaded.packageData.manifest.sourceKind, "zip");
      assert.equal(autoZipLoaded.resolvedPath, "SINGLE_SUBMISSION.zip");
      assert.equal(Object.keys(autoZipLoaded.packageData.tables).length, 15);
    } finally {
      rmSync(tmpWork, { force: true, recursive: true });
    }
  });
});
