import { parseAmount, type DecimalSeparator } from "./amount.ts";
import { parseDate, type DateFormat } from "./dates.ts";
import { assignHashes, normalizeText } from "./hash.ts";
import type { ImportResult } from "./types.ts";

export interface CsvProfile {
  delimiter?: "," | ";" | "\t" | "auto";
  decimal?: DecimalSeparator;
  dateFormat?: DateFormat;
  /** Lines to drop before the header (bank title rows, account info). */
  skipLines?: number;
  /** Column names in the file. Omit to auto-detect from the header. */
  columns?: {
    date?: string;
    valueDate?: string;
    description?: string;
    detail?: string;
    amount?: string;
    debit?: string;
    credit?: string;
    balance?: string;
  };
  /** Some banks export spending as positive numbers. */
  invertSign?: boolean;
}

/** Header aliases (normalized) used for auto-detection, ES + EN. */
const ALIASES: Record<keyof NonNullable<CsvProfile["columns"]>, string[]> = {
  date: ["fecha", "fecha operacion", "f. operacion", "fecha contable", "date", "transaction date", "booking date"],
  valueDate: ["fecha valor", "f. valor", "value date"],
  description: ["concepto", "descripcion", "description", "comercio", "beneficiario", "payee", "merchant", "details"],
  detail: ["mas datos", "observaciones", "concepto ampliado", "notes", "memo", "reference", "referencia"],
  amount: ["importe", "importe (eur)", "importe eur", "cantidad", "amount", "amount (eur)", "value"],
  debit: ["cargo", "cargos", "debe", "debit", "money out", "withdrawal"],
  credit: ["abono", "abonos", "haber", "credit", "money in", "deposit"],
  balance: ["saldo", "saldo (eur)", "balance", "running balance"],
};

/** RFC 4180 CSV parsing: quoted fields, escaped quotes, newlines inside quotes. */
export function parseCsvRows(text: string, delimiter: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === delimiter) { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.some((f) => f.trim() !== "")) rows.push(row);
      row = [];
    } else field += c;
  }
  row.push(field);
  if (row.some((f) => f.trim() !== "")) rows.push(row);
  return rows;
}

function detectDelimiter(sample: string): "," | ";" | "\t" {
  // Title rows often precede the header, so look at the busiest of the first lines.
  const lines = sample.split(/\r?\n/).filter((l) => l.trim()).slice(0, 10);
  const best = (d: string) => Math.max(0, ...lines.map((l) => l.split(d).length - 1));
  const counts: [string, number][] = [[";", best(";")], ["\t", best("\t")], [",", best(",")]];
  return counts.sort((a, b) => b[1] - a[1])[0][0] as "," | ";" | "\t";
}

function findHeaderRow(rows: string[][]): number {
  const known = new Set(Object.values(ALIASES).flat());
  let best = 0, bestScore = -1;
  rows.slice(0, 15).forEach((r, i) => {
    const score = r.filter((c) => known.has(normalizeText(c))).length;
    if (score > bestScore) { best = i; bestScore = score; }
  });
  return best;
}

export function importCsv(text: string, profile: CsvProfile = {}, accountKey = ""): ImportResult {
  const warnings: string[] = [];
  const clean = text.replace(/^﻿/, "");
  const lines = clean.split(/\r?\n/).slice(profile.skipLines ?? 0).join("\n");
  const delimiter = !profile.delimiter || profile.delimiter === "auto" ? detectDelimiter(lines) : profile.delimiter;
  const rows = parseCsvRows(lines, delimiter);
  if (!rows.length) return { format: "csv", transactions: [], warnings: ["Empty file"] };

  const headerIdx = profile.skipLines !== undefined ? 0 : findHeaderRow(rows);
  const header = rows[headerIdx].map((h) => normalizeText(h));
  const col = (key: keyof typeof ALIASES): number => {
    const explicit = profile.columns?.[key];
    if (explicit) return header.indexOf(normalizeText(explicit));
    return header.findIndex((h) => ALIASES[key].includes(h));
  };
  const idx = {
    date: col("date"), valueDate: col("valueDate"), description: col("description"), detail: col("detail"),
    amount: col("amount"), debit: col("debit"), credit: col("credit"), balance: col("balance"),
  };
  if (idx.date < 0) throw new Error("CSV: no date column found. Set profile.columns.date.");
  if (idx.amount < 0 && idx.debit < 0 && idx.credit < 0) throw new Error("CSV: no amount or debit/credit columns found.");
  if (idx.description < 0) warnings.push("No description column found; merchant will be empty.");

  const parsed = [];
  for (let r = headerIdx + 1; r < rows.length; r++) {
    const row = rows[r];
    const get = (i: number) => (i >= 0 ? (row[i] ?? "").trim() : "");
    try {
      if (!get(idx.date)) { warnings.push(`Line ${r + 1}: no date, skipped`); continue; }
      let amount: number;
      if (idx.amount >= 0) amount = parseAmount(get(idx.amount), profile.decimal);
      else {
        const debit = get(idx.debit) ? Math.abs(parseAmount(get(idx.debit), profile.decimal)) : 0;
        const credit = get(idx.credit) ? Math.abs(parseAmount(get(idx.credit), profile.decimal)) : 0;
        amount = credit - debit;
      }
      if (profile.invertSign) amount = -amount;
      parsed.push({
        date: parseDate(get(idx.date), profile.dateFormat),
        ...(get(idx.valueDate) ? { value_date: parseDate(get(idx.valueDate), profile.dateFormat) } : {}),
        amount_cents: amount,
        merchant: get(idx.description),
        ...(get(idx.detail) ? { comment: get(idx.detail) } : {}),
        ...(get(idx.balance) ? { balance_cents: parseAmount(get(idx.balance), profile.decimal) } : {}),
        source: "import" as const,
      });
    } catch (e) {
      warnings.push(`Line ${r + 1}: ${(e as Error).message}, skipped`);
    }
  }

  // Banks export newest-first or oldest-first; store oldest-first.
  if (parsed.length > 1 && parsed[0].date > parsed[parsed.length - 1].date) parsed.reverse();

  return { format: "csv", transactions: assignHashes(parsed, accountKey), warnings };
}
