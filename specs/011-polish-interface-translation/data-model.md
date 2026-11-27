# Data Model: Polish Interface Translation

This feature introduces no new persisted entities or user data. It changes presentation of existing system copy and preserves existing domain data.

## System Copy

- **Purpose**: A user-visible label, instruction, status, validation message, error message, accessibility name, or document metadata value supplied by the application.
- **Attributes**:
  - Stable key or owning flow
  - Polish display text
  - Optional interpolation values such as counts, page names, or limits
  - Context describing where the text is shown
- **Rules**:
  - Every system-copy item reachable in supported participant or administrator flows is Polish.
  - Reused concepts use consistent terminology.
  - Interpolation values are formatted without translating or altering authored data.
  - Technical error details are not shown as unexplained English user copy.

## Authored Content

- **Purpose**: Values entered by participants or administrators, including names, identifiers, answers, prompts, options, units, and scripts.
- **Rules**:
  - Authored content is rendered unchanged.
  - It is not treated as translatable system copy.
  - Validation around authored content is Polish, but the submitted value remains intact.

## Existing API Error Contract

- **Preserved fields**: HTTP status, machine-readable `code`, and `field_errors` shape.
- **Changed field**: Human-readable `message` and user-facing validation details become Polish.
- **Compatibility rule**: Clients must continue to branch on stable codes/statuses rather than message text.
