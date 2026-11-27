ALTER TABLE accounts ADD COLUMN name TEXT;
ALTER TABLE accounts ADD COLUMN name_normalized TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_accounts_name_normalized
  ON accounts(name_normalized) WHERE name_normalized IS NOT NULL;
