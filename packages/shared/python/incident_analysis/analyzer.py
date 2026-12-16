"""Validation and metrics for TrackFlow incident CSV files.

Customer e-mail addresses are read only to check that the field is valid.
They are never stored in the result, so they can never reach any output.
"""

from __future__ import annotations

import csv
import io
import re
from collections import Counter
from datetime import date
from pathlib import Path
from typing import Any, Iterable

from . import rules

_INCIDENT_ID = re.compile(rules.INCIDENT_ID_PATTERN)
_DATE = re.compile(rules.DATE_PATTERN)
_ALL_CARRIERS = {c for carriers in rules.CARRIERS_BY_COUNTRY.values() for c in carriers}


class IncidentFileError(ValueError):
    """The file cannot be analysed at all (empty, not CSV, wrong columns...)."""


def _clean(value: Any) -> str:
    return "" if value is None else str(value).strip()


def _is_valid_date(value: str) -> bool:
    if not _DATE.fullmatch(value):
        return False
    try:
        date.fromisoformat(value)
    except ValueError:
        return False
    return True


def _parse_score(value: str) -> int | None:
    """Returns the score as int, or raises ValueError if it is not an integer."""
    if value == "":
        return None
    return int(value)


def validate_record(record: dict[str, Any]) -> list[str]:
    """Returns the ids of every rule the record breaks (empty list = valid)."""
    row = {field: _clean(record.get(field)) for field in rules.REQUIRED_COLUMNS}
    errors: list[str] = []

    if not _INCIDENT_ID.fullmatch(row["incident_id"]):
        errors.append("invalid_incident_id")
    if not _is_valid_date(row["date"]):
        errors.append("invalid_date")

    country = row["country"]
    if country not in rules.COUNTRIES:
        errors.append("invalid_country")
    if row["customer_type"] not in rules.CUSTOMER_TYPES:
        errors.append("invalid_customer_type")
    if len(row["tracking_number"]) < rules.MIN_TRACKING_LENGTH:
        errors.append("invalid_tracking_number")

    # Empty, unknown, or not operating in the declared country.
    if country in rules.COUNTRIES:
        carrier_ok = row["carrier"] in rules.CARRIERS_BY_COUNTRY[country]
    else:
        carrier_ok = row["carrier"] in _ALL_CARRIERS
    if not carrier_ok:
        errors.append("carrier_country_mismatch")

    if row["category"] not in rules.CATEGORIES:
        errors.append("invalid_category")
    if len(row["description"]) < rules.MIN_DESCRIPTION_LENGTH:
        errors.append("invalid_description")
    if row["status"] not in rules.STATUSES:
        errors.append("invalid_status")
    if "@" not in row["customer_email"]:
        errors.append("invalid_email")

    try:
        score = _parse_score(row["satisfaction_score"])
    except ValueError:
        errors.append("score_out_of_range")
    else:
        if score is None:
            if row["status"] == "CLOSED":
                errors.append("closed_without_score")
        elif not rules.SCORE_MIN <= score <= rules.SCORE_MAX:
            errors.append("score_out_of_range")

    return errors


def _percentage(part: int, whole: int) -> float:
    return round(part * 100 / whole, 1) if whole else 0.0


def _breakdown(counter: Counter, keys: Iterable[str], total: int) -> list[dict[str, Any]]:
    return [
        {"key": key, "count": counter.get(key, 0), "percentage": _percentage(counter.get(key, 0), total)}
        for key in keys
    ]


def analyze_rows(records: Iterable[dict[str, Any]]) -> dict[str, Any]:
    """Validates every record and computes the BRIEFING metrics on valid records only."""
    total = 0
    invalid_records = 0
    rule_counts: Counter = Counter()
    invalid_examples: list[dict[str, Any]] = []
    valid: list[dict[str, str]] = []

    for line_number, record in enumerate(records, start=2):  # line 1 is the header
        total += 1
        errors = validate_record(record)
        if errors:
            invalid_records += 1
            rule_counts.update(errors)
            # Only non-sensitive identifiers are kept; never the e-mail.
            invalid_examples.append(
                {
                    "line": line_number,
                    "incident_id": _clean(record.get("incident_id")) or None,
                    "rules": errors,
                }
            )
        else:
            valid.append(
                {
                    "category": _clean(record.get("category")),
                    "status": _clean(record.get("status")),
                    "country": _clean(record.get("country")),
                    "score": _clean(record.get("satisfaction_score")),
                }
            )

    valid_count = len(valid)
    categories = Counter(r["category"] for r in valid)
    statuses = Counter(r["status"] for r in valid)
    countries = Counter(r["country"] for r in valid)

    closed = [r for r in valid if r["status"] == "CLOSED"]
    scores = [int(r["score"]) for r in closed if r["score"]]
    distribution = Counter(scores)
    average = round(sum(scores) / len(scores), 2) if scores else None

    return {
        "totals": {
            "total_records": total,
            "valid_records": valid_count,
            "invalid_records": invalid_records,
        },
        "invalid_breakdown": [
            {"rule": rule_id, "label": label, "count": rule_counts.get(rule_id, 0)}
            for rule_id, label in rules.INVALID_RULES.items()
        ],
        "invalid_records_detail": invalid_examples,
        "by_category": _breakdown(categories, rules.CATEGORIES, valid_count),
        "by_status": _breakdown(statuses, rules.STATUSES, valid_count),
        "by_country": _breakdown(countries, rules.COUNTRIES, valid_count),
        "satisfaction": {
            "closed_incidents": len(closed),
            "scored_incidents": len(scores),
            "average_score": average,
            "max_score": rules.SCORE_MAX,
            "distribution": [
                {"score": s, "label": rules.SCORE_LABELS[s], "count": distribution.get(s, 0)}
                for s in range(rules.SCORE_MIN, rules.SCORE_MAX + 1)
            ],
        },
    }


def _read_csv_text(text: str) -> list[dict[str, Any]]:
    if not text.strip():
        raise IncidentFileError("The file is empty.")
    try:
        reader = csv.DictReader(io.StringIO(text))
        header = [h.strip() for h in (reader.fieldnames or [])]
        missing = [c for c in rules.REQUIRED_COLUMNS if c not in header]
        if missing:
            raise IncidentFileError(
                "The file is not a TrackFlow incident CSV. Missing columns: " + ", ".join(missing)
            )
        reader.fieldnames = header
        rows = list(reader)
    except csv.Error as exc:
        raise IncidentFileError(f"The file is not valid CSV: {exc}") from exc
    if not rows:
        raise IncidentFileError("The file has a header but no incident rows.")
    return rows


def analyze_csv_bytes(content: bytes) -> dict[str, Any]:
    if not content:
        raise IncidentFileError("The file is empty.")
    try:
        text = content.decode("utf-8-sig")
    except UnicodeDecodeError as exc:
        raise IncidentFileError("The file is not UTF-8 text. Export the CSV as UTF-8.") from exc
    return analyze_rows(_read_csv_text(text))


def analyze_csv_path(path: str | Path) -> dict[str, Any]:
    return analyze_csv_bytes(Path(path).read_bytes())
