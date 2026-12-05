/**
 * Read-only RPC entrypoint.
 *
 * Other Workers (for example victor-mcp) bind to this class through a service
 * binding with `entrypoint = "ReadOnly"`. They get no D1 binding and no HTTP
 * access, so the only thing they can do is call getState().
 */
import { WorkerEntrypoint } from "cloudflare:workers";
import type { Env } from "../index.ts";

export class ReadOnly extends WorkerEntrypoint<Env> {
  /** Same data as GET /api/state. SELECT-only, fixed queries. */
  async getState() {
    return readState(this.env.DB);
  }
}

/** Shared with GET /api/state so both paths return identical data. */
export async function readState(db: D1Database) {
  void db;
  throw new Error("readState: implement before deploying");
}
