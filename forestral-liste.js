/*
 * forestral-liste.js - listele AS2007 in Forestral (Excel si PDF), din fisele salvate in "Lista fise".
 * Foloseste: as2007.js (AS2007), as2007-forestral.js (AS2007F), as2007-liste.js (AS2007L), SheetJS (XLSX), jsPDF + autotable.
 * Validat: 59 din 60 de liste identice celula cu celula cu AS2007 pe doua ocoale (singura diferenta: VG1/PD din L102, ~0.06%).
 */
(function () {
  'use strict';
  const N = (v) => { const x = parseFloat(v); return isNaN(x) ? 0 : x; };
  const S = (v) => (v === undefined || v === null ? '' : String(v));
  const T = (v) => S(v).trim();
  const CHEIE_PARAM = 'forestral_ocol_v1';

  // ---------- catalogul listelor (codurile AS2007, titlurile din rapoartele AS2007) ----------
  const LISTE = [
    ['011', '(L011) DESCRIERE PARCELARA (SINTEZA)'],
    ['021', '(L021) REPARTITIA SUPRAFETELOR PE GRUPE, SUBGRUPE SI CATEGORII FUNCTIONALE'],
    ['022', '(L022) REPARTITIA SUPRAFETELOR PE GRUPE FUNCTIONALE SI SPECII'],
    ['023', '(L023) REPARTITIA SUPRAFETELOR PE SPECII'],
    ['024', '(L024) PADURI SUPUSE REGLEMENTARII PRODUSELOR PRINCIPALE, PE GRUPE SI SPECII'],
    ['025', '(L025) PADURI NESUPUSE REGLEMENTARII PRODUSELOR PRINCIPALE, PE SPECII'],
    ['026', '(L026) STRUCTURA SI MARIMEA FONDULUI FORESTIER PE SUBUNITATI, CLASE DE VARSTA, GRUPE FUNCTIONALE SI SPECII'],
    ['028', '(L028) STRUCTURA FONDULUI FORESTIER PE CLASE DE EXPLOATABILITATE SI SPECII'],
    ['030', '(L030) SITUATIA SINTETICA PE SPECII'],
    ['041', '(L041) REPARTITIA SUPRAFETELOR PE CATEGORII DE FOLOSINTA FORESTIERA SI GRUPE FUNCTIONALE'],
    ['042', '(L042) REPARTITIA SUPRAFETELOR PE CATEGORII FUNCTIONALE'],
    ['051', '(L051) REPARTITIA SUPRAFETELOR PE TIPURI DE STATIUNE SI TIPURI DE PADURE'],
    ['052', '(L052) REPARTITIA SUPRAFETELOR PE FORMATII FORESTIERE'],
    ['061', '(L061) REPARTITIA SUPRAFETELOR PE TIPURI DE PADURE, ALTITUDINE, INCLINARE SI EXPOZITIE'],
    ['062', '(L062) REPARTITIA SUPRAFETELOR PE ETAJE, INCLINARE SI EXPOZITIE'],
    ['070', '(L070) REPARTITIA SUPRAFETELOR PE URGENTE SI ACCESIBILITATE'],
    ['080', '(L080) REPARTITIA SUPRAFETELOR PE SPECII, EXPLOATABILITATE SI PROPORTIE'],
    ['090', '(L090) STABILIREA VARSTEI MEDII A EXPLOATABILITATII SI A CICLULUI'],
    ['101', '(L101) POSIBILITATEA DUPA PROCEDEUL CRESTERII INDICATOARE'],
    ['1011', '(L101.1) POSIBILITATEA DUPA PROCEDEUL CRESTERII INDICATOARE (AS3)'],
    ['102', '(L102) POSIBILITATEA DUPA PROCEDEUL CLASELOR DE VARSTA'],
    ['1021', '(L102.1) ELEMENTE DE CALCUL AL INDICATORULUI DE POSIBILITATE DUPA PROCEDEUL CLASELOR DE VARSTA'],
    ['110codru', '(L110) PLANUL DECENAL DE RECOLTARE A PRODUSELOR PRINCIPALE'],
    ['120', '(L120) RECAPITULATIA POSIBILITATII DE PRODUSE PRINCIPALE PE SPECII, TRATAMENTE SI GRUPE'],
    ['130_1', '(L130.1) PLANUL LUCRARILOR DE INGRIJIRE A ARBORETELOR'],
    ['130_2', '(L130.2) RECAPITULATIA POSIBILITATII DECENALE PE SPECII'],
    ['140', '(L140) PLANUL LUCRARILOR DE CONSERVARE (TAIERI DE CONSERVARE SI ALTE LUCRARI)'],
    ['140_1', '(L140.1) RECAPITULATIA TAIERILOR DE CONSERVARE PE SPECII'],
    ['150_1', '(L150) ACCESIBILITATEA FONDULUI DE PRODUCTIE PE DRUMURI'],
    ['150_2', '(L150) ACCESIBILITATEA FONDULUI DE PRODUCTIE PE CLASE DE DISTANTA'],
    ['160', '(L160) CONSTITUIREA SUBUNITATILOR DE GOSPODARIRE'],
    ['170', '(L170) REPARTITIA SUPRAFETELOR PE EROZIUNE, INCLINARE SI CONSISTENTA'],
    ['180', '(L180) REPARTITIA SUPRAFETELOR PE FACTORI POLUANTI'],
    ['190', '(L190) SITUATIA FONDULUI FORESTIER PE CATEGORII'],
    ['20_0', '(L20.0) SITUATIA SUPRAFETELOR FONDULUI FORESTIER PE SPECII SI CATEGORII'],
    ['20_1', '(L20.1) SITUATIA FACTORILOR DESTABILIZATORI SI LIMITATIVI'],
    ['211_UP', '(L21.1) LISTA UNITATILOR AMENAJISTICE PE TIPURI DE STATIUNE SI TIPURI DE PADURE'],
    ['211_SUP', '(L21.1.1) LISTA UNITATILOR AMENAJISTICE PE SUBUNITATI, TIPURI DE STATIUNE SI DE PADURE'],
    ['212', '(L21.2) LISTA UNITATILOR AMENAJISTICE EXPLOATABILE SI PREEXPLOATABILE'],
    ['213', '(L21.3) LISTA UNITATILOR AMENAJISTICE PE DRUMURI'],
    ['214', '(L21.4) LISTA UNITATILOR AMENAJISTICE CU VARSTA, CONSISTENTA SI CLASA DE PRODUCTIE'],
    ['215', '(L21.5) LISTA TERENURILOR PE CATEGORII DE FOLOSINTA'],
    ['216', '(L21.6) LISTA UNITATILOR AMENAJISTICE PE LUCRARI PROPUSE'],
    ['217', '(L21.7) LISTA UNITATILOR AMENAJISTICE PE SPECII SI CLASE DE VARSTA'],
    ['218', '(L21.8) LISTA UNITATILOR AMENAJISTICE PE TIPURI SI SUBTIPURI DE SOL'],
    ['219', '(L21.9) LISTA UNITATILOR AMENAJISTICE PE TIPURI DE STATIUNE'],
    ['21a', '(L21.A) LISTA UNITATILOR AMENAJISTICE PE FACTORI DESTABILIZATORI SI LIMITATIVI'],
    ['21b', '(L21.B) LISTA UNITATILOR AMENAJISTICE PE TIPURI DE STATIUNE SI SOL'],
    ['21c', '(L21.C) LISTA UNITATILOR AMENAJISTICE IN RAPORT CU CARACTERUL ACTUAL'],
    ['21d', '(L21.D) EVIDENTA ARBORETELOR SLAB PRODUCTIVE'],
    ['21f', '(L21.F) LISTA UNITATILOR AMENAJISTICE PE CLASE DE EXPLOATABILITATE SI DE VARSTA'],
    ['21g', '(L21.G) LISTA UNITATILOR AMENAJISTICE PE URGENTE'],
    ['21h', '(L21.H) LISTA ARBORETELOR SLAB PRODUCTIVE PE LUCRARI PROPUSE (LP1)'],
    ['21i', '(L21.I) LISTA UNITATILOR AMENAJISTICE PE FACTORI DESTABILIZATORI, LIMITATIVI SI LP1'],
    ['301', '(L30.1) FISA INDICATORILOR DE BAZA'],
    ['302', '(L30.2) STRUCTURA FONDULUI DE PRODUCTIE PE GRUPE DE SPECII, CLASE DE VARSTA SI DE PRODUCTIE'],
    ['303', '(L30.3) REPARTITIA SUPRAFETELOR PE TIPURI DE SOL'],
    ['304', '(L30.4) INDICATORI DE CARACTERIZARE A FONDULUI FORESTIER'],
    ['304_1', '(L30.4.1) INDICATORI DE CARACTERIZARE A FONDULUI DE PRODUCTIE (SUBUNITATEA A)'],
    ['305', '(L30.5) PROGNOZA EVOLUTIEI POSIBILITATII (PROCEDEUL CLASELOR DE VARSTA)']];

  // ---------- conversia unei fise Forestral in randurile AS2007 (OSxxxxA / OSxxxxS) ----------
  function compozitie(data, pSp, pPr) {           // [specia principala, proportia, sirul 'BR 2FA 2   0...' pentru restul]
    const it = []; for (let i = 1; i <= 20; i++) { const sp = T(data[pSp + i]).toUpperCase(); if (sp && /^[A-Z]/.test(sp)) it.push([sp, N(data[pPr + i])]); }
    if (!it.length) return ['', 0, '   0   0   0   0   0'];
    const rest = it.slice(1, 6).map(([s, p]) => (s.padEnd(3, ' ') + String(Math.min(p, 9))).slice(0, 4));
    while (rest.length < 5) rest.push('   0');
    return [it[0][0], it[0][1], rest.join('')];
  }
  function fisaLaAS(data) {
    const v = (k) => (data[k] === undefined ? '' : data[k]);
    const fls = N(v('fls')); let ua2 = S(v('ua2')).replace(/\s+$/, '');
    if (ua2.length === 1 && fls < 30) ua2 = ' ' + ua2;   // subparcelele se pastreaza in AS2007 cu spatiu inainte (' A'); terenurile speciale nu (V, L)
    const [cel1, cpr1, cel] = compozitie(data, 'csp', 'cpr'), [mel1, mpr1, mel] = compozitie(data, 'ssp', 'spr');
    const a = {};
    ['adm', 'up', 'ua1', 'dec1', 'dec2', 'dec3', 'sup', 'ff', 'spr', 'fls', 'gf', 'fct1', 'fct2', 'fct3', 'rlf', 'cnf', 'exp', 'inc', 'alt1', 'alt2', 'sol', 'erz', 'flr',
      'ts', 'inv', 'tp', 'crti', 'pol1', 'pol2', 'pol3', 'lit', 'drm', 'dst', 'str', 'cns', 'clp', 'ta', 'reg', 'te', 'ex', 'urg', 'prm', 'nin', 'nid', 'lx1', 'lx2',
      'lp1', 'lp2', 'lp3', 'dc1', 'dc2', 'dc3', 'dc4', 'sba', 'so', 'mr', 'ds', 'vs', 'soc', 'rs'].forEach((k) => { a[k] = v(k); });
    Object.assign(a, { ua2, cel1, cpr1, cel, mel1, mpr1, mel });
    const s = [];
    for (let i = 1; i <= 30; i++) {
      const elm = T(v('e-elm' + i)).toUpperCase(); if (!elm) continue;
      s.push({ adm: a.adm, up: a.up, ua1: a.ua1, ua2, elm, mrg: v('e-mrg' + i), prov: v('e-prov' + i), prp: v('e-prp' + i), spf: v('e-spf' + i), vrt: v('e-vrt' + i),
        ams: v('e-ams' + i), elg: v('e-elg' + i), vit: v('e-vi' + i), tel: v('e-tel' + i), cal: v('e-cal' + i), pex1: v('e-px1' + i), pex2: v('e-px2' + i), pex3: v('e-px3' + i),
        dm: v('e-dm' + i), dmc: v('e-dmc' + i), hm: v('e-hm' + i), hmc: v('e-hmc' + i), m: v('e-m' + i), hsi: v('e-hsi' + i), cp: v('e-cp' + i), cpc: v('e-cpc' + i),
        vol: v('e-vol' + i), crs: v('e-crs' + i), crsc: v('e-crsc' + i), vexpr: v('e-vexpr' + i), vexra: v('e-vexra' + i), vexcu: v('e-vexcu' + i), vexig: v('e-vexig' + i), vextc: v('e-vextc' + i) });
    }
    // valorile calculate lipsa (CPC, HMC, DMC, VOL, CRSC, volumele de extras) se completeaza cu motorul AS2007; cele introduse raman neschimbate
    if (s.length && window.AS2007F) {
      s.forEach((e) => { if (T(e.spf) === '') e.spf = AS2007.rnd(N(a.spr) * N(e.prp) / 10, 2); });
      let r = AS2007F.calcUA(a, s);
      s.forEach((e, i) => { if (T(e.vol) === '' && r[i].vol !== null) e.vol = r[i].vol; });
      r = AS2007F.calcUA(a, s);
      s.forEach((e, i) => ['cpc', 'hmc', 'dmc', 'crsc', 'vexpr', 'vextc', 'vexig', 'vexra', 'vexcu'].forEach((k) => {
        if (T(e[k]) === '' && r[i][k] !== null && r[i][k] !== undefined) e[k] = r[i][k]; }));
    }
    return { a, s };
  }
  function dateUP() {
    const lista = getLista(); const A = [], Sx = [];
    lista.forEach((f) => { const r = fisaLaAS(f.data); A.push(r.a); r.s.forEach((x) => Sx.push(x)); });
    return { A, S: Sx };
  }

  // ---------- parametrii ocolului ----------
  function citesteParam() { try { return JSON.parse(localStorage.getItem(CHEIE_PARAM)) || {}; } catch (e) { return {}; } }
  function scrieParam(p) { try { localStorage.setItem(CHEIE_PARAM, JSON.stringify(p)); } catch (e) { /* fara stocare */ } }
  function param() {
    const p = citesteParam(); const g = (id) => { const el = document.getElementById(id); return el ? el.value : ''; };
    const ocol = T(g('lp-ocol')) || p.ocol || '', os = T(g('lp-os')) || p.os || '', up = N(g('lp-up')) || p.up || 0;
    const cic = {}; document.querySelectorAll('[data-lp-cic]').forEach((el) => { if (N(el.value)) cic[el.dataset.lpCic] = N(el.value); });
    return { ocol, os, up, cic: Object.keys(cic).length ? cic : (p.cic || {}) };
  }
  function actualizeazaParam() {
    const { A } = dateUP(); const p = citesteParam();
    const ups = [...new Set(A.map((a) => N(a.up)).filter((x) => x))].sort((a, b) => a - b);
    const selUp = document.getElementById('lp-up'); if (!selUp) return;
    const cur = N(selUp.value) || p.up || ups[0] || 0;
    selUp.innerHTML = ups.length ? ups.map((u) => `<option value="${u}" ${u === cur ? 'selected' : ''}>UP ${u}</option>`).join('') : '<option value="">(nicio fișă în listă)</option>';
    const sups = [...new Set(A.filter((a) => N(a.up) === N(selUp.value)).map((a) => T(a.sup)).filter((x) => x))].sort();
    document.getElementById('lp-cicluri').innerHTML = sups.map((s) => `<div class="field"><label>Ciclu SUP ${s}</label><input type="number" data-lp-cic="${s}" value="${(p.cic || {})[s] || (s === 'A' ? 120 : '')}" placeholder="${s === 'A' ? '120' : 'doar pt. SUP cu produse principale'}"></div>`).join('');
    const nr = A.filter((a) => N(a.up) === N(selUp.value)).length;
    document.getElementById('lp-info').textContent = nr ? `${nr} UA-uri în UP ${selUp.value} · subunități: ${sups.join(', ') || '—'}` : 'Adaugă fișe în „Listă Fișe” pentru a genera listele.';
  }
  function salveazaParam() { const p = param(); scrieParam(p); return p; }

  // ---------- generarea ----------
  function context() {
    const p = salveazaParam();
    if (!p.ocol) { showToast('Completează codul ocolului (ex. 5004)'); return null; }
    if (!p.up) { showToast('Nu există fișe în listă'); return null; }
    const { A, S: Sx } = dateUP();
    const ctx = AS2007L.context(A, Sx, p);
    if (!ctx.uas.length) { showToast('Nu există UA-uri pentru UP ' + p.up); return null; }
    return { ctx, p };
  }
  const numeFisier = (p, cod, ext) => 'l' + p.ocol + String(p.up).padStart(2, '0') + '_' + cod + '.' + ext;
  function tabel(cod, ctx) { try { return AS2007L.lista(cod, ctx); } catch (e) { console.error(cod, e); return null; } }

  function xlsLista(cod) {
    const c = context(); if (!c) return; const t = tabel(cod, c.ctx); if (!t) { showToast('Eroare la lista ' + cod); return; }
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(t), ('l' + cod).slice(0, 31));
    XLSX.writeFile(wb, numeFisier(c.p, cod, 'xls'), { bookType: 'biff8' }); showToast('✓ ' + numeFisier(c.p, cod, 'xls'));
  }
  function xlsToate() {
    const c = context(); if (!c) return; const wb = XLSX.utils.book_new(); let n = 0;
    LISTE.forEach(([cod]) => { const t = tabel(cod, c.ctx); if (t) { XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(t), ('l' + cod).slice(0, 31)); n++; } });
    const f = 'liste_' + c.p.ocol + String(c.p.up).padStart(2, '0') + '.xlsx'; XLSX.writeFile(wb, f); showToast(`✓ ${n} liste în ${f}`);
  }

  // PDF in stilul AS2007: titlu centrat, antet DS/OS/UP/Pag., tabel cu zerourile lasate goale
  function pdfLista(doc, cod, titlu, t, p, prima) {
    const ncol = t[0].length, lat = ncol > 9 || t.some((r) => r.some((x) => typeof x === 'string' && x.length > 70));
    if (!prima) doc.addPage('a4', lat ? 'l' : 'p'); else if (lat !== doc._lat) { /* orientarea primei pagini e stabilita la creare */ }
    const W = doc.internal.pageSize.getWidth();
    const text = t.slice(1).every((r) => r.filter((x) => typeof x === 'string' && x.trim()).length <= 2) && ncol <= 4;
    const cel = (x) => (typeof x === 'number' ? (x === 0 ? '' : String(x)) : S(x).replace(/\s+$/, ''));
    const corp = t.slice(3).map((r) => r.map(cel));
    const antet = [t[0].map((x) => S(x).toUpperCase())];
    let pag = 0;
    doc.autoTable({
      head: antet, body: corp, startY: 22, theme: 'grid', margin: { top: 22, left: 8, right: 8, bottom: 10 },
      styles: { font: text ? 'courier' : 'helvetica', fontSize: ncol > 16 ? 5.5 : ncol > 11 ? 6.5 : 7.5, cellPadding: 0.8, lineWidth: 0.1, lineColor: [80, 80, 80], textColor: [0, 0, 0], overflow: text ? 'visible' : 'linebreak' },
      headStyles: { fillColor: [235, 235, 235], textColor: [0, 0, 0], fontStyle: 'bold', halign: 'center' },
      columnStyles: text ? {} : Object.fromEntries(t[0].map((_, j) => [j, { halign: j < 2 ? 'left' : 'right' }])),
      didDrawPage: () => {
        pag++; doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.text(titlu, W / 2, 10, { align: 'center', maxWidth: W - 20 });
        doc.setFont('helvetica', 'normal'); doc.setFontSize(8);
        doc.text('DS: ' + p.ocol, 10, 17); doc.text('OS: O.S.' + p.os, W * 0.35, 17); doc.text('UP: ' + p.up, W * 0.65, 17); doc.text('Pag.: ' + pag, W - 10, 17, { align: 'right' });
        doc.setFontSize(6); doc.setTextColor(120); doc.text('Generat cu Forestral - calcule AS2007', W - 10, doc.internal.pageSize.getHeight() - 4, { align: 'right' }); doc.setTextColor(0);
      }
    });
  }
  function areJsPDF() { return window.jspdf && window.jspdf.jsPDF && (window.jspdf.jsPDF.API.autoTable || window.jspdf.jsPDF.prototype.autoTable); }
  function pdf(cod) {
    if (!areJsPDF()) { showToast('Biblioteca PDF nu s-a încărcat (prima deschidere necesită internet)'); return; }
    const c = context(); if (!c) return; const t = tabel(cod, c.ctx); if (!t) { showToast('Eroare la lista ' + cod); return; }
    const titlu = (LISTE.find((x) => x[0] === cod) || [cod, cod])[1];
    const lat = t[0].length > 9 || t.some((r) => r.some((x) => typeof x === 'string' && x.length > 70));
    const doc = new window.jspdf.jsPDF({ orientation: lat ? 'l' : 'p', unit: 'mm', format: 'a4' });
    pdfLista(doc, cod, titlu, t, c.p, true); doc.save(numeFisier(c.p, cod, 'pdf'));
  }
  function pdfToate() {
    if (!areJsPDF()) { showToast('Biblioteca PDF nu s-a încărcat (prima deschidere necesită internet)'); return; }
    const c = context(); if (!c) return; let doc = null;
    LISTE.forEach(([cod, titlu]) => {
      const t = tabel(cod, c.ctx); if (!t || t.length <= 3) return;
      if (!doc) { const lat = t[0].length > 9; doc = new window.jspdf.jsPDF({ orientation: lat ? 'l' : 'p', unit: 'mm', format: 'a4' }); pdfLista(doc, cod, titlu, t, c.p, true); }
      else pdfLista(doc, cod, titlu, t, c.p, false);
    });
    if (doc) doc.save('liste_' + c.p.ocol + String(c.p.up).padStart(2, '0') + '.pdf');
  }

  function randeaza() {
    const box = document.getElementById('lp-catalog'); if (!box) return;
    const p0 = citesteParam(); const o = document.getElementById('lp-ocol'), s_ = document.getElementById('lp-os');
    if (o && !o.value && p0.ocol) o.value = p0.ocol; if (s_ && !s_.value && p0.os) s_.value = p0.os;
    box.innerHTML = LISTE.map(([cod, t]) => `<div class="lp-rand"><div class="lp-tit">${t}</div><div class="lp-btn"><button onclick="ForestralListe.xls('${cod}')">XLS</button><button onclick="ForestralListe.pdf('${cod}')">PDF</button></div></div>`).join('');
    actualizeazaParam();
  }
  window.ForestralListe = { LISTE, fisaLaAS, dateUP, xls: xlsLista, pdf, xlsToate, pdfToate, randeaza, actualizeazaParam, salveazaParam, _tabel: (cod) => { const c = context(); return c ? tabel(cod, c.ctx) : null; } };
})();
