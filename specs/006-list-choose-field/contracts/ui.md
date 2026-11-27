# UI Contract: List-Choose Field

## Administrator question editor

When response format is `list-choose`, the editor MUST:

- expose a dedicated option-entry control;
- preserve option order;
- identify blank and duplicate entries before or during save;
- retain the existing Required checkbox, where checked means selection is required
  and unchecked means the question may be skipped;
- submit a response format with `kind: "list-choose"` and the ordered `options` array.

The editor MUST continue to support all existing response formats without changing
their payload shapes.

## Participant question field

The field MUST:

- show the question prompt and required indicator using existing question-field
  conventions;
- render a quick-search text input above the options;
- render matching options in a bounded scrollable list;
- allow exactly one selection;
- replace the previous selection when another option is chosen;
- keep the search query separate from the submitted answer;
- expose native keyboard-operable controls and work at supported narrow mobile widths;
- show a clear required validation state when no option is selected.

An optional unanswered field MUST remain representable as the existing undefined/null
answer state.

## Backend contract

The backend MUST accept and return `list-choose` in the discriminated response-format
contract. It MUST reject malformed option lists and response values that are not
configured options. Existing authentication, authorization, CSRF, revision, and
submission semantics remain unchanged.

## Statistics contract

The summary for `list-choose` MUST use the existing distribution shape:

```json
{
  "kind": "list-choose",
  "distribution": {
    "Option A": 4,
    "Option B": 0
  }
}
```

Configured options with zero responses remain present.

