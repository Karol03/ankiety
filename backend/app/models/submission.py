from dataclasses import dataclass


@dataclass(frozen=True)
class PageSubmission:
    id: str
    participant_id: str
    page_id: str
    page_revision: int
    idempotency_key: str
    submitted_at: str


@dataclass(frozen=True)
class ResponseSnapshot:
    id: str
    submission_id: str
    question_id: str
    question_revision: int
    prompt_snapshot: str
    response_value: str
