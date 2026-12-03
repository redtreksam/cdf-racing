# Project memory

## Product intent & audience

- Race management/tracking app displaying race details with category schedules.
- Each race category has measurable attributes: either distance (km) or duration + laps, shown in a schedule table.

## Brand personality & voice

- Production-grade, polished UI; avoids generic/template aesthetics.

## Visual design & UX direction

- Schedule data rendered in tables with per-category columns.
- Missing numeric values display as a dash (`–`) rather than blank or zero.
- Distance values display with at most one decimal place; whole numbers stay clean (269 km, not 269.0 km), decimals show one place (28.8 km).
- Shared formatting helper used consistently across all distance display locations (race cards, race window header/summary boxes, category schedule table).
- Duration + laps display format: e.g. "60 min + 1 lap".
- Tailwind CSS for styling; Lucide React for icons.
- Import modules via `@/` path alias (maps to `src/`), not deep relative paths.

## Decisions, constraints & rationale

- Elevation column added to race details schedule; units are metres (m), optional per category.
- Database-first workflow: schema column added before UI display.
- Criterium categories use a distance OR (time + laps) model — a row has either distance or time+laps, not both; time+laps fields only appear for criterium discipline in the admin editor.
- Distance decimal support: database already decimal-capable, so no schema change was needed; only display formatting changed via a shared helper.
- No extra UI/icon/theme packages beyond template defaults unless explicitly requested.

## Open questions & assumptions

- Database type/schema location not yet confirmed.
- Whether elevation should be editable via a UI form or only managed at the DB layer.
- Whether elevation is per-category only or also needed at race-level summary.
- Unit consistency: assuming metres is the sole unit for elevation (no ft conversion); distance assumed km.
- Australian Criterium Championships currently has time+laps left NULL in data — awaiting user-provided minutes/laps per category (offer to fill values directly pending).
- Whether the either/or distance vs time+laps rule should be enforced/validated in the admin editor.