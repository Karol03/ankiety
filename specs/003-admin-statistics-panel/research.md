# Research: Admin Statistics Panel

## OpenAI integration boundary

**Decision**: Call the OpenAI Responses API only from an administrator-authorized
backend service. Send a minimized, aggregate-only payload and request bounded
structured output using a Pydantic schema. Set `store=false`, use an explicit
timeout, and allow one bounded retry for transient provider failures.

**Rationale**: The API key must never reach frontend code, browser payloads, logs,
or generated PDFs. Deterministic values, question identifiers, and chart data must
come from the backend; the model may provide editorial narrative and selected
insight references, but it must not calculate or invent metrics.

**Alternatives considered**:

- Deterministic templates only: strongest factual and privacy guarantees, but does
  not satisfy the requested OpenAI-generated presentation.
- Unstructured prose generation: rejected because output cannot be safely checked
  against trusted aggregates.
- Sending raw responses: rejected because it exposes participant content and makes
  prompt injection and privacy risk unnecessary.

## Secret loading and deployment

**Decision**: Read `OPENAI_API_KEY` from the process environment first, with the
deployment convention allowing `/opt/.env` to be loaded server-side. Compose must
explicitly inject the variable or mount a restricted env file readable by the
application user. Missing configuration produces an explicit export error, not a
successful fallback.

**Rationale**: The current Compose file does not pass arbitrary host variables, and
the container runs as UID 10001. The deployment contract must make the secret
available without copying it into the frontend build or repository.

## PDF generation

**Decision**: Render a trusted, server-side HTML template with WeasyPrint. Reuse the
existing visual tokens conceptually (warm ivory, forest green, muted brass, warm
stone, charcoal), use print CSS, and create charts as server-generated SVG/PNG.

**Rationale**: HTML/CSS provides the closest maintainable match to the website and
supports pagination, tables, headings, and editorial layout without executing React
or JavaScript. Templates must autoescape content and restrict resource loading to
approved local assets.

**Alternatives considered**:

- ReportLab: reliable Python-native PDF output, but requires recreating the visual
  system separately from CSS.
- Playwright/Chromium: closest browser rendering, but adds a large runtime and
  operational cost for the initial feature.

## Statistics consistency and privacy

**Decision**: Compute one immutable statistics snapshot per refresh/export request
from a defined dataset boundary. Group historical response snapshots by question and
question revision, define missing-answer denominators, distinguish complete and
incomplete submissions, and suppress or omit raw participant identifiers and
individual answers from the AI payload.

**Rationale**: Response snapshots preserve historical prompt and revision data.
Server-side aggregation makes panel and PDF values identical and prevents stale or
model-generated numbers from becoming authoritative.

## Scale response format

**Decision**: Add a `scale` response format with integer `min`, integer `max`, and
optional endpoint labels. Validate bounds and response values server-side.

**Rationale**: This supports a clear numeric scale while allowing editorial labels
without introducing a second choice-like format. Existing `text`, `number`, and
`choice` formats remain valid.
