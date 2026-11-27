# UI Contract: Admin Participant Management

## Main panel view

- The main administrator workspace includes a participant list as a primary view.
- Each row shows the participant identifier, answered count, total question count,
  and compact answered/unanswered question status.
- Raw response values are absent from the list.
- Each active row has a profile action and a remove action.
- Loading, empty, unavailable, and error states are explicit.

## Participant profile view

- Selecting a participant opens a focused profile view or panel.
- The profile displays the participant identifier and response values grouped by
  question.
- The profile includes a clear return action to the participant list.
- Profile loading and unavailable states do not expose partial or stale responses.

## Removal flow

- Remove requires a confirmation step naming the participant and warning that all
  responses will be permanently deleted.
- Cancel closes the confirmation without changing the list.
- Success removes the row and announces that access and responses were removed.
- Failure leaves the row available and provides a retryable message.
- Controls remain reachable at the supported PC layout and narrower widths.
