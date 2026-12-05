# Importing bank statements

M.I.D.A.S. imports the files your bank already lets you download. Nothing is scraped, no credentials are stored and no third party sees the file: parsing runs in your own Worker or on your own machine.

## Supported formats

| Format | Status | Notes |
|---|---|---|
| **CSV** (any bank) | ✅ | Auto-detects delimiter, header row, date and number format. Spanish and English column names recognized. |
| **Norma 43** (AEB / CSB Cuaderno 43) | ✅ | The standard fixed-width format offered by almost every Spanish bank. Integrity-checked against the file's own totals. |
| **OFX / QFX** 1.x (SGML) and 2.x (XML) | ✅ | Multi-account files. Duplicates keyed by account + FITID (edge cases from [#3](https://github.com/YpsiIon/midas/issues/3)). |
| CAMT.053 (ISO 20022) | 🗺️ planned | |
| XLSX exports | 🗺️ planned | |

## Try it locally

```bash
node scripts/import-preview.ts path/to/your-statement.csv
node scripts/import-preview.ts path/to/your-statement.n43
```

Prints the parsed movements, categories, balances and any warnings. Nothing is stored or sent anywhere. Requires Node 22.18+.

Or with the fictional fixtures:

```bash
node scripts/import-preview.ts test/fixtures/demo.n43
node scripts/import-preview.ts test/fixtures/demo-es.csv
```

## What the importer guarantees

- **Integer cents.** No floating point anywhere.
- **No duplicates on re-import.** Each movement gets a stable `import_hash`; two identical coffees on the same day are kept as two movements. Overlapping statements only add what's new.
- **Oldest-first order**, whatever order the bank exported.
- **Bad lines never crash an import.** They are skipped and reported in `warnings`.
- **Norma 43 integrity checks.** Movement counts and debit/credit totals are compared with the account footer; opening balance + movements must equal the closing balance. A truncated or edited file is flagged.

## CSV profiles

Auto-detection covers most exports. When it doesn't, pass a profile:

```ts
importCsv(text, {
  delimiter: ";",
  decimal: ",",
  dateFormat: "DD/MM/YYYY",
  skipLines: 3,
  columns: { date: "F. Operación", description: "Concepto", amount: "Importe" },
  invertSign: false,
});
```

Banks that use separate columns for money in and money out are supported with `columns.debit` and `columns.credit`.

## Adding your bank

If your bank's CSV needs a profile, please contribute it:

1. Export a statement, then **replace every real value** (names, amounts, references, account numbers) with invented ones, keeping the exact structure.
2. Add it to `test/fixtures/` and a test in `test/csv.test.ts`.
3. Open a PR. Never commit a real statement.
