-- A page submission whose answer to some question was cleared by an
-- administrator is "reopened": the participant is asked the missing
-- questions of that page again.
ALTER TABLE page_submissions ADD COLUMN reopened_at TEXT;

-- Removed participants used to be kept as disabled accounts, which kept
-- their e-mail address taken. Delete them for good so it can be reused.
DELETE FROM script_runs WHERE response_id IN (
  SELECT rs.id FROM response_snapshots rs
  JOIN page_submissions ps ON ps.id = rs.submission_id
  JOIN accounts a ON a.id = ps.participant_id
  WHERE a.role = 'participant' AND a.disabled_at IS NOT NULL
);
DELETE FROM response_snapshots WHERE submission_id IN (
  SELECT ps.id FROM page_submissions ps
  JOIN accounts a ON a.id = ps.participant_id
  WHERE a.role = 'participant' AND a.disabled_at IS NOT NULL
);
DELETE FROM page_submissions WHERE participant_id IN (
  SELECT id FROM accounts WHERE role = 'participant' AND disabled_at IS NOT NULL
);
DELETE FROM sessions WHERE account_id IN (
  SELECT id FROM accounts WHERE role = 'participant' AND disabled_at IS NOT NULL
);
DELETE FROM accounts WHERE role = 'participant' AND disabled_at IS NOT NULL;
