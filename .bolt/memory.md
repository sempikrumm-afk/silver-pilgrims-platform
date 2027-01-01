# Project memory

## Product intent & audience

- Monorepo web application: a Vite-based web app plus internal workspace packages it depends on.
- Immediate concern is keeping the dev preview loading without error overlays.

## Brand personality & voice

- No explicit brand/voice signals yet.

## Visual design & UX direction

- No inferred visual/UX context yet.

## Decisions, constraints & rationale

- Architecture: workspace packages expose compiled `dist/` entry points; the web app imports them via package names.
- Constraint: internal packages must be built before the Vite dev server can resolve them; missing `dist/` output triggers the Vite error overlay (unresolved import).
- Rationale: compiled outputs are generated artifacts, not source — after a fresh checkout, package builds must be re-run to restore the preview; app code is not at fault when this recurs.
- Verification pattern used: build packages → typecheck web app → full production build to confirm health.

## Open questions & assumptions

- Assumption: no persistent fix (e.g., pre-dev build step or source-resolvable exports) is wanted; the workflow relies on manually building packages first.
- Unknown: whether a CI/checkout script exists to automate initial package builds.