# Forestral Birou — AS2007 în browser, pentru PC

Data: 2026-12-15 · Repo: github.com/feldyb/Forestral · Stare: propunere, de aprobat

## 1. De ce

AS2007 (Visual FoxPro 9, ICAS, 2009) merge tot mai greu pe calculatoarele actuale: cere runtime-ul VFP și componente OCX vechi, are calea `C:\PROGRAM FILES\AS2007` scrisă în cod (pe Windows 64 de biți instalatorul pune programul în `Program Files (x86)`) și are un ecran de licențiere. Bogdan vrea ca munca de la birou pe un ocol întreg (structură, culegere, validare, liste pentru conferință și proiectul final) să se facă din browser, ca extensie a Forestral, fără să strice aplicația de teren.

## 2. Ținte

- O pagină nouă `birou.html` în repo-ul Forestral, gândită pentru PC (ecran lat, tastatură, mouse), care funcționează offline ca PWA.
- Fluxul din manualul AS2007 (MANUTI): selectare ocol → structura OS/UP/SUP → schema eco-tipologică → prelucrări pe UP (culegere, validare, Stare UP, calcule, liste) → salvare/restaurare.
- Rezultate identice cu AS2007 pentru calcule și liste, folosind motorul deja validat.
- Circulația datelor telefon ↔ PC prin fișiere, fără server.

## 3. Ce nu face (non-ținte)

- Nu modifică `index.html` (aplicația de teren). Singura schimbare permisă în codul comun e una care nu schimbă comportamentul pe telefon.
- Fără server, conturi, sincronizare automată sau lucru simultan al mai multor oameni.
- Fără ecranul de parolă/licență al AS2007.
- Fără cartări grafice și hărți în prima versiune.

## 4. Ce ar însemna eșec, chiar dacă „merge”

- Listele sau calculele dau altceva decât AS2007 pe ocoalele de test 5004 și 5005.
- Se pierd date: un ocol întreg dispare la golirea cache-ului, fără copie.
- Exportul nu mai poate fi deschis în AS2007 sau în Forestral de pe telefon.
- Culegerea e mai lentă decât în AS2007 (obligă la mouse pentru fiecare câmp).

## 5. Constrângeri

- JavaScript simplu, fără framework și fără pas de build, ca restul proiectului; găzduire GitHub Pages.
- Bibliotecile deja folosite: SheetJS (xlsx 0.18.5), jsPDF + autotable.
- `localStorage` (~5 MB) nu ajunge pentru un ocol: datele pe PC stau în IndexedDB.
- Modelul de date este cel al AS2007: rânduri „A” (descrierea UA, câmpurile din `fisaLaAS`) și rânduri „S” (elemente), adică exact ce primește `AS2007L.context(A, S, p)` și ce conțin `os*a.xls` / `os*s.xls`.

## 6. Variante luate în calcul

| | Variantă | Pentru | Contra |
|---|---|---|---|
| A | `index.html` se adaptează pe ecran mare | o singură pagină | fișier de 236 KB și mai mare; orice schimbare pentru PC poate strica telefonul |
| **B** | **pagină nouă `birou.html`, motor comun** | **telefonul rămâne neatins; interfață făcută pentru PC; ceva util repede** | **culegerea fișei există în două forme (formular pe telefon, tabel pe PC)** |
| C | rescriere Forestral pe module, apoi A | arhitectura cea mai curată | cel mai mult de muncă, fără câștig vizibil mult timp |

**Aleasă: B** (decizia lui Bogdan, 15.12.2026).

## 7. Cum arată pentru utilizator

```
┌ Forestral Birou ─────────────── Ocol 5005 · UP 3 · Stare: 4 erori ┐
│ Ocol        │  UA     SUP FLS  TS   TP    SPR   ELM  ...          │
│ Structură   │  1A      A   11  5133 5611  12.3  FA 7 ...          │
│ Schema eco  │  1B      A   11  ...                                │
│ Culegere ◀  │  ...                                                │
│ Validare    │ ─────────────────────────────────────────────────── │
│ Stare UP    │  Elementele UA 1A:  ELM MRG PRP VRT DM HM CP ...    │
│ Liste       │                                                     │
│ Salvare     │  [F2 UA nouă] [F3 element] [F9 calcul] [Ctrl+S]     │
└─────────────┴─────────────────────────────────────────────────────┘
```

- **Ocol:** creare ocol nou (cod direcție+ocol, denumire O.S.), deschidere ocol existent din lista celor salvate, import.
- **Structură OS/UP/SUP:** UP-urile, subunitățile (SUP) cu suprafețe și ciclu — „totalul de control”. Înlocuiește câmpurile din tab-ul „Liste AS2007” de pe telefon.
- **Schema eco-tipologică:** tabel pe UP.
- **Culegere:** tabel cu UA-urile UP-ului curent; sub el, fișa UA selectate pe secțiuni (aceleași câmpuri ca pe telefon) și grila elementelor. Enter/Tab trece la câmpul următor, ca în AS2007. Câmpurile calculate (CPC, HMC, DMC, VOL, CRSC, VEX*) se completează cu motorul la cerere și se marchează când diferă de valoarea introdusă.
- **Validare:** regulile din `lme2.rtf` (≈128 de coduri: SUP, F, FLS, GF-FCT, RLF … FLS-TS-TP-SOL), cu același număr și text de mesaj; listă de erori, clic pe eroare duce la câmp. Plus cheia PEX din `PEX.rtf`.
- **Stare UP:** „corect” / „cu erori”; listele finale se generează doar când UP-ul e corect (ca în AS2007); în rest, doar listele de lucru.
- **Liste:** cele 60, una sau toate, Excel și PDF, cu „proiect final” (margini alternante) sau „conferință”.
- **Prognoza (L30.5):** ca formularul `prognoza.scx` din AS2007: un tabel pe SUP (coloanele SUP, Elemente, Valori) cu mesajul „Introduceți posibilitatea adoptată”, pentru actuala amenajare și după 10, 20 și 30 de ani. Valorile se păstrează în ocol și intră în lista 305. Lăsate goale (0, ca în AS2007), lista folosește posibilitatea calculată, cum face acum `as2007-liste.js`.
- **Salvare/restaurare:** un fișier `.json` cu tot ocolul; avertizare dacă de la ultima salvare au trecut modificări.

## 8. Date și fișiere

- `forestral-db.js` (nou): stocare IndexedDB — ocoale, UP, SUP, schema eco, rânduri A și S; folosit doar de `birou.html`.
- `forestral-validare.js` (nou): regulile lme2 + PEX, funcție pură `valideaza(A, S, structura) → [{cod, mesaj, ua, camp}]`.
- `birou.html` + `birou.js` (noi): interfața.
- Refolosite fără schimbări: `as2007.js`, `as2007-forestral.js`, `as2007_data.json`, `as2007-liste.js`.
- `forestral-liste.js` citește acum din formularul telefonului; se extrage din el partea comună (conversia fișă → A/S și exportul xls/pdf) fără să se schimbe ce face pe telefon.
- `sw.js`: se adaugă fișierele noi în cache.

**Import:** `os*a.xls` + `os*s.xls` (format existent, tot ocolul într-o pereche de fișiere); fișierele JSON ale Forestral de pe telefon; `tot<ocol>.dbf` pentru structură.

**Structura din `tot<ocol>.dbf`** (decodificată pe ocolul 5004):
- rând `TIP=9`, câte unul pe UP: `ANJ` (anul amenajamentului), `ANJV` (amenajamentul anterior), `NRUA`, `SPRT` (suprafața UP), `STARE`, `PERIOD`, iar în perechile `ELMi/SPRi` lista SUP-urilor cu suprafața lor (inclusiv codurile `=` și `*`);
- rânduri `TIP=1` și `TIP=2`, pe UP și SUP (și cu SUP gol = total UP): compoziția pe specii, ca perechi specie/suprafață; `CIC` (ciclul) stă pe rândul `TIP=2` al SUP-ului.
- Rândurile marcate ca șterse se ignoră. Pe 5004, `NRUA` coincide cu numărul de UA din `os5004a.xls` pe fiecare UP (verificare la import).
- Ce înseamnă exact `TIP=1` față de `TIP=2`, `STARE` și codurile `=`/`*`: de confirmat din cod (`gestup.prg`, `aducup.prg`) înainte de export înapoi în `.dbf`. Pentru citire nu e nevoie.
**Reunire la import:** UA-urile se recunosc după cheia UP + UA1 + UA2. Cele noi se adaugă. Dacă o UA există deja și diferă, se arată ambele variante și utilizatorul alege (decizia mea).
**Export:** `os*a/s.xls` (pentru AS2007 și telefon), JSON-ul complet al ocolului, listele.

## 9. Testare

- Date de test: ocolul 5004 complet (10 UP, 790 UA, 2423 elemente, `tot5004.dbf`, listele UP 4 în Excel și PDF) și ocolul 5005 (UP 3).
- Calcule și liste: pe datele ocoalelor 5004 (UP 4) și 5005 (UP 3), comparate celulă cu celulă cu listele AS2007, ca până acum.
- Validare: fișe corecte (fără erori) și fișe stricate intenționat, câte una pe regulă.
- Ciclu complet: import xls → modificare → export → reimport pe telefon, fără pierderi.

**Prognoza — ce e confirmat și ce nu.** Confirmat din `as2007.exe`: formularul lucrează pe tabelul `t305mic` (sup, nume, valoare), valoarea introdusă ajunge în `tabsup(14, sup)`, iar câmpurile `posca1..posca3` și rândurile „Posibilitate adoptată (Actuala amenajare / După 10 / 20 / 30 ani)” vin din `lis305.prg`. Neconfirmat: cum anume înlocuiește valoarea adoptată posibilitatea calculată la scăderea volumelor între decenii (azi `V − 10·P` în `evolutieClaseVarsta`). Se lămurește din codul decompilat al `lis305` și se verifică pe o listă 305 din AS2007 cu posibilitate adoptată nenulă. Pe UP 4 din 5004, P = 0 la toate deceniile, deci nu ajunge ca test.

## 10. Decizii luate de mine (de verificat)

- Numele „Forestral Birou” și fișierul `birou.html`.
- Datele stau în modelul A/S al AS2007, nu în modelul de formular al telefonului.
- Scurtăturile de tastatură (F2, F3, F9, Ctrl+S).
- Cartările și hărțile rămân pentru mai târziu.

## 11. Lăsat constructorului

Aranjarea exactă a ecranelor, ordinea secțiunilor în fișă, stilul (tema închisă a Forestral), împărțirea în etape de livrare.

## 12. Întrebări deschise

1. Rezolvată: arhiva ocolului 5004 aduce `tot5004.dbf` (structura); fișele vin din `os*a/s.xls`, deci nu e nevoie de `OSffoo.dbf`. Schema eco-tipologică (`ECOffoo.dbf`) nu e în arhivă: în prima versiune se introduce manual, iar importul ei vine când există un fișier.
2. Rezolvată: prognoza intră în prima versiune (Bogdan o folosește).
3. Pentru verificarea prognozei: o listă 305 scoasă din AS2007 cu posibilitatea adoptată introdusă (nenulă), împreună cu fișele acelui UP și valorile introduse.
