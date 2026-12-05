/**
 * Preview what M.I.D.A.S. would import from a statement file, without storing anything.
 *
 *   node scripts/import-preview.ts path/to/statement.csv
 *   node scripts/import-preview.ts path/to/statement.n43
 *
 * Everything runs locally; the file never leaves your machine.
 */
import { readFileSync } from "node:fs";
import { importStatement } from "../src/import/index.ts";

const path = process.argv[2];
if (!path) {
  console.error("Usage: node scripts/import-preview.ts <statement.csv|statement.n43>");
  process.exit(1);
}

const buf = readFileSync(path);
// Many Spanish banks still export Latin-1; fall back when UTF-8 decoding produces replacement chars.
let text = new TextDecoder("utf-8").decode(buf);
if (text.includes("�")) text = new TextDecoder("latin1").decode(buf);

const res = importStatement(text);
const multi = (res.accounts?.length ?? 0) > 1;
const eur = (c?: number) => (c === undefined ? "" : (c / 100).toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 }));

console.log(`\nFormat: ${res.format}${res.account ? ` · account ${res.account.id ?? ""} ${res.account.name ?? ""} ${res.account.currency ?? ""}` : ""}`);
if (res.opening_balance_cents !== undefined) console.log(`Opening ${eur(res.opening_balance_cents)} → closing ${eur(res.closing_balance_cents)}`);
if (multi) console.log(`Accounts: ${res.accounts!.map((a) => a.id).join(", ")}`);
console.table(res.transactions.map((t) => ({
  ...(multi ? { account: t.account_ref } : {}),
  date: t.date,
  amount: eur(t.amount_cents),
  merchant: t.merchant.slice(0, 32),
  category: t.category ?? "—",
  balance: eur(t.balance_cents),
})));
const inflow = res.transactions.filter((t) => t.amount_cents > 0).reduce((s, t) => s + t.amount_cents, 0);
const outflow = res.transactions.filter((t) => t.amount_cents < 0).reduce((s, t) => s + t.amount_cents, 0);
console.log(`${res.transactions.length} movements · in ${eur(inflow)} · out ${eur(outflow)} · uncategorized ${res.transactions.filter((t) => !t.category).length}`);
if (res.warnings.length) console.log("\nWarnings:\n- " + res.warnings.join("\n- "));
