(() => {
  const $ = (id) => document.getElementById(id);

  const GRADE_META = {
    "9": {
      label: "9. osztály",
      short: "9. osztály - Váltás",
      badge: "9. osztály",
    },
    "11": {
      label: "11. osztály",
      short: "11. osztály - Váltás",
      badge: "11. osztály",
    },
    "12": {
      label: "12. osztály",
      short: "12. osztály - Váltás",
      badge: "12. osztály",
    },
  };

  const GUIDES = {
    overview: {
      title: "Útmutató - Mi mire való és Mit kell csinálni?",
      guide:
        `<div class="help-grid">` +
        `<div class="help-sec full"><h4>A portál lényege</h4>` +
        `Minden játékban a mozgás és az akciók mellett a <b>fontos lépések (sakklépés, kapunyitás, láda, fegyver-/eszközfejlesztés, toronyépítés)</b> feladatok megoldásához vannak kötve. Ha elrontasz egy feladatot, újat kapsz, és sorozatos hibáknál egyre nagyobb büntetést kapsz.</div>` +
        `<div class="help-sec"><h4>Sakk-Párbaj</h4>Minden lépés előtt feladatot kell megoldani. Hiba esetén az ellenfél sorozatban <b>+1, +2, majd +3 bónusz lépést</b> kap!</div>` +
        `<div class="help-sec"><h4>Hócsata Aréna (3D Osztott)</h4>Osztott képernyős 3D párbaj (kettesben mindketten saját 3D nézetben!) 5 pályán, 6 fegyverrel. A zárt kapuk és bónuszládák feladattal nyithatók ki.</div>` +
        `<div class="help-sec"><h4>Téli Akadálypálya (3D)</h4>6 szint + Főellenség (2400 HP) valódi 3D nézetben. Ugrálj át a lézereken/láván, lődd le a drónokat, nyiss ládákat és szintkapukat feladattal.</div>` +
        `<div class="help-sec"><h4>Hótakarító Szimulátor (3D)</h4>3D téli terepen szedd fel a havat kis lapáttal, add el a bázison, fejleszd az eszközeidet, épületeidet és robotjaidat az Északi Koronáig!</div>` +
        `<div class="help-sec"><h4>Hóvár Védelem</h4>Építs és fejlessz 5-féle védőtornyot feladattal az ösvény melletti <b>+</b> körökre, és állíts meg 20 támadó hullámot!</div>` +
        `<div class="help-sec"><h4>Négy a Sorban</h4>7x6-os táblán minden korong ledobásához feladat megoldása kell; aki 4-et kirak sorba vagy átlóba, nyer!</div>` +
        `<div class="help-sec"><h4>Téli Páros Kaland (3D)</h4>Ketten egy gépen kooperatív logikai pályák: nyomólapok, ládák, liftek és terminálok 5 szinten át.</div>` +
        `<div class="help-sec"><h4>Téli Foci Aréna (3D)</h4>3D focipálya feladatért kapható 6-féle szuperképességgel (turbó, szuper lövés, jégkapufal, mágnes, fagyasztás, óriás).</div>` +
        `<div class="help-sec"><h4>F1 3D Nagydíj</h4>3D Forma-1 verseny beállítható körszámmal, kötelező boxkiállással (kerékcsere, tankolás, javítás) és versenyről versenyre fejleszthető autóval!</div>` +
        `<div class="help-sec"><h4>Ki Nevet a Végén</h4>Online szobakódos játék (max 4 fő vagy botok): minden dobás után feladatot kell megoldani a bábu mozgatásához!</div>` +
        `<div class="help-sec"><h4>A Tojásgyár</h4>Automatizált tyúkfarm és gyárszalag: gyűjtsd a tojásokat, építs mosót, bélyegzőt, aranyozót, mókust és automata kamiont feladattal!</div>` +
        `<div class="help-sec"><h4>3D Automatizált Gyárváros</h4>Építs 3D futószalag-hálózatot, fúrókat, kohókat, elosztókat és 2 bemenetes összeszerelőket komplex gyártási láncokkal a Rakéta kilövéséig!</div>` +
        `<div class="help-sec"><h4>3D Téli Város & Citadella</h4>Városépítő és túlélő stratégia: oszd be a lakosokat, fűtsd a kerületeket -55°C hóviharokban, kutass technológiát és építs 4 Citadellát!</div>` +
        `<div class="help-sec"><h4>Logisztika & Úthálózat Mester</h4>Építs kétsávos aszfaltutakat és hidakat, kösd össze a Bányákat -> Kohót -> Gépgyárat -> Export Terminált, láss el mindent MW energiával, és kattints a kamionokra az útvonalukhoz!</div>` +
        `<div class="help-sec"><h4>Téli Front: Birodalom & Hódítás</h4>Valós idejű területhódítás, tengeri kereskedelem, kikötők, erődök, légvédelem (SAM), atomfegyverek (MIRV) és szövetségek 8 birodalommal!</div>` +
        `<div class="help-sec"><h4>Gyakorló</h4>Időkorlát és büntetés nélküli gyakorlás a kiválasztott évfolyamon belül, azonnali magyarázattal és súgóval.</div>` +
        `</div>`,
    },
    chess: {
      title: "Sakk-Párbaj - Útmutató",
      guide:
        `<div class="help-grid">` +
        `<div class="help-sec"><h4>Mi a cél?</h4>Üsd le az ellenfél királyát <b>6x6-os</b> vagy <b>8x8-as</b> táblán (kettesben egy gépen, vagy a gép ellen)!</div>` +
        `<div class="help-sec"><h4>Mit kell csinálni?</h4>` +
        `<ul><li>Kattints a saját bábudra, majd a megengedett célmezőre.</li>` +
        `<li>Felugró feladat: ha <b>helyes</b>, a lépésed megtörténik.</li>` +
        `<li>A jobb oldali sávban látod a statisztikát, az órát és a lépésnaplót.</li></ul></div>` +
        `<div class="help-sec full"><h4>Büntetés hibás válasznál</h4>` +
        `A lépésed elmarad, és egymás utáni hibáknál az ellenfél egyre több lépéssel jöhet: <b>1. hiba: +1 bónusz lépés (2 összesen)</b>, <b>2. hiba: +2 bónusz (3 összesen)</b>, <b>3+ hiba: +3 bónusz (4 összesen)</b>!</div>` +
        `</div>`,
    },
    brawl: {
      title: "Hócsata Aréna - Útmutató",
      guide:
        `<div class="help-grid">` +
        `<div class="help-sec"><h4>Mi a cél és Mi mire való?</h4>` +
        `<ul><li>Érd el elsőként az <b>5 / 7 / 10 kiütést</b> az 5 téli 3D aréna egyikén! Kettesben <b>osztott 3D képernyőn</b> játszotok (balra P1, jobbra P2).</li>` +
        `<li><b>Zárt kapuk:</b> akadályozzák az utat, feladat megoldásával nyithatók ki.</li>` +
        `<li><b>Ajándékládák / Erőcsomópontok:</b> fagyasztó/pattanó/dupla lövedéket, fegyvererőt, életelszívást, pajzsot vagy teljes töltést adnak feladatért!</li>` +
        `<li><b>Villám körök:</b> gyorsítják a mozgást. <b>Ulti (Q / L):</b> 100%-nál elsüthető szuperképesség.</li></ul></div>` +
        `<div class="help-sec"><h4>Irányítás (1 gépen ketten, saját 3D nézetben)</h4>` +
        `<ul><li><b>1. Játékos (bal 3D kép):</b> <kbd>WASD</kbd> Mozog | <kbd>F</kbd> Lő | <kbd>E</kbd> Kapu/Láda nyitása | <kbd>Q</kbd> Ulti</li>` +
        `<li><b>2. Játékos (jobb 3D kép):</b> <kbd>Nyilak</kbd> Mozog | <kbd>Space</kbd>/<kbd>M</kbd> Lő | <kbd>Enter</kbd>/<kbd>K</kbd> Kapu/Láda | <kbd>L</kbd> Ulti</li></ul></div>` +
        `<div class="help-sec full"><h4>Büntetés hibás válasznál</h4>` +
        `<b>1. hiba:</b> -75 HP + 2s fagyás | <b>2. hiba:</b> -160 HP + 0 lőszer + 3.5s fagyás | <b>3+ hiba:</b> -280 HP + 0 lőszer + -1 erőkocka + 5s fagyás.</div>` +
        `</div>`,
    },
    obby: {
      title: "Téli Akadálypálya (3D) - Útmutató",
      guide:
        `<div class="help-grid">` +
        `<div class="help-sec"><h4>Mi a cél és Mi mire való?</h4>` +
        `<ul><li>Juss át mind a <b>6 szinten</b> 3D nézetben, és győzd le a végén a <b>2400 HP-s MEGA GRINCS-OHM BOSS</b>-t!</li>` +
        `<li><b>Kijárati kapuk:</b> minden pálya végén feladattal nyílnak.</li>` +
        `<li><b>Ajándékládák:</b> feladattal nyithatók (dupla lézer, +1 Élet és Pajzs, gyorsítás, gyógyítás).</li>` +
        `<li><b>Zászlók:</b> checkpointok (ha leesel, innen folytatod). <b>Pajzs (Q):</b> rövid sebezhetetlenség.</li></ul></div>` +
        `<div class="help-sec"><h4>3D Irányítás</h4>` +
        `<ul><li><kbd>A</kbd><kbd>D</kbd> / <kbd>Bal</kbd><kbd>Jobb</kbd> Mozgás | <kbd>W</kbd>/<kbd>Fel</kbd>/<kbd>Space</kbd> Dupla ugrás</li>` +
        `<li><kbd>F</kbd> / <kbd>K</kbd> Lövés (drónok és Boss ellen)</li>` +
        `<li><kbd>E</kbd> / <kbd>Enter</kbd> Kapu / Láda nyitása | <kbd>Q</kbd> Pajzs</li></ul></div>` +
        `<div class="help-sec full"><h4>Büntetés hibás válasznál</h4>` +
        `Kezdéskor <b>7 Életed</b> van. <b>1. hiba:</b> -1 Élet | <b>2. hiba:</b> -2 Élet | <b>3+ hiba:</b> -3 Élet + visszadobás a checkpointhoz!</div>` +
        `</div>`,
    },
    tycoon: {
      title: "Hótakarító Szimulátor (3D) - Útmutató",
      guide:
        `<div class="help-grid">` +
        `<div class="help-sec"><h4>Mit kell csinálni?</h4>` +
        `<ul><li><b>1. Szedj havat:</b> Mozogj a havas mezőkre! Vékony kis lapáttal kezdesz; a hó alatt rejtett kristályok, ajándékok (extra pénz) és forró kakaó (sebességturbó) is található!</li>` +
        `<li><b>2. Add el:</b> Ha megtelt a zsákod, állj a bázison a <b>HÓ ELADÁS</b> körre (később a <i>Teleport Drónnal</i> a <kbd>E</kbd> gombbal vagy automatikusan helyben elad, a <i>Hordozható Olvasztóval</i> pedig azonnal pénzzé válik!).</li>` +
        `<li><b>3. Fejlessz és Automatizálj:</b> A jobb oldali boltban minden fejlesztéshez egy feladat megoldása kell. Ha megveszed az <b>1 500 000 pénzes Északi Korona (Cél)</b> fejlesztést, eláll a hóesés; ezután takarítsd fel az összes maradék havat a pályáról a győzelemhez és az új kör indításához!</li></ul></div>` +
        `<div class="help-sec"><h4>Mi mire való a boltban?</h4>` +
        `<ul><li><b>10 Eszköz</b> (lapáttól a Kvantum Olvasztóig): nagyobb takarítási sugár és mélyebb hó eltakarítása.</li>` +
        `<li><b>8 Hózsák és 6 Csizma:</b> nagyobb teherbírás és gyorsabb mozgás.</li>` +
        `<li><b>4 Téli Kabát:</b> a távoli (4-8.) hideg zónákban véd a lassítás ellen.</li>` +
        `<li><b>3 Bázisépület (Lv.1-6):</b> <i>Kemence</i> (+eladási ár), <i>Kristály-Labor</i> (+kincs érték), <i>Robot-Torony</i> (+robot sebesség/sugár).</li>` +
        `<li><b>8 Zóna és 5 Robot:</b> egyre értékesebb hómezők és önállóan dolgozó takarítógépek.</li>` +
        `<li><b>Bónusz gomb (fent):</b> feladatért gyors pénz + 15 mp turbó.</li></ul></div>` +
        `<div class="help-sec full"><h4>3D Irányítás és Büntetések</h4>` +
        `Mozgás: <kbd>WASD</kbd> / <kbd>Nyilak</kbd> | 3D kamera forgatás: <b>Egérhúzás</b> vagy <kbd>Q</kbd><kbd>R</kbd> | Zoom: <b>Görgő</b> | Távoli eladás: <kbd>E</kbd><br>` +
        `<b>1. hiba:</b> -10% pénz + 3.5 mp fagyás | <b>2. hiba:</b> -20% pénz + felezett zsák + 6.5 mp fagyás | <b>3+ hiba:</b> -35% pénz + üres zsák + 7 mp bénulás + 8 mp robotleállás!</div>` +
        `</div>`,
    },
    td: {
      title: "Hóvár Védelem - Útmutató",
      guide:
        `<div class="help-grid">` +
        `<div class="help-sec"><h4>Mi a cél és Mit kell csinálni?</h4>` +
        `<ul><li>Védd meg a Hóvárat mind a <b>20 hullámtól</b> (15 Életed van)!</li>` +
        `<li>Kattints a pálya melletti <b>+ építőhelyekre</b>, válassz tornyot a jobb oldali menüből, és oldd meg a feladatot a megépítéséhez.</li>` +
        `<li>Meglévő toronyra kattintva <b>Lv.5-ig fejlesztheted</b>.</li>` +
        `<li>Fent a <b>Következő hullám</b> indítja a támadást, a <b>+Arany</b> gombbal pedig feladatért szerezhetsz aranyat.</li></ul></div>` +
        `<div class="help-sec"><h4>Az 5 toronytípus</h4>` +
        `<ul><li><b>Hógolyó Ágyú (65):</b> gyors, megbízható alap lövő.</li>` +
        `<li><b>Fagyasztó Fenyő (95):</b> lelassítja az ellenfeleket.</li>` +
        `<li><b>Tesla Tekercs (125):</b> több célpontra átugró villám.</li>` +
        `<li><b>Tűz-Ágyú (145):</b> nagy sebzés + páncél-olvasztás.</li>` +
        `<li><b>Ajándék Rakéta (185):</b> nagy távolság + területre robbanó sebzés.</li></ul></div>` +
        `<div class="help-sec full"><h4>Büntetés hibás válasznál</h4>` +
        `<b>1. hiba:</b> -30 Arany | <b>2. hiba:</b> -75 Arany és -1 Élet | <b>3+ hiba:</b> -140 Arany, -2 Élet és minden torony 3.5 mp-re lefagy!</div>` +
        `</div>`,
    },
    practice: {
      title: "Gyakorló - Útmutató",
      guide:
        `<div class="help-grid">` +
        `<div class="help-sec full"><h4>Mit kell csinálni?</h4>` +
        `Itt büntetés és időkorlát nélkül gyakorolhatsz a kiválasztott évfolyamon belül. Használd a <b>Súgó</b> gombot a tippekhez, ellenőrzés után pedig az <b>Új feladat</b> gombbal kérhetsz következő példát!</div>` +
        `</div>`,
    },
    connect4: {
      title: "Négy a Sorban - Útmutató",
      guide:
        `<div class="help-grid">` +
        `<div class="help-sec"><h4>Mi a cél?</h4>Rakj ki elsőként <b>4 azonos színű korongot</b> vízszintesen, függőlegesen vagy átlósan a 7x6-os kék táblán (kettesben egy gépen vagy Bot ellen)!</div>` +
        `<div class="help-sec"><h4>Mit kell csinálni?</h4>` +
        `<ul><li>Kattints egy oszlopra vagy nyomd meg az <kbd>1</kbd>-<kbd>7</kbd> gombok valamelyikét.</li>` +
        `<li>Felugró feladat: helyes válasznál a korong leesik a legalacsonyabb szabad helyre.</li></ul></div>` +
        `<div class="help-sec full"><h4>Büntetés hibás válasznál</h4>` +
        `A dobásod elmarad, és egymás utáni hibáknál az ellenfél sorozatban extra dobásokat kap: <b>1. hiba: +1 bónusz (2 összesen)</b>, <b>2. hiba: +2 bónusz (3 összesen)</b>, <b>3+ hiba: +3 bónusz (4 összesen)</b>!</div>` +
        `</div>`,
    },
    coop: {
      title: "Téli Páros Kaland (3D) - Útmutató",
      guide:
        `<div class="help-grid">` +
        `<div class="help-sec"><h4>Mi a cél és Mi mire való?</h4>` +
        `<ul><li>Jussatok át kettesben mind az <b>5 logikai pályán</b>! Csak akkor léptek tovább, ha <b>mindketten beálltok a megnyitott Páros Portálba</b>.</li>` +
        `<li><b>Nyomólapok és Tolható ládák:</b> amíg valaki (vagy egy láda) rááll, nyitva marad a hozzá kötött színes híd vagy lift. Elakadásnál nyomd meg a <kbd>R</kbd> gombot a ládák visszaállításához!</li>` +
        `<li><b>Terminálok:</b> oldjatok meg rajtuk feladatot a hidak végleges rögzítéséhez, a lézerkapuk kikapcsolásához és a Portál megnyitásához.</li></ul></div>` +
        `<div class="help-sec"><h4>Irányítás (1 gépen ketten)</h4>` +
        `<ul><li><b>1. Játékos (Kék):</b> <kbd>A</kbd><kbd>D</kbd> Mozog | <kbd>W</kbd> Ugrás | <kbd>E</kbd> Terminál</li>` +
        `<li><b>2. Játékos (Piros):</b> <kbd>Bal</kbd><kbd>Jobb</kbd> Mozog | <kbd>Fel</kbd> Ugrás | <kbd>Enter</kbd>/<kbd>K</kbd> Terminál</li></ul></div>` +
        `<div class="help-sec full"><h4>Büntetés hibás válasznál</h4>` +
        `Kezdéskor <b>8 közös szívetek</b> van. <b>1. hiba:</b> -1 szív | <b>2. hiba:</b> -2 szív és visszaesés a checkpointhoz | <b>3+ hiba:</b> -3 szív, ládák visszaállnak és 6 mp fagyasztás!</div>` +
        `</div>`,
    },
    soccer: {
      title: "Téli Foci Aréna (3D) - Útmutató",
      guide:
        `<div class="help-grid">` +
        `<div class="help-sec"><h4>Mi a cél és Szerezhető Szuperképességek</h4>` +
        `<ul><li>Szerezz elsőként <b>5 / 7 / 10 gólt</b> az ellenfél kapujába kettesben vagy Bot ellen!</li>` +
        `<li><b>Szuperképesség Terminálok:</b> a pálya szélén álló zöld termináloknál egy feladat megoldásával 1 véletlen szuperképességet kapsz: <i>Turbó Cipő</i>, <i>Szuper Lövés</i>, <i>Óriás Kapufal</i>, <i>Mágneses Labda</i>, <i>Fagyasztó Fuvallat</i> vagy <i>Óriás Méret</i>!</li></ul></div>` +
        `<div class="help-sec"><h4>Irányítás</h4>` +
        `<ul><li><b>Kék (P1):</b> <kbd>WASD</kbd> Mozog | <kbd>F</kbd> Lövés | <kbd>E</kbd> Terminál | <kbd>Q</kbd> Képesség</li>` +
        `<li><b>Piros (P2):</b> <kbd>Nyilak</kbd> Mozog | <kbd>Space</kbd>/<kbd>M</kbd> Lövés | <kbd>Enter</kbd>/<kbd>K</kbd> Terminál | <kbd>L</kbd> Képesség</li></ul></div>` +
        `<div class="help-sec full"><h4>Büntetés hibás válasznál</h4>` +
        `<b>1. hiba:</b> 3 mp fagyasztás | <b>2. hiba:</b> 4 mp fagyasztás + ellenfél Szuper Lövést kap | <b>3+ hiba:</b> +1 büntető gól az ellenfélnek és 5.5 mp fagyasztás!</div>` +
        `</div>`,
    },
    f1: {
      title: "F1 3D Nagydíj - Útmutató",
      guide:
        `<div class="help-grid">` +
        `<div class="help-sec"><h4>Mi a cél és Kötelező Boxkiállás</h4>` +
        `<ul><li>Érj célba elsőként a 6 fős 3D Forma-1 mezőnyben a beállított körszámon!</li>` +
        `<li><b>Kötelező Boxkiállás:</b> a cél-egyenes melletti külön 3D boxutca-úton (<kbd>B</kbd> gomb) versenyenként legalább 1-szer ki kell állnod! Futam közben csak <b>Kerékcserét</b>, <b>Tankolást</b> és <b>Javítást</b> végezhetsz (feladatért).</li>` +
        `<li><b>10 Pályás Versenynaptár és Garázs:</b> az ellenfelek futamról futamra gyorsulnak! A versenyek között a Garázsban költheted a díjpénzt (Cr) feladathoz kötött fejlesztésekre!</li></ul></div>` +
        `<div class="help-sec"><h4>Irányítás</h4>` +
        `<ul><li><kbd>W</kbd>/<kbd>Fel</kbd> Gáz | <kbd>S</kbd>/<kbd>Le</kbd> Fék/Tolatás | <kbd>A</kbd><kbd>D</kbd>/<kbd>Bal</kbd><kbd>Jobb</kbd> Kormányzás</li>` +
        `<li><kbd>Space</kbd> DRS Gyorsítás | <kbd>B</kbd> Boxutca be-/kihajtás (cél-egyenesben)</li></ul></div>` +
        `<div class="help-sec full"><h4>Büntetés hibás válasznál</h4>` +
        `A feladat bezáródik, újat kapsz legközelebb, és a garázs kreditedből levonunk <b>1. hiba: -12%</b>, <b>2. hiba: -22%</b>, <b>3+ hiba: -35%</b> Cr-t!</div>` +
        `</div>`,
    },
    ludo: {
      title: "Ki Nevet a Végén - Útmutató",
      guide:
        `<div class="help-grid">` +
        `<div class="help-sec"><h4>Csatlakozás (max 4 játékos)</h4>` +
        `<ul><li>Hozz létre egy szobát, és oszd meg az 5 karakteres <b>szobakódot</b> társaiddal — akár másik gépről/hálózatról is beléphetnek (max 4 fő)!</li>` +
        `<li>Ha kevesebben vagytok, a szobagazda a <b>+ Bot</b> gombbal gépi ellenfeleket is betehet.</li></ul></div>` +
        `<div class="help-sec"><h4>Szabályok és Feladatok</h4>` +
        `<ul><li>Kattints a <b>Kockadobás</b> gombra — <b>minden dobás után 1 feladatot</b> kell megoldani a lépéshez!</li>` +
        `<li><b>6-os dobással</b> tudsz kijönni a bázisról, és a 6-os (vagy ellenfél kiütése) bónusz dobást ér. A csillagos és kezdőmezők védettek.</li></ul></div>` +
        `<div class="help-sec full"><h4>Büntetés hibás válasznál</h4>` +
        `A dobott értéked elvész és a kör továbbmegy! Egymás után <b>3+ hibánál</b> az élen járó bábud 4 mezőt visszacsúszik (vagy visszakerül a bázisra).</div>` +
        `</div>`,
    },
    machinegg: {
      title: "A Tojásgyár - Útmutató",
      guide:
        `<div class="help-grid">` +
        `<div class="help-sec"><h4>Hogyan működik?</h4>` +
        `<ul><li><b>1. Etetés és Tyúkok:</b> töltsd az etetőt (kattints rá!), így a tyúkok tojnak. Ha megjelenik az égen egy <b>Repülő Tyúk</b>, kattints rá gyors pénzért + 2x turbóért!</li>` +
        `<li><b>2. Gyűjtés és Automatizálás:</b> eleinte kattints a tojásokra és a <b>Piac</b> pultra az eladáshoz. Később a <b>Futószalag</b>, a <b>Mókus Segítő</b> és a <b>Piac Kamion</b> mindent automatizál!</li>` +
        `<li><b>3. Gépsor a szalagon:</b> a <b>Tojásmosó</b>, a <b>Minőség-Bélyegző</b>, az <b>Aranyozó Kamra</b> és a <b>Dobozoló Robot</b> többszörösére növelik minden áthaladó tojás árát!</li></ul></div>` +
        `<div class="help-sec"><h4>Játékmódok</h4>` +
        `<ul><li><b>Normál:</b> érd el az 50 000 Ft-os nyugdíjcélt!</li>` +
        `<li><b>Speedrun:</b> gyors 25 000 Ft-os győzelem.</li>` +
        `<li><b>Végtelen Birodalom:</b> építs határtalan tojásgyárat!</li></ul></div>` +
        `<div class="help-sec full"><h4>Büntetés hibás válasznál</h4>` +
        `Minden gép és tyúk vásárlása feladathoz kötött. <b>1. hiba:</b> -10% pénz + 3 mp áramszünet | <b>2. hiba:</b> -20% pénz + üres etető + 5 mp áramszünet | <b>3+ hiba:</b> -30% pénz + felezett raktár + 7 mp áramszünet!</div>` +
        `</div>`,
    },
    factory: {
      title: "3D Automatizált Gyárváros - Útmutató",
      guide:
        `<div class="help-grid">` +
        `<div class="help-sec"><h4>Hogyan épül a 3D Gyár?</h4>` +
        `<ul><li><b>1. Első lépések:</b> Kattints az <b>ércekre</b> (Vas/Réz) vagy tegyél rájuk <b>Fúrót</b>, és irányítsd az <b>R</b> gombbal!</li>` +
        `<li><b>2. Szállítás & Feldolgozás:</b> Köss össze <b>Futószalaggal</b> minden fúrót egy <b>Kohóval</b>, majd onnan vagy a központi kék <b>Export Dokkba</b>, vagy 2-bemenetes <b>Összeszerelőkbe</b>!</li>` +
        `<li><b>3. Gyártási Láncok:</b> Vasrúd + Réztekercs -> <i>Áramkör</i> -> +Kvarc -> <i>Processzor</i> -> +Titán -> <i>Hőpajzs</i> -> +Urán -> <i>Kvantum Hajtómű</i>! Az <b>Elosztó</b>, <b>Alagút-Híd</b> és <b>Erőmű Torony</b> segíti a profi logisztikát.</li></ul></div>` +
        `<div class="help-sec"><h4>3D Irányítás</h4>` +
        `Bal-kattintás: Épít / Bányász / Forgat | Jobb-egérhúzás: 3D forgatás | <kbd>WASD</kbd> Kamera | <kbd>R</kbd> Irány | <kbd>1-9</kbd> Gépválasztó | Görgő: Zoom</div>` +
        `<div class="help-sec full"><h4>Büntetés hibás válasznál</h4>` +
        `Minden projektfázis és globális fejlesztés feladathoz kötött. <b>1. hiba:</b> -10% Cr + 4 mp áramszünet | <b>2. hiba:</b> -20% Cr + 7 mp | <b>3+ hiba:</b> -35% Cr + 10 mp áramszünet!</div>` +
        `</div>`,
    },
    colony: {
      title: "3D Téli Város & Citadella - Útmutató",
      guide:
        `<div class="help-grid">` +
        `<div class="help-sec"><h4>Városirányítás & Túlélés</h4>` +
        `<ul><li><b>1. Nyersanyagok & Munkások:</b> Építs <i>Lakóházakat</i> a több lakosért, majd helyezz le <i>Favágót</i> (erdő mellett 2x!), <i>Szénbányát</i>, <i>Kőbányát</i> és <i>Üvegházat</i>! Kattints egy kész épületre a <b>munkások beosztásához (+1/-1 fő)</b>!</li>` +
        `<li><b>2. Hőellátás & Hóviharok:</b> A hőmérséklet akár <b>-55°C-ra</b> is eshet! Csak a <b>Főgenerátor</b> és a <b>Hőtornyok</b> narancssárga zónájában termelnek teljes erővel az épületek.</li>` +
        `<li><b>3. Technológia & Citadella:</b> Fejlessz <i>Technológiát</i> (Piac, Acélkohó, Citadella), küldj <b>Expedíciót</b>, és építs meg <b>4 Citadella Tornyot</b>!</li></ul></div>` +
        `<div class="help-sec"><h4>3D Irányítás</h4>` +
        `Bal-kattintás: Építés / Épület kijelölése | Jobb-egérhúzás: 3D forgatás | <kbd>WASD</kbd> Kamera | Görgő: Zoom</div>` +
        `<div class="help-sec full"><h4>Büntetés hibás válasznál</h4>` +
        `<b>1. hiba:</b> -10% Szén/Arany + morálcsökkenés | <b>2. hiba:</b> -20% + hidegbetörés | <b>3+ hiba:</b> -35% Szén/Arany + súlyos hideghullám!</div>` +
        `</div>`,
    },
    logistics: {
      title: "Logisztika & Úthálózat Mester - Útmutató",
      guide:
        `<div class="help-grid">` +
        `<div class="help-sec"><h4>Hálózat és Gyártási Lánc</h4>` +
        `<ul><li><b>1. Utak és Hidak:</b> Húzz aszfaltutakat a Bányák, Kohók, Gépgyárak és az Export Terminál között! A folyón áthúzva automatikusan Híd épül.</li>` +
        `<li><b>2. Termelés:</b> Ércbánya -> Kohó (Acélrúd) -> Gépgyár (Ipari Áru) -> Export Terminál (eladás!).</li>` +
        `<li><b>3. Áram & Forgalom:</b> Ha több MW kell, építs Napelemet vagy Szélerőművet. Dugónál tégy Jelzőlámpát vagy Gyorsforgalmi Aszfaltot!</li></ul></div>` +
        `<div class="help-sec"><h4>Irányítás & Sebesség</h4>` +
        `Kattints egy kamionra az útvonala megtekintéséhez | Jobb-egérhúzás / <kbd>WASD</kbd>: Térkép | Görgő: Zoom | <kbd>1-6</kbd> Eszközök | <kbd>Space</kbd> Szünet</div>` +
        `<div class="help-sec full"><h4>Büntetés hibás válasznál</h4>` +
        `Az erőművek, haladó üzemek, forgalmi fejlesztések és bónuszszerződések feladathoz kötöttek. <b>1-3+ hiba:</b> -10% / -20% / -35% Tőke és átmeneti hálózati zavar!</div>` +
        `</div>`,
    },
    openfront: {
      title: "Téli Front: Birodalom & Hódítás - Útmutató",
      guide:
        `<div class="help-grid">` +
        `<div class="help-sec"><h4>Hódítás & Gazdaság</h4>` +
        `<ul><li><b>1. Indulás:</b> Kattints egy zöld mezőre a fővárosod lerakásához!</li>` +
        `<li><b>2. Terjeszkedés:</b> Állítsd a csúszkán a Támadási Arányt (pl. 35%), és kattints semleges vagy ellenséges földre! Ha kikötőt építesz a partra, tengerentúli partraszállás is indul!</li>` +
        `<li><b>3. Épületek & Atomháború:</b> Építs Várost (+450 max sereg), Kikötőt (kereskedőhajók), Erődítményt (+80% védelem), SAM Légvédelmet (atomelfogás) és Rakétasilót (Atombomba, Hidrogénbomba, MIRV)!</li></ul></div>` +
        `<div class="help-sec"><h4>Irányítás & Cél</h4>` +
        `Bal-kattintás: Támadás / Építés / Atomcsapás | Jobb-húzás / <kbd>WASD</kbd>: Kamera | Görgő: Zoom | Cél: <b>80% terület</b> vagy az összes ellenfél legyőzése!</div>` +
        `<div class="help-sec full"><h4>Büntetés hibás válasznál</h4>` +
        `Minden épület, hadiflotta, rakéta, szövetség és ellátmány-kérés feladathoz kötött. <b>1-3+ hiba:</b> -12% / -24% / -38% Arany és csapatveszteség!</div>` +
        `</div>`,
    },
  };

  const GRADE_11_DEFAULT_ROSTER = [
    "Tanuló 01", "Tanuló 02", "Tanuló 03", "Tanuló 04",
    "Tanuló 05", "Tanuló 06", "Tanuló 07", "Tanuló 08",
    "Tanuló 09", "Tanuló 10", "Tanuló 11", "Tanuló 12",
    "Tanuló 13", "Tanuló 14", "Tanuló 15", "Tanuló 16",
    "Tanuló 17", "Tanuló 18", "Tanuló 19", "Tanuló 20",
    "Tanuló 21", "Tanuló 22", "Tanuló 23", "Tanuló 24",
    "Tanuló 25", "Tanuló 26", "Tanuló 27", "Tanuló 28",
  ];

  const GAME_META_LIST = [
    { key: "obby",      name: "Téli Akadálypálya (3D)",        kind: "completion", maxProg: 6,     unit: "szint" },
    { key: "tycoon",    name: "Hótakarító Szimulátor (3D)",    kind: "completion", maxProg: 8,     unit: "zóna" },
    { key: "td",        name: "Hóvár Védelem",                 kind: "completion", maxProg: 20,    unit: "hullám" },
    { key: "coop",      name: "Téli Páros Kaland (3D)",        kind: "completion", maxProg: 5,     unit: "pálya" },
    { key: "factory",   name: "3D Automatizált Gyárváros",     kind: "completion", maxProg: 7,     unit: "fázis" },
    { key: "colony",    name: "3D Téli Város & Citadella",     kind: "completion", maxProg: 4,     unit: "Citadella" },
    { key: "logistics", name: "Logisztika & Úthálózat Mester", kind: "completion", maxProg: 80,    unit: "szállítmány" },
    { key: "openfront", name: "Téli Front: Birodalom",         kind: "completion", maxProg: 80,    unit: "% terület" },
    { key: "machinegg", name: "A Tojásgyár",                   kind: "completion", maxProg: 50000, unit: "Ft" },
    { key: "f1",        name: "F1 3D Nagydíj",                 kind: "points",     maxProg: 10,    unit: "futam" },
    { key: "chess",     name: "Sakk-Párbaj",                   kind: "wins",       maxProg: 1,     unit: "győzelem" },
    { key: "brawl",     name: "Hócsata Aréna (3D)",            kind: "wins",       maxProg: 1,     unit: "győzelem" },
    { key: "connect4",  name: "Négy a Sorban",                 kind: "wins",       maxProg: 1,     unit: "győzelem" },
    { key: "soccer",    name: "Téli Foci Aréna (3D)",          kind: "wins",       maxProg: 1,     unit: "győzelem" },
    { key: "ludo",      name: "Ki Nevet a Végén",              kind: "wins",       maxProg: 1,     unit: "győzelem" },
    { key: "practice",  name: "Gyakorló",                      kind: "practice",   maxProg: 0,     unit: "helyes" },
  ];

  const state = {
    grade: "9",
    studentName: "",
    pickedGame: "chess",
    activeGame: null,
    activeGameStartMs: 0,
    activeTasksSolved: 0,
    activeWinSubmitted: false,
    muted: false,
    audioCtx: null,
    openTaskId: null,
    onModalCancel: null,
    lastChessOpts: null,
    lastBrawlOpts: null,
    lastConnect4Opts: null,
    lastSoccerOpts: null,
    lastF1Opts: null,
    lastEggOpts: null,
    recentTaskIds: [],
    teacherPw: null,
    teacherState: null,
    prevViewBeforeTeacher: "grade-view",
    prevViewBeforeRank: "menu-view",
    rankTab: "game",
    rankGrade: "11",
    rankGame: "obby",
    pracTask: null,
    pracLastId: null,
    pracCorrect: 0,
    pracTotal: 0,
    pracSubmitting: false,
  };

  function playSfx(type) {
    if (type === "win" && state.activeGame) {
      submitActiveProgress(true);
    }
    if (state.muted) return;
    try {
      if (!state.audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        state.audioCtx = new AC();
      }
      const ctx = state.audioCtx;
      if (ctx.state === "suspended") ctx.resume();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain); gain.connect(ctx.destination);
      if (type === "good") {
        osc.type = "triangle"; osc.frequency.setValueAtTime(520, now); osc.frequency.exponentialRampToValueAtTime(880, now + 0.14);
        gain.gain.setValueAtTime(0.11, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        osc.start(now); osc.stop(now + 0.23);
      } else if (type === "bad") {
        osc.type = "sawtooth"; osc.frequency.setValueAtTime(220, now); osc.frequency.exponentialRampToValueAtTime(110, now + 0.24);
        gain.gain.setValueAtTime(0.09, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
        osc.start(now); osc.stop(now + 0.27);
      } else if (type === "shoot") {
        osc.type = "square"; osc.frequency.setValueAtTime(420, now); osc.frequency.exponentialRampToValueAtTime(140, now + 0.08);
        gain.gain.setValueAtTime(0.04, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
        osc.start(now); osc.stop(now + 0.1);
      } else if (type === "win") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(440, now); osc.frequency.setValueAtTime(554, now + 0.1);
        osc.frequency.setValueAtTime(659, now + 0.2); osc.frequency.setValueAtTime(880, now + 0.3);
        gain.gain.setValueAtTime(0.12, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
        osc.start(now); osc.stop(now + 0.56);
      }
    } catch {}
  }

  $("btn-mute").onclick = () => {
    state.muted = !state.muted;
    $("btn-mute").textContent = state.muted ? "Hang: Ki" : "Hang: Be";
  };

  function showToast(msg, kind = "good", ms = 3600) {
    const el = $("toast");
    el.textContent = msg;
    el.className = `toast ${kind}`;
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.add("hidden"), ms);
  }

  let useStaticFallback = false;

  async function api(url, body = null) {
    const opts = body
      ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }
      : { method: "GET" };
    let resp;
    try {
      resp = await fetch(url, opts);
    } catch (netErr) {
      const e = new Error("NO_BACKEND");
      e.noBackend = true;
      throw e;
    }
    const text = await resp.text();
    let data = {};
    try { data = JSON.parse(text); } catch { data = {}; }
    if ((resp.status === 404 || resp.status === 405 || resp.status === 501) && !data.error) {
      const e = new Error("NO_BACKEND");
      e.noBackend = true;
      throw e;
    }
    if (!resp.ok) throw new Error(data.error || data.message || `HTTP ${resp.status}`);
    return data;
  }

  // Always draws from ALL topics of the selected grade and avoids recently seen tasks!
  async function drawTask(_ignoredTopic, excludeId = null) {
    const excl = [...state.recentTaskIds];
    if (excludeId && !excl.includes(excludeId)) excl.push(excludeId);
    const exclStr = excl.join(",");
    let res;
    if (!useStaticFallback) {
      try {
        let url = `/api/practice/draw?topic=mixed&grade=${encodeURIComponent(state.grade)}`;
        if (exclStr) url += `&exclude=${encodeURIComponent(exclStr)}`;
        res = await api(url);
      } catch (e) {
        if (e && e.noBackend && window.StaticArenaFallback) {
          useStaticFallback = true;
          res = window.StaticArenaFallback.drawTask("mixed", exclStr, state.grade);
        } else {
          throw e;
        }
      }
    } else {
      res = window.StaticArenaFallback.drawTask("mixed", exclStr, state.grade);
    }
    if (res.task && res.task.id) {
      state.recentTaskIds = state.recentTaskIds.filter((id) => id !== res.task.id);
      state.recentTaskIds.push(res.task.id);
      if (state.recentTaskIds.length > 15) state.recentTaskIds.shift();
    }
    return res.task;
  }

  async function checkTask(taskId, submission) {
    let res;
    if (!useStaticFallback) {
      try {
        res = await api("/api/practice/check", { task_id: taskId, submission });
      } catch (e) {
        if (e && e.noBackend && window.StaticArenaFallback) {
          useStaticFallback = true;
          res = window.StaticArenaFallback.checkTask(taskId, submission);
        } else {
          throw e;
        }
      }
    } else {
      res = window.StaticArenaFallback.checkTask(taskId, submission);
    }
    if (res && res.correct && state.activeGame) {
      state.activeTasksSolved += 1;
      submitActiveProgress(false);
    }
    return res;
  }

  function isModalOpen() {
    return !$("task-modal").classList.contains("hidden") || !$("help-modal").classList.contains("hidden");
  }
  function openHelpModal(key) {
    const info = GUIDES[key] || GUIDES.overview;
    const gm = GRADE_META[state.grade] || GRADE_META["9"];
    $("hm-title").textContent = `${info.title} (${gm.label})`;
    $("hm-body").innerHTML = info.guide;
    $("help-modal").classList.remove("hidden");
  }
  function blurActive() {
    try {
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    } catch {}
  }

  function closeHelpModal() {
    $("help-modal").classList.add("hidden");
    blurActive();
  }
  function cancelModal() {
    if (!$("help-modal").classList.contains("hidden")) {
      closeHelpModal();
      return;
    }
    if (state.onModalCancel) state.onModalCancel();
    else closeTaskModal(true);
  }

  function shuffleOptionIndices(n) {
    const arr = Array.from({ length: n }, (_, i) => i);
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
    }
    return arr;
  }

  function openTaskModal(task, contextLabel, onSubmit, onCancel) {
    if (!task) return;
    state.openTaskId = task.id;
    state.onModalCancel = onCancel || (() => closeTaskModal(true));
    let submitting = false;

    async function safeSubmit(sub) {
      if (submitting) return;
      submitting = true;
      $("task-modal").querySelectorAll("button").forEach((b) => { b.disabled = true; });
      try {
        await onSubmit(sub);
      } finally {
        submitting = false;
        $("task-modal").querySelectorAll("button").forEach((b) => { b.disabled = false; });
      }
    }

    const gm = GRADE_META[task.grade || state.grade] || GRADE_META["9"];
    $("tm-badge").textContent = `${task.level} · ${gm.badge}`;
    $("tm-context").textContent = contextLabel || "";
    $("tm-title").textContent = task.title;
    $("tm-prompt").textContent = task.prompt;
    $("tm-hint-box").textContent = task.hint || "";
    $("tm-hint-box").classList.add("hidden");
    $("tm-hint-btn").onclick = () => $("tm-hint-box").classList.toggle("hidden");

    $("tm-svg").classList.add("hidden");
    $("tm-cli").classList.add("hidden");
    $("tm-logic-wrap").classList.add("hidden");
    $("tm-physics-form").classList.add("hidden");
    $("tm-logic-buttons").classList.add("hidden");
    $("tm-choice-row").classList.remove("choice-col");

    if (task.group === "physics") {
      $("tm-svg").classList.remove("hidden");
      $("tm-svg").innerHTML = window.renderCircuitSVG(task.circuit);
      $("tm-physics-form").classList.remove("hidden");

      const fieldsDiv = $("tm-fields");
      fieldsDiv.innerHTML = "";
      task.fields.forEach((f, idx) => {
        const box = document.createElement("div");
        box.className = "ans-field";
        box.innerHTML = `<label for="ans-${f.key}">${f.label}</label><div class="ans-input-row"><input type="number" step="any" id="ans-${f.key}" required placeholder="?"><span>${f.unit}</span></div>`;
        fieldsDiv.appendChild(box);
        if (idx === 0) setTimeout(() => box.querySelector("input").focus(), 40);
      });

      $("tm-physics-form").onsubmit = async (ev) => {
        ev.preventDefault();
        const sub = {};
        task.fields.forEach((f) => { sub[f.key] = $(`ans-${f.key}`).value; });
        await safeSubmit(sub);
      };
      $("tm-cancel-btn").onclick = () => state.onModalCancel();
    } else if (task.group === "choice") {
      if (task.cli) {
        $("tm-cli").textContent = task.cli;
        $("tm-cli").classList.remove("hidden");
      }
      $("tm-logic-buttons").classList.remove("hidden");
      const choiceRow = $("tm-choice-row");
      choiceRow.innerHTML = "";
      choiceRow.classList.add("choice-col");
      const letters = ["A", "B", "C", "D"];
      shuffleOptionIndices(task.options.length).forEach((origIdx, dispIdx) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "btn choice-btn pt-opt";
        b.textContent = `${letters[dispIdx] || dispIdx + 1}) ${task.options[origIdx]}`;
        b.onclick = () => safeSubmit({ value: origIdx });
        choiceRow.appendChild(b);
      });
      $("tm-cancel-logic-btn").onclick = () => state.onModalCancel();
    } else {
      $("tm-logic-wrap").classList.remove("hidden");
      $("tm-logic-buttons").classList.remove("hidden");
      const envDiv = $("tm-env");
      const exprDiv = $("tm-logic-expr");
      const choiceRow = $("tm-choice-row");
      envDiv.innerHTML = "";
      choiceRow.innerHTML = "";

      if (task.logic.type === "eval") {
        for (const [k, v] of Object.entries(task.logic.env)) {
          const p = document.createElement("span");
          p.className = "env-pill";
          p.textContent = `${k} = ${v}`;
          envDiv.appendChild(p);
        }
        exprDiv.innerHTML = task.logic.expr_html;
        [{ label: "0 (Hamis)", val: 0, cls: "bad" }, { label: "1 (Igaz)", val: 1, cls: "good" }].forEach((opt) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = `btn choice-btn ${opt.cls}`;
          b.textContent = opt.label;
          b.onclick = () => safeSubmit({ value: opt.val });
          choiceRow.appendChild(b);
        });
      } else {
        exprDiv.innerHTML = `${task.logic.lhs_html} &nbsp;&equiv;&nbsp; ${task.logic.rhs_html}`;
        [{ label: "Igaz (≡)", val: 1, cls: "good" }, { label: "Hamis (≢)", val: 0, cls: "bad" }].forEach((opt) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = `btn choice-btn ${opt.cls}`;
          b.textContent = opt.label;
          b.onclick = () => safeSubmit({ value: opt.val });
          choiceRow.appendChild(b);
        });
      }
      $("tm-cancel-logic-btn").onclick = () => state.onModalCancel();
    }
    $("task-modal").classList.remove("hidden");
  }

  function closeTaskModal(force = false) {
    if (force || state.openTaskId) {
      $("task-modal").classList.add("hidden");
      state.openTaskId = null;
      state.onModalCancel = null;
      blurActive();
    }
  }

  function fmtDurationHu(sec) {
    const s = Math.max(0, Math.round(sec || 0));
    const m = Math.floor(s / 60), r = s % 60;
    return m === 0 ? `${r} mp` : `${m} p ${String(r).padStart(2, "0")} mp`;
  }

  function parseNums(str) {
    const m = String(str || "").replace(/\s+/g, " ").match(/[\d]+(?:[.,]\d+)?/g);
    return m ? m.map((x) => Number(x.replace(",", "."))) : [];
  }

  function extractGameSnapshot(gk, fromWin) {
    const dur = Math.max(1, (Date.now() - state.activeGameStartMs) / 1000);
    const durStr = fmtDurationHu(dur);
    const base = {
      grade: state.grade,
      name: state.studentName,
      game: gk,
      durationSec: dur,
      tasksSolved: state.activeTasksSolved,
      won: false,
      progress: 0,
      progressMax: 0,
      scoreNum: 0,
      summary: "",
    };

    if (gk === "obby") {
      const won = !$("obby-win-box").classList.contains("hidden");
      const nums = parseNums($("obby-stage").textContent);
      const lvl = won ? 6 : Math.min(6, Math.max(1, nums[0] || 1));
      const sc = parseNums($("obby-score").textContent)[0] || 0;
      return { ...base, won, progress: lvl, progressMax: 6, scoreNum: sc, summary: won ? `Végigvíve (6/6 szint) · ${durStr}` : `${lvl} / 6 szint · ${durStr}` };
    }
    if (gk === "coop") {
      const won = !$("coop-win-box").classList.contains("hidden");
      const nums = parseNums($("coop-stage").textContent);
      const lvl = won ? 5 : Math.min(5, Math.max(1, nums[0] || 1));
      const sc = parseNums($("coop-score").textContent)[0] || 0;
      return { ...base, won, progress: lvl, progressMax: 5, scoreNum: sc, summary: won ? `Végigvíve (5/5 pálya) · ${durStr}` : `${lvl} / 5 pálya · ${durStr}` };
    }
    if (gk === "tycoon") {
      const wt = $("ty-win-text").textContent || "";
      const won = !$("ty-win-box").classList.contains("hidden") && wt.includes("Sikeresen végigvitted");
      const zTxt = $("ty-zones").textContent || "";
      const zn = zTxt.includes("Maradék") ? 8 : Math.min(8, parseNums(zTxt)[0] || 1);
      const mon = Number(($("ty-money").textContent || "").replace(/[^\d]/g, "")) || 0;
      return { ...base, won, progress: won ? 8 : zn, progressMax: 8, scoreNum: mon, summary: won ? `Végigvíve (8/8 zóna) · ${durStr}` : `${zn} / 8 zóna · ${durStr}` };
    }
    if (gk === "td") {
      const won = !$("td-win-box").classList.contains("hidden") && ($("td-win-title").textContent || "").includes("MEGVÉDTED");
      const wv = won ? 20 : Math.min(20, parseNums($("td-wave").textContent)[0] || 0);
      const lv = parseNums($("td-lives").textContent)[0] || 0;
      return { ...base, won, progress: wv, progressMax: 20, scoreNum: lv, summary: won ? `Megvédve (20/20 hullám) · ${durStr}` : `${wv} / 20 hullám · ${durStr}` };
    }
    if (gk === "factory") {
      const won = !$("fac-win-box").classList.contains("hidden");
      const pt = $("fac-proj").textContent || "";
      const ph = won || pt.includes("Minden Projektfázis") ? 7 : Math.min(7, parseNums(pt)[0] || 1);
      const cr = Number(($("fac-money").textContent || "").replace(/[^\d]/g, "")) || 0;
      return { ...base, won, progress: ph, progressMax: 7, scoreNum: cr, summary: won ? `Rakéta kész (7/7 fázis) · ${durStr}` : `${ph} / 7 fázis · ${durStr}` };
    }
    if (gk === "colony") {
      const won = !$("col-win-box").classList.contains("hidden");
      const cw = $("col-weather").textContent || "";
      const m = cw.match(/Citadella:\s*(\d+)/);
      const cit = won ? 4 : (m ? Number(m[1]) : 0);
      return { ...base, won, progress: cit, progressMax: 4, scoreNum: cit, summary: won ? `Túlélve (4/4 Citadella) · ${durStr}` : `${cit} / 4 Citadella · ${durStr}` };
    }
    if (gk === "logistics") {
      const won = !$("log-win-box").classList.contains("hidden");
      const sh = won ? 80 : Math.min(80, parseNums($("log-ship").textContent)[0] || 0);
      const mon = Number(($("log-money").textContent || "").replace(/[^\d]/g, "")) || 0;
      return { ...base, won, progress: sh, progressMax: 80, scoreNum: mon, summary: won ? `Teljesítve (80/80 szállítmány) · ${durStr}` : `${sh} / 80 szállítmány · ${durStr}` };
    }
    if (gk === "openfront") {
      const won = !$("of-win-box").classList.contains("hidden");
      const pct = Math.min(100, parseNums($("of-land").textContent)[0] || 0);
      return { ...base, won, progress: pct, progressMax: 80, scoreNum: pct, summary: won ? `Hódítás kész (${pct.toFixed(1)}%) · ${durStr}` : `${pct.toFixed(1)}% terület · ${durStr}` };
    }
    if (gk === "machinegg") {
      const won = !$("egg-win-box").classList.contains("hidden");
      const mon = Number(($("egg-money").textContent || "").replace(/[^\d]/g, "")) || 0;
      return { ...base, won, progress: Math.min(50000, mon), progressMax: 50000, scoreNum: mon, summary: won ? `Gyár kész (${mon.toLocaleString("hu-HU")} Ft) · ${durStr}` : `${mon.toLocaleString("hu-HU")} Ft · ${durStr}` };
    }
    if (gk === "f1") {
      const crTxt = $("f1-credits").textContent || "";
      const mPt = crTxt.match(/(\d+)\s*pt/);
      const pts = mPt ? Number(mPt[1]) : 0;
      const sideTxt = $("f1-side").textContent || "";
      const mRnd = sideTxt.match(/(\d+)\s*\/\s*10/);
      const rnd = mRnd ? Number(mRnd[1]) : 0;
      const seasonWon = !$("f1-win-box").classList.contains("hidden") && ($("f1-win-title").textContent || "").includes("GYŐZTES");
      return { ...base, won: seasonWon, progress: rnd, progressMax: 10, scoreNum: pts, summary: `${rnd}/10 futam · ${pts} pont` };
    }
    if (gk === "practice") {
      return { ...base, won: false, progress: state.pracCorrect, progressMax: state.pracTotal, scoreNum: state.pracCorrect, summary: `${state.pracCorrect} helyes / ${state.pracTotal} próba` };
    }
    // Match/PvP games: chess, brawl, connect4, soccer, ludo
    const winBoxes = { chess: "lc-win-box", brawl: "lb-win-box", connect4: "c4-win-box", soccer: "soc-win-box", ludo: "ludo-win-box" };
    const wb = $(winBoxes[gk]);
    const won = Boolean(fromWin && wb && !wb.classList.contains("hidden"));
    return { ...base, won, isResult: won, progress: won ? 1 : 0, progressMax: 1, scoreNum: won ? 1 : 0, summary: won ? `1 győzelem · ${durStr}` : `Játszva · ${durStr}` };
  }

  async function pushLeaderboardRecord(rec) {
    if (!rec || !rec.name || !rec.game) return;
    if (!useStaticFallback) {
      try {
        await api("/api/leaderboard/submit", rec);
        return;
      } catch (e) {
        if (e && e.noBackend && window.StaticArenaFallback) {
          useStaticFallback = true;
        } else {
          return;
        }
      }
    }
    if (window.StaticArenaFallback && window.StaticArenaFallback.submitScore) {
      window.StaticArenaFallback.submitScore(rec);
    }
  }

  function submitActiveProgress(fromWin = false) {
    if (!state.activeGame || !state.studentName) return;
    if (fromWin && state.activeWinSubmitted) return;
    const rec = extractGameSnapshot(state.activeGame, fromWin);
    if (rec.won) state.activeWinSubmitted = true;
    pushLeaderboardRecord(rec);
  }

  function startSessionTracker(gameKey) {
    state.activeGame = gameKey;
    state.activeGameStartMs = Date.now();
    state.activeTasksSolved = 0;
    state.activeWinSubmitted = false;
  }

  function updateStudentBadge() {
    const b = $("btn-student");
    if (!b) return;
    if (state.studentName) {
      b.textContent = `Tanuló: ${state.studentName} (Váltás)`;
      b.classList.remove("hidden");
    } else {
      b.classList.add("hidden");
    }
  }

  const appHooks = {
    drawTask, checkTask, openTaskModal, closeTaskModal, isModalOpen, cancelModal, showToast, playSfx,
    reportScore(gameKey, partial) {
      if (!state.studentName) return;
      const dur = Math.max(1, (Date.now() - state.activeGameStartMs) / 1000);
      pushLeaderboardRecord({
        grade: state.grade,
        name: state.studentName,
        game: gameKey,
        durationSec: dur,
        tasksSolved: state.activeTasksSolved,
        ...partial,
      });
    },
  };

  function showView(viewId, isGameScreen = false) {
    if (state.activeGame) {
      submitActiveProgress(false);
      state.activeGame = null;
    }
    LocalChess.stop();
    LocalBrawl.stop();
    ObbyGame.stop();
    TycoonGame.stop();
    TDGame.stop();
    Connect4Game.stop();
    CoopGame.stop();
    SoccerGame.stop();
    F1Game.stop();
    LudoGame.stop();
    MachineggGame.stop();
    FactoryGame.stop();
    ColonyGame.stop();
    LogisticsGame.stop();
    OpenFrontGame.stop();
    closeTaskModal(true);
    closeHelpModal();
    document.body.classList.toggle("in-game", isGameScreen);
    if (isGameScreen) blurActive();
    for (const id of ["grade-view", "login-view", "rank-view", "menu-view", "setup-view", "chess-view", "brawl-view", "obby-view", "tycoon-view", "td-view", "practice-view", "connect4-view", "coop-view", "soccer-view", "f1-view", "ludo-view", "teacher-view", "machinegg-view", "factory-view", "colony-view", "logistics-view", "openfront-view"]) {
      $(id).classList.toggle("hidden", id !== viewId);
    }
    $("btn-change-grade").classList.toggle("hidden", viewId === "grade-view" || viewId === "teacher-view" || isGameScreen);
    $("btn-teacher").classList.toggle("hidden", isGameScreen);
    $("btn-leaderboard").classList.toggle("hidden", isGameScreen);
    updateStudentBadge();
    if (isGameScreen || viewId === "grade-view" || viewId === "login-view" || viewId === "teacher-view") {
      if (isGameScreen || viewId === "grade-view") $("btn-student").classList.add("hidden");
    }
    $("topbar-title").textContent =
      viewId === "teacher-view" ? "Tanári beállítások" :
      viewId === "rank-view" ? "Ranglista és Osztályteljesítmény" :
      viewId === "login-view" ? `${(GRADE_META[state.grade] || GRADE_META["9"]).label} · Tanulói belépés` :
      viewId === "grade-view" ? "Téli Aréna" :
      `Válassz játékot · ${(GRADE_META[state.grade] || GRADE_META["9"]).label}`;
  }

  function renderRosterButtons(filterText = "") {
    const grid = $("login-roster-grid");
    if (!grid) return;
    grid.innerHTML = "";
    const q = filterText.trim().toLowerCase();
    const list = GRADE_11_DEFAULT_ROSTER.filter((n) => !q || n.toLowerCase().includes(q));
    if (!list.length) {
      grid.innerHTML = `<div class="sub">Nincs találat erre a névre.</div>`;
      return;
    }
    for (const name of list) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `btn sm roster-btn ${state.studentName === name ? "good" : ""}`;
      btn.textContent = name;
      btn.onclick = () => selectStudentAndEnter(name);
      grid.appendChild(btn);
    }
  }

  function selectStudentAndEnter(name) {
    const clean = String(name || "").trim();
    if (!clean) return;
    state.studentName = clean;
    try {
      window.localStorage.setItem(`fla_student_${state.grade}`, clean);
    } catch {}
    showToast(`Belépve: ${clean}`, "good", 1800);
    showView("menu-view", false);
  }

  function openStudentLogin(forceAsk = true) {
    const is11 = state.grade === "11";
    const gm = GRADE_META[state.grade] || GRADE_META["9"];
    $("login-title").textContent = `${gm.label} — Tanulói belépés`;
    $("login-roster-wrap").classList.toggle("hidden", !is11);
    $("login-custom-form").classList.toggle("hidden", is11);
    if (!forceAsk) {
      try {
        const saved = window.localStorage.getItem(`fla_student_${state.grade}`) || "";
        if (saved && (!is11 || GRADE_11_DEFAULT_ROSTER.includes(saved))) {
          state.studentName = saved;
          showView("menu-view", false);
          return;
        }
      } catch {}
    }
    if (is11) {
      $("login-search").value = "";
      renderRosterButtons("");
      showView("login-view", false);
      setTimeout(() => $("login-search").focus(), 40);
    } else {
      try {
        $("login-name-input").value = state.studentName || window.localStorage.getItem(`fla_student_${state.grade}`) || "";
      } catch { $("login-name-input").value = state.studentName || ""; }
      showView("login-view", false);
      setTimeout(() => $("login-name-input").focus(), 40);
    }
  }

  $("login-search").oninput = () => renderRosterButtons($("login-search").value);
  $("login-back-grade").onclick = () => showView("grade-view", false);
  $("login-custom-form").onsubmit = (ev) => {
    ev.preventDefault();
    selectStudentAndEnter($("login-name-input").value);
  };
  $("btn-student").onclick = () => openStudentLogin(true);

  document.querySelectorAll("#grade-view .grade-card").forEach((card) => {
    card.onclick = () => {
      state.grade = card.dataset.grade || "9";
      state.pracLastId = null;
      state.recentTaskIds = [];
      state.studentName = "";
      const gm = GRADE_META[state.grade] || GRADE_META["9"];
      $("btn-change-grade").textContent = gm.short;
      openStudentLogin(false);
    };
  });

  $("btn-change-grade").onclick = () => showView("grade-view", false);

  // ---------- LEADERBOARD / RANGLISTA VIEW ----------
  async function fetchLeaderboardData(grade) {
    if (!useStaticFallback) {
      try {
        return await api(`/api/leaderboard?grade=${encodeURIComponent(grade)}`);
      } catch (e) {
        if (e && e.noBackend && window.StaticArenaFallback) {
          useStaticFallback = true;
        } else {
          throw e;
        }
      }
    }
    if (window.StaticArenaFallback && window.StaticArenaFallback.getLeaderboard) {
      return window.StaticArenaFallback.getLeaderboard(grade);
    }
    return { ok: true, grade, roster11: GRADE_11_DEFAULT_ROSTER, games: GAME_META_LIST, records: {} };
  }

  function sortGameRows(rows, meta) {
    const kind = (meta && meta.kind) || "completion";
    return [...rows].sort((a, b) => {
      if (a.hasScore !== b.hasScore) return a.hasScore ? -1 : 1;
      if (!a.hasScore) return a.name.localeCompare(b.name, "hu");
      const ra = a.rec, rb = b.rec;
      if (kind === "wins") {
        if ((rb.wins || 0) !== (ra.wins || 0)) return (rb.wins || 0) - (ra.wins || 0);
        return (ra.durationSec || 999999) - (rb.durationSec || 999999);
      }
      if (kind === "points" || kind === "practice") {
        if ((rb.scoreNum || 0) !== (ra.scoreNum || 0)) return (rb.scoreNum || 0) - (ra.scoreNum || 0);
        return (rb.progress || 0) - (ra.progress || 0);
      }
      if (Boolean(rb.won) !== Boolean(ra.won)) return rb.won ? 1 : -1;
      if (ra.won && rb.won) {
        if ((ra.durationSec || 999999) !== (rb.durationSec || 999999)) return (ra.durationSec || 999999) - (rb.durationSec || 999999);
      }
      if ((rb.progress || 0) !== (ra.progress || 0)) return (rb.progress || 0) - (ra.progress || 0);
      if ((rb.scoreNum || 0) !== (ra.scoreNum || 0)) return (rb.scoreNum || 0) - (ra.scoreNum || 0);
      return a.name.localeCompare(b.name, "hu");
    });
  }

  async function renderLeaderboardView() {
    $("rk-grade").value = state.rankGrade;
    $("rk-game").value = state.rankGame;
    $("rk-tab-game").className = `btn sm ${state.rankTab === "game" ? "primary" : ""}`;
    $("rk-tab-class").className = `btn sm ${state.rankTab === "class" ? "primary" : ""}`;
    $("rk-game-wrap").classList.toggle("hidden", state.rankTab !== "game");

    const data = await fetchLeaderboardData(state.rankGrade);
    const records = data.records || {};
    const roster = state.rankGrade === "11"
      ? Array.from(new Set([...(data.roster11 || GRADE_11_DEFAULT_ROSTER), ...Object.keys(records)]))
      : Object.keys(records).sort((a, b) => a.localeCompare(b, "hu"));

    const wrap = $("rk-table-wrap");
    const sumBar = $("rk-summary-bar");

    if (state.rankTab === "game") {
      const gk = state.rankGame;
      const meta = GAME_META_LIST.find((m) => m.key === gk) || GAME_META_LIST[0];
      const rows = roster.map((name) => {
        const rec = records[name] && records[name][gk];
        return { name, hasScore: Boolean(rec), rec: rec || null };
      });
      const sorted = sortGameRows(rows, meta);
      const playedCnt = sorted.filter((r) => r.hasScore).length;
      const wonCnt = sorted.filter((r) => r.hasScore && r.rec.won).length;
      sumBar.textContent = `${meta.name} · ${state.rankGrade}. osztály · Játszott: ${playedCnt} fő · Teljesítette: ${wonCnt} fő`;

      if (!sorted.length) {
        wrap.innerHTML = `<div style="padding:16px;" class="sub">Ebben az évfolyamban még nincs mentett eredmény ehhez a játékhoz.</div>`;
        return;
      }
      let html = `<table class="rk-table"><thead><tr><th>#</th><th>Tanuló neve</th><th>Eredmény (Szint / Állapot)</th><th>Idő</th><th>Feladatok</th></tr></thead><tbody>`;
      let pos = 0;
      sorted.forEach((row) => {
        if (row.hasScore) pos += 1;
        const rkCls = row.hasScore && pos <= 3 ? `rk-rank-${pos}` : "";
        const isMe = state.studentName && row.name === state.studentName && state.rankGrade === state.grade;
        const r = row.rec;
        const statusTxt = row.hasScore ? (r.summary || `${r.progress || 0} ${meta.unit}`) : `<span style="color:#64748b;">Még nem játszott</span>`;
        const durTxt = row.hasScore && r.durationSec > 0 ? fmtDurationHu(r.durationSec) : "-";
        const tTxt = row.hasScore ? `${r.tasksSolved || 0} helyes` : "-";
        html += `<tr class="${isMe ? "me-row" : ""}"><td class="${rkCls}">${row.hasScore ? `${pos}.` : "-"}</td><td><b>${row.name}</b></td><td>${statusTxt}</td><td>${durTxt}</td><td>${tTxt}</td></tr>`;
      });
      html += `</tbody></table>`;
      wrap.innerHTML = html;
    } else {
      const list = roster.map((name) => {
        const stuGames = records[name] || {};
        const entries = Object.entries(stuGames);
        const completed = entries.filter(([, r]) => r.won).length;
        const tasks = entries.reduce((acc, [, r]) => acc + (r.tasksSolved || 0), 0);
        return { name, entries, completed, tasks };
      }).sort((a, b) => b.completed - a.completed || b.entries.length - a.entries.length || b.tasks - a.tasks || a.name.localeCompare(b.name, "hu"));

      sumBar.textContent = `${state.rankGrade}. osztály összesítő · ${list.length} tanuló`;
      if (!list.length) {
        wrap.innerHTML = `<div style="padding:16px;" class="sub">Ebben az évfolyamban még nincs bejelentkezett tanuló.</div>`;
        return;
      }
      let html = `<table class="rk-table"><thead><tr><th>#</th><th>Tanuló neve</th><th>Kész játék</th><th>Feladatok</th><th>Játékonkénti eredmények &amp; Idők</th></tr></thead><tbody>`;
      list.forEach((row, idx) => {
        const isMe = state.studentName && row.name === state.studentName && state.rankGrade === state.grade;
        const pills = row.entries.length
          ? row.entries.map(([gk, r]) => {
              const gm = GAME_META_LIST.find((m) => m.key === gk);
              const label = gm ? gm.name.replace(/ \(3D\)/g, "") : gk;
              return `<span class="rk-pill ${r.won ? "won" : ""}"><b>${label}:</b> ${r.summary || fmtDurationHu(r.durationSec)}</span>`;
            }).join("")
          : `<span style="color:#64748b; font-size:12px;">Még nincs rögzített eredmény</span>`;
        html += `<tr class="${isMe ? "me-row" : ""}"><td>${idx + 1}.</td><td><b>${row.name}</b></td><td>${row.completed} db</td><td>${row.tasks}</td><td>${pills}</td></tr>`;
      });
      html += `</tbody></table>`;
      wrap.innerHTML = html;
    }
  }

  function openLeaderboard(preferredGame = null, fromView = null) {
    const visibleMain = fromView || ["grade-view", "login-view", "menu-view", "setup-view", "practice-view"].find((id) => !$(id).classList.contains("hidden")) || "menu-view";
    state.prevViewBeforeRank = visibleMain;
    state.rankGrade = state.grade || "11";
    if (preferredGame) {
      state.rankGame = preferredGame;
      state.rankTab = "game";
    }
    showView("rank-view", false);
    renderLeaderboardView().catch((e) => showToast(e.message, "bad"));
  }

  $("btn-leaderboard").onclick = () => openLeaderboard(null);
  $("setup-rank-btn").onclick = () => openLeaderboard(state.pickedGame || "obby", "setup-view");
  $("rk-back-btn").onclick = () => showView(state.prevViewBeforeRank || "menu-view", false);
  $("rk-grade").onchange = () => { state.rankGrade = $("rk-grade").value; renderLeaderboardView(); };
  $("rk-game").onchange = () => { state.rankGame = $("rk-game").value; renderLeaderboardView(); };
  $("rk-tab-game").onclick = () => { state.rankTab = "game"; renderLeaderboardView(); };
  $("rk-tab-class").onclick = () => { state.rankTab = "class"; renderLeaderboardView(); };
  $("rk-refresh-btn").onclick = () => renderLeaderboardView();
  $("rk-reset-btn").onclick = async () => {
    const pw = state.teacherPw || window.prompt("Tanári jelszó a ranglista nullázásához:");
    if (!pw) return;
    try {
      if (!useStaticFallback) {
        try {
          await api("/api/leaderboard/reset", { password: pw, grade: state.rankGrade });
        } catch (e) {
          if (e && e.noBackend && window.StaticArenaFallback) {
            useStaticFallback = true;
            await window.StaticArenaFallback.clearLeaderboard(pw, state.rankGrade);
          } else {
            throw e;
          }
        }
      } else {
        await window.StaticArenaFallback.clearLeaderboard(pw, state.rankGrade);
      }
      state.teacherPw = pw;
      showToast(`${state.rankGrade}. osztály ranglistája nullázva.`, "good", 2400);
      renderLeaderboardView();
    } catch (e) {
      showToast(e.message, "bad", 2600);
    }
  };

  function renderTeacherPanel() {
    if (!state.teacherState) return;
    const grid = $("teacher-grades-grid");
    grid.innerHTML = "";
    for (const grade of ["9", "11", "12"]) {
      const card = document.createElement("div");
      card.className = "teacher-card";
      const gm = GRADE_META[grade] || { label: `${grade}. osztály` };
      card.innerHTML = `<h3>${gm.label}</h3>`;
      const items = (state.teacherState.meta && state.teacherState.meta[grade]) || [];
      for (const it of items) {
        const lbl = document.createElement("label");
        lbl.className = `teacher-toggle ${it.key === "logic_equiv" ? "highlight" : ""}`;
        const checked = state.teacherState.config[grade][it.key] !== false;
        lbl.innerHTML = `<span><b>${it.label}</b> <small style="color:var(--mut);">(${it.count} db)</small></span>`;
        const cb = document.createElement("input");
        cb.type = "checkbox";
        cb.checked = checked;
        cb.onchange = async () => {
          const prev = state.teacherState.config[grade][it.key];
          state.teacherState.config[grade][it.key] = cb.checked;
          const ok = await saveTeacherConfig(false);
          if (!ok) {
            state.teacherState.config[grade][it.key] = prev;
            cb.checked = prev;
          }
        };
        lbl.appendChild(cb);
        card.appendChild(lbl);
      }
      grid.appendChild(card);
    }
  }

  async function saveTeacherConfig(showOkToast = true) {
    if (!state.teacherPw || !state.teacherState) return false;
    try {
      let res;
      if (!useStaticFallback) {
        try {
          res = await api("/api/teacher/config", {
            password: state.teacherPw,
            config: state.teacherState.config,
          });
        } catch (e) {
          if (e && e.noBackend && window.StaticArenaFallback) {
            useStaticFallback = true;
            res = await window.StaticArenaFallback.saveTeacherConfig(state.teacherPw, state.teacherState.config);
          } else {
            throw e;
          }
        }
      } else {
        res = await window.StaticArenaFallback.saveTeacherConfig(state.teacherPw, state.teacherState.config);
      }
      state.teacherState = { config: res.config, meta: res.meta };
      state.recentTaskIds = [];
      state.pracLastId = null;
      if (showOkToast) showToast(res.message || "Beállítások elmentve!", "good", 2600);
      return true;
    } catch (e) {
      showToast(e.message, "bad", 3000);
      return false;
    }
  }

  $("btn-teacher").onclick = () => {
    const visibleMain = ["grade-view", "menu-view", "setup-view", "practice-view"].find((id) => !$(id).classList.contains("hidden"));
    if (visibleMain) state.prevViewBeforeTeacher = visibleMain;
    const loggedIn = Boolean(state.teacherPw && state.teacherState);
    $("teacher-login-box").classList.toggle("hidden", loggedIn);
    $("teacher-panel-box").classList.toggle("hidden", !loggedIn);
    if (loggedIn) renderTeacherPanel();
    else { $("teacher-pw").value = ""; setTimeout(() => $("teacher-pw").focus(), 40); }
    showView("teacher-view", false);
  };

  $("teacher-back-btn").onclick = () => showView(state.prevViewBeforeTeacher || "grade-view", false);

  $("teacher-login-box").onsubmit = async (ev) => {
    ev.preventDefault();
    const pw = $("teacher-pw").value;
    try {
      let res;
      if (!useStaticFallback) {
        try {
          res = await api("/api/teacher/login", { password: pw });
        } catch (e) {
          if (e && e.noBackend && window.StaticArenaFallback) {
            useStaticFallback = true;
            res = await window.StaticArenaFallback.teacherLogin(pw);
          } else {
            throw e;
          }
        }
      } else {
        res = await window.StaticArenaFallback.teacherLogin(pw);
      }
      state.teacherPw = pw;
      state.teacherState = { config: res.config, meta: res.meta };
      $("teacher-login-box").classList.add("hidden");
      $("teacher-panel-box").classList.remove("hidden");
      renderTeacherPanel();
      showToast("Sikeres tanári belépés!", "good", 2000);
    } catch (e) {
      showToast(e.message, "bad", 2600);
    }
  };

  $("teacher-save-btn").onclick = () => saveTeacherConfig(true);

  $("teacher-all-on-btn").onclick = async () => {
    if (!state.teacherState) return;
    for (const grade of ["9", "11", "12"]) {
      for (const k of Object.keys(state.teacherState.config[grade])) {
        state.teacherState.config[grade][k] = true;
      }
    }
    renderTeacherPanel();
    await saveTeacherConfig(true);
  };

  $("teacher-logout-btn").onclick = () => {
    state.teacherPw = null;
    state.teacherState = null;
    showView(state.prevViewBeforeTeacher || "grade-view", false);
  };

  document.querySelectorAll("#menu-view .menu-card").forEach((card) => {
    card.onclick = () => {
      const pick = card.dataset.pick;
      state.pickedGame = pick;
      const g = GUIDES[pick] || GUIDES.overview;
      $("setup-title").textContent = `${g.title} · ${(GRADE_META[state.grade] || GRADE_META["9"]).badge}`;
      $("setup-guide").innerHTML = g.guide;
      $("setup-chess").classList.toggle("hidden", pick !== "chess");
      $("setup-brawl").classList.toggle("hidden", pick !== "brawl");
      $("setup-connect4").classList.toggle("hidden", pick !== "connect4");
      $("setup-soccer").classList.toggle("hidden", pick !== "soccer");
      $("setup-f1").classList.toggle("hidden", pick !== "f1");
      if (pick === "f1" && window.F1Game && F1Game.getSavedRound) {
        $("f1-track").value = String(F1Game.getSavedRound());
      }
      $("setup-ludo").classList.toggle("hidden", pick !== "ludo");
      $("setup-machinegg").classList.toggle("hidden", pick !== "machinegg");
      showView("setup-view", false);
    };
  });

  document.querySelectorAll(".btn-back-menu").forEach((btn) => {
    btn.onclick = () => showView("menu-view", false);
  });

  $("btn-menu-help").onclick = () => openHelpModal("overview");
  $("hm-close-top").onclick = closeHelpModal;
  $("hm-close-btn").onclick = closeHelpModal;
  $("help-modal").onclick = (ev) => { if (ev.target === $("help-modal")) closeHelpModal(); };
  document.querySelectorAll(".btn-help").forEach((btn) => {
    btn.onclick = () => openHelpModal(btn.dataset.help || "overview");
  });
  window.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape") {
      if (!$("help-modal").classList.contains("hidden")) closeHelpModal();
      else if (state.openTaskId) cancelModal();
    }
  });

  $("ludo-action").onchange = () => {
    $("ludo-join-wrap").classList.toggle("hidden", $("ludo-action").value !== "join");
  };

  $("btn-launch-game").onclick = async () => {
    const pick = state.pickedGame;
    const stu = state.studentName || "1. Játékos";
    if (pick === "chess") {
      const opts = {
        vsBot: $("ch-mode").value === "bot",
        topic: "mixed",
        variant: $("ch-variant").value,
        clock: Number($("ch-clock").value || 0),
        p1Name: ($("ch-p1").value.trim() && $("ch-p1").value.trim() !== "1. Játékos") ? $("ch-p1").value.trim() : stu,
        p2Name: $("ch-p2").value.trim() || "2. Játékos",
      };
      state.lastChessOpts = opts;
      showView("chess-view", true);
      startSessionTracker("chess");
      LocalChess.start(opts, appHooks);
    } else if (pick === "brawl") {
      const opts = {
        vsBot: $("br-mode").value === "bot",
        topic: "mixed",
        mapId: $("br-map").value,
        goal: Number($("br-goal").value || 3),
        p1Brawler: $("br-p1-char").value,
        p2Brawler: $("br-p2-char").value,
        p1Name: stu,
        p2Name: "2. Játékos",
      };
      state.lastBrawlOpts = opts;
      showView("brawl-view", true);
      startSessionTracker("brawl");
      LocalBrawl.start(opts, appHooks);
    } else if (pick === "obby") {
      showView("obby-view", true);
      startSessionTracker("obby");
      ObbyGame.start({ topic: "mixed" }, appHooks);
    } else if (pick === "tycoon") {
      showView("tycoon-view", true);
      startSessionTracker("tycoon");
      TycoonGame.start({ topic: "mixed" }, appHooks);
    } else if (pick === "td") {
      showView("td-view", true);
      startSessionTracker("td");
      TDGame.start({ topic: "mixed" }, appHooks);
    } else if (pick === "connect4") {
      const opts = {
        vsBot: $("c4-mode").value === "bot",
        p1Name: ($("c4-p1").value.trim() && $("c4-p1").value.trim() !== "Piros") ? $("c4-p1").value.trim() : stu,
        p2Name: $("c4-p2").value.trim() || "Sárga",
      };
      state.lastConnect4Opts = opts;
      showView("connect4-view", true);
      startSessionTracker("connect4");
      Connect4Game.start(opts, appHooks);
    } else if (pick === "coop") {
      showView("coop-view", true);
      startSessionTracker("coop");
      CoopGame.start({ topic: "mixed" }, appHooks);
    } else if (pick === "soccer") {
      const opts = {
        mode: $("soc-mode").value,
        goalLimit: Number($("soc-goal-limit").value || 5),
      };
      state.lastSoccerOpts = opts;
      showView("soccer-view", true);
      startSessionTracker("soccer");
      SoccerGame.start(opts, appHooks);
    } else if (pick === "f1") {
      const opts = {
        laps: Number($("f1-laps").value || 5),
        roundIdx: Number($("f1-track").value || 0),
      };
      state.lastF1Opts = opts;
      showView("f1-view", true);
      startSessionTracker("f1");
      F1Game.start(opts, appHooks);
    } else if (pick === "ludo") {
      const act = $("ludo-action").value;
      const name = ($("ludo-name").value.trim() && $("ludo-name").value.trim() !== "Játékos") ? $("ludo-name").value.trim() : stu;
      try {
        let res;
        if (!useStaticFallback) {
          try {
            if (act === "join") {
              const code = $("ludo-code-input").value.trim().toUpperCase();
              if (!code) { showToast("Add meg az 5 karakteres szobakódot!", "bad"); return; }
              res = await api("/api/ludo/join", { code, name });
            } else {
              res = await api("/api/ludo/create", { name, grade: state.grade });
            }
          } catch (e) {
            if (e && e.noBackend && window.StaticArenaFallback) {
              useStaticFallback = true;
              if (act === "join") {
                showToast("Statikus (GitHub Pages) módban online szobákhoz Python szerver kell; helyi Bot mód indítható!", "bad", 3600);
                return;
              }
              showView("ludo-view", true);
              startSessionTracker("ludo");
              LudoGame.startLocal(name, appHooks);
              return;
            }
            throw e;
          }
          showView("ludo-view", true);
          startSessionTracker("ludo");
          LudoGame.start(res, appHooks);
        } else {
          if (act === "join") {
            showToast("Statikus (GitHub Pages) módban online szobákhoz Python szerver kell; válaszd az Új szoba (Bot) módot!", "bad", 3600);
            return;
          }
          showView("ludo-view", true);
          startSessionTracker("ludo");
          LudoGame.startLocal(name, appHooks);
        }
      } catch (e) {
        showToast(e.message, "bad");
      }
    } else if (pick === "machinegg") {
      const opts = { mode: $("egg-mode").value };
      state.lastEggOpts = opts;
      showView("machinegg-view", true);
      startSessionTracker("machinegg");
      MachineggGame.start(opts, appHooks);
    } else if (pick === "factory") {
      showView("factory-view", true);
      startSessionTracker("factory");
      FactoryGame.start({}, appHooks);
    } else if (pick === "colony") {
      showView("colony-view", true);
      startSessionTracker("colony");
      ColonyGame.start({}, appHooks);
    } else if (pick === "logistics") {
      showView("logistics-view", true);
      startSessionTracker("logistics");
      LogisticsGame.start({}, appHooks);
    } else if (pick === "openfront") {
      showView("openfront-view", true);
      startSessionTracker("openfront");
      OpenFrontGame.start({}, appHooks);
    } else {
      showView("practice-view", false);
      startSessionTracker("practice");
      drawPracticeTask();
    }
  };

  function restartGame(gk, fn) {
    submitActiveProgress(false);
    startSessionTracker(gk);
    fn();
  }

  $("lc-rematch").onclick = () => restartGame("chess", () => { if (state.lastChessOpts) LocalChess.start(state.lastChessOpts, appHooks); });
  $("lb-restart").onclick = () => restartGame("brawl", () => { if (state.lastBrawlOpts) LocalBrawl.start(state.lastBrawlOpts, appHooks); });
  $("lb-win-rematch").onclick = () => restartGame("brawl", () => { if (state.lastBrawlOpts) LocalBrawl.start(state.lastBrawlOpts, appHooks); });
  $("obby-restart").onclick = () => restartGame("obby", () => ObbyGame.start({ topic: "mixed" }, appHooks));
  $("obby-win-rematch").onclick = () => restartGame("obby", () => ObbyGame.start({ topic: "mixed" }, appHooks));
  $("ty-restart").onclick = () => restartGame("tycoon", () => TycoonGame.start({ topic: "mixed" }, appHooks));
  $("td-restart").onclick = () => restartGame("td", () => TDGame.start({ topic: "mixed" }, appHooks));
  $("c4-rematch").onclick = () => restartGame("connect4", () => { if (state.lastConnect4Opts) Connect4Game.start(state.lastConnect4Opts, appHooks); });
  $("coop-restart").onclick = () => restartGame("coop", () => CoopGame.start({ topic: "mixed" }, appHooks));
  $("coop-win-rematch").onclick = () => restartGame("coop", () => CoopGame.start({ topic: "mixed" }, appHooks));
  $("soc-restart").onclick = () => restartGame("soccer", () => { if (state.lastSoccerOpts) SoccerGame.start(state.lastSoccerOpts, appHooks); });
  $("soc-win-rematch").onclick = () => restartGame("soccer", () => { if (state.lastSoccerOpts) SoccerGame.start(state.lastSoccerOpts, appHooks); });
  $("f1-restart").onclick = () => restartGame("f1", () => { F1Game.start(state.lastF1Opts || { laps: 5 }, appHooks); });
  $("f1-next-race").onclick = () => {
    const laps = (state.lastF1Opts && state.lastF1Opts.laps) || 5;
    state.lastF1Opts = { laps };
    restartGame("f1", () => F1Game.start({ laps }, appHooks));
  };
  $("egg-restart").onclick = () => restartGame("machinegg", () => { MachineggGame.start(state.lastEggOpts || { mode: "normal" }, appHooks); });
  $("egg-win-rematch").onclick = () => restartGame("machinegg", () => { MachineggGame.start(state.lastEggOpts || { mode: "normal" }, appHooks); });
  $("fac-restart").onclick = () => restartGame("factory", () => FactoryGame.start({}, appHooks));
  $("col-restart").onclick = () => restartGame("colony", () => ColonyGame.start({}, appHooks));
  $("log-restart").onclick = () => restartGame("logistics", () => LogisticsGame.start({}, appHooks));
  $("of-restart").onclick = () => restartGame("openfront", () => OpenFrontGame.start({}, appHooks));

  // ---------- PRACTICE MODE ----------
  $("btn-prac-next").onclick = drawPracticeTask;
  $("btn-prac-hint").onclick = () => $("prac-hint-box").classList.toggle("hidden");

  async function drawPracticeTask() {
    $("prac-feedback").classList.add("hidden");
    $("prac-hint-box").classList.add("hidden");
    try {
      const t = await drawTask("mixed", state.pracLastId);
      state.pracTask = t;
      state.pracLastId = t.id;
      $("prac-hint-box").textContent = t.hint || "";
      const body = $("prac-body");
      body.innerHTML = `<div class="badge" style="margin-bottom:6px;">${t.level}</div>` +
        `<h3 style="margin:4px 0;">${t.title}</h3><p class="sub">${t.prompt}</p>`;

      if (t.group === "physics") {
        const sw = document.createElement("div");
        sw.className = "svg-box";
        sw.innerHTML = window.renderCircuitSVG(t.circuit);
        body.appendChild(sw);

        const form = document.createElement("form");
        const grid = document.createElement("div");
        grid.className = "ans-grid";
        t.fields.forEach((f) => {
          const box = document.createElement("div");
          box.className = "ans-field";
          box.innerHTML = `<label>${f.label}</label><div class="ans-input-row"><input type="number" step="any" data-k="${f.key}" required placeholder="?"><span>${f.unit}</span></div>`;
          grid.appendChild(box);
        });
        form.appendChild(grid);
        const btn = document.createElement("button");
        btn.type = "submit"; btn.className = "btn primary"; btn.textContent = "Ellenőrzés";
        form.appendChild(btn);
        form.onsubmit = async (ev) => {
          ev.preventDefault();
          const sub = {};
          form.querySelectorAll("input").forEach((inp) => { sub[inp.dataset.k] = inp.value; });
          await checkPractice(sub);
        };
        body.appendChild(form);
      } else if (t.group === "choice") {
        if (t.cli) {
          const pre = document.createElement("pre");
          pre.className = "cli-box";
          pre.textContent = t.cli;
          body.appendChild(pre);
        }
        const row = document.createElement("div");
        row.className = "choice-row choice-col";
        const letters = ["A", "B", "C", "D"];
        shuffleOptionIndices(t.options.length).forEach((origIdx, dispIdx) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "btn choice-btn pt-opt";
          b.textContent = `${letters[dispIdx] || dispIdx + 1}) ${t.options[origIdx]}`;
          b.onclick = () => checkPractice({ value: origIdx });
          row.appendChild(b);
        });
        body.appendChild(row);
      } else {
        const lw = document.createElement("div");
        if (t.logic.type === "eval") {
          const pills = Object.entries(t.logic.env).map(([k, v]) => `<span class="env-pill">${k} = ${v}</span>`).join("");
          lw.innerHTML = `<div class="env-pills">${pills}</div><div class="logic-box">${t.logic.expr_html}</div>`;
          body.appendChild(lw);
          const row = document.createElement("div");
          row.className = "choice-row";
          [{ l: "0 (Hamis)", v: 0, c: "bad" }, { l: "1 (Igaz)", v: 1, c: "good" }].forEach((o) => {
            const b = document.createElement("button");
            b.type = "button"; b.className = `btn choice-btn ${o.c}`; b.textContent = o.l;
            b.onclick = () => checkPractice({ value: o.v });
            row.appendChild(b);
          });
          body.appendChild(row);
        } else {
          lw.innerHTML = `<div class="logic-box">${t.logic.lhs_html} &nbsp;&equiv;&nbsp; ${t.logic.rhs_html}</div>`;
          body.appendChild(lw);
          const row = document.createElement("div");
          row.className = "choice-row";
          [{ l: "Igaz (≡)", v: 1, c: "good" }, { l: "Hamis (≢)", v: 0, c: "bad" }].forEach((o) => {
            const b = document.createElement("button");
            b.type = "button"; b.className = `btn choice-btn ${o.c}`; b.textContent = o.l;
            b.onclick = () => checkPractice({ value: o.v });
            row.appendChild(b);
          });
          body.appendChild(row);
        }
      }
    } catch (e) {
      showToast(e.message, "bad");
    }
  }

  async function checkPractice(sub) {
    if (!state.pracTask || state.pracSubmitting) return;
    state.pracSubmitting = true;
    try {
      const res = await checkTask(state.pracTask.id, sub);
      state.pracTotal += 1;
      if (res.correct) state.pracCorrect += 1;
      $("prac-score").textContent = `Helyes: ${state.pracCorrect} / ${state.pracTotal}`;
      if (!res.correct && state.activeGame) submitActiveProgress(false);
      playSfx(res.correct ? "good" : "bad");
      const fb = $("prac-feedback");
      fb.className = res.correct ? "hint-box" : "err-box";
      if (res.correct) {
        fb.style.borderColor = "var(--good)";
        fb.style.background = "rgba(34,197,94,0.18)";
        fb.style.color = "#bbf7d0";
      } else {
        fb.style = "";
      }
      fb.innerHTML = `<b>${res.correct ? "Helyes!" : "Hibás."}</b> ${res.explanation}`;
      fb.classList.remove("hidden");
    } catch (e) {
      showToast(e.message, "bad");
    } finally {
      state.pracSubmitting = false;
    }
  }

  // ---------- BOOT ----------
  (function boot() {
    const mapSel = $("br-map");
    mapSel.innerHTML = "";
    for (const [k, label] of Object.entries(LocalBrawl.MAPS)) {
      const opt = document.createElement("option");
      opt.value = k; opt.textContent = label;
      mapSel.appendChild(opt);
    }

    for (const [selId, defVal] of [["br-p1-char", "volt"], ["br-p2-char", "bomber"]]) {
      const sel = $(selId);
      sel.innerHTML = "";
      for (const [k, b] of Object.entries(LocalBrawl.BRAWLERS)) {
        const opt = document.createElement("option");
        opt.value = k; opt.textContent = `${b.name} (${b.desc})`;
        sel.appendChild(opt);
      }
      sel.value = defVal;
    }

      const f1TrackSel = $("f1-track");
    if (f1TrackSel && window.F1Game && F1Game.CALENDAR) {
      f1TrackSel.innerHTML = "";
      F1Game.CALENDAR.forEach((tr, idx) => {
        const opt = document.createElement("option");
        opt.value = String(idx);
        opt.textContent = tr.name;
        f1TrackSel.appendChild(opt);
      });
    }

    const rkGameSel = $("rk-game");
    if (rkGameSel) {
      rkGameSel.innerHTML = "";
      GAME_META_LIST.forEach((gm) => {
        const opt = document.createElement("option");
        opt.value = gm.key;
        opt.textContent = gm.name;
        rkGameSel.appendChild(opt);
      });
    }

    setInterval(() => {
      if (state.activeGame && state.studentName) {
        submitActiveProgress(false);
      }
    }, 15000);
  })();
})();
