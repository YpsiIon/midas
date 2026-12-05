/**
 * Calculation rules — signatures only.
 * The rules themselves are documented in docs/calculation-rules.md.
 */

export interface Transaction {
  id: number;
  date: string;              // YYYY-MM-DD
  account: string;
  amount_cents: number;      // negative = out
  category: string;
  subcategory?: string | null;
  merchant?: string | null;
  comment?: string | null;
  exclude_from_month: 0 | 1;
}

export const NON_CONSUMPTION = new Set(["Income", "Savings", "Investment"]);

export interface MonthSummary {
  month: string;             // YYYY-MM
  income_cents: number;
  consumption_cents: number; // net, positive number
  savings_cents: number;     // income - consumption
  savings_rate: number;      // 0..1
  contributions_cents: number;
  one_off_cents: number;     // exclude_from_month = 1
}

export declare function monthlySummary(
  txs: Transaction[],
  from: string,
  to: string,
  groupBy?: "category" | "account" | "none",
): MonthSummary[];

export declare function netWorth(state: unknown): {
  accounts_cents: number;
  huchas_cents: number;
  investments_cents: number;
  pending_cash_cents: number;
  total_cents: number;
};
