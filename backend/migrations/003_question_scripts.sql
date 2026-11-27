-- Scripts belong to questions now: each answer to a question with a script
-- runs it once, and the outcome is kept per answer.
DROP TABLE IF EXISTS response_scripts;

ALTER TABLE survey_questions ADD COLUMN script TEXT;

CREATE TABLE IF NOT EXISTS script_runs (
  response_id TEXT PRIMARY KEY REFERENCES response_snapshots(id) ON DELETE CASCADE,
  question_id TEXT NOT NULL REFERENCES survey_questions(id),
  status TEXT NOT NULL CHECK (status IN ('running', 'succeeded', 'failed', 'timed_out')),
  output TEXT NOT NULL DEFAULT '',
  error TEXT NOT NULL DEFAULT '',
  started_at TEXT NOT NULL,
  finished_at TEXT
);
