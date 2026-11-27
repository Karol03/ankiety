# Feature Specification: List-Choose Field

**Feature Branch**: `006-list-choose-field`

**Created**: 2026-11-27

**Status**: Draft

**Input**: User description: "A new \"list-choose\" field for options with a large number of variants allows the user to make a selection from a list."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Configure a Large Option List (Priority: P1)

As an administrator creating a questionnaire, I want to add a `list-choose`
field with many options, so that participants can choose from a large set of
variants without an unwieldy group of individual controls.

**Why this priority**: The field cannot be used by participants until an
administrator can define its options and include it in a question.

**Independent Test**: Create a question using the `list-choose` field, provide
multiple options including a large list, save it, and reopen the question to
confirm the field type and options are preserved.

**Acceptance Scenarios**:

1. **Given** an administrator configuring a question, **When** they select the
   `list-choose` field type, **Then** the interface provides a dedicated way to
   enter and review multiple options.
2. **Given** a valid list of options, **When** the administrator saves the
   question, **Then** the question is stored as a `list-choose` field with the
   same option order and labels.
3. **Given** an option list containing duplicate or blank entries, **When** the
   administrator attempts to save it, **Then** the interface identifies the
   invalid entries and does not save an ambiguous list.

---

### User Story 2 - Select One Variant from the List (Priority: P1)

As a participant answering a questionnaire, I want to select one variant from a
large list, so that I can provide an accurate answer without scanning a
crowded set of choices.

**Why this priority**: Selecting and submitting the answer is the core value of
the new field.

**Independent Test**: Open a survey containing a `list-choose` question, find an
option in the list, select it, and submit the page with the selected value.

**Acceptance Scenarios**:

1. **Given** a `list-choose` question with many options, **When** a participant
   opens the question, **Then** the options are presented as a list suitable
   for browsing and finding one choice.
2. **Given** a participant selects one option, **When** they choose another
   option, **Then** the newly selected option replaces the previous selection.
3. **Given** a required `list-choose` question with no selection, **When** the
   participant submits the page, **Then** submission is blocked with a clear
   validation message.
4. **Given** a participant has selected an option, **When** the page is
   submitted successfully, **Then** the selected option is stored and shown as
   the participant's response.

---

### User Story 3 - Preserve Existing Question Behavior (Priority: P2)

As an administrator and participant, I want existing question types to behave as
before, so that introducing `list-choose` does not alter current questionnaires.

**Why this priority**: Existing surveys and saved questions must remain
compatible while the new field is added.

**Independent Test**: Create and answer an existing choice question and an
existing non-choice question before and after adding a `list-choose` question,
then verify their configuration, rendering, validation, and responses remain
unchanged.

**Acceptance Scenarios**:

1. **Given** an existing question using another response format, **When** the
   questionnaire is opened, **Then** it renders and validates as before.
2. **Given** an existing saved question, **When** the administrator edits
   unrelated questions, **Then** the existing question's format and options are
   not changed.
3. **Given** a response saved for a `list-choose` question, **When** existing
   statistics or response views process the questionnaire, **Then** the answer
   remains represented as one selected option without breaking existing views.

### Edge Cases

- The option list contains a very large number of entries and must remain
  usable without excessive page expansion.
- Option labels contain leading/trailing whitespace, punctuation, or
  non-ASCII characters.
- Two options differ only by letter case or surrounding whitespace.
- A required list has no selected option at submission time.
- An optional list is left unanswered.
- A saved response refers to an option that was later removed from the
  question's configuration.
- A participant navigates the list using only a keyboard or a narrow mobile
  viewport.
- A question contains no options after configuration is edited.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Administrators MUST be able to select `list-choose` as a
  question response format.
- **FR-002**: Administrators MUST be able to create and edit an ordered list of
  option labels for a `list-choose` question.
- **FR-003**: The system MUST reject blank option labels and duplicate option
  labels after normalization, and MUST identify the invalid entries to the
  administrator.
- **FR-004**: A `list-choose` question MUST present its options as a single-
  selection list that supports finding and choosing one option among many.
- **FR-005**: Selecting a new option MUST clear the previous selection so that
  at most one option is submitted.
- **FR-006**: Required `list-choose` questions MUST prevent submission without
  a selected option and show a clear validation message.
- **FR-007**: Optional `list-choose` questions MUST allow submission without a
  selection and preserve an unanswered response.
- **FR-008**: A submitted `list-choose` response MUST persist the selected
  option in the same questionnaire response lifecycle as existing field types.
- **FR-009**: The list MUST remain usable with large option counts without
  requiring participants to scan an unstructured block of controls.
- **FR-010**: The list MUST be usable with keyboard navigation and on supported
  narrow mobile viewports.
- **FR-011**: Existing response formats, saved questions, response validation,
  and statistics behavior MUST remain compatible.
- **FR-012**: Invalid list configuration or response values MUST produce clear
  validation errors and MUST NOT be stored as successful submissions.

### Key Entities

- **List-Choose Question**: A questionnaire question whose response format is
  `list-choose`, including an ordered set of selectable options and its
  required/optional state.
- **List Option**: A user-visible label with a stable position within a
  list-choose question.
- **List-Choose Response**: At most one selected option, or an unanswered value
  when the question is optional.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Administrators can configure and save a `list-choose` question
  with at least 100 options without losing option order or labels.
- **SC-002**: Participants can locate and select one option from a 100-option
  list in under 30 seconds in at least 90% of usability test attempts.
- **SC-003**: In 100% of required-question tests, submission without a selected
  option is blocked with an actionable validation message.
- **SC-004**: In 100% of valid submission tests, exactly one selected option is
  persisted for a `list-choose` response.
- **SC-005**: In 100% of regression tests, existing question formats continue
  to configure, render, validate, and submit successfully.
- **SC-006**: In 100% of tested keyboard and supported narrow-mobile scenarios,
  a participant can reach, select, and review a list option.

## Assumptions

- `list-choose` is a single-selection field, not a multi-select field.
- Option labels are entered and displayed as text; separate machine-readable
  values are not required for the first version.
- The existing question configuration, survey rendering, response storage, and
  validation lifecycle will be extended rather than replaced.
- Option order entered by the administrator is meaningful and must be retained.
- Existing authorization, CSRF, and questionnaire access rules remain unchanged.
