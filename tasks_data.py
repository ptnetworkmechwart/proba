"""Task bank and solvers for Physics (Current, Voltage, Equivalent Resistance)
and Logic (Boolean evaluation and Equivalence) directly from the teacher's materials.
"""

from __future__ import annotations

from fractions import Fraction
import itertools
import json
import os
import random
import threading
from typing import Any

# ---------------------------------------------------------------------------
# 1. CIRCUIT DATA (exact datasets from aramerosseg_feladat.html,
#    feszultseg_feladat.html, and eredoellenallas.html)
# ---------------------------------------------------------------------------

CURRENT_TASKS_RAW = [
    {"s": "S(R,P(R,R))", "U": 15, "g": {"2": 9, "3": 6}},
    {"s": "P(R,S(R,R))", "U": 20, "g": {"3": 12}},
    {"s": "S(P(R,R),R)", "U": 18, "g": {"1": 5}},
    {"s": "P(S(R,R),R)", "U": 24, "g": {"1": 14, "2": 14}},
    {"s": "S(R,R,P(R,R))", "U": 15, "g": {"2": 15, "3": 8}},
    {"s": "P(R,R,S(R,R))", "U": 10, "g": {"2": 2, "3": 6}},
    {"s": "S(P(R,R),P(R,R))", "U": 18, "g": {"1": 4, "3": 9}},
    {"s": "P(S(R,R),S(R,R))", "U": 12, "g": {"1": 4}},
    {"s": "S(R,P(R,S(R,R)))", "U": 12, "g": {"2": 6}},
    {"s": "P(R,S(R,P(R,R)))", "U": 12, "g": {"1": 6, "3": 2}},
    {"s": "S(R,P(R,R,R))", "U": 24, "g": {"2": 11, "3": 10}},
    {"s": "P(R,S(R,R,R))", "U": 16, "g": {"2": 5}},
    {"s": "S(R,P(R,R),R)", "U": 20, "g": {"2": 2}},
    {"s": "P(S(R,R),R,R)", "U": 10, "g": {"1": 5, "3": 2}},
    {"s": "S(P(R,R),P(R,R),R)", "U": 12, "g": {"1": 4, "2": 8, "4": 5}},
    {"s": "P(S(R,R),S(R,R),R)", "U": 12, "g": {"1": 4, "4": 3, "5": 5}},
    {"s": "S(P(S(R,R),R),R)", "U": 10, "g": {"1": 8, "2": 8}},
    {"s": "P(S(P(R,R),R),R)", "U": 8, "g": {"2": 4, "3": 6}},
    {"s": "S(R,P(S(R,R),S(R,R)))", "U": 18, "g": {"5": 14}},
    {"s": "P(R,S(P(R,R),P(R,R)))", "U": 15, "g": {"2": 6, "3": 4, "5": 2}},
    {"s": "S(P(R,R),P(R,S(R,R)))", "U": 24, "g": {"2": 19, "3": 11, "5": 13}},
    {"s": "P(S(R,R),S(R,P(R,R)))", "U": 18, "g": {"3": 12, "4": 4, "5": 8}},
    {"s": "S(P(R,R),P(R,R),P(R,R))", "U": 24, "g": {"2": 2, "3": 12, "5": 21}},
    {"s": "P(S(R,R),S(R,R),S(R,R))", "U": 24, "g": {"2": 8, "5": 10}},
    {"s": "S(R,P(R,S(R,P(R,R))))", "U": 12, "g": {"2": 3, "4": 7, "5": 2}},
    {"s": "P(R,S(R,P(R,S(R,R))))", "U": 20, "g": {"1": 12, "3": 4, "5": 4}},
    {"s": "S(P(R,S(R,R)),P(R,S(R,R)))", "U": 24, "g": {"2": 5, "5": 6, "6": 6}},
    {"s": "P(S(P(R,R),R),S(P(R,R),R))", "U": 20, "g": {"2": 2, "5": 6, "6": 12}},
    {"s": "S(R,P(S(R,R),S(R,R)),R)", "U": 16, "g": {"4": 6}},
    {"s": "S(P(R,R),P(S(R,R),S(R,R)))", "U": 20, "g": {"1": 18, "2": 2, "6": 10}},
]

VOLTAGE_TASKS_RAW = [
    {"s": "S(R,P(R,R))", "U": 15, "g": {"3": 8}},
    {"s": "P(R,S(R,R))", "U": 12, "g": {"2": 3, "3": 9}},
    {"s": "S(P(R,R),R)", "U": 20, "g": {"1": 11, "2": 11}},
    {"s": "P(S(R,R),R)", "U": 15, "g": {"1": 4, "2": 11}},
    {"s": "S(R,R,P(R,R))", "U": 20, "g": {"2": 9, "4": 5}},
    {"s": "P(R,R,S(R,R))", "U": 12, "g": {"3": 9}},
    {"s": "S(P(R,R),P(R,R))", "U": 20, "g": {"4": 15}},
    {"s": "P(S(R,R),S(R,R))", "U": 18, "g": {"1": 11, "3": 4}},
    {"s": "S(R,P(R,S(R,R)))", "U": 30, "g": {"3": 9, "4": 3}},
    {"s": "P(R,S(R,P(R,R)))", "U": 30, "g": {"2": 17}},
    {"s": "S(R,P(R,R,R))", "U": 15, "g": {"1": 12, "4": 3}},
    {"s": "P(R,S(R,R,R))", "U": 24, "g": {"3": 5, "4": 15}},
    {"s": "S(R,P(R,R),R)", "U": 36, "g": {"3": 27, "4": 6}},
    {"s": "P(S(R,R),R,R)", "U": 15, "g": {"2": 4}},
    {"s": "S(P(R,R),P(R,R),R)", "U": 24, "g": {"2": 2, "4": 14, "5": 8}},
    {"s": "P(S(R,R),S(R,R),R)", "U": 30, "g": {"2": 21, "3": 27}},
    {"s": "S(P(S(R,R),R),R)", "U": 20, "g": {"1": 14, "2": 3}},
    {"s": "P(S(P(R,R),R),R)", "U": 24, "g": {"1": 2}},
    {"s": "S(R,P(S(R,R),S(R,R)))", "U": 36, "g": {"1": 10, "3": 13, "4": 22}},
    {"s": "P(R,S(P(R,R),P(R,R)))", "U": 18, "g": {"4": 9}},
    {"s": "S(P(R,R),P(R,S(R,R)))", "U": 15, "g": {"3": 5, "5": 3}},
    {"s": "P(S(R,R),S(R,P(R,R)))", "U": 36, "g": {"2": 28, "4": 15}},
    {"s": "S(P(R,R),P(R,R),P(R,R))", "U": 18, "g": {"4": 7, "5": 7}},
    {"s": "P(S(R,R),S(R,R),S(R,R))", "U": 24, "g": {"2": 5, "3": 4, "6": 13}},
    {"s": "S(R,P(R,S(R,P(R,R))))", "U": 30, "g": {"1": 6, "4": 12}},
    {"s": "P(R,S(R,P(R,S(R,R))))", "U": 36, "g": {"2": 25, "4": 3}},
    {"s": "S(P(R,S(R,R)),P(R,S(R,R)))", "U": 15, "g": {"2": 2, "5": 7, "6": 4}},
    {"s": "P(S(P(R,R),R),S(P(R,R),R))", "U": 20, "g": {"1": 13, "6": 8}},
    {"s": "S(R,P(S(R,R),S(R,R)),R)", "U": 20, "g": {"1": 7, "2": 3, "4": 7, "6": 4}},
    {"s": "S(P(R,R),P(S(R,R),S(R,R)))", "U": 36, "g": {"1": 7, "3": 2, "4": 27, "6": 17}},
]

RESISTANCE_TASKS_RAW = [
    {"s": "S(R,P(R,R))", "U": 24, "R": [8, 30, 20]},
    {"s": "P(R,S(R,R))", "U": 12, "R": [24, 8, 4]},
    {"s": "S(P(R,R),R)", "U": 36, "R": [12, 6, 8]},
    {"s": "P(S(R,R),R)", "U": 30, "R": [6, 4, 40]},
    {"s": "S(R,R,P(R,R))", "U": 12, "R": [2, 10, 6, 6]},
    {"s": "P(R,R,S(R,R))", "U": 15, "R": [20, 30, 2, 4]},
    {"s": "S(P(R,R),P(R,R))", "U": 48, "R": [20, 5, 24, 8]},
    {"s": "P(S(R,R),S(R,R))", "U": 48, "R": [24, 6, 10, 10]},
    {"s": "S(R,P(R,S(R,R)))", "U": 36, "R": [30, 12, 10, 2]},
    {"s": "P(R,S(R,P(R,R)))", "U": 15, "R": [12, 4, 10, 40]},
    {"s": "S(R,P(R,R,R))", "U": 30, "R": [3, 15, 4, 60]},
    {"s": "P(R,S(R,R,R))", "U": 36, "R": [24, 20, 8, 12]},
    {"s": "S(R,P(R,R),R)", "U": 36, "R": [8, 12, 24, 4]},
    {"s": "P(S(R,R),R,R)", "U": 30, "R": [15, 15, 10, 30]},
    {"s": "S(P(R,R),P(R,R),R)", "U": 48, "R": [60, 15, 10, 15, 2]},
    {"s": "P(S(R,R),S(R,R),R)", "U": 18, "R": [30, 10, 24, 6, 40]},
    {"s": "S(P(S(R,R),R),R)", "U": 12, "R": [24, 6, 15, 40]},
    {"s": "P(S(P(R,R),R),R)", "U": 18, "R": [24, 12, 2, 15]},
    {"s": "S(R,P(S(R,R),S(R,R)))", "U": 60, "R": [8, 12, 24, 15, 3]},
    {"s": "P(R,S(P(R,R),P(R,R)))", "U": 24, "R": [12, 15, 10, 12, 12]},
    {"s": "S(P(R,R),P(R,S(R,R)))", "U": 6, "R": [40, 24, 12, 20, 40]},
    {"s": "P(S(R,R),S(R,P(R,R)))", "U": 36, "R": [10, 5, 6, 8, 8]},
    {"s": "S(P(R,R),P(R,R),P(R,R))", "U": 18, "R": [2, 2, 20, 5, 5, 20]},
    {"s": "P(S(R,R),S(R,R),S(R,R))", "U": 18, "R": [40, 60, 40, 20, 60, 15]},
    {"s": "S(R,P(R,S(R,P(R,R))))", "U": 30, "R": [12, 40, 6, 5, 20]},
    {"s": "P(R,S(R,P(R,S(R,R))))", "U": 9, "R": [10, 8, 3, 3, 3]},
    {"s": "S(P(R,S(R,R)),P(R,S(R,R)))", "U": 15, "R": [5, 12, 8, 10, 10, 30]},
    {"s": "P(S(P(R,R),R),S(P(R,R),R))", "U": 18, "R": [15, 10, 2, 60, 15, 12]},
    {"s": "S(R,P(S(R,R),S(R,R)),R)", "U": 60, "R": [4, 12, 8, 60, 20, 30]},
    {"s": "S(P(R,R),P(S(R,R),S(R,R)))", "U": 36, "R": [40, 40, 60, 30, 30, 15]},
]

DIFFICULTY_LEVELS = [(0, 6, "Alap"), (6, 14, "Közepes"), (14, 22, "Haladó"), (22, 30, "Kihívás")]


def _level_for_index(idx: int) -> str:
    for start, end, name in DIFFICULTY_LEVELS:
        if start <= idx < end:
            return name
    return "Kihívás"


def parse_circuit(s: str) -> dict[str, Any]:
    i = 0
    n = 0

    def p() -> dict[str, Any]:
        nonlocal i, n
        if s[i] == "R":
            i += 1
            n += 1
            return {"t": "R", "num": n}
        t = s[i]
        i += 2
        c = []
        while True:
            c.append(p())
            if s[i] == ",":
                i += 1
                continue
            break
        i += 1
        return {"t": t, "c": c}

    return p()


def _solve_current(node: dict[str, Any], total_i: int, given: dict[str, int]) -> dict[int, int]:
    vals: dict[int, Fraction] = {}

    def walk(nd: dict[str, Any]) -> None:
        if nd["t"] == "R":
            if str(nd["num"]) in given:
                vals[id(nd)] = Fraction(given[str(nd["num"])])
            return
        for c in nd["c"]:
            walk(c)

    walk(node)
    vals[id(node)] = Fraction(total_i)
    changed = True
    while changed:
        changed = False

        def prop(nd: dict[str, Any]) -> None:
            nonlocal changed
            if nd["t"] == "R":
                return
            for c in nd["c"]:
                prop(c)
            if nd["t"] == "S":
                known = [vals[id(c)] for c in nd["c"] if id(c) in vals]
                if id(nd) in vals:
                    known.append(vals[id(nd)])
                if known:
                    v = known[0]
                    if id(nd) not in vals:
                        vals[id(nd)] = v
                        changed = True
                    for c in nd["c"]:
                        if id(c) not in vals:
                            vals[id(c)] = v
                            changed = True
            else:  # Parallel: currents add up
                cs = nd["c"]
                known_c = [id(c) for c in cs if id(c) in vals]
                if id(nd) in vals and len(known_c) == len(cs) - 1:
                    rem = vals[id(nd)] - sum(vals[cid] for cid in known_c)
                    for c in cs:
                        if id(c) not in vals:
                            vals[id(c)] = rem
                            changed = True
                elif id(nd) not in vals and len(known_c) == len(cs):
                    vals[id(nd)] = sum(vals[cid] for cid in known_c)
                    changed = True

        prop(node)

    res: dict[int, int] = {}

    def collect(nd: dict[str, Any]) -> None:
        if nd["t"] == "R":
            if str(nd["num"]) not in given:
                v = vals[id(nd)]
                assert v.denominator == 1
                res[nd["num"]] = int(v)
        else:
            for c in nd["c"]:
                collect(c)

    collect(node)
    return res


def _solve_voltage(node: dict[str, Any], total_u: int, given: dict[str, int]) -> dict[int, int]:
    vals: dict[int, Fraction] = {}

    def walk(nd: dict[str, Any]) -> None:
        if nd["t"] == "R":
            if str(nd["num"]) in given:
                vals[id(nd)] = Fraction(given[str(nd["num"])])
            return
        for c in nd["c"]:
            walk(c)

    walk(node)
    vals[id(node)] = Fraction(total_u)
    changed = True
    while changed:
        changed = False

        def prop(nd: dict[str, Any]) -> None:
            nonlocal changed
            if nd["t"] == "R":
                return
            for c in nd["c"]:
                prop(c)
            if nd["t"] == "P":
                known = [vals[id(c)] for c in nd["c"] if id(c) in vals]
                if id(nd) in vals:
                    known.append(vals[id(nd)])
                if known:
                    v = known[0]
                    if id(nd) not in vals:
                        vals[id(nd)] = v
                        changed = True
                    for c in nd["c"]:
                        if id(c) not in vals:
                            vals[id(c)] = v
                            changed = True
            else:  # Series: voltages add up
                cs = nd["c"]
                known_c = [id(c) for c in cs if id(c) in vals]
                if id(nd) in vals and len(known_c) == len(cs) - 1:
                    rem = vals[id(nd)] - sum(vals[cid] for cid in known_c)
                    for c in cs:
                        if id(c) not in vals:
                            vals[id(c)] = rem
                            changed = True
                elif id(nd) not in vals and len(known_c) == len(cs):
                    vals[id(nd)] = sum(vals[cid] for cid in known_c)
                    changed = True

        prop(node)

    res: dict[int, int] = {}

    def collect(nd: dict[str, Any]) -> None:
        if nd["t"] == "R":
            if str(nd["num"]) not in given:
                v = vals[id(nd)]
                assert v.denominator == 1
                res[nd["num"]] = int(v)
        else:
            for c in nd["c"]:
                collect(c)

    collect(node)
    return res


def _solve_req(node: dict[str, Any], rs: list[int]) -> int:
    def rec(nd: dict[str, Any]) -> Fraction:
        if nd["t"] == "R":
            return Fraction(rs[nd["num"] - 1])
        cs = [rec(c) for c in nd["c"]]
        if nd["t"] == "S":
            return sum(cs, Fraction(0))
        return Fraction(1) / sum((Fraction(1) / x for x in cs), Fraction(0))

    res = rec(node)
    assert res.denominator == 1
    return int(res)


# ---------------------------------------------------------------------------
# 2. LOGIC PARSER, EVALUATOR & OVERLINE HTML RENDERER
#    Syntax:
#      Variables: A, B, C, D; Constants: 0, 1
#      Operators: & (AND), ^ (XOR), | (OR)
#      Parentheses: (...) rendered literally as parentheses
#      Overline (NOT): [...] rendered as CSS overline <span class="ov">...</span>
# ---------------------------------------------------------------------------


def _tokenize_logic(expr: str) -> list[str]:
    tokens: list[str] = []
    for ch in expr:
        if ch.isspace():
            continue
        if ch in "ABCD01&|^()[]":
            tokens.append(ch)
        else:
            raise ValueError(f"Unexpected char in logic expr: {ch!r}")
    return tokens


def parse_logic(expr: str) -> Any:
    tokens = _tokenize_logic(expr)
    pos = 0

    def peek() -> str | None:
        return tokens[pos] if pos < len(tokens) else None

    def consume(expected: str | None = None) -> str:
        nonlocal pos
        tok = tokens[pos]
        if expected is not None and tok != expected:
            raise ValueError(f"Expected {expected}, got {tok} in {expr}")
        pos += 1
        return tok

    def parse_or() -> Any:
        node = parse_xor()
        while peek() == "|":
            consume("|")
            node = ("|", node, parse_xor())
        return node

    def parse_xor() -> Any:
        node = parse_and()
        while peek() == "^":
            consume("^")
            node = ("^", node, parse_and())
        return node

    def parse_and() -> Any:
        node = parse_atom()
        while peek() == "&":
            consume("&")
            node = ("&", node, parse_atom())
        return node

    def parse_atom() -> Any:
        tok = peek()
        if tok is None:
            raise ValueError(f"Unexpected end of expr: {expr}")
        if tok == "(":
            consume("(")
            inner = parse_or()
            consume(")")
            return ("paren", inner)
        if tok == "[":
            consume("[")
            inner = parse_or()
            consume("]")
            return ("not", inner)
        if tok in ("A", "B", "C", "D"):
            consume()
            return ("var", tok)
        if tok in ("0", "1"):
            consume()
            return ("const", int(tok))
        raise ValueError(f"Unexpected token {tok} in {expr}")

    ast = parse_or()
    if pos != len(tokens):
        raise ValueError(f"Trailing tokens in {expr}: {tokens[pos:]}")
    return ast


def eval_logic(ast: Any, env: dict[str, int]) -> int:
    kind = ast[0]
    if kind == "var":
        return env[ast[1]]
    if kind == "const":
        return ast[1]
    if kind == "paren":
        return eval_logic(ast[1], env)
    if kind == "not":
        return 1 - eval_logic(ast[1], env)
    if kind == "&":
        return eval_logic(ast[1], env) & eval_logic(ast[2], env)
    if kind == "^":
        return eval_logic(ast[1], env) ^ eval_logic(ast[2], env)
    if kind == "|":
        return eval_logic(ast[1], env) | eval_logic(ast[2], env)
    raise ValueError(f"Unknown AST kind: {kind}")


def logic_to_html(ast: Any) -> str:
    kind = ast[0]
    if kind == "var":
        return f"<var>{ast[1]}</var>"
    if kind == "const":
        return f"<span class='lconst'>{ast[1]}</span>"
    if kind == "paren":
        return f"({logic_to_html(ast[1])})"
    if kind == "not":
        return f"<span class='ov'>{logic_to_html(ast[1])}</span>"
    op_sym = {"&": " &and; ", "|": " &or; ", "^": " &oplus; "}[kind]
    return f"{logic_to_html(ast[1])}{op_sym}{logic_to_html(ast[2])}"


def logic_vars(ast: Any) -> set[str]:
    kind = ast[0]
    if kind == "var":
        return {ast[1]}
    if kind == "const":
        return set()
    if kind in ("paren", "not"):
        return logic_vars(ast[1])
    return logic_vars(ast[1]) | logic_vars(ast[2])


# Exact tasks from Pages 1-4 of the attached PDF
LOGIC_EVAL_GROUPS = [
    (
        "1. feladat",
        {"A": 1, "B": 0},
        [
            "A & B",
            "A | B",
            "A ^ B",
            "[A & B]",
            "[A | B]",
            "[A ^ B]",
            "[A]",
            "[B]",
        ],
    ),
    (
        "2. feladat",
        {"A": 0, "B": 0},
        [
            "A & B",
            "A | B",
            "A ^ B",
            "[A & B]",
            "[A | B]",
            "[A ^ B]",
        ],
    ),
    (
        "3. feladat",
        {"A": 1, "B": 1},
        [
            "A & B",
            "A | B",
            "A ^ B",
            "[A & B]",
            "[A | B]",
            "[A ^ B]",
            "[A] | B",
            "A & [B]",
        ],
    ),
    (
        "4. feladat",
        {"A": 1, "B": 0},
        [
            "(A | B) & [B]",
            "[A] | B",
            "[A & [B]]",
            "(A ^ B) & A",
            "[A ^ B] | B",
            "[[A] & [B]]",
            "(A & B) ^ (A | B)",
            "[(A | B) & (A ^ B)]",
            "[[A] | [B]]",
            "[A & B] ^ [A | B]",
        ],
    ),
    (
        "5. feladat",
        {"A": 0, "B": 1},
        [
            "(A | B) & [B]",
            "[A] | B",
            "[A & [B]]",
            "(A ^ B) & A",
            "[A ^ B] | B",
            "[[A] & [B]]",
        ],
    ),
    (
        "6. feladat",
        {"A": 1, "B": 0, "C": 1},
        [
            "(A & B) | C",
            "A ^ B ^ C",
            "[A & [C]] | B",
            "[(A | B) & C]",
            "(A ^ C) | (B ^ C)",
            "[A ^ B] ^ C",
            "[A | B | C]",
            "(A & [B]) | ([A] & C)",
            "[[A] | B] & C",
            "[(A & B) | (B & C) | (A & C)]",
        ],
    ),
    (
        "7. feladat",
        {"A": 1, "B": 0, "C": 1, "D": 1},
        [
            "(A & C) ^ (B | D)",
            "[A ^ B] & (C | D)",
            "(A | B) & (C | D) & [B]",
            "[(A & B) | (C & D)]",
            "A ^ B ^ C ^ D",
            "[A ^ C] ^ (B & D)",
            "[[A] & [B] & [C] & [D]]",
            "((A | B) & [C & D]) ^ D",
        ],
    ),
]

LOGIC_EQUIV_GROUPS = [
    (
        "8. feladat",
        [
            ("A & A", "A"),
            ("A | [A]", "1"),
            ("A & [A]", "1"),
            ("[[A]]", "A"),
            ("A ^ A", "A"),
            ("A | 0", "0"),
            ("A & 1", "A"),
            ("A ^ 1", "[A]"),
        ],
    ),
    (
        "9. feladat",
        [
            ("A & B", "B & A"),
            ("A ^ B", "B ^ A"),
            ("[A & B]", "[A] & [B]"),
            ("[A | B]", "[A] & [B]"),
            ("[A & B]", "[A] | [B]"),
            ("[A ^ B]", "[A] ^ B"),
            ("A | (A & B)", "A"),
            ("A & (A | B)", "A"),
            ("[A ^ B]", "[A] ^ [B]"),
            ("A ^ B", "(A | B) & [A & B]"),
        ],
    ),
    (
        "10. feladat",
        [
            ("A | ([A] & B)", "A | B"),
            ("A & ([A] | B)", "A & B"),
            ("(A | B) & (A | [B])", "A"),
            ("(A & B) | (A & [B])", "B"),
            ("[A ^ B]", "(A & B) | ([A] & [B])"),
            ("A ^ B", "(A & [B]) | ([A] & B)"),
            ("[A & [B]]", "[A] | B"),
            ("[[A] | B]", "A & [B]"),
            ("(A ^ B) | (A & B)", "A | B"),
            ("[A | B] | (A & B)", "[A ^ B]"),
            ("A ^ (A & B)", "A & [B]"),
            ("A ^ (A | B)", "[A] & B"),
        ],
    ),
    (
        "11. feladat",
        [
            ("A & (B | C)", "(A & B) | (A & C)"),
            ("A | (B & C)", "(A | B) & (A | C)"),
            ("A & (B ^ C)", "(A & B) ^ (A & C)"),
            ("A | (B ^ C)", "(A | B) ^ (A | C)"),
            ("[A & B & C]", "[A] | [B] | [C]"),
            ("[A | B | C]", "[A] | [B] | [C]"),
            ("(A ^ B) ^ C", "A ^ (B ^ C)"),
            ("(A & B) | C", "A & (B | C)"),
            ("(A & B) | ([A] & C)", "(A | C) & ([A] | B)"),
            ("(A | B) & ([A] | C)", "(A & C) | ([A] & B)"),
            ("[A ^ B] ^ C", "[A ^ B ^ C]"),
            ("(A & B) | (B & C) | (A & C)", "(A | B) & (B | C) & (A | C)"),
            ("A ^ B ^ C", "(A | B | C) & [A & B & C]"),
            ("[(A & B) | C]", "([A] | [B]) & [C]"),
        ],
    ),
    (
        "12. feladat",
        [
            ("[[A & B] & [C & D]]", "(A & B) | (C & D)"),
            ("[[A | B] | [C | D]]", "(A | B) & (C | D)"),
            ("(A ^ B) ^ (C ^ D)", "(A ^ C) ^ (B ^ D)"),
            ("(A & B) ^ (C & D)", "(A ^ C) & (B ^ D)"),
            ("[A ^ B] ^ [C ^ D]", "A ^ B ^ C ^ D"),
            ("[A ^ B] & [C ^ D]", "[A ^ B ^ C ^ D]"),
            ("(A | B) & (C | D)", "(A & C) | (A & D) | (B & C) | (B & D)"),
            ("(A & B) | (C & D)", "(A | C) & (A | D) & (B | C) & (B | D)"),
            ("[(A | B) & (C | D)]", "([A] & [B]) | ([C] & [D])"),
            ("A ^ B ^ C ^ D", "(A ^ B) | (C ^ D)"),
            ("A & (B ^ C ^ D)", "(A & B) ^ (A & C) ^ (A & D)"),
            ("[A & B] ^ [C & D]", "(A & B) ^ (C & D)"),
        ],
    ),
]


def _build_tasks() -> list[dict[str, Any]]:
    tasks: list[dict[str, Any]] = []

    # 1. Current tasks (30)
    for idx, t in enumerate(CURRENT_TASKS_RAW):
        root = parse_circuit(t["s"])
        ans = _solve_current(root, t["U"], t["g"])
        unknowns = [f"I{k}" for k in sorted(ans.keys())]
        tasks.append(
            {
                "id": f"cur_{idx + 1}",
                "category": "current",
                "group": "physics",
                "level": _level_for_index(idx),
                "title": f"Áramerősség – {idx + 1}. feladat ({_level_for_index(idx)})",
                "prompt": (
                    f"Az áramforrásból I = {t['U']} A áram folyik ki. "
                    f"Számolás nélkül határozd meg a kérdőjeles áramerősségeket: {', '.join(unknowns)}!"
                ),
                "circuit": {"mode": "current", "s": t["s"], "U": t["U"], "g": t["g"]},
                "fields": [{"key": f"I{k}", "label": f"I{k}", "unit": "A"} for k in sorted(ans.keys())],
                "answer": {f"I{k}": ans[k] for k in sorted(ans.keys())},
                "explanation": ", ".join(f"I{k} = {ans[k]} A" for k in sorted(ans.keys())),
            }
        )

    # 2. Voltage tasks (30)
    for idx, t in enumerate(VOLTAGE_TASKS_RAW):
        root = parse_circuit(t["s"])
        ans = _solve_voltage(root, t["U"], t["g"])
        unknowns = [f"U{k}" for k in sorted(ans.keys())]
        tasks.append(
            {
                "id": f"volt_{idx + 1}",
                "category": "voltage",
                "group": "physics",
                "level": _level_for_index(idx),
                "title": f"Feszültség – {idx + 1}. feladat ({_level_for_index(idx)})",
                "prompt": (
                    f"Az áramforrás feszültsége U = {t['U']} V. "
                    f"Számolás nélkül határozd meg a kérdőjeles feszültségeket: {', '.join(unknowns)}!"
                ),
                "circuit": {"mode": "voltage", "s": t["s"], "U": t["U"], "g": t["g"]},
                "fields": [{"key": f"U{k}", "label": f"U{k}", "unit": "V"} for k in sorted(ans.keys())],
                "answer": {f"U{k}": ans[k] for k in sorted(ans.keys())},
                "explanation": ", ".join(f"U{k} = {ans[k]} V" for k in sorted(ans.keys())),
            }
        )

    # 3. Equivalent resistance tasks (30)
    for idx, t in enumerate(RESISTANCE_TASKS_RAW):
        root = parse_circuit(t["s"])
        req = _solve_req(root, t["R"])
        tasks.append(
            {
                "id": f"res_{idx + 1}",
                "category": "resistance",
                "group": "physics",
                "level": _level_for_index(idx),
                "title": f"Eredő ellenállás – {idx + 1}. feladat ({_level_for_index(idx)})",
                "prompt": "Számold ki a vegyes kapcsolás eredő ellenállását (Re)!",
                "circuit": {"mode": "resistance", "s": t["s"], "U": t["U"], "R": t["R"]},
                "fields": [{"key": "Re", "label": "Re", "unit": "Ω"}],
                "answer": {"Re": req},
                "explanation": f"Az eredő ellenállás: Re = {req} Ω.",
            }
        )

    # 4. Logic evaluation tasks (54)
    eval_counter = 0
    for grp_name, env, exprs in LOGIC_EVAL_GROUPS:
        env_str = ", ".join(f"{k} = {v}" for k, v in env.items())
        for sub_idx, expr in enumerate(exprs, start=1):
            eval_counter += 1
            ast = parse_logic(expr)
            val = eval_logic(ast, env)
            tasks.append(
                {
                    "id": f"log_eval_{eval_counter}",
                    "category": "logic_eval",
                    "group": "logic",
                    "level": "Alap" if len(env) == 2 and eval_counter <= 22 else ("Közepes" if len(env) == 2 else "Haladó"),
                    "title": f"Logikai kiértékelés – {grp_name} / {sub_idx}.",
                    "prompt": f"Számold ki a kifejezés értékét! ({env_str})",
                    "logic": {
                        "type": "eval",
                        "env": env,
                        "expr_html": logic_to_html(ast),
                    },
                    "answer": val,
                    "explanation": f"{env_str} esetén a kifejezés értéke: {val}.",
                }
            )

    # 5. Logic equivalence tasks (64)
    equiv_counter = 0
    for grp_name, pairs in LOGIC_EQUIV_GROUPS:
        for sub_idx, (lhs_s, rhs_s) in enumerate(pairs, start=1):
            equiv_counter += 1
            lhs_ast = parse_logic(lhs_s)
            rhs_ast = parse_logic(rhs_s)
            vars_used = sorted(logic_vars(lhs_ast) | logic_vars(rhs_ast))
            counterexample: dict[str, Any] | None = None
            is_equiv = True
            for bits in itertools.product([0, 1], repeat=len(vars_used)):
                env = dict(zip(vars_used, bits))
                lv = eval_logic(lhs_ast, env)
                rv = eval_logic(rhs_ast, env)
                if lv != rv:
                    is_equiv = False
                    counterexample = {"env": env, "lhs": lv, "rhs": rv}
                    break
            if is_equiv:
                expl = "Igaz: minden bemeneti értékkombinációra megegyezik a két oldal."
            else:
                assert counterexample is not None
                ce_str = ", ".join(f"{k}={v}" for k, v in counterexample["env"].items())
                expl = (
                    f"Hamis! Ellenpélda: {ce_str} → "
                    f"bal oldal = {counterexample['lhs']}, jobb oldal = {counterexample['rhs']}."
                )
            tasks.append(
                {
                    "id": f"log_eq_{equiv_counter}",
                    "category": "logic_equiv",
                    "group": "logic",
                    "level": "Közepes" if len(vars_used) <= 2 else ("Haladó" if len(vars_used) == 3 else "Kihívás"),
                    "title": f"Ekvivalencia – {grp_name} / {sub_idx}.",
                    "prompt": "Döntsd el, hogy a két logikai kifejezés ekvivalens-e (≡)!",
                    "logic": {
                        "type": "equiv",
                        "lhs_html": logic_to_html(lhs_ast),
                        "rhs_html": logic_to_html(rhs_ast),
                    },
                    "answer": 1 if is_equiv else 0,
                    "explanation": expl,
                }
            )

    return tasks


import ccna_tasks

ALL_TASKS: list[dict[str, Any]] = _build_tasks()
ALL_TASKS_BY_GRADE: dict[str, list[dict[str, Any]]] = {
    "9": ALL_TASKS,
    "11": ccna_tasks.CCNA1_TASKS,
    "12": ccna_tasks.CCNA2_TASKS,
}
TASKS_BY_ID: dict[str, dict[str, Any]] = {
    t["id"]: t for t in (ALL_TASKS + ccna_tasks.CCNA1_TASKS + ccna_tasks.CCNA2_TASKS)
}

TOPIC_OPTIONS = {
    "mixed": "Minden témakör (Fizika + Logika vegyesen)",
    "physics": "Csak Fizika (Áramerősség, Feszültség, Eredő ellenállás)",
    "logic": "Csak Logika (Kiértékelés és Ekvivalencia)",
    "current": "Csak Áramerősség (30 feladat)",
    "voltage": "Csak Feszültség (30 feladat)",
    "resistance": "Csak Eredő ellenállás (30 feladat)",
}


import hashlib
import hmac

STATIC_TEACHER_HASH = "e471702c5a981dcc19b23dff4a2e9a3a3efa062ffa9d5a8b4d08d0d040f4216d"

def teacher_matches(value):
    configured = os.environ.get("ARENA_TEACHER_PASSWORD")
    if not configured or not isinstance(value, str):
        return False
    return hmac.compare_digest(value.encode(), configured.encode())
TEACHER_CONFIG_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "teacher_config.json")
_TEACHER_LOCK = threading.RLock()

TEACHER_TOPIC_META: dict[str, list[dict[str, str]]] = {
    "9": [
        {"key": "current", "label": "Áramerősség (áramkörök)"},
        {"key": "voltage", "label": "Feszültség (áramkörök)"},
        {"key": "resistance", "label": "Eredő ellenállás"},
        {"key": "logic_eval", "label": "Logikai kiértékelés"},
        {"key": "logic_equiv", "label": "Logikai ekvivalencia (9. o. ekvivalenciás feladatok)"},
    ],
    "11": [
        {"key": "osi", "label": "OSI modell és protokollok"},
        {"key": "vlan", "label": "VLAN beállítás (Packet Tracer)"},
        {"key": "native_vlan", "label": "Natív VLAN"},
        {"key": "ipv6", "label": "IPv6 (SLAAC, Stateless és Stateful DHCPv6)"},
    ],
    "12": [
        {"key": "hsrp", "label": "HSRP redundancia"},
        {"key": "etherchannel", "label": "EtherChannel (LACP / PAgP)"},
        {"key": "roas_trunk", "label": "VLAN, Trunk, DTP és Router-on-a-Stick"},
        {"key": "native_vlan", "label": "Natív VLAN hibakeresés"},
        {"key": "stp", "label": "STP / RSTP és PortFast"},
        {"key": "static_route", "label": "Statikus forgalomirányítás (IPv4 / IPv6)"},
        {"key": "ipv6", "label": "IPv6 DHCPv6 Relay"},
    ],
}

ENABLED_TOPICS: dict[str, dict[str, bool]] = {
    g: {item["key"]: True for item in items} for g, items in TEACHER_TOPIC_META.items()
}


def _load_teacher_config() -> None:
    if not os.path.isfile(TEACHER_CONFIG_PATH):
        return
    try:
        with open(TEACHER_CONFIG_PATH, "r", encoding="utf-8") as f:
            raw = json.load(f)
        if isinstance(raw, dict):
            set_teacher_config(raw, persist=False)
    except Exception:
        pass


def get_teacher_state() -> dict[str, Any]:
    with _TEACHER_LOCK:
        meta_with_counts = {}
        for grade, items in TEACHER_TOPIC_META.items():
            pool = ALL_TASKS_BY_GRADE.get(grade, [])
            meta_with_counts[grade] = [
                {
                    **item,
                    "count": sum(1 for t in pool if t["category"] == item["key"]),
                    "enabled": bool(ENABLED_TOPICS[grade].get(item["key"], True)),
                }
                for item in items
            ]
        return {
            "config": {g: dict(v) for g, v in ENABLED_TOPICS.items()},
            "meta": meta_with_counts,
        }


def set_teacher_config(new_cfg: dict[str, Any], persist: bool = True) -> tuple[bool, str]:
    with _TEACHER_LOCK:
        updated: dict[str, dict[str, bool]] = {}
        for grade, items in TEACHER_TOPIC_META.items():
            incoming = new_cfg.get(grade) if isinstance(new_cfg.get(grade), dict) else {}
            grade_map: dict[str, bool] = {}
            for item in items:
                k = item["key"]
                grade_map[k] = bool(incoming.get(k, ENABLED_TOPICS[grade].get(k, True)))
            if not any(grade_map.values()):
                return False, f"A(z) {grade}. osztályban legalább 1 témakörnek aktívnak kell maradnia!"
            updated[grade] = grade_map

        for grade, mp in updated.items():
            ENABLED_TOPICS[grade] = mp

        if persist:
            try:
                with open(TEACHER_CONFIG_PATH, "w", encoding="utf-8") as f:
                    json.dump(ENABLED_TOPICS, f, ensure_ascii=False, indent=2)
            except Exception as exc:
                return False, f"Mentési hiba: {exc}"
        return True, "Beállítások elmentve!"


_load_teacher_config()


def filter_tasks(topic: str, grade: str = "9") -> list[dict[str, Any]]:
    g = str(grade or "9")
    if g not in ("9", "11", "12"):
        g = "9"
    with _TEACHER_LOCK:
        enabled_map = dict(ENABLED_TOPICS.get(g, {}))
    base_all = list(ALL_TASKS_BY_GRADE[g])
    enabled_pool = [t for t in base_all if enabled_map.get(t["category"], True)] or base_all

    if g in ("11", "12"):
        return enabled_pool
    if topic == "physics":
        pool = [t for t in enabled_pool if t["group"] == "physics"]
    elif topic == "logic":
        pool = [t for t in enabled_pool if t["group"] == "logic"]
    elif topic in ("current", "voltage", "resistance", "logic_eval", "logic_equiv"):
        pool = [t for t in enabled_pool if t["category"] == topic]
    else:
        pool = enabled_pool
    return pool or enabled_pool


def draw_task(topic: str, used_ids: set[str] | None = None, exclude_id: str | None = None, grade: str = "9") -> dict[str, Any]:
    pool = filter_tasks(topic, grade=grade)
    if exclude_id and len(pool) > 1:
        excl_list = [x.strip() for x in str(exclude_id).split(",") if x.strip()]
        excl_set = set(excl_list)
        filtered = [t for t in pool if t["id"] not in excl_set]
        if filtered:
            pool = filtered
        elif excl_list:
            # At minimum never repeat the immediately preceding task
            filtered_last = [t for t in pool if t["id"] != excl_list[-1]]
            if filtered_last:
                pool = filtered_last
    if used_ids is not None:
        fresh = [t for t in pool if t["id"] not in used_ids]
        if not fresh:
            used_ids.clear()
            fresh = pool
        chosen = random.choice(fresh)
        used_ids.add(chosen["id"])
        return chosen
    return random.choice(pool)


CATEGORY_HINTS = {
    "current": "Soros ágban az áramerősség mindenhol egyenlő (I = I₁ = I₂). Párhuzamos elágazásnál az ágak áramerőssége összeadódik (I = I₁ + I₂).",
    "voltage": "Párhuzamos ágakon a feszültség egyenlő (U = U₁ = U₂). Soros kapcsolásnál a rész-feszültségek összeadódnak (U = U₁ + U₂).",
    "resistance": "Sorosan: Re = R₁ + R₂. Párhuzamosan: 1/Re = 1/R₁ + 1/R₂ (vagy két ágnál: (R₁·R₂)/(R₁+R₂)). Bontsd fel belülről kifelé!",
    "logic_eval": "∧ (ÉS): csak 1∧1=1. ∨ (VAGY): csak 0∨0=0. ⊕ (XOR): 1, ha a két érték KÜLÖNBÖZŐ. Felülvonás (¬): megfordítja (0↔1).",
    "logic_equiv": "De Morgan: ¬(A∧B) ≡ ¬A∨¬B és ¬(A∨B) ≡ ¬A∧¬B. Ha bizonytalan vagy, próbálj ki gyorsan egy 0/1 értékkombinációt!",
}


def public_task_payload(task: dict[str, Any]) -> dict[str, Any]:
    """Return task dict without revealing the answer."""
    payload = {
        "id": task["id"],
        "grade": task.get("grade", "9"),
        "category": task["category"],
        "group": task["group"],
        "level": task["level"],
        "title": task["title"],
        "prompt": task["prompt"],
        "hint": task.get("hint") or CATEGORY_HINTS.get(task["category"], ""),
    }
    if "circuit" in task:
        payload["circuit"] = task["circuit"]
        payload["fields"] = task["fields"]
    if "logic" in task:
        payload["logic"] = task["logic"]
    if "options" in task:
        payload["options"] = task["options"]
    if "cli" in task:
        payload["cli"] = task["cli"]
    return payload


def check_task_answer(task_id: str, submission: Any) -> tuple[bool, str]:
    """Validate user submission against exact answer. Returns (is_correct, explanation)."""
    task = TASKS_BY_ID.get(task_id)
    if not task:
        return False, "Ismeretlen feladat."

    if task["group"] == "physics":
        if not isinstance(submission, dict):
            return False, task["explanation"]
        expected: dict[str, int] = task["answer"]
        for key, exp_val in expected.items():
            raw = submission.get(key)
            if raw is None or str(raw).strip() == "":
                return False, task["explanation"]
            try:
                num = float(str(raw).strip().replace(",", "."))
            except ValueError:
                return False, task["explanation"]
            if abs(num - exp_val) > 1e-6:
                return False, task["explanation"]
        return True, f"Helyes! {task['explanation']}"

    if task["group"] == "choice":
        val_raw = submission.get("value") if isinstance(submission, dict) else submission
        try:
            parsed = int(val_raw)
        except (TypeError, ValueError):
            return False, task["explanation"]
        ok = parsed == task["answer"]
        if ok:
            return True, f"Helyes! {task['explanation']}"
        return False, task["explanation"]

    # Logic task: answer is 0 or 1 (accepts int 0/1, bool, "0"/"1", "igaz"/"hamis")
    val_raw = submission.get("value") if isinstance(submission, dict) else submission
    if isinstance(val_raw, bool):
        parsed = 1 if val_raw else 0
    else:
        s = str(val_raw).strip().lower()
        if s in ("1", "true", "igaz"):
            parsed = 1
        elif s in ("0", "false", "hamis"):
            parsed = 0
        else:
            return False, task["explanation"]

    ok = parsed == task["answer"]
    if ok:
        return True, f"Helyes! {task['explanation']}"
    return False, task["explanation"]
