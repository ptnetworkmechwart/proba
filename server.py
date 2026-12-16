"""HTTP + WebSocket (RFC 6455) + SSE multiplayer server for Fizika & Logika Aréna."""

from __future__ import annotations

import base64
import hashlib
import json
import mimetypes
import os
import queue
import random
import secrets
import socket
import struct
import sys
import threading
import time
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any
from urllib.parse import parse_qs, urlparse

from brawl_engine import BRAWLERS, MAP_OPTIONS, BrawlGame
from chess_engine import ChessGame
import leaderboard
import ludo_engine
import tasks_data

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
STATIC_DIR = os.path.join(BASE_DIR, "static")

CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
WS_GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"


def _ws_encode_frame(opcode: int, payload: bytes) -> bytes:
    b0 = 0x80 | (opcode & 0x0F)
    n = len(payload)
    if n < 126:
        header = bytes([b0, n])
    elif n < 65536:
        header = struct.pack("!BBH", b0, 126, n)
    else:
        header = struct.pack("!BBQ", b0, 127, n)
    return header + payload


def _recv_exact(sock: socket.socket, n: int) -> bytes | None:
    buf = bytearray()
    while len(buf) < n:
        chunk = sock.recv(n - len(buf))
        if not chunk:
            return None
        buf.extend(chunk)
    return bytes(buf)


def _ws_read_frame(sock: socket.socket) -> tuple[int, bytes] | None:
    hdr = _recv_exact(sock, 2)
    if not hdr:
        return None
    b1, b2 = hdr[0], hdr[1]
    fin = (b1 & 0x80) != 0
    opcode = b1 & 0x0F
    masked = (b2 & 0x80) != 0
    length = b2 & 0x7F
    if length == 126:
        ext = _recv_exact(sock, 2)
        if not ext:
            return None
        (length,) = struct.unpack("!H", ext)
    elif length == 127:
        ext = _recv_exact(sock, 8)
        if not ext:
            return None
        (length,) = struct.unpack("!Q", ext)
    if length > 262144:
        return None
    mask = _recv_exact(sock, 4) if masked else b""
    if masked and not mask:
        return None
    data = _recv_exact(sock, length) if length > 0 else b""
    if data is None:
        return None
    if masked and length > 0:
        data = bytes(b ^ mask[i & 3] for i, b in enumerate(data))
    if not fin and opcode != 0x8:
        # Accumulate simple continuation if fragmented
        chunks = [data]
        while True:
            nxt = _ws_read_frame(sock)
            if not nxt:
                return None
            op2, d2 = nxt
            chunks.append(d2)
            if op2 == 0 or op2 == opcode:
                break
        return opcode, b"".join(chunks)
    return opcode, data


class WsClient:
    def __init__(self, sock: socket.socket, token: str) -> None:
        self.sock = sock
        self.token = token
        self.send_lock = threading.Lock()
        self.closed = False

    def send_text(self, text: str) -> bool:
        if self.closed:
            return False
        frame = _ws_encode_frame(0x1, text.encode("utf-8"))
        try:
            with self.send_lock:
                self.sock.sendall(frame)
            return True
        except Exception:
            self.closed = True
            return False

    def send_pong(self, payload: bytes) -> None:
        if self.closed:
            return
        try:
            with self.send_lock:
                self.sock.sendall(_ws_encode_frame(0xA, payload))
        except Exception:
            self.closed = True


class RoomManager:
    def __init__(self) -> None:
        self.lock = threading.RLock()
        self.rooms: dict[str, dict[str, Any]] = {}

    def _new_code(self) -> str:
        for _ in range(100):
            code = "".join(random.choice(CODE_ALPHABET) for _ in range(5))
            if code not in self.rooms:
                return code
        return secrets.token_hex(3).upper()

    def create_room(
        self,
        player_name: str,
        game_type: str,
        topic: str = "mixed",
        chess_variant: str = "6x6",
        time_limit_sec: int = 0,
        brawler: str = "volt",
        map_id: str = "arena",
        target_kills: int = 3,
        vs_bot: bool = False,
    ) -> dict[str, Any]:
        with self.lock:
            self._prune_old_rooms()
            code = self._new_code()
            gtype = "brawl" if game_type == "brawl" else "chess"
            tpc = topic if topic in tasks_data.TOPIC_OPTIONS else "mixed"
            token = secrets.token_urlsafe(16)
            role = "p1" if gtype == "brawl" else "w"
            enemy_role = "p2" if gtype == "brawl" else "b"

            if gtype == "chess":
                engine: Any = ChessGame(topic=tpc, variant=chess_variant, time_limit_sec=time_limit_sec)
            else:
                engine = BrawlGame(topic=tpc, map_id=map_id, target_kills=target_kills)
                engine.set_brawler("p1", brawler if brawler in BRAWLERS else "volt")
                if vs_bot:
                    engine.bot_enabled = True
                    engine.set_brawler("p2", random.choice(list(BRAWLERS.keys())))

            players = {
                role: {"name": player_name[:20] or "1. Játékos", "token": token, "is_bot": False, "wins": 0},
            }
            if vs_bot:
                players[enemy_role] = {"name": "Robo-Tanár (Bot)", "token": "BOT", "is_bot": True, "wins": 0}

            room = {
                "code": code,
                "lock": threading.RLock(),
                "game_type": gtype,
                "topic": tpc,
                "chess_variant": chess_variant,
                "time_limit_sec": int(time_limit_sec),
                "map_id": map_id if map_id in MAP_OPTIONS else "arena",
                "target_kills": 5 if int(target_kills) == 5 else 3,
                "vs_bot": vs_bot,
                "players": players,
                "engine": engine,
                "win_recorded": False,
                "sse_subs": {},  # token -> queue.Queue
                "ws_subs": {},   # token -> WsClient
                "updated_at": time.time(),
            }
            self.rooms[code] = room
            return {
                "code": code,
                "token": token,
                "role": role,
                "game_type": gtype,
                "state": self._room_state_locked(room, role, include_static=True),
            }

    def join_room(self, code: str, player_name: str, brawler: str = "ohm") -> tuple[bool, Any]:
        clean = (code or "").strip().upper()
        with self.lock:
            room = self.rooms.get(clean)
        if not room:
            return False, "Nem található ilyen szobakód. Ellenőrizd az 5 karakteres kódot!"
        with room["lock"]:
            gtype = room["game_type"]
            enemy_role = "p2" if gtype == "brawl" else "b"
            if enemy_role in room["players"]:
                return False, "Ez a szoba már megtelt (2/2 játékos)."
            token = secrets.token_urlsafe(16)
            room["players"][enemy_role] = {
                "name": player_name[:20] or "2. Játékos",
                "token": token,
                "is_bot": False,
                "wins": 0,
            }
            if gtype == "brawl":
                room["engine"].set_brawler("p2", brawler if brawler in BRAWLERS else "ohm")
            else:
                room["engine"].start_clock_if_ready(True)
            room["updated_at"] = time.time()
            self._broadcast_locked(room, include_static=True)
            return True, {
                "code": clean,
                "token": token,
                "role": enemy_role,
                "game_type": gtype,
                "state": self._room_state_locked(room, enemy_role, include_static=True),
            }

    def get_room(self, code: str) -> dict[str, Any] | None:
        with self.lock:
            return self.rooms.get(code.upper())

    def get_role(self, room: dict[str, Any], token: str) -> str | None:
        for r, info in room["players"].items():
            if info["token"] == token:
                return r
        return None

    def _maybe_record_win_locked(self, room: dict[str, Any]) -> None:
        eng = room["engine"]
        if eng.winner and not room["win_recorded"]:
            room["win_recorded"] = True
            if eng.winner in room["players"]:
                room["players"][eng.winner]["wins"] = room["players"][eng.winner].get("wins", 0) + 1

    def _room_state_locked(self, room: dict[str, Any], viewer_role: str | None, include_static: bool = True) -> dict[str, Any]:
        self._maybe_record_win_locked(room)
        gtype = room["game_type"]
        roles = ("p1", "p2") if gtype == "brawl" else ("w", "b")
        roster = {
            r: {
                "name": room["players"][r]["name"],
                "is_bot": room["players"][r]["is_bot"],
                "wins": room["players"][r].get("wins", 0),
            }
            if r in room["players"]
            else None
            for r in roles
        }
        ready = len(room["players"]) == 2
        if gtype == "brawl":
            game_dict = room["engine"].to_dict(viewer_role, include_static=include_static)
        else:
            room["engine"].start_clock_if_ready(ready)
            game_dict = room["engine"].to_dict(viewer_role)

        return {
            "code": room["code"],
            "game_type": gtype,
            "topic": room["topic"],
            "topic_label": tasks_data.TOPIC_OPTIONS.get(room["topic"], room["topic"]),
            "vs_bot": room["vs_bot"],
            "ready": ready,
            "you": viewer_role,
            "players": roster,
            "game": game_dict,
        }

    def _broadcast_locked(self, room: dict[str, Any], include_static: bool = True) -> None:
        # WebSocket subscribers (fast path)
        for tok, ws in list(room["ws_subs"].items()):
            role = self.get_role(room, tok)
            payload = self._room_state_locked(room, role, include_static=include_static)
            msg = json.dumps({"type": "state", "state": payload}, ensure_ascii=False)
            if not ws.send_text(msg):
                room["ws_subs"].pop(tok, None)

        # SSE subscribers (fallback)
        for tok, q in list(room["sse_subs"].items()):
            role = self.get_role(room, tok)
            payload = self._room_state_locked(room, role, include_static=include_static)
            try:
                while q.qsize() > 1:
                    q.get_nowait()
                q.put_nowait(payload)
            except Exception:
                pass

    def broadcast_emote(self, room: dict[str, Any], sender_role: str, text: str) -> None:
        with room["lock"]:
            sender_name = room["players"].get(sender_role, {}).get("name", sender_role)
            ev = json.dumps(
                {"type": "emote", "role": sender_role, "name": sender_name, "text": text[:40]},
                ensure_ascii=False,
            )
            for tok, ws in list(room["ws_subs"].items()):
                if not ws.send_text(ev):
                    room["ws_subs"].pop(tok, None)

    def _prune_old_rooms(self) -> None:
        cutoff = time.time() - 3600 * 3
        stale = [c for c, r in self.rooms.items() if r["updated_at"] < cutoff]
        for c in stale:
            del self.rooms[c]

    def subscribe_sse(self, code: str, token: str) -> tuple[queue.Queue | None, dict[str, Any] | None]:
        room = self.get_room(code)
        if not room:
            return None, None
        with room["lock"]:
            role = self.get_role(room, token)
            if not role:
                return None, None
            q: queue.Queue = queue.Queue(maxsize=6)
            room["sse_subs"][token] = q
            return q, self._room_state_locked(room, role, include_static=True)

    def unsubscribe_sse(self, code: str, token: str) -> None:
        room = self.get_room(code)
        if room:
            with room["lock"]:
                room["sse_subs"].pop(token, None)

    def register_ws(self, code: str, token: str, sock: socket.socket) -> tuple[WsClient | None, dict[str, Any] | None, dict[str, Any] | None]:
        room = self.get_room(code)
        if not room:
            return None, None, None
        with room["lock"]:
            role = self.get_role(room, token)
            if not role:
                return None, None, None
            ws = WsClient(sock, token)
            room["ws_subs"][token] = ws
            initial = self._room_state_locked(room, role, include_static=True)
            return ws, room, initial

    def unregister_ws(self, room: dict[str, Any], token: str, ws: WsClient) -> None:
        with room["lock"]:
            if room["ws_subs"].get(token) is ws:
                room["ws_subs"].pop(token, None)

    def tick_rooms(self) -> None:
        with self.lock:
            room_list = list(self.rooms.values())
        for room in room_list:
            with room["lock"]:
                if len(room["players"]) != 2:
                    continue
                if room["game_type"] == "brawl":
                    room["engine"].step()
                    if room["ws_subs"] or room["sse_subs"]:
                        self._broadcast_locked(room, include_static=False)
                elif room["game_type"] == "chess":
                    eng: ChessGame = room["engine"]
                    if eng.time_limit_sec > 0 and eng.clock_started and not eng.winner:
                        prev_winner = eng.winner
                        eng.update_clock()
                        if eng.winner != prev_winner:
                            self._broadcast_locked(room, include_static=True)


MANAGER = RoomManager()
LUDO_MANAGER = ludo_engine.LudoRoomManager()


def _game_tick_loop() -> None:
    while True:
        time.sleep(0.04)  # 25 Hz ultra-smooth Brawl tick
        try:
            MANAGER.tick_rooms()
        except Exception as exc:
            sys.stderr.write(f"Tick loop error: {exc}\n")


def _safe_int(val: Any, default: int = 0) -> int:
    try:
        return int(val)
    except (TypeError, ValueError):
        return default


class AppHandler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def setup(self) -> None:
        super().setup()
        try:
            self.connection.setsockopt(socket.IPPROTO_TCP, socket.TCP_NODELAY, 1)
        except Exception:
            pass

    def log_message(self, format: str, *args: Any) -> None:
        if args and str(args[1]).startswith("5"):
            sys.stderr.write("%s - %s\n" % (self.address_string(), format % args))

    def _send_json(self, status: int, data: dict[str, Any]) -> None:
        raw = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(raw)

    def _read_json(self) -> dict[str, Any]:
        length = int(self.headers.get("Content-Length") or "0")
        if length <= 0 or length > 262144:
            return {}
        raw = self.rfile.read(length)
        try:
            data = json.loads(raw.decode("utf-8"))
            return data if isinstance(data, dict) else {}
        except Exception:
            return {}

    def _serve_static(self, rel_path: str) -> None:
        clean = rel_path.lstrip("/") or "index.html"
        if ".." in clean:
            self._send_json(404, {"error": "Not found"})
            return
        full = os.path.join(STATIC_DIR, clean)
        if not os.path.isfile(full):
            self._send_json(404, {"error": "Not found"})
            return
        ctype, _ = mimetypes.guess_type(full)
        with open(full, "rb") as f:
            data = f.read()
        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", f"{ctype or 'application/octet-stream'}; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-cache")
        self.end_headers()
        self.wfile.write(data)

    def _handle_websocket(self, code: str, token: str) -> None:
        key = self.headers.get("Sec-WebSocket-Key")
        if not key:
            self._send_json(400, {"error": "Missing Sec-WebSocket-Key"})
            return

        ws, room, initial = MANAGER.register_ws(code, token, self.connection)
        if not ws or not room:
            self._send_json(404, {"error": "Szoba vagy token érvénytelen."})
            return

        accept = base64.b64encode(hashlib.sha1((key.strip() + WS_GUID).encode("ascii")).digest()).decode("ascii")
        resp = (
            "HTTP/1.1 101 Switching Protocols\r\n"
            "Upgrade: websocket\r\n"
            "Connection: Upgrade\r\n"
            f"Sec-WebSocket-Accept: {accept}\r\n\r\n"
        ).encode("ascii")
        self.wfile.write(resp)
        self.wfile.flush()
        self.close_connection = True

        try:
            ws.send_text(json.dumps({"type": "state", "state": initial}, ensure_ascii=False))
            while True:
                frame = _ws_read_frame(self.connection)
                if frame is None:
                    break
                opcode, data = frame
                if opcode == 0x8:
                    break
                if opcode == 0x9:
                    ws.send_pong(data)
                    continue
                if opcode == 0x1:
                    try:
                        msg = json.loads(data.decode("utf-8"))
                    except Exception:
                        continue
                    mtype = msg.get("type")
                    if mtype == "ping":
                        ws.send_text(json.dumps({"type": "pong", "t": msg.get("t")}))
                    elif mtype == "input":
                        with room["lock"]:
                            role = MANAGER.get_role(room, token)
                            if role and room["game_type"] == "brawl":
                                room["engine"].set_input(role, msg)
                    elif mtype == "emote":
                        with room["lock"]:
                            role = MANAGER.get_role(room, token)
                        if role:
                            MANAGER.broadcast_emote(room, role, str(msg.get("text") or ""))
        except Exception:
            pass
        finally:
            MANAGER.unregister_ws(room, token, ws)

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path

        if path.startswith("/ws/rooms/"):
            parts = [p for p in path.split("/") if p]
            if len(parts) == 3 and (self.headers.get("Upgrade") or "").lower() == "websocket":
                code = parts[2].upper()
                qs = parse_qs(parsed.query)
                token = (qs.get("token") or [""])[0]
                self._handle_websocket(code, token)
                return

        if path == "/health":
            self._send_json(200, {"ok": True, "tasks": len(tasks_data.ALL_TASKS)})
            return

        if path == "/api/meta":
            self._send_json(
                200,
                {
                    "topics": tasks_data.TOPIC_OPTIONS,
                    "brawlers": BRAWLERS,
                    "maps": MAP_OPTIONS,
                    "task_counts": {
                        "total": len(tasks_data.ALL_TASKS),
                        "current": 30,
                        "voltage": 30,
                        "resistance": 30,
                        "logic_eval": sum(1 for t in tasks_data.ALL_TASKS if t["category"] == "logic_eval"),
                        "logic_equiv": sum(1 for t in tasks_data.ALL_TASKS if t["category"] == "logic_equiv"),
                    },
                },
            )
            return

        if path == "/api/leaderboard":
            qs = parse_qs(parsed.query)
            grade = (qs.get("grade") or ["11"])[0]
            self._send_json(200, leaderboard.get_leaderboard(grade))
            return

        if path == "/api/practice/draw":
            qs = parse_qs(parsed.query)
            topic = (qs.get("topic") or ["mixed"])[0]
            exclude_id = (qs.get("exclude") or [None])[0]
            grade = (qs.get("grade") or ["9"])[0]
            task = tasks_data.draw_task(topic, exclude_id=exclude_id, grade=grade)
            self._send_json(200, {"ok": True, "task": tasks_data.public_task_payload(task)})
            return

        if path.startswith("/api/ludo/"):
            parts = [p for p in path.split("/") if p]
            if len(parts) == 4 and parts[3] == "state":
                code = parts[2].upper()
                qs = parse_qs(parsed.query)
                token = (qs.get("token") or [""])[0]
                room = LUDO_MANAGER.get_room(code)
                if not room:
                    self._send_json(404, {"ok": False, "error": "Szoba nem található."})
                    return
                with room["lock"]:
                    eng = room["engine"]
                    if not eng.seat_by_token(token):
                        self._send_json(403, {"ok": False, "error": "Érvénytelen token."})
                        return
                    self._send_json(200, {"ok": True, "state": eng.snapshot_for(token)})
                return

            if len(parts) == 4 and parts[3] == "events":
                code = parts[2].upper()
                qs = parse_qs(parsed.query)
                token = (qs.get("token") or [""])[0]
                room = LUDO_MANAGER.get_room(code)
                if not room:
                    self._send_json(404, {"error": "Szoba nem található."})
                    return
                with room["lock"]:
                    eng = room["engine"]
                    if not eng.seat_by_token(token):
                        self._send_json(403, {"error": "Érvénytelen token."})
                        return
                    q: queue.Queue[dict[str, Any]] = queue.Queue(maxsize=32)
                    room["sse_subs"][token] = q
                    initial = {"type": "state", "state": eng.snapshot_for(token)}

                self.send_response(HTTPStatus.OK)
                self.send_header("Content-Type", "text/event-stream; charset=utf-8")
                self.send_header("Cache-Control", "no-cache")
                self.send_header("Connection", "keep-alive")
                self.send_header("X-Accel-Buffering", "no")
                self.end_headers()
                try:
                    self.wfile.write(f"data: {json.dumps(initial, ensure_ascii=False)}\n\n".encode("utf-8"))
                    self.wfile.flush()
                    while True:
                        try:
                            payload = q.get(timeout=15.0)
                            self.wfile.write(f"data: {json.dumps(payload, ensure_ascii=False)}\n\n".encode("utf-8"))
                            self.wfile.flush()
                        except queue.Empty:
                            self.wfile.write(b": keepalive\n\n")
                            self.wfile.flush()
                except Exception:
                    pass
                finally:
                    with room["lock"]:
                        if room["sse_subs"].get(token) is q:
                            room["sse_subs"].pop(token, None)
                return

        if path.startswith("/api/rooms/"):
            parts = [p for p in path.split("/") if p]
            if len(parts) == 4 and parts[3] == "state":
                code = parts[2].upper()
                qs = parse_qs(parsed.query)
                token = (qs.get("token") or [""])[0]
                room = MANAGER.get_room(code)
                if not room:
                    self._send_json(404, {"error": "Szoba nem található."})
                    return
                with room["lock"]:
                    role = MANAGER.get_role(room, token)
                    if not role:
                        self._send_json(403, {"error": "Érvénytelen token."})
                        return
                    self._send_json(200, {"ok": True, "state": MANAGER._room_state_locked(room, role, include_static=True)})
                return

            if len(parts) == 4 and parts[3] == "events":
                code = parts[2].upper()
                qs = parse_qs(parsed.query)
                token = (qs.get("token") or [""])[0]
                q, initial = MANAGER.subscribe_sse(code, token)
                if q is None:
                    self._send_json(404, {"error": "Szoba vagy token érvénytelen."})
                    return

                self.send_response(HTTPStatus.OK)
                self.send_header("Content-Type", "text/event-stream; charset=utf-8")
                self.send_header("Cache-Control", "no-cache")
                self.send_header("Connection", "keep-alive")
                self.send_header("X-Accel-Buffering", "no")
                self.end_headers()

                try:
                    first = f"data: {json.dumps(initial, ensure_ascii=False)}\n\n".encode("utf-8")
                    self.wfile.write(first)
                    self.wfile.flush()
                    while True:
                        try:
                            payload = q.get(timeout=15.0)
                            msg = f"data: {json.dumps(payload, ensure_ascii=False)}\n\n".encode("utf-8")
                            self.wfile.write(msg)
                            self.wfile.flush()
                        except queue.Empty:
                            self.wfile.write(b": keepalive\n\n")
                            self.wfile.flush()
                except Exception:
                    pass
                finally:
                    MANAGER.unsubscribe_sse(code, token)
                return

        if path == "/":
            self._serve_static("index.html")
            return
        self._serve_static(path)

    def do_POST(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path
        body = self._read_json()

        if path == "/api/practice/check":
            ok, expl = tasks_data.check_task_answer(str(body.get("task_id") or ""), body.get("submission"))
            self._send_json(200, {"ok": True, "correct": ok, "explanation": expl})
            return

        if path == "/api/leaderboard/submit":
            res = leaderboard.submit_score(body, persist=True)
            self._send_json(200 if res.get("ok") else 400, res)
            return

        if path == "/api/leaderboard/reset":
            pw = str(body.get("password") or "")
            if not tasks_data.teacher_matches(pw):
                self._send_json(401, {"ok": False, "error": "Hibás tanári jelszó!"})
                return
            gr = body.get("grade")
            leaderboard.clear_leaderboard(str(gr) if gr in ("9", "11", "12") else None, persist=True)
            self._send_json(200, {"ok": True, **leaderboard.get_leaderboard(str(gr or "11"))})
            return

        if path == "/api/teacher/login":
            pw = str(body.get("password") or "")
            if not tasks_data.teacher_matches(pw):
                self._send_json(401, {"ok": False, "error": "Hibás tanári jelszó!"})
                return
            self._send_json(200, {"ok": True, **tasks_data.get_teacher_state()})
            return

        if path == "/api/teacher/config":
            pw = str(body.get("password") or "")
            if not tasks_data.teacher_matches(pw):
                self._send_json(401, {"ok": False, "error": "Hibás tanári jelszó!"})
                return
            cfg = body.get("config")
            if not isinstance(cfg, dict):
                self._send_json(400, {"ok": False, "error": "Érvénytelen beállítás formátum."})
                return
            ok, msg = tasks_data.set_teacher_config(cfg, persist=True)
            if not ok:
                self._send_json(400, {"ok": False, "error": msg})
                return
            self._send_json(200, {"ok": True, "message": msg, **tasks_data.get_teacher_state()})
            return

        if path == "/api/ludo/create":
            res = LUDO_MANAGER.create_room(
                player_name=str(body.get("name") or "1. Játékos"),
                grade=str(body.get("grade") or "9"),
            )
            self._send_json(200, {"ok": True, **res})
            return

        if path == "/api/ludo/join":
            ok, res = LUDO_MANAGER.join_room(
                code=str(body.get("code") or ""),
                player_name=str(body.get("name") or "Játékos"),
            )
            if not ok:
                self._send_json(400, {"ok": False, "error": res})
                return
            self._send_json(200, {"ok": True, **res})
            return

        if path.startswith("/api/ludo/"):
            parts = [p for p in path.split("/") if p]
            if len(parts) == 4:
                code = parts[2].upper()
                action = parts[3]
                token = str(body.get("token") or "")
                room = LUDO_MANAGER.get_room(code)
                if not room:
                    self._send_json(404, {"ok": False, "error": "Szoba nem található."})
                    return
                with room["lock"]:
                    eng = room["engine"]
                    if not eng.seat_by_token(token):
                        self._send_json(403, {"ok": False, "error": "Érvénytelen token."})
                        return
                    room["updated_at"] = time.time()

                    if action == "add_bot":
                        if not eng.seats or eng.seats[0]["token"] != token:
                            self._send_json(403, {"ok": False, "error": "Csak a szobagazda adhat hozzá Botot."})
                            return
                        bot_num = sum(1 for s in eng.seats if s["is_bot"]) + 1
                        ok, res = eng.add_player(f"Bot {bot_num}", is_bot=True)
                        if not ok:
                            self._send_json(400, {"ok": False, "error": res})
                            return
                        LUDO_MANAGER.broadcast_locked(room)
                        self._send_json(200, {"ok": True, "state": eng.snapshot_for(token)})
                        return

                    if action == "start":
                        ok, msg = eng.start_game(token)
                        if not ok:
                            self._send_json(400, {"ok": False, "error": msg})
                            return
                        LUDO_MANAGER.broadcast_locked(room)
                        self._send_json(200, {"ok": True, "state": eng.snapshot_for(token)})
                        return

                    if action == "roll":
                        ok, res = eng.roll_dice(token)
                        if not ok:
                            self._send_json(400, {"ok": False, "error": res})
                            return
                        LUDO_MANAGER.broadcast_locked(room)
                        self._send_json(200, {"ok": True, **res, "state": eng.snapshot_for(token)})
                        return

                    if action == "submit_task":
                        res = eng.submit_task(token, body.get("submission"))
                        if not res.get("ok"):
                            self._send_json(400, {"ok": False, "error": res.get("message", "Hiba")})
                            return
                        LUDO_MANAGER.broadcast_locked(room)
                        self._send_json(200, {**res, "state": eng.snapshot_for(token)})
                        return

                    if action == "move":
                        ok, msg = eng.move_pawn(token, _safe_int(body.get("pawn"), -1))
                        if not ok:
                            self._send_json(400, {"ok": False, "error": msg})
                            return
                        LUDO_MANAGER.broadcast_locked(room)
                        self._send_json(200, {"ok": True, "message": msg, "state": eng.snapshot_for(token)})
                        return

                    if action == "bot_step":
                        eng.step_bot_turn()
                        LUDO_MANAGER.broadcast_locked(room)
                        self._send_json(200, {"ok": True, "state": eng.snapshot_for(token)})
                        return

                    if action == "rematch":
                        ok, msg = eng.rematch(token)
                        if not ok:
                            self._send_json(400, {"ok": False, "error": msg})
                            return
                        LUDO_MANAGER.broadcast_locked(room)
                        self._send_json(200, {"ok": True, "state": eng.snapshot_for(token)})
                        return

                self._send_json(404, {"error": "Ismeretlen művelet."})
                return

        if path == "/api/rooms/create":
            res = MANAGER.create_room(
                player_name=str(body.get("name") or "1. Játékos"),
                game_type=str(body.get("game_type") or "chess"),
                topic=str(body.get("topic") or "mixed"),
                chess_variant=str(body.get("chess_variant") or "6x6"),
                time_limit_sec=int(body.get("time_limit_sec") or 0),
                brawler=str(body.get("brawler") or "volt"),
                map_id=str(body.get("map_id") or "arena"),
                target_kills=int(body.get("target_kills") or 3),
                vs_bot=bool(body.get("vs_bot", False)),
            )
            self._send_json(200, {"ok": True, **res})
            return

        if path == "/api/rooms/join":
            ok, res = MANAGER.join_room(
                code=str(body.get("code") or ""),
                player_name=str(body.get("name") or "2. Játékos"),
                brawler=str(body.get("brawler") or "ohm"),
            )
            if not ok:
                self._send_json(400, {"ok": False, "error": res})
                return
            self._send_json(200, {"ok": True, **res})
            return

        if path.startswith("/api/ludo/"):
            parts = [p for p in path.split("/") if p]
            if len(parts) == 4 and parts[3] == "state":
                code = parts[2].upper()
                qs = parse_qs(parsed.query)
                token = (qs.get("token") or [""])[0]
                room = LUDO_MANAGER.get_room(code)
                if not room:
                    self._send_json(404, {"ok": False, "error": "Szoba nem található."})
                    return
                with room["lock"]:
                    eng = room["engine"]
                    if not eng.seat_by_token(token):
                        self._send_json(403, {"ok": False, "error": "Érvénytelen token."})
                        return
                    self._send_json(200, {"ok": True, "state": eng.snapshot_for(token)})
                return

            if len(parts) == 4 and parts[3] == "events":
                code = parts[2].upper()
                qs = parse_qs(parsed.query)
                token = (qs.get("token") or [""])[0]
                room = LUDO_MANAGER.get_room(code)
                if not room:
                    self._send_json(404, {"error": "Szoba nem található."})
                    return
                with room["lock"]:
                    eng = room["engine"]
                    if not eng.seat_by_token(token):
                        self._send_json(403, {"error": "Érvénytelen token."})
                        return
                    q: queue.Queue[dict[str, Any]] = queue.Queue(maxsize=32)
                    room["sse_subs"][token] = q
                    initial = {"type": "state", "state": eng.snapshot_for(token)}

                self.send_response(HTTPStatus.OK)
                self.send_header("Content-Type", "text/event-stream; charset=utf-8")
                self.send_header("Cache-Control", "no-cache")
                self.send_header("Connection", "keep-alive")
                self.send_header("X-Accel-Buffering", "no")
                self.end_headers()
                try:
                    self.wfile.write(f"data: {json.dumps(initial, ensure_ascii=False)}\n\n".encode("utf-8"))
                    self.wfile.flush()
                    while True:
                        try:
                            payload = q.get(timeout=15.0)
                            self.wfile.write(f"data: {json.dumps(payload, ensure_ascii=False)}\n\n".encode("utf-8"))
                            self.wfile.flush()
                        except queue.Empty:
                            self.wfile.write(b": keepalive\n\n")
                            self.wfile.flush()
                except Exception:
                    pass
                finally:
                    with room["lock"]:
                        if room["sse_subs"].get(token) is q:
                            room["sse_subs"].pop(token, None)
                return

        if path.startswith("/api/rooms/"):
            parts = [p for p in path.split("/") if p]
            if len(parts) < 4:
                self._send_json(404, {"error": "Unknown route"})
                return
            code = parts[2].upper()
            token = str(body.get("token") or "")
            room = MANAGER.get_room(code)
            if not room:
                self._send_json(404, {"ok": False, "error": "Szoba nem található."})
                return

            with room["lock"]:
                role = MANAGER.get_role(room, token)
                if not role:
                    self._send_json(403, {"ok": False, "error": "Érvénytelen játékos token."})
                    return
                room["updated_at"] = time.time()
                eng = room["engine"]

                if parts[3] == "emote":
                    MANAGER.broadcast_emote(room, role, str(body.get("text") or ""))
                    self._send_json(200, {"ok": True})
                    return

                if parts[3] == "rematch":
                    new_game = str(body.get("game_type") or room["game_type"])
                    new_topic = str(body.get("topic") or room["topic"])
                    new_variant = str(body.get("chess_variant") or room["chess_variant"])
                    new_map = str(body.get("map_id") or room["map_id"])
                    if new_topic in tasks_data.TOPIC_OPTIONS:
                        room["topic"] = new_topic
                    room["game_type"] = "brawl" if new_game == "brawl" else "chess"
                    room["chess_variant"] = new_variant
                    room["map_id"] = new_map
                    room["win_recorded"] = False

                    old_players = list(room["players"].items())
                    if room["game_type"] == "chess":
                        room["engine"] = ChessGame(
                            topic=room["topic"],
                            variant=new_variant,
                            time_limit_sec=room["time_limit_sec"],
                        )
                        mapped = {}
                        for idx, (_, pinfo) in enumerate(old_players):
                            mapped["w" if idx == 0 else "b"] = pinfo
                        room["players"] = mapped
                        room["engine"].start_clock_if_ready(len(mapped) == 2)
                    else:
                        room["engine"] = BrawlGame(
                            topic=room["topic"],
                            map_id=room["map_id"],
                            target_kills=room["target_kills"],
                        )
                        mapped = {}
                        for idx, (_, pinfo) in enumerate(old_players):
                            mapped["p1" if idx == 0 else "p2"] = pinfo
                        room["players"] = mapped
                        if room["vs_bot"]:
                            room["engine"].bot_enabled = True
                    MANAGER._broadcast_locked(room, include_static=True)
                    new_role = MANAGER.get_role(room, token)
                    self._send_json(
                        200,
                        {"ok": True, "role": new_role, "state": MANAGER._room_state_locked(room, new_role, include_static=True)},
                    )
                    return

                if room["game_type"] == "chess" and len(parts) == 5 and parts[3] == "chess":
                    action = parts[4]
                    if action == "request_move":
                        if len(room["players"]) < 2:
                            self._send_json(400, {"ok": False, "error": "Várd meg, amíg csatlakozik az ellenfél!"})
                            return
                        fr = body.get("from", [0, 0])
                        to = body.get("to", [0, 0])
                        ok, msg = eng.request_move(role, int(fr[0]), int(fr[1]), int(to[0]), int(to[1]))
                        if not ok:
                            self._send_json(400, {"ok": False, "error": msg})
                            return
                        MANAGER._broadcast_locked(room, include_static=True)
                        self._send_json(200, {"ok": True, "state": MANAGER._room_state_locked(room, role, include_static=True)})
                        return

                    if action == "cancel_move":
                        eng.cancel_pending_move(role)
                        MANAGER._broadcast_locked(room, include_static=True)
                        self._send_json(200, {"ok": True, "state": MANAGER._room_state_locked(room, role, include_static=True)})
                        return

                    if action == "resign":
                        eng.resign(role)
                        MANAGER._broadcast_locked(room, include_static=True)
                        self._send_json(200, {"ok": True, "state": MANAGER._room_state_locked(room, role, include_static=True)})
                        return

                    if action == "draw":
                        res_d = eng.offer_or_accept_draw(role)
                        MANAGER._broadcast_locked(room, include_static=True)
                        self._send_json(200, {"ok": True, "draw_status": res_d, "state": MANAGER._room_state_locked(room, role, include_static=True)})
                        return

                    if action == "submit_answer":
                        res = eng.submit_answer(role, body.get("submission"))
                        if not res.get("ok"):
                            self._send_json(400, {"ok": False, "error": res.get("message", "Hiba")})
                            return
                        if room["vs_bot"] and not eng.winner and eng.turn == "b":
                            guard = 0
                            while not eng.winner and eng.turn == "b" and guard < 3:
                                eng.bot_take_turn()
                                guard += 1
                        MANAGER._broadcast_locked(room, include_static=True)
                        self._send_json(200, {**res, "state": MANAGER._room_state_locked(room, role, include_static=True)})
                        return

                if room["game_type"] == "brawl" and len(parts) == 5 and parts[3] == "brawl":
                    action = parts[4]
                    if action == "brawler":
                        ok = eng.set_brawler(role, str(body.get("brawler") or "volt"))
                        MANAGER._broadcast_locked(room, include_static=False)
                        self._send_json(200, {"ok": ok, "state": MANAGER._room_state_locked(room, role, include_static=True)})
                        return
                    if action == "input":
                        eng.set_input(role, body)
                        self._send_json(200, {"ok": True})
                        return
                    if action == "interact":
                        if len(room["players"]) < 2:
                            self._send_json(400, {"ok": False, "error": "Várd meg a 2. játékost!"})
                            return
                        res = eng.request_interact(role, body.get("target_id"))
                        self._send_json(200 if res.get("ok") else 400, res)
                        return
                    if action == "cancel_interact":
                        eng.cancel_interact(role)
                        self._send_json(200, {"ok": True})
                        return
                    if action == "submit_task":
                        res = eng.submit_task(role, body.get("submission"))
                        MANAGER._broadcast_locked(room, include_static=False)
                        self._send_json(200 if res.get("ok") else 400, res)
                        return

                self._send_json(404, {"error": "Ismeretlen művelet."})
                return

        self._send_json(404, {"error": "Not found"})


def run_server(host: str = "0.0.0.0", port: int | None = None) -> None:
    listen_port = int(port or os.environ.get("PORT") or "8090")
    t = threading.Thread(target=_game_tick_loop, daemon=True)
    t.start()
    ThreadingHTTPServer.request_queue_size = 128
    ThreadingHTTPServer.daemon_threads = True
    ThreadingHTTPServer.allow_reuse_address = True
    httpd = ThreadingHTTPServer((host, listen_port), AppHandler)
    print(f"Fizika & Logika Aréna szerver elindult: http://localhost:{listen_port}", flush=True)
    httpd.serve_forever()


if __name__ == "__main__":
    run_server()
