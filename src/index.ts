/**
 * M.I.D.A.S. Worker entry point — reference skeleton.
 *
 * This file shows the shape of the router. Handlers are intentionally left as
 * stubs: see docs/api.md for the contract of each route.
 */
import { verifyAccessJwt } from "./auth/access-jwt.ts";
import { importStatement } from "./import/index.ts";

export { ReadOnly } from "./rpc/read-only.ts";

export interface Env {
  DB: D1Database;
  ACCESS_TEAM_DOMAIN: string; // https://<team>.cloudflareaccess.com
  ACCESS_AUD_APP: string;     // audience of the web app Access application
  ACCESS_AUD_INTAKE: string;  // audience of the /api/intake Access application
}

type Handler = (req: Request, env: Env, params: Record<string, string>) => Promise<Response>;

const notImplemented: Handler = async () =>
  Response.json({ error: "not implemented in reference build" }, { status: 501 });

/**
 * POST /api/import/preview — body: raw statement file (CSV or Norma 43).
 * Parses, categorizes and returns what would be imported. Stores nothing.
 */
const importPreview: Handler = async (req) => {
  const text = await req.text();
  if (text.length > 5_000_000) return Response.json({ error: "File too large" }, { status: 413 });
  try {
    return Response.json(importStatement(text));
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 422 });
  }
};

const routes: Array<[string, RegExp, Handler]> = [
  ["POST",   /^\/api\/import\/preview$/,          importPreview],
  ["POST",   /^\/api\/import$/,                   notImplemented], // commit previewed rows to D1 (see ROADMAP)
  ["GET",    /^\/api\/state$/,                    notImplemented],
  ["POST",   /^\/api\/transactions$/,             notImplemented],
  ["PUT",    /^\/api\/transactions\/(?<id>\d+)$/, notImplemented],
  ["DELETE", /^\/api\/transactions\/(?<id>\d+)$/, notImplemented],
  ["PUT",    /^\/api\/balances$/,                 notImplemented],
  ["PUT",    /^\/api\/investments\/(?<account>[\w-]+)$/, notImplemented],
  ["PUT",    /^\/api\/huchas\/(?<id>\d+)$/,       notImplemented],
  ["PUT",    /^\/api\/settings$/,                 notImplemented],
  ["POST",   /^\/api\/intake$/,                   notImplemented],
];

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);

    if (url.pathname.startsWith("/api/")) {
      // Defense in depth: never assume Access already authenticated the request.
      const aud = url.pathname === "/api/intake" ? env.ACCESS_AUD_INTAKE : env.ACCESS_AUD_APP;
      const ok = await verifyAccessJwt(req.headers.get("Cf-Access-Jwt-Assertion"), env.ACCESS_TEAM_DOMAIN, aud);
      if (!ok) return new Response("Unauthorized", { status: 401 });

      for (const [method, pattern, handler] of routes) {
        const m = url.pathname.match(pattern);
        if (m && req.method === method) return handler(req, env, m.groups ?? {});
      }
      return new Response("Not found", { status: 404 });
    }

    // Static web app is served by Workers Assets.
    return new Response("Not found", { status: 404 });
  },
};
