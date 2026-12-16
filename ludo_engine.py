"""4-player online Ki nevet a végén (Ludo) engine with task-gated rolls."""

from __future__ import annotations

import random
import secrets
import threading
import time
from typing import Any

import tasks_data

COLORS = ["red", "green", "yellow", "blue"]
COLOR_NAMES = {
    "red": "Piros",
    "green": "Zöld",
    "yellow": "Sárga",
    "blue": "Kék",
}
START_POS = {
    "red": 0,
    "green": 13,
    "yellow": 26,
    "blue": 39,
}
# Start squares + star safe squares on the 52-cell outer loop
SAFE_TRACK_INDICES = {0, 8, 13, 21, 26, 34, 39, 47}
CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"


def global_track_index(color: str, progress: int) -> int | None:
    if 0 <= progress <= 50:
        return (START_POS[color] + progress) % 52
    return None


class LudoGame:
    def __init__(self, grade: str = "9") -> None:
        self.grade = str(grade or "9")
        self.started = False
        self.seats: list[dict[str, Any]] = []  # ordered list of {color, name, token, is_bot}
        self.pawns: dict[str, list[int]] = {c: [-1, -1, -1, -1] for c in COLORS}
        self.turn_idx = 0
        self.phase = "lobby"  # lobby | roll | task | move | over
        self.dice: int | None = None
        self.roll_seq = 0
        self.last_rolled_dice: int | None = None
        self.last_rolled_by: str = ""
        self.consecutive_sixes = 0
        self.pending_task: dict[str, Any] | None = None
        self.recent_task_ids: list[str] = []
        self.wrong_streak: dict[str, int] = {c: 0 for c in COLORS}
        self.stats: dict[str, dict[str, int]] = {
            c: {"correct": 0, "wrong": 0, "captures": 0, "rolls": 0} for c in COLORS
        }
        self.winner: str | None = None
        self.win_reason = ""
        self.log: list[dict[str, Any]] = []

    def add_log(self, text: str, kind: str = "info") -> None:
        self.log.append({"text": text, "kind": kind})
        if len(self.log) > 36:
            self.log = self.log[-36:]

    def add_player(self, name: str, is_bot: bool = False) -> tuple[bool, Any]:
        if self.started:
            return False, "A játék már elindult."
        if len(self.seats) >= 4:
            return False, "A szoba megtelt (maximum 4 játékos)."
        color = COLORS[len(self.seats)]
        token = f"BOT_{color}" if is_bot else secrets.token_urlsafe(16)
        clean_name = (name or "").strip()[:18] or f"{COLOR_NAMES[color]} játékos"
        seat = {"color": color, "name": clean_name, "token": token, "is_bot": is_bot}
        self.seats.append(seat)
        self.add_log(f"{clean_name} ({COLOR_NAMES[color]}) csatlakozott a szobához.", "good")
        return True, seat

    def seat_by_token(self, token: str) -> dict[str, Any] | None:
        for s in self.seats:
            if s["token"] == token:
                return s
        return None

    def current_seat(self) -> dict[str, Any] | None:
        if not self.seats:
            return None
        return self.seats[self.turn_idx % len(self.seats)]

    def start_game(self, token: str) -> tuple[bool, str]:
        if not self.seats or self.seats[0]["token"] != token:
            return False, "Csak a szobagazda (1. játékos) indíthatja a meccset."
        if len(self.seats) < 2:
            return False, "Legalább 2 játékos kell (hívj meg társat vagy adj hozzá Botot)!"
        if self.started:
            return True, "Már fut."
        self.started = True
        self.turn_idx = 0
        self.phase = "roll"
        self.dice = None
        self.last_rolled_dice = None
        self.last_rolled_by = ""
        self.consecutive_sixes = 0
        self.pending_task = None
        self.winner = None
        self.win_reason = ""
        self.add_log(f"A játszma elindult ({len(self.seats)} játékos)! {self.seats[0]['name']} kezd.", "good")
        return True, "OK"

    def legal_pawns(self, color: str, dice_val: int) -> list[int]:
        res = []
        for idx, prog in enumerate(self.pawns[color]):
            if prog == -1:
                if dice_val == 6:
                    res.append(idx)
            elif 0 <= prog < 56 and prog + dice_val <= 56:
                res.append(idx)
        return res

    def _draw_next_task(self) -> dict[str, Any]:
        excl = ",".join(self.recent_task_ids) if self.recent_task_ids else None
        task = tasks_data.draw_task("mixed", exclude_id=excl, grade=self.grade)
        tid = task["id"]
        if tid in self.recent_task_ids:
            self.recent_task_ids.remove(tid)
        self.recent_task_ids.append(tid)
        if len(self.recent_task_ids) > 15:
            self.recent_task_ids.pop(0)
        return task

    def _advance_turn(self) -> None:
        self.turn_idx = (self.turn_idx + 1) % len(self.seats)
        self.phase = "roll"
        self.dice = None
        self.last_rolled_dice = None
        self.last_rolled_by = ""
        self.consecutive_sixes = 0
        self.pending_task = None

    def roll_dice(self, token: str, forced_dice: int | None = None) -> tuple[bool, Any]:
        if not self.started or self.winner:
            return False, "A játék nincs aktív állapotban."
        seat = self.current_seat()
        if not seat or seat["token"] != token:
            return False, "Most nem te következel!"
        if self.phase != "roll":
            return False, "Előbb fejezd be az aktuális lépést vagy feladatot!"

        d = int(forced_dice) if forced_dice is not None else random.randint(1, 6)
        self.dice = d
        self.roll_seq += 1
        self.last_rolled_dice = d
        self.last_rolled_by = seat["name"]
        self.stats[seat["color"]]["rolls"] += 1
        self.pending_task = self._draw_next_task()
        self.phase = "task"
        self.add_log(f"{seat['name']} dobott: {d} — feladat megoldása szükséges.", "info")
        return True, {"dice": d, "task": tasks_data.public_task_payload(self.pending_task)}

    def submit_task(self, token: str, submission: Any) -> dict[str, Any]:
        if not self.started or self.winner:
            return {"ok": False, "message": "A játék véget ért."}
        seat = self.current_seat()
        if not seat or seat["token"] != token:
            return {"ok": False, "message": "Most nem te következel."}
        if self.phase != "task" or not self.pending_task or self.dice is None:
            return {"ok": False, "message": "Nincs aktív feladat."}

        color = seat["color"]
        task_id = self.pending_task["id"]
        ok, expl = tasks_data.check_task_answer(task_id, submission)
        self.pending_task = None

        if not ok:
            self.stats[color]["wrong"] += 1
            self.wrong_streak[color] += 1
            ws = self.wrong_streak[color]
            extra_pen = ""
            if ws >= 3:
                # 3+ wrong streak penalty: push furthest outside pawn back 4 squares (or to base)
                outside = [(i, p) for i, p in enumerate(self.pawns[color]) if 0 <= p <= 50]
                if outside:
                    pi, cur_p = max(outside, key=lambda x: x[1])
                    if cur_p < 4:
                        self.pawns[color][pi] = -1
                        extra_pen = " és egy bábud visszakerült a bázisra!"
                    else:
                        self.pawns[color][pi] = cur_p - 4
                        extra_pen = " és az élen álló bábud 4 mezőt visszacsúszott!"
            msg = f"{seat['name']} elrontotta ({ws}. hiba), nem léphet a(z) {self.dice}-ossal{extra_pen}"
            self.add_log(msg, "bad")
            self._advance_turn()
            return {"ok": True, "correct": False, "explanation": expl, "message": msg}

        self.stats[color]["correct"] += 1
        self.wrong_streak[color] = 0
        legal = self.legal_pawns(color, self.dice)
        if not legal:
            msg = f"{seat['name']} megoldotta a feladatot, de a(z) {self.dice}-ossal nincs léphető bábu."
            self.add_log(msg, "info")
            self._advance_turn()
            return {"ok": True, "correct": True, "explanation": expl, "auto_passed": True, "message": msg}

        self.phase = "move"
        return {"ok": True, "correct": True, "explanation": expl, "legal_pawns": legal}

    def move_pawn(self, token: str, pawn_idx: int) -> tuple[bool, str]:
        if not self.started or self.winner:
            return False, "A játék nincs aktív állapotban."
        seat = self.current_seat()
        if not seat or seat["token"] != token:
            return False, "Most nem te következel!"
        if self.phase != "move" or self.dice is None:
            return False, "Most nem bábulépés fázisban vagy!"

        color = seat["color"]
        legal = self.legal_pawns(color, self.dice)
        if pawn_idx not in legal:
            return False, "Ezzel a bábuval nem léphetsz ezzel a dobással."

        old_p = self.pawns[color][pawn_idx]
        if old_p == -1:
            new_p = 0
        else:
            new_p = old_p + self.dice
        self.pawns[color][pawn_idx] = new_p

        captured = False
        gidx = global_track_index(color, new_p)
        if gidx is not None and gidx not in SAFE_TRACK_INDICES:
            for other in self.seats:
                oc = other["color"]
                if oc == color:
                    continue
                for oi, op in enumerate(self.pawns[oc]):
                    if global_track_index(oc, op) == gidx:
                        self.pawns[oc][oi] = -1
                        captured = True
                        self.stats[color]["captures"] += 1
                        self.add_log(
                            f"KIÜTÉS! {seat['name']} visszaküldte {other['name']} bábu­ját a bázisra!",
                            "good",
                        )

        if all(p == 56 for p in self.pawns[color]):
            self.winner = color
            self.phase = "over"
            self.win_reason = f"{seat['name']} ({COLOR_NAMES[color]}) mind a 4 bábuját célba juttatta!"
            self.add_log(self.win_reason, "good")
            return True, self.win_reason

        if new_p == 56:
            self.add_log(f"{seat['name']} egyik bábuja célba ért!", "good")

        # Bonus roll on 6 (max 2 extra sixes) or on capture
        if (self.dice == 6 and self.consecutive_sixes < 2) or captured:
            if self.dice == 6:
                self.consecutive_sixes += 1
            reason = "6-os dobás" if self.dice == 6 else "kiütés"
            self.phase = "roll"
            self.dice = None
            self.pending_task = None
            self.add_log(f"{seat['name']} bónusz dobást kap ({reason})!", "good")
        else:
            self._advance_turn()

        return True, "OK"

    def step_bot_turn(self) -> bool:
        if not self.started or self.winner:
            return False
        seat = self.current_seat()
        if not seat or not seat["is_bot"]:
            return False
        token = seat["token"]
        color = seat["color"]

        if self.phase == "roll":
            self.roll_dice(token)
            return True
        if self.phase == "task" and self.pending_task:
            # Bot succeeds 82% of the time using task answer or picking a wrong one
            t = self.pending_task
            succeed = random.random() < 0.82
            if succeed:
                sub = t["answer"] if t["group"] == "physics" else {"value": t["answer"]}
            else:
                if t["group"] == "physics":
                    sub = {k: v + 1 for k, v in t["answer"].items()}
                elif t["group"] == "choice":
                    sub = {"value": (int(t["answer"]) + 1) % len(t["options"])}
                else:
                    sub = {"value": 1 - int(t["answer"])}
            self.submit_task(token, sub)

        if self.phase == "move" and self.dice is not None:
            legal = self.legal_pawns(color, self.dice)
            if legal:
                best_idx = legal[0]
                best_score = -999
                for idx in legal:
                    cur = self.pawns[color][idx]
                    nxt = 0 if cur == -1 else cur + self.dice
                    sc = nxt
                    if cur == -1:
                        sc += 80
                    if nxt == 56:
                        sc += 200
                    gidx = global_track_index(color, nxt)
                    if gidx is not None and gidx not in SAFE_TRACK_INDICES:
                        for other in self.seats:
                            if other["color"] == color:
                                continue
                            if any(global_track_index(other["color"], op) == gidx for op in self.pawns[other["color"]]):
                                sc += 160
                    if sc > best_score:
                        best_score = sc
                        best_idx = idx
                self.move_pawn(token, best_idx)
        return True

    def rematch(self, token: str) -> tuple[bool, str]:
        if not self.seats or self.seats[0]["token"] != token:
            return False, "Csak az 1. játékos indíthat új játszmát."
        self.pawns = {c: [-1, -1, -1, -1] for c in COLORS}
        self.turn_idx = 0
        self.phase = "roll"
        self.dice = None
        self.last_rolled_dice = None
        self.last_rolled_by = ""
        self.consecutive_sixes = 0
        self.pending_task = None
        self.wrong_streak = {c: 0 for c in COLORS}
        self.stats = {c: {"correct": 0, "wrong": 0, "captures": 0, "rolls": 0} for c in COLORS}
        self.winner = None
        self.win_reason = ""
        self.log = []
        self.add_log("Új játszma indult!", "good")
        return True, "OK"

    def snapshot_for(self, token: str) -> dict[str, Any]:
        viewer = self.seat_by_token(token)
        cur = self.current_seat()
        is_viewer_turn = bool(cur and viewer and cur["color"] == viewer["color"])
        legal = (
            self.legal_pawns(viewer["color"], self.dice)
            if (is_viewer_turn and self.phase == "move" and self.dice is not None)
            else []
        )
        return {
            "grade": self.grade,
            "started": self.started,
            "phase": self.phase,
            "dice": self.dice,
            "roll_seq": self.roll_seq,
            "last_rolled_dice": self.last_rolled_dice,
            "last_rolled_by": self.last_rolled_by,
            "turn_color": cur["color"] if cur else None,
            "turn_name": cur["name"] if cur else "",
            "turn_is_bot": bool(cur and cur["is_bot"]),
            "viewer_color": viewer["color"] if viewer else None,
            "is_host": bool(viewer and self.seats and viewer["color"] == self.seats[0]["color"]),
            "is_your_turn": is_viewer_turn,
            "seats": [
                {
                    "color": s["color"],
                    "color_name": COLOR_NAMES[s["color"]],
                    "name": s["name"],
                    "is_bot": s["is_bot"],
                    "finished": sum(1 for p in self.pawns[s["color"]] if p == 56),
                    "wrong_streak": self.wrong_streak[s["color"]],
                    "captures": self.stats[s["color"]]["captures"],
                }
                for s in self.seats
            ],
            "pawns": {s["color"]: list(self.pawns[s["color"]]) for s in self.seats},
            "legal_pawns": legal,
            "pending_task": (
                tasks_data.public_task_payload(self.pending_task)
                if (is_viewer_turn and self.phase == "task" and self.pending_task)
                else None
            ),
            "winner": self.winner,
            "win_reason": self.win_reason,
            "log": list(self.log[-18:]),
        }


class LudoRoomManager:
    def __init__(self) -> None:
        self.lock = threading.RLock()
        self.rooms: dict[str, dict[str, Any]] = {}

    def _new_code(self) -> str:
        for _ in range(100):
            code = "".join(random.choice(CODE_ALPHABET) for _ in range(5))
            if code not in self.rooms:
                return code
        return secrets.token_hex(3).upper()

    def create_room(self, player_name: str, grade: str = "9") -> dict[str, Any]:
        with self.lock:
            now = time.time()
            stale = [k for k, v in self.rooms.items() if now - v["updated_at"] > 7200]
            for k in stale:
                del self.rooms[k]
            code = self._new_code()
            eng = LudoGame(grade=grade)
            _, seat = eng.add_player(player_name, is_bot=False)
            room = {
                "code": code,
                "lock": threading.RLock(),
                "engine": eng,
                "sse_subs": {},  # token -> queue
                "updated_at": now,
            }
            self.rooms[code] = room
            return {
                "code": code,
                "token": seat["token"],
                "color": seat["color"],
                "state": eng.snapshot_for(seat["token"]),
            }

    def join_room(self, code: str, player_name: str) -> tuple[bool, Any]:
        clean = (code or "").strip().upper()
        with self.lock:
            room = self.rooms.get(clean)
        if not room:
            return False, "Nem található ilyen szobakód!"
        with room["lock"]:
            eng: LudoGame = room["engine"]
            ok, res = eng.add_player(player_name, is_bot=False)
            if not ok:
                return False, res
            room["updated_at"] = time.time()
            self.broadcast_locked(room)
            return True, {
                "code": clean,
                "token": res["token"],
                "color": res["color"],
                "state": eng.snapshot_for(res["token"]),
            }

    def get_room(self, code: str) -> dict[str, Any] | None:
        with self.lock:
            return self.rooms.get((code or "").strip().upper())

    def broadcast_locked(self, room: dict[str, Any]) -> None:
        eng: LudoGame = room["engine"]
        for tok, q in list(room["sse_subs"].items()):
            try:
                q.put_nowait({"type": "state", "state": eng.snapshot_for(tok)})
            except Exception:
                pass
