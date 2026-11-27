<!--
Sync Impact Report
- Version change: none -> 1.0.0
- Modified principles: none (initial constitution)
- Added sections: Core Principles, Quality Standards, Development Workflow, Governance
- Removed sections: none
- Follow-up TODOs: TODO(RATIFICATION_DATE) requires the project's original adoption date.
-->

# Pers Ankieta Constitution

## Core Principles

### I. Clear, Cohesive Design
Every module, component, and function MUST have a focused responsibility, an explicit
interface, and a name that communicates its purpose. New abstractions MUST remove
complexity or duplication rather than merely relocate it. Rationale: cohesive design
makes behavior easier to understand, test, and change safely.

### II. Explicit Contracts and Safe Changes
Public behavior, data shapes, validation rules, and error conditions MUST be explicit
in types, documentation, or tests. Changes to an existing contract MUST preserve
backward compatibility or document the intentional break and its migration path.
Rationale: explicit contracts prevent accidental coupling and make maintenance
predictable.

### III. Automated Tests for Behavior
Every new behavior and every fixed defect MUST have focused automated coverage at the
most appropriate unit, integration, or end-to-end level. Tests MUST verify observable
behavior and meaningful edge cases, not implementation details. Rationale: automated
tests provide repeatable evidence that changes work and remain working.

### IV. Verification Before Delivery
Before delivery, contributors MUST run the repository's applicable formatter, linter,
type checker, build, and test commands. A change MUST NOT be considered complete while
required checks fail; any unavoidable limitation MUST be recorded with its impact.
Rationale: consistent quality gates catch regressions before users encounter them.

### V. Maintainable Simplicity
Code MUST favor the simplest design that satisfies current requirements, reuse existing
patterns and helpers, and avoid speculative features. Duplicated logic, workaround
code, and known technical debt introduced by a change MUST be removed or tracked with
clear ownership and scope. Rationale: simplicity lowers the cost and risk of future
work.

## Quality Standards

Changes MUST preserve existing behavior unless the change explicitly defines a new
contract. Error handling MUST be explicit and actionable; code MUST NOT hide failures
with broad catches, silent fallbacks, or invalid success responses. Documentation,
types, and tests MUST be updated when externally visible behavior changes.

## Development Workflow

Each change MUST identify its affected behavior, implementation surface, and validation
commands. Reviews MUST check principle compliance, test adequacy, maintainability, and
whether the change is narrowly scoped. Reviewers MUST request clarification when a
design introduces unnecessary complexity or leaves behavior unverified.

## Governance

This constitution is the governing quality standard for the project. Amendments MUST
state the reason for change, update the Sync Impact Report, preserve the required
heading structure, and receive review before adoption. Every amendment MUST update
the version and last-amended date.

Versioning follows semantic versioning: MAJOR for incompatible principle removals or
redefinitions, MINOR for new principles or materially expanded requirements, and
PATCH for clarifications and non-semantic corrections. Reviews and delivery checks
MUST verify compliance with the current version; deviations MUST be justified in the
change record.

**Version**: 1.0.0 | **Ratified**: TODO(RATIFICATION_DATE): original adoption date unknown | **Last Amended**: 2026-11-27
