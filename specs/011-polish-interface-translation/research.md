# Research: Polish Interface Translation

## Decision 1: Keep a single Polish system-copy source of truth

- **Decision**: Organize system-provided UI copy through shared typed constants/helpers where text is reused, while replacing one-off JSX labels in their owning components. Do not add a general-purpose localization dependency for the single required language.
- **Rationale**: The repository has no localization convention, the feature has one required locale, and a small shared vocabulary is enough to prevent inconsistent translations without introducing runtime locale selection or new infrastructure.
- **Alternatives considered**:
  - Add an i18n library: rejected for this scope because it introduces pluralization, locale loading, and extraction complexity without a second locale requirement.
  - Leave strings embedded in every component: rejected because repeated labels and error terms could drift between participant and administrator flows.

## Decision 2: Translate API-generated system messages at the API boundary

- **Decision**: Keep machine-readable error codes and response shapes stable, but translate system-generated error and validation messages returned to users into Polish. Frontend fallback messages must also be Polish.
- **Rationale**: `frontend/src/services/apiClient.ts` surfaces server `detail` or `message` values directly, and backend services currently contain English validation and error text. Translating only JSX would leave visible English in failure paths.
- **Alternatives considered**:
  - Map every server message in the frontend: rejected because generic `ValueError` messages lack stable codes and the mapping would duplicate backend knowledge.
  - Add runtime locale negotiation: rejected because Polish is the only requested product language and existing API contracts do not expose locale selection.

## Decision 3: Preserve authored data and brand identifiers

- **Decision**: Translate system labels, descriptions, statuses, and actions, but preserve participant-entered values and administrator-authored survey prompts/options exactly. Product/brand identifiers such as the short brand mark remain identifiers unless they are ordinary user-facing descriptive copy.
- **Rationale**: The specification explicitly separates interface copy from authored survey content; automatic translation could corrupt data or change intended meaning.
- **Alternatives considered**:
  - Translate all text returned by the API: rejected because survey content and participant data are user-authored.
  - Translate brand identifiers: rejected because names and marks are identity, not interface instructions.

## Decision 4: Validate mobile and desktop presentation

- **Decision**: Use the existing Vitest component suites for wording and accessible names, and the existing Playwright Pixel 5 configuration for mobile flows; add desktop-width checks where long Polish text can reflow.
- **Rationale**: The application explicitly includes a mobile-only participant guard and administrator views, while Polish words can be longer than English equivalents. Both semantic copy and layout must be checked.
- **Alternatives considered**:
  - Validate only snapshots or string searches: rejected because they miss runtime error states and clipping.
  - Validate only one viewport: rejected because participant and administrator surfaces have different layout constraints.

## Decision 5: Keep external API behavior backward compatible

- **Decision**: Preserve endpoint paths, status codes, response fields, and machine-readable error codes. Only user-facing message text changes, with tests updated to assert Polish wording.
- **Rationale**: The constitution requires explicit contracts and backward compatibility. Consumers can continue using codes and fields while users receive the required language.
- **Alternatives considered**:
  - Change response shapes to add locale metadata: rejected as unnecessary for a single-locale feature.
