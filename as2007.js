/*
 * as2007.js - calcule silvice reconstruite din AS2007 (VFP9) si validate numeric pe ocolul 5005.
 * Port din as2007_calcul.py. Functioneaza in Node (require) si in browser (<script> -> window.AS2007).
 *
 * Utilizare:
 *   Node:    const AS = require('./as2007.js'); AS.init(require('./as2007_data.json'));
 *   Browser: <script src="as2007.js"></script>; fetch('as2007_data.json').then(r=>r.json()).then(d=>AS2007.init(d));
 *
 * Elemente (compozitia UA):  {elm, mrg, prp, vol, crs, crsc, cpc, cp, vrt, hm, spf, pex1, pex2, pex3, cal, vit}
 * UA:                        {ua1, ua2, spr, ta, te, cns, prm, ex, sup, tp, lp1, lp2, lp3, dec1, dec2, dec3, gf, urg}
 * Toate rotunjirile sunt "ROUND" din FoxPro (jumatatea in sus), cu curatarea erorii de virgula mobila (1.9-0.05 -> 1.85).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.AS2007 = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  let T = null;                                   // tabelele incorporate (as2007_data.json)
  function init(data) { T = data; return api; }

  // ---------- rotunjire FoxPro ----------
  function rnd(v, n) {
    n = n || 0;
    const x = Number(Number(v).toFixed(9));
    const s = Math.abs(x).toFixed(9);             // sir zecimal, fara notatie exponentiala
    const r = Number(Math.round(Number(s + 'e' + n)) + 'e-' + n);
    return x < 0 ? -r : r;
  }
  const num = (v) => Number(v);
  const digitize = (x, bins) => bins.filter((b) => x >= b).length;

  // ---------- specii ----------
  function cheieSpecie(elm, mrg) {
    elm = String(elm).trim(); const m = String(Math.trunc(mrg));
    if (elm === 'GO' || elm === 'ST') return elm + (m === '6' || m === '7' ? 'L' : 'S');
    if (elm === 'SC') return elm + ('1234'.includes(m[0]) ? 'S' : 'L');
    if (elm === 'SA') return elm + ('12'.includes(m[0]) ? 'S' : m === '8' ? 'N' : (m === '6' || m === '7') ? 'L' : 'P');
    return elm;
  }
  function mapCol(k, col) {                       // ASIM: AVOL / ACLP / ACRS ('*' = aceeasi specie)
    const r = T.ASIM[k]; if (!r) return k;
    const v = String(r[col]).trim(); return v === '*' ? k : v;
  }

  // ---------- inaltime (calchm) ----------
  function calchm(elm, clasa, varsta) {
    const r = T.H[elm]; if (!r || varsta <= 0) return null;
    const f = (k) => num(r[k]); const j = varsta > f('HVM1') ? '2' : '1'; const L = rnd(varsta / 10, 1);
    let w = f('HA1' + j) + f('HB1' + j) * L + f('HC1' + j) * L * L; const h10 = w > 0 ? rnd(L * L / w, 6) : 0;
    w = f('HA5' + j) + f('HB5' + j) * L + f('HC5' + j) * L * L; const h50 = w > 0 ? rnd(L * L / w, 6) : 0;
    const dd1 = rnd((h10 - h50) / 4, 6); const v = rnd(h10 - rnd(dd1 * (clasa - 1), 6), 6);
    return v < 0 ? -v : v;
  }
  function cpcHmc(elm, mrg, vrt, hm, cp) {        // clasa calculata (cpc) si inaltimea corespunzatoare (hmc)
    const k = mapCol(cheieSpecie(elm, mrg), 'ACLP'); const r = T.H[k];
    if (!r || vrt <= 0 || hm <= 0) return [null, null];
    const f = (c) => num(r[c]); const j = vrt > f('HVM1') ? '2' : '1'; const L = rnd(vrt / 10, 1);
    let w = f('HA1' + j) + f('HB1' + j) * L + f('HC1' + j) * L * L; const h10 = w > 0 ? L * L / w : 0;
    w = f('HA5' + j) + f('HB5' + j) * L + f('HC5' + j) * L * L; const h50 = w > 0 ? L * L / w : 0;
    if (h10 === h50) return [null, null];
    if (cp !== undefined && cp !== null && vrt < f('HVI1')) return [Number(cp), calchm(k, Number(cp), vrt)];
    const cpc = Math.min(Math.max(1 + (h10 - hm) / ((h10 - h50) / 4), 0.5), 5.0);
    return [rnd(cpc, 1), calchm(k, cpc, vrt)];
  }
  // secventa exacta de rotunjiri din AS2007 (modulul HMC0): da campurile cpc si hmc exact (2414/2414 la 5004, 2244/2244 la 5005)
  function cpcHmcAS(elm, mrg, vrt, hm, cp) {
    const k = mapCol(cheieSpecie(elm, mrg), 'ACLP'); const r = T.H[k];
    if (!r || vrt <= 0 || hm <= 0) return [null, null];
    const f = (c) => num(r[c]); const j = vrt > f('HVM1') ? '2' : '1'; const L = rnd(vrt / 10, 1);
    let w = f('HA1' + j) + f('HB1' + j) * L + f('HC1' + j) * L * L; const h10 = w !== 0 ? rnd(L * L / w, 6) : 0;
    w = f('HA5' + j) + f('HB5' + j) * L + f('HC5' + j) * L * L; const h50 = w !== 0 ? rnd(L * L / w, 6) : 0;
    if (h10 === h50) return [1, null];              // AS2007: CPC0 = 1 cand H10 = H50 (ex. SCL); hmc ramane necalculat (0)
    let c0 = (cp !== undefined && cp !== null && vrt < f('HVI1')) ? Number(cp) : rnd(4 * (h10 - hm) / (h10 - h50) + 1 - 0.005, 2);
    c0 = Math.min(Math.max(c0, 0.5), 5);
    const dd1 = rnd((h10 - h50) / 4, 4), dd2 = rnd(dd1 * (c0 - 1), 4);
    return [rnd(c0, 1), rnd(Math.abs(rnd(h10 - dd2, 3)), 1)];
  }

  // ---------- volum ----------
  function vol0(p, wha) {                          // volum/ha plin consistent, dupa inaltime (curba pe tronsoane din tabdsv)
    const V6 = num(p.V6), VA = num(p.VA), VB = num(p.VB), HMV = num(p.HMV), C1V = num(p.C1V), C2V = num(p.C2V), VD = num(p.VD);
    const HW = Math.floor((HMV + 5) / 2);
    if (wha < 6) return V6 / 42 * wha * (wha + 1);
    if (wha < HW) { const B = (VA - V6) / (HW - 6) - C1V / 100 * (HW + 6), AA = VA - B * HW - C1V / 100 * HW * HW; return AA + B * wha + C1V / 100 * wha * wha; }
    if (wha < HMV) { const B = (VB - VA) / (HMV - HW) - C2V / 100 * (HMV + HW), AA = VA - B * HW - C2V / 100 * HW * HW; return AA + B * wha + C2V / 100 * wha * wha; }
    return VB + VD * (wha - HMV);
  }
  function volumLaVarsta(elm, mrg, cpc, cns, varsta) {
    const k = cheieSpecie(elm, mrg), velm = mapCol(k, 'AVOL'), helm = mapCol(k, 'ACLP');
    const h = calchm(helm, cpc, varsta);
    return (h === null || !T.DSV[velm]) ? 0 : vol0(T.DSV[velm], h) * cns;
  }
  function volElement(elm, mrg, hm, cns, prp) {    // vol = V(hm) * CNS * PRP / 10
    const velm = mapCol(cheieSpecie(elm, mrg), 'AVOL');
    return T.DSV[velm] ? vol0(T.DSV[velm], hm) * cns * prp / 10 : 0;
  }

  // ---------- cresterea curenta ----------
  function calcrs(elm, varsta, clasa) {
    const r = T.CRS[elm + '|' + Math.trunc(clasa)]; if (!r) return 0;
    const VI = r.VI, VM = r.VM, PAS = r.PAS, crs = r.crs, B = varsta;
    if (B <= VI) return crs[0] / VI * B;
    if (B > VM) {  // strict peste VM (la B = VM valoarea din grila; validat ocol 5004)
      let EE = 0;
      for (let zi = 1; zi <= 28; zi++) { if (crs[zi - 1] > 0) EE = zi; if (crs[zi - 1] === 0) break; }
      if (EE === 0) return 0;
      const vs2 = PAS * EE + VI, i1 = crs[EE - 1], i2 = EE >= 2 ? crs[EE - 2] : crs[EE - 1];
      const w = i1 - (i2 - i1) * (B - vs2) * (B - vs2) / (10 * Math.pow(PAS, 3));
      return w > 0 ? w : i1;
    }
    const d = B - VI;
    if (Math.floor(B / PAS) * PAS === B) { const e1 = Math.floor(d / PAS) + (d % PAS > 0 ? 1 : 0); return crs[e1]; }
    const q = Math.floor(d / PAS), x1 = crs[q], x2 = crs[q + 1];
    return x1 + (x2 - x1) * (d - q * PAS) / PAS;
  }
  function crsc(elm, mrg, vrt, cp, cns, prp) {     // cresterea elementului (campul crsc)
    const k = mapCol(cheieSpecie(elm, mrg), 'ACRS');
    return rnd(calcrs(k, vrt, cp) * cns * prp / 10, 1);
  }

  // ---------- diametrul calculat (CALCDM) ----------
  const SS_DIM = 'SCL*SCS*PLX*PLY*PLZ*SAS*SAL';    // specii cu prag de diametru 5 cm (restul 10 cm)
  function dmc(elm, mrg, vrt, hm, dm, cp) {        // validat 2265/2265 (5005) si 2423/2423 (5004)
    const k = cheieSpecie(elm, mrg), r = T.H[mapCol(k, 'ACLP')], d = T.DSV[mapCol(k, 'ADIM')];
    if (!d || !r) return dm;
    if (vrt < num(r.HVI1)) return dm;
    const ss = SS_DIM.split('*').includes(k);
    if ((ss && dm >= 5) || (!ss && dm >= 10)) {     // merge si fara model de inaltime (hmc = 0, ex. SCL)
      const c = String(Math.trunc(rnd(cp, 0)));
      const den = num(d['D' + c + '1']) + num(d['D' + c + '2']) * vrt + num(d['D' + c + '3']) * vrt * vrt;
      return den !== 0 ? rnd(vrt * vrt / den, 1) : 0;
    }
    const hmc0 = cpcHmc(elm, mrg, vrt, hm, cp)[1];
    if (hmc0 === null) return dm;
    const hml = hm ? hm : rnd(hmc0, 1);
    return hml ? dm * rnd(hmc0 / hml, 2) : dm;
  }

  // ---------- cheia PEX (PEX.rtf) ----------
  const ZERO_C4 = new Set(['PLX', 'PLZ', 'SC', 'SA', 'ULC', 'PLY', 'TE', 'TEM', 'TEP', 'DU', 'PI', 'PIN']);
  function pexKey(tp, elmmax, mrgmax) {            // intoarce cheia de 4 caractere C1C2C3C4
    tp = String(Math.trunc(tp)).padStart(4, '0');
    let c12 = tp.slice(0, 2), c3 = ' ', c4 = '0'; const m345 = [3, 4, 5].includes(mrgmax);
    const n = Number(c12);
    if (!isNaN(n) && n > 90 && n < 97) c4 = m345 ? '1' : '2';
    if (c12 === '95') c4 = '0';
    if ('12'.includes(c4) && ZERO_C4.has(elmmax)) c4 = '0';
    if (elmmax === 'SA') c12 = m345 ? 'SA' : '95';
    if (elmmax === 'PI' || elmmax === 'PIN') c12 = 'PI';
    if (['PLX', 'PLY', 'PLZ'].includes(elmmax)) { c12 = elmmax.slice(0, 2); c3 = elmmax[2]; }
    if (['PLA', 'PLC', 'PLN'].includes(elmmax)) { c12 = '91'; c4 = m345 ? '1' : '2'; }
    if (['TEM', 'TEP', 'TE'].includes(elmmax)) c12 = '02';
    if (elmmax === 'SC' || elmmax === 'DU') { c12 = elmmax.slice(0, 2); c3 = elmmax.slice(2) || ' '; }
    return c12 + c3 + c4;
  }

  // ---------- extrageri (posibilitate) ----------
  function vexpr(vol, crs, spr, pex, dec1, indcrs) {   // produse principale / taieri de conservare
    indcrs = indcrs === undefined ? 5 : indcrs;
    const w2 = pex === 99 ? 100 : pex, d = dec1 ? dec1 : 10;
    return rnd(w2 / 100 * (rnd(vol * d / 10 * spr) + indcrs * rnd(crs * d / 10 * spr)));
  }
  const vextc = vexpr;
  function wis(ta, cns) {                           // intensitatea pentru igiena (m3/ha)
    cns = rnd(cns, 1);
    if (ta < 50) return cns < 0.7 ? 5 : cns === 0.7 ? 6 : cns === 0.8 ? 7 : 9;
    return cns < 0.7 ? 7 : cns === 0.7 ? 8 : cns === 0.8 ? 9 : 10;
  }
  function vexig(ta, cns, spf, dec1, indig) {
    indig = indig || 10; const d = dec1 ? dec1 : 10;
    return rnd(wis(ta, cns) * spf * d / indig);
  }
  function extrageriUa(elems, ua, indsec) {
    indsec = indsec === undefined ? 5 : indsec;
    const lp = [ua.lp1, ua.lp2, ua.lp3].map((s) => String(s || '').trim());
    const WR = Math.min(lp.filter((l) => l === '48').length, 2), WC = Math.min(lp.filter((l) => l === '47').length, 2);
    let W6 = 0, W7 = 0; if (lp.some((l) => ['CJ', 'CZ', 'CS', 'Z5'].includes(l))) { W6 = 1; W7 = 1; }
    if (W6 === 1 && WR === 0) W6 = 0; if (W7 === 1 && WC === 0) W7 = 0;
    const sup = String(ua.sup || '').trim(), spr = ua.spr;
    const dec = [ua.dec1 || 10, ua.dec2 || 10, ua.dec3 || 10];
    const ws = dec.map((d) => rnd(spr * d / 10 - 0.05, 1));
    let m = elems[0]; for (const e of elems) if (e.prp > m.prp) m = e;           // ELMMAX: primul cu PRP maxim
    const wk = pexKey(ua.tp, String(m.elm).trim(), Math.trunc(m.mrg)); const kk = T.KK[wk.slice(0, 3).trim() + wk[3]];
    let px1 = 0, px2 = 0;
    if (kk) {
      const q = Math.min(Math.floor(ua.ta / 10) + 1, 11); const px = kk[String(q)]; px1 = px[0]; const pw = px[1];
      px2 = (WR === 2 || WC === 2) ? kk[String(Math.min(Math.floor((ua.ta + pw) / 10) + 1, 11))][0] : px1;
    }
    const out = [];
    for (const e of elems) {
      const wcrs = e.crs > 0 ? e.crs : e.crsc; const wx = [0, 0, 0];
      for (let j = 0; j < 3; j++) {
        if (lp[j] !== '47' && lp[j] !== '48') continue;
        wx[j] = j === 0 ? px1 : px2;
        if (j === 1 && lp[0] !== '47' && lp[0] !== '48') wx[1] = px1;
        const cp = e['pex' + (j + 1)] || 0; if (cp > 0) wx[j] = cp;               // pex-ul introdus la element are prioritate
      }
      const vol = e.vol; let vr = 0, vc = 0;
      if ((W6 === 0 && WR === 1 && WC === 0) || (WR === 1 && WC === 1 && sup === 'G')) {
        for (let j = 0; j < 3; j++) if (lp[j] === '48') vr = rnd((vol + indsec * wcrs) * ws[j] * wx[j] / 100);
      } else if (WR === 1 && W6 === 1) {
        vr = lp[1] === '48' ? rnd(wcrs * 3.5 * ws[1] * wx[1] / 100) : rnd(wcrs * 3.5 * ws[2] * wx[2] / 100);
      } else if (WR === 2 && W6 === 0) {
        const idx = [0, 1, 2].filter((j) => lp[j] === '48');
        if (idx.length >= 2) { const [a, b] = idx; const v1 = rnd(vol * ws[a] * wx[a] / 100); vr = v1 + rnd((vol - v1 / spr + indsec * wcrs) * ws[b] * wx[b] / 100); }
      }
      if ((W7 === 0 && WC === 1 && WR === 0) || (WR === 1 && WC === 1 && sup === 'G')) {
        for (let j = 0; j < 3; j++) if (lp[j] === '47') vc = rnd(vol * ws[j] * wx[j] / 100);
      } else if (WC === 2 && W7 === 0) {
        const idx = [0, 1, 2].filter((j) => lp[j] === '47');
        if (idx.length >= 2) { const [a, b] = idx; const v1 = rnd(vol * ws[a] * wx[a] / 100); vc = v1 + rnd((vol - v1 / spr + indsec * wcrs) * ws[b] * wx[b] / 100); }
      } else if (WC === 1 && W7 === 1) {
        vc = lp[1] === '47' ? rnd(wcrs * 3.5 * ws[1] * wx[1] / 100) : rnd(wcrs * 3.5 * ws[2] * wx[2] / 100);
      }
      if (WR === 1 && WC === 1 && sup !== 'G') {                                     // mixt: curatire apoi raritura
        const ia = [0, 1, 2].filter((j) => lp[j] === '47'), ib = [0, 1, 2].filter((j) => lp[j] === '48');
        if (ia.length && ib.length) {
          vc = rnd(vol * ws[ia[0]] * wx[ia[0]] / 100);
          vr = rnd((vol - vc / spr + indsec * wcrs) * ws[ib[0]] * wx[ib[0]] / 100);
        }
      }
      out.push([vr, vc]);
    }
    return out;                                                                     // [[vexra, vexcu], ...] in ordinea elementelor
  }

  // ---------- Tabelul 030 (structura pe specii) ----------
  function tabel030(elems) {
    const sum = (a) => a.reduce((s, v) => s + v, 0);
    const totSpr = sum(elems.map((e) => e.spf)), totVol = sum(elems.map((e) => rnd(e.vol * e.spr)));
    const groups = {}; for (const e of elems) (groups[e.elm] = groups[e.elm] || []).push(e);
    groups.TOTAL = elems; const out = {};
    for (const [nm, d] of Object.entries(groups)) {
      const spr = sum(d.map((e) => e.spf)), vol = sum(d.map((e) => rnd(e.vol * e.spr))), crs = sum(d.map((e) => rnd(e.crsc * e.spr)));
      const pr = (col, cut) => { const g = d.map((e) => digitize(e[col], cut)); return [0, 1, 2].map((k) => rnd(100 * sum(d.filter((e, i) => g[i] === k).map((e) => e.spf)) / spr)); };
      const r = { sprtot: Math.round(spr * 100) / 100, prspr: rnd(100 * spr / totSpr), voltot: vol, prvol: rnd(100 * vol / totVol), crstot: crs,
        crsmed: Math.round(crs / spr * 10) / 10, vrtmed: rnd(sum(d.map((e) => e.vrt * e.spf)) / spr),
        clpmed: Math.round(sum(d.map((e) => e.cp * e.spf)) / spr * 10) / 10,
        cnsmed: rnd(100 * sum(d.map((e) => rnd(e.cns * e.spf, 2))) / spr) };
      [r.prsup, r.prmed, r.prinf] = pr('cp', [3, 4]); [r.prcns1, r.prcns2, r.prcns3] = pr('cns', [0.6, 0.7]);
      [r.prams1, r.prams2, r.prams3] = pr('prp', [6, 8]); [r.prreg1, r.prreg2, r.prreg3] = pr('mrg', [3, 8]);
      [r.prvit1, r.prvit2, r.prvit3] = pr('vit', [3, 4]); out[nm] = r;
    }
    return out;                                                                     // elementele trebuie sa aiba cns, cp, prp, mrg, vit, spf, spr, vol, crsc, vrt
  }

  // ---------- clase de varsta / exploatabilitate ----------
  const claseExploatabilitate = (te, ta) => Math.min(Math.max(Math.floor((te - ta) / 10) + 1, 1), 7);
  const claseVarsta = (ta) => Math.min(Math.max(Math.ceil(ta / 20), 1), 7);
  const COEF_CICLU = { 80: 0.651, 90: 0.756, 100: 0.825, 110: 0.867, 120: 0.895, 130: 0.916, 140: 0.931, 150: 0.942, 160: 0.951 };

  // ---------- procedeul claselor de varsta (lista 101) ----------
  // elems: elemente cu elm, mrg, prp, vol, cns, cpc, spr, spf, ta (a UA), te_ua, prm
  function procedeuClaseVarsta(elems, ciclu, swVar) {
    ciclu = ciclu || 120; swVar = swVar || 2;
    const wv = (e, age) => volumLaVarsta(e.elm, e.mrg, e.cpc, e.cns, age) * e.prp / 10;
    const tab = Array.from({ length: 14 }, () => ({}));
    const add = (i, k, v) => { tab[i][k] = (tab[i][k] || 0) + v; };
    for (const e of elems) {
      const k = e.elm === 'PLT' ? 'DM' : e.elm, ta = e.ta, te = e.te_ua, prm = e.prm; add(1, k, wv(e, ciclu) * e.spr / ciclu);
      const w1 = wv(e, ta); const put = (i, d) => add(i, k, (e.vol + (wv(e, ta + d) - w1) / 2) * e.spr);
      if (ta + 10 > te) { if (prm <= 10) put(2, 10); else if (prm <= 20) put(3, 20); else if (prm <= 30) put(4, 30); else put(5, 40); }
      if (ta + 20 > te) { if (prm <= 20) put(6, 20); else if (prm <= 30) put(7, 30); else put(8, 40); }
      if (ta + 30 > te) { if (prm <= 30) put(9, 30); else put(10, 40); }
      if (ta + 40 > te) put(11, 40);
      if (ta + 50 > te) put(12, 50);
      if (ta + 60 > te) put(13, 60);
    }
    const t = tab.map((d) => Object.values(d).reduce((s, v) => s + v, 0));
    const VD = rnd(10 * (t[2] / 10 + t[3] / 20 + t[4] / 30 + t[5] / 40)), VE = rnd(20 * (t[6] / 20 + t[7] / 30 + t[8] / 40));
    const V3 = rnd(30 * (t[9] / 30 + t[10] / 40)), VF = rnd(t[11]), V5 = rnd(t[12]), VG = rnd(t[13]); const ci = t[1];
    const dd = [rnd(2 * VD - 20 * ci), rnd(VE - 20 * ci), rnd(V3 - 30 * ci), rnd(VF - 40 * ci), rnd(V5 - 50 * ci), rnd(VG - 60 * ci)];
    const DM = swVar === 2 ? Math.min(...dd) : Math.min(dd[0], dd[1], dd[3], dd[5]);
    const Q = Math.round((20 * ci + DM) / (20 * ci) * 100) / 100, A = COEF_CICLU[ciclu], M = A + (1 - A) * Q;
    const POSIB = Q < 1 ? rnd(VD / 10 + VE / 20 + V3 / 30 + VF / 40 + V5 / 50 + VG / 60) : rnd(M * ci);
    return { CI: ci, V1: VD, V2: VE, V3, V4: VF, V5, V6: VG, DD: dd, DM, Q, A, M: Math.round(M * 1000) / 1000, POSIB, tab };
  }
  function xxxEvolutie(elems, ci, ciclu) {          // adaosul XXX la V6 pentru decadele 2,3,4 (lista 305); elems cu ex_ua
    ciclu = ciclu || 120; const total = elems.reduce((s, e) => s + e.spf, 0);
    return [2, 3, 4].map((j) => {
      const lo = ciclu - 69 - 10 * (j - 2), hi = lo + 9;
      const s = elems.filter((e) => e.ex_ua === 3 && e.ta + 60 <= e.te_ua && e.ta >= lo && e.ta <= hi).reduce((a, e) => a + e.spf, 0);
      return s * ci / (total / ciclu);
    });
  }
  function evolutieClaseVarsta(r0, ciclu, xxx) {    // lista 305: V1..V6, Q, m, P la 0/10/20/30 ani
    ciclu = ciclu || 120; xxx = xxx || [0, 0, 0]; const CI = r0.CI, A = COEF_CICLU[ciclu];
    let V = [r0.V1, r0.V2, r0.V3, r0.V4, r0.V5, r0.V6]; const out = [];
    for (let j = 0; j < 4; j++) {
      const [v1, v2, v3, v4, v5, v6] = V;
      const dd = [rnd(2 * v1 - 20 * CI), rnd(v2 - 20 * CI), rnd(v4 - 40 * CI), rnd(v6 - 60 * CI), rnd(v3 - 30 * CI), rnd(v5 - 50 * CI)];
      const Q = rnd((20 * CI + Math.min(...dd)) / (20 * CI), 1); let m, P;
      if (Q < 1) { m = 0; P = rnd(Math.min(v1 / 10, v2 / 20, v4 / 40, v6 / 60, v3 / 30, v5 / 50)); } else { m = A + (1 - A) * Q; P = rnd(m * CI); }
      out.push({ V: V.slice(), Q, m: Math.round(m * 10) / 10, P });
      if (j < 3) V = [v2 - 10 * P, v3 - 10 * P, v4 - 10 * P, v5 - 10 * P, v6 - 10 * P, v6 + xxx[j] - 10 * P];
    }
    return out;
  }

  // ---------- procedeul suprafetei (lista 102), fara volumul VG ----------
  // Procedeul suprafetei (lis102 din as2007.exe): SFM1 = arborete din tipurile de padure 12,13,14,21,22,23,41,42 (primele 2 cifre ale TP),
  // ST6 = GF+FCT1 in 21B/21C; perioada 30 ani daca SFM1/ST >= 20%, altfel 20 ani; cheia PAR102 = perioada|ciclu (ciclu < 100 -> 100)
  function procedeulSuprafetei(uas, elems, ciclu, lp) {
    ciclu = ciclu || 120; const sum = (a) => a.reduce((s, v) => s + v, 0), r2 = (x) => Math.round(x * 100) / 100;
    const st = r2(sum(uas.map((u) => u.spr)));
    const tp2 = (u) => String(u.tp === undefined || u.tp === null ? '' : u.tp).trim().padStart(4, ' ').slice(0, 2);
    const sfm1 = r2(sum(uas.filter((u) => ['12', '13', '14', '21', '22', '23', '41', '42'].includes(tp2(u))).map((u) => u.spr)));
    const st6 = r2(sum(uas.filter((u) => ['21B', '21C'].includes(String(u.gf) + String(u.fct1 || '').trim().toUpperCase())).map((u) => u.spr)));
    const su1 = r2(sum(uas.filter((u) => u.urg >= 11 && u.urg <= 15).map((u) => u.spr))), su2 = r2(sum(uas.filter((u) => u.urg >= 21 && u.urg <= 28).map((u) => u.spr)));
    const per = st && rnd(sfm1 / st * 100) >= 20 ? 30 : 20;
    lp = lp || T.PAR102[per + '|' + (ciclu < 100 ? 100 : ciclu)] || T.PAR102['30|' + ciclu]; const NR = lp.length;
    const spOf = (ta, te) => { let ws = 0; for (let i = 1; i < NR; i++) { ws += lp[i - 1]; if (ta + ws > te) return i; } return NR; };
    const sp = Array.from({ length: NR }, (_, k) => r2(sum(uas.filter((u) => spOf(u.ta, u.te) === k + 1).map((u) => u.spr))));
    let w1 = 0, w2 = 0, wmin = 9999.9;
    for (let i = 0; i < NR; i++) { w1 += sp[i]; w2 += lp[i]; wmin = Math.min(wmin, rnd(w1 / w2, 1)); }
    wmin = Math.min(wmin, rnd(st / ciclu, 1)); const M = rnd(lp[0] * wmin, 1), spn = rnd(st / ciclu * lp[0], 1);
    const [s1, s2, s3] = [sp[0] || 0, sp[1] || 0, sp[2] || 0], mare = st6 > rnd(0.75 * st, 1); let E = 0;
    if (per === 30) {
      if (mare && s1 > spn && s2 > spn) E = s1 - spn;
      if (mare && s1 > spn && s2 <= spn && s1 + s2 > 2 * spn) E = s1 + s2 - 2 * spn;
    } else {
      if (mare && s1 > spn && s2 + s3 > 2 * spn) E = s1 - spn;
      if (mare && s1 > spn && s2 < spn && s3 > spn && s1 + s2 > 2 * spn) E = s1 + s2 - 2 * spn;
      if (mare && s1 > spn && s3 < spn && s1 + s2 + s3 > 3 * spn) E = s1 + s2 + s3 - 3 * spn;
    }
    const WW = spn ? E * 100 / spn : 0;
    const Q = WW === 0 ? 1 : WW > 150 ? 1.2 : (WW >= 11 && WW <= 30) ? 1.04 : ((WW >= 1 && WW <= 10) || (WW >= 31 && WW <= 150)) ? 1.02 : 0;
    const sp1p = rnd(Q * M, 1); const sp1d = Q === 1 ? sp1p : (su1 + su2 >= sp1p ? sp1p : (su1 + su2 < M ? M : su1 + su2));
    const pi = rnd(sum(elems.filter((e) => /^P[1-9]/.test(String(e.lp1 || '').trim())).map((e) => e.vol * e.spr * (e.pex1 === 99 ? 100 : e.pex1) / 100)));
    return { ST: st, SFM1: sfm1, ST6: st6, SU1: su1, SU2: su2, SP: sp, M, E: r2(E), Q, SP1P: sp1p, SP1D: sp1d, PI: pi, LP: lp, PER: per };
  }

  // ---------- validare dupa catalogul de erori lme2 ----------
  function check(camp, valoare) {                   // true daca valoarea e admisa (blank = admis); camp in majuscule: SUP, FLS, RLF, ...
    if (valoare === null || valoare === undefined || String(valoare).trim() === '' || Number(valoare) === 0 && typeof valoare === 'number' && !T.ENUMS[camp]) return true;
    if (T.ENUMS[camp]) { let v = String(valoare).trim(); if (/^\d+\.0+$/.test(v)) v = v.replace(/\.0+$/, ''); return T.ENUMS[camp].includes(v); }
    if (T.RANGES[camp]) { const [lo, hi] = T.RANGES[camp]; const x = Number(valoare); return x >= lo && x <= hi; }
    return true;
  }
  function exCode(sup, ta, te, reg) {               // exploatabilitatea (EX 1..3), regula 64 din lme2; null = necalculat
    sup = String(sup || '').trim(); if (['E', 'K', 'M'].includes(sup)) return null;
    if (sup === 'G' && (te === undefined || te === null)) return ta > 80 ? 1 : ta >= 60 ? 2 : ta > 1 ? 3 : null;
    if (te === undefined || te === null || !reg) return null;
    const x = { 1: 20, 2: 20, 4: 40, 5: 10, 6: 5, 7: 5 }[reg]; if (x === undefined) return null;
    const d = te - ta; return d < x ? 1 : d < 2 * x ? 2 : 3;
  }

  const api = { init, check, exCode, rnd, cheieSpecie, mapCol, calchm, cpcHmc, cpcHmcAS, vol0, volumLaVarsta, volElement, calcrs, crsc, dmc, pexKey,
    vexpr, vextc, wis, vexig, extrageriUa, tabel030, claseExploatabilitate, claseVarsta, COEF_CICLU,
    procedeuClaseVarsta, xxxEvolutie, evolutieClaseVarsta, procedeulSuprafetei };
  return api;
});
