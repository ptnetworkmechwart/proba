"""Real-time 2D Brawl-style Arena engine ('Áramkör Brawl') with:
- 4 Brawler classes (Volt-Vadász, Ohm-Törő, Logika-Mester, Lenz-Mágnes)
- 3 Arena maps (Energiakapus Aréna, Labirintus Bunker, Nyílt Stadion)
- Task-locked energy gates, weapon/power chests, speed boost pads, stealth bushes
- Velocity fields (vx, vy) on players & projectiles for smooth client prediction/extrapolation
- Compact state mode (omitting static geometry on periodic ticks)
"""

from __future__ import annotations

import math
import random
import time
from typing import Any

import tasks_data

ARENA_W = 1400
ARENA_H = 900
PLAYER_RADIUS = 20

BRAWLERS: dict[str, dict[str, Any]] = {
    "volt": {
        "name": "Volt-Vadász",
        "subtitle": "Plazma sorozatlövő",
        "hp": 1250,
        "speed": 250.0,
        "damage": 145,
        "pellets": 3,
        "burst_interval": 0.08,
        "spread": 0.06,
        "proj_speed": 710.0,
        "proj_range": 550.0,
        "proj_radius": 7.0,
        "reload_time": 1.2,
        "fire_cooldown": 0.36,
        "ulti_name": "Villám-ágyú (falon átütő)",
        "color": "#38bdf8",
    },
    "ohm": {
        "name": "Ohm-Törő",
        "subtitle": "Közeli sokkhullám tank",
        "hp": 1850,
        "speed": 230.0,
        "damage": 120,
        "pellets": 5,
        "burst_interval": 0.0,
        "spread": 0.46,
        "proj_speed": 620.0,
        "proj_range": 320.0,
        "proj_radius": 8.0,
        "reload_time": 1.4,
        "fire_cooldown": 0.40,
        "ulti_name": "Szupervezető Roham (+Pajzs)",
        "color": "#fb923c",
    },
    "logic": {
        "name": "Logika-Mester",
        "subtitle": "Hosszútávú lézer & Tesla-torony",
        "hp": 1000,
        "speed": 255.0,
        "damage": 185,
        "max_damage": 420,
        "pellets": 1,
        "burst_interval": 0.0,
        "spread": 0.0,
        "proj_speed": 900.0,
        "proj_range": 770.0,
        "proj_radius": 7.0,
        "reload_time": 1.3,
        "fire_cooldown": 0.44,
        "ulti_name": "Tesla-Torony telepítése",
        "color": "#a78bfa",
    },
    "lenz": {
        "name": "Lenz-Mágnes",
        "subtitle": "Pattanó mágneskorong & szívóhullám",
        "hp": 1450,
        "speed": 244.0,
        "damage": 165,
        "pellets": 2,
        "burst_interval": 0.0,
        "spread": 0.16,
        "proj_speed": 640.0,
        "proj_range": 620.0,
        "proj_radius": 9.0,
        "reload_time": 1.32,
        "fire_cooldown": 0.42,
        "ulti_name": "Mágneses Lökéshullám (+300 HP & Stun)",
        "color": "#34d399",
    },
}

MAP_OPTIONS: dict[str, str] = {
    "arena": "Energiakapus Aréna (3 sávos, laborokkal)",
    "maze": "Labirintus Bunker (fedezékes közelharc)",
    "stadium": "Nyílt Stadion (gyors pörgős párbaj)",
}


def _outer_walls() -> list[dict[str, float]]:
    return [
        {"x": 0, "y": 0, "w": ARENA_W, "h": 20},
        {"x": 0, "y": ARENA_H - 20, "w": ARENA_W, "h": 20},
        {"x": 0, "y": 20, "w": 20, "h": ARENA_H - 40},
        {"x": ARENA_W - 20, "y": 20, "w": 20, "h": ARENA_H - 40},
    ]


def build_map_layout(map_id: str) -> dict[str, Any]:
    if map_id == "maze":
        walls = _outer_walls() + [
            {"x": 270, "y": 20, "w": 24, "h": 140},
            {"x": 270, "y": 265, "w": 24, "h": 135},
            {"x": 270, "y": 500, "w": 24, "h": 135},
            {"x": 270, "y": 740, "w": 24, "h": 140},
            {"x": 1106, "y": 20, "w": 24, "h": 140},
            {"x": 1106, "y": 265, "w": 24, "h": 135},
            {"x": 1106, "y": 500, "w": 24, "h": 135},
            {"x": 1106, "y": 740, "w": 24, "h": 140},
            # Maze corridors
            {"x": 450, "y": 140, "w": 28, "h": 240},
            {"x": 450, "y": 520, "w": 28, "h": 240},
            {"x": 922, "y": 140, "w": 28, "h": 240},
            {"x": 922, "y": 520, "w": 28, "h": 240},
            {"x": 610, "y": 250, "w": 180, "h": 26},
            {"x": 610, "y": 624, "w": 180, "h": 26},
        ]
        gates = [
            {"id": "g_l_top", "label": "Bal felső kapu", "x": 270, "y": 160, "w": 24, "h": 105, "open": False, "task_id": None},
            {"id": "g_l_mid", "label": "Bal főkapu", "x": 270, "y": 400, "w": 24, "h": 100, "open": False, "task_id": None},
            {"id": "g_l_bot", "label": "Bal alsó kapu", "x": 270, "y": 635, "w": 24, "h": 105, "open": False, "task_id": None},
            {"id": "g_r_top", "label": "Jobb felső kapu", "x": 1106, "y": 160, "w": 24, "h": 105, "open": False, "task_id": None},
            {"id": "g_r_mid", "label": "Jobb főkapu", "x": 1106, "y": 400, "w": 24, "h": 100, "open": False, "task_id": None},
            {"id": "g_r_bot", "label": "Jobb alsó kapu", "x": 1106, "y": 635, "w": 24, "h": 105, "open": False, "task_id": None},
        ]
        bushes = [
            {"x": 340, "y": 405, "w": 85, "h": 90},
            {"x": 975, "y": 405, "w": 85, "h": 90},
            {"x": 540, "y": 320, "w": 90, "h": 80},
            {"x": 770, "y": 500, "w": 90, "h": 80},
        ]
        speed_pads = [
            {"x": 700.0, "y": 130.0, "r": 30.0},
            {"x": 700.0, "y": 770.0, "r": 30.0},
        ]
        nodes = [
            {"id": "chest_top", "kind": "bounce", "title": "Pattanó Korong Láda", "reward": "Falról pattanó lövedékek!", "icon": "B", "x": 700.0, "y": 200.0, "opened": False, "respawn_at": 0.0, "task_id": None},
            {"id": "chest_bot", "kind": "vampire", "title": "Energiaelszívó Láda", "reward": "+25% Életelszívás találatkor!", "icon": "V", "x": 700.0, "y": 700.0, "opened": False, "respawn_at": 0.0, "task_id": None},
            {"id": "chest_nw", "kind": "multi_shot", "title": "Szórás Erősítő", "reward": "+2 extra lövedék!", "icon": "+2", "x": 530.0, "y": 140.0, "opened": False, "respawn_at": 0.0, "task_id": None},
            {"id": "chest_se", "kind": "power_up", "title": "Plazma Erősítő", "reward": "+35% fegyvererő!", "icon": "E", "x": 870.0, "y": 760.0, "opened": False, "respawn_at": 0.0, "task_id": None},
            {"id": "chest_center", "kind": "master_cube", "title": "Mester Energia-Mag", "reward": "+1 Power Cube (+25% sebzés, +220 HP, +50% Ulti)", "icon": "M", "x": 700.0, "y": 450.0, "opened": False, "respawn_at": 0.0, "task_id": None},
            {"id": "recharger_p1", "kind": "recharger", "title": "Kék Bázis Töltő", "reward": "Full HP + Lőszer + +50% Ulti!", "icon": "R", "x": 110.0, "y": 190.0, "opened": False, "respawn_at": 0.0, "task_id": None},
            {"id": "recharger_p2", "kind": "recharger", "title": "Piros Bázis Töltő", "reward": "Full HP + Lőszer + +50% Ulti!", "icon": "R", "x": 1290.0, "y": 710.0, "opened": False, "respawn_at": 0.0, "task_id": None},
        ]
        return {"walls": walls, "gates": gates, "bushes": bushes, "speed_pads": speed_pads, "nodes": nodes}

    if map_id == "stadium":
        walls = _outer_walls() + [
            {"x": 270, "y": 20, "w": 24, "h": 340},
            {"x": 270, "y": 540, "w": 24, "h": 340},
            {"x": 1106, "y": 20, "w": 24, "h": 340},
            {"x": 1106, "y": 540, "w": 24, "h": 340},
            {"x": 520, "y": 230, "w": 64, "h": 64},
            {"x": 816, "y": 230, "w": 64, "h": 64},
            {"x": 520, "y": 606, "w": 64, "h": 64},
            {"x": 816, "y": 606, "w": 64, "h": 64},
        ]
        gates = [
            {"id": "g_l_mid", "label": "Kék Stadionkapu", "x": 270, "y": 360, "w": 24, "h": 180, "open": False, "task_id": None},
            {"id": "g_r_mid", "label": "Piros Stadionkapu", "x": 1106, "y": 360, "w": 24, "h": 180, "open": False, "task_id": None},
        ]
        bushes = [
            {"x": 645, "y": 140, "w": 110, "h": 90},
            {"x": 645, "y": 670, "w": 110, "h": 90},
            {"x": 400, "y": 405, "w": 80, "h": 90},
            {"x": 920, "y": 405, "w": 80, "h": 90},
        ]
        speed_pads = [
            {"x": 540.0, "y": 450.0, "r": 30.0},
            {"x": 860.0, "y": 450.0, "r": 30.0},
        ]
        nodes = [
            {"id": "chest_n", "kind": "power_up", "title": "Plazma Erősítő", "reward": "+35% fegyvererő!", "icon": "E", "x": 700.0, "y": 90.0, "opened": False, "respawn_at": 0.0, "task_id": None},
            {"id": "chest_s", "kind": "rapid", "title": "Turbo Kondenzátor", "reward": "+35% tűzgyorsaság & +18% sebesség!", "icon": "G", "x": 700.0, "y": 810.0, "opened": False, "respawn_at": 0.0, "task_id": None},
            {"id": "chest_w", "kind": "shield", "title": "Zener-Pajzs", "reward": "+380 pajzs HP!", "icon": "P", "x": 380.0, "y": 140.0, "opened": False, "respawn_at": 0.0, "task_id": None},
            {"id": "chest_e", "kind": "vampire", "title": "Energiaelszívó", "reward": "+25% Életelszívás!", "icon": "V", "x": 1020.0, "y": 760.0, "opened": False, "respawn_at": 0.0, "task_id": None},
            {"id": "chest_center", "kind": "master_cube", "title": "Mester Energia-Mag", "reward": "+1 Power Cube (+25% sebzés, +220 HP, +50% Ulti)", "icon": "M", "x": 700.0, "y": 450.0, "opened": False, "respawn_at": 0.0, "task_id": None},
            {"id": "recharger_p1", "kind": "recharger", "title": "Kék Bázis Töltő", "reward": "Full HP + Lőszer + +50% Ulti!", "icon": "R", "x": 110.0, "y": 190.0, "opened": False, "respawn_at": 0.0, "task_id": None},
            {"id": "recharger_p2", "kind": "recharger", "title": "Piros Bázis Töltő", "reward": "Full HP + Lőszer + +50% Ulti!", "icon": "R", "x": 1290.0, "y": 710.0, "opened": False, "respawn_at": 0.0, "task_id": None},
        ]
        return {"walls": walls, "gates": gates, "bushes": bushes, "speed_pads": speed_pads, "nodes": nodes}

    # Default: "arena" (3-lane gated arena)
    walls = _outer_walls() + [
        {"x": 270, "y": 20, "w": 24, "h": 90},
        {"x": 270, "y": 220, "w": 24, "h": 175},
        {"x": 270, "y": 505, "w": 24, "h": 175},
        {"x": 270, "y": 790, "w": 24, "h": 90},
        {"x": 1106, "y": 20, "w": 24, "h": 90},
        {"x": 1106, "y": 220, "w": 24, "h": 175},
        {"x": 1106, "y": 505, "w": 24, "h": 175},
        {"x": 1106, "y": 790, "w": 24, "h": 90},
        {"x": 294, "y": 270, "w": 351, "h": 24},
        {"x": 755, "y": 270, "w": 351, "h": 24},
        {"x": 294, "y": 606, "w": 351, "h": 24},
        {"x": 755, "y": 606, "w": 351, "h": 24},
        {"x": 470, "y": 355, "w": 52, "h": 52},
        {"x": 470, "y": 493, "w": 52, "h": 52},
        {"x": 878, "y": 355, "w": 52, "h": 52},
        {"x": 878, "y": 493, "w": 52, "h": 52},
        {"x": 678, "y": 362, "w": 44, "h": 44},
        {"x": 678, "y": 494, "w": 44, "h": 44},
    ]
    gates = [
        {"id": "g_l_top", "label": "Bal felső kapu", "x": 270, "y": 110, "w": 24, "h": 110, "open": False, "task_id": None},
        {"id": "g_l_mid", "label": "Bal főkapu", "x": 270, "y": 395, "w": 24, "h": 110, "open": False, "task_id": None},
        {"id": "g_l_bot", "label": "Bal alsó kapu", "x": 270, "y": 680, "w": 24, "h": 110, "open": False, "task_id": None},
        {"id": "g_r_top", "label": "Jobb felső kapu", "x": 1106, "y": 110, "w": 24, "h": 110, "open": False, "task_id": None},
        {"id": "g_r_mid", "label": "Jobb főkapu", "x": 1106, "y": 395, "w": 24, "h": 110, "open": False, "task_id": None},
        {"id": "g_r_bot", "label": "Jobb alsó kapu", "x": 1106, "y": 680, "w": 24, "h": 110, "open": False, "task_id": None},
        {"id": "g_mid_top", "label": "Fegyverlabor kapu", "x": 645, "y": 270, "w": 110, "h": 24, "open": False, "task_id": None},
        {"id": "g_mid_bot", "label": "Pajzslabor kapu", "x": 645, "y": 606, "w": 110, "h": 24, "open": False, "task_id": None},
    ]
    bushes = [
        {"x": 565, "y": 410, "w": 90, "h": 80},
        {"x": 745, "y": 410, "w": 90, "h": 80},
        {"x": 410, "y": 95, "w": 95, "h": 95},
        {"x": 895, "y": 95, "w": 95, "h": 95},
        {"x": 410, "y": 710, "w": 95, "h": 95},
        {"x": 895, "y": 710, "w": 95, "h": 95},
    ]
    speed_pads = [
        {"x": 370.0, "y": 450.0, "r": 26.0},
        {"x": 1030.0, "y": 450.0, "r": 26.0},
    ]
    nodes = [
        {"id": "chest_top_l", "kind": "multi_shot", "title": "Túlfeszültség Láda", "reward": "+2 extra lövedék!", "icon": "+2", "x": 540.0, "y": 140.0, "opened": False, "respawn_at": 0.0, "task_id": None},
        {"id": "chest_top_r", "kind": "power_up", "title": "Plazma Erősítő", "reward": "+35% fegyvererő!", "icon": "E", "x": 860.0, "y": 140.0, "opened": False, "respawn_at": 0.0, "task_id": None},
        {"id": "chest_bot_l", "kind": "shield", "title": "Zener-Pajzs Generátor", "reward": "+380 pajzs HP!", "icon": "P", "x": 540.0, "y": 760.0, "opened": False, "respawn_at": 0.0, "task_id": None},
        {"id": "chest_bot_r", "kind": "rapid", "title": "Turbo Kondenzátor", "reward": "+35% tűzgyorsaság & +18% sebesség!", "icon": "G", "x": 860.0, "y": 760.0, "opened": False, "respawn_at": 0.0, "task_id": None},
        {"id": "chest_center", "kind": "master_cube", "title": "Mester Energia-Mag", "reward": "+1 Power Cube (+25% sebzés, +220 HP, +50% Ulti)", "icon": "M", "x": 700.0, "y": 450.0, "opened": False, "respawn_at": 0.0, "task_id": None},
        {"id": "recharger_p1", "kind": "recharger", "title": "Kék Bázis Töltő", "reward": "Full HP + Lőszer + +50% Ulti!", "icon": "R", "x": 110.0, "y": 190.0, "opened": False, "respawn_at": 0.0, "task_id": None},
        {"id": "recharger_p2", "kind": "recharger", "title": "Piros Bázis Töltő", "reward": "Full HP + Lőszer + +50% Ulti!", "icon": "R", "x": 1290.0, "y": 710.0, "opened": False, "respawn_at": 0.0, "task_id": None},
    ]
    return {"walls": walls, "gates": gates, "bushes": bushes, "speed_pads": speed_pads, "nodes": nodes}


def _circle_rect_resolve(cx: float, cy: float, r: float, rect: dict[str, float]) -> tuple[float, float]:
    rx, ry, rw, rh = rect["x"], rect["y"], rect["w"], rect["h"]
    closest_x = max(rx, min(cx, rx + rw))
    closest_y = max(ry, min(cy, ry + rh))
    dx = cx - closest_x
    dy = cy - closest_y
    dist2 = dx * dx + dy * dy
    if dist2 >= r * r:
        return cx, cy
    if dist2 > 1e-8:
        dist = math.sqrt(dist2)
        push = r - dist
        return cx + (dx / dist) * push, cy + (dy / dist) * push
    left = cx - rx
    right = (rx + rw) - cx
    top = cy - ry
    bot = (ry + rh) - cy
    m = min(left, right, top, bot)
    if m == left:
        return rx - r, cy
    if m == right:
        return rx + rw + r, cy
    if m == top:
        return cx, ry - r
    return cx, ry + rh + r


def _circle_hits_rect(cx: float, cy: float, r: float, rect: dict[str, float]) -> bool:
    rx, ry, rw, rh = rect["x"], rect["y"], rect["w"], rect["h"]
    closest_x = max(rx, min(cx, rx + rw))
    closest_y = max(ry, min(cy, ry + rh))
    dx = cx - closest_x
    dy = cy - closest_y
    return dx * dx + dy * dy <= r * r


class BrawlGame:
    def __init__(self, topic: str = "mixed", map_id: str = "arena", target_kills: int = 3) -> None:
        self.topic = topic
        self.map_id = map_id if map_id in MAP_OPTIONS else "arena"
        self.target_kills = 5 if int(target_kills) == 5 else 3
        layout = build_map_layout(self.map_id)
        self.walls = layout["walls"]
        self.gates = layout["gates"]
        self.bushes = layout["bushes"]
        self.speed_pads = layout["speed_pads"]
        self.nodes = layout["nodes"]
        self.used_task_ids: set[str] = set()

        self.players: dict[str, dict[str, Any]] = {
            "p1": self._new_player("p1", 110.0, 450.0, "volt", 0.0),
            "p2": self._new_player("p2", 1290.0, 450.0, "ohm", math.pi),
        }
        self.projectiles: list[dict[str, Any]] = []
        self.turrets: list[dict[str, Any]] = []
        self.burst_queue: list[dict[str, Any]] = []
        self.effects: list[dict[str, Any]] = []
        self.events: list[dict[str, Any]] = []
        self.next_id = 1
        self.winner: str | None = None
        self.win_reason = ""
        self.started_at = time.time()
        self.last_tick = time.time()
        self.bot_enabled = False
        self._bot_think_at = 0.0

    def _new_player(self, pid: str, x: float, y: float, brawler: str, aim: float) -> dict[str, Any]:
        spec = BRAWLERS.get(brawler, BRAWLERS["volt"])
        return {
            "id": pid,
            "brawler": brawler,
            "x": x,
            "y": y,
            "vx": 0.0,
            "vy": 0.0,
            "spawn_x": x,
            "spawn_y": y,
            "aim": aim,
            "hp": spec["hp"],
            "max_hp": spec["hp"],
            "shield": 0.0,
            "ammo": 3.0,
            "max_ammo": 3,
            "ulti": 0.0,
            "power_cubes": 0,
            "upgrades": {
                "multi_shot": False,
                "power_up": False,
                "rapid": False,
                "bounce": False,
                "vampire": False,
            },
            "kills": 0,
            "kill_streak": 0,
            "deaths": 0,
            "tasks_solved": 0,
            "tasks_failed": 0,
            "alive": True,
            "respawn_at": 0.0,
            "invuln_until": 0.0,
            "stun_until": 0.0,
            "boost_until": 0.0,
            "dash_until": 0.0,
            "dash_vx": 0.0,
            "dash_vy": 0.0,
            "fire_cd_until": 0.0,
            "pending_task": None,
            "input": {"dx": 0.0, "dy": 0.0, "aim": aim, "shoot": False, "ulti": False},
        }

    def set_brawler(self, pid: str, brawler: str) -> bool:
        if pid not in self.players or brawler not in BRAWLERS:
            return False
        p = self.players[pid]
        spec = BRAWLERS[brawler]
        p["brawler"] = brawler
        p["max_hp"] = spec["hp"] + p["power_cubes"] * 220
        p["hp"] = min(p["max_hp"], spec["hp"] + p["power_cubes"] * 220)
        return True

    def set_input(self, pid: str, data: dict[str, Any]) -> None:
        if pid not in self.players:
            return
        p = self.players[pid]
        inp = p["input"]
        try:
            dx = float(data.get("dx", inp["dx"]))
            dy = float(data.get("dy", inp["dy"]))
        except (TypeError, ValueError):
            dx, dy = 0.0, 0.0
        mag = math.hypot(dx, dy)
        if mag > 1.0:
            dx /= mag
            dy /= mag
        inp["dx"] = dx
        inp["dy"] = dy
        if "aim" in data:
            try:
                inp["aim"] = float(data["aim"])
                p["aim"] = inp["aim"]
            except (TypeError, ValueError):
                pass
        if "shoot" in data:
            inp["shoot"] = bool(data["shoot"])
        if data.get("ulti"):
            inp["ulti"] = True

    def _find_nearby_interactable(self, pid: str) -> tuple[str, dict[str, Any]] | None:
        p = self.players[pid]
        now = time.time()
        best_dist = 96.0
        found: tuple[str, dict[str, Any]] | None = None

        for g in self.gates:
            if g["open"]:
                continue
            gx = g["x"] + g["w"] / 2.0
            gy = g["y"] + g["h"] / 2.0
            d = math.hypot(p["x"] - gx, p["y"] - gy)
            if d < best_dist:
                best_dist = d
                found = ("gate", g)

        for nd in self.nodes:
            if nd["opened"] or nd["respawn_at"] > now:
                continue
            d = math.hypot(p["x"] - nd["x"], p["y"] - nd["y"])
            if d < best_dist:
                best_dist = d
                found = ("node", nd)
        return found

    def request_interact(self, pid: str, target_id: str | None = None) -> dict[str, Any]:
        if self.winner:
            return {"ok": False, "message": "A meccs már véget ért."}
        p = self.players.get(pid)
        if not p or not p["alive"]:
            return {"ok": False, "message": "Várd meg az újraéledést!"}
        now = time.time()
        if p["stun_until"] > now:
            return {"ok": False, "message": "Rövidzárlat alatt vagy!"}

        if p["pending_task"]:
            t = tasks_data.TASKS_BY_ID[p["pending_task"]["task_id"]]
            return {"ok": True, "task": tasks_data.public_task_payload(t), "target": p["pending_task"]}

        target_kind = ""
        target_obj: dict[str, Any] | None = None
        if target_id:
            for g in self.gates:
                if g["id"] == target_id and not g["open"]:
                    if math.hypot(p["x"] - (g["x"] + g["w"] / 2), p["y"] - (g["y"] + g["h"] / 2)) <= 120:
                        target_kind, target_obj = "gate", g
                        break
            if not target_obj:
                for nd in self.nodes:
                    if nd["id"] == target_id and not nd["opened"] and nd["respawn_at"] <= now:
                        if math.hypot(p["x"] - nd["x"], p["y"] - nd["y"]) <= 120:
                            target_kind, target_obj = "node", nd
                            break
        else:
            found = self._find_nearby_interactable(pid)
            if found:
                target_kind, target_obj = found

        if not target_obj:
            return {"ok": False, "message": "Menj közelebb egy zárt kapuhoz vagy ládához!"}

        if not target_obj.get("task_id"):
            drawn = tasks_data.draw_task(self.topic, self.used_task_ids)
            target_obj["task_id"] = drawn["id"]

        task = tasks_data.TASKS_BY_ID[target_obj["task_id"]]
        p["pending_task"] = {
            "target_type": target_kind,
            "target_id": target_obj["id"],
            "title": target_obj.get("label") or target_obj.get("title"),
            "reward": "Átjáró megnyitása!" if target_kind == "gate" else target_obj.get("reward", ""),
            "task_id": task["id"],
        }
        return {"ok": True, "task": tasks_data.public_task_payload(task), "target": p["pending_task"]}

    def cancel_interact(self, pid: str) -> None:
        p = self.players.get(pid)
        if p:
            p["pending_task"] = None

    def submit_task(self, pid: str, submission: Any) -> dict[str, Any]:
        p = self.players.get(pid)
        if not p or not p["pending_task"]:
            return {"ok": False, "message": "Nincs aktív feladatod."}
        pt = p["pending_task"]
        task_id = pt["task_id"]
        is_correct, explanation = tasks_data.check_task_answer(task_id, submission)
        p["pending_task"] = None
        now = time.time()

        target_obj: dict[str, Any] | None = None
        if pt["target_type"] == "gate":
            target_obj = next((g for g in self.gates if g["id"] == pt["target_id"]), None)
        else:
            target_obj = next((n for n in self.nodes if n["id"] == pt["target_id"]), None)

        if not is_correct:
            p["tasks_failed"] += 1
            p["stun_until"] = now + 2.2
            p["hp"] = max(1, p["hp"] - 75)
            self._add_effect("shock", p["x"], p["y"], "#ef4444")
            self._log_event(f"{pid.upper()} rövidzárlatot kapott egy hibás feladattól!")
            return {"ok": True, "correct": False, "explanation": explanation}

        p["tasks_solved"] += 1
        p["ulti"] = min(100.0, p["ulti"] + 22.0)
        p["boost_until"] = max(p["boost_until"], now + 1.5)
        if target_obj:
            target_obj["task_id"] = None
            if pt["target_type"] == "gate":
                if not target_obj["open"]:
                    target_obj["open"] = True
                    gx = target_obj["x"] + target_obj["w"] / 2.0
                    gy = target_obj["y"] + target_obj["h"] / 2.0
                    self._add_effect("unlock", gx, gy, "#22c55e")
                    self._log_event(f"{target_obj['label']} kinyitva!")
            else:
                kind = target_obj["kind"]
                if kind == "recharger":
                    target_obj["respawn_at"] = now + 12.0
                    p["hp"] = p["max_hp"]
                    p["ammo"] = float(p["max_ammo"])
                    p["ulti"] = min(100.0, p["ulti"] + 50.0)
                elif kind == "master_cube":
                    target_obj["respawn_at"] = now + 24.0
                    p["power_cubes"] += 1
                    p["max_hp"] += 220
                    p["hp"] = min(p["max_hp"], p["hp"] + 260)
                    p["ulti"] = min(100.0, p["ulti"] + 50.0)
                else:
                    if not target_obj["opened"]:
                        target_obj["opened"] = True
                        if kind in ("multi_shot", "power_up", "rapid", "bounce", "vampire"):
                            p["upgrades"][kind] = True
                        elif kind == "shield":
                            p["shield"] = min(500.0, p["shield"] + 380.0)
                self._add_effect("powerup", target_obj["x"], target_obj["y"], "#facc15")
                self._log_event(f"{target_obj['title']} megszerezve ({target_obj['reward']})!")

        return {"ok": True, "correct": True, "explanation": explanation}

    def _add_effect(self, kind: str, x: float, y: float, color: str) -> None:
        self.effects.append({"kind": kind, "x": x, "y": y, "color": color, "expires": time.time() + 0.45})

    def _log_event(self, text: str) -> None:
        self.events.append({"text": text, "ts": time.time()})
        if len(self.events) > 8:
            self.events = self.events[-8:]

    def _damage_multiplier(self, p: dict[str, Any]) -> float:
        mult = 1.0 + p["power_cubes"] * 0.25
        if p["upgrades"]["power_up"]:
            mult += 0.35
        return mult

    def _spawn_projectile(
        self,
        owner: str,
        x: float,
        y: float,
        angle: float,
        speed: float,
        dmg: float,
        rng: float,
        radius: float,
        color: str,
        pierce_walls: bool = False,
        bounces_left: int = 0,
        sniper_base: float | None = None,
        sniper_max: float | None = None,
    ) -> None:
        self.projectiles.append(
            {
                "id": self.next_id,
                "owner": owner,
                "x": x,
                "y": y,
                "traveled": 0.0,
                "vx": math.cos(angle) * speed,
                "vy": math.sin(angle) * speed,
                "dmg": dmg,
                "range": rng,
                "radius": radius,
                "color": color,
                "pierce_walls": pierce_walls,
                "bounces_left": bounces_left,
                "sniper_base": sniper_base,
                "sniper_max": sniper_max,
                "hit_targets": set(),
            }
        )
        self.next_id += 1

    def _fire_weapon(self, p: dict[str, Any], now: float) -> None:
        spec = BRAWLERS[p["brawler"]]
        cd = spec["fire_cooldown"] * (0.72 if p["upgrades"]["rapid"] else 1.0)
        if p["ammo"] < 1.0 or p["fire_cd_until"] > now or p["stun_until"] > now:
            return
        p["ammo"] -= 1.0
        p["fire_cd_until"] = now + cd
        mult = self._damage_multiplier(p)
        aim = p["aim"]
        extra = 2 if p["upgrades"]["multi_shot"] else 0
        base_bounce = 1 if p["upgrades"]["bounce"] else 0

        if p["brawler"] == "volt":
            total_bolts = spec["pellets"] + (1 if extra else 0)
            for idx in range(total_bolts):
                delay = idx * spec["burst_interval"]
                spread_off = random.uniform(-spec["spread"], spec["spread"])
                if extra and idx == total_bolts - 1:
                    spread_off += 0.14
                self.burst_queue.append(
                    {
                        "fire_at": now + delay,
                        "owner": p["id"],
                        "angle": aim + spread_off,
                        "speed": spec["proj_speed"],
                        "dmg": spec["damage"] * mult,
                        "range": spec["proj_range"],
                        "radius": spec["proj_radius"],
                        "color": spec["color"],
                        "bounces": base_bounce,
                    }
                )
        elif p["brawler"] == "ohm":
            count = spec["pellets"] + extra
            for i in range(count):
                frac = (i / max(1, count - 1)) - 0.5
                ang = aim + frac * spec["spread"] * (1.2 if extra else 1.0)
                self._spawn_projectile(
                    p["id"],
                    p["x"] + math.cos(ang) * 20,
                    p["y"] + math.sin(ang) * 20,
                    ang,
                    spec["proj_speed"],
                    spec["damage"] * mult,
                    spec["proj_range"],
                    spec["proj_radius"],
                    spec["color"],
                    bounces_left=base_bounce,
                )
        elif p["brawler"] == "lenz":
            count = spec["pellets"] + (1 if extra else 0)
            for i in range(count):
                frac = (i / max(1, count - 1)) - 0.5
                ang = aim + frac * spec["spread"] * 1.4
                self._spawn_projectile(
                    p["id"],
                    p["x"] + math.cos(ang) * 20,
                    p["y"] + math.sin(ang) * 20,
                    ang,
                    spec["proj_speed"],
                    spec["damage"] * mult,
                    spec["proj_range"],
                    spec["proj_radius"],
                    spec["color"],
                    bounces_left=1 + base_bounce,
                )
        else:  # logic sniper
            angles = [aim] if not extra else [aim - 0.07, aim, aim + 0.07]
            for ang in angles:
                self._spawn_projectile(
                    p["id"],
                    p["x"] + math.cos(ang) * 20,
                    p["y"] + math.sin(ang) * 20,
                    ang,
                    spec["proj_speed"],
                    spec["damage"] * mult,
                    spec["proj_range"],
                    spec["proj_radius"],
                    spec["color"],
                    bounces_left=base_bounce,
                    sniper_base=spec["damage"] * mult,
                    sniper_max=spec["max_damage"] * mult,
                )

    def _activate_ulti(self, p: dict[str, Any], now: float) -> None:
        if p["ulti"] < 100.0 or not p["alive"] or p["stun_until"] > now:
            return
        p["ulti"] = 0.0
        mult = self._damage_multiplier(p)
        aim = p["aim"]
        if p["brawler"] == "volt":
            for offset in (-0.06, 0.0, 0.06):
                ang = aim + offset
                self._spawn_projectile(
                    p["id"],
                    p["x"] + math.cos(ang) * 22,
                    p["y"] + math.sin(ang) * 22,
                    ang,
                    920.0,
                    240.0 * mult,
                    940.0,
                    12.0,
                    "#fde047",
                    pierce_walls=True,
                )
            self._add_effect("ulti", p["x"], p["y"], "#fde047")
        elif p["brawler"] == "ohm":
            p["dash_until"] = now + 0.42
            p["dash_vx"] = math.cos(aim) * 760.0
            p["dash_vy"] = math.sin(aim) * 760.0
            p["shield"] = min(600.0, p["shield"] + 350.0)
            self._add_effect("ulti", p["x"], p["y"], "#fb923c")
        elif p["brawler"] == "lenz":
            # Magnetic pulse: heal + AoE pull/damage/stun
            p["hp"] = min(p["max_hp"], p["hp"] + 300)
            self._add_effect("ulti", p["x"], p["y"], "#34d399")
            enemy_id = "p2" if p["id"] == "p1" else "p1"
            en = self.players[enemy_id]
            if en["alive"] and math.hypot(en["x"] - p["x"], en["y"] - p["y"]) <= 270.0:
                en["stun_until"] = max(en["stun_until"], now + 1.3)
                self._apply_damage(enemy_id, 340.0 * mult, p["id"], now)
                self._log_event(f"{p['id'].upper()} mágneses lökéshulláma eltalálta az ellenfelet!")
        else:
            tx = max(50.0, min(ARENA_W - 50.0, p["x"] + math.cos(aim) * 45))
            ty = max(50.0, min(ARENA_H - 50.0, p["y"] + math.sin(aim) * 45))
            self.turrets.append(
                {
                    "id": self.next_id,
                    "owner": p["id"],
                    "x": tx,
                    "y": ty,
                    "hp": 650.0,
                    "max_hp": 650.0,
                    "expires": now + 18.0,
                    "next_shot": now + 0.4,
                    "dmg": 95.0 * mult,
                }
            )
            self.next_id += 1
            self._add_effect("ulti", tx, ty, "#a78bfa")

    def _apply_damage(self, target_pid: str, dmg: float, attacker_pid: str, now: float) -> None:
        t = self.players[target_pid]
        if not t["alive"] or t["invuln_until"] > now:
            return
        if attacker_pid in self.players:
            atk = self.players[attacker_pid]
            atk["ulti"] = min(100.0, atk["ulti"] + min(28.0, dmg * 0.065))
            if atk["upgrades"]["vampire"] and atk["alive"]:
                atk["hp"] = min(atk["max_hp"], atk["hp"] + dmg * 0.25)

        rem = dmg
        if t["shield"] > 0:
            used = min(t["shield"], rem)
            t["shield"] -= used
            rem -= used
        t["hp"] -= rem
        self._add_effect("hit", t["x"], t["y"], "#f87171")
        if t["hp"] <= 0:
            t["hp"] = 0
            t["alive"] = False
            t["deaths"] += 1
            t["kill_streak"] = 0
            t["pending_task"] = None
            t["respawn_at"] = now + 2.6
            if attacker_pid in self.players and attacker_pid != target_pid:
                atk = self.players[attacker_pid]
                atk["kills"] += 1
                atk["kill_streak"] += 1
                streak_txt = f" ({atk['kill_streak']}x sorozat!)" if atk["kill_streak"] >= 2 else ""
                self._log_event(f"{attacker_pid.upper()} kilőtte {target_pid.upper()}-t!{streak_txt}")
                if atk["kills"] >= self.target_kills and not self.winner:
                    self.winner = attacker_pid
                    self.win_reason = f"{attacker_pid.upper()} elérte a {self.target_kills} kiütést!"

    def _bot_step(self, now: float) -> None:
        if not self.bot_enabled or self.winner:
            return
        bot = self.players["p2"]
        human = self.players["p1"]
        if not bot["alive"] or bot["pending_task"]:
            return

        near = self._find_nearby_interactable("p2")
        if near and now > self._bot_think_at:
            kind, obj = near
            if kind == "gate" or not obj["opened"]:
                self._bot_think_at = now + 2.2
                res = self.request_interact("p2", obj["id"])
                if res.get("ok"):
                    task = tasks_data.TASKS_BY_ID[res["task"]["id"]]
                    if random.random() < 0.78:
                        sub = dict(task["answer"]) if task["group"] == "physics" else {"value": task["answer"]}
                    else:
                        if task["group"] == "physics":
                            sub = {k: v + 1 for k, v in task["answer"].items()}
                        else:
                            sub = {"value": 1 - task["answer"]}
                    self.submit_task("p2", sub)
                return

        tx, ty = human["x"], human["y"]
        g_mid = next((g for g in self.gates if g["id"] == "g_r_mid"), None)
        if g_mid and not g_mid["open"] and bot["x"] > 1106:
            tx = g_mid["x"] + 50
            ty = g_mid["y"] + g_mid["h"] / 2.0
        elif g_mid and bot["x"] > 1106 and g_mid["open"]:
            tx = 1040.0
            ty = g_mid["y"] + g_mid["h"] / 2.0

        dx = tx - bot["x"]
        dy = ty - bot["y"]
        dist = math.hypot(dx, dy)
        aim_human = math.atan2(human["y"] - bot["y"], human["x"] - bot["x"])
        bot["aim"] = aim_human
        bot["input"]["aim"] = aim_human

        if dist > 230 or bot["x"] > 1100:
            bot["input"]["dx"] = dx / max(1.0, dist)
            bot["input"]["dy"] = dy / max(1.0, dist)
        else:
            bot["input"]["dx"] = -dy / max(1.0, dist) * 0.7
            bot["input"]["dy"] = dx / max(1.0, dist) * 0.7

        d_human = math.hypot(human["x"] - bot["x"], human["y"] - bot["y"])
        bot["input"]["shoot"] = d_human < 520 and bot["ammo"] >= 1.0 and abs(bot["x"] - human["x"]) < 820
        bot["input"]["ulti"] = bot["ulti"] >= 100.0 and d_human < 420

    def step(self) -> None:
        now = time.time()
        dt = min(0.08, max(0.005, now - self.last_tick))
        self.last_tick = now
        if self.winner:
            return

        if self.bot_enabled:
            self._bot_step(now)

        solid_rects = list(self.walls) + [g for g in self.gates if not g["open"]]

        remaining_bursts: list[dict[str, Any]] = []
        for b in self.burst_queue:
            if now >= b["fire_at"]:
                owner = self.players.get(b["owner"])
                if owner and owner["alive"]:
                    self._spawn_projectile(
                        b["owner"],
                        owner["x"] + math.cos(b["angle"]) * 20,
                        owner["y"] + math.sin(b["angle"]) * 20,
                        b["angle"],
                        b["speed"],
                        b["dmg"],
                        b["range"],
                        b["radius"],
                        b["color"],
                        bounces_left=b.get("bounces", 0),
                    )
            else:
                remaining_bursts.append(b)
        self.burst_queue = remaining_bursts

        for pid, p in self.players.items():
            if not p["alive"]:
                p["vx"] = 0.0
                p["vy"] = 0.0
                if now >= p["respawn_at"]:
                    p["alive"] = True
                    p["x"] = p["spawn_x"]
                    p["y"] = p["spawn_y"]
                    p["hp"] = p["max_hp"]
                    p["ammo"] = float(p["max_ammo"])
                    p["invuln_until"] = now + 2.0
                continue

            # Check speed pads
            for sp in self.speed_pads:
                if math.hypot(p["x"] - sp["x"], p["y"] - sp["y"]) <= sp["r"] + PLAYER_RADIUS * 0.5:
                    p["boost_until"] = max(p["boost_until"], now + 2.4)

            spec = BRAWLERS[p["brawler"]]
            reload_rate = 1.0 / (spec["reload_time"] * (0.70 if p["upgrades"]["rapid"] else 1.0))
            if p["ammo"] < p["max_ammo"]:
                p["ammo"] = min(float(p["max_ammo"]), p["ammo"] + reload_rate * dt)

            if p["dash_until"] > now:
                vx, vy = p["dash_vx"], p["dash_vy"]
                enemy_id = "p2" if pid == "p1" else "p1"
                en = self.players[enemy_id]
                if en["alive"] and math.hypot(en["x"] - p["x"], en["y"] - p["y"]) < PLAYER_RADIUS * 2.2:
                    self._apply_damage(enemy_id, 380.0 * self._damage_multiplier(p), pid, now)
                    p["dash_until"] = 0.0
            else:
                spd = spec["speed"] * (1.18 if p["upgrades"]["rapid"] else 1.0)
                if p["boost_until"] > now:
                    spd *= 1.35
                if p["stun_until"] > now:
                    spd *= 0.35
                elif p["pending_task"]:
                    spd *= 0.2
                vx = p["input"]["dx"] * spd
                vy = p["input"]["dy"] * spd

            old_x, old_y = p["x"], p["y"]
            nx = p["x"] + vx * dt
            ny = p["y"] + vy * dt
            for rect in solid_rects:
                nx, ny = _circle_rect_resolve(nx, ny, PLAYER_RADIUS, rect)
            p["x"] = max(20 + PLAYER_RADIUS, min(ARENA_W - 20 - PLAYER_RADIUS, nx))
            p["y"] = max(20 + PLAYER_RADIUS, min(ARENA_H - 20 - PLAYER_RADIUS, ny))
            p["vx"] = (p["x"] - old_x) / dt
            p["vy"] = (p["y"] - old_y) / dt

            if p["input"]["ulti"]:
                p["input"]["ulti"] = False
                self._activate_ulti(p, now)
            if p["input"]["shoot"] and not p["pending_task"]:
                self._fire_weapon(p, now)

        alive_turrets: list[dict[str, Any]] = []
        for tr in self.turrets:
            if tr["expires"] <= now or tr["hp"] <= 0:
                continue
            enemy_id = "p2" if tr["owner"] == "p1" else "p1"
            en = self.players[enemy_id]
            if en["alive"] and now >= tr["next_shot"]:
                d = math.hypot(en["x"] - tr["x"], en["y"] - tr["y"])
                if d <= 450.0:
                    ang = math.atan2(en["y"] - tr["y"], en["x"] - tr["x"])
                    self._spawn_projectile(
                        tr["owner"],
                        tr["x"] + math.cos(ang) * 18,
                        tr["y"] + math.sin(ang) * 18,
                        ang,
                        660.0,
                        tr["dmg"],
                        460.0,
                        6.0,
                        "#c084fc",
                    )
                    tr["next_shot"] = now + 0.65
            alive_turrets.append(tr)
        self.turrets = alive_turrets

        alive_proj: list[dict[str, Any]] = []
        for pr in self.projectiles:
            nx = pr["x"] + pr["vx"] * dt
            ny = pr["y"] + pr["vy"] * dt
            pr["traveled"] += math.hypot(nx - pr["x"], ny - pr["y"])

            if pr["traveled"] >= pr["range"] or nx < 10 or nx > ARENA_W - 10 or ny < 10 or ny > ARENA_H - 10:
                continue

            if not pr["pierce_walls"]:
                hit_rect = next((r for r in solid_rects if _circle_hits_rect(nx, ny, pr["radius"], r)), None)
                if hit_rect is not None:
                    if pr["bounces_left"] > 0:
                        pr["bounces_left"] -= 1
                        # Reflect along axis that didn't collide at previous step
                        hit_x = _circle_hits_rect(nx, pr["y"], pr["radius"], hit_rect)
                        hit_y = _circle_hits_rect(pr["x"], ny, pr["radius"], hit_rect)
                        if hit_x:
                            pr["vx"] = -pr["vx"]
                            nx = pr["x"]
                        if hit_y:
                            pr["vy"] = -pr["vy"]
                            ny = pr["y"]
                        if not hit_x and not hit_y:
                            pr["vx"] = -pr["vx"]
                            pr["vy"] = -pr["vy"]
                        self._add_effect("spark", nx, ny, pr["color"])
                    else:
                        self._add_effect("spark", nx, ny, pr["color"])
                        continue

            pr["x"] = nx
            pr["y"] = ny

            hit_something = False
            enemy_id = "p2" if pr["owner"] == "p1" else "p1"
            en = self.players[enemy_id]
            if en["alive"] and enemy_id not in pr["hit_targets"]:
                if math.hypot(en["x"] - pr["x"], en["y"] - pr["y"]) <= PLAYER_RADIUS + pr["radius"]:
                    dmg = pr["dmg"]
                    if pr["sniper_base"] is not None and pr["sniper_max"] is not None:
                        ratio = min(1.0, pr["traveled"] / max(1.0, pr["range"]))
                        dmg = pr["sniper_base"] + (pr["sniper_max"] - pr["sniper_base"]) * ratio
                    self._apply_damage(enemy_id, dmg, pr["owner"], now)
                    pr["hit_targets"].add(enemy_id)
                    if not pr["pierce_walls"]:
                        hit_something = True

            if not hit_something:
                for tr in self.turrets:
                    if tr["owner"] != pr["owner"] and math.hypot(tr["x"] - pr["x"], tr["y"] - pr["y"]) <= 18 + pr["radius"]:
                        tr["hp"] -= pr["dmg"]
                        hit_something = True
                        break

            if not hit_something:
                alive_proj.append(pr)
        self.projectiles = alive_proj
        self.effects = [ef for ef in self.effects if ef["expires"] > now]

    def _in_bush(self, p: dict[str, Any]) -> bool:
        for b in self.bushes:
            if b["x"] <= p["x"] <= b["x"] + b["w"] and b["y"] <= p["y"] <= b["y"] + b["h"]:
                return True
        return False

    def to_dict(self, viewer_pid: str | None = None, include_static: bool = True) -> dict[str, Any]:
        now = time.time()
        players_out: dict[str, Any] = {}
        for pid, p in self.players.items():
            hidden = False
            if viewer_pid and pid != viewer_pid and self._in_bush(p):
                other = self.players[viewer_pid]
                if math.hypot(other["x"] - p["x"], other["y"] - p["y"]) > 175 and (now - p["fire_cd_until"] > 0.15):
                    hidden = True
            players_out[pid] = {
                "id": pid,
                "brawler": p["brawler"],
                "brawler_name": BRAWLERS[p["brawler"]]["name"],
                "color": BRAWLERS[p["brawler"]]["color"],
                "x": round(p["x"], 1),
                "y": round(p["y"], 1),
                "vx": round(p["vx"], 1),
                "vy": round(p["vy"], 1),
                "aim": round(p["aim"], 3),
                "hp": round(p["hp"]),
                "max_hp": p["max_hp"],
                "shield": round(p["shield"]),
                "ammo": round(p["ammo"], 2),
                "max_ammo": p["max_ammo"],
                "ulti": round(p["ulti"]),
                "power_cubes": p["power_cubes"],
                "upgrades": p["upgrades"],
                "kills": p["kills"],
                "kill_streak": p["kill_streak"],
                "deaths": p["deaths"],
                "tasks_solved": p["tasks_solved"],
                "tasks_failed": p["tasks_failed"],
                "alive": p["alive"],
                "respawn_in": max(0.0, round(p["respawn_at"] - now, 1)) if not p["alive"] else 0.0,
                "stunned": p["stun_until"] > now,
                "boosted": p["boost_until"] > now,
                "invuln": p["invuln_until"] > now,
                "solving": p["pending_task"] is not None,
                "hidden": hidden,
            }

        nearby = None
        viewer_task = None
        viewer_target = None
        if viewer_pid and viewer_pid in self.players:
            vp = self.players[viewer_pid]
            found = self._find_nearby_interactable(viewer_pid)
            if found:
                kind, obj = found
                nearby = {
                    "type": kind,
                    "id": obj["id"],
                    "title": obj.get("label") or obj.get("title"),
                    "reward": "Átjáró megnyitása!" if kind == "gate" else obj.get("reward", ""),
                }
            if vp["pending_task"]:
                t = tasks_data.TASKS_BY_ID[vp["pending_task"]["task_id"]]
                viewer_task = tasks_data.public_task_payload(t)
                viewer_target = vp["pending_task"]

        out: dict[str, Any] = {
            "ts": round(now, 3),
            "map_id": self.map_id,
            "target_kills": self.target_kills,
            "winner": self.winner,
            "win_reason": self.win_reason,
            "gates": [{"id": g["id"], "label": g["label"], "x": g["x"], "y": g["y"], "w": g["w"], "h": g["h"], "open": g["open"]} for g in self.gates],
            "nodes": [
                {
                    "id": n["id"],
                    "kind": n["kind"],
                    "title": n["title"],
                    "reward": n["reward"],
                    "icon": n["icon"],
                    "x": n["x"],
                    "y": n["y"],
                    "opened": n["opened"],
                    "cooldown": max(0.0, round(n["respawn_at"] - now, 1)),
                }
                for n in self.nodes
            ],
            "players": players_out,
            "projectiles": [
                {
                    "id": pr["id"],
                    "x": round(pr["x"], 1),
                    "y": round(pr["y"], 1),
                    "vx": round(pr["vx"], 1),
                    "vy": round(pr["vy"], 1),
                    "r": pr["radius"],
                    "color": pr["color"],
                    "pierce": pr["pierce_walls"],
                }
                for pr in self.projectiles
            ],
            "turrets": [
                {"x": tr["x"], "y": tr["y"], "hp": round(tr["hp"]), "max_hp": tr["max_hp"], "owner": tr["owner"]}
                for tr in self.turrets
            ],
            "effects": [{"kind": e["kind"], "x": e["x"], "y": e["y"], "color": e["color"]} for e in self.effects],
            "events": self.events[-5:],
            "nearby": nearby,
            "active_task": viewer_task,
            "active_target": viewer_target,
        }
        if include_static:
            out["arena"] = {"w": ARENA_W, "h": ARENA_H}
            out["walls"] = self.walls
            out["bushes"] = self.bushes
            out["speed_pads"] = self.speed_pads
        return out
