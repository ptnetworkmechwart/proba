"""NetAcad CCNA 1 (11. osztály) és CCNA 2 (12. osztály) Cisco Packet Tracer feladatbank."""

from __future__ import annotations

from typing import Any

CCNA_HINTS: dict[str, str] = {
    "osi": "OSI 7 réteg alulról felfelé: 1. Fizikai (Bit), 2. Adatkapcsolati (Keret/MAC), 3. Hálózati (Csomag/IP), 4. Szállítási (Szegmens/TCP-UDP portok), 5. Viszony, 6. Megjelenítési, 7. Alkalmazási.",
    "vlan": "VLAN létrehozása: 'vlan <id>' + 'name <név>'. Végponti port: 'switchport mode access' + 'switchport access vlan <id>'. Trönk: 'switchport mode trunk'.",
    "native_vlan": "A natív VLAN a trönkön címkézetlenül (untagged) halad át. Parancs: 'switchport trunk native vlan <id>'. Mindkét oldalon egyeznie kell, biztonsági okból nem az 1-es!",
    "ipv6": "Routeren először 'ipv6 unicast-routing'! SLAAC: M=0, O=0 (alap). Stateless DHCPv6: 'ipv6 nd other-config-flag' (M=0, O=1). Stateful DHCPv6: 'ipv6 nd managed-config-flag' (M=1).",
    "hsrp": "HSRP: 'standby <csop> ip <virt_ip>', magasabb 'priority' (alap 100) lesz az Active, 'preempt' visszaveszi a szerepet. Version 2 támogatja az IPv6-ot és több csoportot.",
    "etherchannel": "LACP: active+active vagy active+passive OK (passive+passive NEM!). PAgP: desirable+desirable vagy desirable+auto OK. Konfig: 'channel-group <szám> mode ...', majd 'interface port-channel <szám>'.",
    "roas_trunk": "Router-on-a-Stick: alinterfészeken 'encapsulation dot1Q <vlan>' (natívnál '... native'), és a fizikai interfészen kötelező a 'no shutdown'!",
    "stp": "STP Root Bridge = legalacsonyabb Bridge ID (Priority + MAC). Alap prioritás: 32768 (+ VLAN ID). Végponti portokra: 'spanning-tree portfast' és 'spanning-tree bpduguard enable'.",
    "static_route": "IPv4: 'ip route <hálózat> <maszk> <next-hop | int> [AD]'. IPv6: 'ipv6 route <prefix/hossz> <next-hop | int>'. Link-local (fe80::) next-hopnál kötelező a kimeneti interfész is!",
}


def _mk(
    tid: str,
    grade: str,
    category: str,
    level: str,
    title: str,
    prompt: str,
    options: list[str],
    answer: int,
    explanation: str,
    cli: str | None = None,
) -> dict[str, Any]:
    task: dict[str, Any] = {
        "id": tid,
        "grade": grade,
        "category": category,
        "group": "choice",
        "level": level,
        "title": title,
        "prompt": prompt,
        "options": options,
        "answer": answer,
        "explanation": explanation,
        "hint": CCNA_HINTS.get(category, ""),
    }
    if cli:
        task["cli"] = cli
    return task


def build_ccna1_tasks() -> list[dict[str, Any]]:
    """11. osztály: NetAcad CCNA 1 & Packet Tracer feladatok."""
    return [
        # --- OSI MODELL (16 feladat) ---
        _mk(
            "ccna1_osi_1", "11", "osi", "Alap", "OSI modell – Réteg száma",
            "Melyik OSI réteg feladata a logikai címzés (IPv4/IPv6) és a legjobb útvonal kiválasztása?",
            ["2. Adatkapcsolati réteg", "3. Hálózati réteg", "4. Szállítási réteg", "5. Viszony réteg"],
            1, "A 3. Hálózati réteg (Network Layer) felel az IP-címzésért és az útválasztásért (routing).",
        ),
        _mk(
            "ccna1_osi_2", "11", "osi", "Alap", "OSI modell – PDU neve",
            "Mi az adategység (PDU) neve az OSI modell 2. (Adatkapcsolati) rétegében?",
            ["Bit", "Keret (Frame)", "Csomag (Packet)", "Szegmens (Segment)"],
            1, "A 2. rétegben keret (Frame), a 3.-ban csomag (Packet), a 4.-ben szegmens, az 1.-ben bit a PDU.",
        ),
        _mk(
            "ccna1_osi_3", "11", "osi", "Alap", "OSI modell – MAC-címzés",
            "Melyik rétegben működik a Switch, és milyen címet vizsgál a továbbításhoz?",
            ["2. Adatkapcsolati réteg – MAC-cím", "3. Hálózati réteg – IP-cím", "4. Szállítási réteg – Port", "1. Fizikai réteg – Bitjel"],
            0, "A hagyományos Layer 2 switch a 2. Adatkapcsolati rétegben dolgozik, a cél MAC-cím alapján továbbít.",
        ),
        _mk(
            "ccna1_osi_4", "11", "osi", "Közepes", "OSI modell – Szállítási réteg",
            "Melyik két fő protokoll tartozik az OSI 4. (Szállítási) rétegéhez?",
            ["HTTP és DNS", "IP és ICMP", "TCP és UDP", "ARP és Ethernet"],
            2, "A TCP (megbízható, kapcsolat-orientált) és az UDP (gyors, kapcsolat nélküli) a 4. réteg protokolljai.",
        ),
        _mk(
            "ccna1_osi_5", "11", "osi", "Közepes", "OSI modell – Megjelenítési réteg",
            "Melyik OSI réteg végzi az adatok formázását, tömörítését és titkosítását?",
            ["5. Viszony (Session)", "6. Megjelenítési (Presentation)", "7. Alkalmazási (Application)", "4. Szállítási (Transport)"],
            1, "A 6. Megjelenítési réteg (Presentation Layer) feladata a kódolás, formázás, tömörítés és titkosítás.",
        ),
        _mk(
            "ccna1_osi_6", "11", "osi", "Alap", "OSI modell – Fizikai réteg",
            "Melyik réteg határozza meg a kábelek csatlakozóit, a feszültségszinteket és a bitek kódolását?",
            ["1. Fizikai réteg", "2. Adatkapcsolati réteg", "3. Hálózati réteg", "6. Megjelenítési réteg"],
            0, "Az 1. Fizikai réteg alakítja a keretek bitjeit elektromos, optikai vagy rádióhullámú jelekké.",
        ),
        _mk(
            "ccna1_osi_7", "11", "osi", "Közepes", "OSI modell – Viszony réteg",
            "Melyik réteg felelős a kommunikáló alkalmazások közötti munkamenet (dialógus) felépítéséért, fenntartásáért és lezárásáért?",
            ["4. Szállítási réteg", "5. Viszony (Session) réteg", "6. Megjelenítési réteg", "3. Hálózati réteg"],
            1, "Az 5. Viszony réteg (Session Layer) hozza létre, szinkronizálja és zárja le a munkameneteket.",
        ),
        _mk(
            "ccna1_osi_8", "11", "osi", "Közepes", "OSI modell – Beágyazás (Encapsulation)",
            "Milyen sorrendben csomagolódik be az adat küldéskor (felülről lefelé)?",
            [
                "Adat → Csomag → Szegmens → Keret → Bit",
                "Adat → Szegmens → Csomag → Keret → Bit",
                "Bit → Keret → Csomag → Szegmens → Adat",
                "Adat → Keret → Csomag → Szegmens → Bit",
            ],
            1, "Felülről lefelé: Adat (L7-5) → Szegmens (L4) → Csomag (L3) → Keret (L2) → Bit (L1).",
        ),
        _mk(
            "ccna1_osi_9", "11", "osi", "Alap", "OSI modell – Alkalmazási protokollok",
            "Melyik OSI rétegben működnek a DNS, DHCP, HTTP és SSH protokollok?",
            ["7. Alkalmazási réteg", "4. Szállítási réteg", "3. Hálózati réteg", "2. Adatkapcsolati réteg"],
            0, "A HTTP, DNS, DHCP, FTP, SSH, SMTP mind a 7. Alkalmazási réteg protokolljai.",
        ),
        _mk(
            "ccna1_osi_10", "11", "osi", "Közepes", "OSI modell – ICMP és Ping",
            "Melyik rétegben működik az ICMP protokoll (pl. ping, traceroute hibaüzenetek)?",
            ["2. Adatkapcsolati réteg", "3. Hálózati réteg", "4. Szállítási réteg", "7. Alkalmazási réteg"],
            1, "Az ICMP a 3. Hálózati réteg kiegészítő/hibajelző protokollja.",
        ),
        _mk(
            "ccna1_osi_11", "11", "osi", "Közepes", "OSI modell – Portok szerepe",
            "Mire használja a 4. Szállítási réteg a forrás- és célportszámokat (pl. 80, 443, 53)?",
            [
                "A fizikai hálózati kártya gyártójának azonosítására",
                "A hálózati csomagok titkosítására",
                "Az egyes párhuzamos alkalmazások / folyamatok megkülönböztetésére",
                "Az alhálózati maszk kiszámítására",
            ],
            2, "A portszámok azonosítják a küldő és fogadó eszközön futó konkrét szolgáltatásokat/alkalmazásokat.",
        ),
        _mk(
            "ccna1_osi_12", "11", "osi", "Haladó", "OSI modell – Adatkapcsolati alrétegek",
            "Melyik két alrétegből áll az OSI 2. (Adatkapcsolati) rétege az Ethernet szabványban?",
            ["LLC és MAC", "TCP és UDP", "IP és ARP", "CSMA és FCS"],
            0, "A 2. réteg az LLC (Logical Link Control) és a MAC (Media Access Control) alrétegekből áll.",
        ),
        _mk(
            "ccna1_osi_13", "11", "osi", "Közepes", "OSI modell – Hibafelismerés (FCS)",
            "Melyik réteg ad hozzá a keret végéhez FCS (Frame Check Sequence) mezőt az átviteli hibák felismeréséhez?",
            ["1. Fizikai réteg", "2. Adatkapcsolati réteg", "3. Hálózati réteg", "4. Szállítási réteg"],
            1, "A 2. Adatkapcsolati réteg keretez, és az FCS/CRC értékkel ellenőrzi, nem sérült-e a keret.",
        ),
        _mk(
            "ccna1_osi_14", "11", "osi", "Alap", "Protokoll – ARP feladata",
            "Mi az ARP (Address Resolution Protocol) feladata az IPv4 hálózatokban?",
            [
                "Dinamikus IP-cím kérése szervertől",
                "Ismert IPv4-címhez tartozó MAC-cím felderítése a helyi hálózaton",
                "Tartománynevek (domain) IP-címre fordítása",
                "Csomagok továbbítása másik hálózatba",
            ],
            1, "Az ARP megkeresi az ismert helyi IPv4-címhez tartozó 2. rétegbeli MAC-címet.",
        ),

        # --- VLAN BEÁLLÍTÁS PACKET TRACERBEN (14 feladat) ---
        _mk(
            "ccna1_vlan_1", "11", "vlan", "Alap", "VLAN létrehozása Packet Tracerben",
            "Melyik paranccsal hozol létre 10-es VLAN-t, és adod neki a 'Diakok' nevet Cisco switchen?",
            [
                "vlan 10 majd name Diakok",
                "interface vlan 10 majd hostname Diakok",
                "switchport vlan 10 Diakok",
                "create vlan 10 name Diakok",
            ],
            0, "Globális konfigurációs módból: 'vlan 10', majd VLAN al-módban 'name Diakok'.",
            cli="Switch(config)# ___",
        ),
        _mk(
            "ccna1_vlan_2", "11", "vlan", "Alap", "Access port beállítása",
            "Egy PC-t csatlakoztatsz az Fa0/5 portra, és a 20-as VLAN-ba akarod tenni. Melyik parancspár kell?",
            [
                "switchport mode trunk / switchport trunk allowed vlan 20",
                "switchport mode access / switchport access vlan 20",
                "interface vlan 20 / ip access-group 20",
                "vlan 20 / no shutdown",
            ],
            1, "Végponti portnál: 'switchport mode access', majd 'switchport access vlan 20'.",
            cli="Switch(config)# interface fa0/5\nSwitch(config-if)# ___",
        ),
        _mk(
            "ccna1_vlan_3", "11", "vlan", "Alap", "Porttartomány kijelölése",
            "Hogyan állítod be az Fa0/1-től Fa0/12-ig tartó portokat egyszerre Packet Tracerben?",
            [
                "interface fa0/1 to 12",
                "interface range fa0/1 - 12",
                "ports fa0/1-12",
                "select interface fa0/1..12",
            ],
            1, "Több port együttes konfigurálásához az 'interface range fa0/1 - 12' parancsot használjuk.",
            cli="Switch(config)# ___",
        ),
        _mk(
            "ccna1_vlan_4", "11", "vlan", "Alap", "Trunk port beállítása",
            "Két switchet összekötő G0/1 porton minden VLAN forgalmát át akarod engedni. Mit írsz?",
            [
                "switchport mode access",
                "switchport mode trunk",
                "switchport trunk routing",
                "encapsulation dot1q trunk",
            ],
            1, "Switchek közötti összeköttetésre trönköt állítunk: 'switchport mode trunk'.",
            cli="Switch(config-if)# ___",
        ),
        _mk(
            "ccna1_vlan_5", "11", "vlan", "Alap", "VLAN-ok ellenőrzése",
            "Melyik privileged EXEC paranccsal nézed meg a létrehozott VLAN-okat és a hozzájuk rendelt access portokat?",
            ["show ip interface brief", "show vlan brief", "show mac address-table", "show running-config vlan"],
            1, "A 'show vlan brief' kilistázza a VLAN ID-kat, neveket, állapotokat és access portokat (a trunk portok itt nem látszanak!).",
            cli="Switch# ___",
        ),
        _mk(
            "ccna1_vlan_6", "11", "vlan", "Közepes", "Alapértelmezett VLAN",
            "Alapbeállításként melyik VLAN-ban van minden switchport egy új Cisco switchen?",
            ["VLAN 0", "VLAN 1", "VLAN 10", "VLAN 99"],
            1, "Gyárilag minden port az 1-es (default) VLAN tagja, és a VLAN 1 nem törölhető.",
        ),
        _mk(
            "ccna1_vlan_7", "11", "vlan", "Közepes", "VLAN és szórási tartomány",
            "Mi történik a hálózaton, ha egy switch portjait két külön VLAN-ra (pl. VLAN 10 és VLAN 20) osztjuk?",
            [
                "Kettéosztja az ütközési tartományt, de a szórási (broadcast) tartomány közös marad",
                "Külön szórási (broadcast) tartományt hoz létre VLAN-onként",
                "Összevonja a két hálózat IP-címeit",
                "Csökkenti a kábel maximális hosszát",
            ],
            1, "Minden VLAN külön Layer 2 szórási (broadcast) tartomány és általában külön IP-alhálózat.",
        ),
        _mk(
            "ccna1_vlan_8", "11", "vlan", "Közepes", "Switch távoli elérése (SVI)",
            "Mire szolgál a switchen az 'interface vlan 99' + 'ip address ...' beállítás?",
            [
                "A switchportok sebességének növelésére",
                "A switch távoli menedzsmentjéhez (SSH/Telnet/ping) szükséges SVI virtuális interfészhez",
                "A VLAN 99 törléséhez",
                "A DHCPv6 pool elindításához",
            ],
            1, "Layer 2 switchen az SVI (Switch Virtual Interface) ad menedzsment IP-címet a switchnek.",
            cli="Switch(config)# interface vlan 99\nSwitch(config-if)# ip address 192.168.99.2 255.255.255.0",
        ),
        _mk(
            "ccna1_vlan_9", "11", "vlan", "Közepes", "Switch alapértelmezett átjáró",
            "Ha a switchet másik hálózatból (routeren át) is el akarod érni SSH-val, mit kell beállítani?",
            [
                "ip default-gateway 192.168.99.1",
                "ip route 0.0.0.0 0.0.0.0",
                "switchport gateway 192.168.99.1",
                "default-router 192.168.99.1",
            ],
            0, "Layer 2 switchen globális módban az 'ip default-gateway <router_ip>' adja meg az átjárót.",
            cli="Switch(config)# ___",
        ),
        _mk(
            "ccna1_vlan_10", "11", "vlan", "Haladó", "Voice VLAN beállítása",
            "Egy IP telefon és mögötte egy PC csatlakozik az Fa0/3 portra (Adat: VLAN 10, Hang: VLAN 150). Melyik parancs állítja be a hang VLAN-t?",
            [
                "switchport mode voice 150",
                "switchport voice vlan 150",
                "switchport access vlan 10 150",
                "voice vlan tag 150",
            ],
            1, "Access módban az adat VLAN mellett a 'switchport voice vlan 150' adja meg az IP telefon VLAN-ját.",
            cli="Switch(config-if)# switchport access vlan 10\nSwitch(config-if)# ___",
        ),
        _mk(
            "ccna1_vlan_11", "11", "vlan", "Közepes", "VLAN törlése",
            "Mit kell tenned egy VLAN törlése előtt, hogy az ott lévő portok ne váljanak elérhetetlenné (inaktívvá)?",
            [
                "Újra kell indítani a routert",
                "Át kell sorolni az érintett portokat egy létező másik VLAN-ba",
                "Ki kell húzni a trönkkábelt",
                "Át kell állítani a portokat half-duplexre",
            ],
            1, "Ha törölsz egy VLAN-t ('no vlan 10'), a benne maradt access portok addig nem továbbítanak, míg át nem rakod őket másik VLAN-ba.",
        ),
        _mk(
            "ccna1_vlan_12", "11", "vlan", "Közepes", "Trunk ellenőrzése",
            "Melyik parancs mutatja meg, hogy a G0/1 port aktív trunk-e, mi a natív VLAN-ja és mely VLAN-ok vannak engedélyezve rajta?",
            ["show vlan brief", "show interfaces trunk", "show cdp neighbors", "show trunk status"],
            1, "A 'show interfaces trunk' mutatja az aktív trönköket, a natív VLAN-t és az engedélyezett VLAN-okat.",
            cli="Switch# ___",
        ),

        # --- NATÍV VLAN (8 feladat) ---
        _mk(
            "ccna1_nat_1", "11", "native_vlan", "Alap", "Natív VLAN jelentése",
            "Mit jelent a Natív VLAN (Native VLAN) egy 802.1Q trunk linken?",
            [
                "A leggyorsabb prioritású VLAN",
                "Az a VLAN, amelynek keretei címkézetlenül (untagged) haladnak át a trönkön",
                "Az egyetlen VLAN, ami tiltható a trönkön",
                "A router saját loopback interfésze",
            ],
            1, "Az 802.1Q trönkön minden más VLAN 4 bájtos címkét (tag) kap, kivéve a natív VLAN-t, ami címkézetlen marad.",
        ),
        _mk(
            "ccna1_nat_2", "11", "native_vlan", "Alap", "Natív VLAN beállítása",
            "Hogyan állítod be a G0/1 trunk porton a 99-es VLAN-t natív VLAN-nak Packet Tracerben?",
            [
                "switchport access native vlan 99",
                "switchport trunk native vlan 99",
                "vlan 99 native",
                "switchport native 99",
            ],
            1, "Trunk interfész módban: 'switchport trunk native vlan 99'.",
            cli="Switch(config)# interface g0/1\nSwitch(config-if)# switchport mode trunk\nSwitch(config-if)# ___",
        ),
        _mk(
            "ccna1_nat_3", "11", "native_vlan", "Közepes", "Natív VLAN hiba (Mismatch)",
            "Mi történik, ha S1-en a trunk natív VLAN-ja 99, S2-n pedig 1 marad?",
            [
                "A két switch automatikusan átírja 99-re",
                "CDP 'Native VLAN mismatch' hibát jelez, és a címkézetlen forgalom rossz VLAN-ba kerülhet (biztonsági rés)",
                "A switch fizikailag lekapcsolja az áramot",
                "Az IPv6 címek megduplázódnak",
            ],
            1, "A trönk két végén kötelezően egyeznie kell a natív VLAN-nak, különben Native VLAN mismatch riasztás és forgalmi hiba lesz.",
        ),
        _mk(
            "ccna1_nat_4", "11", "native_vlan", "Közepes", "Natív VLAN biztonság",
            "Miért javasolja a Cisco legjobb gyakorlat (best practice), hogy módosítsuk a natív VLAN-t az alapértelmezett 1-esről egy nem használt VLAN-ra (pl. 999)?",
            [
                "Mert a VLAN 1 csak 10 Mbps-ot bír",
                "A VLAN hopping támadások elleni védelem miatt, és ne keveredjen a felhasználói adatforgalommal",
                "Mert Packet Tracerben az 1-es VLAN nem működik",
                "Hogy a DNS gyorsabban válaszoljon",
            ],
            1, "Az 1-es natív VLAN lecserélése egy dedikált, üres VLAN-ra véd a VLAN hopping ellen.",
        ),
        _mk(
            "ccna1_nat_5", "11", "native_vlan", "Alap", "Alapértelmezett natív VLAN",
            "Melyik az alapértelmezett natív VLAN egy Cisco IOS switchen módosítás előtt?",
            ["VLAN 0", "VLAN 1", "VLAN 10", "VLAN 4094"],
            1, "Alapértelmezés szerint az 1-es VLAN a natív VLAN minden trunk porton.",
        ),
        _mk(
            "ccna1_nat_6", "11", "native_vlan", "Haladó", "Címkézetlen keret fogadása trönkön",
            "Ha egy Cisco switch trunk portjára (native vlan = 50) beérkezik egy címkézetlen (untagged) Ethernet keret, melyik VLAN-hoz rendeli a switch?",
            ["VLAN 1-hez", "Eldobja a keretet", "VLAN 50-hez", "Minden VLAN-ra kiküldi"],
            2, "A címkézetlenül érkező kereteket a trunk port automatikusan a saját natív VLAN-jába (itt VLAN 50) sorolja.",
        ),

        # --- IPv6 SLAAC, STATELESS, STATEFUL DHCPv6 (14 feladat) ---
        _mk(
            "ccna1_v6_1", "11", "ipv6", "Alap", "IPv6 routing engedélyezése",
            "Melyik parancsot KELL kiadni a routeren, mielőtt SLAAC-ot vagy DHCPv6-ot osztana az interfészein?",
            ["ipv6 enable global", "ipv6 unicast-routing", "ip routing ipv6", "ipv6 dhcp enable"],
            1, "Globális módban az 'ipv6 unicast-routing' teszi képessé a routert RA (Router Advertisement) üzenetek küldésére és IPv6 routingra.",
            cli="Router(config)# ___",
        ),
        _mk(
            "ccna1_v6_2", "11", "ipv6", "Alap", "SLAAC működése",
            "Hogyan kap címet és alapértelmezett átjárót egy kliens tiszta SLAAC (Stateless Address Autoconfiguration) esetén?",
            [
                "Kizárólag manuális begépeléssel",
                "A router RA üzenetéből kapott hálózati prefixet saját interfész-azonosítóval egészíti ki (DHCPv6 szerver nélkül)",
                "Egy IPv4 DHCP szerver fordítja át",
                "Csak a DNS-től kér címet",
            ],
            1, "SLAAC esetén a router RA üzenete (M=0, O=0) adja a prefixet és átjárót, a kliens maga képezi a 64 bites host részt.",
        ),
        _mk(
            "ccna1_v6_3", "11", "ipv6", "Közepes", "SLAAC – RA jelzőbitek",
            "Milyen értékűek az RA (Router Advertisement) üzenet M és O jelzőbitjei tiszta SLAAC módban?",
            ["M = 0, O = 0", "M = 0, O = 1", "M = 1, O = 0", "M = 1, O = 1"],
            0, "SLAAC módban az M (Managed) és az O (Other Config) flag egyaránt 0.",
        ),
        _mk(
            "ccna1_v6_4", "11", "ipv6", "Közepes", "Stateless DHCPv6 beállítása",
            "SLAAC-cal kapjon IPv6 címet a kliens, de a DNS szerver címét kérje el egy DHCPv6 szervertől (Stateless DHCPv6). Melyik interfészparancs kell?",
            [
                "ipv6 nd managed-config-flag",
                "ipv6 nd other-config-flag",
                "ipv6 nd slaac-only",
                "ipv6 address dhcp",
            ],
            1, "A 'ipv6 nd other-config-flag' beállítja az O=1 (M=0) bitet, ez jelzi a Stateless DHCPv6-ot.",
            cli="Router(config-if)# ipv6 address 2001:db8:1::1/64\nRouter(config-if)# ___",
        ),
        _mk(
            "ccna1_v6_5", "11", "ipv6", "Közepes", "Stateful DHCPv6 beállítása",
            "A kliens MINDENT (az IPv6 címét és a DNS-t is) kizárólag a DHCPv6 szervertől kapja (Stateful DHCPv6). Melyik interfészparancs kell?",
            [
                "ipv6 nd other-config-flag",
                "ipv6 nd managed-config-flag",
                "ipv6 nd ra suppress",
                "ipv6 address autoconfig",
            ],
            1, "Az 'ipv6 nd managed-config-flag' állítja az M=1 bitet (Stateful DHCPv6).",
            cli="Router(config-if)# ipv6 address 2001:db8:2::1/64\nRouter(config-if)# ___",
        ),
        _mk(
            "ccna1_v6_6", "11", "ipv6", "Közepes", "DHCPv6 Pool – Stateless vs Stateful",
            "Stateful DHCPv6 poolban milyen parancs osztja ki a teljes IPv6 címek tartományát (ami Stateless poolban NINCS)?",
            [
                "address prefix 2001:db8:2::/64",
                "network 2001:db8:2::/64",
                "dns-server 2001:db8:2::10",
                "domain-name iskola.hu",
            ],
            0, "Stateful DHCPv6 poolban kötelező az 'address prefix <prefix>', míg Statelessnél csak 'dns-server' és 'domain-name' van!",
            cli="Router(config)# ipv6 dhcp pool LAN_STATEFUL\nRouter(config-dhcpv6)# ___",
        ),
        _mk(
            "ccna1_v6_7", "11", "ipv6", "Közepes", "DHCPv6 pool hozzárendelése interfészhez",
            "Létrehoztad az 'LAN_POOL' nevű DHCPv6 poolt. Hogyan aktiválod a G0/0/1 interfészen?",
            [
                "ipv6 dhcp server LAN_POOL",
                "ipv6 pool LAN_POOL",
                "ip helper-address LAN_POOL",
                "ipv6 address pool LAN_POOL",
            ],
            0, "Az adott router-interfész al-módjában az 'ipv6 dhcp server LAN_POOL' kapcsolja össze a poolt az interfésszel.",
            cli="Router(config-if)# ___",
        ),
        _mk(
            "ccna1_v6_8", "11", "ipv6", "Alap", "IPv6 kliens oldal (Cisco router mint kliens)",
            "Ha egy Cisco router interfésze SLAAC-cal szeretne dinamikus IPv6 címet kapni egy másik routertől, mit írsz rá?",
            ["ipv6 address dhcp", "ipv6 address autoconfig", "ipv6 unicast-routing", "ipv6 enable static"],
            1, "Az 'ipv6 address autoconfig' engedélyezi a SLAAC automatikus címképzést az interfészen.",
            cli="Router(config-if)# ___",
        ),
        _mk(
            "ccna1_v6_9", "11", "ipv6", "Közepes", "IPv6 Stateful DHCPv6 kliens parancs",
            "Melyik paranccsal kér egy Cisco router interfésze Stateful DHCPv6 szervertől IPv6 címet?",
            ["ipv6 address autoconfig", "ipv6 address dhcp", "ip address dhcp", "ipv6 nd managed-config-flag"],
            1, "Kliens oldalon Stateful DHCPv6-hoz az 'ipv6 address dhcp' parancs kell.",
            cli="Router(config-if)# ___",
        ),
        _mk(
            "ccna1_v6_10", "11", "ipv6", "Alap", "IPv6 Link-Local tartomány",
            "Mivel kezdődik minden IPv6 Link-Local (helyi kapcsolati) cím?",
            ["2001::/16", "FE80::/10", "FF02::/16", "::1/128"],
            1, "A Link-Local címek tartománya FE80::/10 (általában fe80::-val kezdődnek), és nem irányíthatók ki a hálózatból.",
        ),
        _mk(
            "ccna1_v6_11", "11", "ipv6", "Haladó", "IPv6 üzenetek – RS és RA",
            "Milyen üzenettel kér az IPv6 kliens azonnal konfigurációs információt a helyi routertől (várakozás nélkül)?",
            ["ARP Request", "RS (Router Solicitation – ICMPv6 133)", "DHCPDISCOVER", "RA (Router Advertisement – ICMPv6 134)"],
            1, "A kliens RS (Router Solicitation) üzenetet küld a FF02::2 all-routers címre, amire a router RA üzenettel felel.",
        ),
        _mk(
            "ccna1_v6_12", "11", "ipv6", "Haladó", "DUID és DAD szerepe",
            "Mire szolgál a DAD (Duplicate Address Detection) az IPv6-ban, mielőtt a host használatba veszi a SLAAC-címet?",
            [
                "A DNS név gyorsítására",
                "Ellenőrzi, hogy nem használja-e már valaki más ugyanazt az IPv6 címet a linken",
                "Titkosítja a MAC-címet",
                "Beállítja a natív VLAN-t",
            ],
            1, "A DAD Neighbor Solicitation üzenettel ellenőrzi az új cím egyediségét a hálózaton.",
        ),
    ]


def build_ccna2_tasks() -> list[dict[str, Any]]:
    """12. osztály: NetAcad CCNA 2 & Packet Tracer feladatok."""
    return [
        # --- HSRP (10 feladat) ---
        _mk(
            "ccna2_hsrp_1", "12", "hsrp", "Alap", "HSRP célja",
            "Mi a HSRP (Hot Standby Router Protocol) fő feladata a hálózaton?",
            [
                "Több fizikai kábel sávszélességének összevonása",
                "Alapértelmezett átjáró (First Hop) redundancia biztosítása két vagy több router között",
                "A switch hurkok megszüntetése",
                "Automatikus IPv6 prefix osztása",
            ],
            1, "A HSRP egy virtuális IP- és MAC-címet ad a végpontoknak, így ha az Active router kiesik, a Standby átveszi az átjáró szerepét.",
        ),
        _mk(
            "ccna2_hsrp_2", "12", "hsrp", "Alap", "HSRP virtuális IP beállítása",
            "Melyik paranccsal állítod be az R1 G0/0/1 interfészén a HSRP 1-es csoport virtuális átjáró IP-címét (192.168.10.1)?",
            [
                "hsrp 1 ip 192.168.10.1",
                "standby 1 ip 192.168.10.1",
                "vrrp 1 address 192.168.10.1",
                "ip virtual-gateway 192.168.10.1",
            ],
            1, "Cisco IOS-ben a HSRP konfiguráció kulcsszava a 'standby': 'standby 1 ip 192.168.10.1'.",
            cli="R1(config-if)# ___",
        ),
        _mk(
            "ccna2_hsrp_3", "12", "hsrp", "Alap", "HSRP Active választás – Prioritás",
            "Mi az alapértelmezett HSRP prioritás, és hogyan tudod elérni, hogy R1 biztosan az Active router legyen?",
            [
                "Alap: 100; R1-en nagyobb értéket adsz meg (pl. standby 1 priority 150)",
                "Alap: 100; R1-en kisebb értéket adsz meg (pl. standby 1 priority 50)",
                "Alap: 32768; a kisebb nyer",
                "Alap: 0; a nagyobb MAC-cím nyer",
            ],
            0, "HSRP-ben az alapértelmezett prioritás 100, és a MAGASABB prioritású router lesz az Active!",
        ),
        _mk(
            "ccna2_hsrp_4", "12", "hsrp", "Közepes", "HSRP Preempt szerepe",
            "R1 (priority 150) újraindulás után visszatér a hálózatra, de R2 (priority 100) addigra Active lett. Melyik parancs kell R1-re, hogy visszavegye az Active szerepet?",
            [
                "standby 1 takeback",
                "standby 1 preempt",
                "standby 1 force-active",
                "standby 1 priority auto",
            ],
            1, "A 'standby 1 preempt' engedélyezi, hogy a magasabb prioritású router visszavegye az Active szerepet.",
            cli="R1(config-if)# standby 1 priority 150\nR1(config-if)# ___",
        ),
        _mk(
            "ccna2_hsrp_5", "12", "hsrp", "Közepes", "HSRP Version 2",
            "Melyik parancs aktiválja a HSRP v2-t (amely már támogatja az IPv6-ot és 0–4095 csoportot)?",
            ["standby v2", "standby version 2", "hsrp version 2", "standby mode v2"],
            1, "Interfész módban: 'standby version 2' (mindkét routeren egyeznie kell!).",
            cli="R1(config-if)# ___",
        ),
        _mk(
            "ccna2_hsrp_6", "12", "hsrp", "Közepes", "HSRP ellenőrzése",
            "Melyik parancs mutatja tömören a HSRP csoportot, az Active/Standby állapotot és a virtuális IP-t?",
            ["show standby brief", "show hsrp status", "show ip route standby", "show gateway redundancy"],
            0, "A 'show standby brief' gyorsan összefoglalja az Active, Standby, Priority és Virtuális IP értékeket.",
            cli="R1# ___",
        ),
        _mk(
            "ccna2_hsrp_7", "12", "hsrp", "Haladó", "HSRP v1 virtuális MAC-cím",
            "Hogyan néz ki az 1-es csoport (01 hex) virtuális MAC-címe HSRP version 1 esetén?",
            ["0000.0c07.ac01", "0000.0c9f.f001", "0100.5e00.0002", "0007.b400.0101"],
            0, "HSRP v1 virtuális MAC: 0000.0c07.acXX (XX = csoport hexában). HSRP v2: 0000.0c9f.fXXX.",
        ),
        _mk(
            "ccna2_hsrp_8", "12", "hsrp", "Közepes", "Kliens alapértelmezett átjárója HSRP-ben",
            "R1 interfész IP: 10.1.1.2, R2 interfész IP: 10.1.1.3, HSRP virtuális IP: 10.1.1.1. Mit állítasz be a PC-k Default Gateway mezőjébe?",
            ["10.1.1.2-t", "10.1.1.3-at", "10.1.1.1-et (a HSRP virtuális IP-t)", "Mindkét fizikai IP-t"],
            2, "A végállomások mindig a közös HSRP virtuális IP-címet (10.1.1.1) használják alapértelmezett átjáróként.",
        ),

        # --- ETHERCHANNEL (10 feladat) ---
        _mk(
            "ccna2_ec_1", "12", "etherchannel", "Alap", "LACP EtherChannel beállítása",
            "S1 és S2 között LACP-s EtherChannelt készítesz az Fa0/1–2 portokon (mindkét oldal aktívan kezdeményezzen). Melyik parancs kell?",
            [
                "channel-group 1 mode desirable",
                "channel-group 1 mode active",
                "channel-group 1 mode on",
                "etherchannel 1 lacp auto",
            ],
            1, "Az IEEE 802.3ad LACP módjai az 'active' és 'passive'. A 'desirable/auto' a PAgP módja!",
            cli="Switch(config)# interface range fa0/1 - 2\nSwitch(config-if-range)# ___",
        ),
        _mk(
            "ccna2_ec_2", "12", "etherchannel", "Közepes", "EtherChannel összeállási kompatibilitás",
            "Melyik LACP/PAgP párosítás fog SIKERESEN összeállni EtherChannel-lé?",
            [
                "S1: passive  ↔  S2: passive",
                "S1: active   ↔  S2: passive",
                "S1: active   ↔  S2: desirable",
                "S1: auto     ↔  S2: auto",
            ],
            1, "LACP-nál legalább az egyik oldalnak 'active'-nak kell lennie (active+passive OK). Passive+passive és auto+auto NEM áll össze, és LACP nem keverhető PAgP-vel!",
        ),
        _mk(
            "ccna2_ec_3", "12", "etherchannel", "Közepes", "Port-Channel interfész konfigurálása",
            "Miután létrehoztad a 'channel-group 1' köteget, hol érdemes beállítani a trönköt és a natív VLAN-t?",
            [
                "Csak a fizikai Fa0/1 porton",
                "A logikai 'interface port-channel 1' interfészen",
                "A vlan.dat fájlban",
                "A konzol porton",
            ],
            1, "A logikai tulajdonságokat (trunk, allowed vlan, native vlan) mindig az 'interface port-channel <szám>' felületen állítjuk be, hogy szinkronban maradjanak.",
            cli="Switch(config)# ___",
        ),
        _mk(
            "ccna2_ec_4", "12", "etherchannel", "Közepes", "EtherChannel fizikai feltételei",
            "Melyik állítás IGAZ a kötegbe (EtherChannel) fogott fizikai portokra?",
            [
                "Különböző sebességűek is lehetnek (pl. 100 Mbps + 1 Gbps)",
                "Megegyező sebességgel, duplexszel és azonos VLAN/trunk beállítással kell rendelkezniük",
                "Az egyik lehet access, a másik trunk módban",
                "Csak Layer 3 router portok köthetők össze",
            ],
            1, "A tagportoknak azonos sebességűnek, duplexűnek, és azonos access/trunk + natív/engedélyezett VLAN beállításúnak kell lenniük.",
        ),
        _mk(
            "ccna2_ec_5", "12", "etherchannel", "Alap", "EtherChannel ellenőrzése",
            "Melyik paranccsal nézed meg gyorsan, hogy a Port-Channel 1 felállt-e ('SU') és mely fizikai portok vannak benne ('P')?",
            ["show etherchannel summary", "show vlan etherchannel", "show spanning-tree port-channel", "show cdp channel"],
            0, "A 'show etherchannel summary' mutatja a Port-Channel állapotát (SU = Layer 2 In Use) és a tagportokat (P = Bundled).",
            cli="Switch# ___",
        ),
        _mk(
            "ccna2_ec_6", "12", "etherchannel", "Közepes", "PAgP vs LACP",
            "Melyik protokoll a nyílt IEEE 802.3ad szabvány, és melyik a Cisco sajátja?",
            [
                "LACP = nyílt szabvány (802.3ad), PAgP = Cisco saját",
                "PAgP = nyílt szabvány, LACP = Cisco saját",
                "Mindkettő Cisco-exkluzív",
                "Mindkettő az RSTP része",
            ],
            0, "Az LACP (Link Aggregation Control Protocol) az IEEE 802.3ad nyílt szabvány, a PAgP pedig Cisco-proprietáris.",
        ),
        _mk(
            "ccna2_ec_7", "12", "etherchannel", "Haladó", "EtherChannel + STP viszonya",
            "Hogyan látja az STP (Spanning Tree) a 4 darab kábelt összefogó Port-Channel 1 interfészt?",
            [
                "4 különálló portként, így 3-at leblokkol belőle",
                "Egyetlen logikai interfészként, így mind a 4 kábel egyszerre továbbít forgalmat",
                "Automatikusan letiltja az összes tagportot",
                "Csak páratlan VLAN-okon engedi át a forgalmat",
            ],
            1, "Az STP az EtherChannelt egyetlen logikai linkként kezeli, így nincs hurok és összeadódik a sávszélesség + terhelésmegosztás.",
        ),
        _mk(
            "ccna2_ec_8", "12", "etherchannel", "Haladó", "Statikus 'mode on' veszélye",
            "Mi történik, ha S1-en 'channel-group 1 mode on' van, de S2-n 'mode active' (LACP)?",
            [
                "A két oldal sikeresen összekapcsolódik",
                "NEM áll össze EtherChannel (a 'mode on' nem küld LACP/PAgP egyeztetést!)",
                "Automatikusan átvált PAgP-re",
                "Duplájára nő a sebesség",
            ],
            1, "A 'mode on' sem LACP, sem PAgP csomagokat nem küld, ezért csak másik 'mode on' oldallal áll össze!",
        ),

        # --- VLAN, TRUNK, DTP, ROAS, NATÍV VLAN (CCNA2 – 10 feladat) ---
        _mk(
            "ccna2_vlan_1", "12", "roas_trunk", "Alap", "Router-on-a-Stick alinterfész",
            "A router G0/0/1 portján a 20-as VLAN-t akarod forgalomirányítani (IP: 192.168.20.1/24). Mi a kötelező parancs az alinterfészen az IP-cím ELŐTT?",
            [
                "switchport access vlan 20",
                "encapsulation dot1Q 20",
                "vlan trunk 20",
                "no switchport",
            ],
            1, "Alinterfészen ('interface g0/0/1.20') az 'encapsulation dot1Q 20' kell először, különben a router nem fogadja el az IP-címet!",
            cli="R1(config)# interface g0/0/1.20\nR1(config-subif)# ___",
        ),
        _mk(
            "ccna2_vlan_2", "12", "roas_trunk", "Közepes", "Router-on-a-Stick – Natív VLAN",
            "Hogyan állítod be a Router-on-a-Stick alinterfészén (G0/0/1.99) a 99-es VLAN-t natív VLAN-ként?",
            [
                "encapsulation dot1Q 99 native",
                "switchport trunk native vlan 99",
                "ipv6 nd native vlan 99",
                "native-vlan 99",
            ],
            0, "Router alinterfészen a 'native' kulcsszót írjuk a végére: 'encapsulation dot1Q 99 native'.",
            cli="R1(config-subif)# ___",
        ),
        _mk(
            "ccna2_vlan_3", "12", "roas_trunk", "Alap", "ROAS fizikai interfész felélesztése",
            "Minden alinterfészre adtál IP-t (G0/0/1.10, G0/0/1.20), mégsem működik a kapcsolat. Mit felejtenek el leggyakrabban Packet Tracerben?",
            [
                "A fizikai 'interface g0/0/1'-en kiadni a 'no shutdown' parancsot",
                "IP-címet adni a fizikai G0/0/1 interfésznek is",
                "Létrehozni a routeren a VLAN 1-et",
                "Bekapcsolni a CDP-t",
            ],
            0, "A router fizikai interfésze alapból administratively down állapotú: kötelező a 'no shutdown' rajta!",
        ),
        _mk(
            "ccna2_vlan_4", "12", "roas_trunk", "Közepes", "DTP kikapcsolása trönkön",
            "Biztonsági okból le akarod tiltani a DTP keretek küldését egy manuálisan beállított trunk porton. Melyik parancs kell?",
            [
                "switchport mode dynamic auto",
                "switchport nonegotiate",
                "no spanning-tree dtp",
                "switchport trunk disable dtp",
            ],
            1, "A 'switchport nonegotiate' letiltja a DTP (Dynamic Trunking Protocol) egyeztetést a porton.",
            cli="Switch(config-if)# switchport mode trunk\nSwitch(config-if)# ___",
        ),
        _mk(
            "ccna2_vlan_5", "12", "roas_trunk", "Közepes", "DTP módok eredménye",
            "Mi lesz a link állapota, ha két összekötött switchporton mindkét oldalon 'switchport mode dynamic auto' van beállítva?",
            ["Trunk", "Access (nem lesz trunk)", "Err-disabled", "EtherChannel"],
            1, "Két 'dynamic auto' port csak várja a másik kezdeményezését, ezért Access módban maradnak!",
        ),
        _mk(
            "ccna2_vlan_6", "12", "roas_trunk", "Közepes", "Engedélyezett VLAN-ok korlátozása",
            "Hogyan engedélyezed a trunk porton CSAK a 10, 20 és 99-es VLAN-okat?",
            [
                "switchport access vlan 10,20,99",
                "switchport trunk allowed vlan 10,20,99",
                "vlan allow 10-20-99",
                "switchport trunk native vlan 10,20,99",
            ],
            1, "A 'switchport trunk allowed vlan 10,20,99' leszűkíti a trönkön átmenő VLAN-okat.",
            cli="Switch(config-if)# ___",
        ),
        _mk(
            "ccna2_vlan_7", "12", "roas_trunk", "Haladó", "Layer 3 Switch SVI routing",
            "Egy többrétegű (Layer 3) switchen beállítottad a VLAN 10 és VLAN 20 SVI IP-címeit, de mégsem irányít közöttük. Melyik parancs hiányzik?",
            ["ipv6 unicast-routing", "ip routing", "switchport mode trunk", "no shutdown"],
            1, "Layer 3 switchen az inter-VLAN forgalomirányításhoz globálisan engedélyezni kell az 'ip routing' parancsot!",
            cli="L3-Switch(config)# ___",
        ),
        _mk(
            "ccna2_vlan_8", "12", "native_vlan", "Közepes", "Natív VLAN trönk hibakeresés",
            "Egy ROAS hálózatban a 10-es és 20-as VLAN pingeli egymást, de a 99-es menedzsment VLAN nem. Mit ellenőrizz először?",
            [
                "Egyezik-e a router '.99' alinterfészén ('native' kulcsszó) és a switch trönkjén ('native vlan 99') a natív VLAN beállítás",
                "Van-e minden PC-n EtherChannel",
                "Működik-e a HSRP v2",
                "Ki van-e kapcsolva az STP",
            ],
            0, "Ha a switch 99-es VLAN-ja címkézetlen (native), de a routeren lemaradt a 'native' szó (vagy fordítva), a 99-es VLAN forgalma elakad!",
        ),

        # --- STP / RSTP (10 feladat) ---
        _mk(
            "ccna2_stp_1", "12", "stp", "Alap", "STP Root Bridge választás",
            "Mi alapján választják ki a switchek a gyökérhidat (Root Bridge) STP-ben?",
            [
                "A legmagasabb IP-cím alapján",
                "A legalacsonyabb Bridge ID (Priority + MAC-cím) alapján",
                "A legtöbb porttal rendelkező switch lesz a Root",
                "A legmagasabb Bridge ID alapján",
            ],
            1, "Mindig a LEGALACSONYABB Bridge ID-jú switch válik Root Bridge-dzsé.",
        ),
        _mk(
            "ccna2_stp_2", "12", "stp", "Alap", "Alapértelmezett STP prioritás",
            "Mi a Cisco switchek alapértelmezett STP prioritása a VLAN 10 esetén (kiterjesztett rendszer-ID-val)?",
            ["100", "4096", "32778 (32768 + 10)", "65535"],
            2, "Az alapértelmezett bridge priority 32768, amihez hozzáadódik a VLAN ID (32768 + 10 = 32778).",
        ),
        _mk(
            "ccna2_stp_3", "12", "stp", "Közepes", "Root Bridge kijelölése parancsokkal",
            "Melyik két módon tudod S1-et kijelölni Root Bridge-nek a 10-es VLAN-ban?",
            [
                "'spanning-tree vlan 10 root primary' vagy 'spanning-tree vlan 10 priority 4096'",
                "'spanning-tree root enable' vagy 'priority 100'",
                "'stp mode root' vagy 'vlan 10 root'",
                "'switchport root primary'",
            ],
            0, "A 'root primary' makróval vagy alacsony (4096-tal osztható, pl. 0, 4096, 8192) prioritás megadásával.",
            cli="S1(config)# ___",
        ),
        _mk(
            "ccna2_stp_4", "12", "stp", "Közepes", "PortFast használata",
            "Milyen portokon szabad bekapcsolni a 'spanning-tree portfast' funkciót, és miért?",
            [
                "Switchek közötti trönkökön, hogy gyorsabban legyen hurok",
                "Csak végállomások (PC, szerver, nyomtató) felé néző access portokon, hogy rögtön Forwarding állapotba lépjenek",
                "Routerek közötti soros vonalakon",
                "EtherChannel portokon",
            ],
            1, "A PortFast kihagyja a Listening/Learning várakozást a végponti access portokon — soha ne kapcsold be másik switch felé!",
            cli="S1(config-if)# switchport mode access\nS1(config-if)# ___",
        ),
        _mk(
            "ccna2_stp_5", "12", "stp", "Közepes", "BPDU Guard szerepe",
            "Mit csinál a 'spanning-tree bpduguard enable', ha egy PortFast access portra véletlenül egy másik switchet dugnak be (BPDU érkezik)?",
            [
                "Root porttá alakítja a portot",
                "Azonnal 'err-disabled' állapotba teszi (lekapcsolja) a portot a hurok megelőzésére",
                "Törli a VLAN 1-et",
                "Újraindítja a switchet",
            ],
            1, "A BPDU Guard err-disabled állapotba helyezi a portot, ha váratlan BPDU érkezik rá.",
            cli="S1(config-if)# ___",
        ),
        _mk(
            "ccna2_stp_6", "12", "stp", "Közepes", "RSTP engedélyezése",
            "Melyik paranccsal állítod át a Cisco switchet gyors konvergenciájú Rapid PVST+ módra?",
            ["spanning-tree mode rstp", "spanning-tree mode rapid-pvst", "stp fast-converge", "spanning-tree version 2"],
            1, "Cisco IOS-ben a Rapid Spanning Tree parancsa: 'spanning-tree mode rapid-pvst'.",
            cli="S1(config)# ___",
        ),
        _mk(
            "ccna2_stp_7", "12", "stp", "Haladó", "STP Root Port választás",
            "Egy nem-root switch több úton is eléri a Root Bridge-et. Melyik portja lesz a Root Port?",
            [
                "Mindig a legmagasabb sorszámú interfész",
                "Amelyiken a legkisebb az összesített útvonalköltség (Root Path Cost) a Root Bridge felé",
                "Amelyiken nincs kábel",
                "A legnagyobb költségű port",
            ],
            1, "Minden nem-root switch pontosan egy Root Portot választ: a legkisebb Root Path Cost alapján (egyenlőségnél kisebb küldő BID, majd kisebb Port ID dönt).",
        ),
        _mk(
            "ccna2_stp_8", "12", "stp", "Haladó", "RSTP portállapotok",
            "Melyik a 3 portállapot a Rapid STP-ben (802.1w)?",
            [
                "Blocking, Listening, Learning, Forwarding, Disabled",
                "Discarding, Learning, Forwarding",
                "Active, Standby, Listen",
                "Down, Up, Forwarding",
            ],
            1, "Az RSTP összevonta a Disabled, Blocking és Listening állapotokat: már csak Discarding, Learning és Forwarding van.",
        ),

        # --- STATIKUS FORGALOMIRÁNYÍTÁS & IPv6 CCNA2 (12 feladat) ---
        _mk(
            "ccna2_sr_1", "12", "static_route", "Alap", "IPv4 statikus útvonal",
            "R1-ről el akarod érni a 192.168.50.0/24 hálózatot a 10.0.0.2 következő ugráson (next-hop) keresztül. Mi a helyes parancs?",
            [
                "ip route 192.168.50.0 255.255.255.0 10.0.0.2",
                "ip route 10.0.0.2 255.255.255.0 192.168.50.0",
                "route add 192.168.50.0/24 10.0.0.2",
                "ip default-gateway 192.168.50.0",
            ],
            0, "Szintaxis: 'ip route <célhálózat> <alhálózati_maszk> <next-hop_IP vagy kimeneti_interfész>'.",
            cli="R1(config)# ___",
        ),
        _mk(
            "ccna2_sr_2", "12", "static_route", "Alap", "IPv4 alapértelmezett útvonal",
            "Melyik parancs állít be IPv4 alapértelmezett statikus útvonalat (Default Static Route) az S0/1/0 kimeneti interfész felé?",
            [
                "ip route 255.255.255.255 0.0.0.0 s0/1/0",
                "ip route 0.0.0.0 0.0.0.0 s0/1/0",
                "ip default-network s0/1/0",
                "ip route any any s0/1/0",
            ],
            1, "Az alapértelmezett útvonal (Gateway of Last Resort) 'ip route 0.0.0.0 0.0.0.0 <next-hop | interfész>'.",
            cli="R1(config)# ___",
        ),
        _mk(
            "ccna2_sr_3", "12", "static_route", "Közepes", "Adminisztratív távolság (AD)",
            "Mennyi az alapértelmezett Adminisztratív Távolsága (AD) egy statikus útvonalnak Cisco routeren?",
            ["0", "1", "90", "110"],
            1, "AD értékek: Közvetlenül kapcsolódó (Connected) = 0, Statikus = 1, OSPF = 110.",
        ),
        _mk(
            "ccna2_sr_4", "12", "static_route", "Közepes", "Floating Static Route (Tartalék útvonal)",
            "Van egy fő statikus (vagy OSPF AD=110) útvonalad. Hogyan készítesz egy CSAK hiba esetén aktiválódó tartalék (floating) statikus útvonalat?",
            [
                "Megadod a parancs végén az 'enable' szót",
                "A fő útvonalénál NAGYOBB adminisztratív távolságot írsz a parancs végére (pl. 5 vagy 200)",
                "0-s maszkot használsz",
                "A kimeneti interfészt shutdown-olod",
            ],
            1, "A floating static route nagyobb AD értéket kap a végén (pl. 'ip route 0.0.0.0 0.0.0.0 10.0.0.6 5'), így csak a fő útvonal kiesésekor kerül a táblába.",
            cli="R1(config)# ip route 172.16.1.0 255.255.255.0 10.0.0.2\nR1(config)# ip route 172.16.1.0 255.255.255.0 10.0.0.6 5",
        ),
        _mk(
            "ccna2_sr_5", "12", "static_route", "Alap", "IPv6 statikus útvonal",
            "Hogyan veszel fel statikus útvonalat a 2001:db8:acad:2::/64 hálózatra a 2001:db8:acad:12::2 next-hop felé?",
            [
                "ip route 2001:db8:acad:2::/64 2001:db8:acad:12::2",
                "ipv6 route 2001:db8:acad:2::/64 2001:db8:acad:12::2",
                "ipv6 route 2001:db8:acad:2:: 64 2001:db8:acad:12::2",
                "ipv6 static 2001:db8:acad:2::/64",
            ],
            1, "IPv6 statikus útvonal szintaxisa: 'ipv6 route <prefix/hossz> <next-hop | interfész>'.",
            cli="R1(config)# ___",
        ),
        _mk(
            "ccna2_sr_6", "12", "static_route", "Közepes", "IPv6 alapértelmezett útvonal",
            "Melyik parancs az IPv6 alapértelmezett statikus útvonal (Default Route) R1-en a 2001:db8:1::2 felé?",
            [
                "ipv6 route 0.0.0.0/0 2001:db8:1::2",
                "ipv6 route ::/0 2001:db8:1::2",
                "ipv6 default-route 2001:db8:1::2",
                "ipv6 route FFFF::/128 2001:db8:1::2",
            ],
            1, "IPv6-ban a minden címet lefedő alapértelmezett prefix a '::/0'.",
            cli="R1(config)# ___",
        ),
        _mk(
            "ccna2_sr_7", "12", "static_route", "Haladó", "IPv6 Link-Local next-hop útvonal",
            "Ha IPv6 statikus útvonalnál a következő ugrás egy Link-Local cím (pl. fe80::2), miért NEM elég önmagában megadni, és mi kell még hozzá?",
            [
                "Nem egyedi a hálózaton túl, ezért kötelező megadni mellé a kimeneti interfészt is (pl. s0/1/0 fe80::2)",
                "A jelszót is meg kell adni",
                "Előtte le kell tiltani az ipv6 unicast-routingot",
                "Csak /128 maszkkal működik",
            ],
            0, "Mivel az fe80:: címek minden linken ismétlődhetnek, 'fully specified' útvonal kell: kimeneti interfész + link-local cím!",
            cli="R1(config)# ipv6 route 2001:db8:acad:3::/64 g0/0/0 fe80::2",
        ),
        _mk(
            "ccna2_sr_8", "12", "static_route", "Közepes", "Host útvonal (Host Route)",
            "Milyen maszk jelöl egyetlen konkrét IPv4 célállomást (Host Route) a routing táblában?",
            ["255.255.255.0 (/24)", "255.255.255.252 (/30)", "255.255.255.255 (/32)", "0.0.0.0 (/0)"],
            2, "A /32 (255.255.255.255) maszk pontosan egyetlen IPv4 hostra mutat (IPv6-nál /128).",
        ),
        _mk(
            "ccna2_sr_9", "12", "static_route", "Közepes", "Longest Prefix Match szabály",
            "A router táblájában egyszerre van egy /16, egy /24 és egy /26 illeszkedő útvonal a cél IP-re. Melyiket választja a router?",
            [
                "A /16-ot, mert az a legnagyobb hálózat",
                "A /26-ot, mert a leghosszabb maszk (Longest Prefix Match) a legpontosabb",
                "Véletlenszerűen választ",
                "Mindig a legkisebb hálózati számút",
            ],
            1, "Forgalomirányításkor mindig a leghosszabb illeszkedő előtag (/26 > /24 > /16) győz.",
        ),
        _mk(
            "ccna2_sr_10", "12", "ipv6", "Haladó", "IPv6 DHCPv6 Relay Agent (CCNA2)",
            "A DHCPv6 szerver egy másik hálózaton van (2001:db8:acad:2::10). Mit állítasz be a kliensek felé néző router-interfészen?",
            [
                "ip helper-address 2001:db8:acad:2::10",
                "ipv6 dhcp relay destination 2001:db8:acad:2::10",
                "ipv6 nd other-config-flag 2001:db8:acad:2::10",
                "ipv6 dhcp server relay",
            ],
            1, "IPv6-ban az 'ipv6 dhcp relay destination <szerver_ipv6>' továbbítja a DHCPv6 kéréseket (IPv4-ben ez az ip helper-address).",
            cli="R1(config-if)# ___",
        ),
    ]


CCNA1_TASKS: list[dict[str, Any]] = build_ccna1_tasks()
CCNA2_TASKS: list[dict[str, Any]] = build_ccna2_tasks()
