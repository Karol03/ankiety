# Research: Luxury Guest Experience Redesign

## Decision: Reuse the existing React/Vite/CSS architecture

**Rationale**: The requested behavior is a presentation and interaction refinement across existing guest flows. The repository already has a shared shell, page components, and a single global stylesheet, so changing those surfaces is the smallest coherent implementation.

**Alternatives considered**: Introducing a component library or a new styling framework would add dependency and migration cost without solving a requirement that cannot be handled by the current structure.

## Decision: Use CSS custom properties for the visual language

**Rationale**: Named variables can keep the required palette, focus treatment, borders, spacing, and typography consistent across auth, survey, and status states. They also allow later theme adjustments without scattering color literals.

**Alternatives considered**: Repeating literal values per component would make drift more likely; adding a design-token package is unnecessary for this feature.

## Decision: Use a system sans-serif stack with a serif fallback for editorial emphasis

**Rationale**: Comfortable body text and small uppercase labels need reliable rendering and no external font request. A restrained system sans-serif stack supports readability, while a local serif fallback such as Georgia can be reserved for occasional italic emphasis and prominent invitation copy.

**Alternatives considered**: Loading a hosted font would introduce network dependency and possible layout shift; using serif typography for the whole interface would reduce control readability and conflict with the restrained hierarchy.

## Decision: Keep one primary column with fluid margins and bounded reading width

**Rationale**: The single-column structure directly satisfies the invitation/menu direction, keeps each screen's focus clear, and adapts naturally to the existing mobile participant flow. Fluid horizontal padding and a bounded content width preserve the same composition on larger screens.

**Alternatives considered**: Multi-column dashboard layouts would emphasize application mechanics rather than the private-event journey.

## Decision: Preserve existing functional and viewport contracts

**Rationale**: The specification explicitly preserves guest capabilities. The participant mobile-only guard, authentication callbacks, survey submission flow, and API responses should remain behaviorally unchanged while their presentation becomes coherent.

**Alternatives considered**: Removing or broadening the viewport restriction would expand scope and change an existing product contract unrelated to the requested visual redesign.

## Decision: Validate observable states rather than implementation details

**Rationale**: The meaningful outcomes are visible hierarchy, readable controls, serious tone, visible focus, responsive composition, and unchanged task completion. Existing Playwright flows can assert these outcomes while unit/type/build checks protect the implementation boundary.

**Alternatives considered**: Snapshotting every CSS value would be brittle and would test styling internals instead of user-facing behavior.

