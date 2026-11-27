# Feature Specification: Numeric Field Unit and Range

**Feature Branch**: `009-numeric-unit-range`

**Created**: 2026-11-27

**Status**: Draft

**Input**: User description: "A numeric field can have a variable unit and range."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Configure Unit and Range (Priority: P1)

As an administrator creating a questionnaire, I want to set a unit (for example
kg, cm, years, %) and an allowed range (minimum and maximum) on each numeric
field, so that each numeric question fits what it measures.

**Why this priority**: Without configuration, no numeric question can express
its own unit or limits.

**Independent Test**: Create a numeric question with unit "kg", minimum 30 and
maximum 250, save it, and reopen it to confirm the values are preserved.

**Acceptance Scenarios**:

1. **Given** an administrator configuring a numeric question, **When** they
   enter a unit and a minimum and maximum, **Then** the values are saved with
   the question and shown again when it is reopened.
2. **Given** a minimum greater than the maximum, **When** the administrator
   saves, **Then** the interface explains the problem and does not save.
3. **Given** a numeric question with no unit or range entered, **When** it is
   saved, **Then** it remains valid and behaves as an unrestricted number.

---

### User Story 2 - Answer Within Range (Priority: P1)

As a participant, I want to see the unit next to the numeric field and be told
if my value is outside the allowed range, so that I can enter a correct answer.

**Why this priority**: This is the participant-visible outcome of the feature.

**Independent Test**: Open a numeric question with unit "cm" and range
50-250; enter 20, see an error; enter 170, submit successfully.

**Acceptance Scenarios**:

1. **Given** a numeric question with a unit, **When** the participant views
   it, **Then** the unit is displayed next to the input.
2. **Given** a configured range, **When** the participant enters a value
   outside it, **Then** a clear message states the allowed range with its unit
   and submission of that answer is blocked.
3. **Given** a value exactly equal to the minimum or maximum, **When**
   submitted, **Then** it is accepted.

---

### User Story 3 - Unit-Aware Results (Priority: P2)

As an administrator reviewing responses and statistics, I want numeric answers
shown with their unit and range, so that results are unambiguous.

**Why this priority**: Improves clarity but is not required to collect data.

**Independent Test**: Submit answers to a numeric question with unit "kg" and
confirm the statistics and response views display the unit.

**Acceptance Scenarios**:

1. **Given** responses to a numeric question with a unit, **When** the
   administrator views statistics or response details, **Then** values are
   displayed with the unit.

---

### Edge Cases

- Only a minimum or only a maximum is set (open-ended on the other side).
- Negative or decimal minimum and maximum values, and decimal answers.
- Minimum equal to maximum.
- Unit changed or range tightened after responses already exist; previously
  collected answers remain stored and are not altered.
- Very long or blank unit text.
- Non-numeric input in a numeric field.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Administrators MUST be able to set an optional unit label on a
  numeric field.
- **FR-002**: Administrators MUST be able to set an optional minimum and an
  optional maximum on a numeric field, independently of each other.
- **FR-003**: The system MUST reject a configuration where the minimum is
  greater than the maximum, with a clear message.
- **FR-004**: The system MUST display the configured unit next to the numeric
  input for participants.
- **FR-005**: The system MUST block submission of numeric answers outside the
  configured range (inclusive bounds) and show the allowed range with its unit.
- **FR-006**: The system MUST reject non-numeric input in numeric fields.
- **FR-007**: Numeric fields with no unit or range MUST continue to work as
  before, including those in existing questionnaires.
- **FR-008**: Unit and range MUST be preserved when a question is saved,
  reopened, or edited.
- **FR-009**: Changing unit or range MUST NOT modify already collected answers.
- **FR-010**: Statistics and response views MUST show numeric values with the
  configured unit.

### Key Entities

- **Numeric Field**: A question accepting a number; has an optional unit label,
  optional minimum, and optional maximum.
- **Numeric Answer**: A participant's number for a numeric field, validated
  against the range configured for that field.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: An administrator can configure a numeric question with unit and
  range in under 1 minute.
- **SC-002**: 100% of out-of-range or non-numeric answers are rejected, and
  100% of in-range answers are accepted.
- **SC-003**: 95% of participants correct an out-of-range entry on their next
  attempt without assistance.
- **SC-004**: All existing numeric questions work unchanged after the feature
  is introduced.

## Assumptions

- Unit is a free-text display label; no unit conversion is performed.
- Range bounds are inclusive and may be decimal or negative.
- Unit and range are defined per question, not globally.
- Existing numeric questions have no unit or range until an administrator sets
  them.
