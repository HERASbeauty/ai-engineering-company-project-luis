"""Console report and CSV export (one row per metric). No e-mails, ever."""

from __future__ import annotations

import csv
import io
from typing import Any

WIDTH = 60


def _line(label: str, value: Any, extra: str = "", prefix: str = "  ├─ ", width: int = 34) -> str:
    dots = "." * max(2, width - len(label))
    return f"{prefix}{label} {dots} {str(value):>3}{extra}"


def _tree(items: list[tuple[str, Any, str]]) -> list[str]:
    lines = []
    for index, (label, value, extra) in enumerate(items):
        prefix = "  └─ " if index == len(items) - 1 else "  ├─ "
        lines.append(_line(label, value, extra, prefix))
    return lines


def format_console_report(result: dict[str, Any], source_name: str) -> str:
    totals = result["totals"]
    out = [
        "=" * WIDTH,
        "  TRACKFLOW — INCIDENT REPORT ANALYSIS",
        f"  Source file: {source_name}",
        "=" * WIDTH,
        "",
        f"TOTAL RECORDS IN FILE {'.' * 10} {totals['total_records']}",
        *_tree(
            [
                ("Valid records", totals["valid_records"], ""),
                ("Invalid / incomplete", totals["invalid_records"], ""),
            ]
        ),
        "",
        "INVALID RECORDS BREAKDOWN",
    ]
    triggered = [r for r in result["invalid_breakdown"] if r["count"]]
    if triggered:
        out += _tree([(r["label"], r["count"], "") for r in triggered])
        out.append("  (a record breaking several rules is counted once per rule)")
    else:
        out.append("  └─ No invalid records")

    for title, key in (
        ("BREAKDOWN BY CATEGORY (valid records)", "by_category"),
        ("BREAKDOWN BY STATUS (valid records)", "by_status"),
        ("BREAKDOWN BY COUNTRY (valid records)", "by_country"),
    ):
        out += ["", title]
        out += _tree([(r["key"], r["count"], f"  ({r['percentage']:.1f}%)") for r in result[key]])

    sat = result["satisfaction"]
    average = "n/a" if sat["average_score"] is None else f"{sat['average_score']:.2f}"
    out += [
        "",
        "SATISFACTION INDEX (closed incidents)",
        f"  Scored incidents: {sat['scored_incidents']} of {sat['closed_incidents']}",
        f"  Average score: {average} / {sat['max_score']:.2f}",
        *_tree([(f"Score {d['score']} ({d['label']})", d["count"], "") for d in sat["distribution"]]),
        "",
        "=" * WIDTH,
    ]
    return "\n".join(out)


def metric_rows(result: dict[str, Any]) -> list[dict[str, Any]]:
    """One row per metric: metric, value, percentage (blank when not applicable)."""
    totals = result["totals"]
    total = totals["total_records"]
    rows: list[dict[str, Any]] = [
        {"metric": "total_records", "value": total, "percentage": ""},
        {"metric": "valid_records", "value": totals["valid_records"],
         "percentage": round(totals["valid_records"] * 100 / total, 1) if total else ""},
        {"metric": "invalid_records", "value": totals["invalid_records"],
         "percentage": round(totals["invalid_records"] * 100 / total, 1) if total else ""},
    ]
    rows += [{"metric": f"invalid.{r['rule']}", "value": r["count"], "percentage": ""}
             for r in result["invalid_breakdown"]]
    for prefix, key in (("category", "by_category"), ("status", "by_status"), ("country", "by_country")):
        rows += [{"metric": f"{prefix}.{r['key']}", "value": r["count"], "percentage": r["percentage"]}
                 for r in result[key]]
    sat = result["satisfaction"]
    rows += [
        {"metric": "satisfaction.closed_incidents", "value": sat["closed_incidents"], "percentage": ""},
        {"metric": "satisfaction.scored_incidents", "value": sat["scored_incidents"], "percentage": ""},
        {"metric": "satisfaction.average_score",
         "value": "" if sat["average_score"] is None else f"{sat['average_score']:.2f}", "percentage": ""},
    ]
    rows += [{"metric": f"satisfaction.score_{d['score']}", "value": d["count"], "percentage": ""}
             for d in sat["distribution"]]
    return rows


def metric_rows_to_csv(result: dict[str, Any]) -> str:
    buffer = io.StringIO()
    writer = csv.DictWriter(buffer, fieldnames=["metric", "value", "percentage"], lineterminator="\n")
    writer.writeheader()
    writer.writerows(metric_rows(result))
    return buffer.getvalue()
