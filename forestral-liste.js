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
  const { LISTE, fisaLaAS, numeFisier, pdfLista } = window.ForestralAS;   // partea comuna (forestral-as.js)

  // ---------- catalogul listelor (codurile AS2007, titlurile din rapoartele AS2007) ----------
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
  function areJsPDF() { return window.jspdf && window.jspdf.jsPDF && (window.jspdf.jsPDF.API.autoTable || window.jspdf.jsPDF.prototype.autoTable); }
  function pdf(cod) {
    if (!areJsPDF()) { showToast('Biblioteca PDF nu s-a încărcat (prima deschidere necesită internet)'); return; }
    const c = context(); if (!c) return; const t = tabel(cod, c.ctx); if (!t) { showToast('Eroare la lista ' + cod); return; }
    const titlu = (LISTE.find((x) => x[0] === cod) || [cod, cod])[1];
    machete().then((M) => {
      const PL = window.AS2007PDFListe;
      if (M && PL.areAS(cod)) { const doc = new window.jspdf.jsPDF({ orientation: PL.orientare(cod, M), unit: 'mm', format: 'a4' }); PL.adauga(doc, cod, t, c.p, M, false); doc.save(numeFisier(c.p, cod, 'pdf')); return; }
      const lat = t[0].length > 9 || t.some((r) => r.some((x) => typeof x === 'string' && x.length > 70));
      const doc = new window.jspdf.jsPDF({ orientation: lat ? 'l' : 'p', unit: 'mm', format: 'a4' });
      pdfLista(doc, cod, titlu, t, c.p, true); doc.save(numeFisier(c.p, cod, 'pdf'));
    });
  }
  // machetele AS2007 (as2007_machete.js); fără ele listele ies ca tabel simplu
  function machete() {
    const PL = window.AS2007PDFListe; if (!PL) return Promise.resolve(null);
    return PL.incarcaMachete().catch((e) => { console.warn('Machetele AS2007 nu s-au încărcat', e); return null; });
  }
  function pdfToate() {
    if (!areJsPDF()) { showToast('Biblioteca PDF nu s-a încărcat (prima deschidere necesită internet)'); return; }
    const c = context(); if (!c) return;
    machete().then((M) => {
    let doc = null; const PL = window.AS2007PDFListe;
    LISTE.forEach(([cod, titlu]) => {
      const t = tabel(cod, c.ctx); if (!t || t.length <= 3) return;
      if (M && PL.areAS(cod)) {
        if (!doc) { doc = new window.jspdf.jsPDF({ orientation: PL.orientare(cod, M), unit: 'mm', format: 'a4' }); PL.adauga(doc, cod, t, c.p, M, false); }
        else PL.adauga(doc, cod, t, c.p, M, true);
        return;
      }
      if (!doc) { const lat = t[0].length > 9; doc = new window.jspdf.jsPDF({ orientation: lat ? 'l' : 'p', unit: 'mm', format: 'a4' }); pdfLista(doc, cod, titlu, t, c.p, true); }
      else pdfLista(doc, cod, titlu, t, c.p, false);
    });
    if (doc) doc.save('liste_' + c.p.ocol + String(c.p.up).padStart(2, '0') + '.pdf');
    });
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
