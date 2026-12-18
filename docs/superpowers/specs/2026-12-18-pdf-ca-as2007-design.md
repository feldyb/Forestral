# PDF-urile listelor ca în AS2007 — proiectare scurtă

Data: 2026-12-18 · Ramura: forestral-birou · Stare: de aprobat

## De ce
Bogdan vrea ca PDF-urile listelor generate de Forestral (Birou și telefon) să arate ca originalele AS2007, nu ca un tabel generic.

## Ce am găsit
- Fiecare listă AS2007 e un raport FoxPro (`.frx`) inclus în `as2007.exe`: 127 de rapoarte, toate citibile (texte, linii, chenare, câmpuri, poziții în 1/10000 inch, Times New Roman 8/10, aldine, benzi: antet de pagină, antet/subsol de grup, detaliu, sumar).
- Câmpurile din banda de detaliu au exact numele coloanelor tabelelor produse de `as2007-liste.js` (primul rând al tabelului = numele câmpurilor, ca în xls-urile AS2007). Datele se așază deci direct în macheta originală.
- Antetul de pagină folosește câteva variabile (`wup`, `wdenjd`, `wdenos`, `_pageno`, `iif(wup=0,…)`).
- Unele rapoarte au benzi de sumar care citesc alte tabele AS2007 (`t021p.*`, `cat.den`, funcții `adun()`, `facet()`, `denlp1()`), în principal listele 021–028, 030, 051–062, 21.x.
- Există 17 PDF-uri originale (ocolul 5004, UP 4) pentru comparație.

## Variante
| | Variantă | Pentru | Contra |
|---|---|---|---|
| **A** | **Machetele originale extrase din as2007.exe, randate cu jsPDF** | **identic ca aspect, pentru toate listele deodată** | **benzile de sumar cu alte tabele cer tratare pe listă** |
| B | Stil apropiat scris de mână | rapid | capul de tabel rămâne diferit |

**Aleasă: A** (Bogdan, 18.12.2026). Machetele stau în repo-ul public (acordul lui Bogdan).

## Ce se face
1. Un script de extragere (`test/tools/extrage-machete.py`) scrie `as2007_machete.json`: pentru fiecare listă, obiectele Windows ale raportului (tip, bandă, poziție, mărime, text/expresie, font, aldine, grosime linie, format `@Z`), orientarea și mărimea hârtiei.
2. Un modul nou `as2007-pdf.js` (UMD, testabil în Node) desenează o listă dintr-o machetă și un tabel `AS2007L.lista`: antetul de pagină pe fiecare pagină, detaliul rând cu rând (câmpurile legate după numele coloanei), benzile de grup/subsol, paginare când se umple pagina, `@Z` = zero lăsat gol, Times (fontul `times` din jsPDF).
3. Variabilele antetului: `wdenjd` = cod ocol (DS), `wdenos` = „O.S.” + O.S., `wup` = UP, `_pageno` = pagina; un evaluator mic pentru `iif`, `str`, `round`, `+`, comparații, câmpuri.
4. Benzile de sumar care cer tabele AS2007 inexistente în motorul nostru: se calculează din tabelul listei unde se poate; altfel se lasă goale și lista apare într-un raport „ce lipsește”.
5. Birou și telefonul folosesc noul randor; vechiul `pdfLista` rămâne rezervă pentru o listă fără machetă.
6. Margini „proiect final” / „conferință”: deplasarea întregii pagini ca acum.

## Verificare
- Teste Node: extragerea (127 de rapoarte, L011 are 76 de obiecte, câmpurile din detaliu există în tabelul L011), evaluatorul, paginarea.
- Comparație cu cele 17 PDF-uri originale: textul fiecărei pagini (`pdftotext -layout`) și imagini alăturate pentru o verificare vizuală.

## Lăsat constructorului
Organizarea codului randorului, toleranțele comparației, ordinea în care se tratează listele cu benzi de sumar.
