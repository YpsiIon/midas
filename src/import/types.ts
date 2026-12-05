/** A transaction parsed from a bank statement, before it is stored. */
export interface ImportedTransaction {
  /** Operation date, ISO YYYY-MM-DD. */
  date: string;
  /** Value date when the format provides it. */
  value_date?: string;
  /** Integer cents. Negative = money out. */
  amount_cents: number;
  /** Counterparty or main description line. */
  merchant: string;
  /** Extra description lines, if any. */
  comment?: string;
  /** Running balance after this movement, when the file provides it. */
  balance_cents?: number;
  /** Category guessed by rules, if any matched. */
  category?: string;
  subcategory?: string;
  /** Stable id used to skip duplicates on re-import. */
  import_hash: string;
  source: "import";
}

export interface ImportResult {
  format: "csv" | "norma43";
  account?: { id?: string; name?: string; currency?: string };
  transactions: ImportedTransaction[];
  /** Non-fatal issues: skipped lines, balance mismatches, unknown codes. */
  warnings: string[];
  /** Opening / closing balances when the format includes them. */
  opening_balance_cents?: number;
  closing_balance_cents?: number;
}
