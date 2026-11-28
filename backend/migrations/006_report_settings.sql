-- How the PDF report is written: the administrator's guidance for the model
-- and what data it may see / the PDF may contain.
CREATE TABLE IF NOT EXISTS report_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  instructions TEXT NOT NULL DEFAULT '',
  include_text_answers INTEGER NOT NULL DEFAULT 0 CHECK (include_text_answers IN (0, 1)),
  include_raw_data INTEGER NOT NULL DEFAULT 1 CHECK (include_raw_data IN (0, 1)),
  updated_at TEXT
);

INSERT OR IGNORE INTO report_settings (id) VALUES (1);
