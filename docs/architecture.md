# Architecture

## Components

| Component | Runtime | Responsibility |
|---|---|---|
| `midas` Worker | Cloudflare Workers | HTTP API, static web app, JWT validation |
| D1 | Cloudflare D1 (SQLite) | All financial data |
| Cloudflare Access | Zero Trust | Interactive login for the web app, service token for the Shortcut |
| iOS Shortcut | iPhone | Sends card payments as they happen |
| `ReadOnly` entrypoint | Same Worker, RPC | Single read method for other Workers |

## Request paths

1. **Web app.** Browser → Access login → Worker → D1.
2. **Apple Pay.** Wallet automation → Shortcut → `POST /api/intake` with `CF-Access-Client-Id` / `CF-Access-Client-Secret` → Access → Worker → D1.
3. **AI analysis (optional).** Claude → `victor-mcp` (OAuth via Access) → service binding → `ReadOnly.getState()`.

## Design decisions

**No aggregator.** PSD2 aggregators sit between you and your bank, see every transaction and usually store history in their cloud. Brokers and robo-advisors are rarely covered. Manual capture with a fast UI and Apple Pay automation covers ~90% of daily spending with full privacy.

**Integer cents.** Every amount is stored as an integer in cents (`amount_cents`) to avoid floating point errors. Conversion to euros happens only at the edges.

**Current balance only.** Initial balances are overwritten without a date, so historical balances are not reconstructed. Only the current balance is treated as reliable.

**Negative balances are visible.** A negative balance usually means a missing transaction. Hiding it (clamping to 0) hides the bug.

**Single user.** There is no multi-tenancy. Access policy allows exactly one email.
