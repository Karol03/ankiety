# Quickstart: Validating Numeric Unit and Range

## Prerequisites
Backend and frontend dependencies installed; seeded DB (`backend/scripts/seed.py`).

## Automated checks
```powershell
cd backend; pytest; ruff check .; mypy app
cd ../frontend; npx tsc --noEmit; npx playwright test; npm run build
```

## Manual scenarios
1. **Configure (US1)**: Admin → Questions → format Number, Minimum `0`, Maximum `60`, Units `seconds, minutes`. Save, reopen: values preserved. Set min 10 / max 5 → error, not saved. Leave all empty → saves as unrestricted.
2. **Answer in range (US2)**: Open the question as participant. Unit shows as plain text with only a chevron (no border/colour). Switch to "minutes", enter `60` → accepted; `0` accepted; `61` → message "between 0 and 60 minutes", blocked.
3. **Single unit**: Question with one unit shows plain text unit, no chevron.
4. **Legacy**: Existing number question without range/unit submits as before.
5. **Results (US3)**: Admin statistics and responses show values with unit; multi-unit stats are split by unit.
6. **Config change**: Edit range/units after answers exist; stored answers unchanged.

Expected outcomes follow [contracts/number-format.md](contracts/number-format.md) and [data-model.md](data-model.md).
