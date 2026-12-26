/*
 * birou.js - interfata Forestral Birou (PC): ocol, import, structura, schema eco, culegere, validare,
 * stare UP, prognoza, liste, salvare. Logica sta in modulele forestral-*.js; aici doar ecranele.
 */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const N = (v) => { const x = parseFloat(v); return isNaN(x) ? 0 : x; };
  const S = (v) => (v === undefined || v === null ? '' : String(v));
  const esc = (v) => S(v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const { cheieUA } = ForestralImport;

  // ---------- starea ----------
  const st = { depozit: null, ocol: null, sectiune: 'ocol', up: 0, ua: null, erori: null, dif: {}, deSalvat: false, faraCopie: false, timer: null, conflicte: [], stocareOk: true };

  function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('on'), 2600); }
  function banda(on, text) { $('#banda').classList.toggle('on', on); if (text) $('#banda-text').textContent = text; }

  // ---------- pornire ----------
  let motorGata = null;
  function motor() {
    // fetch nu merge când pagina e deschisă direct de pe disc (file://): atunci se încarcă copia as2007_data.js
    const dinScript = () => new Promise((ok, nu) => {
      if (window.AS2007_DATA) { ok(window.AS2007_DATA); return; }
      const s = document.createElement('script'); s.src = 'as2007_data.js';
      s.onload = () => (window.AS2007_DATA ? ok(window.AS2007_DATA) : nu(new Error('as2007_data.js e gol')));
      s.onerror = () => nu(new Error('lipsesc as2007_data.json și as2007_data.js')); document.head.appendChild(s);
    });
    if (!motorGata) motorGata = fetch('as2007_data.json').then((r) => { if (!r.ok) throw new Error('as2007_data.json lipsește'); return r.json(); })
      .catch(dinScript)
      .then((d) => { AS2007.init(d); AS2007L.init(AS2007); return true; });
    return motorGata;
  }
  async function porneste() {
    try { st.depozit = await ForestralDB.deschide(ForestralDB.indexedDB()); }
    catch (e) {
      st.stocareOk = false; st.depozit = await ForestralDB.deschide(ForestralDB.memorie());
      banda(true, 'Datele nu se pot salva în browser (' + e.message + '). Salvează o copie în fișier.');
    }
    motor().catch((e) => toast('Nu pot încărca tabelele AS2007: ' + e.message));
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { /* fără offline */ });
    $$('#meniu a[data-s]').forEach((a) => a.addEventListener('click', () => arata(a.dataset.s)));
    $('#b-copie').onclick = salveazaCopie; $('#banda-copie').onclick = salveazaCopie;
    document.addEventListener('keydown', taste);
    window.addEventListener('beforeunload', (e) => { if (st.ocol && st.faraCopie) { e.preventDefault(); e.returnValue = ''; } });
    try { const ultim = localStorage.getItem('forestral_birou_ultim'); if (ultim) { const o = await st.depozit.citeste(ultim); if (o) await deschideOcol(o); } } catch (e) { /* fără ultim ocol */ }
    arata(st.ocol ? 'culegere' : 'ocol');
  }

  // ---------- navigare și bara de sus ----------
  function arata(sec) {
    st.sectiune = sec;
    $$('#meniu a[data-s]').forEach((a) => { a.classList.toggle('on', a.dataset.s === sec); a.classList.toggle('off', !st.ocol && !['ocol', 'salvare'].includes(a.dataset.s)); });
    const z = $('#zona'); z.innerHTML = '';
    if (!st.ocol && !['ocol', 'salvare'].includes(sec)) sec = 'ocol';
    ({ ocol: ecranOcol, structura: ecranStructura, eco: ecranEco, culegere: ecranCulegere, validare: ecranValidare, stare: ecranStare, prognoza: ecranPrognoza, liste: ecranListe, salvare: ecranSalvare }[sec])(z);
    bara();
  }
  function upuri() {
    if (!st.ocol) return [];
    const s = new Set(st.ocol.structura.ups.map((u) => u.up)); st.ocol.A.forEach((a) => s.add(N(a.up)));
    return [...s].filter((x) => x > 0).sort((a, b) => a - b);
  }
  function stareCurenta() {
    if (!st.ocol || !st.up) return null;
    const e = ForestralValidare.valideaza(st.ocol.A, st.ocol.S, st.ocol.structura, st.up, ecoUP());
    return { erori: e, stare: ForestralValidare.stareUP(e, st.up), n: e.filter((x) => !x.avertisment).length };
  }
  function bara() {
    const o = st.ocol;
    $('#b-ocol').textContent = o ? `Ocol ${o.cod}${o.os ? ' · O.S. ' + o.os : ''}${o.denumire ? ' · ' + o.denumire : ''}` : 'Niciun ocol deschis';
    $('#b-up').textContent = o && st.up ? 'UP ' + st.up : '';
    const s = $('#b-stare');
    if (o && st.up) { const c = stareCurenta(); st.stare = c; s.hidden = false; s.textContent = c.stare === 'corect' ? 'Stare: corect' : `Stare: ${c.n} erori`; s.classList.toggle('rau', c.stare !== 'corect'); }
    else s.hidden = true;
    $('#b-salvat').textContent = o ? (st.deSalvat ? 'nesalvat…' : 'salvat în browser') + (st.faraCopie ? ' · fără copie în fișier' : '') : '';
  }
  function selectorUP(onChange) {
    const u = upuri(); if (!st.up && u.length) st.up = u[0];
    const sel = document.createElement('select'); sel.innerHTML = u.map((x) => `<option value="${esc(x)}"${x === st.up ? ' selected' : ''}>UP ${esc(x)}</option>`).join('');
    sel.onchange = () => { st.up = N(sel.value); st.ua = null; st.dif = {}; bara(); onChange(); };
    return sel;
  }

  // ---------- salvare ----------
  function marcheazaModificat() {
    if (!st.ocol) return; st.deSalvat = true; st.faraCopie = true; bara();
    clearTimeout(st.timer); st.timer = setTimeout(salveazaAcum, 2000);
  }
  async function salveazaAcum() {
    if (!st.ocol) return; clearTimeout(st.timer);
    try { await st.depozit.scrie(st.ocol); st.deSalvat = false; if (st.stocareOk) banda(false); }
    catch (e) { banda(true, 'Datele nu se pot salva în browser (' + e.message + '). Salvează o copie în fișier.'); }
    bara();
  }
  function descarca(nume, blob) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nume; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
  function salveazaCopie() {
    if (!st.ocol) { toast('Nu e niciun ocol deschis'); return; }
    const azi = new Date().toISOString().slice(0, 10);
    st.ocol.salvatFisier = new Date().toISOString();
    descarca(`ocol_${st.ocol.cod}_${azi}.json`, new Blob([ForestralDB.laJSON(st.ocol)], { type: 'application/json' }));
    st.faraCopie = false; salveazaAcum(); toast('✓ Copie salvată: ocol_' + st.ocol.cod + '_' + azi + '.json');
  }
  async function deschideOcol(o) {
    if (st.ocol && st.ocol !== o) {
      if (st.deSalvat) await salveazaAcum();
      if (st.deSalvat && !confirm(`Modificările ocolului ${st.ocol.cod} nu s-au putut salva în browser. Le pierzi dacă deschizi alt ocol. Continui? (Anulează și apasă „Salvează copie” ca să le păstrezi.)`)) return false;
    }
    clearTimeout(st.timer); st.conflicte = [];
    st.ocol = o; st.ua = null; st.dif = {}; st.erori = null; st.deSalvat = false; st.faraCopie = false;
    const u = upuri(); st.up = u.length ? u[0] : 0;
    try { localStorage.setItem('forestral_birou_ultim', o.cod); } catch (e) { /* fără */ }
    return true;
  }

  // ---------- tastatură ----------
  function terminaEditarea() { const a = document.activeElement; if (a && a.matches && a.matches('#zona input')) a.blur(); }
  function taste(e) {
    if (['F2', 'F3', 'F9'].includes(e.key) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's')) terminaEditarea();
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); salveazaCopie(); return; }
    if (st.sectiune !== 'culegere' || !st.ocol) return;
    if (e.key === 'F2') { e.preventDefault(); uaNoua(); }
    else if (e.key === 'F3') { e.preventDefault(); elementNou(); }
    else if (e.key === 'F9') { e.preventDefault(); calculeazaUA(); }
    else if (e.key === 'Enter' && e.target.matches('#zona input')) {
      e.preventDefault(); const t = $$('#zona input:not([disabled])'); const i = t.indexOf(e.target); if (i >= 0 && t[i + 1]) { t[i + 1].focus(); t[i + 1].select(); }
    }
  }

  // ================= ECRAN: OCOL =================
  async function ecranOcol(z) {
    z.innerHTML = `<h2>Ocol</h2>
      <div class="card"><h3 style="margin-top:0">Ocoale salvate în acest browser</h3><div id="o-lista" class="nota">Se încarcă…</div></div>
      <div class="card"><h3 style="margin-top:0">Ocol nou</h3><div class="rand">
        <label>Cod (direcție + ocol) <input id="o-cod" size="6" placeholder="5004"></label>
        <label>O.S. <input id="o-os" size="4"></label>
        <label>Denumire <input id="o-den" size="30"></label>
        <button class="p" id="o-nou">Creează</button></div></div>
      <div class="card"><h3 style="margin-top:0">Import</h3>
        <p class="nota"><b>Din AS2007:</b> alege folderul de lucru al AS2007 (cel cu <b>os&lt;ocol&gt;.dbf</b>, <b>osc&lt;ocol&gt;.dbf</b>, <b>tot&lt;ocol&gt;.dbf</b>) — se citesc direct fișele, elementele, valorile calculate și structura.</p>
        <div class="rand" style="margin-top:6px"><label class="buton p">📁 Deschide folderul AS2007<input type="file" id="o-dir" webkitdirectory directory style="display:none"></label></div>
        <p class="nota" style="margin-top:10px">Sau alege fișiere: <b>os&lt;ocol&gt;.dbf</b> + <b>osc&lt;ocol&gt;.dbf</b>, <b>os&lt;ocol&gt;a.xls</b> + <b>os&lt;ocol&gt;s.xls</b> (exportul Excel al AS2007), <b>tot&lt;ocol&gt;.dbf</b> (structura),
        copia <b>.json</b> a unui ocol, sau fișele salvate din Forestral de pe telefon (.json).</p>
        <div class="rand" style="margin-top:8px"><input type="file" id="o-fis" multiple accept=".xls,.xlsx,.dbf,.json"><button class="p" id="o-imp">Importă</button></div>
        <div id="o-rap" style="margin-top:10px"></div></div>
      <div id="o-alege"></div>
      <div id="o-conf"></div>`;
    $('#o-nou').onclick = async () => {
      const cod = $('#o-cod').value.trim(); if (!/^\d{3,6}$/.test(cod)) { toast('Codul ocolului e format din cifre (ex. 5004)'); return; }
      if (await st.depozit.citeste(cod) && !confirm('Există deja ocolul ' + cod + '. Îl înlocuiești cu unul gol?')) return;
      if (!await deschideOcol(ForestralDB.ocolNou({ cod, os: $('#o-os').value.trim(), denumire: $('#o-den').value.trim() }))) return; await salveazaAcum(); arata('structura');
    };
    $('#o-imp').onclick = () => importa([...$('#o-fis').files]);
    $('#o-dir').onchange = async (e) => {   // folderul de lucru AS2007: alegi din listă ocolul și UP-urile (os/osc/tot<cod>.dbf)
      const f = [...e.target.files].filter((x) => /^(os|osc|tot)\d+\.dbf$/i.test(x.name)); e.target.value = '';
      const n = (x) => x.name.toLowerCase(), oc = [];
      for (const fo of f.filter((x) => /^os\d+\.dbf$/.test(n(x))).sort((a, b) => n(a).localeCompare(n(b)))) {
        const cod = n(fo).match(/^os(\d+)/)[1], fis = f.filter((x) => n(x).replace(/^(osc|os|tot)/, '') === cod + '.dbf');
        const ft = fis.find((x) => n(x) === 'tot' + cod + '.dbf'), ups = new Map();
        try {
          ForestralDBF.citesteDbf(await citesteFisier(fo)).randuri.forEach((r) => { if (!r._sters) ups.set(r.UP, (ups.get(r.UP) || 0) + 1); });
          if (ft) ForestralDBF.structuraDinTot(ForestralDBF.citesteDbf(await citesteFisier(ft)).randuri).ups.forEach((u) => { if (!ups.has(u.up)) ups.set(u.up, 0); });
        } catch (er) { console.error(er); continue; }
        oc.push({ cod, fis, ups: [...ups.entries()].sort((a, b) => a[0] - b[0]), osc: fis.some((x) => n(x) === 'osc' + cod + '.dbf'), tot: !!ft });
      }
      if (!oc.length) { $('#o-alege').innerHTML = ''; $('#o-rap').innerHTML = '<div>✗ În folderul ales nu e niciun os&lt;ocol&gt;.dbf al AS2007</div>'; return; }
      $('#o-alege').innerHTML = `<div class="card"><h3 style="margin-top:0">Ce aduci din AS2007</h3>
        <div class="rand" style="align-items:flex-start;gap:30px"><div><b>Ocolul</b>${oc.map((o, i) => `<label style="display:block;margin-top:4px"><input type="radio" name="ocol" value="${o.cod}"${i ? '' : ' checked'}>
          ${o.cod} — ${o.ups.reduce((s, u) => s + u[1], 0)} UA, ${o.ups.length} UP${o.osc ? '' : ' · <span class="err">fără osc' + o.cod + '.dbf</span>'}${o.tot ? '' : ' · fără structură (tot)'}</label>`).join('')}</div>
        <div><b>UP-urile</b> <button class="mic" data-ups="toate">toate</button> <button class="mic" data-ups="niciunul">niciunul</button>
          <div style="columns:2;margin-top:4px">${oc.map((o) => o.ups.map(([u, nr]) => `<label style="display:block" data-oc="${o.cod}"><input type="checkbox" data-up="${u}" data-oc="${o.cod}" checked> UP ${u} — ${nr} UA</label>`).join('')).join('')}</div></div></div>
        <div class="rand" style="margin-top:10px"><button class="p" id="o-alege-ok">Importă selecția</button><button id="o-alege-nu">Renunță</button></div></div>`;
      const ocol = () => $('#o-alege [name=ocol]:checked').value;
      const arataUP = () => $$('#o-alege [data-oc]').forEach((x) => { x.hidden = x.dataset.oc !== ocol(); });
      $$('#o-alege [name=ocol]').forEach((r) => { r.onchange = arataUP; }); arataUP();
      $$('#o-alege [data-ups]').forEach((b) => { b.onclick = () => $$('#o-alege input[data-up]:not([hidden])').forEach((c) => { c.checked = b.dataset.ups === 'toate'; }); });
      $('#o-alege-nu').onclick = () => { $('#o-alege').innerHTML = ''; };
      $('#o-alege-ok').onclick = () => {
        const o = oc.find((x) => x.cod === ocol()), sel = new Set($$('#o-alege input[data-up]:not([hidden])').filter((c) => c.checked).map((c) => +c.dataset.up));
        if (!sel.size) { toast('Bifează cel puțin un UP'); return; }
        $('#o-alege').innerHTML = ''; importa(o.fis, { ups: sel.size === o.ups.length ? null : sel });
      };
    };
    const l = await st.depozit.lista();
    $('#o-lista').innerHTML = l.length ? `<table class="t"><tr><th>Cod</th><th>Denumire</th><th>Modificat</th><th></th></tr>${l.map((o) => `<tr><td>${esc(o.cod)}</td><td>${esc(o.denumire)}</td>
      <td>${o.modificat ? new Date(o.modificat).toLocaleString('ro-RO') : ''}</td><td><button class="mic p" data-d="${esc(o.cod)}">Deschide</button> <button class="mic" data-x="${esc(o.cod)}">Șterge</button></td></tr>`).join('')}</table>`
      : 'Niciun ocol salvat încă.';
    $$('[data-d]').forEach((b) => { b.onclick = async () => { if (await deschideOcol(await st.depozit.citeste(b.dataset.d))) arata('culegere'); }; });
    $$('[data-x]').forEach((b) => { b.onclick = async () => {
      if (!confirm('Ștergi ocolul ' + b.dataset.x + ' din browser? Copiile în fișier nu sunt afectate.')) return;
      if (st.ocol && st.ocol.cod === b.dataset.x) { clearTimeout(st.timer); st.ocol = null; st.deSalvat = false; st.faraCopie = false; st.conflicte = []; }
      await st.depozit.sterge(b.dataset.x); arata('ocol');
    }; });
    if (st.conflicte.length) arataConflicte();
  }

  const citesteFisier = (f, ca) => new Promise((ok, nu) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => nu(r.error); ca === 'text' ? r.readAsText(f) : r.readAsArrayBuffer(f); });
  async function importa(fisiere, opt) {
    const doarUP = opt && opt.ups;   // Set de UP-uri alese din folderul AS2007 (null = toate)
    if (!fisiere.length) { toast('Alege întâi fișierele'); return; }
    const rap = []; const nume = (f) => f.name.toLowerCase();
    try {
      for (const f of fisiere.filter((x) => nume(x).endsWith('.json'))) {
        const t = await citesteFisier(f, 'text'); let j; try { j = JSON.parse(t); } catch (e) { rap.push(`✗ ${f.name}: nu e JSON valid`); continue; }
        if (j && j.versiune !== undefined) {
          const o = ForestralDB.dinJSON(t);
          if (await st.depozit.citeste(o.cod) && !confirm(`Ocolul ${o.cod} există deja în browser. Îl înlocuiești cu copia din ${f.name}?`)) continue;
          if (!await deschideOcol(o)) continue; await salveazaAcum(); rap.push(`✓ ${f.name}: ocolul ${o.cod} restaurat (${o.A.length} UA)`);
        } else {
          const lista = Array.isArray(j) ? j : (j && j.lista) || [];
          if (!st.ocol) { rap.push(`✗ ${f.name}: deschide sau creează întâi ocolul`); continue; }
          const r = ForestralDB.reuneste(st.ocol, ForestralImport.dinFiseTelefon(lista)); st.conflicte.push(...r.conflicte);
          rap.push(`✓ ${f.name}: ${r.adaugate} UA adăugate, ${r.identice} identice, ${r.conflicte.length} diferite`);
        }
      }
      const xa = fisiere.find((x) => /^os\d+a\.xlsx?$/.test(nume(x))), xs = fisiere.find((x) => /^os\d+s\.xlsx?$/.test(nume(x)));
      if (xa || xs) {
        if (!xa || !xs) rap.push('✗ Pentru fișe sunt necesare ambele fișiere: os<ocol>a.xls și os<ocol>s.xls');
        else xls: {
          const cod = nume(xa).match(/^os(\d+)a/)[1];
          if (!st.ocol || st.ocol.cod !== cod) { const ex = await st.depozit.citeste(cod); if (!await deschideOcol(ex || ForestralDB.ocolNou({ cod }))) { rap.push('✗ Import oprit: ocolul deschis are modificări nesalvate'); break xls; } }
          const wa = XLSX.read(await citesteFisier(xa)), ws = XLSX.read(await citesteFisier(xs));
          const d = ForestralImport.dinXls(wa, ws);
          const r = ForestralDB.reuneste(st.ocol, d); st.conflicte.push(...r.conflicte);
          rap.push(`✓ ${xa.name} + ${xs.name}: ${r.adaugate} UA adăugate, ${r.identice} identice, ${r.conflicte.length} diferite`);
        }
      }
      for (const f of fisiere.filter((x) => /^os\d+\.dbf$/.test(nume(x)))) {   // tabelele AS2007: os = fișe + elemente, osc = valorile calculate
        const cod = nume(f).match(/^os(\d+)/)[1], fc = fisiere.find((x) => nume(x) === 'osc' + cod + '.dbf');
        if (!st.ocol || st.ocol.cod !== cod) { const ex = await st.depozit.citeste(cod); if (!await deschideOcol(ex || ForestralDB.ocolNou({ cod }))) { rap.push('✗ Import oprit: ocolul deschis are modificări nesalvate'); continue; } }
        const os = ForestralDBF.citesteDbf(await citesteFisier(f)).randuri, osc = fc ? ForestralDBF.citesteDbf(await citesteFisier(fc)).randuri : [];
        const r = ForestralDB.reuneste(st.ocol, ForestralImport.dinDbfAS(doarUP ? os.filter((x) => doarUP.has(x.UP)) : os, osc)); st.conflicte.push(...r.conflicte);
        rap.push(`✓ ${f.name}${fc ? ' + ' + fc.name : ''}: ${r.adaugate} UA adăugate, ${r.identice} identice, ${r.conflicte.length} diferite` + (fc ? '' : ' — lipsește osc' + cod + '.dbf, valorile calculate sunt goale'));
      }
      for (const f of fisiere.filter((x) => /^tot\d+\.dbf$/.test(nume(x)))) {
        const cod = nume(f).match(/^tot(\d+)/)[1];
        if (!st.ocol || st.ocol.cod !== cod) { const ex = await st.depozit.citeste(cod); if (!await deschideOcol(ex || ForestralDB.ocolNou({ cod }))) { rap.push('✗ Import oprit: ocolul deschis are modificări nesalvate'); continue; } }
        const sn = ForestralDBF.structuraDinTot(ForestralDBF.citesteDbf(await citesteFisier(f)).randuri);
        if (doarUP) sn.ups = ((st.ocol.structura && st.ocol.structura.ups) || []).filter((u) => !doarUP.has(u.up)).concat(sn.ups.filter((u) => doarUP.has(u.up))).sort((a, b) => a.up - b.up);   // celelalte UP-uri rămân
        st.ocol.structura = sn;
        const v = ForestralImport.verificaNrUA(st.ocol.structura, st.ocol.A);
        rap.push(`✓ ${f.name}: ${st.ocol.structura.ups.length} UP-uri` + (v.length ? ` — numărul de UA diferă: ${v.map((x) => `UP ${x.up} (structură ${x.asteptat}, fișe ${x.gasit})`).join(', ')}` : st.ocol.A.length ? ' — numărul de UA corespunde pe toate UP-urile' : ''));
      }
      const necunoscute = fisiere.filter((x) => !/\.json$|^os\d+[as]\.xlsx?$|^(tot|os|osc)\d+\.dbf$/.test(nume(x)));
      necunoscute.forEach((f) => rap.push(`✗ ${f.name}: tip de fișier necunoscut`));
      if (st.ocol) { const u = upuri(); if (!u.includes(st.up)) st.up = u[0] || 0; marcheazaModificat(); await salveazaAcum(); }
    } catch (e) { rap.push('✗ Eroare: ' + e.message); console.error(e); }
    arata('ocol'); $('#o-rap').innerHTML = rap.map((x) => `<div>${esc(x)}</div>`).join('');
  }
  function arataConflicte() {
    const c = st.conflicte, box = $('#o-conf'); if (!box) return;
    if (!c.length) { box.innerHTML = ''; return; }
    const txt = (x) => JSON.stringify(x.a) + '\n' + x.s.map((e) => JSON.stringify(e)).join('\n');
    const k = c[0];
    box.innerHTML = `<div class="card"><h3 style="margin-top:0">UA diferite la import (${c.length})</h3>
      <p>UA <b>${esc(k.cheie.replace(/\|/g, ' / '))}</b> există deja și diferă de cea importată.</p>
      <div class="conflict"><div><b>Existentă</b><pre>${esc(txt(k.existent))}</pre><button data-c="existent">Păstrează existenta</button></div>
      <div><b>Importată</b><pre>${esc(txt(k.nou))}</pre><button class="p" data-c="nou">Folosește importata</button></div></div>
      <div class="rand" style="margin-top:8px"><button data-t="existent">Păstrează toate existente</button><button data-t="nou">Folosește toate importatele</button></div></div>`;
    $$('[data-c]', box).forEach((b) => { b.onclick = () => { ForestralDB.aplicaConflict(st.ocol, c.shift(), b.dataset.c); marcheazaModificat(); arataConflicte(); }; });
    $$('[data-t]', box).forEach((b) => { b.onclick = () => { while (c.length) ForestralDB.aplicaConflict(st.ocol, c.shift(), b.dataset.t); marcheazaModificat(); arataConflicte(); }; });
  }

  // ================= ECRAN: STRUCTURĂ =================
  function ecranStructura(z) {
    const o = st.ocol; const ups = o.structura.ups;
    const nrua = (up) => o.A.filter((a) => N(a.up) === up).length;
    z.innerHTML = `<h2>Structură OS / UP / SUP</h2>
      <div class="card"><div class="rand"><label>O.S. <input id="s-os" size="4" value="${esc(o.os)}"></label><label>Denumire <input id="s-den" size="34" value="${esc(o.denumire)}"></label></div></div>
      <div class="card"><h3 style="margin-top:0">Unități de producție</h3>
      <table class="t" id="s-ups"><tr><th>UP</th><th>ANJ</th><th>ANJV</th><th>Perioadă</th><th>Suprafață (ha)</th><th>NRUA (structură)</th><th>UA în fișe</th><th></th></tr>
      ${ups.map((u, i) => `<tr class="${u.up === st.up ? 'sel' : ''}" data-i="${i}"><td>${esc(u.up)}</td>${['anj', 'anjv', 'period', 'sprt', 'nrua'].map((k) => `<td><input data-k="${k}" value="${esc(u[k])}" size="6"></td>`).join('')}
      <td class="num">${nrua(u.up)}</td><td><button class="mic" data-sel="${esc(u.up)}">SUP-uri</button> <button class="mic" data-del="${i}">×</button></td></tr>`).join('')}</table>
      <div class="rand" style="margin-top:8px"><input id="s-nou" size="4" placeholder="nr. UP"><button id="s-add">Adaugă UP</button></div></div>
      <div class="card" id="s-sups"></div>`;
    $('#s-os').onchange = (e) => { o.os = e.target.value.trim(); marcheazaModificat(); };
    $('#s-den').onchange = (e) => { o.denumire = e.target.value.trim(); marcheazaModificat(); };
    $$('#s-ups tr[data-i] input').forEach((inp) => { inp.onchange = () => { ups[+inp.closest('tr').dataset.i][inp.dataset.k] = N(inp.value); marcheazaModificat(); }; });
    $$('[data-sel]').forEach((b) => { b.onclick = () => { st.up = N(b.dataset.sel); arata('structura'); }; });
    $$('[data-del]').forEach((b) => { b.onclick = () => { const u = ups[+b.dataset.del]; if (confirm(`Ștergi UP ${u.up} din structură? Fișele rămân.`)) { ups.splice(+b.dataset.del, 1); marcheazaModificat(); arata('structura'); } }; });
    $('#s-add').onclick = () => { const n = N($('#s-nou').value); if (!n || ups.some((u) => u.up === n)) { toast('Număr de UP invalid sau existent'); return; }
      ups.push({ up: n, anj: new Date().getFullYear(), anjv: 0, nrua: 0, sprt: 0, stare: 0, period: 1, sups: [] }); ups.sort((a, b) => a.up - b.up); st.up = n; marcheazaModificat(); arata('structura'); };
    const u = ups.find((x) => x.up === st.up), box = $('#s-sups');
    if (!u) { box.innerHTML = '<p class="nota">Alege un UP pentru a-i vedea subunitățile.</p>'; return; }
    box.innerHTML = `<h3 style="margin-top:0">Subunități (SUP) — UP ${esc(u.up)}</h3><table class="t"><tr><th>SUP</th><th>Suprafață (ha)</th><th>Ciclu (ani)</th><th></th></tr>
      ${u.sups.map((s, i) => `<tr data-j="${i}"><td><input data-k="sup" value="${esc(s.sup)}" size="2"></td><td><input data-k="spr" value="${esc(s.spr)}" size="8"></td><td><input data-k="cic" value="${esc(s.cic)}" size="4"></td><td><button class="mic" data-dj="${i}">×</button></td></tr>`).join('')}</table>
      <div class="rand" style="margin-top:8px"><button id="s-addsup">Adaugă SUP</button><span class="nota">Suma SUP: ${u.sups.reduce((x, s) => x + N(s.spr), 0).toFixed(2)} ha</span></div>`;
    $$('tr[data-j] input', box).forEach((inp) => { inp.onchange = () => { const s = u.sups[+inp.closest('tr').dataset.j]; s[inp.dataset.k] = inp.dataset.k === 'sup' ? inp.value.trim().toUpperCase() : N(inp.value); marcheazaModificat(); }; });
    $$('[data-dj]', box).forEach((b) => { b.onclick = () => { u.sups.splice(+b.dataset.dj, 1); marcheazaModificat(); arata('structura'); }; });
    $('#s-addsup').onclick = () => { u.sups.push({ sup: '', spr: 0, cic: 0 }); marcheazaModificat(); arata('structura'); };
  }

  // ================= ECRAN: SCHEMĂ ECO =================
  const ECO_COL = [['ts', 'Tip stațiune'], ['sol', 'Sol'], ['tp', 'Tip pădure'], ['prov', 'Proveniență'], ['descriere', 'Descriere'], ['spr', 'Suprafață (ha)']];
  function ecranEco(z) {
    const o = st.ocol;
    z.innerHTML = `<h2>Schemă eco-tipologică</h2><div class="card"><div class="rand" id="e-up"></div>
      <p class="nota" style="margin:6px 0">Când schema are rânduri, validarea verifică TS, SOL, TP și proveniențele față de ea (regulile 10, 13, 15, 59, 112, 113). Fără schemă, aceste verificări se sar.</p>
      <table class="t" id="e-t"></table><div class="rand" style="margin-top:8px"><button id="e-add">Adaugă rând</button></div></div>`;
    $('#e-up').appendChild(selectorUP(() => arata('eco')));
    const rows = o.eco.filter((r) => N(r.up) === st.up);
    $('#e-t').innerHTML = `<tr>${ECO_COL.map(([, t]) => `<th>${t}</th>`).join('')}<th></th></tr>` + rows.map((r) => `<tr data-i="${o.eco.indexOf(r)}">${ECO_COL.map(([k]) => `<td><input data-k="${k}" value="${esc(r.rand[k])}" size="${k === 'descriere' ? 30 : 8}"></td>`).join('')}<td><button class="mic" data-x>×</button></td></tr>`).join('');
    $$('#e-t input').forEach((inp) => { inp.onchange = () => { o.eco[+inp.closest('tr').dataset.i].rand[inp.dataset.k] = inp.value.trim(); marcheazaModificat(); }; });
    $$('#e-t [data-x]').forEach((b) => { b.onclick = () => { o.eco.splice(+b.closest('tr').dataset.i, 1); marcheazaModificat(); arata('eco'); }; });
    $('#e-add').onclick = () => { o.eco.push({ up: st.up, rand: {} }); marcheazaModificat(); arata('eco'); };
  }
  const ecoUP = () => (st.ocol ? st.ocol.eco.filter((r) => N(r.up) === st.up).map((r) => r.rand) : []);

  // ================= ECRAN: CULEGERE =================
  // rândurile fișei de descriere tipărite, în ordinea de pe hârtie; [câmp, etichetă, lățime în coloane]
  const GRUPE = [
    ['UA, suprafață, categorie funcțională', [['ua1', 'U.A.'], ['ua2', 'lit.'], ['dec1', '% supr 1'], ['dec2', '% supr 2'], ['dec3', '% supr 3'], ['sup', 'SUP'], ['ff', 'Fond funciar (F)'], ['spr', 'Suprafața (SPR)'], ['fls', 'FLS'], ['gf', 'GF'], ['fct1', 'FCT 1'], ['fct2', 'FCT 2'], ['fct3', 'FCT 3']]],
    ['Relief, altitudine, sol, stațiune', [['rlf', 'Relief (RLF)'], ['cnf', 'CNF'], ['exp', 'EXP'], ['inc', 'INC'], ['alt1', 'Alt. min (medie)'], ['alt2', 'Alt. max'], ['sol', 'SOL'], ['erz', 'ERZ'], ['flr', 'FLR'], ['ts', 'Tip stațiune (TS)'], ['inv', 'INV']]],
    ['Tip pădure, poluare, drum, arboret', [['tp', 'Tip pădure (TP)'], ['crti', 'CRT'], ['pol1', 'POL 1'], ['pol2', 'POL 2'], ['pol3', 'POL 3'], ['lit', 'LIT'], ['drm', 'Drum (DRM)'], ['dst', 'Distanța (DST)'], ['str', 'STR'], ['cns', 'CNS'], ['clp', 'CLP'], ['ta', 'Vârsta act. (TA)'], ['reg', 'REG']]],
    ['Vârsta exploatabilității, lucrări, date complementare', [['te', 'Vârsta exp. (TE)'], ['ex', 'EX'], ['urg', 'Urgența (URG)'], ['prm', 'PRM'], ['nin', 'NIN'], ['nid', 'NID'], ['lx1', 'Lucr. exec. 1'], ['lx2', 'Lucr. exec. 2'], ['lp1', 'Lucr. prop. 1'], ['lp2', 'Lucr. prop. 2'], ['lp3', 'Lucr. prop. 3'], ['dc1', 'Date compl. 1'], ['dc2', 'DC 2'], ['dc3', 'DC 3'], ['dc4', 'DC 4']]],
    ['Compoziția-țel, subarboret', [['cel1', 'Sp 1'], ['cpr1', 'Prop.'], ['cel', 'Sp 2…6 cu prop.', 4], ['sba', 'Subarboret (SBA)', 2], ['so', 'SO'], ['mr', 'MR'], ['ds', 'DS']]],
    ['Semințiș utilizabil', [['vs', 'VS'], ['mel1', 'Sp 1'], ['mpr1', 'Prop.'], ['mel', 'Sp 2…6 cu prop.', 4], ['soc', 'SOC'], ['rs', 'RS']]]
  ];
  // ordinea din fișa de descriere tipărită; după ea, câmpurile calculate de AS2007 (gri)
  const ELEM_FISA = ['elm', 'mrg', 'vrt', 'prp', 'dm', 'hm', 'm', 'cp', 'ams', 'elg', 'vit', 'tel', 'cal', 'vol', 'crs', 'pex1', 'pex2', 'pex3', 'prov'];
  const ELEM_CALC = ['spf', 'hsi', 'dmc', 'hmc', 'cpc', 'crsc', 'vexpr', 'vexra', 'vexcu', 'vexig', 'vextc'];
  const ELEM_COL = [...ELEM_FISA, ...ELEM_CALC];
  const TEXT = new Set(['ua2', 'sup', 'fct1', 'fct2', 'fct3', 'cnf', 'exp', 'sol', 'erz', 'crti', 'pol3', 'drm', 'lx1', 'lx2', 'lp1', 'lp2', 'lp3', 'dc1', 'dc2', 'dc3', 'dc4', 'sba', 'cel1', 'cel', 'mel1', 'mel', 'elm', 'prov']);
  // valoarea scrisă: text pentru câmpurile text (ua2 păstrează spațiul din față), număr pentru restul, gol = ''
  const FIX = new Set(['ua2', 'cel', 'mel']);   // câmpuri cu lățime fixă AS2007: spațiile din față contează
  const valoare = (k, v) => { if (TEXT.has(k)) return FIX.has(k) ? v.replace(/\s+$/, k === 'ua2' ? '' : '').toUpperCase() : v.trim().toUpperCase(); const t = v.trim().replace(',', '.'); if (t === '') return ''; const x = Number(t); return isNaN(x) ? t : x; };
  // ca în fisaLaAS: subparcelele (FLS<30) se păstrează cu spațiu înainte (' B'); terenurile speciale fără (V, L)
  const formaUA2 = (u, fls) => { const s = S(u).trim(); return s.length === 1 && N(fls) < 30 ? ' ' + s : s; };
  const uaCurenta = () => (st.ocol && st.ua ? st.ocol.A.find((a) => cheieUA(a) === st.ua) : null);
  const elementeUA = (a) => st.ocol.S.filter((e) => cheieUA(e) === cheieUA(a));
  const compTel = (a) => (S(a.cel1).trim() ? S(a.cel1).trim() + ' ' + S(a.cpr1) + ' ' + S(a.cel).replace(/\s+0(?=\s|$)/g, '').trim() : '');

  function ecranCulegere(z) {
    z.innerHTML = `<h2>Culegere</h2><div class="card"><div class="rand" id="c-up"></div>
      <div class="rand" style="margin:8px 0"><input id="c-filtru" placeholder="caută UA, SUP, TP…" size="24"><button id="c-nou" title="F2">UA nouă (F2)</button>
      <span class="nota">Enter = câmpul următor · F2 = UA nouă · F3 = element nou · F9 = calculează UA · Ctrl+S = copie în fișier</span></div>
      <div class="grila"><table class="t" id="c-uas"></table></div></div><div id="c-fisa"></div>`;
    $('#c-up').appendChild(selectorUP(() => arata('culegere')));
    $('#c-filtru').oninput = listaUA; $('#c-nou').onclick = uaNoua;
    listaUA(); fisa();
  }
  function listaUA() {
    const f = ($('#c-filtru') || { value: '' }).value.trim().toUpperCase();
    const rows = st.ocol.A.filter((a) => N(a.up) === st.up).sort((x, y) => N(x.ua1) - N(y.ua1) || S(x.ua2).localeCompare(S(y.ua2)))
      .filter((a) => !f || [a.ua1 + S(a.ua2).trim(), a.sup, a.tp, a.ts, a.fls].map((x) => S(x).toUpperCase()).join(' ').includes(f));
    const err = new Set(eroriUP().filter((e) => !e.avertisment).map((e) => cheieUA(e)));
    $('#c-uas').innerHTML = `<tr><th>UA</th><th>SUP</th><th>FLS</th><th>SPR</th><th>TS</th><th>TP</th><th>TA</th><th>LP1</th><th>Compoziție-țel</th><th>Elem.</th></tr>` +
      (rows.length ? rows.map((a) => `<tr data-k="${esc(cheieUA(a))}" class="${cheieUA(a) === st.ua ? 'sel' : ''}"><td${err.has(cheieUA(a)) ? ' class="err"' : ''}>${esc(a.ua1)}${esc(S(a.ua2).trim())}</td><td>${esc(a.sup)}</td><td>${esc(a.fls)}</td>
        <td class="num">${esc(a.spr)}</td><td>${esc(a.ts)}</td><td>${esc(a.tp)}</td><td>${esc(a.ta)}</td><td>${esc(a.lp1)}</td><td>${esc(compTel(a))}</td><td class="num">${elementeUA(a).length}</td></tr>`).join('')
        : '<tr><td colspan="10" class="gol">Nicio UA în acest UP. Importă fișele sau apasă F2.</td></tr>');
    $$('#c-uas tr[data-k]').forEach((tr) => { tr.onclick = () => { st.ua = tr.dataset.k; st.dif = {}; listaUA(); fisa(); }; });
  }
  function fisa(focus) {
    const box = $('#c-fisa'); if (!box) return; const a = uaCurenta();
    if (!a) { box.innerHTML = '<div class="card nota">Alege o UA din tabel.</div>'; return; }
    const errCamp = new Set(eroriUP().filter((e) => cheieUA(e) === cheieUA(a) && !e.elm && !e.avertisment).map((e) => e.camp));
    const els = elementeUA(a);
    box.innerHTML = `<div class="card"><div class="rand"><h2 style="margin:0">UA ${esc(a.ua1)}${esc(S(a.ua2).trim())}</h2>
        <button id="c-calc" title="F9">Calculează (F9)</button><button id="c-el" title="F3">Element nou (F3)</button><button id="c-del">Șterge UA</button></div>
      ${GRUPE.map(([t, c]) => `<h3>${t}</h3><div class="fisa" style="--n:${c.reduce((s, x) => s + (x[2] || 1), 0)}">${c.map(([k, l, w]) => `<label${errCamp.has(k) ? ' class="err"' : ''}${w ? ` style="grid-column:span ${w}"` : ''} title="${k.toUpperCase()}">${l}<input data-a="${k}" value="${esc(a[k])}"></label>`).join('')}</div>`).join('')}
      <h3>Elemente de arboret</h3><div class="grila"><table class="t" id="c-els"><tr>${ELEM_COL.map((k) => `<th${ELEM_CALC.includes(k) ? ' class="calc" title="calculat de AS2007"' : ''}>${k.toUpperCase()}</th>`).join('')}<th></th></tr>
      ${els.map((e, i) => `<tr data-i="${i}">${ELEM_COL.map((k) => { const d = st.dif[i + '|' + k]; return `<td${d !== undefined ? ` class="dif" title="calculat: ${d}"` : ''}><input data-e="${k}" value="${esc(e[k])}" size="${['prov'].includes(k) ? 6 : 3}"></td>`; }).join('')}<td><button class="mic" data-x="${i}">×</button></td></tr>`).join('')}
      </table></div><p class="nota" style="margin-top:6px">Câmpurile calculate goale (CPC, HMC, DMC, VOL la INV=1, CRSC, VEX…) se completează cu F9; celulele galbene diferă de calcul (valoarea calculată e în dreptul mouse-ului).</p></div>`;
    $$('[data-a]', box).forEach((inp) => { inp.onchange = () => {
      const k = inp.dataset.a, v = valoare(k, inp.value), vechi = cheieUA(a);
      if (['ua1', 'ua2', 'fls'].includes(k)) {
        const nou = { ...a, [k]: v }; nou.ua2 = formaUA2(nou.ua2, nou.fls);
        if (cheieUA(nou) !== vechi && st.ocol.A.some((x) => x !== a && cheieUA(x) === cheieUA(nou))) { toast('Există deja UA ' + nou.ua1 + S(nou.ua2).trim()); inp.value = a[k]; return; }
        elementeUA(a).forEach((e) => { e.ua1 = nou.ua1; e.ua2 = nou.ua2; }); a[k] = v; a.ua1 = nou.ua1; a.ua2 = nou.ua2; st.ua = cheieUA(a); if (st.ua !== vechi) listaUA();
      }
      else a[k] = v;
      marcheazaModificat(); if (['sup', 'fls', 'spr', 'ts', 'tp', 'ta', 'lp1', 'cel1', 'cpr1', 'cel'].includes(k)) listaUA();
    }; });
    $$('[data-e]', box).forEach((inp) => { inp.onchange = () => { const e = els[+inp.closest('tr').dataset.i]; e[inp.dataset.e] = valoare(inp.dataset.e, inp.value); delete st.dif[inp.closest('tr').dataset.i + '|' + inp.dataset.e]; marcheazaModificat(); }; });
    $$('[data-x]', box).forEach((b) => { b.onclick = () => { const e = els[+b.dataset.x]; if (!confirm('Ștergi elementul ' + (e.elm || '') + '?')) return; st.ocol.S.splice(st.ocol.S.indexOf(e), 1); st.dif = {}; marcheazaModificat(); fisa(); listaUA(); }; });
    $('#c-calc').onclick = calculeazaUA; $('#c-el').onclick = elementNou;
    $('#c-del').onclick = () => { if (!confirm(`Ștergi UA ${a.ua1}${S(a.ua2).trim()} cu toate elementele ei?`)) return;
      const k = cheieUA(a); st.ocol.A = st.ocol.A.filter((x) => x !== a); st.ocol.S = st.ocol.S.filter((e) => cheieUA(e) !== k); st.ua = null; marcheazaModificat(); listaUA(); fisa(); };
    if (focus) { const t = $(focus, box); if (t) { t.focus(); t.select(); } }
  }
  function uaNoua() {
    if (!st.up) { toast('Adaugă întâi un UP în structură'); return; }
    const max = st.ocol.A.filter((a) => N(a.up) === st.up).reduce((m, a) => Math.max(m, N(a.ua1)), 0);
    const model = st.ocol.A.find((x) => N(x.up) === st.up) || st.ocol.A[0];
    const a = { adm: model ? model.adm : 1, up: st.up, ua1: max + 1, ua2: '' };
    ForestralImport.COLOANE_A.forEach((k) => { if (!(k in a)) a[k] = ''; });
    st.ocol.A.push(a); st.ua = cheieUA(a); st.dif = {}; marcheazaModificat();
    if (st.sectiune !== 'culegere') arata('culegere'); else { listaUA(); fisa('[data-a="ua1"]'); }
  }
  function elementNou() {
    const a = uaCurenta(); if (!a) { toast('Alege întâi o UA'); return; }
    const e = {}; ForestralImport.COLOANE_S.forEach((k) => { e[k] = ''; }); Object.assign(e, { adm: a.adm, up: a.up, ua1: a.ua1, ua2: a.ua2 });
    const els = elementeUA(a); const ultim = els.length ? st.ocol.S.indexOf(els[els.length - 1]) + 1 : st.ocol.S.length;
    st.ocol.S.splice(ultim, 0, e); marcheazaModificat(); fisa(`#c-els tr[data-i="${els.length}"] [data-e="elm"]`); listaUA();
  }
  async function calculeazaUA() {
    const a = uaCurenta(); if (!a) { toast('Alege întâi o UA'); return; }
    try { await motor(); } catch (e) { toast('Nu pot încărca tabelele AS2007: ' + e.message); return; }
    const els = elementeUA(a); if (!els.length) { toast('UA nu are elemente'); return; }
    let r; try { r = ForestralCulegere.calculeaza(a, els); } catch (e) { toast('Calculul nu a reușit: ' + e.message); console.error(e); return; }
    els.forEach((e, i) => Object.assign(e, r.s[i]));
    st.dif = {}; r.diferente.forEach((d) => { st.dif[d.idx + '|' + d.camp] = d.calculat; });
    marcheazaModificat(); fisa(); toast(r.diferente.length ? `Calculat; ${r.diferente.length} valori diferă de calcul (galben)` : '✓ Calculat');
  }

  // ================= ECRAN: VALIDARE / STARE UP =================
  const eroriUP = () => (st.erori && st.erori.up === st.up ? st.erori.lista : []);
  function ecranValidare(z) {
    z.innerHTML = `<h2>Validare</h2><div class="card"><div class="rand" id="v-up"><button class="p" id="v-go">Validează UP</button><label><input type="checkbox" id="v-av" checked> arată avertismentele</label></div>
      <div id="v-rez" style="margin-top:10px"></div></div>`;
    $('#v-up').prepend(selectorUP(() => arata('validare')));
    const rez = () => {
      const e = eroriUP(); const arataAv = $('#v-av').checked;
      const vz = e.filter((x) => arataAv || !x.avertisment); const n = e.filter((x) => !x.avertisment).length;
      $('#v-rez').innerHTML = `<p><b>${n ? n + ' erori' : 'Nicio eroare'}</b>${e.length - n ? `, ${e.length - n} avertismente` : ''} în UP ${st.up}.</p>` + (vz.length ? `<div class="erori"><table class="t"><tr><th>Nr.</th><th>Cod</th><th>Mesaj</th><th>UA</th><th>Element</th><th>Câmp</th></tr>
        ${vz.map((x, i) => `<tr data-i="${e.indexOf(x)}" class="${x.avertisment ? 'av' : ''}"><td>(${x.nr})${x.avertisment ? ' (a)' : ''}</td><td>${esc(x.cod)}</td><td style="white-space:normal;max-width:520px">${esc(x.mesaj)}</td><td>${esc(x.ua1)}${esc(S(x.ua2).trim())}</td><td>${esc(x.elm || '')}</td><td>${esc(x.camp.toUpperCase())}</td></tr>`).join('')}</table></div>` : '');
      $$('#v-rez tr[data-i]').forEach((tr) => { tr.onclick = () => { const x = e[+tr.dataset.i]; st.ua = cheieUA(x); arata('culegere');
        if (x.elm) { const els = elementeUA(uaCurenta()); const i = els.findIndex((el) => S(el.elm).trim().toUpperCase() === x.elm); fisa(`#c-els tr[data-i="${i}"] [data-e="${x.camp}"]`); } else fisa(`[data-a="${x.camp}"]`); }; });
    };
    const valideaza = () => { st.erori = { up: st.up, lista: ForestralValidare.valideaza(st.ocol.A, st.ocol.S, st.ocol.structura, st.up, ecoUP()) }; };
    $('#v-go').onclick = () => { valideaza(); rez(); bara(); };
    $('#v-av').onchange = rez;
    if (!st.erori || st.erori.up !== st.up) valideaza();
    rez();
  }
  function ecranStare(z) {
    const c = stareCurenta();
    z.innerHTML = `<h2>Stare UP</h2><div class="card"><div class="rand" id="t-up"></div>
      ${c ? `<p style="margin-top:10px;font-size:15px">UP ${st.up}: <b style="color:${c.stare === 'corect' ? 'var(--v)' : 'var(--r)'}">${c.stare === 'corect' ? 'corect' : 'cu ' + c.n + ' erori'}</b></p>
      <p class="nota">${c.stare === 'corect' ? 'Toate listele se pot genera.' : 'Listele se pot genera doar după corectarea erorilor (ca în AS2007). Vezi Validare.'}</p>
      <p class="nota">UA în fișe: ${st.ocol.A.filter((a) => N(a.up) === st.up).length}; elemente: ${st.ocol.S.filter((e) => N(e.up) === st.up).length}.</p>` : '<p class="nota">Nu există UP-uri.</p>'}</div>`;
    $('#t-up').appendChild(selectorUP(() => arata('stare')));
  }

  // ================= ECRAN: PROGNOZĂ =================
  const DECENII = ['Actuala amenajare', 'După 10 ani', 'După 20 ani', 'După 30 ani'];
  function supuri() {
    const u = st.ocol.structura.ups.find((x) => x.up === st.up);
    const s = new Set(u ? u.sups.map((x) => x.sup) : []); st.ocol.A.filter((a) => N(a.up) === st.up).forEach((a) => s.add(S(a.sup).trim()));
    return [...s].filter((x) => /^[A-Z]$/.test(x)).sort();
  }
  function ecranPrognoza(z) {
    const o = st.ocol; o.prognoza[st.up] = o.prognoza[st.up] || {};
    const p = o.prognoza[st.up]; const sups = supuri();
    z.innerHTML = `<h2>Prognoză (L30.5)</h2><div class="card"><div class="rand" id="p-up"></div>
      <p style="margin:10px 0"><b>Introduceți posibilitatea adoptată</b> (m³/an), pe subunități, pentru fiecare deceniu.</p>
      <table class="t"><tr><th>SUP</th><th>Elemente</th><th>Valori</th></tr>
      ${sups.map((s) => DECENII.map((d, i) => `<tr><td>${i === 0 ? esc(s) : ''}</td><td>Posibilitate adoptată (${d})</td><td><input data-s="${esc(s)}" data-i="${i}" value="${p[s] && p[s][i] ? esc(p[s][i]) : ''}" size="8"></td></tr>`).join('')).join('')}
      </table><p class="nota" style="margin-top:8px">Gol = 0, ca în AS2007. Atenție: valorile se păstrează în ocol, dar <b>încă nu modifică lista 305</b> — regula exactă din AS2007 e în verificare; lista folosește deocamdată posibilitatea calculată.</p></div>`;
    $('#p-up').appendChild(selectorUP(() => arata('prognoza')));
    $$('[data-s]').forEach((inp) => { inp.onchange = () => { const s = inp.dataset.s; p[s] = p[s] || [0, 0, 0, 0]; p[s][+inp.dataset.i] = N(inp.value); marcheazaModificat(); }; });
  }

  // ================= ECRAN: LISTE =================
  function paramListe() {
    const u = st.ocol.structura.ups.find((x) => x.up === st.up); const cic = {};
    if (u) u.sups.forEach((s) => { if (N(s.cic)) cic[s.sup] = N(s.cic); });
    return { ocol: st.ocol.cod, os: st.ocol.os, up: st.up, cic, prognoza: st.ocol.prognoza[st.up] || {} };
  }
  function ecranListe(z) {
    const c = stareCurenta(); const blocat = !c || c.stare !== 'corect';
    z.innerHTML = `<h2>Liste AS2007</h2><div class="card"><div class="rand" id="l-up">
      <label>Tip listare <select id="l-mod"><option value="final">Proiect final (margini alternante)</option><option value="conferinta">Conferință (margine stângă)</option></select></label>
      <button id="l-xls" class="p">Toate în Excel</button><button id="l-pdf" class="p">Toate în PDF</button></div>
      ${blocat ? `<p style="color:var(--r);margin-top:8px"><b>UP-ul are erori de validare</b> (${c ? c.n : 0}). Listele se pot genera după corectare.</p>` : ''}</div>
      <div class="card"><table class="t liste">${ForestralAS.LISTE.map(([cod, t]) => `<tr><td>${esc(t)}</td><td><button class="mic" data-x="${cod}">XLS</button> <button class="mic" data-p="${cod}">PDF</button></td></tr>`).join('')}</table></div>`;
    $('#l-up').prepend(selectorUP(() => arata('liste')));
    $$('#zona button').forEach((b) => { if (b.id !== '' || b.dataset.x || b.dataset.p) b.disabled = blocat; });
    $('#l-xls').onclick = () => liste(null, 'xls'); $('#l-pdf').onclick = () => liste(null, 'pdf');
    $$('[data-x]').forEach((b) => { b.onclick = () => liste(b.dataset.x, 'xls'); });
    $$('[data-p]').forEach((b) => { b.onclick = () => liste(b.dataset.p, 'pdf'); });
  }
  async function liste(cod, fmt) {
    try { await motor(); } catch (e) { toast('Nu pot încărca tabelele AS2007: ' + e.message); return; }
    const p = paramListe(); let ctx;
    try { ctx = AS2007L.context(st.ocol.A, st.ocol.S, p); } catch (e) { toast('Eroare la pregătirea listelor: ' + e.message); console.error(e); return; }
    const tab = (c) => { try { return AS2007L.lista(c, ctx); } catch (e) { console.error(c, e); return null; } };
    const coduri = cod ? [cod] : ForestralAS.LISTE.map((x) => x[0]);
    const titlu = (c) => (ForestralAS.LISTE.find((x) => x[0] === c) || [c, c])[1];
    if (fmt === 'xls') {
      const wb = XLSX.utils.book_new(); let n = 0;
      coduri.forEach((c) => { const t = tab(c); if (t) { XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(t), ('l' + c).slice(0, 31)); n++; } });
      if (!n) { toast('Nicio listă generată'); return; }
      const f = cod ? ForestralAS.numeFisier(p, cod, 'xls') : 'liste_' + p.ocol + String(p.up).padStart(2, '0') + '.xlsx';
      XLSX.writeFile(wb, f, cod ? { bookType: 'biff8' } : {}); toast('✓ ' + f);
    } else {
      if (!(window.jspdf && window.jspdf.jsPDF)) { toast('Biblioteca PDF nu s-a încărcat (prima deschidere necesită internet)'); return; }
      const mod = $('#l-mod').value; let doc = null;
      const PL = window.AS2007PDFListe; let M = null;
      if (PL) { try { M = await PL.incarcaMachete(); } catch (e) { console.warn('Machetele AS2007 nu s-au încărcat, listele ies ca tabel simplu', e); } }
      coduri.forEach((c) => {
        const t = tab(c); if (!t || (!cod && t.length <= 3)) return;
        if (M && PL.areAS(c)) {            // lista arată ca în AS2007 (macheta originală)
          if (!doc) { doc = new window.jspdf.jsPDF({ orientation: PL.orientare(c, M), unit: 'mm', format: 'a4' }); PL.adauga(doc, c, t, p, M, false); }
          else PL.adauga(doc, c, t, p, M, true);
          return;
        }
        if (!doc) { doc = new window.jspdf.jsPDF({ orientation: t[0].length > 9 ? 'l' : 'p', unit: 'mm', format: 'a4' }); ForestralAS.pdfLista(doc, c, titlu(c), t, p, true, mod); }
        else ForestralAS.pdfLista(doc, c, titlu(c), t, p, false, mod);
      });
      if (!doc) { toast('Nicio listă generată'); return; }
      const f = cod ? ForestralAS.numeFisier(p, cod, 'pdf') : 'liste_' + p.ocol + String(p.up).padStart(2, '0') + '.pdf';
      doc.save(f); toast('✓ ' + f);
    }
  }

  // ================= ECRAN: SALVARE =================
  function ecranSalvare(z) {
    const o = st.ocol;
    z.innerHTML = `<h2>Salvare și restaurare</h2>
      <div class="card"><p>Lucrul se salvează automat în acest browser. Browserul poate șterge datele (golirea istoricului, alt calculator), de aceea <b>salvează periodic o copie în fișier</b>.</p>
      <p class="nota" style="margin:6px 0">${o ? `Ocol ${esc(o.cod)} · ultima copie în fișier: ${o.salvatFisier ? new Date(o.salvatFisier).toLocaleString('ro-RO') : 'niciodată'}` : 'Niciun ocol deschis.'}</p>
      <div class="rand"><button class="p" id="z-copie"${o ? '' : ' disabled'}>Salvează copie (.json)</button><input type="file" id="z-fis" accept=".json"><button id="z-rest">Restaurează din copie</button></div></div>
      <div class="card"><h3 style="margin-top:0">Export pentru AS2007 și Forestral (telefon)</h3>
        <div class="rand"><button class="p" id="z-dbf"${o ? '' : ' disabled'}>Exportă pentru AS2007: os${o ? esc(o.cod) : '…'}.dbf + osc${o ? esc(o.cod) : '…'}.dbf</button></div>
        <p class="nota" style="margin:6px 0 12px">Pune cele două fișiere într-un folder separat (nu în folderul de lucru al AS2007). În AS2007: <b>Utilitare → Import UP selectat</b>, alegi acel folder și UP-ul;
        AS2007 înlocuiește UP-ul existent cu cel din Birou. UP-ul trebuie să existe deja în structura AS2007. Apoi rulează calculele în AS2007.</p>
        <div class="rand"><button id="z-xls"${o ? '' : ' disabled'}>Exportă os${o ? esc(o.cod) : '…'}a.xls și os${o ? esc(o.cod) : '…'}s.xls</button></div></div>`;
    $('#z-copie').onclick = salveazaCopie;
    $('#z-rest').onclick = () => { const f = $('#z-fis').files[0]; if (!f) { toast('Alege fișierul copiei (.json)'); return; } importa([f]); };
    $('#z-dbf').onclick = async () => {
      let d; try { d = ForestralImport.laDbfAS(o.A, o.S); } catch (e) { toast('✗ ' + e.message); return; }
      const fis = [['os' + o.cod + '.dbf', ForestralDBF.scrieDbf({ campuri: ForestralDBF.STRUCTURA.os, randuri: d.os })], ['osc' + o.cod + '.dbf', ForestralDBF.scrieDbf({ campuri: ForestralDBF.STRUCTURA.osc, randuri: d.osc })]];
      if (window.showDirectoryPicker) {   // Chrome, Edge, aplicația Windows: alegi folderul și se scriu amândouă acolo
        let dir; try { dir = await window.showDirectoryPicker({ mode: 'readwrite' }); } catch (e) { if (e.name !== 'AbortError') toast('✗ ' + e.message); return; }
        for (const [n, b] of fis) { const w = await (await dir.getFileHandle(n, { create: true })).createWritable(); await w.write(b); await w.close(); }
        toast('✓ ' + fis.map((x) => x[0]).join(' + ') + ' în folderul „' + dir.name + '” (' + d.os.length + ' UA)'); return;
      }
      fis.forEach(([n, b], i) => setTimeout(() => descarca(n, new Blob([b], { type: 'application/octet-stream' })), i * 600)); toast('✓ ' + fis.map((x) => x[0]).join(' + '));
    };
    $('#z-xls').onclick = () => { const w = ForestralImport.laXls(o.A, o.S, o.cod); XLSX.writeFile(w.a, w.numeA, { bookType: 'biff8' }); XLSX.writeFile(w.s, w.numeS, { bookType: 'biff8' }); toast('✓ ' + w.numeA + ', ' + w.numeS); };
  }

  window.Birou = { get ocol() { return st.ocol; }, salveaza: salveazaAcum, arata, marcheazaModificat, _st: st };
  porneste();
})();
