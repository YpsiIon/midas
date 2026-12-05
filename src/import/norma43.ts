/**
 * Norma 43 (AEB / CSB "Cuaderno 43") parser.
 *
 * The fixed-width 80-character statement format that virtually every Spanish
 * bank offers for download. Record types:
 *
 *   11  account header      (bank, branch, account, period, opening balance, currency)
 *   22  movement            (dates, common concept, debit/credit, amount, references)
 *   23  extra concept lines (up to 5 per movement, 2 × 38 chars each)
 *   24  currency equivalence (ignored)
 *   33  account footer      (counts and totals, closing balance)
 *   88  end of file
 *
 * Positions below are 1-based as in the AEB specification.
 */
import { parseYYMMDD } from "./dates.ts";
import { assignHashes } from "./hash.ts";
import type { ImportResult } from "./types.ts";

/** AEB common concept codes (positions 23–24 of record 22). */
export const COMMON_CONCEPTS: Record<string, string> = {
  "01": "Cheques / reintegros",
  "02": "Abonarés / entregas / ingresos",
  "03": "Domiciliados / recibos / letras",
  "04": "Giros / transferencias / traspasos",
  "05": "Amortización préstamos / créditos",
  "06": "Remesas efectos",
  "07": "Suscripciones / dividendos / ventas de derechos",
  "08": "Dividendos / cupones / amortizaciones",
  "09": "Operaciones de bolsa / compra-venta de valores",
  "10": "Cheques de gasolina",
  "11": "Cajero automático",
  "12": "Tarjetas de crédito / débito",
  "13": "Operaciones con el extranjero",
  "14": "Devoluciones / impagados",
  "15": "Nóminas / seguros sociales",
  "16": "Timbres / corretaje / póliza",
  "17": "Intereses / comisiones / custodia / gastos e impuestos",
  "98": "Anulaciones / correcciones de asiento",
  "99": "Varios",
};

const CURRENCIES: Record<string, string> = { "978": "EUR", "840": "USD", "826": "GBP", "756": "CHF" };

const slice = (line: string, from: number, to: number) => line.slice(from - 1, to);
const amount = (sign: string, digits: string) => {
  if (!/^\d{14}$/.test(digits)) throw new Error(`Invalid amount field "${digits}"`);
  const cents = Number(digits);
  return sign === "1" ? -cents : cents; // 1 = debe (debit), 2 = haber (credit)
};

export function importNorma43(text: string): ImportResult {
  const warnings: string[] = [];
  const lines = text.replace(/^﻿/, "").split(/\r?\n/).filter((l) => l.trim() !== "");
  const result: ImportResult = { format: "norma43", transactions: [], warnings };

  type Draft = Omit<ImportResult["transactions"][number], "import_hash"> & { _concepts: string[]; _code: string };
  const drafts: Draft[] = [];
  let accountKey = "";
  let running = 0;
  let footerTotals: { debit: number; credit: number; nDebit: number; nCredit: number } | null = null;

  lines.forEach((raw, i) => {
    const line = raw.padEnd(80, " ");
    const type = slice(line, 1, 2);
    try {
      switch (type) {
        case "11": {
          const bank = slice(line, 3, 6), branch = slice(line, 7, 10), account = slice(line, 11, 20);
          accountKey = `${bank}-${branch}-${account}`;
          result.opening_balance_cents = amount(slice(line, 33, 33), slice(line, 34, 47));
          running = result.opening_balance_cents;
          result.account = {
            id: `****${account.slice(-4)}`,
            name: slice(line, 52, 77).trim() || undefined,
            currency: CURRENCIES[slice(line, 48, 50)] ?? slice(line, 48, 50),
          };
          break;
        }
        case "22": {
          const code = slice(line, 23, 24);
          const cents = amount(slice(line, 28, 28), slice(line, 29, 42));
          running += cents;
          const ref1 = slice(line, 53, 64).trim();
          const ref2 = slice(line, 65, 80).trim();
          drafts.push({
            date: parseYYMMDD(slice(line, 11, 16)),
            value_date: parseYYMMDD(slice(line, 17, 22)),
            amount_cents: cents,
            merchant: "",
            balance_cents: running,
            source: "import",
            _concepts: [],
            _code: code,
            ...(ref2 || ref1 ? { comment: [ref1, ref2].filter(Boolean).join(" · ") } : {}),
          });
          if (!COMMON_CONCEPTS[code]) warnings.push(`Line ${i + 1}: unknown common concept "${code}"`);
          break;
        }
        case "23": {
          const last = drafts[drafts.length - 1];
          if (!last) { warnings.push(`Line ${i + 1}: concept record without movement, skipped`); break; }
          last._concepts.push(slice(line, 5, 42).trim(), slice(line, 43, 80).trim());
          break;
        }
        case "24":
          break;
        case "33": {
          result.closing_balance_cents = amount(slice(line, 59, 59), slice(line, 60, 73));
          footerTotals = {
            nDebit: Number(slice(line, 21, 25)), debit: Number(slice(line, 26, 39)),
            nCredit: Number(slice(line, 40, 44)), credit: Number(slice(line, 45, 58)),
          };
          break;
        }
        case "88":
          break;
        default:
          warnings.push(`Line ${i + 1}: unknown record type "${type}", skipped`);
      }
    } catch (e) {
      warnings.push(`Line ${i + 1}: ${(e as Error).message}, skipped`);
    }
  });

  // Integrity checks against the footer: catch truncated or edited files.
  if (footerTotals) {
    const t = footerTotals as { debit: number; credit: number; nDebit: number; nCredit: number };
    const debits = drafts.filter((d) => d.amount_cents < 0);
    const credits = drafts.filter((d) => d.amount_cents >= 0);
    const sumD = -debits.reduce((s, d) => s + d.amount_cents, 0);
    const sumC = credits.reduce((s, d) => s + d.amount_cents, 0);
    if (debits.length !== t.nDebit || credits.length !== t.nCredit) warnings.push("Movement count does not match the account footer");
    if (sumD !== t.debit || sumC !== t.credit) warnings.push("Debit/credit totals do not match the account footer");
    if (result.closing_balance_cents !== undefined && running !== result.closing_balance_cents) {
      warnings.push("Opening balance + movements does not equal the closing balance");
    }
  } else {
    warnings.push("No account footer (33) found: file may be truncated");
  }

  const txs = drafts.map(({ _concepts, _code, ...t }) => {
    const concepts = _concepts.filter(Boolean);
    return {
      ...t,
      merchant: concepts[0] ?? COMMON_CONCEPTS[_code] ?? "Unknown",
      ...(concepts.length > 1 ? { comment: [concepts.slice(1).join(" "), t.comment].filter(Boolean).join(" · ") } : {}),
    };
  });
  result.transactions = assignHashes(txs, accountKey);
  return result;
}
