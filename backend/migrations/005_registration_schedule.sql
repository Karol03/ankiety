-- Registration can be scheduled: it opens at open_from (NULL = immediately)
-- and closes at open_until (NULL = no end).
ALTER TABLE registration_settings ADD COLUMN open_from TEXT;
