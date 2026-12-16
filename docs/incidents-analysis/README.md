# Incident file analysis

Source of requirements: [`trackflow-BRIEFING.md`](./trackflow-BRIEFING.md) (official 4Geeks BRIEFING for TrackFlow). Contact: Valentina Cruz, CX Manager.

## Phase 1: script

```bash
python scripts/analyze.py scripts/incidents-trackflow.csv
```

Prints totals, invalid records by rule, breakdown by category, status and country, and the satisfaction index, then asks `Export results to CSV? [y / n]` (`y` or `s` saves `results.csv`, one row per metric). Results on the official 100-row sample match the BRIEFING exactly:

| Metric | Value |
|---|---|
| Records | 100 (95 valid, 5 invalid) |
| Invalid | tracking number 1 · carrier/country 1 · category 1 · email 1 · closed without score 1 |
| Category | LOST_PARCEL 14 · DELAYED_DELIVERY 38 · WRONG_ADDRESS 19 · RETURN_REQUEST 17 · DAMAGE 7 |
| Status | OPEN 29 · CLOSED 52 · DISCARDED 14 |
| Country | US 50 · ES 45 |
| Satisfaction | 52 of 52 closed scored, average 3.06 / 5 |

## Phase 2: platform

| Part | Location | Run |
|---|---|---|
| Shared logic | `packages/shared/python/incident_analysis` | used by the script and the API |
| API | `services/api` | `cd services/api && uv sync && uv run uvicorn app.main:app --port 8000` |
| Backoffice page | `uis/backoffice` → menu "Incident analysis" | `cd uis/backoffice && pnpm install && pnpm dev` (port 3001) |

In development the backoffice calls `/api/...` on its own origin and Vite proxies it to the API (`vite.config.ts`), so only port 3001 needs to be open in the browser.

## Validation rules

All BRIEFING rules (country, carrier for the declared country, tracking number ≥ 8 chars, category, description ≥ 5 chars, e-mail, closed without score, score 1–5) plus the remaining required-field checks from the CSV structure (incident ID format `TRF-XXXXXX`, date `YYYY-MM-DD`, customer type, status). A record breaking several rules is counted once as invalid and once under each rule it breaks.

## Note on the API location

The Architecture Proposal (`docs/ARCHITECTURE_PROPOSAL.md`) suggested `services/trackflow-api/`. This milestone's brief requires `services/api/`, so the API lives there; the internal layout (routers, config, shared logic) follows the proposal.
