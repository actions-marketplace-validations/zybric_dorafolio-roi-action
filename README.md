# DoraFolio EBA DORA RoI Validator

[![EU DORA ITS 2024/2956](https://img.shields.io/badge/EU%20DORA-ITS%202024%2F2956-2563EB?style=flat-square)](https://dorafolio.zybric.com/validator) [![EBA DPM 4.0 xBRL-CSV](https://img.shields.io/badge/EBA%20DPM-4.0%20xBRL--CSV-0F172A?style=flat-square)](https://dorafolio.zybric.com/validator) [![License: MIT](https://img.shields.io/badge/License-MIT-16A34A?style=flat-square)](LICENSE) [![Node 20 Zero Dependencies](https://img.shields.io/badge/Runtime-Node%2020%20Zero--Deps-0D9488?style=flat-square)](action.yml)

Free, MIT-licensed, zero-runtime-dependency GitHub Action (`v1.2.2`, published on the floating `@v1` tag) that deterministically validates **EU DORA Register of Information (Commission Implementing Regulation (EU) 2024/2956 / EBA DPM 4.0 xBRL-CSV)** `.zip` archives and extracted report packages directly inside your GitHub Actions runner — **100% offline with zero telemetry by default**.

- **101 deterministic EBA / ESA / NCA rule codes** (100 active checks + 1 non-blocking `v8887_m` deactivated-rule advisory; all 13 March 2025 deactivated EBA rules are excluded from blocking) — covers EBA 2025-04-28 master table & CSSF 2026-02 error guidance, EBA DPM 4.0 taxonomy descriptors, EBA Filing Rules v5.10 (including Rules 2.8, 2.18, 3.6, container & attachment rules), CSSF `ICTO004` 20 MB ZIP limit warning, `EBA.3.11` leading/trailing space detection, `Error 724` empty RoI blocking check, OIM xBRL-CSV closed-domain enumerations (`enumie:InvalidFactValue`), `eba_met:qAMI` link-table facts, `B_99.01` closed-table limits, full active `v88xx_m` + `v22913_s` / `v23716_s` rules across `B_01.01`–`B_07.01`, `VR_2`/`VR_12`/`VR_16`/`VR_23`/`VR_71`/`VR_72`/`VR_77`/`VR_78`, BaFin MVP Type 705 cross-table LEI drift, and Central Bank of Ireland (CBI) naming & placeholder checks.
- **Zero runtime dependencies** — runs directly on Node 20+ built-ins (`dist/index.mjs`), with no `node_modules` supply-chain surface.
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

> Pin to `zybric/dorafolio-roi-action@v1` to receive non-breaking updates (currently `v1.2.2`), or pin to a specific tag (`@v1.2.2`) or commit SHA for strict reproducibility.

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

## Supported EBA DORA RoI Validation Rules (101 Rule Codes)

### Container, Package Structure, Naming & Attachments

| Rule Code | Scope | What Is Validated Deterministically |
| --- | --- | --- |
| **`Error 103`** | Package Structure, Taxonomy URI & NCA ZIP Naming | Validates `META-INF/reportPackage.json` (`report-package`), `reports/report.json` (`xbrl-csv` + single canonical EBA 4.0 `documentInfo.extends` URI `http://www.eba.europa.eu/eu/fr/xbrl/crr/fws/dora/4.0/mod/dora.json`, rejecting HTTPS, legacy 3.5, unapplied 4.2, and non-existent 4.3/4.4 URIs), EBA (`{LEI}.{IND\|CON}_{CC}_DORA010100_DORA_{YYYY-MM-DD}_{YYYYMMDDHHMMSSsss}.zip`) and Ireland CBI (`CCCCCC_YYYYMMDD_DORAREG.zip`) ZIP filenames, exact case-sensitive inner root folder matching the archive stem, POSIX forward slashes (`/`), zero OS artifacts (`.DS_Store`, `__MACOSX/`, `Thumbs.db`), duplicate/non-canonical paths, and hardened ZIP container safety (rejecting ZIP64, encryption, EOCD/deflate polyglots, CRC32 mismatches, and path traversal). |
| **`ICTO004`** | CSSF eDesk 20 MB ZIP Limit | Emits a non-blocking warning when a compressed `.zip` archive exceeds CSSF eDesk's 20 MB upload ceiling (`20,971,520` bytes, per CSSF 2026-02 guidance p. 8), while preserving the hard safety cap. |
| **`EBA-V510-ATTACHMENTS`** | EBA Filing Rules v5.10 Attachments | Permits only `META-INF/`, `reports/`, and exact lowercase `attachments/` at package root; enforces flat files directly inside `attachments/` (no nested subdirectories or dotfiles); restricts extensions to `.pdf`, `.xlsx`, `.csv`, and unencrypted flat `.zip` (rejecting zip-in-zip nesting, encryption, and hostile archives). |
| **`Error 720`** | CSV Filenames, Table Presence & Stray Files | Enforces exact lowercase table filenames (`reports/b_01.01.csv`–`reports/b_99.01.csv`), exact casing for `parameters.csv`, `FilingIndicators.csv`, `FootNotes.csv`, `reportPackage.json`, and `report.json`; rejects unexpected/stray non-taxonomy files in ZIP archives or `reports/`; flags missing declared table files. |
| **`Error 724`** | Empty RoI Package Check | Blocks submissions containing 0 integratable data rows across all 15 `b_*.csv` tables (per EBA Technical Check `724` / CSSF `EBA.724`) so empty registers never report `READY FOR NCA` or exit `0`. |
| **`Error 306`** | Strict UTF-8 Encoding | Blocking reception check (EBA Technical Check `306`): validates raw file bytes via `TextDecoder('utf-8', { fatal: true })` before lenient decoding to reject invalid Latin-1 / Windows-1252 byte sequences and corrupted `U+FFFD` replacement characters. |
| **`Error 809`** | UTF-8 BOM, Delimiters & CSV Integrity | Rejects UTF-8 BOM (`0xEF 0xBB 0xBF`), semicolon (`;`) delimiters, unclosed double quotes, and ragged CSV rows across package files. |
| **`EBA.3.11`** | Leading/Trailing Space Detection | Warns whenever any raw CSV cell value starts or ends with space characters before trimming (per CSSF 2026-02 guidance p. 14 `EBA.3.11`). |
| **`Error 801`** | EBA DPM 4.0 Table Headers | Enforces exact lowercase EBA DPM 4.0 column codes on line 1 of all 15 templates (including `B_03.01.c0030`, non-sequential `B_03.03.c0031`, and 19-column `B_99.01`), rejecting missing, duplicate, whitespace-padded, uppercase, unknown, or trailing empty headers. |
| **`EBA-QAMI-FACT`** | Link-Table `eba_met:qAMI` Boolean Facts | Requires populated rows in `B_02.03` (`c0030`), `B_03.01` (`c0030`), and `B_03.03` (`c0031`) to declare the mandatory EBA 4.0 `eba_met:qAMI` column with exact lowercase `"true"` so Arelle, CSSF, and EU NCAs read non-zero XBRL facts. |

### Filing Indicators & Report Parameters

| Rule Code | Scope | What Is Validated Deterministically |
| --- | --- | --- |
| **`Error 702`** | Filing Indicators Columns | Enforces the exact 2-column header `"templateID,reported"` and exact 2 comma-separated columns on every row in `reports/FilingIndicators.csv`. |
| **`Error 703`** | Duplicate Filing Indicators | Detects exact and case-insensitive duplicate `templateID` rows inside `reports/FilingIndicators.csv`. |
| **`Error 704`** | Filing Indicator Boolean Values | Rejects non-canonical `reported` values in `reports/FilingIndicators.csv` (e.g. `TRUE`, `FALSE`, `1`, `0`, localized Excel `WAHR`/`VRAI`, whitespace-padded, or empty cells; requires exact lowercase English `true`). |
| **`Error 808`** | All 15 Filing Indicators Required | Enforces that **all 15** ITS (EU) 2024/2956 templates (`B_01.01` through `B_99.01`) are declared in `reports/FilingIndicators.csv` with exact uppercase `templateID` and exact lowercase `reported=true` (rejecting `reported=false`, missing, unrecognized, or whitespace-padded codes — empty tables must be submitted as header-only UTF-8 CSV files). |
| **`Error 723`** | Parameters Header Row | Enforces exact lowercase, whitespace-free, BOM-free, comma-delimited 2-column `"name,value"` header on line 1 of `reports/parameters.csv`. |
| **`Error 714`** | Report Parameters & Entity Alignment (EBA Rule 2.8 & 3.6) | Validates `reports/parameters.csv` `entityID` strict lowercase `rs:` namespace scheme per EBA Filing Rule 2.8 (`rs:<20-CHAR-LEI>.IND/.CON/.SUB` in uppercase per EBA Filing Rules v5.10 Rule 3.6, rejecting unbound/wrong prefixes such as `lei:`, `sr:`, `RS:` or bare LEIs, matching `B_01.01.c0010`), valid `refPeriod` (`YYYY-MM-DD`, years `1970`–`2999`), exact `iso4217:<ISO3>` `baseCurrency`, and optional BCP 47 `baseLanguage`. |
| **`Error 320`** | Instance Reference Date Validity | Blocks invalid or non-ISO `refPeriod` dates in `reports/parameters.csv` per EBA DPM Technical Check `320` (`FR 2.13`, `FR 2.10`). |
| **`xbrlce:duplicateParameter`** | Duplicate Parameters | Rejects duplicate parameter rows in `reports/parameters.csv` (including whitespace-padded collisions that would otherwise overwrite earlier values). |
| **`xbrlce:unreferencedParameter`** | EBA 4.0 Final Parameter Set | Rejects unreferenced or wrong-case keys in `reports/parameters.csv` (such as COREP/FINREP leftovers `decimalsPercentage` or `decimalsPure`), allowing only the 6 EBA 4.0 `dora.json` parameters (`entityID`, `refPeriod`, `baseCurrency`, `decimalsInteger`, `decimalsMonetary`, optional `baseLanguage`). |
| **`xbrlce:invalidDecimalsValue`** | OIM xBRL-CSV Decimals Syntax | Enforces a canonical integer (e.g. `0`, `-3`, `-4`) or exact literal `#none` without surrounding whitespace, signed zero, or leading zeros for all `decimals*` parameters in `reports/parameters.csv`. |
| **`EBA-2.18`** | EBA Rule 2.18 Decimals Precision Bounds | Enforces EBA Filing Rule 2.18 precision limits in `reports/parameters.csv`: `decimalsMonetary` must be a canonical integer `>= -4` or `#none` (rejecting `< -4` such as `-5`), and `decimalsInteger` must be `0` or `#none` (`IntegerItemType.Decimals`). |

### Data Types, Dates, Closed-Domain Enumerations & Hierarchy Codes

| Rule Code | Scope | What Is Validated Deterministically |
| --- | --- | --- |
| **`Error 305`** | Numeric Facts & Country/Currency Enums | Rejects currency symbols, thousands separators, negative/scientific/hex values, and placeholder strings in numeric/monetary columns (`B_01.02.c0110`, `B_02.01.c0050`, `B_05.01.c0100`, including mandatory `c0100` for direct ICT providers), and enforces exact `eba_GA:<ISO2>` (or `eba_GA:qx2007` where permitted) countries and `eba_CU:<ISO3>` currencies. |
| **`Error 330`** | ESA Strict Calendar Dates | Rejects malformed, unpadded, non-calendar, or free-text date facts (including indefinite contract tokens like `unbefristet`/`evergreen`, requiring official sentinel `9999-12-31`) across table date columns (`B_01.01.c0060`, `B_01.02.c0070–c0090`, `B_02.02.c0070–c0080`, `B_06.01.c0070`, `B_07.01.c0070`). |
| **`Error 331`** | ESA Strict Integer Metrics | Enforces whole non-negative integers (no floats, decimal suffixes, scientific notation, negatives, or text placeholders) in integer columns (`B_02.02.c0100–c0110`, `B_05.02.c0050`, `B_06.01.c0080–c0090`). |
| **`ISO-8601-DATE`** | Contractual Date Range & Sentinel | Blocks inverted contractual date ranges (`B_02.02.c0070 > c0080`) and warns on blank `B_02.02.c0080` end dates (recommending `YYYY-MM-DD` or `9999-12-31` for indefinite contracts). |
| **`Error 503`** | ESA / CSSF Restricted Hierarchy Codes | Blocking validation of exact EBA 4.0 closed lists on `B_01.02.c0050` (`eba_RP:x21`, `x53`, `x551`, `x56`, `x210`) and `B_04.01.c0030` (`eba_ZZ:x838`, `x839`), plus warning checks on `eba_CT:x...` entity/person types, `eba_GA:<ISO2>`/`qx2007` geography keys (including mandatory `B_02.02.c0130`/`c0150`/`c0160`), and `eba_qCO:qx2000..qx2005` provider identifier schemes. |
| **`enumie:InvalidFactValue`** | OIM Closed-Domain Enumerations | Enforces exact case-sensitive EBA DPM 4.0 namespace prefixes and valid closed-domain members (rejecting wrong prefixes, wrong casing, leading/trailing whitespace, and bare unprefixed values) across closed-domain columns in `B_01.01`, `B_01.02`, `B_01.03`, `B_02.01`, `B_02.02`, `B_03.02`, `B_04.01`, `B_05.01`, `B_05.02`, `B_06.01`, and `B_07.01`. |

### Keys, Closed Table, Referential Integrity & Cross-Table Consistency

| Rule Code | Scope | What Is Validated Deterministically |
| --- | --- | --- |
| **`Error 805`** | Empty Primary Keys | Rejects open-table rows with blank/missing required primary key columns across the 14 open ITS (EU) 2024/2956 templates. |
| **`R805`** | Duplicate Primary Keys | Detects duplicate primary and composite keys across the 14 open ITS (EU) 2024/2956 templates. |
| **`B_99.01-CLOSED-TABLE`** | `B_99.01` Closed Table Max 1 Row | Enforces EBA 4.0 Errata 5 closed-table semantics on `B_99.01` (no key variables; 19 fact columns `c0010`–`c0190`), blocking `rows.length > 1` even when `c0010` values are distinct. |
| **`R807`** | Cross-Table Foreign Keys | Verifies referential integrity across contracts (`B_02.01`), entities (`B_01.01`/`B_01.02`), branches (`B_01.03` via `B_04.01.c0040` when `c0030=eba_ZZ:x838`), ICT providers (`B_05.01`), functions (`B_06.01`), and child tables (`B_01.03`, `B_02.02`, `B_02.03`, `B_03.01`–`B_03.03`, `B_04.01`, `B_05.02`, `B_07.01`). |
| **`Error 807`** | Ultimate Parent Master Row Foreign Key | Blocking foreign-key check (CSSF 2026-02 `EBA.807` p. 16): every Ultimate Parent Undertaking referenced in `B_05.01.c0110` must also exist as its own standalone master row in `B_05.01.c0010`. |
| **`BAF-705-LEI-DRIFT`** | BaFin MVP Type 705 LEI Drift | Detects cross-table entity LEI mismatches between `B_01.01`/`B_01.03`/`B_02.02`/`B_03.01`/`B_03.03`/`B_04.01`/`B_06.01` and `B_01.01`/`B_01.02`, and provider LEI mismatches between `B_02.02`/`B_03.02`/`B_05.02`/`B_07.01` and `B_05.01`. |
| **`DQ-PLACEHOLDER`** | CBI / EBA Data Quality Placeholders | Rejects placeholder entries (`DUMMY`, `9999999DUMMY99999999`, `Not applicable`, `N/A`, `TBD`, `None`, `TEST`) in `B_01.01`, `B_01.02`, `B_05.01`, and `B_05.02`. |

### Entity, Contract, Function, Substitutability & ICT Supply Chain Rules (EBA 2025-04-28 Master & CSSF 2027)

| Rule Code | Scope | What Is Validated Deterministically |
| --- | --- | --- |
| **`v8872_m`** | `B_01.01` Reporting Entity Legal Name | Enforces EBA 4.0 `v8872_m`: `B_01.01.c0020` (reporting entity legal name) is mandatory whenever any of `c0030`–`c0060` is populated. |
| **`v8873_m`** | `B_01.01` Country | Enforces EBA 4.0 `v8873_m`: `B_01.01.c0030` (country) is mandatory whenever another `B_01.01` fact column (`c0020`, `c0040`–`c0060`) is populated. |
| **`v8874_m`** | `B_01.01` Entity Type | Enforces EBA 4.0 `v8874_m`: `B_01.01.c0040` (type of entity) is mandatory whenever another `B_01.01` fact column is populated. |
| **`v8875_m`** | `B_01.01` Competent Authority | Enforces EBA 4.0 `v8875_m`: `B_01.01.c0050` (competent authority) is mandatory whenever another `B_01.01` fact column is populated. |
| **`v8876_m`** | `B_01.01` Reporting Date | Enforces EBA 4.0 `v8876_m`: `B_01.01.c0060` (date of reporting) is mandatory whenever another `B_01.01` fact column is populated. |
| **`v8890_m`** | `B_01.01` LEI Format | Enforces EBA 4.0 `v8890_m`: `B_01.01.c0010` matches `^[A-Z0-9]{18}[0-9]{2}$`. |
| **`v8826_m`** | `B_01.02` Direct Parent LEI Format | Enforces EBA 4.0 `v8826_m`: populated `B_01.02.c0060` matches `^[A-Z0-9]{18}[0-9]{2}$`. |
| **`v8858_m`** | `B_01.02` Entity Name | Enforces EBA 4.0 `v8858_m`: `B_01.02.c0020` (legal name) is mandatory on populated `B_01.02` rows. |
| **`v8859_m`** | `B_01.02` Country | Enforces EBA 4.0 `v8859_m`: `B_01.02.c0030` (country) is mandatory on populated `B_01.02` rows. |
| **`v8860_m`** | `B_01.02` Entity Type | Enforces EBA 4.0 `v8860_m`: `B_01.02.c0040` (type of entity) is mandatory on populated `B_01.02` rows. |
| **`v8861_m`** | `B_01.02` Group Hierarchy | Enforces EBA 4.0 `v8861_m`: `B_01.02.c0050` (hierarchy within group) is mandatory on populated `B_01.02` rows. |
| **`v8862_m`** | `B_01.02` Direct Parent LEI | Enforces EBA 4.0 `v8862_m`: `B_01.02.c0060` (direct parent LEI) is required for group subsidiaries / non-ultimate parents (skipped for standalone `eba_RP:x21` and ultimate parent `eba_RP:x53`). |
| **`v8863_m`** | `B_01.02` Date of Last Update | Enforces EBA 4.0 `v8863_m`: `B_01.02.c0070` (date of last update) is mandatory on populated `B_01.02` rows. |
| **`v8864_m`** | `B_01.02` Date of Integration | Enforces EBA 4.0 `v8864_m`: `B_01.02.c0080` (date of integration in RoI) is mandatory on populated `B_01.02` rows. |
| **`v8865_m`** | `B_01.02` Date of Deletion | Enforces EBA 4.0 `v8865_m`: `B_01.02.c0090` (date of deletion, or `9999-12-31` for active entities) is mandatory on populated `B_01.02` rows. |
| **`v8891_m`** | `B_01.02` Entity LEI Format | Enforces EBA 4.0 `v8891_m`: `B_01.02.c0010` matches `^[A-Z0-9]{18}[0-9]{2}$`. |
| **`v22913_s`** | `B_01.02` Non-Negative Total Assets | Enforces EBA 4.0 sign rule `v22913_s`: `{B_01.02, c0110} >= 0` with strict numeric parsing (rejecting negative numbers and non-numeric strings). |
| **`v8803_m`** | `B_01.02` Total Assets Currency | Enforces EBA 4.0 `v8803_m`: ISO 4217 currency (`B_01.02.c0100`) is mandatory whenever Total Assets (`B_01.02.c0110`) is reported. |
| **`B_01.02-ASSETS`** | Mandatory Total Assets (`v8804_m` / CSSF 2027) | Requires a plain non-negative numeric Total Assets value in `B_01.02.c0110` for every non-exempt financial entity in scope (`v8804_m`). |
| **`v8856_m`** | `B_01.03` Branch Country | Enforces EBA 4.0 `v8856_m`: `B_01.03.c0040` (branch country) is mandatory whenever `c0030` (branch name) is populated. |
| **`v8857_m`** | `B_01.03` Branch Name | Enforces EBA 4.0 `v8857_m`: `B_01.03.c0030` (branch name) is mandatory whenever `c0040` (branch country) is populated. |
| **`v8892_m`** | `B_01.03` Branch Head-Office LEI | Enforces EBA 4.0 `v8892_m`: validates `B_01.03.c0020` (branch head-office LEI) strict 20-character ISO 17442 format, Mod-97-10 checksum, and optional live GLEIF status. |
| **`v8866_m`** | `B_02.01` Annual Expense Presence | Enforces EBA 4.0 `v8866_m`: `B_02.01.c0050` (annual expense) is mandatory whenever `c0020`, `c0030`, or `c0040` is populated. |
| **`v8867_m`** | `B_02.01` Currency Presence | Enforces EBA 4.0 `v8867_m`: `B_02.01.c0040` (currency) is mandatory whenever `c0020`, `c0030`, or `c0050` is populated. |
| **`v8868_m`** | `B_02.01` Arrangement Type Presence | Enforces EBA 4.0 `v8868_m`: `B_02.01.c0020` (type of contractual arrangement) is mandatory whenever `c0030`, `c0040`, or `c0050` is populated. |
| **`v23716_s`** | `B_02.01` Non-Negative Annual Expense | Enforces EBA 4.0 sign rule `v23716_s`: `{B_02.01, c0050} >= 0` with strict numeric parsing (rejecting negative numbers and non-numeric strings). |
| **`B_02.01-C0030`** | Overarching Contract Reference (`v8805_m`) | Requires every subsequent/associated contract (`eba_CO:x3`) in `B_02.01` to reference a distinct existing overarching contract (`eba_CO:x2`) in `c0030` (`v8805_m`), rejecting blank, self-referencing, orphan, or non-overarching targets. |
| **`v8869_m`** | `B_02.02` Provider Code Type | Enforces EBA 4.0 `v8869_m`: `B_02.02.c0040` (provider code type) is mandatory on populated official-layout `B_02.02` rows. |
| **`v8870_m`** | `B_02.02` Start Date Presence | Enforces EBA 4.0 `v8870_m`: `B_02.02.c0070` (contractual start date) is mandatory on populated `B_02.02` rows. |
| **`v8871_m`** | `B_02.02` End Date Presence | Enforces EBA 4.0 `v8871_m`: `B_02.02.c0080` (contractual end date or `9999-12-31`) is mandatory on populated `B_02.02` rows. |
| **`B_02.02-C0150`** | Conditional Data Storage Location | Verifies that whenever `B_02.02.c0140` indicates data storage (`eba_BT:x28` / `Yes` / `true`), `B_02.02.c0150` (storage country) is populated. |
| **`B_02.02-C0160`** | Conditional Data Management Location | Verifies that whenever `B_02.02.c0140` indicates data storage (`eba_BT:x28` / `Yes` / `true`), `B_02.02.c0160` (data management/processing country) is populated. |
| **`v8850_m`** | `B_05.01` Provider ID Code Type | Enforces EBA 4.0 `v8850_m`: `B_05.01.c0020` (identifier code type) is mandatory on populated `B_05.01` rows. |
| **`v8851_m`** | `B_05.01` Provider Legal Name | Enforces EBA 4.0 `v8851_m`: `B_05.01.c0050` (legal name) is mandatory on populated `B_05.01` rows. |
| **`v8852_m`** | `B_05.01` Provider Latin Name | Enforces EBA 4.0 `v8852_m`: `B_05.01.c0060` (name in Latin alphabet) is mandatory on populated `B_05.01` rows. |
| **`v8853_m`** | `B_05.01` Provider Person Type | Enforces EBA 4.0 `v8853_m`: `B_05.01.c0070` (type of person) is mandatory on populated `B_05.01` rows. |
| **`v8854_m`** | `B_05.01` Provider Headquarters Country | Enforces EBA 4.0 `v8854_m`: `B_05.01.c0080` (country of headquarters) is mandatory on populated `B_05.01` rows. |
| **`v8855_m`** | `B_05.01` Ultimate Parent Presence | Enforces EBA 4.0 `v8855_m`: `B_05.01.c0110` (ultimate parent undertaking ID) is non-empty whenever any other `B_05.01` column is populated (foreign-key master row check is reported under `Error 807`). |
| **`v8877_m`** | `B_06.01` Licensed Activity | Enforces EBA 4.0 `v8877_m`: `B_06.01.c0020` (licensed activity) is mandatory on populated `B_06.01` rows. |
| **`v8878_m`** | `B_06.01` Function Name | Enforces EBA 4.0 `v8878_m`: `B_06.01.c0030` (function name) is mandatory on populated `B_06.01` rows. |
| **`v8879_m`** | `B_06.01` Criticality Assessment | Enforces EBA 4.0 `v8879_m`: `B_06.01.c0050` (criticality/importance assessment) is mandatory on populated `B_06.01` rows. |
| **`v8880_m`** | `B_06.01` Date of Last Assessment | Enforces EBA 4.0 `v8880_m`: `B_06.01.c0070` (date of last criticality assessment or `9999-12-31`) is mandatory on populated `B_06.01` rows. |
| **`v8881_m`** | `B_06.01` RTO | Enforces EBA 4.0 `v8881_m`: `B_06.01.c0080` (recovery time objective in hours) is mandatory on populated `B_06.01` rows. |
| **`v8882_m`** | `B_06.01` RPO | Enforces EBA 4.0 `v8882_m`: `B_06.01.c0090` (recovery point objective in hours) is mandatory on populated `B_06.01` rows. |
| **`v8883_m`** | `B_06.01` Discontinuation Impact | Enforces EBA 4.0 `v8883_m`: `B_06.01.c0100` (impact of discontinuing function) is mandatory on populated `B_06.01` rows. |
| **`B_06.01-FUNCTIONS`** | Multi-Entity Function Coverage (CSSF 2027) | In multi-entity registers, verifies every financial entity appearing in `B_02.02` has at least one function row defined in `B_06.01`. |
| **`v8825_m`** | `B_07.01` Non-Substitutability Reason | Enforces EBA 4.0 `v8825_m`: when `B_07.01.c0050` is `eba_ZZ:x959` (not substitutable) or `eba_ZZ:x960` (highly complex substitutability), `B_07.01.c0060` (reason) MUST be populated. |
| **`v8884_m`** | `B_07.01` Substitutability Assessment | Enforces EBA 4.0 `v8884_m`: `B_07.01.c0050` (substitutability assessment) is mandatory on every populated `B_07.01` row. |
| **`v8885_m`** | `B_07.01` Date of Last Audit | Enforces EBA 4.0 `v8885_m`: `B_07.01.c0070` (date of last audit) is mandatory on every populated `B_07.01` row. |
| **`v8886_m`** | `B_07.01` Existence of Exit Plan | Enforces EBA 4.0 `v8886_m`: `B_07.01.c0080` (existence of exit plan) is mandatory on every populated `B_07.01` row. |
| **`v8887_m`** | `B_07.01` Reintegration Possibility _(Advisory · Deactivated Mar 2025)_ | **Non-blocking informational notice (`EBA Status: Deactivated Mar 2025`)**: emits an `info` advisory (`exit 0`, never `WILL BE REJECTED`) when `B_07.01.c0090` is blank, matching EBA's official March 2025 deactivation of `v8887_m` (alongside 12 other deactivated rules). |
| **`v8888_m`** | `B_07.01` Discontinuation Impact | Enforces EBA 4.0 `v8888_m`: `B_07.01.c0100` (impact of discontinuing ICT services) is mandatory on every populated `B_07.01` row. |
| **`v88889_m`** | `B_07.01` Alternative Providers Identified | Enforces EBA 4.0 Errata 5 `v88889_m`: `B_07.01.c0110` (identification of alternative ICT providers) is mandatory on every populated `B_07.01` row. |
| **`B_05.02-RANK`** | Supply Chain Ranks | Verifies ICT service supply chain ranks (`B_05.02.c0050`) per `(contract, ICT service)` chain start strictly at `1` and increment consecutively (`1, 2, 3, ...`) with zero gaps. |
| **`B_05.02-CYCLE`** | Supply Chain Acyclicity (DAG) | Detects directed circular subcontracting dependencies within each `(contract, ICT service)` supply chain in `B_05.02`. |
| **`B_05.02-DUP-EDGE`** | Duplicate Supply Chain Edges | Detects duplicate `(contract, ICT service, provider, recipient)` subcontracting edges in `B_05.02` with conflicting ranks or normalized identifier/rank duplicates (such as `01` vs `1`). |

### ISO 17442 LEI Checksum, EUID, Cross-Table Consistency & Optional Live GLEIF

| Rule Code | Scope | What Is Validated Deterministically |
| --- | --- | --- |
| **`VR_2`** | Reporting Entity LEI (`B_01.01` & `parameters.csv`) | Requires non-empty `B_01.01`, validates 20-character ISO 17442 Mod-97-10 LEI check digits locally (**zero network calls**), checks cross-table legal name/country consistency, and reconciles against live GLEIF when `check-gleif: true`. |
| **`VR_12`** | In-Scope Financial Entity LEIs (`B_01.02.c0010`) | Requires non-empty `B_01.02`, validates ISO 17442 Mod-97-10 LEI check digits in `B_01.02.c0010`, checks cross-table consistency, and reconciles against live GLEIF when `check-gleif: true`. |
| **`VR_16`** | In-Scope Entity Country vs. GLEIF (`B_01.02.c0030`) | Reconciles `B_01.02.c0030` country code against the official GLEIF legal jurisdiction for `B_01.02.c0010` when `check-gleif: true` (degrades cleanly offline). |
| **`VR_23`** | Direct Parent Undertaking LEI (`B_01.02.c0060`) | Validates ISO 17442 Mod-97-10 LEI check digits in `B_01.02.c0060` (direct parent entity LEI per EBA `LEI - EUID checks` & CSSF 2026-02 p. 25) and reconciles against live GLEIF when `check-gleif: true`. |
| **`VR_71`** | ICT Provider LEIs (`B_05.01` & `B_05.02`) | Validates ISO 17442 Mod-97-10 LEI check digits in `B_05.01.c0010`, `B_05.01.c0110`, and `B_05.02` (`c0030`/`c0060`), checks cross-table legal name/country consistency, and reconciles against live GLEIF when `check-gleif: true`. |
| **`VR_72`** | EEA BRIS EUID vs. Non-EEA LEI Regime (`B_05.01.c0010`) | Enforces BRIS EUID syntax (`<EEA-CC><Register>.<Number>`) and headquarters country match for EEA providers, requires LEI or BRIS EUID for EEA legal persons, and mandates a valid 20-character LEI (blocking EUID) for non-EEA legal-entity ICT providers in `B_05.01.c0010`. |
| **`VR_77`** | Additional Provider LEI (`B_05.01.c0030`) | Validates ISO 17442 Mod-97-10 LEI check digits (and optional live GLEIF status) in `B_05.01.c0030` when `c0040 = eba_qCO:qx2000` (LEI). |
| **`VR_78`** | Additional Provider EUID (`B_05.01.c0030`) | Validates BRIS EUID syntax and headquarters country prefix match in `B_05.01.c0030` when `c0040 = eba_qCO:qx2002` (EUID). |
| **`B_05.01-PROVIDER-ID`** | Missing Provider Identifier | Blocks `B_05.01` provider rows missing a required identifier in `c0010` (for EEA providers or non-EEA natural persons). |
| **`GLEIF-LOOKUP-UNAVAILABLE`** | Optional Live GLEIF Outage Warning (`check-gleif: true`) | Strictly opt-in (`false` by default): emits a warning (included in SARIF and gated by `fail-on-warning: true`) when `api.gleif.org` returns HTTP 5xx/429 or a network error so GLEIF outages are never silently reported as verified. |
| **`GLEIF-RENEWAL-30D`** | Optional Live GLEIF Renewal (`check-gleif: true`) | Strictly opt-in (`false` by default): warns when an `ISSUED` LEI is due for GLEIF renewal within 30 days (non-`ISSUED` status, legal name drift, and country mismatch block under the table's `VR_*` / `VR_16` code; fictional `999900...` sample LEIs are skipped offline). |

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
- **Hardened archive & path safety:** Rejects path traversal, symlinks escaping `$GITHUB_WORKSPACE`, ZIP path-traversal (`../`) entries, ZIP64/encrypted/polyglot archives, and enforces strict archive entry count and uncompressed byte limits.

---

## Beyond CI Validation: 1-Click Browser-Local Auto-Repair & Audit Readiness

Catching EBA errors in CI is step one. When an NCA submission window opens (CSSF eDesk, BaFin MVP, CBI Portal, DNB/AFM, ACPR OneGate), compliance teams also need clean repaired archives, audit-ready evidence, and year-round LEI monitoring:

- **Try the free browser-local validator (0 bytes uploaded):** [DoraFolio DORA RoI Validator](https://dorafolio.zybric.com/validator)
- **Upgrade for full filing & audit workflows:** [DoraFolio Pricing](https://dorafolio.zybric.com/pricing) — 1-click browser-local xBRL-CSV Auto-Repair, Board & Auditor PDF validation certificates, weekly live GLEIF LEI expiry alerts, and a tamper-evident Article 28(3) SHA-256 audit ledger.

---

## Development

No `npm install` is required — this Action uses only Node 20+ built-ins:

```bash
npm run build        # Deterministically build dist/index.mjs from src/
npm run check:build  # Verify dist/index.mjs matches src/ byte-for-byte
npm run check:types  # Run Node syntax checks and native ESM import verification
```

## License

MIT — see [LICENSE](LICENSE).
