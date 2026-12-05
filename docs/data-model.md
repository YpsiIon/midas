# Data model

See [`schema/schema.sql`](../schema/schema.sql) for the full D1 schema.

```mermaid
erDiagram
    ACCOUNTS ||--o{ TRANSACTIONS : has
    ACCOUNTS ||--o| INVESTMENTS : may_have
    INVESTMENTS ||--o{ INVESTMENT_BREAKDOWN : split_into
    ACCOUNTS ||--o{ HUCHAS : holds
    APP_SETTINGS ||--|| CATEGORIES : defines

    TRANSACTIONS {
      int id
      date date
      text account
      int amount_cents
      text category
      text subcategory
      text merchant
      text comment
      int exclude_from_month
      datetime created_at
    }
    INVESTMENTS {
      text account
      int invested_self_cents
      int current_value_cents
      int pending_cash_cents
      datetime value_updated_at
    }
    HUCHAS {
      int id
      text name
      int balance_cents
      int monthly_cents
    }
```

UI-only fields (`bg_color`, `text_color`, `color`, `sort_order`) exist in settings but are never exposed to external consumers.
