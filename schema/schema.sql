-- M.I.D.A.S. D1 schema
-- All amounts are integer cents. Dates are ISO strings.

CREATE TABLE IF NOT EXISTS accounts (
  id            TEXT PRIMARY KEY,           -- e.g. 'checking', 'broker'
  name          TEXT NOT NULL,
  kind          TEXT NOT NULL CHECK (kind IN ('bank', 'broker', 'robo', 'cash')),
  sort_order    INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS initial_balances (
  account       TEXT PRIMARY KEY REFERENCES accounts(id),
  balance_cents INTEGER NOT NULL            -- overwritten, no history
);

CREATE TABLE IF NOT EXISTS transactions (
  id                 INTEGER PRIMARY KEY AUTOINCREMENT,
  date               TEXT NOT NULL,         -- YYYY-MM-DD
  account            TEXT NOT NULL REFERENCES accounts(id),
  amount_cents       INTEGER NOT NULL,      -- negative = out, positive = in
  category           TEXT NOT NULL,
  subcategory        TEXT,
  merchant           TEXT,
  comment            TEXT,
  exclude_from_month INTEGER NOT NULL DEFAULT 0,
  source             TEXT NOT NULL DEFAULT 'manual' CHECK (source IN ('manual', 'applepay', 'import')),
  created_at         TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_tx_date     ON transactions(date);
CREATE INDEX IF NOT EXISTS idx_tx_account  ON transactions(account);
CREATE INDEX IF NOT EXISTS idx_tx_category ON transactions(category);

CREATE TABLE IF NOT EXISTS investments (
  account              TEXT PRIMARY KEY REFERENCES accounts(id),
  invested_self_cents  INTEGER NOT NULL DEFAULT 0,
  current_value_cents  INTEGER NOT NULL DEFAULT 0,
  pending_cash_cents   INTEGER NOT NULL DEFAULT 0,
  value_updated_at     TEXT
);

CREATE TABLE IF NOT EXISTS investment_breakdown (
  id                  INTEGER PRIMARY KEY AUTOINCREMENT,
  account             TEXT NOT NULL REFERENCES investments(account),
  asset_name          TEXT NOT NULL,
  current_value_cents INTEGER NOT NULL
);

-- Planned: value history for performance over time
CREATE TABLE IF NOT EXISTS investment_snapshots (
  id                  INTEGER PRIMARY KEY AUTOINCREMENT,
  account             TEXT NOT NULL REFERENCES investments(account),
  date                TEXT NOT NULL,
  invested_self_cents INTEGER NOT NULL,
  current_value_cents INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS huchas (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT NOT NULL,
  account       TEXT REFERENCES accounts(id),
  balance_cents INTEGER NOT NULL DEFAULT 0,
  monthly_cents INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS app_settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL                       -- JSON
);
