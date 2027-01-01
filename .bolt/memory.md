# Project memory

## Product intent & audience

- Monorepo web application: a Vite-based web app plus internal workspace packages (shared rules, dice, and data-model logic).
- Domain is a TTRPG character sheet/tracker (5e-like): HP tracking, death saving throws, stabilization, and class features (e.g. "Stone-Hard" rise option).
- Recent feature: death saving throws live inside the health box, swapping with the health bar at 0 HP; auto-stabilize at 3 successes restores the health display. The old standalone death-saves panel in the Actions tab was removed.

## Brand personality & voice

- No explicit brand/voice signals yet.

## Visual design & UX direction

- Health box is a swap-container UI pattern: normal state shows HP numbers + HEAL/DMG controls; at 0 HP it is replaced by the Death Saves tracker (success/failure checkboxes, Roll Death Save, Stabilise, Stone-Hard option).
- State transitions drive the display: 0 HP → death-saves panel; 3 successes → auto-stabilize with a "Stabilised at 0 HP" banner and optional Stone-Hard rise; healed above 0 HP → full reset to normal health box.
- British spelling appears in UI copy ("Stabilise").

## Decisions, constraints & rationale

- Resolution (durable): the three internal packages' entry points point at source files instead of compiled `dist/` output, so Vite resolves them without a prior build step. Originally they exposed `dist/` entries, causing recurring Vite error overlays (unresolved imports) after fresh checkouts; source-based exports make this non-recurring.
- Death-save behavior: stabilization triggers automatically when the third success box is filled; health bar returns automatically once stabilized — user explicitly wanted no manual swap.
- Verification pattern used: build/typecheck web app → full production build → run package tests (15 tests passing as of last check).

## Open questions & assumptions

- Unknown: whether a CI/checkout setup script exists; less critical now that builds aren't needed for dev preview.
- Unknown: whether package builds are still needed for any non-Vite consumers of the internal packages.