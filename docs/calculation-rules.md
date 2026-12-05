# Calculation rules

These rules are applied identically in the web app and in any read-only consumer (such as `victor-mcp`), so totals never depend on who computes them.

| Concept | Rule |
|---|---|
| Sign | Negative = money out, positive = money in. No exceptions. |
| Income | Transactions in category `Income`. |
| Consumption | **Net** sum per category (outflows minus inflows) for every category except `Income`, `Savings` and `Investment`. |
| Refunds and shared bills | Recorded as a **positive amount in the original expense category**, never as income. A refund cancels the expense; a friend paying you back leaves only your share. |
| Internal transfers | `Savings` and `Investment` are neither income nor consumption. Reported as "contributions", summing only the negative leg so unlinked transfers are not double counted. |
| Savings jars | Money set aside inside an account. Transfers into a jar are recorded on the account with category `Savings`, so the account balance already excludes them and the jar is added separately. |
| Net worth | Account balances (including negative ones) + jars + `current_value_cents` of each investment + `pending_cash_cents`. |
| Monthly savings | Income − consumption. |
| One-off expenses | `exclude_from_month = 1` removes a transaction from averages and KPIs, but it is still reported on its own line and counts in the real monthly balance. |
| Balances | Only the current balance is reliable; history is not reconstructed. |
| Investment drift | The sum of `Investment` transactions per account is shown next to `invested_self_cents` to detect desync. |
| Currency | Euros everywhere. |
| Loans to people | Category `Loan`. Money lent is an asset in net worth; repayments are internal movements, not income. |
