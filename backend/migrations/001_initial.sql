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

CREATE TABLE IF NOT EXISTS statistics_configurations (
  id TEXT PRIMARY KEY,
  event_key TEXT NOT NULL UNIQUE,
  selected_question_ids TEXT NOT NULL,
  compilation_rules TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  revision INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS statistics_snapshots (
  id TEXT PRIMARY KEY,
  configuration_id TEXT NOT NULL REFERENCES statistics_configurations(id),
  dataset_as_of TEXT NOT NULL,
  extracted_at TEXT NOT NULL,
  invited_count INTEGER NOT NULL,
  submission_count INTEGER NOT NULL,
  completed_count INTEGER NOT NULL,
  incomplete_count INTEGER NOT NULL,
  completion_rate REAL,
  state TEXT NOT NULL CHECK (state IN ('ready', 'empty', 'unavailable', 'failed')),
  headline_json TEXT NOT NULL,
  question_summaries_json TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS presentation_jobs (
  id TEXT PRIMARY KEY,
  snapshot_id TEXT NOT NULL REFERENCES statistics_snapshots(id),
  state TEXT NOT NULL CHECK (state IN ('queued', 'generating', 'ready', 'failed')),
  model TEXT,
  created_at TEXT NOT NULL,
  completed_at TEXT,
  error_code TEXT,
  error_message TEXT
);

CREATE TABLE IF NOT EXISTS registration_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  enabled INTEGER NOT NULL DEFAULT 1 CHECK (enabled IN (0, 1)),
  open_until TEXT,
  updated_at TEXT NOT NULL
);

INSERT OR IGNORE INTO registration_settings (id, enabled, open_until, updated_at)
VALUES (1, 1, NULL, strftime('%Y-%m-%dT%H:%M:%f+00:00', 'now'));

CREATE TABLE IF NOT EXISTS response_scripts (
  response_id TEXT PRIMARY KEY REFERENCES response_snapshots(id) ON DELETE CASCADE,
  content TEXT NOT NULL CHECK (length(content) BETWEEN 1 AND 5000),
  updated_at TEXT NOT NULL
);
