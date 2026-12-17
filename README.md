# DoraFolio EBA DORA RoI Validator

[![EU DORA ITS 2024/2956](https://img.shields.io/badge/EU%20DORA-ITS%202024%2F2956-2563EB?style=flat-square)](https://dorafolio.zybric.com/tools/dora-roi-validator) [![EBA DPM 4.0 xBRL-CSV](https://img.shields.io/badge/EBA%20DPM-4.0%20xBRL--CSV-0F172A?style=flat-square)](https://dorafolio.zybric.com/tools/dora-roi-validator) [![License: MIT](https://img.shields.io/badge/License-MIT-16A34A?style=flat-square)](LICENSE) [![Node 20 Zero Dependencies](https://img.shields.io/badge/Runtime-Node%2020%20Zero--Deps-0D9488?style=flat-square)](action.yml)

Free, MIT-licensed, zero-runtime-dependency GitHub Action that deterministically validates **EU DORA Register of Information (Commission Implementing Regulation (EU) 2024/2956 / EBA DPM 4.0 xBRL-CSV)** `.zip` archives and extracted report packages directly inside your GitHub Actions runner — **100% offline with zero telemetry by default**.

- **Zero runtime dependencies** — runs directly on Node 20 built-ins (`dist/index.mjs`), with no `node_modules` supply-chain surface.
- **Zero telemetry & zero network calls by default** — your ICT contracts, vendor lists, fees, and entity structures never leave your GitHub Actions runner. Optional live GLEIF LEI status lookup (`check-gleif`) defaults to `false`.
- **Actionable CI output** — emits file/line GitHub Actions annotations, writes a Markdown summary table to `$GITHUB_STEP_SUMMARY`, sets structured outputs, and optionally exports **JSON** or **SARIF 2.1.0** for GitHub Code Scanning.

---

## Quick Start

Add this step to any GitHub Actions workflow (`.github/workflows/dora-roi-check.yml`):

```yaml
name: Validate EBA DORA RoI Package

on:
  push:
    branches: [main]
  pull_request:

permissions:
  contents: read

jobs:
  dora-roi-validate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Validate EBA DORA Register of Information
        id: dora
        uses: zybric/dorafolio-roi-action@v1
        with:
          path: "./dora-roi-2027.zip"
          fail-on-error: "true"
          write-summary: "true"
```

### Example: Validate an Extracted Directory & Export SARIF 2.1.0 + JSON

```yaml
permissions:
  contents: read
  security-events: write

steps:
  - uses: actions/checkout@v4

  - name: Validate Extracted DORA RoI Package
    uses: zybric/dorafolio-roi-action@v1
    with:
      path: "./fixtures/valid-dora-roi"
      fail-on-error: "true"
      report-file: "reports/dora-roi-validation.json"
      sarif-file: "reports/dora-roi.sarif"

  - name: Upload SARIF to GitHub Security Tab
    if: always()
    uses: github/codeql-action/upload-sarif@v3
    with:
      sarif_file: "reports/dora-roi.sarif"
```

### Example: Opt-in Live GLEIF LEI Status & Legal Name Reconciliation

```yaml
steps:
  - uses: actions/checkout@v4

  - name: Validate DORA RoI with Live GLEIF Reconciliation
    uses: zybric/dorafolio-roi-action@v1
    with:
      path: "./dora-roi-2027.zip"
      check-gleif: "true"
```

---

## Supported EBA DORA RoI Validation Rules (Level 1 & Level 2)

| Rule Code | Scope | What Is Validated Deterministically |
| --- | --- | --- |
| **`Error 103`** | Package Structure | Validates `META-INF/reportPackage.json` (`report-package`), `reports/report.json` (`xbrl-csv`), single top-level ZIP folder matching archive stem, POSIX forward slashes (`/`), and rejects stray OS artifacts (`.DS_Store`, `__MACOSX/`, `Thumbs.db`). |
| **`Error 808`** | Filing Indicators | Enforces that **all 15** ITS (EU) 2024/2956 templates (`B_01.01` through `B_99.01`) are declared in `reports/FilingIndicators.csv` with exact uppercase `templateID` and exact lowercase `reported=true`. Rejects `reported=false`, `TRUE`, `1`, or `0` — empty tables must be submitted as header-only UTF-8 (no BOM) CSV files. |
| **`Error 703`** | Duplicate Filing Indicators | Detects exact and case-insensitive duplicate `templateID` rows inside `reports/FilingIndicators.csv`. |
| **`Error 720`** | CSV Filenames & Presence | Verifies exact lowercase table CSV filenames (`reports/b_01.01.csv`..`reports/b_99.01.csv`), exact casing for `parameters.csv` and `FilingIndicators.csv`, rejects unexpected `.csv` files in `reports/`, and flags missing declared table files. |
| **`Error 809`** | Encoding & Delimiters | Rejects UTF-8 BOM (`0xEF 0xBB 0xBF`), invalid UTF-8 byte sequences, Unicode replacement characters (`U+FFFD`), and semicolon (`;`) CSV delimiters across package files. |
| **`Error 306`** | Date Format | Rejects non-ISO dates (`DD/MM/YYYY`, `DD.MM.YYYY`, invalid calendar dates) in `parameters.csv` and table date columns; requires strict ISO 8601 `YYYY-MM-DD`. |
| **`Error 305`** | Numbers & EBA Enums | Rejects currency symbols and thousands separators in numeric/monetary columns (e.g. `€420,000` or `1,200,000`), and enforces EBA DPM 4.0 prefixes (`eba_GA:<ISO2>` for countries, `eba_CU:<ISO3>` for currencies). |
| **`Error 714`** | Report Parameters | Validates `reports/parameters.csv` `entityID` syntax (`rs:<20-CHAR-LEI>.IND` or `.CON`), ISO `refPeriod` (`YYYY-MM-DD`), and `iso4217:` prefixed `baseCurrency`. |
| **`VR_2` / `VR_16`** | Offline LEI Checksum | Validates every 20-character ISO 17442 LEI in `parameters.csv`, `b_01.01.csv`, `b_01.02.csv`, and `b_05.01.csv` locally using ISO 7064 Mod-97-10 check digits (**zero network calls**). |
| **`R805`** | Primary Keys | Detects duplicate primary keys across all 15 ITS (EU) 2024/2956 templates. |
| **`R807`** | Cross-Table Foreign Keys | Verifies referential integrity across contracts (`B_02.01`), entities (`B_01.01`/`B_01.02`), ICT providers (`B_05.01`), functions (`B_06.01`), and child tables (`B_01.03`, `B_02.02`, `B_02.03`, `B_03.01`–`B_03.03`, `B_04.01`, `B_05.02`, `B_07.01`). |
| **`v8855_m`** | Ultimate Parent Row | Verifies every Ultimate Parent Undertaking referenced in `B_05.01.c0110` has its own standalone master row in `B_05.01.c0010`. |
| **`v8872_m`** | Conditional Data Storage | Verifies that whenever `B_02.02.c0140` indicates data storage (`Yes` / `true` / `eba_BT:x28`), both `c0150` (storage location) and `c0160` (data management location) are populated. |
| **`B_05.02-RANK`** | Supply Chain Ranks | Verifies ICT service supply chain ranks (`B_05.02.c0050`) per contract are consecutive integers starting at `1` (`1, 2, 3, ...`) with zero gaps. |
| **`GLEIF-*`** | Optional Live GLEIF (`check-gleif: true`) | Strictly opt-in: checks `ISSUED` status, legal name drift, country mismatch, and 30-day renewal warnings directly against the public `api.gleif.org` API. |

---

## Inputs

| Input | Required | Default | Description |
| --- | --- | --- | --- |
| `path` | No | `.` | Path to an xBRL-CSV `.zip` archive or extracted report package directory inside `$GITHUB_WORKSPACE`. Enforces workspace boundary and symlink containment checks. |
| `fail-on-error` | No | `true` | Fail the workflow step when any blocking EBA DORA RoI validation error is found. |
| `fail-on-warning` | No | `false` | Fail the workflow step when any warning is found. |
| `write-summary` | No | `true` | Write a Markdown diagnostics summary and remediation guide to `$GITHUB_STEP_SUMMARY`. |
| `report-file` | No | `''` | Optional workspace-relative path to write a full JSON validation report. |
| `sarif-file` | No | `''` | Optional workspace-relative path to write a SARIF 2.1.0 report for GitHub Code Scanning. |
| `check-gleif` | No | `false` | Opt-in live GLEIF lookup against `api.gleif.org` for valid extracted LEIs. Leave `false` for 100% offline execution. |

## Outputs

| Output | Description |
| --- | --- |
| `verdict` | Overall verdict: `READY FOR NCA`, `WARNINGS ONLY`, or `WILL BE REJECTED`. |
| `blocking-count` | Number of blocking validation errors. |
| `warning-count` | Number of validation warnings. |
| `passed-checks-count` | Number of passed validation rule groups. |
| `templates-declared-count` | Count of valid ITS (EU) 2024/2956 templates declared in `FilingIndicators.csv` (`0`–`15`). |
| `templates-present-count` | Count of ITS (EU) 2024/2956 table CSV files found in `reports/` (`0`–`15`). |
| `lei-count` | Count of unique valid ISO 17442 LEIs verified locally. |
| `report-path` | Workspace-relative path to the generated JSON report (empty if `report-file` was not set). |
| `sarif-path` | Workspace-relative path to the generated SARIF 2.1.0 report (empty if `sarif-file` was not set). |
| `summary-json` | Compact JSON summary containing verdict, counts, and per-rule error totals. |

---

## Privacy & Zero-Telemetry Guarantee

- **0 outbound network calls by default:** When `check-gleif` is `false` (the default), this Action performs **zero** HTTP requests — no analytics, no license check, no SaaS API call, and no phone-home to any server.
- **Strictly opt-in public GLEIF lookups:** When `check-gleif: "true"` is explicitly enabled, only the public 20-character LEI identifiers are queried directly against the official public GLEIF API (`https://api.gleif.org/api/v1/lei-records/<LEI>`). Contract schedules, costs, and entity tables are never transmitted.
- **Hardened archive & path safety:** Rejects path traversal, symlinks escaping `$GITHUB_WORKSPACE`, ZIP path-traversal (`../`) entries, and enforces strict archive entry count and uncompressed byte limits.

---

## Beyond CI Validation: 1-Click Browser-Local Auto-Repair & Audit Readiness

Catching EBA errors in CI is step one. When an NCA submission window opens (CSSF eDesk, BaFin MVP, CBI Portal, DNB/AFM, ACPR OneGate), compliance teams also need clean repaired archives, audit-ready evidence, and year-round LEI monitoring:

- **Try the free browser-local validator (0 bytes uploaded):** [DoraFolio DORA RoI Validator](https://dorafolio.zybric.com/tools/dora-roi-validator)
- **Upgrade for full filing & audit workflows:** [DoraFolio Pricing](https://dorafolio.zybric.com/pricing) — 1-click browser-local xBRL-CSV Auto-Repair, Board & Auditor PDF validation certificates, weekly live GLEIF LEI expiry alerts, and a tamper-evident Article 28(3) SHA-256 audit ledger.

---

## Development

No `npm install` is required — this Action uses only Node 20+ built-ins:

```bash
npm run build        # Deterministically build dist/index.mjs from src/
npm run build:check  # Verify dist/index.mjs matches src/ byte-for-byte
npm run typecheck    # Run Node syntax checks across all modules
npm test             # Run unit, security, and end-to-end tests
```

## License

MIT — see [LICENSE](LICENSE).
