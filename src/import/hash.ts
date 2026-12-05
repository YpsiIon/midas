import type { ImportedTransaction } from "./types.ts";

/** FNV-1a 32-bit, hex. Deterministic and dependency-free; not for security. */
export function fnv1a(input: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}

export function normalizeText(s: string): string {
  return s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
}

/**
 * Assign a stable import_hash to each transaction.
 * Two identical movements on the same day (e.g. two coffees) get different
 * hashes through an occurrence counter, so neither is lost.
 */
export function assignHashes<T extends Omit<ImportedTransaction, "import_hash">>(
  txs: T[],
  accountKey = "",
): (T & { import_hash: string })[] {
  const seen = new Map<string, number>();
  return txs.map((t) => {
    const base = [accountKey, t.date, t.amount_cents, normalizeText(t.merchant)].join("|");
    const n = (seen.get(base) ?? 0) + 1;
    seen.set(base, n);
    return { ...t, import_hash: fnv1a(`${base}|${n}`) };
  });
}

/** Keep only transactions whose hash is not already stored. */
export function dedupe(txs: ImportedTransaction[], existingHashes: Iterable<string>): ImportedTransaction[] {
  const existing = new Set(existingHashes);
  return txs.filter((t) => !existing.has(t.import_hash));
}
