"""Makes the shared analysis module (packages/shared/python) importable.

The CLI in scripts/analyze.py imports the very same module, so the validation
rules and metrics are written once and used by both.
"""

import sys
from pathlib import Path

SHARED_PATH = Path(__file__).resolve().parents[3] / "packages" / "shared" / "python"
if str(SHARED_PATH) not in sys.path:
    sys.path.insert(0, str(SHARED_PATH))

from incident_analysis import (  # noqa: E402
    IncidentFileError,
    analyze_csv_bytes,
    metric_rows_to_csv,
)

__all__ = ["IncidentFileError", "analyze_csv_bytes", "metric_rows_to_csv"]
