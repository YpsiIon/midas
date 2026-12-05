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
  /** Masked source account, set when one file contains several accounts (OFX). */
  account_ref?: string;
  /** Bank-assigned transaction id (OFX FITID), unique within one account. */
  external_id?: string;
  /** Stable id used to skip duplicates on re-import. */
  import_hash: string;
  source: "import";
}

export interface ImportAccount { id?: string; name?: string; currency?: string; closing_balance_cents?: number }

export interface ImportResult {
  format: "csv" | "norma43" | "ofx";
  account?: ImportAccount;
  /** Every account found in the file (OFX can hold several statements). */
  accounts?: ImportAccount[];
  transactions: ImportedTransaction[];
  /** Non-fatal issues: skipped lines, balance mismatches, unknown codes. */
  warnings: string[];
  /** Opening / closing balances when the format includes them. */
  opening_balance_cents?: number;
  closing_balance_cents?: number;
}
