# UI Contract: `/panel`

`/panel` is a browser route served by the existing frontend catch-all. It is
available only after administrator authentication; participants remain on the
participant flow and cannot discover or invoke panel actions.

The panel has a desktop-first shell with:

- event context and administrator identity;
- navigation for **Questions**, **Statistics**, and **Configuration**;
- explicit loading, empty, unavailable, validation, permission, and extraction-error
  states;
- disabled refresh/configure/export actions while an equivalent request is active;
- narrow-window and zoom-safe wrapping/stacking rather than horizontal clipping.

The Questions view preserves existing page/question management and exposes the
response-format-specific controls. The Statistics view shows headline metrics,
question summaries, refresh context, and an extraction action. Configuration selects
questions and compilation rules, then reports validation without discarding the
previous saved configuration.

The PDF presentation uses the same content hierarchy and visual tokens as the web
panel, but is rendered independently on the server.
