import { test } from "node:test";
import assert from "node:assert/strict";
import { parseAmount } from "../src/import/amount.ts";
import { parseDate, parseYYMMDD } from "../src/import/dates.ts";

test("parseAmount: Spanish and English formats", () => {
  assert.equal(parseAmount("1.234,56"), 123456);
  assert.equal(parseAmount("1,234.56"), 123456);
  assert.equal(parseAmount("-12,40 €"), -1240);
  assert.equal(parseAmount("12.4"), 1240);
  assert.equal(parseAmount("EUR 8,99"), 899);
  assert.equal(parseAmount("0,05"), 5);
});

test("parseAmount: negative notations", () => {
  assert.equal(parseAmount("(12.40)"), -1240);
  assert.equal(parseAmount("−8,99"), -899);
  assert.equal(parseAmount("12,40-"), -1240);
  assert.equal(parseAmount("+28,00"), 2800);
});

test("parseAmount: thousands-only values need an explicit locale", () => {
  assert.equal(parseAmount("1.850"), 185000);           // auto: 3 digits → thousands
  assert.equal(parseAmount("1.850", "."), 185);          // explicit decimal point
  assert.equal(parseAmount("1.850", ","), 185000);
});

test("parseAmount: rejects garbage", () => {
  assert.throws(() => parseAmount(""));
  assert.throws(() => parseAmount("abc"));
  assert.throws(() => parseAmount("1,234,5678.9.9"));
});

test("parseDate: common statement formats", () => {
  assert.equal(parseDate("27/01/2026"), "2026-01-27");
  assert.equal(parseDate("27-01-26"), "2026-01-27");
  assert.equal(parseDate("2026-01-27"), "2026-01-27");
  assert.equal(parseDate("2026-01-27T09:12:00+01:00"), "2026-01-27");
  assert.equal(parseDate("01/27/2026", "MM/DD/YYYY"), "2026-01-27");
  assert.throws(() => parseDate("31/02/2026"));
});

test("parseYYMMDD: Norma 43 dates", () => {
  assert.equal(parseYYMMDD("260107"), "2026-01-07");
  assert.throws(() => parseYYMMDD("26017"));
});
