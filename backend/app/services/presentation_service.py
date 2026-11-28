from __future__ import annotations

import uuid
from collections import OrderedDict
from datetime import UTC, datetime

from app.db.connection import get_connection, transaction
from app.services.openai_service import PresentationGenerationError, generate_narrative
from app.services.pdf_service import render_pdf
from app.services.report_settings_service import get_settings as get_report_settings
from app.services.statistics_service import get_snapshot

_PRESENTATION_TTL_SECONDS = 15 * 60
_PRESENTATION_LIMIT = 32
_PRESENTATIONS: OrderedDict[str, tuple[bytes, str, float]] = OrderedDict()


def _now() -> str:
    return datetime.now(UTC).isoformat()


def _prune_presentations(now: float) -> None:
    expired = [
        job_id for job_id, (_, _, created_at) in _PRESENTATIONS.items()
        if now - created_at >= _PRESENTATION_TTL_SECONDS
    ]
    for job_id in expired:
        _PRESENTATIONS.pop(job_id, None)
    while len(_PRESENTATIONS) > _PRESENTATION_LIMIT:
        _PRESENTATIONS.popitem(last=False)


def create_presentation(snapshot_id: str) -> dict[str, str]:
    snapshot = get_snapshot(snapshot_id)
    if snapshot["state"] != "ready":
        raise ValueError("There is no available statistics data to export")
    job_id = str(uuid.uuid4())
    now = _now()
    with transaction(immediate=True) as db:
        db.execute(
            """INSERT INTO presentation_jobs
               (id, snapshot_id, state, created_at) VALUES (?, ?, 'generating', ?)""",
            (job_id, snapshot_id, now),
        )
    try:
        settings = get_report_settings()
        narrative = generate_narrative(snapshot, settings)
        pdf_bytes = render_pdf(snapshot, narrative, include_raw_data=settings["include_raw_data"])
        now_timestamp = datetime.now(UTC).timestamp()
        _prune_presentations(now_timestamp)
        _PRESENTATIONS[job_id] = (pdf_bytes, "statistics-presentation.pdf", now_timestamp)
        _PRESENTATIONS.move_to_end(job_id)
        with transaction(immediate=True) as db:
            db.execute(
                """UPDATE presentation_jobs SET state = 'ready', model = ?, completed_at = ?
                   WHERE id = ?""",
                ("configured", _now(), job_id),
            )
        return {"job_id": job_id, "state": "ready", "download_url": f"/api/admin/statistics/presentations/{job_id}.pdf"}
    except (PresentationGenerationError, RuntimeError, ValueError) as exc:
        with transaction(immediate=True) as db:
            db.execute(
                """UPDATE presentation_jobs SET state = 'failed', completed_at = ?,
                   error_code = 'presentation_failed', error_message = ? WHERE id = ?""",
                (_now(), str(exc), job_id),
            )
        raise


def get_presentation(job_id: str) -> tuple[bytes, str]:
    _prune_presentations(datetime.now(UTC).timestamp())
    if job_id in _PRESENTATIONS:
        content, filename, _ = _PRESENTATIONS[job_id]
        _PRESENTATIONS.move_to_end(job_id)
        return content, filename
    with get_connection() as db:
        row = db.execute(
            "SELECT state, error_message FROM presentation_jobs WHERE id = ?",
            (job_id,),
        ).fetchone()
    if not row:
        raise ValueError("Presentation does not exist")
    if row["state"] != "ready":
        raise ValueError(row["error_message"] or "Presentation is not available")
    raise ValueError("Presentation expired; generate a new export")
