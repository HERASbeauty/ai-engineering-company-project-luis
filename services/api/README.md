# TrackFlow API (`services/api`)

FastAPI backend for TrackFlow. First module: **incident file analysis** for the Customer Experience team (Valentina Cruz).

The validation rules and metrics are **not** implemented here: the router imports the shared module in `packages/shared/python/incident_analysis`, the same one used by `scripts/analyze.py`. Both always give the same numbers.

## Run

```bash
cd services/api
cp .env.example .env      # optional: CORS origins and upload limit
uv sync
uv run uvicorn app.main:app --reload --port 8000
```

Interactive docs: http://localhost:8000/docs

## Endpoints

| Method | Path | Success | Errors |
|---|---|---|---|
| POST | `/api/incidents/analyze` | 200, JSON summary (totals, invalid breakdown, category, status, country, satisfaction) | 400 empty / not UTF-8 / no rows, 413 too large, 415 not a `.csv`, 422 missing TrackFlow columns |
| GET | `/api/incidents/results/export` | 200, `text/csv` attachment, one row per metric (`metric,value,percentage`) | 404 if no analysis has been run yet |
| GET | `/health` | 200 `{"status": "ok"}` | |

Upload the file as `multipart/form-data` in a field named `file`:

```bash
curl -F "file=@../../scripts/incidents-trackflow.csv" http://localhost:8000/api/incidents/analyze
curl -OJ http://localhost:8000/api/incidents/results/export
```

## Privacy

`customer_email` is only read to check that it is valid. It is never stored in the result, returned in JSON or written to the export (Valentina's requirement: "no customer emails in any output, ever"). Invalid rows are reported by line number and `incident_id` only.

## Tests

```bash
uv run pytest
```

The tests check the official sample against the BRIEFING values, the export, the error codes, the extra validation rules, CORS and that no `@` appears in any output.

## Structure

```text
services/api/
├── app/
│   ├── main.py              # app factory, CORS, routers
│   ├── config.py            # CORS_ORIGINS, MAX_UPLOAD_MB from .env
│   ├── shared.py            # imports packages/shared/python/incident_analysis
│   └── routers/incidents.py # /api/incidents/analyze and /results/export
└── tests/test_incidents.py
```
