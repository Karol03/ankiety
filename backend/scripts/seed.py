from __future__ import annotations

import json
import sys
import uuid
from datetime import datetime, timezone

sys.path.insert(0, "backend")

from app.auth.service import hash_password
from app.db.connection import initialize_database, transaction


def main() -> None:
    initialize_database()
    now = datetime.now(timezone.utc).isoformat()
    with transaction(immediate=True) as db:
        admin_id = str(uuid.uuid4())
        db.execute(
            """INSERT OR IGNORE INTO accounts
               (id, identifier, password_hash, role, created_at)
               VALUES (?, 'admin@example.test', ?, 'administrator', ?)""",
            (admin_id, hash_password("Admin123!"), now),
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
    print("Seeded admin@example.test / Admin123!")


if __name__ == "__main__":
    main()
