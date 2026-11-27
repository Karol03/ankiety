import pytest

from app.services import presentation_service
from app.services.openai_service import generate_narrative
from app.services.pdf_service import render_html


def test_openai_generation_requires_server_key(monkeypatch):
    monkeypatch.delenv("OPENAI_API_KEY", raising=False)
    with pytest.raises(RuntimeError, match="OPENAI_API_KEY"):
        generate_narrative({"headline": {}, "question_summaries": []})


def test_pdf_html_escapes_report_content():
    html = render_html(
        {
            "headline": {"invited_count": 1, "submission_count": 1, "completed_count": 1, "completion_rate": 1},
            "extracted_at": "2026-01-01",
            "question_summaries": [
                {
                    "question_id": "q1",
                    "question_revision": 1,
                    "prompt": "<unsafe>",
                    "kind": "text",
                    "response_count": 1,
                    "missing_count": 0,
                    "text": {"count": 1},
                },
            ],
        },
        {"title": "Report", "introduction": "Summary", "observations": ["One observation"]},
    )
    assert "&lt;unsafe&gt;" in html
    assert "<unsafe>" not in html


def test_presentation_cache_is_bounded_and_expires(monkeypatch):
    presentation_service._PRESENTATIONS.clear()
    monkeypatch.setattr(presentation_service, "_PRESENTATION_LIMIT", 1)
    monkeypatch.setattr(presentation_service, "_PRESENTATION_TTL_SECONDS", 10)
    presentation_service._PRESENTATIONS["first"] = (b"one", "one.pdf", 0)
    presentation_service._PRESENTATIONS["second"] = (b"two", "two.pdf", 5)
    presentation_service._prune_presentations(5)
    assert list(presentation_service._PRESENTATIONS) == ["second"]
    presentation_service._prune_presentations(16)
    assert not presentation_service._PRESENTATIONS
