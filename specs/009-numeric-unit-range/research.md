# Research: Numeric Field Unit and Range

## D1. Reuse and extend the `number` format
- **Decision**: Add `min`, `max`, `units` to the existing `number` format; keep `unit` as a legacy/single-unit alias (when `units` is set, `unit` is normalised to `units[0]`).
- **Rationale**: Formats are JSON; additive fields need no migration and old questions keep working (FR-007).
- **Alternatives**: New `quantity` kind (duplicates number logic, breaks existing questions).

## D2. Admin definition syntax `<min,max>` and `[unit, unit]`
- **Decision**: The API stores structured fields. The admin form offers "Minimum", "Maximum" and a comma-separated "Units" input (the `[seconds, minutes]` list); either bound may be empty (open-ended).
- **Rationale**: Structured data is validatable and testable; a parsed compact string is fragile (decimals, negatives, commas in locale).
- **Alternatives**: Free-form `<0,60>[seconds, minutes]` string parsed server-side — rejected for ambiguity.

## D3. Range semantics with multiple units
- **Decision**: Bounds are inclusive and apply to the number as entered, in whichever unit is selected. No conversion (per spec Assumptions). Admins choose units for which one range makes sense; the error message names the selected unit.
- **Rationale**: Spec forbids conversion; per-unit ranges add UI/contract complexity not requested.
- **Alternatives**: Range defined in first unit with conversion factors (out of scope); per-unit ranges (future extension, additive).

## D4. Answer shape when a unit is chosen
- **Decision**: If the format has ≥2 `units`, answer is `{"value": number, "unit": "<one of units>"}`. If 0–1 units, answer stays a plain number (legacy compatible). The server also accepts a plain number for a multi-unit question? **No** — rejected, to avoid ambiguous data; the UI always sends the object.
- **Rationale**: Stored answer must record which unit was meant (FR-008/FR-009: later config changes do not alter stored data).
- **Alternatives**: Store unit only in the question (loses meaning if admin edits units); separate column (needs migration).

## D5. Statistics
- **Decision**: Numeric summary keeps `numeric` (count/min/max/avg) for single/no unit; for multi-unit questions add `by_unit: {unit: {count, minimum, maximum, average}}`, and the top-level `numeric` is omitted-compatible (null aggregates not mixed). `unit` stays for single-unit.
- **Rationale**: Averaging mixed units is wrong; no conversion available.
- **Alternatives**: Mixed aggregate (misleading).

## D6. Unobtrusive unit switcher UI
- **Decision**: Native `<select>` styled `appearance: none; border: 0; background: transparent; color: inherit; font: inherit`, with a small chevron icon (CSS background/inline SVG) as the only affordance, `aria-label="<prompt> unit"`. A single unit renders as plain text, no chevron.
- **Rationale**: Native select keeps accessibility, mobile pickers and keyboard support while meeting the "plain text + drop-down indicator" requirement.
- **Alternatives**: Custom popover (more code, a11y risk).

## D7. Validation locations
- **Decision**: Authoritative server validation in `validate_format`/`validate_response` (also used by admin save); client mirrors range for instant feedback using `min`/`max` and shows "Enter a value between {min} and {max} {unit}". Non-numeric/NaN/Infinity rejected server-side.
- **Rationale**: Constitution II/III; single source of truth.

## Resolved unknowns
None remaining; no NEEDS CLARIFICATION.
