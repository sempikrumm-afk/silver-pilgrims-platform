# Project memory

## Product intent & audience

- Monorepo web application: a Vite-based web app plus internal workspace packages (shared rules, dice, and data-model logic).
- Recurring concern was keeping the dev preview loading without Vite error overlays; now resolved at the root.

## Brand personality & voice

- No explicit brand/voice signals yet.

## Visual design & UX direction

- No inferred visual/UX context yet.

## Decisions, constraints & rationale

- Resolution (durable): the three internal packages' entry points now point at their source files instead of compiled `dist/` output, so Vite resolves them without a prior build step.
- History: packages originally exposed compiled `dist/` entry points; missing generated output caused the Vite error overlay (unresolved imports) after fresh checkouts, which is why the error kept recurring.
- Rationale: source-resolvable exports eliminate dependence on generated artifacts, making the failure non-recurring.
- Verification pattern used: build/typecheck web app → full production build → run package tests (15 tests passing as of last check).

## Open questions & assumptions

- Resolved: the previous assumption (manual package builds required before dev) is obsolete; source-based exports removed that need.
- Unknown: whether a CI/checkout script exists for initial setup; less critical now that builds aren't required for dev preview.
- Unknown: whether package builds are still needed for any non-Vite consumers of the internal packages.