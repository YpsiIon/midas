import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { detectFormat, importStatement } from "../src/import/index.ts";

const fixture = (name: string) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), "utf8");

test("detectFormat", () => {
  assert.equal(detectFormat(fixture("demo.n43")), "norma43");
  assert.equal(detectFormat(fixture("demo-es.csv")), "csv");
  assert.equal(detectFormat(fixture("demo-en.csv")), "csv");
});

test("importStatement categorizes with default rules", () => {
  const txs = importStatement(fixture("demo-es.csv")).transactions;
  const byMerchant = Object.fromEntries(txs.map((t) => [t.merchant, t.category]));
  assert.equal(byMerchant["NOMINA ACME CORP"], "Income");
  assert.equal(byMerchant["RECIBO ALQUILER LANDLORD SL"], "Housing");
  assert.equal(byMerchant["COMPRA TARJ FRESHMART"], "Food");
  assert.equal(byMerchant["TRASPASO A AHORRO"], "Savings");
  assert.equal(byMerchant["TRATTORIA DEMO"], undefined, "unknown merchants stay uncategorized");
});

test("Re-importing the same file adds nothing", () => {
  const first = importStatement(fixture("demo.n43"));
  const again = importStatement(fixture("demo.n43"), { existingHashes: first.transactions.map((t) => t.import_hash) });
  assert.equal(again.transactions.length, 0);
  assert.ok(again.warnings.some((w) => /8 duplicate/.test(w)));
});

test("Overlapping statements only add the new movements", () => {
  const lines = fixture("demo-es.csv").split("\n");
  const older = lines.filter((l) => !l.startsWith("27/01") && !l.startsWith("24/01")).join("\n");
  const stored = importStatement(older).transactions.map((t) => t.import_hash);
  const added = importStatement(fixture("demo-es.csv"), { existingHashes: stored }).transactions;
  assert.deepEqual(added.map((t) => t.date), ["2026-01-24", "2026-01-27"]);
});
