# Shared Python modules

## `incident_analysis`

Validation rules and metrics for TrackFlow incident CSV files, defined once and used by:

- `scripts/analyze.py` (CLI, Phase 1)
- `services/api` (`POST /api/incidents/analyze`, `GET /api/incidents/results/export`)

| File | Responsibility |
|---|---|
| `rules.py` | Field names, countries, carriers per country, categories, statuses, score range and the invalid-record rules, exactly as in `docs/incidents-analysis/trackflow-BRIEFING.md` |
| `analyzer.py` | Reads the CSV, validates each record, counts invalid records per rule and computes the metrics on valid records only |
| `report.py` | Console report and the one-row-per-metric CSV export |

It uses only the Python standard library. Customer e-mails are never kept in the result.
