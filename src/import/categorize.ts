import { normalizeText } from "./hash.ts";
import type { ImportedTransaction } from "./types.ts";

export interface CategoryRule {
  /** Case- and accent-insensitive substring, or a RegExp tested on the normalized text. */
  match: string | RegExp;
  category: string;
  subcategory?: string;
  /** Only apply to inflows (`in`) or outflows (`out`). */
  direction?: "in" | "out";
}

/** Example rules. Users keep their own list in app settings. */
export const DEFAULT_RULES: CategoryRule[] = [
  { match: /nomina|payroll|salary/, category: "Income", subcategory: "Salary", direction: "in" },
  { match: /alquiler|rent\b/, category: "Housing", subcategory: "Rent", direction: "out" },
  { match: /supermerc|grocer|freshmart/, category: "Food", subcategory: "Groceries" },
  { match: /panaderia|bakery/, category: "Food", subcategory: "Bakery" },
  { match: /metro|bus |renfe|transport/, category: "Transport", subcategory: "Public transport" },
  { match: /streamflix|cloudnotes|subscription|suscripcion/, category: "Subscriptions" },
  { match: /traspaso a ahorro|savings/, category: "Savings" },
  { match: /broker|fondo|etf/, category: "Investment" },
];

/** First matching rule wins. Unmatched transactions keep no category. */
export function categorize(txs: ImportedTransaction[], rules: CategoryRule[] = DEFAULT_RULES): ImportedTransaction[] {
  return txs.map((t) => {
    if (t.category) return t;
    const text = normalizeText(`${t.merchant} ${t.comment ?? ""}`);
    const dir = t.amount_cents < 0 ? "out" : "in";
    const rule = rules.find((r) =>
      (!r.direction || r.direction === dir) &&
      (typeof r.match === "string" ? text.includes(normalizeText(r.match)) : r.match.test(text)));
    return rule ? { ...t, category: rule.category, subcategory: rule.subcategory } : t;
  });
}
