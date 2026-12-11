"""Strict Work-Order State Machine for AquaBaseline Field.
Enforces legal transitions and raises HTTPException(409) on illegal transitions.
"""

from fastapi import HTTPException
from typing import Dict, Set

ALLOWED_TRANSITIONS: Dict[str, Set[str]] = {
    "new": {"acknowledged", "closed_false_alarm", "closed_meter_error"},
    "acknowledged": {"en_route", "inspecting", "closed_false_alarm", "closed_meter_error"},
    "en_route": {"inspecting", "closed_false_alarm", "closed_meter_error"},
    "inspecting": {"fixed_pending_verification", "closed_false_alarm", "closed_meter_error"},
    "fixed_pending_verification": {"verified", "reopened"},
    "reopened": {"inspecting", "fixed_pending_verification", "closed_false_alarm", "closed_meter_error"},
    "verified": set(),
    "closed_false_alarm": set(),
    "closed_meter_error": set(),
}


def validate_transition(from_status: str, to_status: str) -> None:
    if from_status == to_status:
        return
    allowed = ALLOWED_TRANSITIONS.get(from_status, set())
    if to_status not in allowed:
        raise HTTPException(
            status_code=409,
            detail=f"Illegal work-order transition from '{from_status}' to '{to_status}'. Allowed: {sorted(allowed)}",
        )

