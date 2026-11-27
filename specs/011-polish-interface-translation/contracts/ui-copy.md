# UI Copy Contract: Polish Interface

## Scope

All system-provided text visible in the website is part of the Polish UI contract, including:

- document language and title;
- authentication, participant, and administrator navigation;
- headings, labels, buttons, links, placeholders, tooltips, and dialogs;
- loading, empty, success, authorization, validation, and error states;
- statuses, units, progress text, and accessibility names;
- API-generated human-readable messages displayed to users.

## Invariants

1. System-provided visible copy is Polish.
2. User- and administrator-authored content is displayed unchanged.
3. Existing routes, request payloads, response fields, HTTP statuses, and machine-readable error codes remain stable.
4. Repeated concepts use one consistent Polish term.
5. Copy remains readable and actionable at mobile and desktop supported widths.

## Verification

- Component tests assert representative Polish labels, accessible names, and validation/error messages.
- End-to-end tests traverse participant and administrator happy paths and failure states.
- A source review or automated inventory confirms no unexplained English system copy remains in supported flows.
- Visual review checks wrapping, clipping, and action accessibility at the supported mobile and desktop widths.
