# Research: Import Selection Options from Text Files

## Decision: Parse the file in the administrator editor

**Decision**: Read the selected `.txt` file in the browser, split it into lines,
normalize line endings, remove a leading byte-order mark, trim each line, discard blank
lines, validate the resulting options, and place them into the existing editor draft.
Persist the options through the existing JSON question create/update request.

**Rationale**: The current editor already represents `list-choose` options as newline
separated draft text and the backend accepts JSON options. This avoids a new upload
endpoint, multipart handling, temporary files, server storage, and a second
authentication/error path. It also satisfies the requirement that a valid import is
only applied after the administrator explicitly saves the question.

**Alternatives considered**:

- Multipart backend upload: rejected because the file is only an editing aid and does
  not need server-side storage; it would add a new public contract.
- Server-side parsing during save: rejected because it would change the established JSON
  payload and make file-specific feedback less immediate.
- Persisting the source file: rejected because the saved product is the ordered option
  list, not the administrator's source document.

## Decision: Use shared option limits

**Decision**: Enforce a maximum of 10,000 list options and 256 characters per option
in the shared response-format validation used by both manual editing and imports.

**Rationale**: The existing implementation has blank and duplicate checks but no count
or length limits. A shared bounded contract prevents a large or pathological file from
creating an unusable editor state and ensures direct requests cannot bypass import
rules. The limits comfortably exceed the 1,000-option success criterion.

**Alternatives considered**:

- Client-only limits: rejected because direct JSON requests could bypass them.
- No limits: rejected because the feature explicitly requires actionable handling of
  excessive files and options.
- A lower 1,000-option cap: rejected because 1,000 is a measurable minimum outcome,
  not a practical upper bound for administrators.

## Decision: Preserve existing saved data on failed imports

**Decision**: File selection, parsing, and validation update only the unsaved editor
draft. Unsupported extensions, unreadable text, invalid encoding, empty usable content,
duplicates, and limit violations leave the existing draft and saved question unchanged.

**Rationale**: Administrators should be able to recover from a bad file without losing
their current configuration. Explicit save remains the single point at which question
configuration and revision changes.

## Decision: Keep historical responses readable

**Decision**: Replacing the current option list does not delete or rewrite submitted
responses, including values no longer present in the current option list.

**Rationale**: Responses are historical records and must remain auditable. Current
option membership continues to govern new submissions, while existing values retain
their authored meaning.
