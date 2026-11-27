# Implementation Plan: Admin Python Script on Response

**Branch**: `008-response-python-script` | **Date**: 2026-11-27 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/008-response-python-script/spec.md`

## Summary

Administrators can attach, edit and remove one short (≤5,000 chars) Python script, stored as plain text, per response (`response_snapshots` row). A new `response_scripts` table plus admin-only PUT/DELETE endpoints and an extended participant-profile payload back a script panel in the admin profile UI. Scripts are never executed or exposed to non-admins.

## Technical Context

**Language/Version**: Python 3.12 (backend), TypeScript/React (frontend)

**Primary Dependencies**: FastAPI, Pydantic, sqlite3; React, Vite

**Storage**: Existing SQLite DB; new `response_scripts` table

**Testing**: pytest, Vitest, Ruff, mypy, tsc

**Target Platform**: Linux server; desktop browser admin panel

**Project Type**: Full-stack web application

**Performance Goals**: Save/remove within normal admin interaction latency

**Constraints**: Admin-only, CSRF on mutations, 5,000-char limit, plain-text only, never executed

**Scale/Scope**: Current event; one script per response

## Constitution Check

Pre-research and post-design: all pass.

- **I. Cohesive Design**: new repository/service module for scripts; routes stay thin.
- **II. Explicit Contracts**: see [contracts](contracts/admin-response-script.md); additive profile fields only (backward compatible).
- **III. Tests**: unit (validation), integration (auth/CSRF, CRUD, cascade on removal, no leakage), Vitest (panel).
- **IV. Verification**: pytest, Ruff, mypy, Vitest, tsc, build per [quickstart](quickstart.md).
- **V. Simplicity**: one table, reuse migration file and auth dependencies; no highlighting or execution.

## Project Structure

### Documentation

```text
specs/008-response-python-script/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/admin-response-script.md
└── tasks.md   # via /speckit-tasks
```

### Source Code

```text
backend/
├── migrations/001_initial.sql              # + response_scripts table
├── app/schemas/response_scripts.py         # new: request/response models
├── app/schemas/participants.py             # + response_id, script on profile item
├── app/services/response_script_service.py # new: save/remove, validation
├── app/services/participant_repository.py  # join scripts in profile; delete on removal
├── app/api/routes/admin.py                 # + PUT/DELETE routes
└── tests/{unit,integration}/               # new script tests
frontend/
├── src/types/api.ts                        # + script types
├── src/components/admin/ParticipantProfile.tsx   # script panel + marker
├── src/components/admin/ResponseScriptEditor.tsx # new
└── tests/
```

**Structure Decision**: Existing web-app layout (backend/ + frontend/); extend the participant-profile feature.

## Complexity Tracking

No violations.
