<div align="center">

# M.I.D.A.S.

**Money · Investments · Daily Accounting · Savings**

Self-hosted personal finance on Cloudflare, with Apple Pay capture and zero aggregators.

![status](https://img.shields.io/badge/status-reference%20architecture-blue) ![license](https://img.shields.io/badge/license-MIT-green) ![runtime](https://img.shields.io/badge/runtime-Cloudflare%20Workers-orange) ![db](https://img.shields.io/badge/db-D1%20(SQLite)-lightgrey)

<img src="docs/assets/dashboard.png" alt="M.I.D.A.S. dashboard with fictional demo data" width="820">

<sub>Dashboard rendered from <code>demo/demo-data.json</code>. All data is fictional.</sub>

</div>

---

A self-hosted personal finance tracker that runs on Cloudflare Workers + D1, sits behind Cloudflare Access, and captures card payments from your iPhone with an Apple Pay shortcut. It was designed for one person, one wallet, and full control of the data — no bank scraping, no third-party aggregator.

> **Status:** reference architecture. This repository documents the design, the data model, the API surface and the security model, with stubs and demo data. It is not a drop-in production app yet.


## Why

European open banking (PSD2) gives individuals no direct API access to their own accounts: you need a licensed aggregator, and brokers / robo-advisors are mostly not covered at all. Scraping breaks the banks' terms of service and puts your credentials at risk.

M.I.D.A.S. takes the opposite approach: **semi-manual capture with zero friction**.

- Card payments are pushed automatically by an iOS Shortcut triggered by Apple Pay.
- Everything else (transfers, investments, savings jars) is entered in a fast web UI.
- Your data lives in your own Cloudflare account. Nothing goes to an aggregator.

## Features

| Area | What it does |
|---|---|
| Transactions | Income, spending, internal transfers, refunds, categories and subcategories |
| Apple Pay capture | iOS Shortcut → `POST /api/intake` with a Cloudflare Access service token |
| Accounts | Current balance per account, negative balances shown (never hidden) |
| Investments | Invested amount, current value, pending cash, per-fund breakdown |
| Savings jars ("huchas") | Money set aside inside an account, with a monthly contribution |
| Monthly view | Income, consumption, savings rate, contributions, one-off expenses |
| Net worth | Accounts + jars + investments + pending cash |
| AI analysis | Optional read-only MCP connector: see [`victor-mcp`](https://github.com/YpsiIon/victor-mcp) |

## Architecture

```mermaid
flowchart LR
    subgraph Client
      W[Web app / PWA]
      S[iOS Shortcut<br/>Apple Pay trigger]
    end
    subgraph Cloudflare
      A[Cloudflare Access<br/>login + service token]
      M[midas Worker<br/>HTTP API]
      R[ReadOnly entrypoint<br/>RPC, getState only]
      D[(D1 database)]
    end
    V[victor-mcp Worker<br/>optional]

    W --> A --> M
    S -- service token --> A
    M <--> D
    R --> D
    V -. service binding .-> R
```

- **Single entry point.** The Worker is only reachable through your custom domain protected by Access. `workers.dev` and preview URLs are disabled.
- **Defense in depth.** The Worker validates the `Cf-Access-Jwt-Assertion` header itself (RS256, WebCrypto) instead of trusting that Access already ran.
- **Read-only by construction.** Other Workers can only reach a named RPC entrypoint that exposes a single read method. See [docs/security.md](docs/security.md).

## Repository layout

```
midas/
├── src/
│   ├── index.ts              # Router: /api/state, /api/transactions, /api/intake…
│   ├── auth/access-jwt.ts    # Access JWT validation (interface + notes)
│   ├── rpc/read-only.ts      # ReadOnly WorkerEntrypoint (getState)
│   └── lib/calculations.ts   # Calculation rules (signatures + docs)
├── schema/schema.sql         # D1 schema
├── demo/demo-data.json       # Fictional data, safe to share
├── web/index.html            # Static dashboard preview using demo data
├── docs/
│   ├── architecture.md
│   ├── api.md
│   ├── data-model.md
│   ├── calculation-rules.md
│   ├── apple-pay-shortcut.md
│   └── security.md
└── wrangler.example.jsonc
```

## Quick look

Open `web/index.html` in a browser to see the dashboard rendered with the fictional data in `demo/demo-data.json`.

## Roadmap

- [x] Data model, API and calculation rules
- [x] Access JWT validation and read-only RPC entrypoint
- [x] Apple Pay shortcut flow
- [ ] Investment value history (`investment_snapshots`)
- [ ] Per-account `last_reviewed_at` freshness
- [ ] CSV/OFX import
- [ ] One-command deploy template

## License

MIT — see [LICENSE](LICENSE).
