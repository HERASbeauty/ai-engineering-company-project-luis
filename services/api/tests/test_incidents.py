from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.routers.incidents import reset_last_analysis

SAMPLE = Path(__file__).resolve().parents[3] / "scripts" / "incidents-trackflow.csv"
HEADER = (
    "incident_id,date,country,customer_type,tracking_number,carrier,category,"
    "description,status,customer_email,satisfaction_score\n"
)

client = TestClient(app)


@pytest.fixture(autouse=True)
def _reset():
    reset_last_analysis()


def upload(content: bytes, name: str = "incidents.csv", content_type: str = "text/csv"):
    return client.post("/api/incidents/analyze", files={"file": (name, content, content_type)})


def counts(items, key="key"):
    return {item[key]: item["count"] for item in items}


def test_official_sample_matches_briefing():
    response = upload(SAMPLE.read_bytes(), "incidents-trackflow.csv")
    assert response.status_code == 200
    data = response.json()
    assert data["totals"] == {"total_records": 100, "valid_records": 95, "invalid_records": 5}
    assert {k: v for k, v in counts(data["invalid_breakdown"], "rule").items() if v} == {
        "invalid_tracking_number": 1,
        "carrier_country_mismatch": 1,
        "invalid_category": 1,
        "invalid_email": 1,
        "closed_without_score": 1,
    }
    assert counts(data["by_category"]) == {
        "LOST_PARCEL": 14, "DELAYED_DELIVERY": 38, "WRONG_ADDRESS": 19,
        "RETURN_REQUEST": 17, "DAMAGE": 7,
    }
    assert counts(data["by_status"]) == {"OPEN": 29, "CLOSED": 52, "DISCARDED": 14}
    assert counts(data["by_country"]) == {"US": 50, "ES": 45}
    sat = data["satisfaction"]
    assert sat["scored_incidents"] == 52 and sat["average_score"] == 3.06
    assert [d["count"] for d in sat["distribution"]] == [6, 11, 15, 14, 6]


def test_no_email_in_any_output():
    upload(SAMPLE.read_bytes())
    analysis = client.post(
        "/api/incidents/analyze", files={"file": ("a.csv", SAMPLE.read_bytes(), "text/csv")}
    ).text
    export = client.get("/api/incidents/results/export").text
    assert "@" not in analysis and "@" not in export


def test_export_is_downloadable_csv():
    upload(SAMPLE.read_bytes())
    response = client.get("/api/incidents/results/export")
    assert response.status_code == 200
    assert response.headers["content-type"].startswith("text/csv")
    assert "attachment" in response.headers["content-disposition"]
    lines = response.text.splitlines()
    assert lines[0] == "metric,value,percentage"
    assert "satisfaction.average_score,3.06," in lines


def test_export_before_any_analysis_is_404():
    assert client.get("/api/incidents/results/export").status_code == 404


@pytest.mark.parametrize(
    "content,name,content_type,expected",
    [
        (b"", "incidents.csv", "text/csv", 400),
        (b"\n\n", "incidents.csv", "text/csv", 400),
        (HEADER.encode(), "incidents.csv", "text/csv", 400),
        (b"name,age\nAna,3\n", "incidents.csv", "text/csv", 422),
        (b"\xff\xfe\x00bad", "incidents.csv", "text/csv", 400),
        (b"%PDF-1.4", "report.pdf", "application/pdf", 415),
    ],
)
def test_input_errors_return_clear_http_errors(content, name, content_type, expected):
    response = upload(content, name, content_type)
    assert response.status_code == expected
    assert isinstance(response.json()["detail"], str)


def test_extra_rules_flag_invalid_values():
    rows = (
        "TRF-000001,2024-02-30,US,B2C,ABCDEFGHIJ,UPS,DAMAGE,Box crushed badly,OPEN,a@b.com,\n"
        "TRF-000002,2024-01-02,ES,B2B,ABCDEFGHIJ,SEUR,DAMAGE,Box crushed badly,CLOSED,a@b.com,9\n"
        "TRF-000003,2024-01-02,ES,B2B,ABCDEFGHIJ,SEUR,DAMAGE,Box crushed badly,PENDING,a@b.com,\n"
        "TRF-000004,2024-01-02,FR,B2B,ABCDEFGHIJ,SEUR,DAMAGE,ok,OPEN,a@b.com,\n"
        "TRF-000005,2024-01-02,ES,B2B,ABCDEFGHIJ,SEUR,DAMAGE,Box crushed badly,CLOSED,a@b.com,4\n"
    )
    data = upload((HEADER + rows).encode()).json()
    assert data["totals"] == {"total_records": 5, "valid_records": 1, "invalid_records": 4}
    flagged = {k: v for k, v in counts(data["invalid_breakdown"], "rule").items() if v}
    assert flagged == {
        "invalid_date": 1,
        "score_out_of_range": 1,
        "invalid_status": 1,
        "invalid_country": 1,
        "invalid_description": 1,
    }


def test_cors_allows_backoffice_origin():
    response = client.options(
        "/api/incidents/analyze",
        headers={"Origin": "http://localhost:3001", "Access-Control-Request-Method": "POST"},
    )
    assert response.headers.get("access-control-allow-origin") == "http://localhost:3001"
