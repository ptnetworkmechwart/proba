export const bank = { 9: {}, 11: {}, 12: {} };
function add(g, t, q, a, opts, h, diagram = "") {
  const choices = [...new Set([a, ...opts].map(String))];
  (bank[g][t] ??= []).push({ q, a: String(a), choices, h, diagram });
}
for (let i = 0; i < 30; i++) {
  const r = (i % 6) + 2,
    s = Math.floor(i / 6) + 2,
    c = 1 + ((i * 7) % 11),
    v = c * r;
  function num(t, q, a, u, h, d) {
    add(
      9,
      t,
      q,
      a + u,
      [a + 1, a * 2 + 2, a + 3].map((x) => x + u),
      h,
      d,
    );
  }
  num(
    "Áramerősség",
    "Mekkora áram folyik az ellenálláson?",
    c,
    " A",
    "Oszd el a feszültséget az ellenállással.",
    [v + " V", r + " Ω"],
  );
  num(
    "Feszültség",
    "Mekkora a forrás feszültsége?",
    v,
    " V",
    "Szorozd össze az áramerősséget és az ellenállást.",
    ["U = ?", r + " Ω", c + " A"],
  );
  let p = i % 2 === 1,
    x = p ? r * s : r,
    y = p ? r * s * (s - 1) : s + 7;
  num(
    "Eredő ellenállás",
    "Mekkora a kapcsolás eredő ellenállása?",
    p ? r * (s - 1) : x + y,
    " Ω",
    p
      ? "Párhuzamos ágak esetén a szorzatot oszd az összeggel."
      : "Soros kapcsolásnál add össze az ellenállásokat.",
    [p ? "P" : "S", x + " Ω", y + " Ω"],
  );
}
const bits = ["hamis", "igaz"],
  expr = (a, b, k) =>
    [a && b, a || b, a !== b, !a || b, a === b, !(a && b), !(a || b)][k],
  symbols = ["∧", "∨", "⊕", "→", "↔", "↑", "↓"];
for (let i = 0; i < 56; i++) {
  let k = i % 7,
    a = !!(i & 1),
    b = !!(i & 2),
    n = i >= 28,
    l = (n ? "¬A" : "A") + " " + symbols[k] + " B",
    hint =
      "¬ tagadás, ∧ és, ∨ vagy, ⊕ kizáró vagy, → következtetés, ↔ azonos érték, ↑ tagadott és, ↓ tagadott vagy.";
  add(
    9,
    "Logikai kifejezés",
    "A = " + bits[+a] + ", B = " + bits[+b] + ". Mi az értéke?   " + l,
    bits[+expr(n ? !a : a, b, k)],
    bits,
    hint,
  );
  let j = i % 14 < 7 ? k : (k + 1) % 7,
    A = n ? "A" : "¬A",
    B = n ? "¬A" : "A",
    right = [
      "¬(" + A + " ∨ ¬B)",
      "¬(" + A + " ∧ ¬B)",
      "¬(" + B + " ↔ B)",
      A + " ∨ B",
      "¬(" + B + " ⊕ B)",
      A + " ∨ ¬B",
      A + " ∧ ¬B",
    ][j];
  if (i % 28 >= 14) right = "¬¬(" + right + ")";
  add(
    9,
    "Ekvivalencia",
    "Minden esetben azonos értékű a két kifejezés?   (" +
      l +
      ")   és   " +
      right,
    j === k ? "Igen" : "Nem",
    ["Igen", "Nem"],
    hint + " Próbáld ki mind a négy bemenetet.",
  );
}
function group(g, t, rows) {
  let list = rows.split("|").map((r) => r.split("~"));
  list.forEach(([q, a, h], i) =>
    add(
      g,
      t,
      q,
      a,
      [1, 2, 3].map((d) => list[(i + d) % list.length][1]),
      h,
    ),
  );
}
group(
  11,
  "OSI-modell",
  "Melyik réteghez tartozik az IP?~Hálózati~A címzés és az útválasztás a harmadik réteg feladata.|Hol történik a keretek továbbítása MAC-cím alapján?~Adatkapcsolati~A második réteget keresd.|Melyik réteg kezeli a biteket és az elektromos jeleket?~Fizikai~A legalsó szintet keresd.|Melyik réteghez tartozik a TCP és az UDP?~Szállítási~Ez a réteg használ portszámokat.|Hova tartozik a HTTP?~Alkalmazási~A felhasználói szolgáltatások szintje.|Hol történik az adatformátumok átalakítása az OSI szerint?~Megjelenítési~A hatodik szintet keresd.|Hol kezelik a párbeszéd munkameneteit?~Viszony~Az ötödik szintet keresd.",
);
for (let g of [11, 12]) {
  group(
    g,
    "IPv6",
    "Ki állítja össze a címet SLAAC esetén?~A végberendezés~Az RA üzenet prefixet ad.|Melyik módszernél oszt ki címet a szerver?~Stateful DHCPv6~A szerver címkötéseket tárol.|Melyik módszer ad csak kiegészítő adatokat DHCPv6-tal?~Stateless DHCPv6~A cím létrehozása SLAAC-kal történik.|Miből tanulja meg a kliens az alapértelmezett átjárót?~Router Advertisement~Az útválasztó időszakos ICMPv6 üzenete.|Melyik RA jelző javasolja a kezelt címkiosztást?~M bit~A managed angol szóra gondolj.|Melyik jelző utal egyéb DHCPv6 adatokra?~O bit~Az other angol szóra gondolj.",
  );
  for (let i = 1; i <= 8; i++) {
    let v = i * 10;
    for (let [t, q, a] of [
      [
        "VLAN",
        "Hozd létre globális konfigurációban a " + v + "-es VLAN-t.",
        "vlan ",
      ],
      [
        "VLAN",
        "Rendeld az access portot a " + v + "-es VLAN-hoz.",
        "switchport access vlan ",
      ],
      [
        "Natív VLAN",
        "A trunk címkézetlen forgalma a " +
          v +
          "-es VLAN-ba kerüljön. Melyik interfészparancs kell?",
        "switchport trunk native vlan ",
      ],
      ...(g === 12
        ? [
            [
              "Trunk és ROAS",
              "Mivel állítod be a router alinterfészén a " +
                v +
                "-es VLAN címkézését?",
              "encapsulation dot1Q ",
            ],
          ]
        : []),
    ]) {
      add(
        g,
        t,
        q,
        a + v,
        [
          "vlan ",
          "switchport access vlan ",
          "switchport trunk native vlan ",
          "encapsulation dot1Q ",
          "switchport trunk allowed vlan ",
        ]
          .filter((x) => x !== a)
          .slice(0, 3)
          .map((x) => x + v),
        t === "Natív VLAN"
          ? "A trunk két végén azonos natív azonosító kell."
          : "Figyeld meg a konfigurációs módot és az interfész szerepét.",
      );
    }
  }
  group(
    g,
    "Natív VLAN",
    "Hogyan halad az alapbeállítású 802.1Q trunk natív forgalma?~Címke nélkül~A vevő a port natív VLAN-jához sorolja.|Mi a gyári natív VLAN száma egy alapbeállítású kapcsolón?~1~Az alapértelmezett VLAN száma.|Mi legyen azonos a trunk két végén a címkézetlen forgalomhoz?~Natív VLAN azonosító~Különben másik szórási tartományba jut a keret.|Mivel ellenőrzöd a trunkok natív VLAN-ját?~show interfaces trunk~A trunkok állapotát kérdezd le.",
  );
}
group(
  12,
  "HSRP",
  "Melyik eszköz továbbít normál állapotban a virtuális átjárón?~Active~Ez a jelenlegi elsődleges router.|Melyik állapot jelenti a kijelölt tartalékot?~Standby~Ő veheti át az átjáró szerepét.|Mi teszi lehetővé a szerep visszavételét nagyobb prioritással?~Preempt~A visszatérő router megelőzheti az aktívat.|Mennyi az alapértelmezett prioritás?~100~A 110 ennél tízzel magasabb.",
);
group(
  12,
  "EtherChannel",
  "Melyik a szabványos dinamikus csatornaegyeztető protokoll?~LACP~Az active és passive módot használja.|Melyik LACP mód kezdeményez egyeztetést?~Active~A passive csak válaszol.|Melyik protokoll használ desirable módot?~PAgP~A másik módja az auto.|Melyik mód kényszerít statikus köteget egyeztetés nélkül?~On~Mindkét oldalon kézzel kapcsolod be.",
);
group(
  12,
  "STP",
  "Melyik azonosító nyeri a gyökérválasztást?~A legkisebb Bridge ID~Először a kisebb prioritás dönt.|Mi a nem gyökérkapcsoló legjobb portja a gyökér felé?~Root port~A gyökérig számolt legkisebb költséget keresd.|Milyen üzenettel cserélnek topológiai adatokat?~BPDU~Bridge Protocol Data Unit.|Mi gyorsítja meg a végponti port továbbító állapotba lépését?~PortFast~Csak végponti kapcsolatoknál használd.",
);
group(
  12,
  "Trunk és ROAS",
  "Melyik portmód visz több címkézett VLAN-t?~Trunk~Több logikai hálózat osztozik egy kábelen.|Milyen logikai interfész kell VLAN-onként ROAS esetén?~Alinterfész~Egy fizikai routerportot osztunk meg.|Melyik szabvány írja le a VLAN címkézést?~802.1Q~A jelölés utolsó karaktere betű.|Melyik módot használod egyszerű PC portján egyetlen adat VLAN-hoz?~Access~A végpont címkézetlen kereteket küld.",
);
group(
  12,
  "Statikus útvonal",
  "Mi az IPv4 alapértelmezett útvonal prefixe?~0.0.0.0/0~Nulla bitnek kell egyeznie.|Mi az IPv6 alapértelmezett útvonal prefixe?~::/0~A lehető legrövidebb prefix.|Mi a kézzel megadott statikus útvonal alapértelmezett adminisztratív távolsága?~1~Közvetlenül a csatlakoztatott hálózat után áll.|Azonos prefixre milyen távolságot állíts be tartalék statikus útvonalhoz az elsődlegeshez képest?~Nagyobbat~Az alacsonyabb érték élvez előnyt.",
);
