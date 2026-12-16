"""TrackFlow incident file analyzer (Phase 1 CLI).

Usage:
    python scripts/analyze.py scripts/incidents-trackflow.csv

The validation rules and metrics live in packages/shared/python/incident_analysis,
the same module used by the API in services/api.
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(REPO_ROOT / "packages" / "shared" / "python"))

from incident_analysis import (  # noqa: E402
    IncidentFileError,
    analyze_csv_path,
    format_console_report,
    metric_rows_to_csv,
)

YES_ANSWERS = {"y", "yes", "s", "si", "sí"}


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Analyze a TrackFlow incident CSV file.")
    parser.add_argument("csv_path", help="Path to the incidents CSV file")
    parser.add_argument(
        "--output",
        default="results.csv",
        help="Where to save the exported results (default: results.csv)",
    )
    return parser.parse_args(argv)


def ask_export() -> bool:
    try:
        answer = input("Export results to CSV? [y / n]: ")
    except EOFError:
        return False
    return answer.strip().lower() in YES_ANSWERS


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    path = Path(args.csv_path)
    if not path.is_file():
        print(f"Error: file not found: {path}", file=sys.stderr)
        return 1

    try:
        result = analyze_csv_path(path)
    except IncidentFileError as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 1

    print(format_console_report(result, path.name))

    if ask_export():
        output = Path(args.output)
        output.write_text(metric_rows_to_csv(result), encoding="utf-8")
        print(f"Results exported to {output} (one row per metric, no customer data).")
    else:
        print("Export skipped.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
