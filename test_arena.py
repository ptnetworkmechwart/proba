"""Automated tests for tasks_data, chess_engine, brawl_engine, and HTTP server."""

from __future__ import annotations

import json
import threading
import time
import unittest
import urllib.request
from http.server import ThreadingHTTPServer

import brawl_engine
import chess_engine
import server
import tasks_data


class TestTasksData(unittest.TestCase):
    def test_all_202_tasks_loaded_and_valid(self) -> None:
        self.assertEqual(len(tasks_data.ALL_TASKS), 202)
        for task in tasks_data.ALL_TASKS:
            if task["group"] == "physics":
                ok, _ = tasks_data.check_task_answer(task["id"], task["answer"])
                self.assertTrue(ok, f"Failed physics self-check: {task['id']}")
                bad = {k: v + 99 for k, v in task["answer"].items()}
                ok_bad, _ = tasks_data.check_task_answer(task["id"], bad)
                self.assertFalse(ok_bad)
            else:
                ok, _ = tasks_data.check_task_answer(task["id"], {"value": task["answer"]})
                self.assertTrue(ok, f"Failed logic self-check: {task['id']}")
                ok_bad, _ = tasks_data.check_task_answer(task["id"], {"value": 1 - task["answer"]})
                self.assertFalse(ok_bad)

    def test_specific_pdf_logic_problems(self) -> None:
        # 4.6: [[A] & [B]] with A=1, B=0 -> [0 & 1] = 1
        t46 = tasks_data.TASKS_BY_ID["log_eval_28"]
        self.assertEqual(t46["answer"], 1)
        # 7.7: [[A] & [B] & [C] & [D]] with A=1,B=0,C=1,D=1 -> [0 & 1 & 0 & 0] = 1
        t77 = tasks_data.TASKS_BY_ID["log_eval_55"]
        self.assertEqual(t77["answer"], 1)

    def test_draw_task_exclude_id_generates_new_task(self) -> None:
        orig = tasks_data.get_teacher_state()["config"]
        try:
            cfg = {g: dict(v) for g, v in orig.items()}
            cfg["9"]["current"] = True
            tasks_data.set_teacher_config(cfg, persist=False)
            excl = ",".join(f"cur_{i}" for i in range(1, 29))
            for _ in range(30):
                t = tasks_data.draw_task("current", exclude_id=excl)
                self.assertIn(t["id"], ("cur_29", "cur_30"))
        finally:
            tasks_data.set_teacher_config(orig, persist=False)

    def test_grade_11_and_12_ccna_tasks_valid(self) -> None:
        g11 = tasks_data.ALL_TASKS_BY_GRADE["11"]
        g12 = tasks_data.ALL_TASKS_BY_GRADE["12"]
        self.assertGreaterEqual(len(g11), 40)
        self.assertGreaterEqual(len(g12), 40)
        for grade, pool in (("11", g11), ("12", g12)):
            for task in pool:
                self.assertEqual(task["grade"], grade)
                self.assertEqual(task["group"], "choice")
                self.assertEqual(len(task["options"]), 4)
                pub = tasks_data.public_task_payload(task)
                self.assertNotIn("answer", pub)
                ok, _ = tasks_data.check_task_answer(task["id"], {"value": task["answer"]})
                self.assertTrue(ok, f"Failed CCNA check: {task['id']}")
                wrong = (task["answer"] + 1) % 4
                ok_bad, _ = tasks_data.check_task_answer(task["id"], {"value": wrong})
                self.assertFalse(ok_bad, f"Wrong answer accepted: {task['id']}")
            drawn = tasks_data.draw_task("mixed", grade=grade)
            self.assertEqual(drawn["grade"], grade)


class TestChessEngine(unittest.TestCase):
    def test_correct_and_wrong_bonus_move_rule(self) -> None:
        g = chess_engine.ChessGame(topic="logic", variant="6x6")
        # White pawn (4,0) -> (3,0)
        ok, _ = g.request_move("w", 4, 0, 3, 0)
        self.assertTrue(ok)
        task = tasks_data.TASKS_BY_ID[g.active_task["id"]]
        # Wrong answer! Move must NOT execute, and Black gets +1 bonus move (2 moves total)
        res = g.submit_answer("w", {"value": 1 - task["answer"]})
        self.assertTrue(res["ok"])
        self.assertFalse(res["correct"])
        self.assertEqual(g.board[4][0], "P")
        self.assertEqual(g.board[3][0], "")
        self.assertEqual(g.turn, "b")
        self.assertEqual(g.moves_remaining, 2)
        self.assertTrue(g.bonus_active)

        # Black takes 1st of 2 moves correctly
        ok2, _ = g.request_move("b", 1, 0, 2, 0)
        self.assertTrue(ok2)
        t2 = tasks_data.TASKS_BY_ID[g.active_task["id"]]
        res2 = g.submit_answer("b", {"value": t2["answer"]})
        self.assertTrue(res2["correct"])
        self.assertEqual(g.board[2][0], "p")
        self.assertEqual(g.turn, "b")
        self.assertEqual(g.moves_remaining, 1)

        # Black takes 2nd of 2 moves correctly -> turn passes to White
        ok3, _ = g.request_move("b", 1, 1, 2, 1)
        self.assertTrue(ok3)
        t3 = tasks_data.TASKS_BY_ID[g.active_task["id"]]
        res3 = g.submit_answer("b", {"value": t3["answer"]})
        self.assertTrue(res3["correct"])
        self.assertEqual(g.turn, "w")
        self.assertEqual(g.moves_remaining, 1)

    def test_king_capture_wins_and_8x8(self) -> None:
        g = chess_engine.ChessGame(topic="physics", variant="8x8")
        self.assertEqual(len(g.board), 8)
        g.board[1][4] = "R"
        g.request_move("w", 1, 4, 0, 4)
        t = tasks_data.TASKS_BY_ID[g.active_task["id"]]
        res = g.submit_answer("w", t["answer"])
        self.assertTrue(res["correct"])
        self.assertEqual(g.winner, "w")

    def test_chess_clock_resign_and_draw(self) -> None:
        g = chess_engine.ChessGame(topic="logic", variant="6x6", time_limit_sec=300)
        g.start_clock_if_ready(True)
        self.assertEqual(g.offer_or_accept_draw("w"), "offered")
        self.assertEqual(g.offer_or_accept_draw("b"), "accepted")
        self.assertEqual(g.winner, "draw")

        g2 = chess_engine.ChessGame(topic="logic", variant="6x6")
        self.assertTrue(g2.resign("w"))
        self.assertEqual(g2.winner, "b")


class TestBrawlEngine(unittest.TestCase):
    def test_gate_blocks_until_task_solved_and_upgrades(self) -> None:
        bg = brawl_engine.BrawlGame(topic="logic")
        p1 = bg.players["p1"]
        p1["x"] = 250.0
        p1["y"] = 450.0
        bg.set_input("p1", {"dx": 1.0, "dy": 0.0})
        for _ in range(10):
            bg.last_tick = time.time() - 0.05
            bg.step()
        self.assertLessEqual(p1["x"], 251.0)

        inter = bg.request_interact("p1")
        self.assertTrue(inter["ok"])
        task = tasks_data.TASKS_BY_ID[inter["task"]["id"]]

        wrong_res = bg.submit_task("p1", {"value": 1 - task["answer"]})
        self.assertFalse(wrong_res["correct"])
        self.assertGreater(p1["stun_until"], time.time())
        g_mid = next(g for g in bg.gates if g["id"] == "g_l_mid")
        self.assertFalse(g_mid["open"])

        p1["stun_until"] = 0.0
        inter2 = bg.request_interact("p1")
        self.assertEqual(inter2["task"]["id"], task["id"])
        ok_res = bg.submit_task("p1", {"value": task["answer"]})
        self.assertTrue(ok_res["correct"])
        self.assertTrue(g_mid["open"])

        bg.set_input("p1", {"dx": 1.0, "dy": 0.0})
        for _ in range(15):
            bg.last_tick = time.time() - 0.05
            bg.step()
        self.assertGreater(p1["x"], 290.0)

    def test_maps_lenz_brawler_and_compact_state(self) -> None:
        for mid in ("arena", "maze", "stadium"):
            bg = brawl_engine.BrawlGame(topic="mixed", map_id=mid, target_kills=5)
            self.assertEqual(bg.target_kills, 5)
            self.assertTrue(bg.set_brawler("p1", "lenz"))
            bg.players["p1"]["ulti"] = 100.0
            bg.set_input("p1", {"dx": 1.0, "dy": 0.0, "shoot": True, "ulti": True})
            bg.last_tick = time.time() - 0.04
            bg.step()
            full = bg.to_dict("p1", include_static=True)
            compact = bg.to_dict("p1", include_static=False)
            self.assertIn("walls", full)
            self.assertNotIn("walls", compact)
            self.assertIn("vx", compact["players"]["p1"])
            self.assertGreater(len(compact["projectiles"]), 0)
            self.assertIn("vx", compact["projectiles"][0])


class TestServerManagerAndAPI(unittest.TestCase):
    def test_create_join_chess_and_rematch_switch_to_brawl(self) -> None:
        mgr = server.RoomManager()
        c_res = mgr.create_room("Peti", "chess", topic="mixed", chess_variant="6x6")
        code = c_res["code"]
        t1 = c_res["token"]

        ok, j_res = mgr.join_room(code, "Kata")
        self.assertTrue(ok)
        t2 = j_res["token"]
        self.assertEqual(j_res["role"], "b")
        self.assertTrue(j_res["state"]["ready"])

        room = mgr.rooms[code]
        eng = room["engine"]
        ok_mv, _ = eng.request_move("w", 4, 0, 3, 0)
        self.assertTrue(ok_mv)
        self.assertIsNotNone(eng.active_task)

        # Answer wrong -> opponent gets +1 bonus move (2 moves)
        task = tasks_data.TASKS_BY_ID[eng.active_task["id"]]
        if task["group"] == "physics":
            wrong_sub = {k: v + 5 for k, v in task["answer"].items()}
        else:
            wrong_sub = {"value": 1 - task["answer"]}
        res = eng.submit_answer("w", wrong_sub)
        self.assertFalse(res["correct"])
        self.assertEqual(eng.turn, "b")
        self.assertEqual(eng.moves_remaining, 2)

        # Switch room to Brawl
        room["game_type"] = "brawl"
        room["engine"] = brawl_engine.BrawlGame(topic=room["topic"])
        room["players"] = {"p1": room["players"]["w"], "p2": room["players"]["b"]}
        st_p2 = mgr._room_state_locked(room, mgr.get_role(room, t2))
        self.assertEqual(st_p2["game_type"], "brawl")
        self.assertEqual(st_p2["you"], "p2")

    def test_static_files_exist(self) -> None:
        import os
        for fname in (
            "index.html",
            "style.css",
            "tasks_bundle.js",
            "circuit_svg.js",
            "winter_gfx.js",
            "chess_local.js",
            "brawl_local.js",
            "obby_game.js",
            "tycoon_game.js",
            "td_game.js",
            "connect4_game.js",
            "coop_game.js",
            "soccer_game.js",
            "f1_game.js",
            "ludo_game.js",
            "machinegg_game.js",
            "factory_game.js",
            "colony_game.js",
            "logistics_game.js",
            "openfront_game.js",
            "app.js",
        ):
            p = os.path.join(server.STATIC_DIR, fname)
            self.assertTrue(os.path.isfile(p), f"Missing static file: {fname}")

    def test_websocket_frame_roundtrip(self) -> None:
        import socket, struct
        s1, s2 = socket.socketpair()
        try:
            payload = b'{"type":"input","dx":1,"dy":0,"aim":0.5,"shoot":true}'
            mask = b"\x12\x34\x56\x78"
            masked = bytes(b ^ mask[i & 3] for i, b in enumerate(payload))
            hdr = bytes([0x81, 0x80 | len(payload)]) + mask
            s1.sendall(hdr + masked)
            op, data = server._ws_read_frame(s2)
            self.assertEqual(op, 0x1)
            self.assertEqual(data, payload)
            # Server -> Client unmasked frame
            ws = server.WsClient(s2, "tok")
            self.assertTrue(ws.send_text("hello"))
            b1, b2 = struct.unpack("!BB", s1.recv(2))
            self.assertEqual(b1, 0x81)
            self.assertEqual(b2, 5)
            self.assertEqual(s1.recv(5), b"hello")
        finally:
            s1.close()
            s2.close()


class TestLudoEngine(unittest.TestCase):
    def test_max_4_players_join_and_task_gated_move(self) -> None:
        import ludo_engine
        mgr = ludo_engine.LudoRoomManager()
        room = mgr.create_room("Anna", grade="11")
        code = room["code"]
        t1 = room["token"]
        ok2, r2 = mgr.join_room(code, "Bence")
        ok3, r3 = mgr.join_room(code, "Cili")
        ok4, r4 = mgr.join_room(code, "Dani")
        ok5, _ = mgr.join_room(code, "Extra")
        self.assertTrue(ok2 and ok3 and ok4)
        self.assertFalse(ok5)  # max 4 players!

        eng = mgr.get_room(code)["engine"]
        ok_s, _ = eng.start_game(t1)
        self.assertTrue(ok_s)

        # Roll 6 -> wrong answer skips turn and draws different task next time
        ok_r1, res1 = eng.roll_dice(t1, forced_dice=6)
        self.assertTrue(ok_r1)
        task1_id = res1["task"]["id"]
        sub_wrong = {"value": (tasks_data.TASKS_BY_ID[task1_id]["answer"] + 1) % 4}
        ans1 = eng.submit_task(t1, sub_wrong)
        self.assertFalse(ans1["correct"])
        self.assertEqual(eng.pawns["red"], [-1, -1, -1, -1])

        # Player 2 rolls 6 -> answers right -> moves pawn 0 out to start square 0
        t2 = r2["token"]
        ok_r2, res2 = eng.roll_dice(t2, forced_dice=6)
        self.assertTrue(ok_r2)
        task2_id = res2["task"]["id"]
        self.assertNotEqual(task2_id, task1_id)
        ans2 = eng.submit_task(t2, {"value": tasks_data.TASKS_BY_ID[task2_id]["answer"]})
        self.assertTrue(ans2["correct"])
        ok_mv, _ = eng.move_pawn(t2, 0)
        self.assertTrue(ok_mv)
        self.assertEqual(eng.pawns["green"][0], 0)


class TestTeacherConfig(unittest.TestCase):
    def test_teacher_password_and_disable_logic_equiv(self) -> None:
        from unittest.mock import patch
        with patch.dict("os.environ", {"ARENA_TEACHER_PASSWORD": "sample"}):
            self.assertTrue(tasks_data.teacher_matches("sample"))
            self.assertFalse(tasks_data.teacher_matches("wrong"))
        orig = tasks_data.get_teacher_state()["config"]
        try:
            # Disable logic_equiv for Grade 9 (persist=False for clean test)
            cfg = {g: dict(v) for g, v in orig.items()}
            cfg["9"]["logic_equiv"] = False
            ok, _ = tasks_data.set_teacher_config(cfg, persist=False)
            self.assertTrue(ok)
            for _ in range(40):
                t = tasks_data.draw_task("mixed", grade="9")
                self.assertNotEqual(t["category"], "logic_equiv")
                t_log = tasks_data.draw_task("logic", grade="9")
                self.assertEqual(t_log["category"], "logic_eval")
            # Disabling all topics in Grade 9 must be rejected
            empty_9 = dict(cfg)
            empty_9["9"] = {k: False for k in cfg["9"]}
            ok_empty, _ = tasks_data.set_teacher_config(empty_9, persist=False)
            self.assertFalse(ok_empty)
        finally:
            tasks_data.set_teacher_config(orig, persist=False)


class TestLeaderboard(unittest.TestCase):
    def test_grade11_roster_and_best_score_rules(self) -> None:
        import leaderboard
        self.assertEqual(len(leaderboard.GRADE_11_ROSTER), 28)
        self.assertIn("Tanuló 01", leaderboard.GRADE_11_ROSTER)
        self.assertIn("Tanuló 28", leaderboard.GRADE_11_ROSTER)

        orig = leaderboard.get_leaderboard("11")["records"]
        try:
            leaderboard.clear_leaderboard("11", persist=False)
            # Partial progress recorded
            leaderboard.submit_score({
                "grade": "11", "name": "Tanuló 13", "game": "obby",
                "won": False, "progress": 3, "progressMax": 6,
                "durationSec": 120, "tasksSolved": 5, "summary": "3 / 6 szint · 2 p 00 mp",
            }, persist=False)
            # Win beats partial even if duration is longer
            leaderboard.submit_score({
                "grade": "11", "name": "Tanuló 13", "game": "obby",
                "won": True, "progress": 6, "progressMax": 6,
                "durationSec": 260, "tasksSolved": 11, "summary": "Végigvíve (6/6 szint) · 4 p 20 mp",
            }, persist=False)
            # Faster win beats slower win
            leaderboard.submit_score({
                "grade": "11", "name": "Tanuló 13", "game": "obby",
                "won": True, "progress": 6, "progressMax": 6,
                "durationSec": 195, "tasksSolved": 14, "summary": "Végigvíve (6/6 szint) · 3 p 15 mp",
            }, persist=False)
            # Slower partial does not overwrite faster win
            leaderboard.submit_score({
                "grade": "11", "name": "Tanuló 13", "game": "obby",
                "won": False, "progress": 4, "progressMax": 6,
                "durationSec": 90, "tasksSolved": 2, "summary": "4 / 6 szint",
            }, persist=False)
            rec = leaderboard.get_leaderboard("11")["records"]["Tanuló 13"]["obby"]
            self.assertTrue(rec["won"])
            self.assertEqual(rec["durationSec"], 195.0)
            self.assertEqual(rec["tasksSolved"], 14)

            # Win-accumulation game (chess)
            leaderboard.submit_score({"grade": "11", "name": "Tanuló 07", "game": "chess", "won": True, "isResult": True, "durationSec": 85}, persist=False)
            leaderboard.submit_score({"grade": "11", "name": "Tanuló 07", "game": "chess", "won": True, "isResult": True, "durationSec": 72}, persist=False)
            crec = leaderboard.get_leaderboard("11")["records"]["Tanuló 07"]["chess"]
            self.assertEqual(crec["wins"], 2)
            self.assertEqual(crec["durationSec"], 72.0)
        finally:
            leaderboard.clear_leaderboard("11", persist=False)
            for stu, gm_map in orig.items():
                for _, r in gm_map.items():
                    leaderboard.submit_score(r, persist=False)


if __name__ == "__main__":
    unittest.main(verbosity=2)
