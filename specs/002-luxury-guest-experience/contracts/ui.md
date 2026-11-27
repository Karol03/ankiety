# Guest-Facing UI Contract

This contract defines the observable presentation and interaction boundaries for the redesign. It does not change the existing API contract.

## Shared identity

- Every guest-facing view uses the warm ivory background and the approved palette.
- Deep forest green identifies the brand, headings, and primary actions.
- Muted brass is limited to accents, fine rules, captions, and selected details.
- Charcoal is used for readable body content; warm stone supports secondary surfaces and borders.
- A simple text-safe monogram or abstract emblem may identify the experience. It must not be required to understand a task.
- Decorative lines and captions support hierarchy but never replace labels or controls.

## Layout and typography

- Content is arranged in one primary column with a bounded reading width and fluid horizontal margins.
- Each screen exposes one clear visual focus: authentication, the current survey page, or completion/error feedback.
- Page headings are large and restrained; body text remains comfortable to read.
- Small section labels are uppercase with increased letter spacing.
- Italic serif styling is reserved for occasional editorial emphasis, not controls or long instructions.
- Font weights remain restrained; emphasis is primarily created by size, spacing, color, and position.

## Interaction states

- Primary actions have a clear text label, a distinct forest-green treatment, and a visible keyboard focus state.
- Secondary actions remain visually subordinate and must not be mistaken for the primary task.
- Required-field and request errors are plain-language messages associated with the relevant task.
- Loading, unavailable, and completion states use the same palette and spacing as normal content.
- Existing authentication, survey submission, completion, and mobile-only viewport behavior remain functionally unchanged.

## Responsive and accessibility behavior

- The single column adapts to narrow screens without horizontal scrolling.
- Long event or question text wraps without clipping or displacing essential controls.
- Interactive elements remain reachable in logical keyboard order with visible focus.
- Text and controls maintain sufficient contrast against their surfaces.
- Decorative elements are non-essential and must not reduce the perceivability of content or actions.

