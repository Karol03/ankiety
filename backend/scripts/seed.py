from __future__ import annotations

import json
import os
import sys
import uuid
from datetime import datetime, timezone

sys.path.insert(0, "backend")

from app.auth.service import hash_password
from app.db.connection import initialize_database, transaction

ADMIN_IDENTIFIER = "admin@centrum-koordynacji.pl"
LEGACY_ADMIN_IDENTIFIER = "admin@example.test"


def main() -> None:
    admin_password = os.getenv("ADMIN_PASS")
    if not admin_password:
        raise SystemExit("ADMIN_PASS must be set in the environment.")

    initialize_database()
    now = datetime.now(timezone.utc).isoformat()
    with transaction(immediate=True) as db:
        db.execute(
            """UPDATE accounts
               SET identifier = ?
               WHERE identifier = ?
                 AND NOT EXISTS (
                   SELECT 1 FROM accounts WHERE identifier = ?
                 )""",
            (ADMIN_IDENTIFIER, LEGACY_ADMIN_IDENTIFIER, ADMIN_IDENTIFIER),
        )
        admin_id = str(uuid.uuid4())
        db.execute(
            """INSERT INTO accounts
               (id, identifier, password_hash, role, created_at)
               VALUES (?, ?, ?, 'administrator', ?)
               ON CONFLICT(identifier) DO UPDATE SET
                 password_hash = excluded.password_hash,
                 role = excluded.role""",
            (admin_id, ADMIN_IDENTIFIER, hash_password(admin_password), now),
        )
        for position, title in enumerate(("About you", "Preferences", "Complete"), start=1):
            page_id = f"page-{position}"
            db.execute(
                """INSERT OR IGNORE INTO survey_pages (id, position, title, revision)
                   VALUES (?, ?, ?, 1)""",
                (page_id, position, title),
            )
        db.execute(
            """INSERT OR IGNORE INTO survey_questions
               (id, page_id, position, prompt, response_format, required, revision)
               VALUES ('question-name', 'page-1', 1, 'What is your name?', ?, 1, 1)""",
            (json.dumps({"kind": "text"}),),
        )
        db.execute(
            """INSERT OR IGNORE INTO survey_questions
               (id, page_id, position, prompt, response_format, required, revision)
               VALUES ('question-frequency', 'page-2', 1, 'How often do you use surveys?', ?, 1, 1)""",
            (json.dumps({"kind": "text"}),),
        )
    print(f"Seeded {ADMIN_IDENTIFIER} with password from ADMIN_PASS.")


if __name__ == "__main__":
    main()
