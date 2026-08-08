"""
Curriculum loading and candidate context building.

Loads curriculum.json and candidates.json, builds compact per-candidate
context strings for the system prompt. Each day entry includes:
- day number, title, type, tools, objectives
- candidate's result: passed/skipped/attempts
"""
import json
from pathlib import Path
from typing import Dict, List, Any, Optional

CURRICULUM_PATH = Path(__file__).parent.parent / "data" / "curriculum.json"
CANDIDATES_PATH = Path(__file__).parent.parent / "data" / "candidates.json"

_curriculum_cache: Optional[Dict] = None
_candidates_cache: Optional[Dict] = None


def load_curriculum() -> Dict[str, Any]:
    """Load and cache curriculum.json."""
    global _curriculum_cache
    if _curriculum_cache is None:
        with open(CURRICULUM_PATH, "r", encoding="utf-8") as f:
            _curriculum_cache = json.load(f)
    return _curriculum_cache


def load_candidates() -> Dict[str, Any]:
    """Load and cache candidates.json."""
    global _candidates_cache
    if _candidates_cache is None:
        with open(CANDIDATES_PATH, "r", encoding="utf-8") as f:
            _candidates_cache = json.load(f)
    return _candidates_cache


def get_candidate_by_id(candidate_id: str) -> Optional[Dict[str, Any]]:
    """Find a candidate by their member.id."""
    data = load_candidates()
    for c in data.get("candidates", []):
        if c["member"]["id"] == candidate_id:
            return c
    return None


def get_all_candidates() -> List[Dict[str, Any]]:
    """Return simplified candidate list for dropdown."""
    data = load_candidates()
    return [
        {
            "id": c["member"]["id"],
            "name": c["member"]["name"],
            "jobRole": c["member"]["jobRole"],
            "yearsExperience": c["member"]["yearsExperience"],
            "status": c["member"]["status"],
        }
        for c in data.get("candidates", [])
    ]


def build_day_lookup() -> Dict[int, Dict[str, Any]]:
    """Build a dict mapping day number -> day info from curriculum."""
    curriculum = load_curriculum()
    return {day["day"]: day for day in curriculum.get("days", [])}


def build_candidate_context(candidate: Dict[str, Any]) -> str:
    """
    Build a compact context string for the system prompt.
    Includes each day's curriculum info + candidate's mission result.
    """
    day_lookup = build_day_lookup()
    missions = {m["day"]: m for m in candidate.get("missions", [])}

    lines = []
    lines.append(f"CANDIDATE: {candidate['member']['name']} ({candidate['member']['jobRole']}, {candidate['member']['yearsExperience']} yrs exp)")
    lines.append(f"SIGNALS: commitDays={candidate['signals']['commitDays']}, missionsCompleted={candidate['signals']['missionsCompleted']}, missionsFirstTry={candidate['signals']['missionsFirstTry']}")
    lines.append("")
    lines.append("DAY-BY-DAY HISTORY:")

    for day_num in range(1, 32):
        day_info = day_lookup.get(day_num)
        mission = missions.get(day_num)

        if not day_info:
            continue

        title = day_info["title"]
        day_type = day_info["type"]
        tools = ", ".join(day_info.get("tools", []))
        objectives = "; ".join(day_info.get("objectives", []))

        if mission:
            if mission.get("skipped"):
                status = "SKIPPED"
            elif mission.get("passed"):
                status = f"PASSED (attempts: {mission.get('attempts', 1)})"
            else:
                status = f"FAILED (attempts: {mission.get('attempts', 1)})"
        else:
            status = "NOT_ATTEMPTED"

        lines.append(f"  Day {day_num:2d} | {title} | {day_type} | {status}")
        lines.append(f"    Tools: {tools}")
        lines.append(f"    Objectives: {objectives}")
        lines.append("")

    return "\n".join(lines)


def get_days_for_candidate(candidate: Dict[str, Any]) -> List[int]:
    """Return list of day numbers the candidate has mission data for."""
    missions = {m["day"]: m for m in candidate.get("missions", [])}
    return sorted(missions.keys())


def get_struggle_days(candidate: Dict[str, Any], threshold: int = 3) -> List[int]:
    """Return days where candidate had high attempts (>= threshold) or skipped."""
    missions = {m["day"]: m for m in candidate.get("missions", [])}
    struggle = []
    for day, m in missions.items():
        if m.get("skipped") or (m.get("attempts", 1) >= threshold):
            struggle.append(day)
    return sorted(struggle)


def get_easy_days(candidate: Dict[str, Any], max_attempts: int = 1) -> List[int]:
    """Return days where candidate passed on first try."""
    missions = {m["day"]: m for m in candidate.get("missions", [])}
    easy = []
    for day, m in missions.items():
        if m.get("passed") and m.get("attempts", 1) <= max_attempts:
            easy.append(day)
    return sorted(easy)