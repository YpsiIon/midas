# Security model

M.I.D.A.S. holds a complete financial history, so the design assumes every layer can fail.

## 1. One way in

A Worker with a custom domain is usually **also** reachable at `*.workers.dev` and at per-version preview URLs. If Access only protects the custom domain, those routes expose the whole API, reads and writes, without login.

```jsonc
// wrangler.jsonc
{
  "workers_dev": false,
  "preview_urls": false
}
```

Verify after every deploy:

| URL | Expected |
|---|---|
| `https://<worker>.<account>.workers.dev/api/state` | 404 |
| `https://<your-domain>/api/state` (no session) | 302 to Access login |

## 2. Validate the Access JWT in the Worker

Do not assume Access already ran. Every `/api/*` request must carry `Cf-Access-Jwt-Assertion`, verified with RS256 against your team's JWKS, checking `iss`, `aud` and `exp`. The web app and `/api/intake` use different Access applications, so they have different audiences.

## 3. Read-only consumers get RPC, not HTTP

D1 has no read-only users, so the restriction lives in the architecture. External readers (for example an AI connector) get **no D1 binding** and **no HTTP access**. They only get a service binding to a named entrypoint that exposes one method:

```ts
export class ReadOnly extends WorkerEntrypoint<Env> {
  async getState() { return readState(this.env.DB); }
}
```

Even a bug in the consumer cannot create, edit or delete data, because no such method exists on the binding.

## 4. Observability

Enable Workers Logs. Log route, status and row counts, never transaction contents.

## 5. Secrets

Nothing sensitive in the repo: no tokens, no domain-specific AUDs, no data. Use `wrangler secret put` and `wrangler.example.jsonc` as a template.
