"""Task-gated Chess engine supporting 6x6 Quick Chess and 8x8 Classic Chess,
with the '+1 bonus move to opponent on failed task' mechanic, optional chess clock,
streak tracking, resign/draw, and formula hints.
"""

from __future__ import annotations

import copy
import random
import time
from typing import Any

import tasks_data

PIECE_VALUES = {
    "P": 1,
    "N": 3,
    "B": 3,
    "R": 5,
    "Q": 9,
    "K": 1000,
}


def piece_color(ch: str) -> str | None:
    if not ch:
        return None
    return "w" if ch.isupper() else "b"


def initial_board(variant: str) -> list[list[str]]:
    if variant == "8x8":
        return [
            ["r", "n", "b", "q", "k", "b", "n", "r"],
            ["p"] * 8,
            [""] * 8,
            [""] * 8,
            [""] * 8,
            [""] * 8,
            ["P"] * 8,
            ["R", "N", "B", "Q", "K", "B", "N", "R"],
        ]
    return [
        ["r", "n", "q", "k", "b", "r"],
        ["p", "p", "p", "p", "p", "p"],
        ["", "", "", "", "", ""],
        ["", "", "", "", "", ""],
        ["P", "P", "P", "P", "P", "P"],
        ["R", "N", "Q", "K", "B", "R"],
    ]


class ChessGame:
    def __init__(self, topic: str = "mixed", variant: str = "6x6", time_limit_sec: int = 0) -> None:
        self.variant = "8x8" if variant == "8x8" else "6x6"
        self.topic = topic
        self.size = 8 if self.variant == "8x8" else 6
        self.board = initial_board(self.variant)
        self.turn = "w"
        self.moves_remaining = 1
        self.bonus_active = False
        self.winner: str | None = None
        self.win_reason: str = ""
        self.last_move: dict[str, Any] | None = None
        self.captured: dict[str, list[str]] = {"w": [], "b": []}
        self.castling = {"wK": True, "wQ": True, "bK": True, "bQ": True} if self.variant == "8x8" else {}
        self.en_passant: tuple[int, int] | None = None
        self.used_task_ids: set[str] = set()
        self.active_task: dict[str, Any] | None = None
        self.pending_move: dict[str, Any] | None = None
        self.stats = {
            "w": {"correct": 0, "wrong": 0, "moves": 0, "streak": 0, "best_streak": 0},
            "b": {"correct": 0, "wrong": 0, "moves": 0, "streak": 0, "best_streak": 0},
        }
        self.time_limit_sec = max(0, int(time_limit_sec))
        self.clocks = {"w": float(self.time_limit_sec), "b": float(self.time_limit_sec)}
        self.clock_started = False
        self.last_clock_tick = time.time()
        self.draw_offer_by: str | None = None
        self.last_feedback: dict[str, Any] | None = None
        self.move_history: list[dict[str, Any]] = []
        self.seq = 0

    def start_clock_if_ready(self, ready: bool) -> None:
        if ready and self.time_limit_sec > 0 and not self.clock_started:
            self.clock_started = True
            self.last_clock_tick = time.time()

    def update_clock(self) -> None:
        if self.time_limit_sec <= 0 or not self.clock_started or self.winner:
            return
        now = time.time()
        dt = max(0.0, now - self.last_clock_tick)
        self.last_clock_tick = now
        self.clocks[self.turn] = max(0.0, self.clocks[self.turn] - dt)
        if self.clocks[self.turn] <= 0.0:
            other = "b" if self.turn == "w" else "w"
            other_hu = "Sötét" if other == "b" else "Világos"
            self.winner = other
            self.win_reason = f"{other_hu} győzött (az ellenfél ideje lejárt)!"
            self.moves_remaining = 0
            self.seq += 1

    def _in_bounds(self, r: int, c: int) -> bool:
        return 0 <= r < self.size and 0 <= c < self.size

    def _raw_moves_for_square(self, r: int, c: int, include_castling: bool = True) -> list[tuple[int, int]]:
        ch = self.board[r][c]
        if not ch:
            return []
        col = piece_color(ch)
        assert col is not None
        enemy = "b" if col == "w" else "w"
        kind = ch.upper()
        moves: list[tuple[int, int]] = []

        if kind == "P":
            dr = -1 if col == "w" else 1
            nr = r + dr
            if self._in_bounds(nr, c) and self.board[nr][c] == "":
                moves.append((nr, c))
                home = 6 if col == "w" else 1
                if self.variant == "8x8" and r == home:
                    nr2 = r + 2 * dr
                    if self._in_bounds(nr2, c) and self.board[nr2][c] == "":
                        moves.append((nr2, c))
            for dc in (-1, 1):
                nc = c + dc
                if self._in_bounds(nr, nc):
                    target = self.board[nr][nc]
                    if target and piece_color(target) == enemy:
                        moves.append((nr, nc))
                    elif self.en_passant == (nr, nc):
                        moves.append((nr, nc))

        elif kind == "N":
            for dr, dc in ((-2, -1), (-2, 1), (-1, -2), (-1, 2), (1, -2), (1, 2), (2, -1), (2, 1)):
                nr, nc = r + dr, c + dc
                if self._in_bounds(nr, nc) and piece_color(self.board[nr][nc]) != col:
                    moves.append((nr, nc))

        elif kind in ("B", "R", "Q"):
            dirs = []
            if kind in ("B", "Q"):
                dirs.extend([(-1, -1), (-1, 1), (1, -1), (1, 1)])
            if kind in ("R", "Q"):
                dirs.extend([(-1, 0), (1, 0), (0, -1), (0, 1)])
            for dr, dc in dirs:
                nr, nc = r + dr, c + dc
                while self._in_bounds(nr, nc):
                    t = self.board[nr][nc]
                    if not t:
                        moves.append((nr, nc))
                    else:
                        if piece_color(t) == enemy:
                            moves.append((nr, nc))
                        break
                    nr += dr
                    nc += dc

        elif kind == "K":
            for dr in (-1, 0, 1):
                for dc in (-1, 0, 1):
                    if dr == 0 and dc == 0:
                        continue
                    nr, nc = r + dr, c + dc
                    if self._in_bounds(nr, nc) and piece_color(self.board[nr][nc]) != col:
                        moves.append((nr, nc))
            if include_castling and self.variant == "8x8" and not self.is_in_check(col):
                row = 7 if col == "w" else 0
                if r == row and c == 4:
                    if self.castling.get(f"{col}K") and self.board[row][5] == "" and self.board[row][6] == "" and self.board[row][7].upper() == "R":
                        if not self.is_square_attacked(row, 5, enemy) and not self.is_square_attacked(row, 6, enemy):
                            moves.append((row, 6))
                    if self.castling.get(f"{col}Q") and self.board[row][3] == "" and self.board[row][2] == "" and self.board[row][1] == "" and self.board[row][0].upper() == "R":
                        if not self.is_square_attacked(row, 3, enemy) and not self.is_square_attacked(row, 2, enemy):
                            moves.append((row, 2))

        return moves

    def is_square_attacked(self, tr: int, tc: int, by_color: str) -> bool:
        for r in range(self.size):
            for c in range(self.size):
                ch = self.board[r][c]
                if ch and piece_color(ch) == by_color:
                    if ch.upper() == "P":
                        dr = -1 if by_color == "w" else 1
                        if tr == r + dr and abs(tc - c) == 1:
                            return True
                    else:
                        if (tr, tc) in self._raw_moves_for_square(r, c, include_castling=False):
                            return True
        return False

    def find_king(self, color: str) -> tuple[int, int] | None:
        target = "K" if color == "w" else "k"
        for r in range(self.size):
            for c in range(self.size):
                if self.board[r][c] == target:
                    return (r, c)
        return None

    def is_in_check(self, color: str) -> bool:
        kpos = self.find_king(color)
        if not kpos:
            return False
        enemy = "b" if color == "w" else "w"
        return self.is_square_attacked(kpos[0], kpos[1], enemy)

    def legal_moves_map(self, color: str) -> dict[str, list[list[int]]]:
        result: dict[str, list[list[int]]] = {}
        for r in range(self.size):
            for c in range(self.size):
                if piece_color(self.board[r][c]) == color:
                    mvs = self._raw_moves_for_square(r, c)
                    if mvs:
                        result[f"{r},{c}"] = [[mr, mc] for mr, mc in mvs]
        return result

    def _coord_label(self, r: int, c: int) -> str:
        col_ch = chr(ord("a") + c)
        row_num = self.size - r
        return f"{col_ch}{row_num}"

    def resign(self, color: str) -> bool:
        if self.winner or color not in ("w", "b"):
            return False
        self.winner = "b" if color == "w" else "w"
        loser_hu = "Világos" if color == "w" else "Sötét"
        winner_hu = "Sötét" if color == "w" else "Világos"
        self.win_reason = f"{loser_hu} feladta – {winner_hu} győzött!"
        self.moves_remaining = 0
        self.active_task = None
        self.pending_move = None
        self.seq += 1
        return True

    def offer_or_accept_draw(self, color: str) -> str:
        if self.winner or color not in ("w", "b"):
            return "ignored"
        if self.draw_offer_by is None:
            self.draw_offer_by = color
            self.seq += 1
            return "offered"
        if self.draw_offer_by != color:
            self.winner = "draw"
            self.win_reason = "Közös megegyezéssel döntetlen!"
            self.moves_remaining = 0
            self.active_task = None
            self.pending_move = None
            self.seq += 1
            return "accepted"
        self.draw_offer_by = None
        self.seq += 1
        return "cancelled"

    def request_move(self, color: str, fr: int, fc: int, tr: int, tc: int) -> tuple[bool, str]:
        self.update_clock()
        if self.winner:
            return False, "A játszma már véget ért."
        if color != self.turn:
            return False, "Most nem te következel!"
        legal = self._raw_moves_for_square(fr, fc)
        if piece_color(self.board[fr][fc]) != color or (tr, tc) not in legal:
            return False, "Érvénytelen lépés."

        if self.active_task is None:
            self.active_task = tasks_data.draw_task(self.topic, self.used_task_ids)

        piece = self.board[fr][fc]
        self.pending_move = {
            "color": color,
            "from": [fr, fc],
            "to": [tr, tc],
            "label": f"{self._coord_label(fr, fc)} → {self._coord_label(tr, tc)}",
            "piece": piece,
        }
        self.seq += 1
        return True, "Feladat kiosztva."

    def cancel_pending_move(self, color: str) -> bool:
        if self.pending_move and self.pending_move["color"] == color:
            self.pending_move = None
            self.seq += 1
            return True
        return False

    def _execute_board_move(self, fr: int, fc: int, tr: int, tc: int) -> dict[str, Any]:
        ch = self.board[fr][fc]
        col = piece_color(ch)
        assert col is not None
        target = self.board[tr][tc]
        captured_piece = target

        if ch.upper() == "P" and self.en_passant == (tr, tc) and target == "":
            ep_r = fr
            captured_piece = self.board[ep_r][tc]
            self.board[ep_r][tc] = ""

        new_ep: tuple[int, int] | None = None
        if ch.upper() == "P" and abs(tr - fr) == 2:
            new_ep = ((fr + tr) // 2, fc)
        self.en_passant = new_ep

        if ch.upper() == "K" and abs(tc - fc) == 2 and self.variant == "8x8":
            if tc == 6:
                self.board[fr][5] = self.board[fr][7]
                self.board[fr][7] = ""
            elif tc == 2:
                self.board[fr][3] = self.board[fr][0]
                self.board[fr][0] = ""

        if self.variant == "8x8":
            if ch == "K":
                self.castling["wK"] = False
                self.castling["wQ"] = False
            elif ch == "k":
                self.castling["bK"] = False
                self.castling["bQ"] = False
            if (fr, fc) == (7, 7) or (tr, tc) == (7, 7):
                self.castling["wK"] = False
            if (fr, fc) == (7, 0) or (tr, tc) == (7, 0):
                self.castling["wQ"] = False
            if (fr, fc) == (0, 7) or (tr, tc) == (0, 7):
                self.castling["bK"] = False
            if (fr, fc) == (0, 0) or (tr, tc) == (0, 0):
                self.castling["bQ"] = False

        moved_piece = ch
        if ch == "P" and tr == 0:
            moved_piece = "Q"
        elif ch == "p" and tr == self.size - 1:
            moved_piece = "q"

        self.board[tr][tc] = moved_piece
        self.board[fr][fc] = ""

        if captured_piece:
            self.captured[col].append(captured_piece)

        self.last_move = {"from": [fr, fc], "to": [tr, tc], "piece": moved_piece, "captured": captured_piece}
        return {"captured": captured_piece, "promoted": moved_piece != ch}

    def submit_answer(self, color: str, submission: Any) -> dict[str, Any]:
        self.update_clock()
        if self.winner:
            return {"ok": False, "message": "A játszma már véget ért."}
        if color != self.turn or not self.pending_move or not self.active_task:
            return {"ok": False, "message": "Nincs aktív lépésed."}

        task = self.active_task
        pm = self.pending_move
        fr, fc = pm["from"]
        tr, tc = pm["to"]

        is_correct, explanation = tasks_data.check_task_answer(task["id"], submission)
        self.active_task = None
        self.pending_move = None
        self.draw_offer_by = None

        enemy = "b" if color == "w" else "w"
        color_hu = "Világos" if color == "w" else "Sötét"
        enemy_hu = "Sötét" if color == "w" else "Világos"

        if is_correct:
            st = self.stats[color]
            st["correct"] += 1
            st["moves"] += 1
            st["streak"] += 1
            if st["streak"] > st["best_streak"]:
                st["best_streak"] = st["streak"]

            info = self._execute_board_move(fr, fc, tr, tc)
            cap = info["captured"]
            streak_note = f" ({st['streak']}x sorozat!)" if st["streak"] >= 3 else ""

            entry = {
                "color": color,
                "label": pm["label"],
                "success": True,
                "captured": cap,
                "note": f"{color_hu} lépett: {pm['label']}" + (f" (leütötte: {cap})" if cap else "") + streak_note,
                "ts": time.time(),
            }
            self.move_history.append(entry)
            self.last_feedback = {
                "correct": True,
                "color": color,
                "title": "Helyes megoldás! Lépés végrehajtva." + streak_note,
                "explanation": explanation,
                "bonus_triggered": False,
            }

            if cap and cap.upper() == "K":
                self.winner = color
                self.win_reason = f"{color_hu} leütötte az ellenfél királyát!"
                self.moves_remaining = 0
                self.seq += 1
                return {"ok": True, "correct": True, "explanation": explanation}

            self.moves_remaining -= 1
            if self.moves_remaining <= 0:
                self.turn = enemy
                self.moves_remaining = 1
                self.bonus_active = False

            if not self.legal_moves_map(self.turn):
                self.winner = "w" if self.turn == "b" else "b"
                winner_hu = "Világos" if self.winner == "w" else "Sötét"
                self.win_reason = f"{winner_hu} győzött (az ellenfélnek nincs érvényes lépése)!"
                self.moves_remaining = 0

            self.seq += 1
            return {"ok": True, "correct": True, "explanation": explanation}

        # WRONG ANSWER -> Move cancelled + opponent gets +1 bonus move (2 total moves)!
        self.stats[color]["wrong"] += 1
        self.stats[color]["streak"] = 0
        self.move_history.append(
            {
                "color": color,
                "label": pm["label"],
                "success": False,
                "note": f"{color_hu} elrontotta a feladatot ({pm['label']}) → {enemy_hu} +1 bónusz lépést kap!",
                "ts": time.time(),
            }
        )
        self.last_feedback = {
            "correct": False,
            "color": color,
            "title": f"Hibás válasz! A lépés meghiúsult – {enemy_hu} +1 bónusz lépéssel jön!",
            "explanation": explanation,
            "bonus_triggered": True,
        }
        self.turn = enemy
        self.moves_remaining = 2
        self.bonus_active = True
        self.seq += 1
        return {"ok": True, "correct": False, "explanation": explanation}

    def bot_take_turn(self) -> None:
        if self.winner or self.turn != "b":
            return
        moves_map = self.legal_moves_map("b")
        if not moves_map:
            self.winner = "w"
            self.win_reason = "Világos győzött (a Botnak nincs lépése)!"
            return

        scored: list[tuple[float, int, int, int, int]] = []
        for k, targets in moves_map.items():
            fr, fc = map(int, k.split(","))
            for tr, tc in targets:
                score = random.uniform(0, 0.3)
                target = self.board[tr][tc]
                if target:
                    score += PIECE_VALUES.get(target.upper(), 1) * 10
                center = (self.size - 1) / 2.0
                score -= (abs(tr - center) + abs(tc - center)) * 0.25
                if self.is_square_attacked(tr, tc, "w") and not target:
                    score -= PIECE_VALUES.get(self.board[fr][fc].upper(), 1) * 3
                scored.append((score, fr, fc, tr, tc))
        scored.sort(reverse=True)
        _, fr, fc, tr, tc = scored[0]
        self.request_move("b", fr, fc, tr, tc)
        assert self.active_task is not None
        task = self.active_task
        solve_ok = random.random() < 0.78
        if task["group"] == "physics":
            sub = dict(task["answer"])
            if not solve_ok:
                first_k = next(iter(sub))
                sub[first_k] = int(sub[first_k]) + 3
        else:
            ans = task["answer"]
            sub = {"value": ans if solve_ok else (1 - ans)}
        self.submit_answer("b", sub)

    def to_dict(self, viewer_color: str | None = None) -> dict[str, Any]:
        self.update_clock()
        legal = self.legal_moves_map(self.turn) if not self.winner else {}
        show_task = None
        if self.active_task and self.pending_move and viewer_color == self.pending_move["color"]:
            show_task = tasks_data.public_task_payload(self.active_task)

        return {
            "variant": self.variant,
            "size": self.size,
            "topic": self.topic,
            "board": copy.deepcopy(self.board),
            "turn": self.turn,
            "moves_remaining": self.moves_remaining,
            "bonus_active": self.bonus_active,
            "winner": self.winner,
            "win_reason": self.win_reason,
            "last_move": self.last_move,
            "captured": self.captured,
            "in_check": {
                "w": self.is_in_check("w"),
                "b": self.is_in_check("b"),
            },
            "time_limit_sec": self.time_limit_sec,
            "clocks": {
                "w": round(self.clocks["w"], 1),
                "b": round(self.clocks["b"], 1),
            },
            "draw_offer_by": self.draw_offer_by,
            "legal_moves": legal if viewer_color == self.turn else {},
            "pending_move": self.pending_move if viewer_color == self.turn else None,
            "active_task": show_task,
            "stats": self.stats,
            "last_feedback": self.last_feedback,
            "move_history": self.move_history[-12:],
            "seq": self.seq,
        }
