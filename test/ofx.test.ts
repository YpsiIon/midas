import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { importOfx } from "../src/import/ofx.ts";
import { detectFormat, importStatement } from "../src/import/index.ts";

const fixture = (name: string) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), "utf8");

// Multi-account OFX 2.x fixture and the three expectations below were
// contributed by @chcbz in https://github.com/YpsiIon/midas/issues/3
const multi = fixture("ofx2-multi-account.ofx");

test("OFX 2.x: both statements and their accounts are read", () => {
  const res = importOfx(multi);
  assert.equal(detectFormat(multi), "ofx");
  assert.deepEqual(res.accounts?.map((a) => a.id), ["DEMO-A", "DEMO-B"]);
  assert.ok(res.accounts?.every((a) => a.currency === "USD" && a.closing_balance_cents === 100000));
  assert.equal(res.transactions.length, 4);
  assert.ok(res.transactions.every((t) => t.amount_cents === -1234 && t.date === "2026-11-02"));
  assert.deepEqual(res.warnings, []);
});

test("OFX: the same FITID in two different accounts stays two movements", () => {
  const shared = importOfx(multi).transactions.filter((t) => t.external_id === "FIXTURE-SHARED");
  assert.equal(shared.length, 2);
  assert.deepEqual(shared.map((t) => t.account_ref).sort(), ["DEMO-A", "DEMO-B"]);
  assert.notEqual(shared[0].import_hash, shared[1].import_hash);
});

test("OFX: same time and amount but different FITIDs stay separate", () => {
  const demoA = importOfx(multi).transactions.filter((t) => t.account_ref === "DEMO-A");
  assert.deepEqual(demoA.map((t) => t.external_id).sort(), ["FIXTURE-A2", "FIXTURE-SHARED"]);
  assert.notEqual(demoA[0].import_hash, demoA[1].import_hash);
});

test("OFX negative control: the same FITID twice in the same account collapses", () => {
  const sameAccount = multi.replace("<ACCTID>DEMO-B</ACCTID>", "<ACCTID>DEMO-A</ACCTID>");
  const res = importOfx(sameAccount);
  const shared = res.transactions.filter((t) => t.external_id === "FIXTURE-SHARED");
  assert.equal(shared.length, 1);
  assert.equal(res.transactions.length, 3, "FIXTURE-SHARED once, plus A2 and B2");
  assert.equal(new Set(res.transactions.map((t) => t.import_hash)).size, 3);
});

test("OFX: re-importing the same file adds nothing", () => {
  const first = importStatement(multi);
  const again = importStatement(multi, { existingHashes: first.transactions.map((t) => t.import_hash) });
  assert.equal(again.transactions.length, 0);
});

test("OFX 1.x SGML: unclosed tags, comma decimals, entities, timezone suffix", () => {
  const sgml = fixture("ofx1-sgml.ofx");
  assert.equal(detectFormat(sgml), "ofx");
  const res = importOfx(sgml);
  assert.deepEqual(res.warnings, []);
  assert.equal(res.account?.id, "****2345", "long account ids are masked");
  assert.equal(res.account?.currency, "EUR");
  assert.equal(res.closing_balance_cents, 177690);

  const [payroll, groceries] = res.transactions;
  assert.equal(payroll.amount_cents, 185000);
  assert.equal(payroll.merchant, "ACME CORP NOMINA");
  assert.equal(payroll.comment, "Enero 2026");
  assert.equal(groceries.amount_cents, -4870);
  assert.equal(groceries.merchant, "FRESHMART & CO");
  assert.equal(groceries.date, "2026-01-05");
});

test("OFX: without FITID, identical movements fall back to the occurrence-based hash", () => {
  const bakery = importOfx(fixture("ofx1-sgml.ofx")).transactions.filter((t) => t.merchant === "CORNER BAKERY");
  assert.equal(bakery.length, 2);
  assert.equal(bakery[0].external_id, undefined);
  assert.notEqual(bakery[0].import_hash, bakery[1].import_hash);
});
