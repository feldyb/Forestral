/*
 * as2007-pdf-liste.js - leaga tabelele listelor (AS2007L.lista) de machetele AS2007 si produce PDF-ul ca in AS2007.
 *   areMacheta(cod), pdf(jsPDF, cod, tabel, p, machete) -> doc | null
 *   inregistrari(cod, tabel, p, macheta) -> [{banda, grup, v, paginaNoua}]   (pentru teste)
 * Fiecare lista are un adaptor; listele fara adaptor propriu folosesc adaptorul general (detaliu rand cu rand).
 * Browser: window.AS2007PDFListe (dupa as2007-pdf.js). Node: require('./as2007-pdf-liste.js').
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./as2007-pdf.js'));
  else root.AS2007PDFListe = factory(root.AS2007PDF);
})(typeof self !== 'undefined' ? self : this, function (P) {
  'use strict';
  const S = (v) => (v === undefined || v === null ? '' : String(v));
  // codul listei -> titlul machetei
  const MACHETA = {
    '011': 'L011', '021': 'L021', '022': 'L022', '023': 'L023', '024': 'L024', '025': 'L025', '026': 'L026', '028': 'L028', '030': 'L030',
    '041': 'L041', '042': 'L042', '051': 'L051', '052': 'L052', '061': 'L061', '062': 'L062', '070': 'L070', '080': 'L080', '090': 'L090',
    '101': 'L101', '1011': 'L101.1', '102': 'L102', '1021': 'L102.1', '120': 'L120', '130_1': 'L130.1', '130_2': 'L130.2', '140': 'L140',
    '140_1': 'L140.1', '150_1': 'L150', '150_2': 'L150', '160': 'L160', '170': 'L170', '180': 'L180', '190': 'L190', '20_0': 'L20.0', '20_1': 'L20.1',
    '211_UP': 'L21.1', '211_SUP': 'L21.1.1', '212': 'L21.2', '213': 'L21.3', '214': 'L21.4', '215': 'L21.5', '216': 'L21.6', '217': 'L21.7', '218': 'L21.8',
    '219': 'L21.9', '21a': 'L21.A', '21b': 'L21.B', '21f': 'L21.F', '21g': 'L21.G', '21h': 'L21.H', '21i': 'L21.I', '301': 'L30.1', '302': 'L30.2',
    '303': 'L30.3', '304': 'L30.4', '305': 'L30.5'
  };
  const machetaPentru = (cod, machete) => (MACHETA[cod] && machete['(' + MACHETA[cod] + ')']) || null;

  // ---------- utilitare comune ----------
  const cap = (t) => t[0].map((x) => S(x).toLowerCase());
  // rândurile 1-2 ale tabelelor sunt titlurile din xls-ul AS2007 (codul ocolului, „O.S.x UP: y”)
  function fărăTitluri(t, p) {
    const r = t.slice(1); let k = 0;
    while (k < r.length && k < 3 && r[k].every((v) => v === '' || v === 0 || S(v) === S(p.ocol) || /^O\.S\./.test(S(v)))) k++;
    return r.slice(k);
  }
  // zecimalele fiecărei coloane = maximul din coloană (cursorul AS2007 are zecimale fixe pe câmp)
  function zecimale(rows) {
    const z = []; rows.forEach((r) => r.forEach((v, j) => { if (typeof v === 'number' && !Number.isInteger(v)) z[j] = Math.max(z[j] || 0, (S(v).split('.')[1] || '').length); }));
    return z;
  }
  const varsRand = (c, r, z) => {
    const v = {};
    c.forEach((k, j) => { const x = r[j]; const d = /spr/.test(k) && !/^pr/.test(k) ? 2 : z[j]; v[k] = typeof x === 'number' && x !== 0 && d ? x.toFixed(d) : x; });   // suprafețele: 2 zecimale ca în AS2007 (pr… = procente)
    return v;
  };
  // câmpurile medii din subsoluri, ex. round(wrvrt1/wrspr1,0) -> valoarea coloanei rvrt din rândul de total
  function medii(mac, v) {
    mac.ob.forEach((o) => { const m = o.t === 8 && o.e.toLowerCase().match(/^round\(w([a-z]+?)\d?\/w[a-z]+?\d?,(\d)\)$/); if (m && m[1] in v) v[o.e.toLowerCase()] = v[m[1]]; });
    return v;
  }

  // ---------- adaptorul general: un rând = o bandă de detaliu; grupurile după expresia benzii ----------
  // campuri: {expresie din machetă (litere mici): fn(vars rând) -> valoare} pentru expresiile fără coloană în tabel
  function general(t, p, mac, campuri) {
    const c = cap(t), toate = fărăTitluri(t, p), z = zecimale(toate);
    // rândurile de după primul rând gol sunt sumarul (ex. „Supr.totala”, „Nr. UA”): merg în câmpurile benzii de sumar, în ordinea citirii
    const gol = (r) => r.every((x) => x === '' || x === 0);
    const kg = toate.findIndex(gol); let rows = kg >= 0 ? toate.slice(0, kg) : toate; const sumar = kg >= 0 ? toate.slice(kg).filter((r) => !gol(r)) : [];
    // rândul final „TOTAL” se desenează în banda de sumar când aceasta are câmpurile coloanelor (ex. L140.1)
    let total = null;
    const bS = P.benzi(mac).find((b) => b.c === 8);
    if (bS && bS.ht && rows.length && /^total$/i.test(S(rows[rows.length - 1][0]).trim()) && !sumar.length) { total = rows[rows.length - 1]; rows = rows.slice(0, -1); }
    const cu = (v) => { if (campuri) Object.keys(campuri).forEach((k) => { v[k] = campuri[k](v); }); return v; };
    const grupuri = P.benzi(mac).filter((b) => b.c === 3);
    const out = []; let chei = null, ultim = null;
    rows.forEach((r) => {
      const v = cu(varsRand(c, r, z));
      const k = grupuri.map((g, i) => {
        const x = S(P.evalueaza(g.e, v)).trim();
        return x === '' || /^total$/i.test(x) ? (chei ? chei[i] : '') : x;        // gol / Total = același grup (AS2007 nu repetă valoarea)
      });
      if (chei) {
        const sch = k.findIndex((x, i) => x !== chei[i]);
        if (sch >= 0) for (let i = grupuri.length - 1; i >= sch; i--) out.push({ banda: 5, grup: grupuri.length - 1 - i, v: ultim });
      }
      const de = chei ? k.findIndex((x, i) => x !== chei[i]) : 0;
      if (de >= 0) for (let i = de; i < grupuri.length; i++) out.push({ banda: 3, grup: i, v });
      out.push({ banda: 4, v }); chei = k; ultim = v;
    });
    if (chei) for (let i = grupuri.length - 1; i >= 0; i--) out.push({ banda: 5, grup: grupuri.length - 1 - i, v: ultim });
    if (total) {
      const vt = cu(varsRand(c, total, z)); Object.keys(vt).forEach((k) => { if (!k.startsWith('w')) vt['w' + k] = vt[k]; });   // ex. wproc = proc
      out.push({ banda: 8, v: vt });
    }
    if (sumar.length) {
      const bz = P.benzi(mac), bs = bz.find((b) => b.c === 8);
      if (bs) {
        const inS = (o) => { let r = bz[0]; bz.forEach((b) => { if (o.v >= b.y0 - 300) r = b; }); return r === bs; };
        const f = mac.ob.filter((o) => o.t === 8 && inS(o) && !/^(_pageno|wdenjd|wdenos|wup|sup)$|^iif\(wup/i.test(o.e)).sort((a, b) => (Math.abs(a.v - b.v) < 400 ? a.h - b.h : a.v - b.v));
        const vs = Object.assign({}, ultim || {});
        f.forEach((o, i) => { const r = sumar[i]; if (!r) return; const j = r.findIndex((x, k) => k > 0 && x !== '' && x !== 0); vs[o.e.toLowerCase()] = j > 0 ? r[j] : ''; });
        out.push({ banda: 8, v: vs });
      }
    }
    return out;
  }

  // ---------- L101 / L101.1: pe SUP; antetul SUP cu speciile, detaliu (CI..V6 / VG), subsolul SUP cu DD..POSIB, ciclu, suprafețe ----------
  // Valorile din subsol se iau după eticheta aflată pe același rând în machetă (ex. „  DD1” -> rândul „DD1” din tabel).
  function posibilitate(t, p, mac) {
    const rows = fărăTitluri(t, p), nume = (r) => S(r[1]).trim();
    const bz = P.benzi(mac), subsol = bz.find((b) => b.c === 5);
    const inBanda = (o) => { let r = bz[0]; bz.forEach((b) => { if (o.v >= b.y0 - 300) r = b; }); return r === subsol; };
    const ob = mac.ob.filter((o) => o.t !== 9 && inBanda(o));
    const eticheta = (f) => { const l = ob.filter((o) => o.t === 5 && Math.abs(o.v - f.v) < 400 && o.h < f.h).sort((x, y) => y.h - x.h)[0]; return l ? S(l.e).replace(/^"|"$/g, '').replace(/\r/g, '').trim() : ''; };
    const sups = [...new Set(rows.map((r) => S(r[0])).filter(Boolean))];
    const out = [];
    sups.forEach((sup) => {
      const rs = rows.filter((r) => S(r[0]) === sup);
      const dupa = (n) => rs.find((r) => nume(r) === n || nume(r) === n.replace(/:$/, '')) || null;
      const v = { sup, __ascunde: ['"Total"'] };   // „Total” din antetul SUP nu apare în listele AS2007 (verificat pe 5004)
      ob.filter((o) => o.t === 8).forEach((f) => {
        const et = eticheta(f), r = et && dupa(et); if (!r) return;
        let x = f.h > 55000 ? r[12] : r[2];
        if (et === 'Q') x = Number(x || 0).toFixed(2);
        v[f.e.toLowerCase()] = x;
      });
      const sp = S((rs.find((r) => /^[A-Z]{1,3}\s*,/.test(nume(r))) || [])[1]).split(',').map((x) => x.trim());
      sp.forEach((s, i) => { v['elm' + (i + 1)] = s; });
      const det = []; for (const r of rs) { if (/^DD1$/.test(nume(r))) break; det.push(r); }
      out.push({ banda: 3, grup: 0, v, paginaNoua: true });
      det.forEach((r) => { const d = Object.assign({}, v, { nume: r[1], 'facnum(nume)': r[1] }); for (let j = 1; j <= 11; j++) d['vl' + j] = r[j + 1]; out.push({ banda: 4, v: d }); });
      out.push({ banda: 5, grup: 0, v });
    });
    return out;
  }

  // ---------- L160: UA-urile pe SUP (9 pe rând), subsol SUP „Total / Suprafata / Nr.UA-uri”, sumar „Total UP” ----------
  function subunitati(t, p) {
    const rows = fărăTitluri(t, p), out = []; let sup = null;
    const totaluri = (r) => ({ spr: parseFloat(S(r[2])) || 0, nr: parseInt(S(r[4]), 10) || 0 });
    rows.forEach((r) => {
      const c0 = S(r[0]).trim();
      if (/^total up$/i.test(c0)) { out.push({ banda: 8, v: totaluri(r) }); return; }
      if (/^total$/i.test(c0)) { out.push({ banda: 5, grup: 0, v: Object.assign({ sup }, totaluri(r)) }); sup = null; return; }
      const v = { sup: c0 }; for (let i = 1; i <= 9; i++) v['ua' + i] = S(r[i]);
      if (sup === null) { sup = c0; out.push({ banda: 3, grup: 0, v }); }
      out.push({ banda: 4, v });
    });
    return out;
  }

  // ---------- L130.1: grupă > categorie drum > drum; UA pe rânduri; subsoluri „Total drum / cat. drum / grupa”, sumar „Total general” ----------
  function ingrijire(t, p, mac) {
    const c = cap(t), rows = fărăTitluri(t, p), z = zecimale(rows), out = [];
    rows.forEach((r) => {
      const v = medii(mac, varsRand(c, r, z)), e = S(r[0]).trim().toLowerCase();
      if (e === 'total drum') out.push({ banda: 5, grup: 0, v });
      else if (e === 'total cat. drum') out.push({ banda: 5, grup: 1, v });
      else if (e === 'total grupa') out.push({ banda: 5, grup: 2, v });
      else if (e === 'total general') out.push({ banda: 8, v });
      else if (!S(r[1]).trim() && !S(r[10]).trim() && !S(r[18]).trim()) { v['inidr()'] = r[0]; out.push({ banda: 3, grup: 2, v }); }   // rând de drum
      else out.push({ banda: 4, v });
    });
    return out;
  }

  // ---------- L130.2: pe UP și SUP: „Pos. dec.”, speciile cu volum (descrescător), „Pos. anuala” ----------
  function recapitulatie(t, p, mac) {
    const c = cap(t), rows = fărăTitluri(t, p), z = zecimale(rows), out = [];
    const grupe = []; let g = null;
    rows.forEach((r) => {
      const e = S(r[0]), sup = e.trim() && e[0] !== ' ' ? e[0] : '', rest = e.slice(1).trim();
      if (/^Posibilitate decenala$/i.test(rest)) { g = { sup, dec: r, sp: [], an: null }; grupe.push(g); }
      else if (/^Posibilitate anuala$/i.test(rest)) { if (g) g.an = r; }
      else if (g) g.sp.push([rest, r]);
    });
    // „Pos. dec.” / „Pos. anuala” încep din coloana UP/SUP și nu se taie (ca în AS2007); speciile stau în coloana lor
    const rand = (r, eticheta, sup, total) => { const v = varsRand(c, r, z); v['facden()'] = total ? '' : eticheta; v['facsup()'] = total ? eticheta : (sup || ''); v.__netaiat = ['facsup()']; v.secv = 1; return v; };
    grupe.forEach((x) => {
      if (!x.dec.slice(1).some((y) => y !== 0 && y !== '')) return;        // SUP fără lucrări: nu apare în AS2007
      out.push({ banda: 4, v: rand(x.dec, 'Pos. dec.', '', true) });
      x.sp.filter(([, r]) => (r[7] || 0) !== 0).sort((a, b) => (b[1][7] || 0) - (a[1][7] || 0)).forEach(([sp, r], i) => {
        const rr = r.slice(); rr[8] = rr[8] || rr[7];                       // totalul speciei = volumul de igienă
        out.push({ banda: 4, v: rand(rr, sp, i === 0 ? x.sup : '') });
      });
      if (x.an) out.push({ banda: 4, v: rand(x.an, 'Pos. anuala', '', true) });
    });
    return out;
  }

  // ---------- L102: pe SUP, perechi „eticheta: valoare” din tabel -> câmpurile machetei; rândul NR/LP/SP; PI, PD ----------
  function clase(t, p) {
    const rows = fărăTitluri(t, p), out = [];
    const nume = { 'Suprafata totala': 'st', 'Cilclul': 'cic', 'Ciclul': 'cic' };
    const val = (x) => { const s = S(x).trim(); return s === '' || parseFloat(s) === 0 ? '' : s; };
    const sups = [...new Set(rows.map((r) => S(r[0])).filter(Boolean))];
    sups.forEach((sup) => {
      const rs = rows.filter((r) => S(r[0]) === sup), v = { sup };
      rs.forEach((r, i) => {
        if (S(r[1]).trim() === 'NR:') { const n = rs[i + 1] || []; v.nr = val(n[1]); for (let k = 1; k <= 8; k++) { v['lp' + k] = val(n[2 * k]); v['sp' + k] = val(n[2 * k + 1]); } return; }
        for (let j = 1; j + 1 < r.length; j += 2) { const et = S(r[j]).trim().replace(/:$/, ''); if (!et || /^\s*\d/.test(et)) continue; v[(nume[et] || et).toLowerCase()] = val(r[j + 1]); }
      });
      out.push({ banda: 3, grup: 0, v, paginaNoua: true }, { banda: 4, v }, { banda: 5, grup: 0, v });
    });
    return out;
  }

  // ---------- L102.1: SUP (pagină nouă) > SP; UA pe rânduri; „Total SP”, „Total SUP” ----------
  function elementeClase(t, p, mac) {
    const c = cap(t), rows = fărăTitluri(t, p), z = zecimale(rows), out = []; let sup = null, sp = null;
    rows.forEach((r) => {
      const v = varsRand(c, r, z), s0 = S(r[0]).trim(), s1 = S(r[1]).trim();
      if (/^total sup$/i.test(s0)) { out.push({ banda: 5, grup: 1, v: Object.assign(v, { sup }) }); sup = null; sp = null; return; }
      if (/^total sp$/i.test(s1)) { out.push({ banda: 5, grup: 0, v: Object.assign(v, { sup: s0 }) }); sp = null; return; }
      v['str(ua1,3)+ua2'] = S(r[2]).trim();
      if (v.crsua) v.crsua = Number(r[c.indexOf('crsua')]).toFixed(2);   // în L102.1 creșterea pe UA are 2 zecimale
      if (s0 !== sup) { sup = s0; out.push({ banda: 3, grup: 0, v, paginaNoua: true }); }
      if (s1 !== sp) { sp = s1; out.push({ banda: 3, grup: 1, v }); }
      out.push({ banda: 4, v });
    });
    return out;
  }

  // ---------- L140: pe SUP (și etapă); rând UA, elemente, rândul tip funcțional/SPR/CNS, compoziția-țel, semințișul; total pe SUP ----------
  function conservare(t, p, mac) {
    const c = cap(t), rows = fărăTitluri(t, p), z = zecimale(rows), out = []; let sup = null;
    rows.forEach((r) => {
      const v = varsRand(c, r, z), s0 = S(r[0]).trim(), u = S(r[1]); v.etapa = ''; v.sup = s0; v['facet()'] = '5*CR';   // antetul: volum + 5 creșteri
      if (/^total$/i.test(u.trim())) {
        const tot = { 'sup.spf': v.spf, 'sup.volsup': v.vol, 'sup.vol5crs': v.volcrs5, 'sup.vrecsup': v.volpr, 'round(sup.vrecsup/sup.spf,0)': v.mc_ha,
          wwspf: v.spf, wwvol: v.vol, wwvol5crs: v.volcrs5, wwvolpr: v.volpr, 'round(wwvolpr/wwspf,0)': v.mc_ha, etapa: '', sup: s0, 'facet()': '5*CR' };
        out.push({ banda: 5, grup: 0, v: tot }, { banda: 5, grup: 1, v: tot }); sup = null; return;
      }
      if (s0 !== sup) { sup = s0; out.push({ banda: 3, grup: 0, v, paginaNoua: true }, { banda: 3, grup: 1, v }); }
      v.comptel = ''; v.tipf = '';
      if (/^(Compozitie|Semintis)/.test(u.trim())) { v.comptel = u.trim().replace(/\s{2,}/, '   '); v.ua = ''; }
      else if (Number(v.cns)) { v.tipf = u.trim(); v.ua = ''; }
      out.push({ banda: 4, v });
    });
    return out;
  }

  // ---------- L026 (și listele t021p): structura pe SUP / clasă de vârstă / grupă; „Sume” + „%” = subsolul grupei ----------
  function structura(t, p) {
    const c = cap(t), rows = fărăTitluri(t, p), z = zecimale(rows), ix = (n) => c.indexOf(n);
    const out = []; let sup = null, cv = '', gr = '', sume = null, den = ['', ''];
    const vn = (r) => varsRand(c, r, z);
    rows.forEach((r) => {
      const s = S(r[ix('sup')]).trim(), a = S(r[ix('cv')]).trim(), b = S(r[ix('gr')]).trim(), e = S(r[ix('elm')]).trim();
      if (s !== sup) { if (sup !== null) out.push({ banda: 5, grup: 2, v: {} }); sup = s; out.push({ banda: 3, grup: 0, v: { sup: s }, paginaNoua: true }); }
      if (e === 'Sume') { sume = r; den = a === 'TOTAL' ? ['TOTAL', ''] : /^total$/i.test(b) ? ['T.gr.', ''] : ['T.cl.', 'vrt.']; return; }
      if (e === '%') {
        const v = Object.assign(vn(sume || r), { sup, 'den1()': den[0], 'den2()': den[1] });
        const al = { prt: 'prt', 'round(t021p.crst/t021p.sprt,1)': 'crsha', prk: 'prk', prvol: 'prvol', 'round(t021p.volt/t021p.sprt,0)': 'volha', 'round(t021p.vrtt/t021p.sprt,0)': 'vrta', 'round(t021p.clpt/t021p.sprt,1)': 'clpm' };
        Object.keys(al).forEach((k) => { v[/^round/.test(k) ? k : 't021p.' + k] = v[al[k]]; });
        for (let i = 1; i <= 5; i++) v['t021p.pr' + i] = r[ix('spr' + i)];
        v['t021p.pr1+t021p.pr2+t021p.pr3+t021p.pr4+t021p.pr5'] = r[ix('sprt')];
        for (let i = 1; i <= 3; i++) v['t021p.prc' + i] = r[ix('cns' + i)];
        out.push({ banda: 5, grup: 0, v }); sume = null; return;
      }
      if (a) { cv = /^tot/i.test(a) ? 'T' : a; out.push({ banda: 3, grup: 1, v: { sup } }); }
      if (b) { gr = /^t$/i.test(b) ? 'T' : b; out.push({ banda: 3, grup: 2, v: { sup } }); }
      out.push({ banda: 4, v: Object.assign(vn(r), { sup, "iif(cv=9,'t',cv)": cv, "iif(gr=9,'t',gr)": gr }) });
    });
    if (sup !== null) out.push({ banda: 5, grup: 2, v: {} });
    return out;
  }

  // ---------- L011: „fila” = pagina; AS2007 pune cel mult 31 de rânduri pe filă, fără să rupă o UA (cu rândul ei „Total”) ----------
  const RANDURI_FILA = 31;
  function sinteza(t, p, mac) {
    const rows = fărăTitluri(t, p), file = []; let f = 1, n = 0, bloc = [];
    const inchide = () => { if (!bloc.length) return; if (n && n + bloc.length > RANDURI_FILA) { f++; n = 0; } bloc.forEach(() => file.push(f)); n += bloc.length; bloc = []; };
    rows.forEach((r, i) => { const u = S(r[0]).trim(); if (u && !/^total$/i.test(u)) inchide(); bloc.push(i); });
    inchide();
    let i = 0;
    return general(t, p, mac, { fila: () => file[i++] });
  }

  // ---------- L041: categoriile de folosință; un rând de tabel = denumire (den1), continuare (den2) sau UA-uri (ua1..ua15) ----------
  function folosinta(t, p) {
    const c = cap(t), rows = fărăTitluri(t, p), out = [];
    const nr = (r, n) => r[c.indexOf(n)];
    rows.forEach((r) => {
      const d = S(r[0]);
      if (/^\s*TOTAL\s*:/.test(d)) { out.push({ banda: 8, v: { w1: nr(r, 'grf1'), w2: nr(r, 'grf2'), w3: nr(r, 'total') } }); return; }
      if (!d.trim()) return;
      const v = { spr1: nr(r, 'grf1'), spr2: nr(r, 'grf2'), sprtot: nr(r, 'total'), den1: '', den2: '' };
      if (/^\s{10}/.test(d) && /^\s{12,}\d/.test(d)) { (d.match(UA_RE) || []).forEach((u, i) => { v['ua' + (i + 1)] = u; }); }
      else if (/^\s{10}/.test(d)) v.den2 = d.replace(/^\s{5}/, '');
      else v.den1 = d.replace(/^ /, '');
      out.push({ banda: 4, v });
    });
    return out;
  }

  // ---------- L042: UA-urile pe grupă funcțională / FCT1 / FCT, cu totalurile „Total FCT/FCT1/GF/UP” ----------
  const UA_RE = /\d+[A-Z]?(?: [A-Z]\b)?/g;
  function functionale(t, p) {
    const rows = fărăTitluri(t, p), out = []; let g = null;
    rows.forEach((r) => {
      const gf = r[0], f1 = S(r[1]).trim(), f = S(r[2]).trim(), u = S(r[3]);
      const tot = u.match(/Total\s+(FCT1|FCT|GF|UP):\s*\S*\s+(\d+)\s+UA\s+([\d.]+)\s+Ha/i);
      if (tot) {
        const v = Object.assign({}, g, { nr: +tot[2], spr: tot[3] }), k = tot[1].toUpperCase();
        if (k === 'UP') out.push({ banda: 8, v }); else out.push({ banda: 5, grup: { FCT: 0, FCT1: 1, GF: 2 }[k], v });
        return;
      }
      if (f || !g) {
        const n = { gf: +gf || 0, fct1: f1, fct: f };
        const de = !g || n.gf !== g.gf ? 0 : n.fct1 !== g.fct1 ? 1 : 2;
        for (let i = de; i < 3; i++) out.push({ banda: 3, grup: i, v: n });
        g = n;
      }
      const v = Object.assign({}, g);
      (u.match(UA_RE) || []).forEach((x, i) => { v['ua' + (i + 1)] = x; });
      out.push({ banda: 4, v });
    });
    return out;
  }

  // ---------- L21.I: UA-urile pe factor destabilizator (rind) / grad / LP1, cu totalurile pe fiecare nivel ----------
  function factori(t, p) {
    if (t.pdf) t = t.pdf;   // rândurile grupate ca în raport (as2007-liste.js, l21iPeGrad)
    const rows = fărăTitluri(t, p), out = [];
    const tot = (s) => { const m = S(s).match(/(\d+)\s+UA\s+([\d.]+)\s+HA/i); return m ? { nr: +m[1], spr: m[2] } : { nr: 0, spr: '' }; };
    const den1 = {}; rows.forEach((r) => { if (/^total$/i.test(S(r[0]).trim())) den1[S(r[1]).trim()] = S(r[2]).trim(); });
    let g = null;
    const antet = (n) => { const de = !g || n.den2 !== g.den2 ? 0 : n.grad !== g.grad ? 1 : 2; for (let i = de; i < 3; i++) out.push({ banda: 3, grup: i, v: n }); g = n; };
    rows.forEach((r) => {
      const a = S(r[0]).trim(), b = S(r[1]).trim(), c = S(r[2]).trim(), u = S(r[3]);
      if (/^total up$/i.test(a)) { const x = tot(u); out.push({ banda: 8, v: Object.assign({}, g, { wnrup: x.nr, wsprtot: x.spr }) }); return; }
      if (/^total$/i.test(a)) { out.push({ banda: 5, grup: 2, v: Object.assign({}, g, { den2: b, den1: c }, tot(u)) }); return; }
      if (/^total /i.test(b)) { out.push({ banda: 5, grup: 1, v: Object.assign({}, g, tot(u)) }); return; }
      const mt = c.match(/^total lp1\s*(.*)$/i);
      if (mt) { out.push({ banda: 5, grup: 0, v: Object.assign({}, g, { 'denlp1()': mt[1] }, tot(u)) }); return; }
      if (a) antet({ den2: a, den1: den1[a] || '', grad: b, lp1: c });
      else if (b) antet(Object.assign({}, g, { grad: b, lp1: c }));
      else if (c) antet(Object.assign({}, g, { lp1: c }));
      const v = Object.assign({}, g); (u.match(UA_RE) || []).forEach((x, i) => { v['ua' + (i + 1)] = x; });
      out.push({ banda: 4, v });
    });
    return out;
  }

  // ---------- listele de UA-uri (L21.x): grupuri după coloanele de etichete sau după rândurile-titlu, UA-urile câte 15 pe rând ----------
  // cfg.col: {index coloană: [nivel, câmp]}; cfg.antet(text) -> {nivel, v} pentru rândurile-titlu din coloana UA;
  // cfg.tot(text, g, k) -> variabile în plus pentru subsolul k (0 = cel mai interior)
  const RAND_UA = /^\s*(\d+[A-Z]?(?: [A-Z](?![A-Za-z]))?\s*)+$/;
  function listaUA(t, p, mac, cfg) {
    const rows = fărăTitluri(t, p), bz = P.benzi(mac), out = [];
    const G = bz.filter((b) => b.c === 3).length, iu = t[0].length - 1;
    const pe = (b) => mac.ob.filter((o) => o.t === 8 && bz.reduce((r, x) => (o.v >= x.y0 - 300 ? x : r), bz[0]) === b);
    const subsoluri = bz.filter((b) => b.c === 5 && pe(b).length);
    const ultimTot = rows.map((r) => /\d+\s+UA\s+[\d.]+\s*HA/i.test(r.map(S).join(' '))).lastIndexOf(true);
    let g = {}, k = 0, primul = true;
    const deschide = (nivel, v) => { g = Object.assign({}, g, v); for (let i = Math.max(0, nivel); i < G; i++) out.push({ banda: 3, grup: i, v: g }); };
    const eticheta = (x) => { const s = S(x).trim(); return s !== '' && s !== '0' && !/^total/i.test(s) ? s : ''; };
    rows.forEach((r, i) => {
      const txt = r.map(S).join(' '), m = txt.match(/(\d+)\s+UA\s+([\d.]+)\s*HA/i);
      const lab = {}; Object.keys(cfg.col || {}).forEach((j) => { const e = eticheta(r[j]); if (e && j != iu) lab[cfg.col[j][1]] = e; });
      if (m) {
        const v = Object.assign({}, g, lab, { nr: +m[1], spr: (+m[2]).toFixed(2) });
        if (i === ultimTot) { Object.assign(v, { nrua: v.nr, sprtot: v.spr, wnrup: v.nr, wsprtot: v.spr }); out.push({ banda: 8, v }); return; }
        if (cfg.tot) Object.assign(v, cfg.tot(txt.replace(/\s+\d+\s+UA\s+[\d.]+\s*HA.*$/i, '').trim(), g, k));
        const b = subsoluri[k++]; if (b) out.push({ banda: 5, grup: b.idx, v });
        return;
      }
      k = 0;
      const u = S(r[iu]);
      let niv = null; Object.keys(lab).length && Object.keys(cfg.col).forEach((j) => { if (eticheta(r[j]) && (niv === null || cfg.col[j][0] < niv)) niv = cfg.col[j][0]; });
      if (niv !== null || (primul && cfg.col)) { deschide(niv === null ? 0 : niv, lab); primul = false; }
      if (u.trim() && !RAND_UA.test(u)) { const a = cfg.antet && cfg.antet(u); if (a) { deschide(a.nivel, a.v); primul = false; } return; }
      const toks = u.match(UA_RE) || []; if (!toks.length) return;
      if (primul) { deschide(0, {}); primul = false; }
      const v = Object.assign({}, g); toks.forEach((x, j) => { v['ua' + (j + 1)] = x; });
      out.push({ banda: 4, v });
    });
    return out;
  }
  const ua = (cfg) => (t, p, mac) => listaUA(t, p, mac, cfg);
  const restul = (s) => S(s).replace(/^\s*total\s+\S+\s*/i, '').trim();

  const cu = (campuri) => (t, p, mac) => general(t, p, mac, campuri);
  const ADAPTOARE = {
    '101': posibilitate, '1011': posibilitate, '160': subunitati, '130_1': ingrijire, '130_2': recapitulatie, '102': clase, '1021': elementeClase, '140': conservare,
    '211_UP': ua({ col: { 0: [1, 'ts'], 1: [2, 'tp'] } }),
    '211_SUP': (t, p, mac) => {   // AS2007 tipărește macheta o dată pentru fiecare SUP; „TOTAL SUP” e sumarul ei
      const rows = fărăTitluri(t, p).filter((r) => !/TOTAL UP/i.test(S(r[3]))), sups = [...new Set(rows.map((r) => S(r[0])))], out = [];
      sups.forEach((s) => { const o = listaUA([t[0]].concat(rows.filter((r) => S(r[0]) === s)), p, mac, { col: { 1: [0, 'ts'], 2: [1, 'tp'] } }); if (o[0]) o[0].paginaNoua = true; out.push(...o); });
      return out;
    },
    '213': ua({ col: { 0: [0, 'cat'], 1: [1, 'drm'] } }),
    '215': ua({ antet: (s) => ({ nivel: 0, v: { 'cat.den': s.trim() } }) }),
    '216': ua({ antet: (s) => (/^\s{10}/.test(s) ? { nivel: 1, v: { lp: s.trim().split(/\s+/)[0], 'cat.den': s.trim().replace(/^\S+\s+/, '') } } : { nivel: 0, v: { 'catden()': s.trim() } }) }),
    '218': ua({ antet: (s) => { const [c, ...d] = s.trim().split(/\s+/); return /^\s{15}/.test(s) ? { nivel: 1, v: { sol: c, 'solden()': d.join(' ') } } : { nivel: 0, v: { cat: c, 'catden()': d.join(' ') } }; } }),
    '219': ua({ col: { 0: [0, 'ts'] } }),
    '21a': ua({ col: { 0: [0, 'den2'], 1: [1, 'dendc()'] }, tot: (s, g, k) => (k === 0 ? { 'lit1+lit2': s.replace(/^total\s+/i, '') } : { den2: (s.match(/\(.*?\)/) || [''])[0], den1: s.replace(/^.*?\)\s*/, '') }) }),
    '21b': ua({ col: { 0: [0, 'ts'], 1: [1, 'sol'] } }),
    '21h': ua({ col: { 0: [0, 'crti'], 1: [1, 'lp1'] }, tot: (s, g, k) => (k === 0 ? { 'denlp1()': restul(s.replace(/^total lp1/i, 'x x')) } : { 'dencrt()': restul(s.replace(/^total crt/i, 'x x')) }) }),
    '011': sinteza, '026': structura, '041': folosinta, '042': functionale, '21i': factori,
    '030': cu({ elm: (v) => (/^total$/i.test(S(v.elm).trim()) ? 'TOT' : v.elm) }),   // AS2007 taie „TOTAL” la lățimea câmpului
    '090': cu({ "iif(elm#'zzz',str(secv,2)+'   '+elm,'total')": (v) => (/^total$/i.test(S(v.elm).trim()) ? 'TOTAL' : v.elm) })
  };

  function inregistrari(cod, t, p, mac) { return (ADAPTOARE[cod] || general)(t, p, mac); }

  const glob = (p) => ({ wdenjd: S(p.ocol), wdenos: 'O.S.' + S(p.os), wup: +p.up || 0, wprop: 1, sw_proj: 'C', sww: 0, numi: 10, 'tot.spr': 0 });   // numi: deceniu (10) / cincinal (5)
  function pdf(jsPDF, cod, t, p, machete) {
    const mac = machetaPentru(cod, machete); if (!mac || !t || t.length < 2) return null;
    const doc = new jsPDF({ orientation: P.paginaPeisaj(mac) ? 'l' : 'p', unit: 'pt', format: 'a4' });
    P.randeaza(doc, mac, inregistrari(cod, t, p, mac), { glob: glob(p) });
    return doc;
  }
  const areMacheta = (cod) => !!MACHETA[cod];
  // listele desenate după macheta AS2007 în aplicații: cele verificate pe PDF-urile originale (ocolul 5004) și listele de UA-uri
  // cu adaptor propriu; celelalte rămân la tabelul simplu (ForestralAS.pdfLista) până primesc adaptor
  const GATA = new Set(['011', '026', '030', '041', '042', '090', '101', '1011', '102', '1021', '130_1', '130_2', '140', '140_1', '160', '21i',
    '211_UP', '211_SUP', '213', '215', '216', '218', '219', '21a', '21b', '21h']);
  const areAS = (cod) => GATA.has(cod) && !!MACHETA[cod];
  const orientare = (cod, machete) => { const m = machetaPentru(cod, machete); return m && P.paginaPeisaj(m) ? 'l' : 'p'; };
  // adaugă lista în documentul dat (orice unitate); paginaNoua = documentul are deja pagini scrise
  function adauga(doc, cod, t, p, machete, paginaNoua) {
    const mac = machetaPentru(cod, machete); if (!mac || !areAS(cod) || !t || t.length < 2) return false;
    if (paginaNoua) doc.addPage('a4', P.paginaPeisaj(mac) ? 'l' : 'p');
    P.randeaza(doc, mac, inregistrari(cod, t, p, mac), { glob: glob(p) });
    return true;
  }
  // browser: machetele vin din as2007_machete.js (merge și deschis de pe disc, file://)
  let incarcare = null;
  function incarcaMachete() {
    if (typeof window === 'undefined') return Promise.reject(new Error('doar în browser'));
    if (window.AS2007_MACHETE) return Promise.resolve(window.AS2007_MACHETE);
    if (!incarcare) incarcare = new Promise((ok, nu) => {
      const s = document.createElement('script'); s.src = 'as2007_machete.js';
      s.onload = () => (window.AS2007_MACHETE ? ok(window.AS2007_MACHETE) : nu(new Error('as2007_machete.js e gol')));
      s.onerror = () => { incarcare = null; nu(new Error('lipsește as2007_machete.js')); }; document.head.appendChild(s);
    });
    return incarcare;
  }

  return { MACHETA, GATA, areMacheta, areAS, orientare, adauga, incarcaMachete, inregistrari, pdf, machetaPentru, general };
});
