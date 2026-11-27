# Feature Specification: Meaningful Survey Fields

**Feature Branch**: `012-meaningful-fields`

**Created**: 2026-11-27

**Status**: Draft

**Input**: User description: "Meaningfull fields, with good responses and validation rules"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Configure meaningful questions (Priority: P1)

As an administrator, I want to choose an appropriate response format and validation rules for each survey question so that participants receive clear, relevant fields instead of generic inputs.

**Why this priority**: Correct question configuration is the foundation for collecting useful, comparable answers.

**Independent Test**: Create one question of each supported response type, configure its rules, save it, and reopen it to confirm that the question meaning and constraints are preserved.

**Acceptance Scenarios**:

1. **Given** an administrator is creating a question, **when** they select a response format, **then** the form shows only the settings relevant to that format and labels each setting clearly.
2. **Given** an administrator configures a text question, **when** they set a character limit and required status, **then** the saved question retains those rules.
3. **Given** an administrator configures a numeric question, **when** they provide minimum, maximum, and optional unit values, **then** the question accepts the configuration only when the bounds and units are valid.
4. **Given** an administrator configures a choice, list, or scale question, **when** they provide options or bounds, **then** empty, duplicate, contradictory, or otherwise invalid settings are rejected with actionable feedback.

---

### User Story 2 - Answer questions with guided controls (Priority: P1)

As a participant, I want each question to use a response control suited to its meaning so that I can understand what kind of answer is expected and provide it accurately.

**Why this priority**: Participants need immediate guidance to provide usable answers without guessing about format, units, or allowed values.

**Independent Test**: Open a survey containing text, number, choice, list, and scale questions, answer validly and invalidly, and verify that each control and constraint behaves as described.

**Acceptance Scenarios**:

1. **Given** a participant opens a text question, **when** the field is displayed, **then** it communicates the expected text input and enforces the configured character limit.
2. **Given** a participant opens a numeric question with bounds or units, **when** they enter a value, **then** the field displays the applicable unit choices and identifies values outside the allowed range.
3. **Given** a participant opens a choice or list question, **when** they select an answer, **then** only configured options can be submitted and list options remain searchable when the list is long.
4. **Given** a participant opens a scale question, **when** they choose a value, **then** the configured inclusive endpoints and endpoint labels are visible.
5. **Given** a required question is unanswered or invalid, **when** the participant attempts to continue, **then** submission is blocked and the message identifies the question and correction needed.

---

### User Story 3 - Preserve reliable response data (Priority: P2)

As an administrator, I want submitted answers to follow the configured rules consistently so that collected responses can be compared, summarized, and used in statistics without ambiguous values.

**Why this priority**: Consistent data is necessary for trustworthy review and reporting after participants submit their answers.

**Independent Test**: Submit valid and invalid payloads for configured questions, retry an identical submission, and inspect the resulting stored or displayed responses and feedback.

**Acceptance Scenarios**:

1. **Given** a participant submits a valid answer, **when** the page is accepted, **then** the recorded value retains the intended type and unit without silently changing the participant's answer.
2. **Given** a participant submits a value that violates a question rule, **when** the request is processed, **then** the response is rejected with a clear validation message and no invalid answer is accepted.
3. **Given** the same page submission is retried with the same request identity and payload, **when** it is processed, **then** the result remains idempotent and does not create a duplicate response.
4. **Given** an administrator reviews configured responses, **when** values are summarized, **then** units, missing values, and response counts remain distinguishable.

---

### Edge Cases

- A required text answer contains only whitespace.
- A text answer is exactly at the configured character limit, or one character beyond it.
- A numeric value equals the minimum or maximum boundary, is just outside a boundary, or is not finite.
- A numeric question has no unit, one unit, or multiple units; configured units contain whitespace, duplicates, or excessive length.
- A choice or list question has no options, blank options, duplicate options differing only by letter case, or a very long option label.
- A scale has equal, reversed, or otherwise invalid endpoints, or labels are omitted.
- A participant changes the selected unit after entering a value.
- Authored question text, option text, names, identifiers, and answers use another language and must remain unchanged.
- A partially invalid page must not be accepted as a successful submission.
- A stale question revision or repeated submission must produce an explicit, recoverable result without corrupting existing responses.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Administrators MUST be able to select a response format that matches the intended answer: text, number, choice, searchable list, or bounded scale.
- **FR-002**: Text questions MUST support a positive character limit and MUST reject answers that exceed it or contain no meaningful content when an answer is required.
- **FR-003**: Numeric questions MUST support optional inclusive minimum and maximum bounds and MUST reject contradictory bounds, non-finite values, and values outside the configured range.
- **FR-004**: Numeric questions MUST support zero, one, or multiple named units; unit names MUST be non-blank, unique without case differences, and within the supported length and quantity limits.
- **FR-005**: Choice and searchable-list questions MUST require valid, non-blank, non-duplicate options and MUST accept only configured options.
- **FR-006**: Scale questions MUST define a valid inclusive range and MAY define labels for both endpoints; values outside the range MUST be rejected.
- **FR-007**: The participant interface MUST present controls, labels, units, options, boundaries, and correction guidance appropriate to the configured response format.
- **FR-008**: Required questions MUST prevent progression until a meaningful valid answer is supplied, and the feedback MUST identify the question and required correction.
- **FR-009**: Validation rules MUST be enforced consistently when answers are submitted, regardless of whether the answer originated from the visible participant control or a direct request.
- **FR-010**: Accepted responses MUST preserve their intended value type, selected unit, question revision, and authored content without silent coercion or translation.
- **FR-011**: Repeated page submissions with the same request identity and payload MUST remain idempotent and MUST NOT create duplicate responses.
- **FR-012**: The feature MUST preserve existing authentication, authorization, page navigation, response status, and machine-readable error contracts except where new field validation requires an additional documented rule.
- **FR-013**: Validation and configuration feedback MUST be clear, actionable, and presented in the application's Polish interface while preserving administrator- and participant-authored text exactly.

### Key Entities

- **Survey Question**: A prompt with a position, required flag, revision, and response format configuration.
- **Response Format**: The rules describing an answer type, including text limits, numeric bounds and units, options, or scale endpoints.
- **Configured Option**: A participant-selectable value belonging to a choice or searchable-list question.
- **Submitted Response**: A participant answer associated with a question revision and, when applicable, a selected unit.
- **Page Submission**: A group of responses submitted together with a request identity and page revision.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Administrators can configure and save at least one valid question for every supported response format without encountering an unexplained validation error.
- **SC-002**: In scripted participant checks, 100% of invalid examples for required, text-length, numeric-bound, unit, option, and scale rules are blocked with guidance identifying the correction.
- **SC-003**: At least 95% of representative participants can answer a mixed-format survey correctly on their first attempt without asking what type of response is expected.
- **SC-004**: At least 99% of accepted answers in representative test submissions retain the configured value type and unit, with no silent coercion or loss of authored content.
- **SC-005**: Replaying the same page submission 100 times with the same request identity creates no duplicate accepted response.
- **SC-006**: A review of the configured question and participant answer flows finds no primary action blocked by unclear labels, clipped guidance, or overlapping validation feedback at supported mobile and desktop sizes.

## Assumptions

- The existing survey question formats are the required initial format set; introducing a new format is out of scope.
- The existing administrator and participant roles remain unchanged.
- Existing page, question, revision, and idempotency concepts are reused rather than replaced.
- Inclusive numeric and scale boundaries are the default because they are predictable for participants.
- Administrator-authored prompts, labels, options, units, and endpoint descriptions are data and are not automatically translated.
- Validation messages use the application's existing Polish interface language.
- Representative usability checks use at least one mobile-width and one desktop-width scenario.
