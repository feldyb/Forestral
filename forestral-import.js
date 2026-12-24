/*
 * forestral-import.js - importul si exportul datelor ocolului in formatele AS2007 si Forestral.
 *   dinXls(wbA, wbS)        os<ocol>a.xls + os<ocol>s.xls (workbook-uri SheetJS) -> {A, S}
 *   dinFiseTelefon(lista)   fisele salvate de Forestral pe telefon ([{data}]) -> {A, S}
 *   laXls(A, S, ocol)       -> {a, s, numeA, numeS} cu coloanele si ordinea AS2007
 *   verificaNrUA(structura, A), cheieUA(r)
 * Browser: window.ForestralImport (dupa xlsx, forestral-as.js). Node: require('./forestral-import.js').
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('xlsx'), require('./forestral-as.js'));
  else root.ForestralImport = factory(root.XLSX, root.ForestralAS);
})(typeof self !== 'undefined' ? self : this, function (XLSX, ForestralAS) {
  'use strict';
  const N = (v) => { const x = parseFloat(v); return isNaN(x) ? 0 : x; };
  const S = (v) => (v === undefined || v === null ? '' : String(v));

  // antetele fisierelor exportate de AS2007 (os5004a.xls / os5004s.xls), in ordinea lor
  const COLOANE_A = ['adm', 'up', 'ua1', 'ua2', 'dec1', 'dec2', 'dec3', 'sup', 'ff', 'spr', 'fls', 'gf', 'fct1', 'fct2', 'fct3', 'rlf', 'cnf', 'exp', 'inc', 'alt1', 'alt2',
    'sol', 'erz', 'flr', 'ts', 'inv', 'tp', 'crti', 'pol1', 'pol2', 'pol3', 'lit', 'drm', 'dst', 'str', 'cns', 'clp', 'ta', 'reg', 'te', 'ex', 'urg', 'prm', 'nin', 'nid',
    'lx1', 'lx2', 'lp1', 'lp2', 'lp3', 'dc1', 'dc2', 'dc3', 'dc4', 'sba', 'so', 'mr', 'ds', 'cel1', 'cpr1', 'cel', 'vs', 'soc', 'rs', 'mel1', 'mpr1', 'mel'];
  const COLOANE_S = ['adm', 'up', 'ua1', 'ua2', 'elm', 'mrg', 'prov', 'prp', 'spf', 'vrt', 'ams', 'elg', 'vit', 'tel', 'cal', 'pex1', 'pex2', 'pex3', 'dm', 'dmc', 'hm', 'hmc',
    'm', 'hsi', 'cp', 'cpc', 'vol', 'crs', 'crsc', 'vexpr', 'vexra', 'vexcu', 'vexig', 'vextc'];

  const cheieUA = (r) => N(r.up) + '|' + N(r.ua1) + '|' + S(r.ua2);

  function randuri(wb) {
    const sh = wb.Sheets[wb.SheetNames[0]];
    return XLSX.utils.sheet_to_json(sh, { defval: '', raw: true }).map((r) => {
      const o = {}; Object.keys(r).forEach((k) => { o[k.toLowerCase()] = r[k]; }); return o;
    });
  }
  function dinXls(wbA, wbS) { return { A: randuri(wbA), S: randuri(wbS) }; }

  function dinFiseTelefon(lista) {
    const A = [], Sx = [];
    lista.forEach((f) => { const r = ForestralAS.fisaLaAS(f.data || f); A.push(r.a); r.s.forEach((e) => Sx.push(e)); });
    return { A, S: Sx };
  }

  function foaie(rows, col) {
    const wb = XLSX.utils.book_new();
    const aoa = [col, ...rows.map((r) => col.map((k) => (r[k] === undefined || r[k] === null ? '' : r[k])))];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(aoa), 'Sheet1');
    return wb;
  }
  function laXls(A, Sx, ocol) {
    return { a: foaie(A, COLOANE_A), s: foaie(Sx, COLOANE_S), numeA: 'os' + ocol + 'a.xls', numeS: 'os' + ocol + 's.xls' };
  }


  // ---------- tabelele AS2007 os<fil><os>.dbf (fișa + 8 elemente pe rând) și osc<fil><os>.dbf (valori calculate) ----------
  const EL_OS = { mrg: 'MRG', prov: 'PROV', prp: 'PRP', spf: 'SPF', vrt: 'VRT', ams: 'AMS', elg: 'ELG', vit: 'VIT', tel: 'TEL', cal: 'CAL',
    pex1: 'PEX#1', pex2: 'PEX#2', pex3: 'PEX#3', dm: 'DM', hm: 'HM', m: 'M', hsi: 'HSI', cp: 'CP', vol: 'VOL', crs: 'CRS', crsc: 'CRSC' };
  const EL_OSC = { dmc: 'DMC', hmc: 'HMC', cpc: 'CPC', vexra: 'VEXRA', vexcu: 'VEXCU', vexig: 'VEXIG', vexpr: 'VEXPR', vextc: 'VEXTC' };
  const nc = (m, i) => (m.includes('#') ? m.replace('#', i) : m + i);   // PEX#1 → PEX11 la elementul 1
  const CHEIE_UA = ['adm', 'up', 'ua1', 'ua2'];
  function dinDbfAS(os, osc) {
    const calc = new Map((osc || []).filter((r) => !r._sters).map((r) => [N(r.UP) + '|' + N(r.UA1) + '|' + S(r.UA2), r]));
    const A = [], Sx = [];
    os.filter((r) => !r._sters).forEach((r) => {
      const a = {}; Object.keys(r).forEach((k) => { if (k !== '_sters' && !/^(ELM|MRG|PROV|PRP|SPF|VRT|AMS|ELG|VIT|TEL|CAL|PEX|DM|HM|M|HSI|CP|VOL|CRS|CRSC)\d+$/.test(k)) a[k.toLowerCase()] = r[k]; });
      A.push(a);
      const c = calc.get(N(r.UP) + '|' + N(r.UA1) + '|' + S(r.UA2)) || {};
      for (let i = 1; i <= 8; i++) {
        if (!S(r['ELM' + i]).trim()) continue;
        const e = {}; CHEIE_UA.forEach((k) => { e[k] = a[k]; }); e.elm = r['ELM' + i];
        Object.entries(EL_OS).forEach(([k, m]) => { e[k] = r[nc(m, i)]; });
        Object.entries(EL_OSC).forEach(([k, m]) => { e[k] = c[m + i] !== undefined ? c[m + i] : 0; });
        Sx.push(e);
      }
    });
    return { A, S: Sx };
  }
  function laDbfAS(A, Sx) {
    const el = new Map(); Sx.forEach((e) => { const k = cheieUA(e); if (!el.has(k)) el.set(k, []); el.get(k).push(e); });
    const os = [], osc = [];
    A.forEach((a) => {
      const r = {}, c = {}; Object.keys(a).forEach((k) => { r[k.toUpperCase()] = a[k]; });
      CHEIE_UA.forEach((k) => { c[k.toUpperCase()] = a[k]; });
      const es = el.get(cheieUA(a)) || [];
      if (es.length > 8) throw new Error(`UP ${N(a.up)} UA ${N(a.ua1)}${S(a.ua2).trim()}: ${es.length} elemente — AS2007 ține cel mult 8 pe o UA`);
      es.forEach((e, j) => {
        const i = j + 1; r['ELM' + i] = e.elm;
        Object.entries(EL_OS).forEach(([k, m]) => { r[nc(m, i)] = e[k]; });
        Object.entries(EL_OSC).forEach(([k, m]) => { c[m + i] = e[k]; });
      });
      os.push(r); osc.push(c);
    });
    return { os, osc };
  }

  function verificaNrUA(structura, A) {
    const n = {}; A.forEach((r) => { const u = N(r.up); n[u] = (n[u] || 0) + 1; });
    return structura.ups.filter((u) => (n[u.up] || 0) !== u.nrua).map((u) => ({ up: u.up, asteptat: u.nrua, gasit: n[u.up] || 0 }));
  }

  return { COLOANE_A, COLOANE_S, cheieUA, dinXls, dinFiseTelefon, laXls, verificaNrUA, dinDbfAS, laDbfAS };
});
