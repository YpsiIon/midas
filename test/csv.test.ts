import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { importCsv, parseCsvRows } from "../src/import/csv.ts";

const fixture = (name: string) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), "utf8");

test("parseCsvRows: quotes, escaped quotes and embedded delimiters", () => {
  const rows = parseCsvRows('a;"b;c";"say ""hi"""\r\n1;2;3\n', ";");
  assert.deepEqual(rows, [["a", "b;c", 'say "hi"'], ["1", "2", "3"]]);
});

test("Spanish CSV: title rows, semicolons, comma decimals, newest-first", () => {
  const res = importCsv(fixture("demo-es.csv"));
  assert.equal(res.transactions.length, 11);
  assert.deepEqual(res.warnings, []);

  const first = res.transactions[0];
  assert.equal(first.date, "2026-01-01", "sorted oldest-first");
  assert.equal(first.amount_cents, 185000);
  assert.equal(first.merchant, "NOMINA ACME CORP");
  assert.equal(first.comment, "Enero 2026");
  assert.equal(first.balance_cents, 319879);

  const bizum = res.transactions.find((t) => t.merchant.includes("BIZUM"));
  assert.equal(bizum?.comment, "Cena; parte de Alex", "quoted field with delimiter inside");
  assert.equal(bizum?.amount_cents, 2800);

  const last = res.transactions.at(-1)!;
  assert.equal(last.date, "2026-01-27");
  assert.equal(last.balance_cents, 184250);
});

test("Spanish CSV: running balances are consistent", () => {
  const txs = importCsv(fixture("demo-es.csv")).transactions;
  for (let i = 1; i < txs.length; i++) {
    assert.equal(txs[i - 1].balance_cents! + txs[i].amount_cents, txs[i].balance_cents, `row ${i}`);
  }
});

test("English CSV: ISO dates, separate debit/credit columns", () => {
  const res = importCsv(fixture("demo-en.csv"));
  assert.equal(res.transactions.length, 6);
  const [payroll, rent] = res.transactions;
  assert.equal(payroll.amount_cents, 185000);
  assert.equal(rent.amount_cents, -65000);
  assert.equal(rent.merchant, "LANDLORD LTD, RENT");
  assert.equal(rent.comment, "REF0001");
});

test("Identical movements on the same day get different hashes", () => {
  const txs = importCsv(fixture("demo-en.csv")).transactions;
  const bakery = txs.filter((t) => t.merchant === "CORNER BAKERY");
  assert.equal(bakery.length, 2);
  assert.notEqual(bakery[0].import_hash, bakery[1].import_hash);
  assert.equal(new Set(txs.map((t) => t.import_hash)).size, txs.length);
});

test("Explicit profile: column names and inverted sign", () => {
  const csv = "Day|What|Spent\n";
  assert.throws(() => importCsv(csv, { delimiter: "," }), /no date column/);
  const res = importCsv("Day,What,Spent\n03/01/2026,Coffee,2.50\n", {
    columns: { date: "Day", description: "What", amount: "Spent" },
    invertSign: true,
    decimal: ".",
  });
  assert.equal(res.transactions[0].amount_cents, -250);
});

test("Bad rows are skipped with a warning, not a crash", () => {
  const res = importCsv("Fecha;Concepto;Importe\n01/01/2026;OK;-1,00\n99/99/2026;BROKEN;-2,00\n;NO DATE;-3,00\n");
  assert.equal(res.transactions.length, 1);
  assert.equal(res.warnings.length, 2);
});
