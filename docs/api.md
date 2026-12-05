# HTTP API

All routes live under `/api/*` and require a valid Cloudflare Access JWT. Amounts are integer cents, dates are ISO `YYYY-MM-DD`.

| Method | Route | Purpose |
|---|---|---|
| `GET` | `/api/state` | Full state: accounts, transactions, investments, jars, settings |
| `POST` | `/api/transactions` | Create a transaction |
| `PUT` | `/api/transactions/:id` | Edit a transaction |
| `DELETE` | `/api/transactions/:id` | Delete a transaction |
| `PUT` | `/api/balances` | Set the current balance of an account |
| `PUT` | `/api/investments/:account` | Update invested amount / current value |
| `PUT` | `/api/huchas/:id` | Update a savings jar |
| `PUT` | `/api/settings` | Categories, subcategories, colors |
| `POST` | `/api/intake` | Apple Pay Shortcut endpoint (service token, separate AUD) |

## `POST /api/intake`

Called by the iOS Shortcut. Uses its own Access application, so its JWT audience differs from the web app's.

```json
{
  "amount": "12,40 €",
  "merchant": "Corner Bakery",
  "card": "Main card",
  "date": "2026-01-15T09:12:00+01:00"
}
```

The Worker parses the localized amount, makes it negative (it is a payment), maps the card to an account, guesses the category from merchant rules and returns `201` with the created row.

## `GET /api/state` (shape)

```json
{
  "accounts": [{ "id": "checking", "name": "Checking", "balance_cents": 184250 }],
  "transactions": [{ "id": 1, "date": "2026-01-15", "account": "checking", "amount_cents": -1240, "category": "Food", "subcategory": "Bakery", "merchant": "Corner Bakery", "comment": null, "exclude_from_month": 0 }],
  "investments": [{ "account": "broker", "invested_self_cents": 500000, "current_value_cents": 541230, "pending_cash_cents": 0 }],
  "huchas": [{ "id": 1, "name": "Emergency fund", "balance_cents": 300000, "monthly_cents": 10000 }],
  "settings": { "categories": { "Food": ["Groceries", "Bakery"] } }
}
```
