# Data Model: List-Choose Field

## Question response format

The existing question record gains a supported discriminated format:

```json
{
  "kind": "list-choose",
  "options": ["Option A", "Option B", "Option C"]
}
```

### Fields

- `kind`: literal `list-choose`.
- `options`: ordered, non-empty list of normalized, non-blank string labels.

### Validation

- The list must contain at least one option.
- Each label is trimmed before validation/storage.
- Blank labels are rejected.
- Duplicate labels are rejected case-insensitively after trimming.
- The order is retained.

## Question

The existing question fields remain unchanged:

- `response_format`: the format above.
- `required`: `true` requires a selection; `false` permits skipping.
- `revision`: existing optimistic/versioning behavior remains in force.

## List-choose response

- Answer value: exactly one configured option label.
- Unanswered optional value: existing null/omitted response representation.
- Multiple values are invalid and must not be persisted.
- A value not present in the current configured option list is invalid.

## State transitions

1. Administrator selects `list-choose`.
2. Administrator enters ordered labels.
3. Client and server validate the list.
4. Question is persisted with the format and required flag.
5. Participant opens the question; search query starts empty.
6. Participant types a query; visible options are filtered locally.
7. Participant selects one option; any prior selection is replaced.
8. Participant submits:
   - required without selection: reject with actionable validation;
   - optional without selection: persist through the existing unanswered path;
   - selected configured option: persist one string value.
9. Statistics count the selected label against every configured option.

## Compatibility

Existing formats (`text`, `number`, `scale`, and `choice`) retain their schemas,
rendering, validation, storage, and statistics behavior.

