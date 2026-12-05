# Roadmap

M.I.D.A.S. aims to be the simplest way for anyone to own their financial history: download your bank statements, import them into your own free Cloudflare account, and get a private dashboard (and optional AI analysis) without giving your data to an aggregator.

Status: **early stage, actively developed.** Items link to their GitHub issues.

## v0.2 · Statement import ✅

- [x] CSV importer with auto-detection (delimiter, header, date and number format, ES/EN columns)
- [x] Norma 43 (AEB Cuaderno 43) importer with integrity checks
- [x] Stable duplicate detection across overlapping statements
- [x] Rule-based categorization
- [x] `POST /api/import/preview` and local `import-preview` CLI
- [x] Test suite with fictional fixtures + CI

## v0.3 · Import end to end

- [ ] Commit previewed rows to D1 (`POST /api/import`) with per-account mapping · [#1](https://github.com/YpsiIon/midas/issues/1)
- [ ] Import screen in the web app: drop a file, review, confirm · [#2](https://github.com/YpsiIon/midas/issues/2)
- [ ] User-editable categorization rules, learned from manual corrections · [#6](https://github.com/YpsiIon/midas/issues/6)
- [x] OFX / QFX importer, multi-account, FITID-aware · [#3](https://github.com/YpsiIon/midas/issues/3)
- [ ] Latin-1 / Windows-1252 detection in the Worker (not only the CLI)

## v0.4 · One-command self-hosting

- [ ] Deploy template: D1 migrations, Workers Assets, seed demo data · [#5](https://github.com/YpsiIon/midas/issues/5)
- [ ] Step-by-step Cloudflare Access guide with screenshots
- [ ] `npm run setup` wizard that writes `wrangler.jsonc`

## v0.5 · Investments and history

- [ ] `investment_snapshots`: value history and performance over time
- [ ] Per-account `last_reviewed_at` freshness
- [ ] CAMT.053 (ISO 20022) importer for European banks
- [ ] XLSX export of any view

## v1.0

- [ ] Security review of auth paths, RPC boundary and file parsing
- [ ] Documentation in English and Spanish
- [ ] Stable data schema with migrations

## Contributing a bank profile

The most valuable contribution is a CSV profile or fixture for your bank ([#4](https://github.com/YpsiIon/midas/issues/4)). See [docs/importing.md](docs/importing.md#adding-your-bank).
