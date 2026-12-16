# Téli Oktatójáték Aréna

Többévfolyamos (9., 11. és 12. osztály) magyar nyelvű oktatójáték-portál, ahol a játékbeli előrehaladás, fejlesztés, képességfeloldás és boxkiállás feladathoz kötött. Külső Python csomagot nem igényel (beépített HTTP + WebSocket szerverrel fut).

Repó: https://github.com/ptnetworkmechwart/proba
GitHub Pages bekapcsolása után: https://ptnetworkmechwart.github.io/proba/

A nyilvános kiadásban 28 tanulói azonosító helyettesíti a neveket. A szerver tanári funkcióihoz indulás előtt állítsd be az `ARENA_TEACHER_PASSWORD` környezeti változót. A statikus változat jelszóellenőrzése csak helyi kezelőfelületi korlát, az eredmények és beállítások böngészőnként külön tárolódnak.

![Évfolyamválasztó](preview.png)

## GitHub Pages élesítése (Ingyenes, 24/7 szerver nélküli futás)
A projekt tartalmazza a `static/tasks_bundle.js` statikus feladatmotort és a gyökér `index.html`-t, így GitHub Pages-ről közvetlenül játszható:
1. A GitHubon a repóban nyisd meg a **Settings** -> **Pages** menüt.
2. A **Source / Branch** résznél válaszd ki a **`main`** ágat és a **`/ (root)`** mappát, majd kattints a **Save** gombra.
3. Fél percen belül elérhető lesz a diákoknak a publikus weboldalon: `https://ptnetworkmechwart.github.io/proba/`

## Főbb funkciók és Játékmódok
- **Évfolyamválasztó (9. / 11. / 12. osztály)**: minden játék ugyanazokkal a mechanikákkal indul, az adott évfolyam aktivált feladatbankjából húzva.
- **Tanári oldal**: témakörönkénti ki-/bekapcsolás (`teacher_config.json`), valamint beépített forráskód- és továbbfejlesztési útmutató.
- **Játékok**:
  - Téli Sakk-Párbaj (1 gépen ketten / Bot ellen)
  - Hócsata Aréna (3D osztott képernyős, 5 pálya, 6 fegyver)
  - Téli Akadálypálya (3D platformer + Boss)
  - Hótakarító Szimulátor (3D perspektivikus, zónák, automatizáló robotok)
  - Hóvár Védelem (20 hullámos toronyvédelem)
  - Négy a Sorban, Téli Páros Kaland (3D Co-op), Téli Foci Aréna (3D)
  - F1 3D Nagydíj (10 pályás versenynaptár, boxutca, garázs fejlesztések)
  - Ki Nevet a Végén (online max 4 fő szobakóddal + animált kockadobás)
  - A Tojásgyár (MachinEGG-stílusú futószalagos tojásfarm)
  - 3D Automatizált Gyárváros (szalagok, fúrók, kohók, összeszerelők, rakétaprojekt)
  - 3D Téli Város & Citadella (túlélő városépítő, munkásbeosztás, hőzónák)
  - Logisztika & Úthálózat Mester (úthálózat, bányák, kohó, gépgyár, kamion-útvonalak, MW energia)
  - Téli Front: Birodalom & Hódítás (valós idejű területhódítás, kikötők, hajók, atomfegyverek, SAM, szövetségek)
  - Szabad Feladatgyakorló (súgóval és részletes magyarázattal)

## Gyors Indítás
- Mac / Linux:
  ```bash
  python3 inditas.py
  ```
  (vagy dupla kattintás az `inditas.command` fájlra; publikus elérési linkkel is elindul, ha telepítve van `cloudflared`).
- Lokális szerver kézi indítása:
  ```bash
  PORT=8765 python3 server.py
  ```
  Ezután nyisd meg böngészőben: `http://localhost:8765`

## Automata tesztek
```bash
python3 -m unittest test_arena.py -v
```

## Projekt felépítése és új feladatok hozzáadása
- `tasks_data.py`: 9. osztályos fizika és logika feladatgenerátor, `ALL_TASKS_BY_GRADE`, `TASKS_BY_ID`, `TEACHER_TOPIC_META`, `draw_task()`, `public_task_payload()`, `check_task_answer()`.
- `ccna_tasks.py`: 11. és 12. osztályos feleletválasztós (`group: "choice"`) feladatbank (`_mk(...)` helperrel és opcionális `cli` terminálblokkal).
- `server.py`: HTTP API + WebSocket szerver és statikus fájlkiszolgáló.
- `chess_engine.py`, `brawl_engine.py`, `ludo_engine.py`: online szobamotorok.
- `static/index.html`, `static/style.css`, `static/app.js`: felhasználói felület, feladatmodál (`openTaskModal()`), súgók és tanári panel.
- `static/*.js`: az egyes játékok moduljai.

Új feleletválasztós feladat (`group: "choice"`) felvételéhez használd a `ccna_tasks.py`-ban található `_mk(...)` formátumot, kösd be az `ALL_TASKS_BY_GRADE` listába, és új `category` esetén vedd fel a `TEACHER_TOPIC_META` szótárba a `tasks_data.py` fájlban. A részletes kódsablonok közvetlenül a Tanári oldalon is megtekinthetők.
