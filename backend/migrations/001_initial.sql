CREATE TABLE IF NOT EXISTS accounts (
  id TEXT PRIMARY KEY,
  identifier TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('participant', 'administrator')),
  created_at TEXT NOT NULL,
  disabled_at TEXT
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL REFERENCES accounts(id),
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  revoked_at TEXT,
  csrf_token TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS survey_pages (
  id TEXT PRIMARY KEY,
  position INTEGER NOT NULL UNIQUE CHECK (position > 0),
  title TEXT NOT NULL,
  revision INTEGER NOT NULL DEFAULT 1,
  active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS survey_questions (
  id TEXT PRIMARY KEY,
  page_id TEXT NOT NULL REFERENCES survey_pages(id),
  position INTEGER NOT NULL CHECK (position > 0),
  prompt TEXT NOT NULL,
  response_format TEXT NOT NULL,
  required INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1,
  revision INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS page_submissions (
  id TEXT PRIMARY KEY,
  participant_id TEXT NOT NULL REFERENCES accounts(id),
  page_id TEXT NOT NULL REFERENCES survey_pages(id),
  page_revision INTEGER NOT NULL,
  idempotency_key TEXT NOT NULL,
  payload_hash TEXT NOT NULL,
  submitted_at TEXT NOT NULL,
  UNIQUE(participant_id, page_id),
  UNIQUE(participant_id, idempotency_key)
);

CREATE TABLE IF NOT EXISTS response_snapshots (
  id TEXT PRIMARY KEY,
  submission_id TEXT NOT NULL REFERENCES page_submissions(id),
  question_id TEXT NOT NULL REFERENCES survey_questions(id),
  question_revision INTEGER NOT NULL,
  prompt_snapshot TEXT NOT NULL,
  response_value TEXT NOT NULL
);
