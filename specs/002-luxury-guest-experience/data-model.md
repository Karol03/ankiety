# Data Model: Luxury Guest Experience Redesign

This feature does not introduce or change persisted entities or API payloads. The following presentation entities describe the existing data and states that the redesign must render consistently.

## Guest Invitation

Represents the event context shown to an invited participant.

| Field | Type | Rules |
|-------|------|-------|
| event identity | Existing displayed text | Must remain prominent and readable; long text must wrap without breaking layout. |
| supporting copy | Existing displayed text | May be unusual or absurd; presentation remains serious and editorial. |
| guest identifier | Existing account identifier | May be shown in the shared shell without becoming the primary visual focus. |

## Guest Task

Represents a required or optional participant interaction.

| Field | Type | Rules |
|-------|------|-------|
| prompt | Existing question prompt | Must be readable and associated with its control. |
| response format | Existing response format | Must retain current input/select behavior. |
| required | Existing boolean | Required validation and feedback remain unchanged in meaning. |
| response value | Existing string/number/undefined | Must remain editable, clearly labeled, and submit through the existing flow. |

## Experience State

Represents the current presentation state of a guest-facing screen.

| State | Entry condition | Required presentation |
|-------|-----------------|-----------------------|
| invitation/authentication | Guest is not signed in | Clear identity, focused sign-in or registration task, calm error feedback. |
| loading | Existing data request is pending | Restrained progress message within the same visual system. |
| active task | Survey page is available | Page context, readable questions, distinct primary action, visible progress. |
| validation/error | Input is incomplete or request fails | Plain-language message that does not disrupt hierarchy. |
| completed | Survey submission reports completion | Clear confirmation with the same invitation identity. |
| viewport unavailable | Participant opens outside the supported viewport | Styled explanation that preserves the existing restriction and offers no misleading action. |

## Visual Token

Represents a shared presentation rule rather than persisted data.

| Token group | Required values |
|-------------|-----------------|
| palette | Ivory `#F7F4ED`, forest `#18382D`, brass `#B49A68`, charcoal `#252722`, stone `#DED8CA` |
| typography | Large page heading, readable body, small uppercase spaced labels, restrained weights, occasional italic serif emphasis |
| layout | Single column, generous horizontal margins, intentional vertical spacing, one clear focus per screen |
| identity | Simple monogram or abstract emblem, fine lines, restrained editorial captions |

