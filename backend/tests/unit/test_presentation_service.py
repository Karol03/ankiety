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


def test_admin_guidance_is_added_to_model_instructions():
    from app.services.openai_service import BASE_INSTRUCTIONS, build_instructions

    assert build_instructions(None) == BASE_INSTRUCTIONS
    assert build_instructions({"instructions": "  "}) == BASE_INSTRUCTIONS
    guided = build_instructions({"instructions": "Skup się na ocenie menu."})
    assert guided.startswith(BASE_INSTRUCTIONS) and guided.endswith("Skup się na ocenie menu.")


def test_text_answers_reach_the_model_only_when_allowed():
    from app.services.openai_service import build_payload

    snapshot = {
        "headline": {},
        "question_summaries": [
            {"question_id": "t", "prompt": "Uwagi", "kind": "text", "response_count": 2, "missing_count": 0,
             "responses": ["Super", "Za głośno"], "text": {"count": 2}},
        ],
    }
    hidden = build_payload(snapshot, {"include_text_answers": False})["questions"][0]
    assert "text_answers" not in hidden and hidden["text_answer_count"] == 2
    shown = build_payload(snapshot, {"include_text_answers": True})["questions"][0]
    assert shown["text_answers"] == ["Super", "Za głośno"]


def test_pdf_renders_model_sections_and_optional_raw_data_appendix():
    snapshot = {
        "headline": {"invited_count": 1, "submission_count": 1, "completed_count": 1, "completion_rate": 1},
        "extracted_at": "2026-01-01",
        "question_summaries": [
            {"question_id": "q1", "question_revision": 1, "prompt": "Ocena", "kind": "scale",
             "response_count": 1, "missing_count": 0, "distribution": {"1": 0, "2": 1}},
        ],
    }
    narrative = {
        "title": "Raport", "introduction": "Wstęp.\n\nDrugi akapit.",
        "sections": [{"heading": "Atmosfera", "body": "Goście <b>docenili</b> wieczór."}],
        "observations": ["Wniosek"],
    }
    with_data = render_html(snapshot, narrative, include_raw_data=True)
    assert "<h2>Atmosfera</h2>" in with_data and "&lt;b&gt;docenili&lt;/b&gt;" in with_data
    assert "<p>Wstęp.</p><p>Drugi akapit.</p>" in with_data
    assert "Dane szczegółowe" in with_data and "Ocena" in with_data
    without = render_html(snapshot, narrative, include_raw_data=False)
    assert "Dane szczegółowe" not in without and "Ocena" not in without
