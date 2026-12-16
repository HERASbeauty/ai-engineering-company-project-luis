"""Shared incident-file analysis for TrackFlow.

Used by both the CLI (scripts/analyze.py) and the API (services/api), so the
validation rules and metrics are defined in exactly one place.
"""

from .analyzer import IncidentFileError, analyze_csv_bytes, analyze_csv_path, analyze_rows
from .report import format_console_report, metric_rows, metric_rows_to_csv

__all__ = [
    "IncidentFileError",
    "analyze_csv_bytes",
    "analyze_csv_path",
    "analyze_rows",
    "format_console_report",
    "metric_rows",
    "metric_rows_to_csv",
]
