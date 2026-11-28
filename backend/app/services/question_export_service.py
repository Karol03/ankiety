"""Export questions and their answers as Markdown files packed in a ZIP."""

from __future__ import annotations

import io
import json
import re
import unicodedata
import zipfile
from datetime import UTC, datetime
from typing import Any

from app.db.connection import get_connection

ANSWER_LIMIT = 20

KIND_LABELS = {
    "text": "Tekst",
    "number": "Liczba",
    "scale": "Skala",
    "choice": "Wybór",
    "list-choose": "Lista wyboru",
}


def _slug(text: str, limit: int = 40) -> str:
    ascii_text = unicodedata.normalize("NFKD", text.replace("ł", "l").replace("Ł", "L"))
    ascii_text = ascii_text.encode("ascii", "ignore").decode("ascii").lower()
    slug = re.sub(r"[^a-z0-9]+", "-", ascii_text).strip("-")
    return slug[:limit].rstrip("-") or "pytanie"


def _inline(value: Any) -> str:
    """One answer as a single Markdown line (newlines folded, list markers kept literal)."""
    return " ".join(str(value).split())


def _number(value: Any) -> str:
    return str(int(value)) if isinstance(value, float) and value.is_integer() else str(value)


def _format_answer(value: Any, response_format: dict[str, Any]) -> str | None:
    if value is None or (isinstance(value, str) and not value.strip()):
        return None
    if response_format.get("kind") == "number":
        if isinstance(value, dict):
            unit = value.get("unit")
            number = _number(value.get("value"))
            return f"{number} {unit}" if unit else number
        unit = response_format.get("unit")
        return f"{_number(value)} {unit}" if unit else _number(value)
    return _inline(value)


def _format_details(response_format: dict[str, Any]) -> list[str]:
    kind = response_format.get("kind")
    lines: list[str] = []
    if kind == "scale":
        lines.append(f"- **Zakres:** {response_format['min']}–{response_format['max']}")
        if response_format.get("min_label"):
            lines.append(f"- **Etykieta minimum:** {_inline(response_format['min_label'])}")
        if response_format.get("max_label"):
            lines.append(f"- **Etykieta maksimum:** {_inline(response_format['max_label'])}")
    elif kind == "number":
        units = response_format.get("units") or ([response_format["unit"]] if response_format.get("unit") else [])
        if units:
            lines.append(f"- **Jednostki:** {', '.join(units)}")
    elif kind == "text":
        lines.append(f"- **Limit znaków:** {response_format.get('max_length', 2000)}")
    return lines


def _markdown(index: int, question: dict[str, Any], answers: list[str]) -> str:
    response_format = question["response_format"]
    kind = response_format.get("kind")
    lines = [
        f"# {index}. {_inline(question['prompt'])}",
        "",
        f"- **Typ:** {KIND_LABELS.get(kind, kind)}",
        f"- **Wymagane:** {'tak' if question['required'] else 'nie'}",
        *_format_details(response_format),
        f"- **Liczba odpowiedzi:** {len(answers)}",
    ]
    if kind in {"choice", "list-choose"}:
        lines += ["", "## Opcje", ""]
        lines += [f"- {_inline(option)}" for option in response_format.get("options", [])]
    lines += ["", "## Odpowiedzi", ""]
    if not answers:
        lines.append("_Brak odpowiedzi._")
    else:
        lines += [f"{n}. {answer}" for n, answer in enumerate(answers[:ANSWER_LIMIT], start=1)]
        if len(answers) > ANSWER_LIMIT:
            lines += ["", f"_… i {len(answers) - ANSWER_LIMIT} kolejnych odpowiedzi (pokazano pierwsze {ANSWER_LIMIT})._"]
    if question.get("script"):
        lines += ["", "## Skrypt", "", "```python", question["script"].rstrip(), "```"]
    return "\n".join(lines) + "\n"


def build_export() -> tuple[bytes, str]:
    with get_connection() as db:
        questions = db.execute(
            """SELECT q.id, q.prompt, q.response_format, q.required, q.script
               FROM survey_questions q JOIN survey_pages p ON p.id = q.page_id
               WHERE q.active = 1
               ORDER BY p.position, q.position"""
        ).fetchall()
        rows = db.execute(
            """SELECT rs.question_id, rs.response_value
               FROM response_snapshots rs
               JOIN page_submissions ps ON ps.id = rs.submission_id
               JOIN accounts a ON a.id = ps.participant_id
               WHERE a.role = 'participant' AND a.disabled_at IS NULL
               ORDER BY ps.submitted_at, rs.rowid"""
        ).fetchall()

    parsed = [
        {**dict(q), "response_format": json.loads(q["response_format"]), "required": bool(q["required"])}
        for q in questions
    ]
    formats = {q["id"]: q["response_format"] for q in parsed}
    answers: dict[str, list[str]] = {q["id"]: [] for q in parsed}
    for row in rows:
        if row["question_id"] not in answers:
            continue
        try:
            value = json.loads(row["response_value"])
        except (TypeError, json.JSONDecodeError):
            continue
        formatted = _format_answer(value, formats[row["question_id"]])
        if formatted is not None:
            answers[row["question_id"]].append(formatted)

    width = max(2, len(str(len(parsed))))
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", zipfile.ZIP_DEFLATED) as archive:
        for index, question in enumerate(parsed, start=1):
            name = f"{index:0{width}d}-{_slug(question['prompt'])}.md"
            archive.writestr(name, _markdown(index, question, answers[question["id"]]))
    stamp = datetime.now(UTC).strftime("%Y-%m-%d")
    return buffer.getvalue(), f"pytania-{stamp}.zip"
