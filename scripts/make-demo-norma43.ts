/**
 * Generates test/fixtures/demo.n43: a fictional Norma 43 statement.
 * Bank 9999 and account 0000123456 do not exist. Run: node scripts/make-demo-norma43.ts
 */
import { writeFileSync } from "node:fs";

const BANK = "9999", BRANCH = "0001", ACCOUNT = "0000123456", NAME = "DEMO ACCOUNT";
const OPENING = 50000; // 500,00 €

type Mov = { date: string; code: string; cents: number; concepts: string[]; ref?: string };
const movements: Mov[] = [
  { date: "260101", code: "15", cents: 185000, concepts: ["NOMINA ACME CORP", "ENERO 2026"] },
  { date: "260102", code: "03", cents: -65000, concepts: ["RECIBO ALQUILER LANDLORD SL"], ref: "REF0001" },
  { date: "260105", code: "12", cents: -4870, concepts: ["COMPRA TARJ FRESHMART", "MADRID"] },
  { date: "260107", code: "12", cents: -1240, concepts: ["PANADERIA CORNER BAKERY"] },
  { date: "260107", code: "12", cents: -1240, concepts: ["PANADERIA CORNER BAKERY"] },
  { date: "260111", code: "04", cents: 2800, concepts: ["TRANSFERENCIA BIZUM AMIGO", "CENA COMPARTIDA"] },
  { date: "260112", code: "04", cents: -10000, concepts: ["TRASPASO A AHORRO"] },
  { date: "260120", code: "12", cents: -899, concepts: ["CLOUDNOTES SUBSCRIPTION"] },
];

const num = (n: number, w: number) => String(Math.abs(n)).padStart(w, "0");
const txt = (s: string, w: number) => s.slice(0, w).padEnd(w, " ");
const sign = (n: number) => (n < 0 ? "1" : "2");
const check = (l: string) => { if (l.length !== 80) throw new Error(`Bad length ${l.length}: ${l}`); return l; };

const lines: string[] = [];
lines.push(check("11" + BANK + BRANCH + ACCOUNT + "260101" + "260131" + sign(OPENING) + num(OPENING, 14) + "978" + "3" + txt(NAME, 26) + "   "));

for (const m of movements) {
  lines.push(check("22" + "    " + BRANCH + m.date + m.date + m.code + "000" + sign(m.cents) + num(m.cents, 14) +
    "0000000000" + txt("", 12) + txt(m.ref ?? "", 16)));
  for (let i = 0; i < m.concepts.length; i += 2) {
    lines.push(check("23" + num(i / 2 + 1, 2) + txt(m.concepts[i], 38) + txt(m.concepts[i + 1] ?? "", 38)));
  }
}

const debits = movements.filter((m) => m.cents < 0);
const credits = movements.filter((m) => m.cents >= 0);
const closing = OPENING + movements.reduce((s, m) => s + m.cents, 0);
lines.push(check("33" + BANK + BRANCH + ACCOUNT +
  num(debits.length, 5) + num(debits.reduce((s, m) => s - m.cents, 0), 14) +
  num(credits.length, 5) + num(credits.reduce((s, m) => s + m.cents, 0), 14) +
  sign(closing) + num(closing, 14) + "978" + "    "));
lines.push(check("88" + "9".repeat(18) + num(lines.length + 1, 6) + " ".repeat(54)));

writeFileSync(new URL("../test/fixtures/demo.n43", import.meta.url), lines.join("\r\n") + "\r\n");
console.log(`Wrote ${lines.length} records, closing balance ${(closing / 100).toFixed(2)} €`);
