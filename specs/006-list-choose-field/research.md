# Research: List-Choose Field

## Decision 1: Add a distinct response-format kind

**Decision**: Represent the field as `{ "kind": "list-choose", "options": [...] }`
in the existing discriminated response-format union.

**Rationale**: The field is a durable administrator-selectable format with different
participant presentation and filtering behavior. Adding it explicitly keeps the
contract self-describing and avoids coupling the existing `choice` format to a
presentation-only flag.

**Alternatives considered**:

- Reuse `choice` with a `presentation: "searchable-list"` property. This reduces the
  number of format kinds but expands the meaning of `choice` and makes statistics and
  UI branching less explicit.
- Store a separate list-field entity. This is unnecessary for the current text-label
  requirement and would add migrations and synchronization complexity.

## Decision 2: Reuse the existing required flag for skip behavior

**Decision**: `required: false` makes the list question skippable; `required: true`
continues to block submission without a selection.

**Rationale**: The question contract, administrator editor, frontend required checks,
and backend submission service already model and enforce this behavior. No new
question-level setting or persistence field is needed.

**Alternatives considered**:

- Add a separate `allow_skip` property. This duplicates the existing contract and
  creates contradictory states.

## Decision 3: Filter locally with a bounded scrollable list

**Decision**: Render a text input above the options and filter the configured labels
locally as the user types. Render the result set in a fixed-height or max-height
scrollable container. The selected option is represented by one native radio control
per visible option, with the selected value stored through the existing answer map.

**Rationale**: Local filtering is sufficient for the configured list sizes, avoids
per-keystroke network requests, supports keyboard semantics through native controls,
and keeps the page compact for 100 or more options. The search query is transient UI
state and must never be submitted as the response.

**Alternatives considered**:

- A native `<select>` is compact but does not provide an always-visible quick-search
  field or a consistent large-list browsing surface.
- Virtualized rendering adds dependency and complexity not justified by the current
  scale; a bounded scroll region satisfies the requirement.

## Decision 4: Normalize and validate options at the contract boundary

**Decision**: Trim labels for validation and storage, reject blank labels, and reject
duplicates using case-insensitive comparison after trimming. Preserve the administrator's
validated order and return actionable validation errors.

**Rationale**: This prevents ambiguous selections and matches the edge cases in the
specification. Server-side validation remains authoritative even when the admin UI
provides immediate feedback.

## Decision 5: Keep response values and statistics compatible

**Decision**: Persist one selected option label as the existing JSON-encoded response
value, allow null/omission for optional unanswered questions, validate submitted labels
against the configured list, and summarize `list-choose` with the existing choice-style
distribution.

**Rationale**: No database migration or answer-payload change is required. Statistics
must explicitly include all configured options, including zero-count options, so the new
format behaves like existing choice questions.

