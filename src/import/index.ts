import { importCsv, type CsvProfile } from "./csv.ts";
import { importNorma43 } from "./norma43.ts";
import { importOfx } from "./ofx.ts";
import { categorize, type CategoryRule } from "./categorize.ts";
import { dedupe } from "./hash.ts";
import type { ImportResult } from "./types.ts";

export type { ImportResult, ImportedTransaction, ImportAccount } from "./types.ts";
export type { CsvProfile } from "./csv.ts";
export type { CategoryRule } from "./categorize.ts";
export { importCsv, importNorma43, importOfx, categorize, dedupe };

const BOM = /^﻿/;

/** OFX has an OFX header or root tag; Norma 43 starts with an "11" record of 80-char lines. */
export function detectFormat(text: string): "ofx" | "norma43" | "csv" {
  const clean = text.replace(BOM, "");
  if (/OFXHEADER|<OFX>/i.test(clean.slice(0, 2000))) return "ofx";
  const first = clean.split(/\r?\n/).find((l) => l.trim()) ?? "";
  return /^11\d{18}/.test(first) && first.trimEnd().length <= 80 ? "norma43" : "csv";
}

export interface ImportOptions {
  csv?: CsvProfile;
  rules?: CategoryRule[];
  /** Hashes already stored, to skip duplicates on re-import. */
  existingHashes?: Iterable<string>;
  accountKey?: string;
}

/** One call: detect format, parse, categorize, drop duplicates. */
export function importStatement(text: string, opts: ImportOptions = {}): ImportResult {
  const format = detectFormat(text);
  const res = format === "ofx" ? importOfx(text)
    : format === "norma43" ? importNorma43(text)
    : importCsv(text, opts.csv, opts.accountKey);
  let txs = categorize(res.transactions, opts.rules);
  if (opts.existingHashes) {
    const before = txs.length;
    txs = dedupe(txs, opts.existingHashes);
    if (before !== txs.length) res.warnings.push(`${before - txs.length} duplicate(s) skipped`);
  }
  return { ...res, transactions: txs };
}
