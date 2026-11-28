from __future__ import annotations

import json
import os
from typing import Any

from dotenv import load_dotenv

load_dotenv("/opt/.env", override=False)


class PresentationGenerationError(RuntimeError):
    pass


OPENAI_NOT_CONFIGURED = "Klucz OPENAI_API_KEY nie jest skonfigurowany do generowania prezentacji"
OPENAI_UNAVAILABLE = "Dostawca prezentacji jest tymczasowo niedostępny. Spróbuj ponownie później"
OPENAI_INVALID_CONTENT = "Dostawca prezentacji zwrócił nieprawidłową treść"
OPENAI_INCOMPLETE_CONTENT = "Dostawca prezentacji zwrócił niekompletną treść"


# Text answers sent to the model (only when the administrator allows it).
MAX_TEXT_ANSWERS_PER_QUESTION = 200
MAX_TEXT_ANSWER_LENGTH = 1000

BASE_INSTRUCTIONS = (
    "You write a report about a private dinner event, based on anonymous survey results. "
    "Write the entire response in Polish. Do not just restate the numbers: interpret them - "
    "what stands out, what the answers say about the guests and the evening, how questions "
    "relate to each other, and what the organisers could take from it. Base every claim on "
    "the supplied data; never invent values or quote numbers that are not in it. Never "
    "identify or speculate about individual participants. Return only the requested JSON: "
    "a title, an introduction, report sections (each with a heading and a body of one or more "
    "paragraphs separated by blank lines) and short key takeaways."
)


def build_instructions(settings: dict[str, Any] | None) -> str:
    guidance = (settings or {}).get("instructions", "").strip()
    if not guidance:
        return BASE_INSTRUCTIONS
    return (
        BASE_INSTRUCTIONS
        + "\n\nThe organiser's guidance for this report follows. Follow it for focus, structure, "
        "tone and length, as long as it does not require inventing data or identifying people:\n"
        + guidance
    )


def build_payload(snapshot: dict[str, Any], settings: dict[str, Any] | None) -> dict[str, Any]:
    include_text = bool((settings or {}).get("include_text_answers"))
    questions = []
    for item in snapshot["question_summaries"]:
        question = {
            "question_id": item["question_id"],
            "prompt": item["prompt"],
            "kind": item["kind"],
            "response_count": item["response_count"],
            "missing_count": item["missing_count"],
            "distribution": item.get("distribution"),
            "number_values": item.get("values") if item["kind"] == "number" else None,
        }
        if item["kind"] == "text":
            question["text_answer_count"] = (item.get("text") or {}).get("count", item["response_count"])
            if include_text:
                question["text_answers"] = [
                    str(answer)[:MAX_TEXT_ANSWER_LENGTH]
                    for answer in (item.get("responses") or [])[:MAX_TEXT_ANSWERS_PER_QUESTION]
                ]
        questions.append(question)
    return {"headline": snapshot["headline"], "questions": questions}


def generate_narrative(snapshot: dict[str, Any], settings: dict[str, Any] | None = None) -> dict[str, Any]:
    api_key = os.getenv("OPENAI_API_KEY", "").strip()
    if not api_key:
        raise RuntimeError(OPENAI_NOT_CONFIGURED)
    try:
        from openai import APIConnectionError, APIError, APITimeoutError, OpenAI, RateLimitError
    except ImportError as exc:
        raise PresentationGenerationError("Klient OpenAI jest niedostępny") from exc

    schema = {
        "type": "object",
        "properties": {
            "title": {"type": "string"},
            "introduction": {"type": "string"},
            "sections": {
                "type": "array",
                "items": {
                    "type": "object",
                    "properties": {"heading": {"type": "string"}, "body": {"type": "string"}},
                    "required": ["heading", "body"],
                    "additionalProperties": False,
                },
            },
            "observations": {"type": "array", "items": {"type": "string"}},
        },
        "required": ["title", "introduction", "sections", "observations"],
        "additionalProperties": False,
    }
    payload = build_payload(snapshot, settings)
    client = OpenAI(api_key=api_key, timeout=30.0, max_retries=1)
    try:
        response = client.responses.create(
            model=os.getenv("OPENAI_MODEL", "gpt-4o-mini"),
            store=False,
            instructions=build_instructions(settings),
            input=json.dumps(payload, ensure_ascii=False),
            text={"format": {"type": "json_schema", "name": "statistics_narrative", "schema": schema, "strict": True}},
        )
    except (APIConnectionError, APIError, APITimeoutError, RateLimitError, TimeoutError, OSError) as exc:
        raise PresentationGenerationError(OPENAI_UNAVAILABLE) from exc
    output = getattr(response, "output_text", "")
    try:
        narrative = json.loads(output)
    except (TypeError, json.JSONDecodeError) as exc:
        raise PresentationGenerationError(OPENAI_INVALID_CONTENT) from exc
    if not isinstance(narrative, dict) or not isinstance(narrative.get("observations"), list):
        raise PresentationGenerationError(OPENAI_INCOMPLETE_CONTENT)
    return narrative
