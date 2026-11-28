"""Run the Python script attached to a question for each answer it receives.

The script is written by an administrator. It runs in a separate Python
process (so a crash or an endless loop cannot take the API down) with one
global variable, ``answer``: the participant's response exactly as it was
stored (``str`` for text/choice/list answers, ``int``/``float`` for numbers
and scales, ``{"value": ..., "unit": ...}`` for numbers with several units).
Whatever the script prints and any error it raises are kept per answer.
"""

from __future__ import annotations

import json
import os
import platform
import subprocess
import sys
from datetime import UTC, datetime
from importlib import metadata
from typing import Any

from app.db.connection import get_connection, transaction

MAX_SCRIPT_LENGTH = 5000
SCRIPT_TIMEOUT_SECONDS = float(os.getenv("QUESTION_SCRIPT_TIMEOUT_SECONDS", "10"))
MAX_CAPTURED_OUTPUT = 10000

# Third-party libraries installed for scripts (declared in pyproject.toml),
# shown to administrators next to the script editor.
SCRIPT_LIBRARIES = {
    "requests": "Zapytania HTTP (GET/POST, JSON, nagłówki)",
    "httpx": "Zapytania HTTP, także asynchroniczne",
}

# Reads {"script": ..., "answer": ...} from stdin and runs the script with
# ``answer`` as its only injected name.
_RUNNER = """
import json, sys
payload = json.loads(sys.stdin.read())
namespace = {"__name__": "__main__", "answer": payload["answer"]}
exec(compile(payload["script"], "<question script>", "exec"), namespace)
"""


def normalize_script(script: str | None) -> str | None:
    if script is None or not script.strip():
        return None
    if len(script) > MAX_SCRIPT_LENGTH:
        raise ValueError("Script must be at most 5,000 characters")
    try:
        compile(script, "<question script>", "exec")
    except SyntaxError as exc:
        raise ValueError(f"Script has a Python syntax error in line {exc.lineno}: {exc.msg}") from exc
    return script


def run_script(script: str, answer: Any) -> dict[str, str]:
    """Run one script for one answer and return its status, output and error."""
    try:
        completed = subprocess.run(
            # -E: ignore PYTHON* variables; -P: don't put the working directory
            # on sys.path. Unlike -I this keeps the same site-packages as the
            # backend, so the libraries in SCRIPT_LIBRARIES can be imported.
            [sys.executable, "-E", "-P", "-c", _RUNNER],
            input=json.dumps({"script": script, "answer": answer}),
            capture_output=True,
            text=True,
            encoding="utf-8",
            timeout=SCRIPT_TIMEOUT_SECONDS,
            env={**os.environ, "PYTHONIOENCODING": "utf-8"},
        )
    except subprocess.TimeoutExpired as exc:
        return {
            "status": "timed_out",
            "output": _clip(_text(exc.stdout)),
            "error": f"Script exceeded the {SCRIPT_TIMEOUT_SECONDS:g} s time limit",
        }
    return {
        "status": "succeeded" if completed.returncode == 0 else "failed",
        "output": _clip(completed.stdout),
        "error": _clip(completed.stderr),
    }


def run_scripts_for_submission(submission_id: str) -> None:
    """Run the scripts of every answered question in a submission once.

    Answers that already have a run (for example when a submission is
    replayed with the same idempotency key) are skipped.
    """
    started_at = datetime.now(UTC).isoformat()
    with transaction(immediate=True) as db:
        pending = db.execute(
            """SELECT rs.id AS response_id, rs.question_id, rs.response_value, q.script
               FROM response_snapshots rs
               JOIN survey_questions q ON q.id = rs.question_id
               LEFT JOIN script_runs sr ON sr.response_id = rs.id
               WHERE rs.submission_id = ? AND q.script IS NOT NULL AND sr.response_id IS NULL""",
            (submission_id,),
        ).fetchall()
        pending = [row for row in pending if json.loads(row["response_value"]) not in (None, "")]
        for row in pending:
            db.execute(
                """INSERT INTO script_runs (response_id, question_id, status, started_at)
                   VALUES (?, ?, 'running', ?)""",
                (row["response_id"], row["question_id"], started_at),
            )
    for row in pending:
        try:
            result = run_script(row["script"], json.loads(row["response_value"]))
        except Exception as exc:  # noqa: BLE001 - a failed run must not hide the others
            result = {"status": "failed", "output": "", "error": f"Could not start the script: {exc}"}
        with get_connection() as db:
            db.execute(
                """UPDATE script_runs SET status = ?, output = ?, error = ?, finished_at = ?
                   WHERE response_id = ?""",
                (result["status"], result["output"], result["error"], datetime.now(UTC).isoformat(), row["response_id"]),
            )


def _text(value: str | bytes | None) -> str:
    if value is None:
        return ""
    return value.decode("utf-8", "replace") if isinstance(value, bytes) else value


def _clip(value: str) -> str:
    return value if len(value) <= MAX_CAPTURED_OUTPUT else value[:MAX_CAPTURED_OUTPUT] + "\n… (output truncated)"


def script_environment() -> dict[str, Any]:
    """What a question script can use: Python version, the installed
    third-party libraries and the limits it runs under."""
    libraries = []
    for name, description in SCRIPT_LIBRARIES.items():
        try:
            version = metadata.version(name)
        except metadata.PackageNotFoundError:
            continue
        libraries.append({"name": name, "version": version, "description": description})
    return {
        "python_version": platform.python_version(),
        "libraries": libraries,
        "timeout_seconds": SCRIPT_TIMEOUT_SECONDS,
    }
