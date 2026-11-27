# Feature Specification: Import Selection Options from Text Files

**Feature Branch**: `013-list-choose-txt-import`

**Created**: 2026-11-27

**Status**: Draft

**Input**: User description: "The administrator can populate the `list-choose` selection list using a `*.txt` file."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Populate a selection list from a text file (Priority: P1)

As an administrator, I want to provide the options for a `list-choose` question
through a text file so that I can create or maintain large selection lists without
entering each option manually.

**Why this priority**: File-based population is the core value of the feature and
reduces repetitive administrator work while preserving the existing question format.

**Independent Test**: Create or edit a `list-choose` question, provide a valid text
file, save it, reopen the question, and verify that the imported options are
available for participants.

**Acceptance Scenarios**:

1. **Given** an administrator is editing a `list-choose` question, **when** they
   provide a valid `.txt` file, **then** each non-empty line becomes one selectable
   option.
2. **Given** a text file contains leading or trailing whitespace around an option,
   **when** the file is imported, **then** the stored option is trimmed without
   changing meaningful characters inside the option.
3. **Given** a valid file has been imported, **when** the administrator saves and
   reopens the question, **then** the imported options remain available in the same
   order.
4. **Given** a participant opens the configured question, **when** they search or
   select an option, **then** imported options behave the same as manually configured
   `list-choose` options.

---

### User Story 2 - Receive actionable import feedback (Priority: P1)

As an administrator, I want clear feedback when a text file cannot be used so that I
can correct the file without losing the question configuration.

**Why this priority**: Reliable validation prevents incomplete or misleading
selection lists from reaching participants.

**Independent Test**: Attempt imports using unsupported, empty, oversized, malformed,
and duplicate-containing files and verify that each invalid case is rejected with
specific corrective guidance.

**Acceptance Scenarios**:

1. **Given** an administrator provides a file with an unsupported extension, **when**
   they attempt to import it, **then** the import is rejected and the interface
   explains that a `.txt` file is required.
2. **Given** a text file contains no usable options, **when** it is imported, **then**
   the import is rejected and the existing question options remain unchanged.
3. **Given** a text file contains duplicate options ignoring case, **when** it is
   imported, **then** the import is rejected with guidance to remove duplicates.
4. **Given** a text file exceeds the supported option count or option length, **when**
   it is imported, **then** the import is rejected with the applicable limit.

---

### User Story 3 - Preserve existing list behavior (Priority: P2)

As an administrator, I want manually configured options and existing participant
responses to remain safe so that importing a file does not unexpectedly alter other
question types or submitted data.

**Why this priority**: The feature must extend `list-choose` without breaking existing
surveys or changing authored content unintentionally.

**Independent Test**: Use an existing manually configured `list-choose` question,
non-list question, and question with responses; perform an import on the target
question and verify unrelated configuration and responses remain unchanged.

**Acceptance Scenarios**:

1. **Given** an existing `list-choose` question has manually configured options,
   **when** an administrator imports a valid file, **then** the file replaces only
   that question's option list after an explicit save.
2. **Given** an administrator selects a file but cancels or the import fails, **when**
   they leave the editor, **then** the previously saved options remain unchanged.
3. **Given** a question uses another response format, **when** an administrator edits
   it, **then** text-file import controls are not shown and its behavior is unchanged.
4. **Given** participants have submitted responses for a question, **when** its option
   list is updated, **then** existing responses remain readable and retain their
   recorded values.

### Edge Cases

- The file uses Windows, Unix, or legacy line endings.
- The file begins with a byte-order mark or contains non-ASCII characters.
- The file contains blank lines, whitespace-only lines, or whitespace around values.
- Two options differ only by letter case or surrounding whitespace.
- An option is longer than the existing supported option length.
- The file contains more options than the existing supported list limit.
- The file is empty, unreadable, or has an invalid text encoding.
- The administrator imports a file and then changes the question format before saving.
- The imported option text matches an existing submitted response that is no longer
  present in the replacement file.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Administrators MUST be able to select a `.txt` file while configuring a
  `list-choose` question.
- **FR-002**: The system MUST interpret each non-empty line in a valid text file as
  one option, preserving option order.
- **FR-003**: The system MUST trim leading and trailing whitespace from imported
  options and ignore blank or whitespace-only lines.
- **FR-004**: The system MUST apply the existing `list-choose` option rules to
  imported options, including non-blank values, case-insensitive uniqueness,
  supported option length, and supported option count.
- **FR-005**: The system MUST reject files that are not `.txt` files or cannot be read
  as supported text, with clear Polish guidance for the administrator.
- **FR-006**: The system MUST reject invalid imports without changing the last saved
  option list.
- **FR-007**: The administrator MUST explicitly save a valid imported list before it
  replaces the saved options.
- **FR-008**: The system MUST show file-import controls only for `list-choose`
  questions and MUST preserve existing behavior for other response formats.
- **FR-009**: Imported options MUST be persisted with the question and remain
  available after the administrator reopens the question.
- **FR-010**: Participant search and selection MUST treat imported options the same as
  manually configured `list-choose` options.
- **FR-011**: Updating a question's options MUST preserve existing submitted response
  records and their authored values.
- **FR-012**: The feature MUST preserve existing authentication, authorization,
  question revision, response validation, and error-envelope contracts.
- **FR-013**: Import success, validation, and failure feedback MUST be clear,
  actionable, and presented in the application's Polish interface.

### Key Entities

- **List-choose question**: A survey question whose valid answers are selected from a
  configured ordered list of options.
- **Text-file import**: An administrator-provided text document whose usable lines
  are proposed as the options for one list-choose question.
- **Imported option**: A trimmed, non-blank option with its original position in the
  imported list.
- **Submitted response**: A previously recorded answer that remains associated with
  its question even when the current option list changes.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Administrators can populate and save a valid list of at least 1,000
  options from one text file without entering the options individually.
- **SC-002**: 100% of scripted invalid imports covering unsupported files, blank lines,
  duplicates, excessive option length, excessive option count, and unreadable text
  are rejected with guidance identifying the correction.
- **SC-003**: At least 95% of representative administrators can complete a valid
  import-and-save flow on their first attempt without assistance.
- **SC-004**: 100% of imported options that are accepted retain their order and
  meaningful characters after reopening the question.
- **SC-005**: 100% of existing submitted responses remain readable after a list
  update, including responses whose values are not in the replacement list.
- **SC-006**: In supported desktop and mobile layouts, the import control, selected
  filename, validation feedback, and save action remain understandable and usable
  without overlapping or clipped content.

## Assumptions

- The existing administrator permissions and question-editing flow are reused.
- A file uses one option per line; commas and other punctuation inside a line are
  part of that option.
- The existing `list-choose` option count and length limits remain the source of
  truth.
- A successful import replaces the target question's configured options only when
  the administrator saves the question.
- Existing submitted responses are historical data and are not deleted or rewritten
  when the current option list changes.
- The feature does not introduce file editing, cloud storage, scheduled imports, or
  imports for response formats other than `list-choose`.
