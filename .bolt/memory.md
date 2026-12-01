# Project memory

## Product intent & audience

- Race management/tracking app displaying race details with category schedules.
- Each race category has measurable attributes (distance, elevation) shown in a schedule table.

## Brand personality & voice

- Production-grade, polished UI; avoids generic/template aesthetics.

## Visual design & UX direction

- Schedule data rendered in tables with per-category columns.
- Missing numeric values display as a dash (`–`) rather than blank or zero.
- Tailwind CSS for styling; Lucide React for icons.
- Import modules via `@/` path alias (maps to `src/`), not deep relative paths.

## Decisions, constraints & rationale

- Elevation column added to race details schedule; units are metres (m), stored alongside existing distance.
- Database-first workflow: schema column added before UI display.
- Existing race data left untouched; elevation is optional per category.
- No extra UI/icon/theme packages beyond template defaults unless explicitly requested.

## Open questions & assumptions

- Database type/schema location not yet confirmed.
- Whether elevation should be editable via a UI form or only managed at the DB layer.
- Whether elevation is per-category only or also needed at race-level summary.
- Unit consistency: assuming metres is the sole unit (no ft conversion).