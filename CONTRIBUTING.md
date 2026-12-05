# Contributing

Thanks for helping. M.I.D.A.S. handles people's financial data, so a few rules matter more than usual.

## Never commit real financial data

Fixtures, screenshots, issues and logs must use **invented** data. If you share a statement to report a parsing bug, replace every name, amount, reference and account number first, keeping the structure intact.

## Development

```bash
git clone https://github.com/YpsiIon/midas && cd midas
npm test                                   # Node 22.18+, no dependencies
node scripts/import-preview.ts test/fixtures/demo-es.csv
```

## Good first contributions

- A CSV profile + anonymized fixture for your bank
- Category rules for common merchants in your country
- Translations of the docs

Look for issues labelled [`good first issue`](https://github.com/YpsiIon/midas/labels/good%20first%20issue).

## Pull requests

- One topic per PR, with tests.
- Amounts are integer cents. No floats.
- Parsers skip bad lines with a warning; they never throw on a single bad row.
