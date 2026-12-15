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

Validare: pe două ocoale reale (5004 UP4 și 5005 UP3) listele sunt identice celulă cu celulă cu cele generate de AS2007, cu excepția L102 VG1/PD la 5005 (diferență ~0,06%).

---

## 🤖 APK Android

La fiecare push, GitHub Actions (`.github/workflows/apk.yml`) construiește APK-ul cu Capacitor și îl publică la **Releases** (`Forestral.apk`).
- Bibliotecile (SheetJS, jsPDF) sunt incluse în APK, deci aplicația merge complet offline.
- Fișierele XLS/PDF generate se salvează în `Documents/Forestral` și se deschide meniul de partajare (Drive, WhatsApp, e-mail…).
- Dacă în setările repo-ului există secretul `KEYSTORE_B64` (keystore în base64, alias `androiddebugkey`, parola `android`), toate APK-urile sunt semnate cu aceeași cheie și se instalează peste versiunea veche fără să pierzi datele. Fără secret, fiecare build are altă cheie.
