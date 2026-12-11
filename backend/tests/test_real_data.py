"""Pytest suite for W1 Real-Data (Tethys / Stand-in) pipeline, APIs, and size guard."""

import os
import json
import gzip
from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_processed_artifacts_size_under_15mb():
    pdir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "data", "processed"))
    total_bytes = 0
    for root, _, files in os.walk(pdir):
        for fn in files:
            total_bytes += os.path.getsize(os.path.join(root, fn))
    assert total_bytes > 0
    assert total_bytes < 15 * 1024 * 1024, f"Processed artifacts too large: {total_bytes} bytes"


def test_null_preservation_and_hourly_grid():
    pdir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "data", "processed"))
    with gzip.open(os.path.join(pdir, "tethys_buildings.json.gz"), "rt", encoding="utf-8") as f:
        data = json.load(f)
    b1 = data["bldg_1"]
    assert len(b1["t"]) == len(b1["litres"])
    # Ensure unknown hours remain None (never filled)
    assert any(v is None for v in b1["litres"]), "Expected preserved null hours in Tethys-schema data"


def test_real_api_endpoints_and_practice_fault():
    r_b = client.get("/api/real/buildings")
    assert r_b.status_code == 200
    b_json = r_b.json()
    assert len(b_json["buildings"]) == 6
    assert "source_label" in b_json

    r_s = client.get("/api/real/series?building=bldg_1&limit=168")
    assert r_s.status_code == 200
    assert len(r_s.json()["points"]) == 168

    r_e = client.get("/api/real/events")
    assert r_e.status_code == 200
    assert "events" in r_e.json()

    r_n = client.get("/api/real/night-trend?building=bldg_1")
    assert r_n.status_code == 200
    assert len(r_n.json()["series"]) > 0

    r_v = client.get("/api/real/validation")
    assert r_v.status_code == 200
    assert len(r_v.json()["sensitivity_by_leak_size"]) == 4

    # Stateless practice fault (deterministic for same inputs)
    p1 = client.post("/api/real/practice-fault", json={"building_id": "bldg_1", "fault_type": "night_leak", "magnitude_l_h": 1000, "nights": 3})
    p2 = client.post("/api/real/practice-fault", json={"building_id": "bldg_1", "fault_type": "night_leak", "magnitude_l_h": 1000, "nights": 3})
    assert p1.status_code == 200
    assert p1.json()["caught"] == p2.json()["caught"]
    assert p1.json()["caught_hours"] == p2.json()["caught_hours"]
