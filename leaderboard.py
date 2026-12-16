"""Thread-safe leaderboard and student roster persistence for Téli Játékportál."""

from __future__ import annotations

import json
import os
import threading
import time
from typing import Any

LEADERBOARD_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "leaderboard.json")
_LOCK = threading.RLock()

GRADE_11_ROSTER: list[str] = [
    "Tanuló 01",
    "Tanuló 02",
    "Tanuló 03",
    "Tanuló 04",
    "Tanuló 05",
    "Tanuló 06",
    "Tanuló 07",
    "Tanuló 08",
    "Tanuló 09",
    "Tanuló 10",
    "Tanuló 11",
    "Tanuló 12",
    "Tanuló 13",
    "Tanuló 14",
    "Tanuló 15",
    "Tanuló 16",
    "Tanuló 17",
    "Tanuló 18",
    "Tanuló 19",
    "Tanuló 20",
    "Tanuló 21",
    "Tanuló 22",
    "Tanuló 23",
    "Tanuló 24",
    "Tanuló 25",
    "Tanuló 26",
    "Tanuló 27",
    "Tanuló 28",
]

GAME_CATALOG: list[dict[str, Any]] = [
    {"key": "obby",      "name": "Téli Akadálypálya (3D)",        "kind": "completion", "maxProg": 6,     "unit": "szint"},
    {"key": "tycoon",    "name": "Hótakarító Szimulátor (3D)",    "kind": "completion", "maxProg": 8,     "unit": "zóna"},
    {"key": "td",        "name": "Hóvár Védelem",                 "kind": "completion", "maxProg": 20,    "unit": "hullám"},
    {"key": "coop",      "name": "Téli Páros Kaland (3D)",        "kind": "completion", "maxProg": 5,     "unit": "pálya"},
    {"key": "factory",   "name": "3D Automatizált Gyárváros",     "kind": "completion", "maxProg": 7,     "unit": "fázis"},
    {"key": "colony",    "name": "3D Téli Város & Citadella",     "kind": "completion", "maxProg": 4,     "unit": "Citadella"},
    {"key": "logistics", "name": "Logisztika & Úthálózat Mester", "kind": "completion", "maxProg": 80,    "unit": "szállítmány"},
    {"key": "openfront", "name": "Téli Front: Birodalom",         "kind": "completion", "maxProg": 80,    "unit": "% terület"},
    {"key": "machinegg", "name": "A Tojásgyár",                   "kind": "completion", "maxProg": 50000, "unit": "Ft"},
    {"key": "f1",        "name": "F1 3D Nagydíj",                 "kind": "points",     "maxProg": 10,    "unit": "futam"},
    {"key": "chess",     "name": "Sakk-Párbaj",                   "kind": "wins",       "maxProg": 1,     "unit": "győzelem"},
    {"key": "brawl",     "name": "Hócsata Aréna (3D)",            "kind": "wins",       "maxProg": 1,     "unit": "győzelem"},
    {"key": "connect4",  "name": "Négy a Sorban",                 "kind": "wins",       "maxProg": 1,     "unit": "győzelem"},
    {"key": "soccer",    "name": "Téli Foci Aréna (3D)",          "kind": "wins",       "maxProg": 1,     "unit": "győzelem"},
    {"key": "ludo",      "name": "Ki Nevet a Végén",              "kind": "wins",       "maxProg": 1,     "unit": "győzelem"},
    {"key": "practice",  "name": "Gyakorló",                      "kind": "practice",   "maxProg": 0,     "unit": "helyes"},
]
GAME_META_BY_KEY: dict[str, dict[str, Any]] = {g["key"]: g for g in GAME_CATALOG}

# Structure: records[grade][student_name][game_key] = {...}
_RECORDS: dict[str, dict[str, dict[str, dict[str, Any]]]] = {"9": {}, "11": {}, "12": {}}


def _load() -> None:
    if not os.path.isfile(LEADERBOARD_PATH):
        return
    try:
        with open(LEADERBOARD_PATH, "r", encoding="utf-8") as f:
            raw = json.load(f)
        if isinstance(raw, dict):
            for gr in ("9", "11", "12"):
                if isinstance(raw.get(gr), dict):
                    _RECORDS[gr] = raw[gr]
    except Exception:
        pass


def _save() -> None:
    try:
        with open(LEADERBOARD_PATH, "w", encoding="utf-8") as f:
            json.dump(_RECORDS, f, ensure_ascii=False, indent=2)
    except Exception:
        pass


_load()


def fmt_duration(sec: float) -> str:
    s = max(0, int(round(sec)))
    m, rem = divmod(s, 60)
    if m == 0:
        return f"{rem} mp"
    return f"{m} p {rem:02d} mp"


def _is_better_completion(new_rec: dict[str, Any], old_rec: dict[str, Any]) -> bool:
    nw = bool(new_rec.get("won"))
    ow = bool(old_rec.get("won"))
    if nw != ow:
        return nw
    if nw and ow:
        # Both completed: faster time is better (0 ignored if real > 0 exists)
        nt = float(new_rec.get("durationSec") or 999999)
        ot = float(old_rec.get("durationSec") or 999999)
        if nt != ot:
            return nt < ot
        return float(new_rec.get("scoreNum") or 0) > float(old_rec.get("scoreNum") or 0)
    # Neither completed: higher progress is better, tie-break by scoreNum, then faster time
    np_ = float(new_rec.get("progress") or 0)
    op_ = float(old_rec.get("progress") or 0)
    if np_ != op_:
        return np_ > op_
    ns = float(new_rec.get("scoreNum") or 0)
    os_ = float(old_rec.get("scoreNum") or 0)
    if ns != os_:
        return ns > os_
    return float(new_rec.get("durationSec") or 0) > float(old_rec.get("durationSec") or 0)


def submit_score(payload: dict[str, Any], persist: bool = True) -> dict[str, Any]:
    grade = str(payload.get("grade") or "9")
    if grade not in ("9", "11", "12"):
        grade = "9"
    name = str(payload.get("name") or "").strip()[:60]
    game = str(payload.get("game") or "").strip()
    if not name or game not in GAME_META_BY_KEY:
        return {"ok": False, "error": "Hiányzó tanulónév vagy érvénytelen játék."}

    meta = GAME_META_BY_KEY[game]
    kind = meta["kind"]
    won = bool(payload.get("won"))
    progress = float(payload.get("progress") or 0)
    progress_max = float(payload.get("progressMax") or meta["maxProg"] or 0)
    duration_sec = max(0.0, float(payload.get("durationSec") or 0))
    score_num = float(payload.get("scoreNum") or 0)
    tasks_solved = max(0, int(payload.get("tasksSolved") or 0))
    summary = str(payload.get("summary") or "").strip()[:120]

    with _LOCK:
        g_map = _RECORDS.setdefault(grade, {})
        stu_map = g_map.setdefault(name, {})
        old = stu_map.get(game)

        new_rec = {
            "grade": grade,
            "name": name,
            "game": game,
            "won": won,
            "progress": progress,
            "progressMax": progress_max,
            "durationSec": round(duration_sec, 1),
            "scoreNum": round(score_num, 1),
            "tasksSolved": tasks_solved,
            "wins": int(payload.get("wins") or (1 if won else 0)),
            "plays": int(payload.get("plays") or 1),
            "summary": summary,
            "updatedAt": int(time.time()),
        }

        if old is None:
            stu_map[game] = new_rec
        elif kind == "wins":
            merged = dict(old)
            merged["plays"] = int(old.get("plays") or 0) + (1 if payload.get("isResult") else 0)
            if merged["plays"] < 1:
                merged["plays"] = 1
            if won:
                merged["wins"] = int(old.get("wins") or 0) + 1
                merged["won"] = True
                ot = float(old.get("durationSec") or 999999)
                if duration_sec > 0 and (not old.get("won") or duration_sec < ot):
                    merged["durationSec"] = round(duration_sec, 1)
            merged["tasksSolved"] = max(int(old.get("tasksSolved") or 0), tasks_solved)
            merged["scoreNum"] = max(float(old.get("scoreNum") or 0), score_num)
            w = merged["wins"]
            merged["summary"] = f"{w} győzelem" + (f" · legjobb: {fmt_duration(merged['durationSec'])}" if w > 0 and merged.get("durationSec", 0) > 0 else "")
            merged["updatedAt"] = int(time.time())
            stu_map[game] = merged
        elif kind == "practice":
            merged = dict(old)
            merged["won"] = False
            merged["progress"] = max(float(old.get("progress") or 0), progress)
            merged["scoreNum"] = max(float(old.get("scoreNum") or 0), score_num)
            merged["tasksSolved"] = max(int(old.get("tasksSolved") or 0), tasks_solved)
            merged["durationSec"] = max(float(old.get("durationSec") or 0), round(duration_sec, 1))
            if summary:
                merged["summary"] = summary
            merged["updatedAt"] = int(time.time())
            stu_map[game] = merged
        elif kind == "points":
            merged = dict(old)
            merged["won"] = bool(old.get("won") or won)
            old_pts = float(old.get("scoreNum") or 0)
            old_prog = float(old.get("progress") or 0)
            if score_num > old_pts or (score_num == old_pts and progress > old_prog) or (won and not old.get("won")):
                merged["scoreNum"] = round(score_num, 1)
                merged["progress"] = max(old_prog, progress)
                merged["durationSec"] = round(duration_sec, 1)
                if summary:
                    merged["summary"] = summary
            merged["tasksSolved"] = max(int(old.get("tasksSolved") or 0), tasks_solved)
            merged["updatedAt"] = int(time.time())
            stu_map[game] = merged
        else:
            # Completion-based game
            best = dict(new_rec) if _is_better_completion(new_rec, old) else dict(old)
            best["tasksSolved"] = max(int(old.get("tasksSolved") or 0), tasks_solved)
            best["plays"] = int(old.get("plays") or 1) + (1 if won else 0)
            stu_map[game] = best

        if persist:
            _save()
        return {"ok": True, "record": stu_map[game]}


def get_leaderboard(grade: str = "11") -> dict[str, Any]:
    g = str(grade or "11")
    if g not in ("9", "11", "12"):
        g = "11"
    with _LOCK:
        g_map = _RECORDS.get(g, {})
        copied = {stu: {gm: dict(rec) for gm, rec in games.items()} for stu, games in g_map.items()}
        return {
            "ok": True,
            "grade": g,
            "roster11": list(GRADE_11_ROSTER),
            "games": list(GAME_CATALOG),
            "records": copied,
        }


def clear_leaderboard(grade: str | None = None, persist: bool = True) -> None:
    with _LOCK:
        if grade in ("9", "11", "12"):
            _RECORDS[grade] = {}
        else:
            for gr in ("9", "11", "12"):
                _RECORDS[gr] = {}
        if persist:
            _save()
