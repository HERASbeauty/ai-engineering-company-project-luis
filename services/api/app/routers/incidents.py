from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, File, HTTPException, UploadFile, status
from fastapi.responses import Response

from app.config import get_settings
from app.shared import IncidentFileError, analyze_csv_bytes, metric_rows_to_csv

router = APIRouter(prefix="/api/incidents", tags=["incidents"])

ACCEPTED_CONTENT_TYPES = {
    "text/csv",
    "application/csv",
    "application/vnd.ms-excel",  # how some browsers label .csv files
    "text/plain",
    "application/octet-stream",
}

# Last analysis kept in memory for the export endpoint (no customer data inside).
_last_analysis: dict[str, Any] | None = None


@router.post(
    "/analyze",
    summary="Analyze a TrackFlow incident CSV",
    description=(
        "Upload the incidents CSV as multipart/form-data in a field named `file`. "
        "Returns totals, invalid-record breakdown, category, status and country "
        "breakdowns, and the satisfaction index. Customer e-mails are never returned."
    ),
    responses={
        400: {"description": "Empty file, not UTF-8 or not valid CSV"},
        413: {"description": "File too large"},
        415: {"description": "Not a CSV file"},
        422: {"description": "CSV without the required TrackFlow columns"},
    },
)
async def analyze_incidents(file: UploadFile = File(...)) -> dict[str, Any]:
    global _last_analysis
    settings = get_settings()

    filename = file.filename or "incidents.csv"
    if not filename.lower().endswith(".csv") or (
        file.content_type and file.content_type not in ACCEPTED_CONTENT_TYPES
    ):
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail="Only .csv files are accepted.",
        )

    content = await file.read(settings.max_upload_bytes + 1)
    if len(content) > settings.max_upload_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"The file is larger than {settings.max_upload_bytes // (1024 * 1024)} MB.",
        )

    try:
        result = analyze_csv_bytes(content)
    except IncidentFileError as exc:
        message = str(exc)
        code = (
            422  # Unprocessable Content
            if message.startswith("The file is not a TrackFlow incident CSV")
            else status.HTTP_400_BAD_REQUEST
        )
        raise HTTPException(status_code=code, detail=message) from exc

    response = {
        "source_file": filename,
        "analyzed_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        **result,
    }
    _last_analysis = response
    return response


@router.get(
    "/results/export",
    summary="Download the last analysis as CSV",
    description="One row per metric (metric, value, percentage). No customer data.",
    response_class=Response,
    responses={
        200: {"content": {"text/csv": {}}, "description": "CSV file"},
        404: {"description": "No analysis has been run yet"},
    },
)
def export_last_results() -> Response:
    if _last_analysis is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No analysis available yet. Upload a file to /api/incidents/analyze first.",
        )
    return Response(
        content=metric_rows_to_csv(_last_analysis),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="incidents-results.csv"'},
    )


def reset_last_analysis() -> None:
    """Test helper."""
    global _last_analysis
    _last_analysis = None
