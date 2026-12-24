# 🌲 Forestral — Fișă Descriere Silvică

Aplicație mobilă PWA pentru completarea fișelor de descriere silvică în teren, cu sau fără internet.

---

## 📱 Funcționalități

- **Import din AS2007** — încarcă fișierele XLS exportate (OSxxxxA.XLS și OSxxxxS.XLS) și completează automat fișa
- **Completare manuală** — toate câmpurile standardului silvic românesc
- **Export formular** — generează fișa vizuală gata de printat (HTML)
- **Salvare JSON** — salvează și reîncarcă date între sesiuni
- **Salvare automată** — datele se păstrează în browser
- **Funcționare offline** — după prima deschidere nu mai ai nevoie de internet
- **Liste AS2007 (Excel și PDF)** — din fișele din „Listă Fișe” generează toate cele 60 de liste ale amenajamentului (L011…L305, inclusiv L21x, posibilitatea L101/L102/L1021/L301), cu aceleași reguli ca AS2007; o listă sau toate odată, în .xls sau .pdf
- **Calcule AS2007** — în tab-ul Elemente: CPC, HMC, DMC, VOL (la INV=1), CRSC și volumele de extras (VEXPR, VEXTC, VEXIG, VEXRA, VEXCU), cu algoritmii recuperați din AS2007; la fișele importate marchează valorile care diferă de calcul

---

## 🗂️ Secțiuni

| Tab | Conținut |
|-----|----------|
| Import DB | Încarcă fișierele XLS din AS2007 |
| Identificare | ISJ, OS, UP, UA, suprafețe, categorii funcționale |
| Relief & Sol | Relief, expunere, înclinare, sol, tip stațiune, tip pădure |
| Arboret | Vârste, urgențe, compoziție tel, subarboret |
| Semințiș | Specii și proporții semințiș utilizabil |
| Elemente | Date dendrometrice pe elemente (ELM) |
| Export | Export formular vizual, salvare/încărcare JSON |
| Liste AS2007 | Parametrii ocolului (cod, O.S., UP, ciclu pe SUP) și generarea listelor în Excel/PDF |

---

## 🖥️ Forestral Birou (PC)

Pagina **`birou.html`** face în browser, pe calculator, munca de birou din AS2007 pe un ocol întreg. Se deschide din aceeași adresă (`…/birou.html`) sau din scurtătura „Forestral Birou” a aplicației instalate. Partea de telefon (`index.html`) rămâne neschimbată.

- **Ocol** — ocol nou sau deschiderea unuia salvat; import `os<ocol>a.xls` + `os<ocol>s.xls` (fișele AS2007), `tot<ocol>.dbf` (structura: UP-uri, SUP-uri, suprafețe, ciclu), fișele salvate din Forestral pe telefon (.json) sau o copie a ocolului (.json). La reimport, UA-urile identice nu se dublează; cele diferite se arată una lângă alta și alegi care rămâne.
- **Structură OS/UP/SUP** și **schemă eco-tipologică** (introdusă manual).
- **Culegere** — tabelul UA-urilor UP-ului și fișa UA, din tastatură: Enter = câmpul următor, F2 = UA nouă, F3 = element nou, F9 = calcul AS2007 (câmpurile calculate goale se completează, cele care diferă de calcul se colorează galben), Ctrl+S = copie în fișier.
- **Validare** — regulile din lista de erori AS2007 (lme2, 128 de coduri) și cheia PEX; clic pe eroare duce la câmp. Avertismentele (a) nu blochează.
- **Stare UP** — „corect” sau „cu N erori”; listele se generează doar când UP-ul e corect, ca în AS2007.
- **Prognoză (L30.5)** — posibilitatea adoptată pe SUP și deceniu. *Valorile se păstrează, dar lista 305 nu le folosește încă (regula din AS2007 e în verificare).*
- **Liste** — cele 60 de liste, una sau toate, Excel și PDF. PDF-ul arată ca în AS2007 (macheta originală) la listele verificate: L011, L026, L030, L041, L042, L090, L101, L101.1, L102, L102.1, L130.1, L130.2, L140, L140.1, L160, L21.I și listele de UA-uri L21.1, L21.1.1, L21.3, L21.5, L21.6, L21.8, L21.9, L21.A, L21.B, L21.H; celelalte ies ca tabel, „proiect final” (margini alternante) sau „conferință”.
- **Salvare** — automat în browser (IndexedDB); **copia în fișier (.json) e responsabilitatea ta**: browserul poate șterge datele. Export `os<ocol>a/s.xls` pentru AS2007 sau telefon.

Validat pe ocolul 5004 (10 UP, 790 UA): niciuna dintre UA-urile marcate „corect” de AS2007 nu dă erori; 53 de liste ale UP 4 identice celulă cu celulă cu cele din AS2007.

Teste: `npm install && npm test` (date reale în `test/date/`, neincluse în repo); verificarea din browser: `python3 test/tools/e2e_birou.py`.

---

## 🚀 Instalare ca aplicație

1. Deschide link-ul în **Safari (iPhone)** sau **Chrome (Android)**
2. **iPhone:** butonul Share → *Add to Home Screen*
3. **Android:** meniu (⋮) → *Add to Home Screen*

Aplicația se instalează cu iconița Forestral și funcționează complet offline.

---

## 📁 Fișiere

```
index.html      — aplicația principală
manifest.json   — configurație PWA
sw.js           — service worker (cache offline)
as2007.js       — motorul de calcul AS2007 (fără dependențe)
as2007-forestral.js — legătura motorului cu fișa (calcul pe UA)
as2007_data.json    — tabelele de calcul extrase din as2007.exe
icon-192.png    — icoană 192×192
icon-512.png    — icoană 512×512
birou.html, birou.css, birou.js — Forestral Birou (PC)
forestral-as.js       — partea comună: fișă → rânduri AS2007, catalogul listelor, PDF
forestral-dbf.js      — citire DBF FoxPro, structura din tot<ocol>.dbf
forestral-import.js   — import/export os<ocol>a/s.xls, fișe de pe telefon
forestral-db.js       — ocolul: stocare IndexedDB, copie JSON, reunire la import
forestral-validare.js — validarea lme2 și cheia PEX
forestral-culegere.js — calculul unei UA la culegere (F9)
as2007-pdf.js         — desenarea unui raport după macheta FoxPro (FRX) a AS2007
as2007-pdf-liste.js   — adaptoarele listelor pentru machete (ce listă arată ca în AS2007)
as2007_machete.json/.js — machetele celor 60 de liste, extrase din as2007.exe (test/tools/extrage-machete.py)
```

---

## 🛠️ Tehnologii

- HTML / CSS / JavaScript vanilla
- SheetJS (XLSX) pentru import fișiere Excel
- PWA cu Service Worker pentru funcționare offline
- localStorage pentru salvare automată

## 🧮 Calcule AS2007 — validare

Algoritmii au fost verificați pe două ocoale (5004 și 5005, ~4.700 elemente): CPC, HMC, DMC, VOL, CRSC, VEXTC, VEXCU — 100% identice cu AS2007; VEXPR, VEXIG, VEXRA — peste 99% (diferențele rămase sunt UA-uri cu date nerecalculate în AS2007). Nu înlocuiește AS2007 pentru lucrări oficiale.

---

*Dezvoltat pentru uz intern silvic — România 🇷🇴*


---

## 📋 Liste AS2007 pentru un ocol nou

1. Completează fișele (Identificare, Relief & Sol, Arboret, Semințiș, Elemente) și salvează fiecare UA în **Listă Fișe**. Câmpurile calculate (CPC, HMC, DMC, VOL la INV=1, CRSC, volume de extras) pot rămâne goale — se calculează automat.
2. Deschide tab-ul **Liste AS2007**: cod ocol (ex. 5004), număr O.S., UP și ciclul pentru fiecare SUP cu produse principale (ex. A = 100 / 120).
3. Descarcă o listă (XLS / PDF) sau **Toate listele** (un .xlsx cu câte o foaie pe listă, sau un PDF cu toate).
4. Exportul „Listă Fișe” în format AS (os<ocol>a.xls / os<ocol>s.xls) se poate reîncărca oricând.



## Forestral Birou pentru Windows (.exe)

`desktop/` împachetează Birou ca aplicație Windows (Electron), fără browser și fără internet: bibliotecile (xlsx, jsPDF) sunt incluse,
PDF-urile și fișierele Excel se salvează prin „Salvare ca”, datele rămân pe calculator (%APPDATA%\Forestral Birou).

**Legătura cu AS2007:** „📁 Deschide folderul AS2007” (ecranul Ocol) citește direct tabelele AS2007 `os<ocol>.dbf` (fișe + 8 elemente pe UA),
`osc<ocol>.dbf` (valori calculate) și `tot<ocol>.dbf` (structura). „Exportă pentru AS2007” (ecranul Salvare) scrie `os<ocol>.dbf` + `osc<ocol>.dbf`
într-un folder separat, pe care AS2007 îl preia cu **Utilitare → Import UP selectat** (înlocuiește UP-ul ales; UP-ul trebuie să existe în structura AS2007).
La fiecare modificare în `main`, GitHub Actions (`.github/workflows/birou-exe.yml`) construiește `Forestral-Birou.exe` (portabil)
și îl pune la **Releases → „Forestral Birou (Windows) — ultima versiune”**.

Local: `cd desktop && npm install && npm start` (pornește aplicația), `npm run exe` (construiește .exe, pe Windows),
`xvfb-run -a node e2e.js` (test automat: import 5004, L011 identic cu AS2007, datele rămân după repornire).
