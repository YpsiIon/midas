import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { importNorma43 } from "../src/import/norma43.ts";

const n43 = readFileSync(new URL("./fixtures/demo.n43", import.meta.url), "utf8");

test("Norma 43: account header, balances and movements", () => {
  const res = importNorma43(n43);
  assert.deepEqual(res.warnings, []);
  assert.equal(res.format, "norma43");
  assert.deepEqual(res.account, { id: "****3456", name: "DEMO ACCOUNT", currency: "EUR" });
  assert.equal(res.opening_balance_cents, 50000);
  assert.equal(res.closing_balance_cents, 154551);
  assert.equal(res.transactions.length, 8);
});

test("Norma 43: debit/credit sign, dates and concept lines", () => {
  const [payroll, rent, groceries] = importNorma43(n43).transactions;
  assert.equal(payroll.amount_cents, 185000);
  assert.equal(payroll.date, "2026-01-01");
  assert.equal(payroll.merchant, "NOMINA ACME CORP");
  assert.equal(payroll.comment, "ENERO 2026");

  assert.equal(rent.amount_cents, -65000);
  assert.equal(rent.comment, "REF0001", "reference kept when there is a single concept line");

  assert.equal(groceries.amount_cents, -4870);
  assert.equal(groceries.comment, "MADRID");
});

test("Norma 43: running balance ends at the closing balance", () => {
  const res = importNorma43(n43);
  assert.equal(res.transactions.at(-1)!.balance_cents, res.closing_balance_cents);
});

test("Norma 43: truncated file is detected", () => {
  const truncated = n43.split(/\r?\n/).slice(0, 6).join("\n");
  const res = importNorma43(truncated);
  assert.ok(res.warnings.some((w) => /footer/.test(w)));
});

test("Norma 43: tampered amount breaks the footer check", () => {
  const tampered = n43.replace("00000000004870", "00000000004970");
  const res = importNorma43(tampered);
  assert.ok(res.warnings.some((w) => /totals do not match/.test(w)));
});
