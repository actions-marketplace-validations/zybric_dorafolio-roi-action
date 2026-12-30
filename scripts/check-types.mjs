import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, realpathSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(SCRIPT_DIR, "..");

const REQUIRED_CHECK_DIRS = ["src", "dist", "scripts"];
const OPTIONAL_CHECK_DIRS = ["tests"];

const REQUIRED_FILES = [
  "src/index.mjs",
  "src/validator.mjs",
  "dist/index.mjs",
  "scripts/build.mjs",
  "scripts/check-types.mjs",
];

const NATIVE_ESM_ENTRYPOINTS = [
  "./src/index.mjs",
  "./src/validator.mjs",
  "./dist/index.mjs",
];

const collectMjsFiles = (dirPath, baseDir) => {
  const results = [];
  const entries = readdirSync(dirPath, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(dirPath, entry.name);

    if (entry.isDirectory()) {
      results.push(...collectMjsFiles(fullPath, baseDir));
    } else if (entry.isFile() && entry.name.endsWith(".mjs")) {
      results.push(path.relative(baseDir, fullPath).replaceAll(path.sep, "/"));
    }
  }

  return results;
};

const runCheck = () => {
  const checkDirs = [
    ...REQUIRED_CHECK_DIRS,
    ...OPTIONAL_CHECK_DIRS.filter((dir) =>
      existsSync(path.join(ROOT_DIR, dir))
    ),
  ];
  const mjsFiles = checkDirs
    .flatMap((dir) => collectMjsFiles(path.join(ROOT_DIR, dir), ROOT_DIR))
    .toSorted((a, b) => a.localeCompare(b));

  for (const requiredFile of REQUIRED_FILES) {
    if (!mjsFiles.includes(requiredFile)) {
      throw new Error(
        `Missing expected ESM file for syntax verification: ${requiredFile}`
      );
    }
  }

  for (const relFile of mjsFiles) {
    execFileSync(process.execPath, ["--check", path.join(ROOT_DIR, relFile)], {
      stdio: "inherit",
    });
  }

  const importScript = NATIVE_ESM_ENTRYPOINTS.map(
    (specifier) => `await import(${JSON.stringify(specifier)});`
  ).join(" ");

  execFileSync(process.execPath, ["--input-type=module", "-e", importScript], {
    cwd: ROOT_DIR,
    stdio: "inherit",
  });

  console.log(
    `Verified ${mjsFiles.length} .mjs files with node --check and native ESM import of ${NATIVE_ESM_ENTRYPOINTS.join(", ")}.`
  );
};

if (
  process.argv[1] &&
  realpathSync(path.resolve(process.argv[1])) ===
    realpathSync(fileURLToPath(import.meta.url))
) {
  runCheck();
}
