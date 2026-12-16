# Hóliget

**[Játék indítása a GitHub Pages oldalon](https://ptnetworkmechwart.github.io/proba/)**

Az évfolyamválasztás után vendégként szerver nélkül is játszhatsz. Az osztálykódos mód a közös szervert használja. A megosztott ranglista, a névsorok, az online szobák és a tanári beállítások csak aktív szerverrel érhetők el. A GitHub Pages kiadás az `npm run pages` paranccsal frissíthető. A közös kiszolgáló HTTPS-címét a `class-server.txt` tartalmazza.


Magyar nyelvű téli oktatójáték-portál a 9., 11. és 12. évfolyamnak. Az első változatban 16 játszható mód, közös feladatbank, játék és évfolyam szerinti ranglista, tanári témaválasztás és szobakódos társasjáték található.

## Futtatás

Node.js 24 vagy újabb és npm szükséges. A böngészőben a 3D módokhoz WebGL 2 és billentyűzet kell.

1. Futtasd az `npm ci` parancsot.
2. Hozz létre egy helyi `private` könyvtárat. A benne lévő fájlok kimaradnak a Gitből.
3. A `private/config.json` fájlban adj meg két külön, egyedi értéket. A `code` a tanulók közös belépőkódja, a `teacher` a tanári jelszó.
4. A `private/names.json` fájl két kulcsa a `9` és a `11`. Mindkét érték egy szöveg, amelyben vessző és szóköz választja el a neveket. A 12. osztály tanulói beírhatják a saját nevüket.

Példa a két külön fájl szerkezetére, kitalált adatokkal

```json
{"code":"EGYEDI-OSZTALYKOD","teacher":"EGYEDI-JELSZO"}
```

```json
{"9":"Minta Anna, Minta Béla","11":"Példa Dénes, Példa Edit"}
```

5. Az `npm start` indítja a szervert. Alapértelmezésben a http://127.0.0.1:3817 címen érhető el. A port a `PORT` környezeti változóval állítható be. Távoli használathoz a szerver elé HTTPS-t biztosító átjáró kell. A GitHub Pages önmagában nem futtatja a szervert.

Az `npm test` tesztadatokkal ellenőrzi a feladatszámokat, a témaszűrést, a válaszellenőrzést, a ranglistát és a szobák közös állapotát.

## Adatok és korlátok

A helyi SQLite-adatbázis a `private/data.db` fájlban tárolja a ranglistát, mentéseket és kapcsolókat. A belépések és a társasjáték szobái a szerver újraindításakor megszűnnek. A közös osztálykód birtokosai az összes névsort elérhetik és másik nevet is választhatnak. A kliens által jelentett játékállás miatt a ranglista gyakorlásra való. Ne használd hiteles vizsgaeredményként.

A közvetlen irányítás, a folyamatos mozgás és egyes alapműveletek szabadok. A kérdések főleg a köröket, építést, fejlesztéseket és különleges műveleteket vezérlik. Az autók pályakövetést használnak. A gyárak, hőzónák, forgalom, területi stratégia és ellenfelek egyszerűsített szimulációk. A hógyűjtésben az utolsó vásárláshoz 60 perc aktív játék kell. A mentés és betöltés a hógyűjtésben és a logisztikában érhető el.
