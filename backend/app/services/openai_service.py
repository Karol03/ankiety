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


def generate_narrative(snapshot: dict[str, Any]) -> dict[str, Any]:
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
            "observations": {"type": "array", "items": {"type": "string"}},
        },
        "required": ["title", "introduction", "observations"],
        "additionalProperties": False,
    }
    payload = {
        "headline": snapshot["headline"],
        "questions": [
            {
                "question_id": item["question_id"],
                "prompt": item["prompt"],
                "kind": item["kind"],
                "response_count": item["response_count"],
                "missing_count": item["missing_count"],
                "distribution": item.get("distribution"),
                "number_values": item.get("values") if item["kind"] == "number" else None,
                "text": item.get("text"),
            }
            for item in snapshot["question_summaries"]
        ],
    }
    client = OpenAI(api_key=api_key, timeout=30.0, max_retries=1)
    try:
        response = client.responses.create(
            model=os.getenv("OPENAI_MODEL", "gpt-4o-mini"),
            store=False,
            instructions=(
                "Write the entire response in Polish. Write a concise, serious fine-dining editorial summary of the supplied "
                "aggregate survey statistics. Never invent or recalculate values. Do not "
                "mention participants by identity. Return only the requested JSON."
            ),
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
