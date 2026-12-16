"""Ingyenes indító szkript: elindítja a szervert és egy publikus HTTPS alagutat
(cloudflared vagy SSH localhost.run), hogy a diákok más hálózatról
(mobilnet, otthoni vagy iskolai Wi-Fi) is ingyenesen elérjék a játékokat.
"""

from __future__ import annotations

import os
import re
import shutil
import signal
import socket
import subprocess
import sys
import threading
import time
import urllib.request
from urllib.parse import urlparse

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
TUNNEL_FILE = os.path.join(BASE_DIR, "tunnel_url.txt")
PID_FILE = os.path.join(BASE_DIR, ".running_pids")


def _cleanup_files() -> None:
    for path in (TUNNEL_FILE, PID_FILE):
        if os.path.exists(path):
            try:
                os.remove(path)
            except OSError:
                pass


def _save_pids(pids: list[int]) -> None:
    try:
        with open(PID_FILE, "w", encoding="utf-8") as f:
            for p in pids:
                if p:
                    f.write(f"{p}\n")
    except OSError:
        pass


def _wait_for_tunnel_ready(url: str, stop_event: threading.Event, timeout: float = 25.0) -> bool:
    host = urlparse(url).hostname or ""
    deadline = time.time() + timeout
    while time.time() < deadline and not stop_event.is_set():
        try:
            socket.getaddrinfo(host, 443)
            with urllib.request.urlopen(f"{url}/health", timeout=3) as resp:
                if resp.status == 200:
                    return True
        except Exception:
            pass
        time.sleep(1.5)
    return False


def _announce_url(url: str, port: int, stop_event: threading.Event) -> None:
    print(f"\n[..] Publikus cím létrehozva ({url}), DNS ellenőrzése...", flush=True)
    ready = _wait_for_tunnel_ready(url, stop_event)
    with open(TUNNEL_FILE, "w", encoding="utf-8") as f:
        f.write(url)
    print("\n" + "*" * 66)
    if ready:
        print("  [OK] PUBLIKUS LINK ÉLES ÉS ELÉRHETŐ MÁS HÁLÓZATRÓL IS:")
    else:
        print("  [!] PUBLIKUS LINK LÉTREHOZVA (várj 5-10 mp-et, ha a DNS még frissül):")
    print(f"  Diákoknak (küldd el ezt a linket):  {url}/")
    print(f"  Helyi gépen:                        http://localhost:{port}/")
    print("  Leállítás:                          Ctrl+C vagy leallitas.command")
    print("*" * 66 + "\n", flush=True)


def run_tunnel_loop(port: int, stop_event: threading.Event, state: dict) -> None:
    cloudflared = shutil.which("cloudflared") or (
        "/opt/homebrew/bin/cloudflared" if os.path.exists("/opt/homebrew/bin/cloudflared") else None
    )
    url_re_cf = re.compile(r"(https://[a-zA-Z0-9-]+\.trycloudflare\.com)")
    url_re_lhr = re.compile(r"(https://(?!admin\.|www\.)[a-zA-Z0-9.-]+\.lhr\.life)")

    while not stop_event.is_set():
        if cloudflared:
            cmd = [cloudflared, "tunnel", "--protocol", "http2", "--url", f"http://localhost:{port}"]
            url_re = url_re_cf
        else:
            cmd = [
                "ssh",
                "-o", "StrictHostKeyChecking=no",
                "-o", "UserKnownHostsFile=/dev/null",
                "-o", "ServerAliveInterval=30",
                "-o", "ServerAliveCountMax=3",
                "-o", "ExitOnForwardFailure=yes",
                "-T",
                "-R", f"80:localhost:{port}",
                "nokey@localhost.run",
            ]
            url_re = url_re_lhr

        proc = subprocess.Popen(
            cmd,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
            bufsize=1,
        )
        state["tunnel_proc"] = proc
        _save_pids([os.getpid(), proc.pid])

        announced = False
        assert proc.stdout is not None
        for line in proc.stdout:
            if stop_event.is_set():
                break
            m = url_re.search(line)
            if m and not announced:
                announced = True
                url = m.group(1)
                threading.Thread(target=_announce_url, args=(url, port, stop_event), daemon=True).start()

        if stop_event.is_set():
            break
        print("[!] Az alagút leállt, újracsatlakozás 2 másodperc múlva...", flush=True)
        time.sleep(2)


def main() -> None:
    os.chdir(BASE_DIR)
    port = int(os.environ.get("PORT") or "8090")
    _cleanup_files()

    stop_event = threading.Event()
    state: dict = {"tunnel_proc": None}

    def handle_sig(*_args) -> None:
        stop_event.set()
        tp = state.get("tunnel_proc")
        if tp and tp.poll() is None:
            tp.terminate()
        _cleanup_files()
        sys.exit(0)

    signal.signal(signal.SIGINT, handle_sig)
    signal.signal(signal.SIGTERM, handle_sig)

    from server import run_server

    srv_thread = threading.Thread(target=run_server, kwargs={"host": "0.0.0.0", "port": port}, daemon=True)
    srv_thread.start()

    print(f"Helyi szerver fut: http://localhost:{port}/", flush=True)
    print("Ingyenes publikus HTTPS alagút indítása (cloudflared)...", flush=True)
    run_tunnel_loop(port, stop_event, state)


if __name__ == "__main__":
    main()
