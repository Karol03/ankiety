# Feature Specification: Polish Interface Translation

**Feature Branch**: `master`

**Created**: 2026-11-27

**Status**: Draft

**Input**: User description: "Complete translation of the visible part of the interface into Polish"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Use the participant interface in Polish (Priority: P1)

As a participant, I want all visible navigation, instructions, form labels, validation messages, statuses, and actions to be in Polish so that I can complete the survey without relying on English.

**Why this priority**: Participants are the primary users and must understand the core survey journey.

**Independent Test**: Navigate through authentication and the complete participant survey flow, including valid and invalid form submissions, and confirm every system-provided visible string is Polish.

**Acceptance Scenarios**:

1. **Given** a participant opens the sign-in or registration view, **When** the view finishes loading, **Then** every visible system label, button, instruction, validation message, and accessibility label is in Polish.
2. **Given** a participant answers survey questions, **When** they move between pages or submit an answer, **Then** navigation controls, progress indicators, required-field messages, statuses, and success or error messages are in Polish.
3. **Given** the participant enters invalid or incomplete data, **When** validation runs, **Then** the resulting guidance is clear Polish text and identifies the required correction.

---

### User Story 2 - Manage the survey in Polish (Priority: P2)

As an administrator, I want the administration area and its feedback to be in Polish so that I can manage participants, questions, registration, and statistics consistently.

**Why this priority**: Administrative workflows are part of the visible product and require the same language consistency as the participant experience.

**Independent Test**: Open each administrator section and exercise representative create, edit, delete, configuration, and error flows while checking all system-provided visible text.

**Acceptance Scenarios**:

1. **Given** an administrator opens the administration area, **When** they navigate between sections, **Then** menu items, headings, filters, actions, dialogs, and empty states are in Polish.
2. **Given** an administrator creates or edits survey content, **When** the form displays validation or save feedback, **Then** the feedback and controls are in Polish.
3. **Given** an administrator views participant progress, statistics, or configuration, **When** data is displayed, **Then** labels, units, statuses, legends, and explanatory text are in Polish.

---

### User Story 3 - Receive consistent Polish feedback (Priority: P3)

As any website user, I want errors, confirmation messages, loading states, and fallback views to be in Polish so that unexpected situations remain understandable.

**Why this priority**: Language consistency must include non-happy paths, not only the primary screens.

**Independent Test**: Exercise authentication failures, authorization failures, missing pages, unavailable data, loading states, and confirmation dialogs and verify that each visible system message is Polish.

**Acceptance Scenarios**:

1. **Given** a request fails or the user lacks permission, **When** an error is shown, **Then** the title, explanation, action labels, and recovery guidance are in Polish.
2. **Given** the application is loading or has no results, **When** the corresponding state is shown, **Then** the status and next-step guidance are in Polish.
3. **Given** a user opens a confirmation or destructive-action dialog, **When** the dialog is displayed, **Then** its title, explanation, buttons, and resulting feedback are in Polish.

### Edge Cases

- User-provided names, identifiers, answers, and other authored survey content must remain unchanged; only system-provided labels and messages are translated.
- Text supplied by an administrator as survey content may be intentionally authored in another language and must not be automatically translated.
- Polish diacritics must render correctly in every supported browser and viewport.
- Long Polish translations must remain readable without clipping, overlapping, or making primary actions inaccessible.
- Technical details must not be exposed as untranslated user-facing messages; when a technical detail is needed for support, it must be paired with a Polish explanation.
- Browser-native controls or validation text outside the application’s control are excluded unless the application provides a user-visible replacement.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The website MUST present all system-provided visible text in Polish across authentication, participant survey, administration, loading, empty, success, error, and fallback states.
- **FR-002**: The website MUST translate labels, headings, navigation items, buttons, links, instructions, placeholders, tooltips, dialogs, status indicators, validation messages, and accessibility text that it provides.
- **FR-003**: The website MUST provide Polish feedback for invalid input, unauthorized access, unavailable data, failed actions, and successful actions.
- **FR-004**: The website MUST keep user-provided names, identifiers, answers, and administrator-authored survey content unchanged.
- **FR-005**: The website MUST use consistent Polish terminology for the same concept wherever it appears.
- **FR-006**: The website MUST preserve the existing meaning and action of each control while translating its visible wording.
- **FR-007**: The website MUST display Polish diacritics and translated text without visual clipping, overlap, or loss of access to the associated action at supported viewport sizes.
- **FR-008**: The website MUST include Polish text in all user-visible validation, confirmation, loading, empty-state, and error paths reachable from the supported participant and administrator workflows.
- **FR-009**: The website MUST not leave English system text visible in a completed supported workflow, except for unavoidable browser-provided text or explicitly preserved user-authored content.
- **FR-010**: The translation MUST not require users to change their account data, survey responses, or administrator-authored content.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A review of all supported participant and administrator screens finds 100% of system-provided visible strings in Polish, with zero unexplained English strings.
- **SC-002**: At least 95% of representative users can complete sign-in, registration, and one survey submission without asking for language clarification during usability validation.
- **SC-003**: At least 95% of representative administrators can complete one participant-management task and one survey-configuration task without asking for language clarification.
- **SC-004**: All defined validation, loading, empty, success, authorization, and error scenarios display their user-facing message in Polish in automated or scripted checks.
- **SC-005**: Visual review at the supported viewport sizes finds zero cases where Polish text clips, overlaps another element, or prevents the intended action.

## Assumptions

- Polish is the sole required interface language for this feature; language selection and multilingual support are out of scope.
- Existing routes, permissions, workflows, data formats, and API behavior remain unchanged.
- User-authored content is data, not interface copy, and is preserved exactly as entered.
- The supported participant and administrator workflows include every screen and state reachable through the current website navigation.
- Translation quality will be reviewed by a fluent Polish speaker before release.
- Existing automated tests and scripted manual checks can be extended to verify visible wording and error states.
