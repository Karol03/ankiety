# Administrator Question Contract

## Existing JSON payload

The create and update question requests remain JSON and retain their existing envelope:

```json
{
  "page_id": "page-1",
  "position": 1,
  "prompt": "Choose a value",
  "response_format": {
    "kind": "list-choose",
    "options": ["First option", "Second option"]
  },
  "required": true
}
```

File metadata and raw file content are not sent as a separate upload request. The
imported options are submitted as the normal `response_format.options` list.

## Compatibility

- Existing administrator authentication, authorization, and CSRF behavior remain
  unchanged.
- Existing response-format error envelopes and machine-readable codes remain stable.
- Existing manual option editing continues to use the same validation rules.
- Existing submitted responses are not deleted or rewritten when options change.
