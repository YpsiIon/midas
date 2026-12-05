<div align="center">

# M.I.D.A.S.

**Money · Investments · Daily Accounting · Savings**

Own your financial history. Import the statements your bank already gives you, keep them in your own free Cloudflare account, and get a private dashboard. No aggregators, no scraping, no one else holding your data.

[![tests](https://github.com/YpsiIon/midas/actions/workflows/test.yml/badge.svg)](https://github.com/YpsiIon/midas/actions/workflows/test.yml) ![status](https://img.shields.io/badge/status-early%20stage%2C%20active-yellow) ![license](https://img.shields.io/badge/license-MIT-green) ![runtime](https://img.shields.io/badge/runtime-Cloudflare%20Workers-orange) ![imports](https://img.shields.io/badge/imports-CSV%20%C2%B7%20Norma%2043%20%C2%B7%20OFX-blue) ![deps](https://img.shields.io/badge/dependencies-0-brightgreen)

<img src="docs/assets/dashboard.png" alt="M.I.D.A.S. dashboard with fictional demo data" width="820">

<sub>Dashboard rendered from <code>demo/demo-data.json</code>. All data in this repository is fictional.</sub>

</div>

---

## Why

In Europe, you have no practical way to get your own bank data into a tool you control:

- **PSD2 APIs are closed to individuals.** Only licensed aggregators can use them, and brokers or robo-advisors are mostly not covered at all.
- **Consumer finance apps** aggregate your accounts by storing and analyzing your transactions on their servers. That *is* the business model.
- **Scraping** breaks every bank's terms of service and puts your credentials at risk.

So privacy-conscious people either hand their full financial history to a third party, or fall back to spreadsheets.

M.I.D.A.S. takes a different route: **use the files your bank already lets you download**, and run everything on infrastructure you own. Fork it, deploy it on Cloudflare's free tier, import your statements, done.

## Features

| Area | What it does | Status |
|---|---|---|
| **Statement import** | CSV from any bank (auto-detected), Spanish **Norma 43** and **OFX/QFX**, with integrity checks and duplicate detection | ✅ |
| Categorization | Rule-based, accent- and case-insensitive, editable | ✅ |
| Apple Pay capture | iOS Shortcut sends each card payment as it happens | ✅ |
| Dashboard | Income, consumption, savings rate, contributions, one-off expenses | ✅ |
| Net worth | Accounts + savings jars + investments + pending cash | ✅ |
| Security | Cloudflare Access + in-Worker JWT validation, single entry point | ✅ |
| AI analysis | Read-only MCP connector so Claude can analyze, never modify: [`victor-mcp`](https://github.com/YpsiIon/victor-mcp) | ✅ |
| Import screen in the web app | Drop a file, review, confirm | 🗺️ [v0.3](ROADMAP.md) |
| CAMT.053, XLSX | More formats | 🗺️ [roadmap](ROADMAP.md) |
| One-command deploy | Template + setup wizard | 🗺️ [v0.4](ROADMAP.md) |

## Try the importer in 30 seconds

No install, no dependencies, nothing leaves your machine. Node 22.18+.

```bash
git clone https://github.com/YpsiIon/midas && cd midas
node scripts/import-preview.ts test/fixtures/demo.n43      # fictional Norma 43 statement
node scripts/import-preview.ts ~/Downloads/your-bank.csv   # your own export, stays local
```

```
Format: norma43 · account ****3456 DEMO ACCOUNT EUR
Opening 500,00 → closing 1545,51
│ date       │ amount  │ merchant                    │ category      │ balance │
│ 2026-01-01 │ 1850,00 │ NOMINA ACME CORP            │ Income        │ 2350,00 │
│ 2026-01-02 │ -650,00 │ RECIBO ALQUILER LANDLORD SL │ Housing       │ 1700,00 │
│ 2026-01-05 │  -48,70 │ COMPRA TARJ FRESHMART       │ Food          │ 1651,30 │
│ …                                                                             │
8 movements · in 1878,00 · out -832,49 · uncategorized 1
```

What the importer guarantees, and how to add your bank: [docs/importing.md](docs/importing.md).

## Architecture

```mermaid
flowchart LR
    subgraph You
      F[Bank statement<br/>CSV · Norma 43 · OFX]
      W[Web app]
      S[iOS Shortcut<br/>Apple Pay]
    end
    subgraph Your Cloudflare account
      A[Cloudflare Access]
      M[midas Worker<br/>API + importer]
      R[ReadOnly RPC<br/>getState only]
      D[(D1)]
    end
    V[victor-mcp<br/>optional]

    F --> W --> A --> M
    S -- service token --> A
    M <--> D
    R --> D
    V -. service binding .-> R
```

- **Single entry point.** Only reachable through your domain behind Access; `workers.dev` and preview URLs disabled.
- **Defense in depth.** The Worker validates the Access JWT itself instead of trusting that Access ran.
- **Read-only by construction.** Other Workers only reach a named RPC entrypoint with one read method.

Details: [architecture](docs/architecture.md) · [security](docs/security.md) · [API](docs/api.md) · [data model](docs/data-model.md) · [calculation rules](docs/calculation-rules.md) · [Apple Pay shortcut](docs/apple-pay-shortcut.md)

## Repository layout

```
midas/
├── src/
│   ├── import/          # CSV, Norma 43 and OFX parsers, dedupe, categorization  ← working, tested
│   ├── index.ts         # Worker router (incl. POST /api/import/preview)
│   ├── auth/            # Access JWT validation
│   ├── rpc/             # ReadOnly WorkerEntrypoint
│   └── lib/             # Calculation rules
├── test/                # node:test suites + fictional fixtures
├── scripts/             # import-preview CLI, fixture generator
├── schema/schema.sql    # D1 schema
├── web/                 # Dashboard
└── docs/
```

## Contributing

The most useful contribution right now is **support for your bank**: an anonymized CSV sample or profile. See [CONTRIBUTING.md](CONTRIBUTING.md) and the [open issues](https://github.com/YpsiIon/midas/issues). Never share real financial data, in issues or in fixtures.

## License

MIT — see [LICENSE](LICENSE).
