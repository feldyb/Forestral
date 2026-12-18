# Forestral Birou — plan de implementare

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** O pagină `birou.html` în repo-ul Forestral care face, în browser și pe PC, munca de birou din AS2007 pe un ocol întreg: structură, schemă eco, culegere, validare lme2/PEX, Stare UP, prognoză, cele 60 de liste, salvare/restaurare.

**Architecture:** Module JS fără dependențe, în stilul UMD deja folosit (`as2007-forestral.js`), ca să ruleze și în browser și în Node pentru teste. Logica (import, structură, validare, stocare, prognoză) stă în module pure testate cu `node --test`; `birou.js` e doar interfața. Modelul de date e cel al AS2007: rânduri A (UA) și S (elemente), cu cheile minuscule din `fisaLaAS` / `os*a.xls`.

**Tech Stack:** JavaScript simplu, IndexedDB, SheetJS 0.18.5 și jsPDF 2.5.1 + autotable 3.5.31 din CDN (în browser); Node 22 `node --test`, `xlsx` și `fake-indexeddb` doar ca devDependencies pentru teste.

**Spec:** `docs/superpowers/specs/2026-12-15-forestral-birou-design.md`

## Global Constraints

- `index.html` nu se modifică. Orice schimbare în `forestral-liste.js` păstrează exact comportamentul de pe telefon.
- Fără server, fără framework, fără pas de build; GitHub Pages; aplicația merge offline (PWA, `sw.js`).
- Datele pe PC stau în IndexedDB, nu în `localStorage`.
- `as2007.js`, `as2007-forestral.js`, `as2007_data.json`, `as2007-liste.js` rămân neschimbate, cu o singură excepție: Task 7 adaugă un parametru opțional în `evolutieClaseVarsta`, cu valoare implicită care păstrează rezultatele actuale.
- Fără ecran de parolă/licență, fără cartări și hărți.
- Exportul `os*a/s.xls` trebuie să poată fi reimportat de Forestral (telefon) și de AS2007.
- Datele reale de test (ocolul 5004) stau în `test/date/` și textele de referință AS2007 în `ref/`; ambele în `.gitignore` (repo-ul e public). Testele care au nevoie de ele se sar (`t.skip`) când lipsesc.
- Textele de interfață sunt în română, cu diacritice; mesajele de validare păstrează numărul și textul din `lme2.rtf`.

## Review Focus

1. UA2 cu spațiu în față (`' A'` la subparcele, fără spațiu la terenuri speciale cu FLS ≥ 30): importul, cheia de reunire și exportul trebuie să păstreze forma exactă, altfel aceeași UA apare de două ori. → test în Task 3 și Task 4.
2. Câmpuri goale față de zero: un câmp calculat lăsat gol (VOL, CPC…) trebuie să rămână gol la salvare și export, nu să devină 0, altfel motorul nu-l mai recalculează. → test în Task 4.
3. IndexedDB indisponibil (navigare privată) sau spațiu plin: utilizatorul trebuie să vadă mesajul și să poată salva fișierul JSON, nu să piardă munca în tăcere. → test în Task 4 (backend care aruncă eroare), verificare manuală în Task 8.
4. Același fișier `os*a/s.xls` importat de două ori: nicio UA duplicată, nicio diferență raportată. → test în Task 4.
5. SUP prezent în fișe dar absent din structură, sau UP fără nicio UA: validarea raportează eroarea (1) SUP, listele nu se blochează. → test în Task 5.

---

## Structura fișierelor

| Fișier | Rol |
|---|---|
| `forestral-as.js` (nou) | `fisaLaAS`, `compozitie`, catalogul `LISTE`, `numeFisier`, `pdfLista`, extrase din `forestral-liste.js` |
| `forestral-liste.js` (modificat) | doar interfața listelor de pe telefon, folosește `ForestralAS` |
| `forestral-dbf.js` (nou) | citire DBF FoxPro, structura din `tot<ocol>.dbf` |
| `forestral-import.js` (nou) | `os*a/s.xls` → A/S, fișe JSON telefon → A/S, verificarea NRUA, export xls |
| `forestral-db.js` (nou) | modelul ocolului, stocare (memorie / IndexedDB), backup JSON, reunire |
| `forestral-validare.js` (nou) | regulile lme2 și cheia PEX |
| `as2007.js` (modificat, Task 7) | posibilitatea adoptată în `evolutieClaseVarsta` |
| `as2007-liste.js` (modificat, Task 7) | L305 primește posibilitatea adoptată din context |
| `birou.html`, `birou.css`, `birou.js` (noi) | interfața pentru PC |
| `sw.js`, `manifest.json`, `README.md` | cache, scurtătură, documentație |
| `package.json`, `.gitignore`, `test/*.test.js`, `test/fixtures/` | teste |

## Modelul ocolului (folosit din Task 4 încolo)

```js
{
  versiune: 1,
  cod: '5004',                 // direcție + ocol
  os: '4', denumire: 'Piciorul Bătrân Banciu',
  structura: { ups: [ { up: 4, anj: 2024, anjv: 2014, nrua: 62, sprt: 570.86, stare: 1, period: 1,
                        sups: [ { sup: 'A', spr: 47.41, cic: 100 }, { sup: 'E', spr: 241.27, cic: 0 }, ... ] } ] },
  eco: [ { up: 4, rand: {...} } ],          // introdus manual, câmpuri libere pe rând
  A: [ {adm, up, ua1, ua2, sup, ...} ],     // cheile din fisaLaAS
  S: [ {adm, up, ua1, ua2, elm, ...} ],
  prognoza: { '4': { A: [0, 0, 0, 0] } },  // posibilitatea adoptată: actuală, +10, +20, +30 ani
  modificat: '2026-12-15T21:30:00Z', salvatFisier: null
}
```

Cheia unei UA: `cheieUA(r) = N(r.up) + '|' + N(r.ua1) + '|' + S(r.ua2)` (UA2 netrunchiat la stânga).

---

### Task 1: Infrastructura de teste și extragerea `forestral-as.js`

**Files:**
- Create: `package.json`, `.gitignore`, `forestral-as.js`, `test/fisa-la-as.test.js`, `test/fixtures/fisa-5004-4-12A.json`, `test/fixtures/fisa-5004-4-12A.as.json`
- Modify: `forestral-liste.js`, `index.html` (doar un `<script src="forestral-as.js">` înaintea `forestral-liste.js`; fără altă schimbare)

**Interfaces:**
- Produces: `ForestralAS.fisaLaAS(data) -> {a, s}` (aceeași ieșire ca azi), `ForestralAS.compozitie(data, pSp, pPr)`, `ForestralAS.LISTE` (array `[cod, titlu]`, 60 de intrări), `ForestralAS.numeFisier(p, cod, ext)`, `ForestralAS.pdfLista(doc, cod, titlu, t, p, prima)`. În Node: `require('./forestral-as.js')` cu `AS2007F` injectat prin `require('./as2007-forestral.js')`.

- [ ] **Step 1:** `package.json` cu `"scripts": {"test": "node --test test/"}` și devDependencies `xlsx@0.18.5`, `fake-indexeddb@6`; `.gitignore` cu `node_modules/`, `test/date/`, `ref/`. Copiază în `test/date/5004/` fișierele din arhiva „UP I Piciorul Batran Banciu” (`os5004a.xls`, `os5004s.xls`, `tot5004.dbf`, `l500404_*.XLS`) și în `ref/` textele `lme2.txt`, `PEX.txt`, `MANUTI.txt`. Rulează `npm install`.

- [ ] **Step 2: Fixture-ul de referință, înainte de orice schimbare.** Din `index.html` actual, pe telefon sau în browser, salvează o fișă completă cu cel puțin 3 elemente (UA 12A din UP 4 importată din `os5004a/s.xls`) ca JSON în `test/fixtures/fisa-5004-4-12A.json`, iar ieșirea `ForestralListe.fisaLaAS(data)` din consola browserului în `fisa-5004-4-12A.as.json`.

- [ ] **Step 3: Testul.**

```js
test('fisaLaAS dă aceeași ieșire ca înainte de extragere', () => {
  const data = require('./fixtures/fisa-5004-4-12A.json');
  assert.deepStrictEqual(ForestralAS.fisaLaAS(data), require('./fixtures/fisa-5004-4-12A.as.json'));
});
test('LISTE are 60 de liste, prima 011, ultima 305', () => {
  assert.equal(ForestralAS.LISTE.length, 60);
  assert.equal(ForestralAS.LISTE[0][0], '011'); assert.equal(ForestralAS.LISTE.at(-1)[0], '305');
});
```

- [ ] **Step 4:** `npm test` → FAIL (`Cannot find module '../forestral-as.js'`).
- [ ] **Step 5:** Mută în `forestral-as.js` (UMD, ca `as2007-forestral.js`) funcțiile `compozitie`, `fisaLaAS`, `numeFisier`, `pdfLista` și tabloul `LISTE`, neschimbate. `fisaLaAS` folosește `AS2007F` și `AS2007` primite prin factory, nu `window`. `forestral-liste.js` le citește din `window.ForestralAS`; `window.ForestralListe` păstrează aceleași proprietăți publice.
- [ ] **Step 6:** `npm test` → PASS. Deschide `index.html`, tab „Liste AS2007”: generează L011 și L305 în XLS; fișierele sunt identice octet cu octet cu cele generate înainte de schimbare (compară cu `cmp`).
- [ ] **Step 7:** Commit `extrage forestral-as.js din forestral-liste.js; teste node`.

### Task 2: Citirea DBF și structura din `tot<ocol>.dbf`

**Files:**
- Create: `forestral-dbf.js`, `test/dbf.test.js`

**Interfaces:**
- Produces: `ForestralDBF.citesteDbf(buf: ArrayBuffer|Uint8Array) -> {campuri: [{nume, tip, lung, zec}], randuri: [{...valori, _sters: bool}]}` (C → string trim, cp1250; N → number, gol → 0; L → bool; D → 'YYYYMMDD'; M → număr bloc, fără citire memo). `ForestralDBF.structuraDinTot(randuri) -> {ups: [...]}` în forma din „Modelul ocolului”.

- [ ] **Step 1: Testele.**

```js
test('tot5004: 10 UP-uri, rândurile șterse și UP 0 ignorate', (t) => {
  const s = structura(); // citesteDbf(fs.readFileSync('test/date/5004/tot5004.dbf')) -> structuraDinTot
  assert.deepStrictEqual(s.ups.map((u) => u.up).sort((a, b) => a - b), [1,2,3,4,5,6,7,8,9,10]);
});
test('UP 4: ANJ, NRUA, suprafață, SUP-uri și ciclu', () => {
  const u4 = structura().ups.find((u) => u.up === 4);
  assert.equal(u4.anj, 2024); assert.equal(u4.anjv, 2014); assert.equal(u4.nrua, 62); assert.equal(u4.sprt, 570.86);
  assert.deepStrictEqual(u4.sups.map((x) => [x.sup, x.spr]), [['A',47.41],['E',241.27],['M',281.96],['=',0.22]]);
  assert.equal(u4.sups.find((x) => x.sup === 'A').cic, 100);
});
test('UP 6 are ciclul 110 pe SUP A și ANJ 2015', () => { /* cic 110, anj 2015 */ });
test('câmp N gol devine 0, câmp C cu diacritice cp1250 se citește corect', () => { /* DBF minim construit în test */ });
```

- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implementează. Antet: nr. rânduri la offset 4 (UInt32 LE), lungime antet la 8, lungime rând la 10; descriptori de 32 octeți de la 32 până la `0x0D`; offset-ul câmpului se calculează cumulat (primul octet al rândului e marcajul de ștergere `*`). În `structuraDinTot`: rândurile `TIP=9` cu `UP>0` dau UP-urile (perechile `ELMi/SPRi` nevide = SUP-urile, în ordinea din fișier); `CIC` se ia din rândul `TIP=2` cu același UP și SUP nevid; rândurile `_sters` se ignoră.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `citire DBF FoxPro si structura din tot<ocol>.dbf`.

### Task 3: Import și export `os*a/s.xls`, fișe JSON de pe telefon

**Files:**
- Create: `forestral-import.js`, `test/import.test.js`

**Interfaces:**
- Consumes: `ForestralAS.fisaLaAS` (Task 1), structura din Task 2.
- Produces:
  - `ForestralImport.dinXls(wbA, wbS) -> {A, S}` — wb-uri SheetJS; antetele coborâte la minuscule; valorile numerice păstrate ca numere, textele ca text, celulele goale ca `''`; `ua2` păstrat exact.
  - `ForestralImport.dinFiseTelefon(lista: [{data}]) -> {A, S}` — prin `fisaLaAS`.
  - `ForestralImport.verificaNrUA(structura, A) -> [{up, asteptat, gasit}]` — doar diferențele.
  - `ForestralImport.laXls(A, S, ocol) -> {a: workbook, s: workbook, numeA: 'os<ocol>a.xls', numeS: 'os<ocol>s.xls'}` — aceleași coloane și aceeași ordine ca fișierele AS2007 importate (ordinea se ia dintr-o constantă `COLOANE_A`, `COLOANE_S` copiate din antetele `os5004a/s.xls`).
  - `ForestralImport.cheieUA(r) -> string` (definiția din „Modelul ocolului”).

- [ ] **Step 1: Testele.**

```js
test('os5004: 790 UA, 2423 elemente, NRUA pe UP ca în tot5004', () => {
  const { A, S } = dinXls(wb('os5004a.xls'), wb('os5004s.xls'));
  assert.equal(A.length, 790); assert.equal(S.length, 2423);
  assert.deepStrictEqual(verificaNrUA(structura5004(), A), []);
});
test('ua2 cu spațiu în față se păstrează', () => {
  const { A } = dinXls(...); assert.ok(A.some((r) => /^ [A-Z]$/.test(r.ua2)));
});
test('export -> reimport dă aceleași A și S', () => {
  const x = dinXls(...); const w = laXls(x.A, x.S, '5004');
  assert.deepStrictEqual(dinXls(rescrieSiCiteste(w.a), rescrieSiCiteste(w.s)), x); // XLSX.write biff8 + XLSX.read
});
test('fișa telefonului importată dă aceleași A/S ca fisaLaAS', () => { /* fixture Task 1 */ });
test('verificaNrUA raportează UP-ul cu o UA lipsă', () => {
  const { A } = dinXls(...); const fara = A.filter((r, i) => i !== A.findIndex((x) => x.up == 4));
  assert.deepStrictEqual(verificaNrUA(structura5004(), fara), [{ up: 4, asteptat: 62, gasit: 61 }]);
});
```

- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implementează cu `XLSX.utils.sheet_to_json(sh, { defval: '', raw: true })`; în browser `XLSX` e global, în Node se primește prin factory.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `import/export os*a/s.xls si fise telefon`.

### Task 4: Stocarea ocolului, backup JSON, reunire

**Files:**
- Create: `forestral-db.js`, `test/db.test.js`

**Interfaces:**
- Consumes: `cheieUA` (Task 3).
- Produces:
  - `ForestralDB.ocolNou({cod, os, denumire}) -> Ocol` (modelul de mai sus, liste goale, `prognoza: {}`).
  - `ForestralDB.deschide(backend) -> Promise<Depozit>`; `Depozit = { lista() -> Promise<[{cod, denumire, modificat}]>, citeste(cod) -> Promise<Ocol|null>, scrie(ocol) -> Promise<void>, sterge(cod) -> Promise<void> }`. `scrie` actualizează `modificat`.
  - Backend-uri: `ForestralDB.memorie()` și `ForestralDB.indexedDB(nume = 'forestral-birou')` (un object store `ocoale`, keyPath `cod`). Erorile backend-ului se propagă ca `Error` cu `cod: 'STOCARE'` și mesajul original.
  - `ForestralDB.laJSON(ocol) -> string`, `ForestralDB.dinJSON(text) -> Ocol` (aruncă `Error` cu `cod: 'FORMAT'` la versiune necunoscută sau JSON stricat).
  - `ForestralDB.reuneste(ocol, {A, S}) -> {adaugate: number, identice: number, conflicte: [{cheie, existent: {a, s}, nou: {a, s}}]}` — adaugă UA-urile noi și elementele lor; nu modifică UA-urile existente; `aplicaConflict(ocol, conflict, 'nou'|'existent')` înlocuiește A și S ale UA-ului.

- [ ] **Step 1: Testele** (pe `memorie()` și pe `indexedDB()` cu `fake-indexeddb/auto`):

```js
test('scrie -> citeste dă același ocol, câmpurile goale rămân goale', async () => {
  const o = ocolNou({ cod: '5004', os: '4', denumire: 'x' }); o.A.push({ up: 4, ua1: 1, ua2: ' A', vol: '' });
  const d = await deschide(backend); await d.scrie(o);
  assert.equal((await d.citeste('5004')).A[0].vol, '');
});
test('același import de două ori: 0 adăugate, 790 identice, 0 conflicte', () => { /* os5004 */ });
test('UA modificată apare ca un singur conflict', () => { /* schimbă tp la o UA */ });
test("' A' și 'A' sunt UA-uri diferite", () => { /* două chei distincte */ });
test('laJSON/dinJSON păstrează tot; versiune 99 -> eroare FORMAT', () => {});
test('backend care aruncă la scriere -> Error cu cod STOCARE', async () => {});
```

- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implementează. Compararea UA-urilor la reunire: A și lista S ale UA-ului, cu valori comparate ca text după `String(v).trim()`.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `stocarea ocolului in IndexedDB, backup JSON, reunire la import`.

### Task 5: Validarea — regulile pe câmp (lme2 1–59)

**Files:**
- Create: `forestral-validare.js`, `test/validare-camp.test.js`

**Interfaces:**
- Consumes: modelul A/S, structura (Task 2).
- Produces: `ForestralValidare.valideaza(A, S, structura, up?) -> [{nr: number, cod: string, mesaj: string, up, ua1, ua2, elm?: string, camp: string}]`; `ForestralValidare.REGULI` = `[{nr, cod, mesaj}]` cu toate cele 128 de intrări din lme2 (Task 6 completează verificările); `ForestralValidare.stareUP(erori, up) -> 'corect'|'cu erori'`.

- [ ] **Step 1: Testele.**

```js
test('ocolul 5004 (stare „corect” în AS2007) nu are erori pe câmp', () => {
  const e = valideaza(A5004, S5004, struct5004).filter((x) => x.nr <= 59);
  assert.deepStrictEqual(e, []);
});
test('(1) SUP care nu e în structura UP-ului', () => {
  const A = clona(A5004); A.find((r) => r.up == 4).sup = 'Q';
  assert.ok(valideaza(A, S5004, struct5004).some((x) => x.nr === 1 && x.up == 4 && x.camp === 'sup'));
});
test('(2) F în afara listei admise (ex. 104)', () => {});
test('(3) FLS 18 respins, 17 acceptat', () => {});
test('UP fără nicio UA nu aruncă excepție', () => { assert.doesNotThrow(() => valideaza([], [], struct5004, 4)); });
// câte un test pe fiecare regulă 1–59, cu o valoare respinsă și una acceptată la limită, luate din ref/lme2.txt
```

- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implementează fiecare regulă 1–59 ca intrare `{nr, cod, mesaj, verifica(a|e, ctx) -> camp|null}` cu valorile admise copiate din `ref/lme2.txt` (de ex. (1) SUP: `A,B,D,I,J,L,G,C,Q,W,Z,Y,X,V,U,M,E,K,O,blanc` și existent în structură; (2) F: `101-103, 201-203, 301-313, 401-408, 501, 502, 601-607, 701, 801`; (3) FLS: `11-17, 21-25, 31-40, 45, 51, 52`). Mesajul = textul coloanei „Mesajul de eroare” din lme2.
- [ ] **Step 4:** `npm test` → PASS. Dacă o regulă dă erori pe 5004, regula e greșit interpretată: recitește lme2 și, unde textul e ambiguu, codul `valid.prg` din `sursa_recuperata_as2007.txt` (din `AS2007_proiect_complet.zip`; copiază-l în `ref/`).
- [ ] **Step 5:** Commit `validare lme2: regulile pe camp`.

### Task 6: Validarea încrucișată (lme2 60–128) și cheia PEX

**Files:**
- Modify: `forestral-validare.js`
- Create: `test/validare-incrucisata.test.js`

**Interfaces:**
- Produces: `ForestralValidare.cheiePEX(tp: string, elmMax: string, mrgMax: number) -> string` (4 caractere, spațiu pentru „_”) și `ForestralValidare.CHEI_PEX_VALIDE: Set<string>`; regulile 60–128 adăugate în `REGULI` (inclusiv (108) LP1-PEX care folosește `cheiePEX`).

- [ ] **Step 1: Testele.**

```js
test('5004 nu are nicio eroare (toate regulile)', () => { assert.deepStrictEqual(valideaza(A5004, S5004, struct5004), []); });
test('PEX: TP 5611, MO mrg 3 -> "56 0"', () => assert.equal(cheiePEX('5611', 'MO', 3), '56 0'));
test('PEX: TP 9311, PLA mrg 3 -> "91 1"; mrg 2 -> "91 2"', () => {});
test('PEX: ELMMAX SA, mrg 4 -> "SA 0"', () => {});
test('PEX: ELMMAX PLY -> "PLY0"', () => {});
test('PEX: ELMMAX TEM -> "02 0"', () => {});
// câte un test pe fiecare regulă 60–128: o UA corectă din 5004 stricată pe combinația din lme2 dă exact eroarea nr. respectivă
```

- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implementează `cheiePEX` după cele 9 condiții din `ref/PEX.txt`, aplicate în ordine, și `CHEI_PEX_VALIDE` din lista de la sfârșitul fișierului (`01_0`…`05_0`, `11_0`…`17_0`, `21_0`…`23_0`, `34_0`…`36_0`, `41_0`…`43_0`, `51_0`…`55_0`, `61_0`…`63_0`, `71_0`…`75_0`, `81_0`…`85_0`, `91_1, 91_2, 92_1, 92_2, 93_1, 93_2, 94_1, 94_2, 95_0, 96_1, 96_2`, `97_0`…`99_0`, `DU_0, PI_0, PLX0, PLY0, PLZ0, SA_0, SC_0`). ELMMAX/MRGMAX = elementul cu proporția maximă din UA. Regulile 60–128 din `ref/lme2.txt`.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `validare lme2: reguli incrucisate si cheia PEX`.

### Task 7: Posibilitatea adoptată în prognoză (L305)

**Files:**
- Modify: `as2007.js` (`evolutieClaseVarsta`), `as2007-liste.js` (`L['305']`, `context`)
- Create: `test/prognoza.test.js`, `docs/as2007/lis305-posibilitate-adoptata.md`

**Interfaces:**
- Produces: `AS2007.evolutieClaseVarsta(r0, ciclu, xxx, adoptat = [0,0,0,0])`; `AS2007L.context(A, S, p)` acceptă `p.prognoza = { [sup]: [p0, p10, p20, p30] }` și L305 îl trimite mai departe.

- [ ] **Step 1: Decompilează logica.** Din `as2007.exe` (`lis305.fxp`), urmărește valoarea citită din `t305mic.valoare` în `tabsup(14, indj)` și locurile unde `tabsup(14, ...)` e folosit; notează în `docs/as2007/lis305-posibilitate-adoptata.md` regula exactă (ce înlocuiește valoarea adoptată: P la scăderea `V − 10·P`, P afișat, sau amândouă; ce se întâmplă la 0). Dacă bytecode-ul nu se poate citi suficient, oprește-te aici și raportează — nu ghici regula.
- [ ] **Step 2: Testele.**

```js
test('fără posibilitate adoptată, L305 pe 5004 UP 4 = l500404_305.XLS', () => {
  assert.deepStrictEqual(lista('305', ctx5004up4()), citesteXls('l500404_305.XLS'));
});
test('adoptat [0,0,0,0] dă exact ce dădea funcția fără parametru', () => {});
test('valoarea adoptată la deceniul 0 schimbă volumele de la deceniul 1 conform regulii din Step 1', () => {
  // valorile așteptate calculate de mână din regula documentată, pe un exemplu mic cu P > 0
});
```

- [ ] **Step 3:** `npm test` → FAIL la al treilea test.
- [ ] **Step 4:** Implementează regula din Step 1.
- [ ] **Step 5:** `npm test` → PASS. Rulează și verificarea completă a listelor existente (`validare_liste` pe 5004 UP 4 și 5005 UP 3): aceleași 59/60 identice ca înainte.
- [ ] **Step 6:** Commit `posibilitatea adoptata in prognoza (L305)`.
- [ ] **Step 7:** Când Bogdan trimite o listă 305 din AS2007 cu posibilitate adoptată nenulă, adaugă-o ca test și compar-o.

### Task 8: `birou.html` — ocol, import, structură, schemă eco, salvare

**Files:**
- Create: `birou.html`, `birou.css`, `birou.js`
- Modify: `sw.js` (`CACHE_NAME = 'forestral-v7'`, adaugă `birou.html`, `birou.css`, `birou.js`, `forestral-as.js`, `forestral-dbf.js`, `forestral-import.js`, `forestral-db.js`, `forestral-validare.js`), `manifest.json` (`shortcuts`: „Forestral Birou” → `birou.html`), `README.md`

**Interfaces:**
- Consumes: Task 2, 3, 4.
- Produces: `window.Birou = { ocol, salveaza(), arata(sectiune), marcheazaModificat() }` folosit de Task 9–10; secțiunile din meniul lateral: `ocol`, `structura`, `eco`, `culegere`, `validare`, `stare`, `prognoza`, `liste`, `salvare`.

- [ ] **Step 1:** Aspectul din spec (secțiunea 7): bară de sus cu „Ocol · UP · Stare”, meniu lateral, zonă de lucru; tema închisă a Forestral; lățime minimă 1024 px.
- [ ] **Step 2: Ocol:** listă ocoale salvate, „Ocol nou” (cod, O.S., denumire), „Deschide”, „Șterge” (cu confirmare). Import: alegere de fișiere multiple; `os*a.xls` + `os*s.xls` → reunire (Task 4) cu ecran de conflicte (stânga existent, dreapta nou, buton pe fiecare); `tot*.dbf` → structură + raportul `verificaNrUA`; `.json` cu câmpul `versiune` → ocol întreg (`dinJSON`, cu confirmare dacă există deja); `.json` fără `versiune` = fișe salvate din Forestral de pe telefon → `dinFiseTelefon` + reunire.
- [ ] **Step 3: Structură:** tabel UP (ANJ, ANJV, PERIOD, NRUA calculat din fișe, SPRT) și, pe UP-ul selectat, SUP-uri (sup, suprafață, ciclu), editabile.
- [ ] **Step 4: Schemă eco:** tabel editabil pe UP, rânduri libere (cod, descriere, suprafață); fără import.
- [ ] **Step 5: Salvare:** salvare automată în IndexedDB la 2 s după ultima modificare; „Salvează copie” → `ocol_<cod>_<AAAA-LL-ZZ>.json`; „Restaurează”; Ctrl+S = salvează copie; avertizare la închiderea filei dacă au fost modificări după ultima copie. La eroare `STOCARE`: bandă roșie „Datele nu se pot salva în browser. Salvează o copie în fișier.” cu butonul de salvare.
- [ ] **Step 6: Verificare manuală** (în Chrome, `npx serve .`): import `os5004a/s.xls` + `tot5004.dbf` → 10 UP-uri, 790 UA, niciun raport NRUA; reîmprospătează pagina → ocolul e tot acolo; reimportă aceleași xls → „0 adăugate, 790 identice”; în fereastră privată cu stocarea blocată apare banda roșie; `index.html` se comportă ca înainte.
- [ ] **Step 7:** Commit `Forestral Birou: ocol, import, structura, schema eco, salvare`.

### Task 9: Culegerea

**Files:**
- Modify: `birou.js`, `birou.css`
- Create: `test/birou-culegere.test.js` (logica pură din culegere, exportată ca `Birou._culegere`)

**Interfaces:**
- Consumes: `AS2007F.calcUA(ua, elems)`, `ForestralImport.cheieUA`.
- Produces: `Birou._culegere.calculeaza(a, s) -> {s: elementeCuCalcul, diferente: [{elm, camp, introdus, calculat}]}` — completează doar câmpurile goale (CPC, HMC, DMC, VOL, CRSC, VEXPR, VEXTC, VEXIG, VEXRA, VEXCU), ca `fisaLaAS`; raportează câmpurile introduse care diferă de calcul.

- [ ] **Step 1: Testul.** `calculeaza` pe o UA din 5004 cu câmpurile calculate șterse reface exact valorile din `os5004s.xls`; o UA neatinsă dă `diferente: []`.
- [ ] **Step 2:** `npm test` → FAIL. **Step 3:** Implementează. **Step 4:** `npm test` → PASS.
- [ ] **Step 5: Interfața:** tabelul UA-urilor UP-ului curent (UA, SUP, FLS, TS, TP, SPR, compoziție), filtrabil; dedesubt fișa UA selectate pe secțiunile telefonului (Identificare, Relief & Sol, Arboret, Semințiș) și grila elementelor. Enter/Tab = câmpul următor, Shift+Tab = anterior; F2 = UA nouă; F3 = element nou; F9 = calculează UA curentă (celulele care diferă, cu fundal galben și valoarea calculată în tooltip); Delete pe rând = ștergere cu confirmare.
- [ ] **Step 6: Verificare manuală:** introdu o UA nouă doar din tastatură, cu 2 elemente, F9, apoi export `os5004a/s.xls` și import în `index.html` de pe telefon: UA apare cu aceleași valori.
- [ ] **Step 7:** Commit `Forestral Birou: culegere cu tastatura si calcul`.

### Task 10: Validare, Stare UP, Prognoză, Liste

**Files:**
- Modify: `birou.js`, `birou.css`, `forestral-as.js` (`pdfLista` primește al 7-lea parametru opțional `mod`)
- Create: `test/pdf-margini.test.js`

**Interfaces:**
- Produces: `ForestralAS.pdfLista(doc, cod, titlu, t, p, prima, mod = 'telefon')`, `mod` ∈ `'telefon' | 'final' | 'conferinta'`. `'telefon'` = marginile de azi (8 mm stânga/dreapta). `'conferinta'` = 20 mm stânga, 8 mm dreapta pe toate paginile. `'final'` = 20 mm stânga pe paginile impare, 20 mm dreapta pe cele pare, 8 mm pe partea opusă.
- Consumes: `ForestralValidare.valideaza`, `stareUP` (Task 5–6), `AS2007L.context/lista`, `ForestralAS.LISTE/pdfLista/numeFisier` (Task 1), `p.prognoza` (Task 7).

- [ ] **Step 0: Marginile PDF.** Test: cu un `doc` fals care înregistrează `margin` primit de `autoTable` (și numărul paginii din `didDrawPage`), `mod` omis dă `{left: 8, right: 8}`; `'conferinta'` dă `left: 20` pe paginile 1 și 2; `'final'` dă `left: 20` pe pagina 1 și `right: 20` pe pagina 2. `npm test` → FAIL; implementează prin `margin` funcție de pagină în `didDrawPage`/`willDrawPage`; `npm test` → PASS; L011 din `index.html` rămâne identic.
- [ ] **Step 1: Validare:** buton „Validează UP”; lista erorilor `(nr) COD — mesaj — UA — câmp`; clic → Culegere cu câmpul selectat.
- [ ] **Step 2: Stare UP:** „corect” / „cu N erori”, afișat și în bara de sus; se recalculează la fiecare salvare.
- [ ] **Step 3: Prognoză:** tabel pe SUP (SUP, Elemente, Valori) cu mesajul „Introduceți posibilitatea adoptată” și rândurile „Actuala amenajare”, „După 10 ani”, „După 20 ani”, „După 30 ani”; valorile se salvează în `ocol.prognoza[up][sup]`; gol = 0.
- [ ] **Step 4: Liste:** catalogul `ForestralAS.LISTE`; pe fiecare XLS și PDF, plus „Toate”; opțiune „Proiect final” (margine stângă la paginile impare, dreaptă la pare) / „Conferință” (margine stângă pe toate); cât UP-ul are erori, butoanele sunt dezactivate, cu textul „UP-ul are erori de validare” (ca în AS2007). `p` = `{ocol: cod, os, up, cic: din structură, prognoza: ocol.prognoza[up]}`.
- [ ] **Step 5: Verificare manuală:** pe 5004 UP 4 generează toate listele în XLS și compară-le cu `l500404_*.XLS` folosind scriptul de validare existent: același rezultat ca în Forestral de pe telefon (59/60 identice; L102 VG1/PD cunoscut). Strică o UA → listele se dezactivează; repar-o → se activează.
- [ ] **Step 6:** Commit `Forestral Birou: validare, stare UP, prognoza, liste`.

### Task 11: Verificarea finală

- [ ] **Step 1:** `npm test` → toate trec.
- [ ] **Step 2:** Ciclul complet pe 5004, într-un profil de browser curat: import xls + dbf → validare (0 erori) → o modificare → liste → copie JSON → șterge ocolul → restaurează din JSON → aceleași liste.
- [ ] **Step 3:** Offline: după prima încărcare, cu rețeaua oprită din DevTools, `birou.html` se deschide și generează o listă.
- [ ] **Step 4:** `index.html` pe telefon (sau emulare mobilă): import, fișă, liste — la fel ca înainte.
- [ ] **Step 5:** Actualizează `README.md` (secțiunea „Forestral Birou”: cum se deschide, ce importă, cum se face copia de siguranță). Commit și push.
