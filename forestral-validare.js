/*
 * forestral-validare.js - validarea fiselor dupa regulile AS2007 (lista de erori lme2.rtf) si cheia PEX (PEX.rtf).
 *   valideaza(A, S, structura, up?, eco?) -> [{nr, cod, mesaj, up, ua1, ua2, elm?, camp, avertisment?}]
 *   stareUP(erori, up) -> 'corect' | 'cu erori'      (avertismentele, regulile marcate (a), nu conteaza)
 *   cheiePEX(tp, elmMax, mrgMax), CHEI_PEX_VALIDE, REGULI
 * Campurile numerice goale sunt 0 in fisierele AS2007: „blanc” = '' sau 0.
 * Browser: window.ForestralValidare. Node: require('./forestral-validare.js').
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ForestralValidare = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ---------- utilitare ----------
  const S = (v) => (v === undefined || v === null ? '' : String(v));
  const T = (v) => S(v).trim().toUpperCase();
  const N = (v) => { const x = parseFloat(v); return isNaN(x) ? 0 : x; };
  const gol = (v) => { const t = S(v).trim(); return t === '' || (/^[-+]?\d*\.?\d+$/.test(t) && parseFloat(t) === 0); };
  const plin = (v) => !gol(v);
  // „11-17,21-25,45” -> functie de test pe numar
  function interv(spec) {
    const p = spec.split(',').map((x) => x.trim()).filter(Boolean).map((x) => { const [a, b] = x.split('-').map(Number); return [a, b === undefined ? a : b]; });
    return (v) => { const n = N(v); return p.some(([a, b]) => n >= a && n <= b); };
  }
  // „S1-S9,P1-P9,GD,40-42” -> set de coduri text
  function coduri(spec) {
    const s = new Set();
    spec.split(',').map((x) => x.trim()).filter(Boolean).forEach((x) => {
      const l = x.match(/^(\d)([A-Z])-(\d)([A-Z])$/);   // 5C-5F: interval de litere
      if (l && l[1] === l[3]) { for (let c = l[2].charCodeAt(0); c <= l[4].charCodeAt(0); c++) s.add(l[1] + String.fromCharCode(c)); return; }
      const m = x.match(/^([A-Z]*)(\d+)-([A-Z]*)(\d+)$/);
      if (m && m[1] === m[3] && m[2].length === m[4].length) { for (let i = +m[2]; i <= +m[4]; i++) s.add(m[1] + String(i).padStart(m[2].length, '0')); }
      else s.add(x);
    });
    return s;
  }
  const are = (set) => (v) => set.has(T(v));

  // ---------- nomenclatoare din lme2 ----------
  const SUP_ADMIS = new Set('A,B,D,I,J,L,G,C,Q,W,Z,Y,X,V,U,M,E,K,O'.split(','));
  const F_OK = interv('101-103,201-203,301-313,401-408,501,502,601-607,701,801');
  const FLS_OK = interv('11-17,21-25,31-40,45,51,52');
  const RLF_OK = interv('11,12,21-23,30-33,41-44,51-56,61-73');
  const EXP_OK = new Set('N,NE,E,SE,S,SV,V,NV'.split(','));
  const ERZ_OK = coduri('A1-A5,S1-S4');
  const FLR_OK = interv('11-17,21-23,31-36,41-46,51-53,61-69,71-75,81,91-95');
  const CRT_OK = new Set('1,2,3,4,5,6,7,8,9,A,B,C'.split(','));
  const URG_OK = interv('11-15,21-28,31-34');
  const LX_COD = coduri('S1-S9,P1-P9,R1-R5,R9,GD,G5,JD,J5,TG,T5,TC,CJ,CZ,CS,Z5,CG,AC,40-42,44-48,51-59');
  const LP1_OK = coduri('S1-S9,S0,P1-P9,P0,R1-R5,R9,R0,GD,G5,JD,J5,J0,TG,T5,TC,CJ,CZ,CS,Z5,CG,Z0,40-42,44-48,51-59');
  const LP23_OK = coduri('40-42,44,45,47,48,51-59');
  const DC_OK = coduri('V1-V4,Z1-Z4,U1-U4,I1-I4,K1-K3,D1-D3,A1-A4,M1-M3,R0-R9,T0-T9,SA,E1-E4,C1-C4');
  const ELS = new Set(('ALT,AN,ANN,AR,ARA,BR,CA,CAP,CAS,CD,CE,CI,CR,CS,DD,DM,DR,DT,DU,EX,FA,FR,FRA,FRB,FRP,GI,GL,GO,JU,LA,MA,ME,MJ,MO,NU,NUA,OT,' +
    'PA,PAM,PI,PIC,PIN,PIS,PLA,PLC,PLN,PLT,PLX,PLY,PLZ,PR,PRN,PTL,SA,SAC,SAP,SB,SC,SL,SR,ST,STB,STP,STR,TA,TE,TEM,TEP,TI,TU,ULC,ULM,ULV,VIT').split(','));
  const DRM_SERII = { DP: 150, DE: 100, CF: 50, FE: 150, FP: 150, FN: 200 };
  const X1_FLS = { L: 31, V: 32, D: 33, C: 34, P: 35, Z: 36, A: 37, S: 38, T: 39, R: 40, N: 45, F: 51, M: 52 };
  const FLS_F = [['11-13,21,22', '101,102'], ['14,15,23,24', '501'], ['16,25', '501,502'], ['17', '103'], ['31', '404'], ['32', '302'], ['33', '402,403,406,407'],
    ['34', '401,405'], ['35', '201-203'], ['36', '301'], ['37', '408'], ['38', '305-313'], ['39', '303,304'], ['40', '101,301,408'], ['45', '601-607'], ['51', '701,801'], ['52', '801']]
    .map(([f, v]) => [interv(f), interv(v)]);

  const fls = (a) => N(a.fls);
  const fIn = (spec) => { const f = interv(spec); return (a) => f(a.fls); };
  const padure = fIn('11-13,21,22');
  const sub30 = (a) => fls(a) > 0 && fls(a) < 30;

  // compozitia 'BR 2FA 2   0   0   0' -> [[sp, p], ...] (specia principala vine separat)
  function comp(c1, p1, rest) {
    const r = []; if (plin(c1)) r.push([T(c1), N(p1)]);
    const s = S(rest); for (let i = 0; i + 4 <= s.length; i += 4) { const sp = s.slice(i, i + 3).trim().toUpperCase(), p = N(s[i + 3]); if (sp) r.push([sp, p]); }
    return r;
  }
  const spDin = (els, sp) => els.filter((e) => T(e.elm) === sp).reduce((x, e) => x + N(e.prp), 0);
  const nrSpecii = (els) => new Set(els.map((e) => T(e.elm))).size;

  // ---------- regulile ----------
  // ua(a, c) -> lista de campuri gresite (sau [camp, elm]); c = {els, sups, eco, ecoTS, ecoTP, ecoPROV}
  const R = [];
  const ua = (nr, cod, mesaj, f, avert) => R.push({ nr, cod, mesaj, ua: f, avertisment: !!avert });
  const el = (nr, cod, mesaj, f, avert) => R.push({ nr, cod, mesaj, el: f, avertisment: !!avert });
  const daca = (cond, camp) => (cond ? [camp] : []);

  ua(1, 'SUP', 'SUP - trebuie să existe în „totalul de control” dat', (a, c) => {
    const s = T(a.sup); if (!s) return [];
    return daca(!SUP_ADMIS.has(s) || (c.sups && !c.sups.has(s)), 'sup');
  });
  ua(2, 'F', 'FOND FUNCIAR - valori admise: 101-103, 201-203, 301-313, 401-408, 501, 502, 601-607, 701, 801', (a) => daca(!F_OK(a.ff), 'ff'));
  ua(3, 'FLS', 'FOLOSINȚA - valori admise: 11-17, 21-25, 31-40, 45, 51, 52', (a) => daca(!FLS_OK(a.fls), 'fls'));
  ua(4, 'GF-FCT', 'GRUPA FUNCȚIONALĂ - CATEGORIA FUNCȚIONALĂ eronată', (a) => ['fct1', 'fct2', 'fct3'].filter((k) => plin(a[k]) && !/^[1-5][A-Z]$/.test(T(a[k]))));
  ua(5, 'RLF', 'RELIEF - valori admise: 11, 12, 21-23, 30-33, 41-44, 51-56, 61-73 (obligatoriu pentru FLS<30)', (a) => daca(gol(a.rlf) ? sub30(a) : !RLF_OK(a.rlf), 'rlf'));
  ua(6, 'CNF', 'CONFIGURAȚIE - valori admise: P, O, F (obligatoriu pentru FLS<30)', (a) => daca(gol(a.cnf) ? sub30(a) : !'POF'.includes(T(a.cnf)) || T(a.cnf).length !== 1, 'cnf'));
  ua(7, 'EXP', 'EXPOZIȚIE - valori admise: N, NE, E, SE, S, SV, V, NV', (a) => daca(plin(a.exp) && !EXP_OK.has(T(a.exp)), 'exp'));
  ua(8, 'INC', 'ÎNCLINARE - valori admise: 1-80', (a) => daca(N(a.inc) < 0 || N(a.inc) > 80, 'inc'));
  ua(9, 'ALT', 'ALTITUDINE - valori admise și obligatorii: 1-2000', (a) => [...daca(N(a.alt1) < 1 || N(a.alt1) > 2000, 'alt1'), ...daca(N(a.alt2) < 0 || N(a.alt2) > 2000, 'alt2')]);
  ua(10, 'TS-SOL', 'SOL - TIP STAȚIUNE - trebuie să existe în schema eco-tipologică; TS completat <=> SOL completat', (a, c) => {
    if (plin(a.ts) !== plin(a.sol)) return [gol(a.sol) ? 'sol' : 'ts'];
    return daca(c.eco && plin(a.ts) && !c.eco.some((r) => T(r.ts) === T(a.ts) && T(r.sol) === T(a.sol)), 'sol');
  });
  ua(11, 'ERZ', 'EROZIUNE - valori admise: A1-A5, S1-S4', (a) => daca(plin(a.erz) && !ERZ_OK.has(T(a.erz)), 'erz'));
  ua(12, 'FLR', 'FLORA - valori admise: 11-17, 21-23, 31-36, 41-46, 51-53, 61-69, 71-75, 81, 91-95', (a) => daca(plin(a.flr) && !FLR_OK(a.flr), 'flr'));
  ua(13, 'TS', 'TIP STAȚIUNE - trebuie să existe în schema eco-tipologică (obligatoriu pentru FLS<30)', (a, c) => daca(gol(a.ts) ? sub30(a) : (c.eco && !c.eco.some((r) => T(r.ts) === T(a.ts))), 'ts'));
  ua(14, 'INV', 'INVENTARIERE - valori admise: 1-6', (a) => daca(plin(a.inv) && !interv('1-6')(a.inv), 'inv'));
  ua(15, 'TS-TP', 'TIP PĂDURE - TIP STAȚIUNE - trebuie să existe în schema eco-tipologică; TS completat <=> TP completat', (a, c) => {
    if (plin(a.ts) !== plin(a.tp)) return [gol(a.tp) ? 'tp' : 'ts'];
    return daca(c.eco && plin(a.tp) && !c.eco.some((r) => T(r.ts) === T(a.ts) && T(r.tp) === T(a.tp)), 'tp');
  });
  ua(16, 'CRT', 'CARACTERUL ACTUAL AL TIPULUI DE PĂDURE - valori admise: 1-9, A, B, C', (a) => daca(plin(a.crti) && !CRT_OK.has(T(a.crti)), 'crti'));
  ua(17, 'POL', 'POLUARE - POL1=1-6, POL2=1-4, POL3=1-9,A; la poluare existentă se completează POL1, POL2, POL3', (a) => {
    const p = [a.pol1, a.pol2, a.pol3]; if (p.every(gol)) return [];
    const ok = [interv('1-6'), interv('1-4'), (v) => /^[1-9A]$/.test(T(v))];
    return ['pol1', 'pol2', 'pol3'].filter((k, i) => gol(p[i]) || !ok[i](p[i]));
  });
  ua(18, 'LIT', 'LITIERA - valori admise: 1-5', (a) => daca(plin(a.lit) && !interv('1-5')(a.lit), 'lit'));
  ua(19, 'DRM', 'DRUM - valori admise: DP001-DP150, DE001-DE100, CF001-CF050, FE001-FE150, FP001-FP150, FN001-FN200, NN (obligatoriu pentru FLS<30)', (a) => {
    const d = S(a.drm).toUpperCase(); if (!d.trim()) return daca(sub30(a), 'drm');
    if (/^NN\s*$/.test(d)) return [];
    const m = d.match(/^([A-Z]{2})(\d{3})$/); return daca(!m || !DRM_SERII[m[1]] || +m[2] < 1 || +m[2] > DRM_SERII[m[1]], 'drm');
  });
  ua(20, 'DST', 'DISTANȚA DE COLECTARE - valori admise: 01-99 (obligatoriu pentru FLS<30)', (a) => daca(gol(a.dst) ? sub30(a) : !interv('1-99')(a.dst), 'dst'));
  ua(21, 'STR', 'STRUCTURA - valori admise: 1-4', (a) => daca(plin(a.str) && !interv('1-4')(a.str), 'str'));
  ua(22, 'CNS', 'CONSISTENȚA - valori admise: 0.1-1.3 (obligatoriu pentru FLS=11-13 și 21-22)', (a) => daca(gol(a.cns) ? padure(a) : (N(a.cns) < 0.1 || N(a.cns) > 1.3), 'cns'));
  ua(23, 'CLP', 'CLASA DE PRODUCȚIE (UA) - valori admise: 1-5', (a) => daca(plin(a.clp) && !interv('1-5')(a.clp), 'clp'));
  ua(24, 'TA', 'VÂRSTA ACTUALĂ (UA) - valori admise: 1-300', (a) => daca(plin(a.ta) && !interv('1-300')(a.ta), 'ta'));
  ua(25, 'TE', 'VÂRSTA EXPLOATABILITĂȚII - valori admise: 10-300', (a) => daca(plin(a.te) && !interv('10-300')(a.te), 'te'));
  ua(26, 'EX', 'EXPLOATABILITATE - valori admise: 1-3', (a) => daca(plin(a.ex) && !interv('1-3')(a.ex), 'ex'));
  ua(27, 'URG', 'URGENȚA - valori admise: 11-15, 21-28, 31-34', (a) => daca(plin(a.urg) && !URG_OK(a.urg), 'urg'));
  ua(28, 'PRM', 'PERIOADA DE REGENERARE RĂMASĂ - valori admise: 1-60', (a) => daca(plin(a.prm) && !interv('1-60')(a.prm), 'prm'));
  ua(29, 'NIN', 'NUMĂRUL DE INTERVENȚII (în perioada de regenerare rămasă) - valori admise: 1-8', (a) => daca(plin(a.nin) && !interv('1-8')(a.nin), 'nin'));
  ua(30, 'NID', 'NUMĂRUL DE INTERVENȚII (în deceniu) - valori admise: 1-3', (a) => daca(plin(a.nid) && !interv('1-3')(a.nid), 'nid'));
  ua(31, 'LX1,2', 'LUCRĂRI EXECUTATE - de forma aan: aa = codul lucrării, n = anii de la amenajarea anterioară (1-9, A-F)', (a) => ['lx1', 'lx2'].filter((k) => {
    const v = S(a[k]).trim().toUpperCase(); if (!v) return false;
    return v.length !== 3 || !LX_COD.has(v.slice(0, 2)) || !/^[1-9A-F]$/.test(v[2]);
  }));
  ua(32, 'LP1,2,3', 'LUCRARE PROPUSĂ - cod eronat (LP1 obligatoriu pentru FLS<30, FLS≠17 și FCT1≠5A,5C-5F)', (a) => {
    const r = [];
    if (plin(a.lp1) && !LP1_OK.has(T(a.lp1))) r.push('lp1');
    if (gol(a.lp1) && sub30(a) && fls(a) !== 17 && T(a.sup) !== 'E' && !/^5[ACDEF]$/.test(T(a.fct1))) r.push('lp1');   // SUP=E (protecție strictă): fără lucrări, acceptat de AS2007 pe 5004
    ['lp2', 'lp3'].forEach((k) => { if (plin(a[k]) && !LP23_OK.has(T(a[k]))) r.push(k); });
    return r;
  });
  ua(33, 'DC1,2,3,4', 'DATE COMPLEMENTARE - cod eronat', (a) => ['dc1', 'dc2', 'dc3', 'dc4'].filter((k) => plin(a[k]) && !DC_OK.has(T(a[k]))));
  ua(34, 'LIPSA COMP-TEL', 'Lipsește compoziția-țel pentru FLS=11-14 și FLS=21-23', (a) => daca(gol(a.cel1) && fIn('11-14,21-23')(a), 'cel1'));
  ua(35, 'CELM', 'Cod specie eronat în compoziția-țel', (a) => {
    if (gol(a.cel1)) return []; const r = [];
    if (!ELS.has(T(a.cel1))) r.push('cel1');
    if (comp('', 0, a.cel).some(([sp]) => !ELS.has(sp))) r.push('cel');
    return r;
  });
  ua(36, 'SUM.CELM', 'Suma proporțiilor din compoziția-țel ≠ 10', (a) => daca(plin(a.cel1) && comp(a.cel1, a.cpr1, a.cel).reduce((x, [, p]) => x + p, 0) !== 10, 'cpr1'));
  ua(37, 'SBA-SO-MR-DS', 'SUBARBORET - SBA: litere A-Z; DS: 1-9; SBA completat => SO, MR, DS completate', (a) => {
    const r = []; if (plin(a.sba) && !/^[A-Z]+$/.test(T(a.sba))) r.push('sba');
    if (plin(a.ds) && !interv('1-9')(a.ds)) r.push('ds');
    if (plin(a.sba) && gol(a.ds)) r.push('ds');
    return r;
  });
  ua(38, 'SO', 'SUPRAFAȚA OCUPATĂ DE SUBARBORET - valori admise: 1-9 (obligatoriu dacă SBA e completat)', (a) => daca(gol(a.so) ? plin(a.sba) : !interv('1-9')(a.so), 'so'));
  ua(39, 'MR', 'MODUL DE RĂSPÂNDIRE AL SUBARBORETULUI - valori admise: 1-7 (obligatoriu dacă SBA e completat)', (a) => daca(gol(a.mr) ? plin(a.sba) : !interv('1-7')(a.mr), 'mr'));
  ua(40, 'VS', 'VÂRSTA SEMINȚIȘULUI UTILIZABIL - valori admise: 1-20', (a) => daca(plin(a.vs) && !interv('1-20')(a.vs), 'vs'));
  ua(41, 'MELM', 'Cod specie eronat în semințișul utilizabil', (a) => {
    if (gol(a.mel1)) return []; const r = [];
    if (!ELS.has(T(a.mel1))) r.push('mel1');
    if (comp('', 0, a.mel).some(([sp]) => !ELS.has(sp))) r.push('mel');
    return r;
  });
  ua(42, 'SUM.MELM', 'Suma proporțiilor din semințișul utilizabil ≠ 10', (a) => daca(plin(a.mel1) && comp(a.mel1, a.mpr1, a.mel).reduce((x, [, p]) => x + p, 0) !== 10, 'mpr1'));
  ua(43, 'RS', 'MODUL DE RĂSPÂNDIRE AL SEMINȚIȘULUI UTILIZABIL - valori admise: 1-7', (a) => daca(plin(a.rs) && !interv('1-7')(a.rs), 'rs'));
  ua(44, 'ELM-VS-SOC-RS', 'Semințiș completat => VS, SOC, RS completate', (a) => (plin(a.mel1) ? ['vs', 'soc', 'rs'].filter((k) => gol(a[k])) : []));
  el(45, 'ELS', 'COD SPECIE eronat', (e) => daca(!ELS.has(T(e.elm)), 'elm'));
  el(46, 'MRG', 'MOD DE REGENERARE - valori admise: 1-8', (e) => daca(!interv('1-8')(e.mrg), 'mrg'));
  el(47, 'VRT', 'VÂRSTA ELEMENTULUI DE ARBORET - valori admise: 1-300', (e) => daca(!interv('1-300')(e.vrt), 'vrt'));
  el(48, 'PRP', 'PROPORȚIA DE PARTICIPARE - valori admise: 1-10', (e) => daca(!interv('1-10')(e.prp), 'prp'));
  el(49, 'HM', 'ÎNĂLȚIME MEDIE - valori admise: 1-50', (e) => daca(plin(e.hm) && !interv('1-50')(e.hm), 'hm'));
  el(50, 'M', 'MARCATOR - valori admise: 0 și 1', (e) => daca(N(e.m) !== 0 && N(e.m) !== 1, 'm'));
  el(51, 'CP', 'CLASA DE PRODUCȚIE - valori admise: 1-5', (e) => daca(!interv('1-5')(e.cp), 'cp'));
  el(52, 'AMS', 'AMESTEC - valori admise: 1-7', (e) => daca(plin(e.ams) && !interv('1-7')(e.ams), 'ams'));
  el(53, 'ELG', 'ELAGAJ - valori admise: 1-8', (e) => daca(plin(e.elg) && !interv('1-8')(e.elg), 'elg'));
  el(54, 'VIT', 'VITALITATE - valori admise: 1-5', (e) => daca(!interv('1-5')(e.vit), 'vit'));
  el(55, 'TEL', 'ȚEL DE PRODUCȚIE - valori admise: 1-3', (e) => daca(plin(e.tel) && !interv('1-3')(e.tel), 'tel'));
  el(56, 'CAL', 'CALITATE - valori admise: 10-99', (e) => daca(plin(e.cal) && !interv('10-99')(e.cal), 'cal'));
  el(57, 'VOL', 'VOLUM LA HECTAR - valori admise: 5-999', (e, a) => daca(interv('2-6')(a.inv) && plin(e.vol) && !interv('5-999')(e.vol), 'vol'));
  el(58, 'CRS', 'CREȘTERE CURENTĂ - valori admise: 0.1-18.0', (e) => daca(plin(e.crs) && (N(e.crs) < 0.1 || N(e.crs) > 18), 'crs'));
  el(59, 'PROV', 'PROVENIENȚA - valori admise: RN, NEC, IMP sau valori din schema eco-tipologică', (e, a, c) => {
    const p = T(e.prov); if (!p) return daca(!(interv('2-5')(e.mrg) && N(e.vrt) <= 10), 'prov');
    if (['RN', 'NEC', 'IMP'].includes(p)) return [];
    return daca(c.ecoPROV ? !c.ecoPROV.has(p) : !/^[A-Z]\d{3}-?\d{1,2}$/.test(p), 'prov');
  });

  // ---------- reguli încrucișate (60–128) ----------
  const FCT1_E = coduri('5A,5C-5F'), FCT1_M = coduri('1A,1H,1I,2A-2F,2H-2J,3B,3C,3E,3F,3H,3J,3K,4A,4C,4E,4F,4I,4K,5G,5I-5K');
  const fara = (a) => fIn('14-17,23-25')(a) || fls(a) > 30;
  ua(60, 'SUP-FLS-FCT1', 'SUP necorelat cu FLS sau FCT1', (a) => {
    const s = T(a.sup);
    if (fara(a) && s) return ['sup'];
    if (fIn('21,22')(a) && !['E', 'M', 'K'].includes(s)) return ['sup'];
    if (s && ['E', 'M', 'K'].includes(s) && !fIn('21,22')(a) && !fara(a) && fls(a) !== 40) return ['sup'];
    if (!s && fIn('11-13')(a)) return ['sup'];
    if (fIn('21,22')(a)) {
      const f = T(a.fct1);
      // listele lme2 sunt din 2009: categoriile apărute ulterior (5O, 3I, 4G, acceptate de AS2007 pe 5004) nu se resping;
      // se respinge doar o categorie care, după lme2, aparține altui SUP
      if (s === 'E' && (FCT1_M.has(f) || f === '5H')) return ['fct1'];
      if (s === 'K' && f !== '5H') return ['fct1'];
      if (s === 'M' && (FCT1_E.has(f) || f === '5H')) return ['fct1'];
    }
    return [];
  });
  ua(61, 'SUP-REG', 'SUP=Q,Y,U => REG=5', (a) => daca(['Q', 'Y', 'U'].includes(T(a.sup)) && N(a.reg) !== 5, 'reg'));
  ua(62, 'SUP-EX', 'SUP=E,K,M => EX necompletat', (a) => daca(['E', 'K', 'M'].includes(T(a.sup)) && plin(a.ex), 'ex'));
  ua(63, 'SUP-PRM', 'SUP=G => PRM=1-10 (număr cupon)', (a) => daca(T(a.sup) === 'G' && !interv('1-10')(a.prm), 'prm'));
  ua(64, 'SUP-REG-TE-TA-EX', 'EXPLOATABILITATEA nu corespunde cu SUP, REG, TE, TA', (a) => {
    const s = T(a.sup), ta = N(a.ta), te = N(a.te), ex = N(a.ex);
    if (s === 'G') {
      if (gol(a.ta)) return ['ta'];
      if (gol(a.te)) { const t = ta > 80 ? 1 : ta >= 60 ? 2 : ta > 1 ? 3 : 0; return daca(t && ex !== t, 'ex'); }
      return [];
    }
    if (!s || ['E', 'K', 'M'].includes(s) || gol(a.te) || gol(a.ta) || gol(a.reg)) return [];
    const X = { 1: 20, 2: 20, 4: 40, 5: 10, 6: 5, 7: 5 }[N(a.reg)]; if (!X) return [];
    const d = te - ta, t = d < X ? 1 : d < 2 * X ? 2 : 3;
    return daca(ex !== t, 'ex');
  });
  ua(65, 'SUP-FLS-EX-URG', 'FLS=11, EX=1, TE-TA<10, SUP≠E,M,K,G => URG completat', (a) =>
    daca(fls(a) === 11 && N(a.ex) === 1 && plin(a.te) && N(a.te) - N(a.ta) < 10 && !['E', 'M', 'K', 'G'].includes(T(a.sup)) && gol(a.urg), 'urg'));
  const x12 = (a) => { const u = S(a.ua2).toUpperCase(); return u.length >= 2 ? [u[0], u[1]] : [u ? (sub30(a) ? ' ' : u) : ' ', u && sub30(a) ? u : ' ']; };
  ua(66, 'FLS-UA2(1)', 'UA2 = X1X2: FLS<30 => X1 necompletat și X2 necompletat sau A-Z', (a) => {
    if (!sub30(a)) return []; const [x1, x2] = x12(a); return daca(x1 !== ' ' || !/^[ A-Z]$/.test(x2), 'ua2');
  });
  ua(67, 'FLS-UA2(2)', 'UA2 = X1X2: FLS>30 => X1=L,V,C,D,P,Z,A,S,T,R,N,M,F și X2 necompletat sau 1-9', (a) => {
    if (fls(a) <= 30) return []; const [x1, x2] = x12(a); return daca(!(x1 in X1_FLS) || !/^[ 1-9]$/.test(x2), 'ua2');
  });
  ua(68, 'FLS-UA2(3)', 'Combinații admise FLS și X1: 31L, 32V, 33D, 34C, 35P, 36Z, 37A, 38S, 39T, 40R, 45N, 51F, 52M', (a) => {
    if (fls(a) <= 30) return []; const [x1] = x12(a); return daca(x1 in X1_FLS && X1_FLS[x1] !== fls(a), 'ua2');
  });
  ua(69, 'FLS-SUP-TE', 'FLS=11-13 și SUP≠E,K,M,G => TE=10-300', (a) => daca(fIn('11-13')(a) && !['E', 'K', 'M', 'G'].includes(T(a.sup)) && !interv('10-300')(a.te), 'te'));
  ua(70, 'FLS-F', 'Fondul funciar (F) nu corespunde folosinței (FLS)', (a) => { const p = FLS_F.find(([f]) => f(a.fls)); return daca(p && !p[1](a.ff), 'ff'); });
  ua(71, 'FLS-SPR', 'Suprafața (SPR) lipsește', (a) => daca(fIn('11-17,21-25,31,32,35-40,45,51,52')(a) && N(a.spr) <= 0, 'spr'));
  ua(72, 'FLS-GF-FCT1', 'Grupa funcțională (GF) nu corespunde folosinței (FLS)', (a) => daca((padure(a) || fIn('23-25')(a)) && !interv('1,2')(a.gf), 'gf'));
  ua(73, 'FLS-FCT1', 'FLS=11-13, 21-25 => FCT1 completat', (a) => daca(fIn('11-13,21-25')(a) && gol(a.fct1), 'fct1'));
  ua(74, 'FLS-INC-GF', 'FLS=11-13, 21, 22 și INC>35 => GF=1', (a) => daca(padure(a) && N(a.inc) > 35 && N(a.gf) !== 1, 'gf'));
  ua(75, 'FLS-FLR', 'FLS=11-14, 21-23 => FLR completat (prima cifră din TP ≠ 0, 3, 9)', (a) => {
    const c = S(a.tp).trim().padStart(4, '0')[0]; return daca(fIn('11-14,21-23')(a) && gol(a.flr) && !['0', '3', '9'].includes(c) && plin(a.tp), 'flr');
  });
  ua(76, 'FLS-INV', 'FLS=11-13, 21, 22 <=> INV=1-7', (a) => daca(padure(a) ? !interv('1-7')(a.inv) : plin(a.inv), 'inv'));
  ua(77, 'FLS-CRT', 'FLS=14-17, 23-25 => CRT necompletat; FLS=11-13, 21, 22 => CRT completat', (a) => daca(fIn('14-17,23-25')(a) ? plin(a.crti) : (padure(a) && gol(a.crti)), 'crti'));
  ua(78, 'FLS-LIT', 'FLS=11-13, 21, 22 => LIT completat; FLS=15-17, 24, 25 => LIT necompletat', (a) => daca(padure(a) ? gol(a.lit) : (fIn('15-17,24,25')(a) && plin(a.lit)), 'lit'));
  ua(79, 'FLS-STR', 'FLS=11, 21 => STR=1-4; FLS=12, 13, 22 => STR=1-3', (a) => daca(fIn('11,21')(a) ? !interv('1-4')(a.str) : (fIn('12,13,22')(a) && !interv('1-3')(a.str)), 'str'));
  const fl1425 = fIn('14-17,24,25');
  ua(80, 'FLS-CNS', 'FLS=14-17, 24, 25 => CNS necompletat', (a) => daca(fl1425(a) && plin(a.cns), 'cns'));
  ua(81, 'FLS-CLP', 'FLS=14-17, 24, 25 => CLP necompletat', (a) => daca(fl1425(a) && plin(a.clp), 'clp'));
  ua(82, 'FLS-TA', 'FLS=14-17, 24, 25 => TA necompletat', (a) => daca(fl1425(a) && plin(a.ta), 'ta'));
  ua(83, 'FLS-REG', 'Regimul (REG) nu corespunde folosinței (FLS)', (a) => {
    if (fIn('14-16,24,25')(a) || fls(a) > 30) return daca(plin(a.reg), 'reg');
    if (fls(a) === 17) return daca(!interv('8,9')(a.reg), 'reg');
    if (fIn('21,22')(a)) return daca(!interv('1,3-7')(a.reg), 'reg');
    return [];
  });
  ua(84, 'FLS-EX', 'FLS=14-16, 21-25, >30 => EX necompletat', (a) => daca((fIn('14-16,21-25')(a) || fls(a) > 30) && plin(a.ex), 'ex'));
  const lps = (a) => [a.lp1, a.lp2, a.lp3].map(T).filter(Boolean);
  ua(85, 'FLS-EX-LP', 'Lucrarea propusă nu corespunde exploatabilității (avertisment)', (a) => {
    const L = lps(a); if (!L.length) return [];
    if (fls(a) === 11 && N(a.ex) === 1 && L.some((x) => ['40', '41', '44', '45', '47', '55'].includes(x))) return ['lp1'];
    if (fls(a) === 11 && N(a.ex) === 2 && L.some((x) => !coduri('45-48,54,57,59').has(x))) return ['lp1'];
    if (fIn('11,21')(a) && N(a.ex) === 3 && L.some((x) => !coduri('40-42,45-48,54,57,59').has(x))) return ['lp1'];
    return [];
  }, true);
  ua(86, 'FLS-LX', 'Lucrarea executată nu corespunde folosinței (avertisment)', (a) => {
    const L = [a.lx1, a.lx2].map((v) => T(v).slice(0, 2)).filter(Boolean); if (!L.length) return [];
    const ok = fIn('12')(a) ? coduri('S5-S7,P5-P7,R1,R4,R5,J5,Z5,52-55,57') : fIn('13')(a) ? coduri('S9,P9,R2,R3,R9,CJ,CZ,CS,AC')
      : fIn('14,23')(a) ? coduri('R9,52,53,AC') : fIn('15,16,24,25')(a) ? coduri('53,55') : null;
    return daca(ok && L.some((x) => !ok.has(x)), 'lx1');
  }, true);
  ua(87, 'FLS-LP', 'Lucrarea propusă nu corespunde folosinței (avertisment)', (a) => {
    const L = lps(a); if (!L.length) return [];
    const ok = fIn('12,13')(a) ? coduri('40,52-54,56-59') : fIn('14-16,23-25')(a) ? coduri('52,53,55') : fIn('22')(a) ? coduri('40,54,56-59') : null;
    return daca(ok && L.some((x) => !ok.has(x)), 'lp1');
  }, true);
  ua(88, 'RLF-INC', 'RLF=30-33 => INC>5', (a) => daca(interv('30-33')(a.rlf) && N(a.inc) <= 5, 'inc'));
  ua(89, 'INC-EXP', 'INC<=5 => EXP necompletat', (a) => daca(N(a.inc) <= 5 && plin(a.exp), 'exp'));
  ua(90, 'INC>50', 'Înclinare peste 50 de grade (avertisment)', (a) => daca(N(a.inc) > 50, 'inc'), true);
  el(91, 'INV-VOL', 'INV=2-6 => VOL=5-999 (SUP≠G)', (e, a) => daca(interv('2-6')(a.inv) && T(a.sup) !== 'G' && !interv('5-999')(e.vol), 'vol'));
  ua(92, 'TP-FLR', 'Tipul de pădure (TP) și flora (FLR) necorelate (avertisment)', (a) => {
    if (gol(a.tp) || gol(a.flr)) return [];
    const x1 = S(a.tp).trim().padStart(4, '0')[0], y1 = +S(a.flr).trim()[0];
    const ok = { 1: [1, 2, 3], 2: [2, 3], 4: [3, 4], 5: [4, 5, 6, 7], 6: [5, 7, 8], 7: [7, 8, 9] }[x1];
    return daca(ok && !ok.includes(y1), 'flr');
  }, true);
  ua(93, 'CRT-CLP', 'Caracterul tipului de pădure (CRT) și clasa de producție (CLP) necorelate', (a) => {
    const c = T(a.crti), p = N(a.clp); if (!c || gol(a.clp)) return [];
    if ('169'.includes(c) && c.length === 1) return daca(![1, 2].includes(p), 'clp');
    if (['2', '7', 'A'].includes(c)) return daca(p !== 3, 'clp');
    if (c === '4') return daca([1, 2].includes(p), 'clp');
    if (['3', '8', 'B'].includes(c)) return daca(![4, 5].includes(p), 'clp');
    return [];
  });
  ua(94, 'CRT-TA', 'CRT=C => TA<=20', (a) => daca(T(a.crti) === 'C' && N(a.ta) > 20, 'ta'));
  ua(95, 'STR-TA-M', 'STR=1 și TA>20 => M=1 la specia pentru care se calculează înălțimea superioară', (a, c) => daca(N(a.str) === 1 && N(a.ta) > 20 && c.els.length > 0 && !c.els.some((e) => N(e.m) === 1), 'm'));
  ua(96, 'STR-NRS-TA', 'STR=4 și NRS=2-8 => TA>=100', (a, c) => daca(N(a.str) === 4 && c.els.length >= 2 && c.els.length <= 8 && N(a.ta) < 100, 'ta'));
  ua(97, 'STR-NRS-VRT', 'STR=1 => VRTmax-VRTmin<=5; STR=2 => VRTmax-VRTmin<=30 (NRS=2-8)', (a, c) => {
    const n = c.els.length; if (n < 2 || n > 8) return [];
    const v = c.els.map((e) => N(e.vrt)), d = Math.max(...v) - Math.min(...v);
    return daca((N(a.str) === 1 && d > 5) || (N(a.str) === 2 && d > 30), 'str');
  });
  ua(98, 'STR-M-ELS', 'STR=4 => M=1 pentru câte un element din FA, MO, BR (înălțimea indicatoare)', (a, c) => {
    if (N(a.str) !== 4) return [];
    return daca(['FA', 'MO', 'BR'].some((sp) => { const x = c.els.filter((e) => T(e.elm) === sp); return x.length && !x.some((e) => N(e.m) === 1); }), 'm');
  }, true);   // avertisment: AS2007 a acceptat pe 5004 UA cu STR=4 fără M=1
  ua(99, 'CPmin-CLP-CPmax', 'CLP trebuie să fie între CP minim și CP maxim al elementelor', (a, c) => {
    if (gol(a.clp) || !c.els.length) return []; const p = c.els.map((e) => N(e.cp)).filter((x) => x > 0); if (!p.length) return [];
    return daca(N(a.clp) < Math.min(...p) || N(a.clp) > Math.max(...p), 'clp');
  });
  ua(100, 'VRTmin-TA-VRTmax', 'TA trebuie să fie între VRT minim și VRT maxim al elementelor', (a, c) => {
    if (gol(a.ta) || !c.els.length) return []; const v = c.els.map((e) => N(e.vrt)).filter((x) => x > 0); if (!v.length) return [];
    return daca(N(a.ta) < Math.min(...v) || N(a.ta) > Math.max(...v), 'ta');
  });
  ua(101, 'REG-SUP-ELS-PRP', 'REG=5 și SUP≠U => proporția de SC > 4', (a, c) => daca(N(a.reg) === 5 && T(a.sup) !== 'U' && spDin(c.els, 'SC') <= 4, 'reg'));
  ua(102, 'REG-EX-LP-PRM-NIN-NID', 'REG=1,2,4, EX=1 și LP=S0,P0,R0,J0,Z0 => PRM>10, NIN≠0, NID necompletat', (a) => {
    if (!interv('1,2,4')(a.reg) || N(a.ex) !== 1 || !lps(a).some((x) => ['S0', 'P0', 'R0', 'J0', 'Z0'].includes(x))) return [];
    return [...daca(N(a.prm) <= 10, 'prm'), ...daca(gol(a.nin), 'nin'), ...daca(plin(a.nid), 'nid')];
  });
  ua(103, 'REG-ELS-PRP', 'REG=7 <=> proporția de PLX, PLY, PLZ > 4', (a, c) => {
    const pl = ['PLX', 'PLY', 'PLZ'].reduce((x, sp) => x + spDin(c.els, sp), 0);
    return daca((N(a.reg) === 7) !== (pl > 4) && padure(a), 'reg');
  });
  el(104, 'REG-VRT-ELS', 'REG=5 => VRT<60 la SC; REG=6,7 => VRT<40 la PLX, PLY, PLZ', (e, a) => {
    const sp = T(e.elm), r = N(a.reg);
    return daca((r === 5 && sp === 'SC' && N(e.vrt) >= 60) || ([6, 7].includes(r) && ['PLX', 'PLY', 'PLZ'].includes(sp) && N(e.vrt) >= 40), 'vrt');
  });
  el(105, 'EX-CAL', 'EX=1 => CAL=10-99', (e, a) => daca(N(a.ex) === 1 && !interv('10-99')(e.cal), 'cal'));
  ua(106, 'PRM-NIN-SUP', 'PRM completat => NIN completat (SUP≠G)', (a) => daca(plin(a.prm) && gol(a.nin) && T(a.sup) !== 'G', 'nin'));
  ua(107, 'NIN-NID', 'NIN >= NID', (a) => daca(N(a.nin) < N(a.nid), 'nid'));
  const LP_TAIERI = coduri('S1-S9,P1-P9,R1-R9,GD,G5,JD,J5,TG,T5,TC,CJ,CZ,CS,Z5,CG');
  ua(108, 'LP1-PEX', 'LP1 = tăiere de regenerare => PEX completat; LP=40-42, 51, 59 => PEX necompletat', (a, c) => {
    if (!c.els.length) return [];
    if (LP_TAIERI.has(T(a.lp1))) return daca(!c.els.some((e) => plin(e.pex1)), 'pex1');
    const r = []; [['lp1', 'pex1'], ['lp2', 'pex2'], ['lp3', 'pex3']].forEach(([l, p]) => { if (['40', '41', '42', '51', '59'].includes(T(a[l])) && c.els.some((e) => plin(e[p]))) r.push(p); });
    return r;
  });
  const kam = (c) => c.els.filter((e) => plin(e.ams)).length;
  ua(109, 'NRS-KAM-PMX', 'Numărul de amestecuri (AMS) nu corespunde numărului de elemente și proporției maxime', (a, c) => {
    const n = c.els.length; if (!n) return []; const pmx = Math.max(...c.els.map((e) => N(e.prp))), k = kam(c);
    if (n === 1) return daca(k !== 0, 'ams');
    if (n === 2 && pmx === 5) return daca(k !== 2, 'ams');
    if (pmx > 4) return daca(k !== n - 1, 'ams');
    return [];
  }, true);   // avertisment: AS2007 a acceptat pe 5004 o UA cu NRS=2, PMX=9, KAM=0
  ua(110, 'NRS-PMX=KAM', 'NRS>2 și PMX<5 => KAM=NRS (avertisment)', (a, c) => {
    const n = c.els.length; if (n <= 2) return []; const pmx = Math.max(...c.els.map((e) => N(e.prp)));
    return daca(pmx < 5 && kam(c) !== n, 'ams');
  }, true);
  ua(111, 'ELS-TEL', 'ȚEL poate fi completat la cel mult 2 specii, la un singur element din specie', (a, c) => {
    const t = c.els.filter((e) => plin(e.tel)), sp = t.map((e) => T(e.elm));
    return daca(new Set(sp).size > 2 || new Set(sp).size !== sp.length, 'tel');
  });
  const provOk = (p, c) => ['NEC', 'IMP'].includes(p) || (c.ecoPROV ? c.ecoPROV.has(p) : /^[A-Z]\d{3}-?\d{1,2}$/.test(p));
  el(112, 'ELS-PROV', 'ELS=SC => PROV=NEC, IMP sau valori din schema eco-tipologică', (e, a, c) => daca(T(e.elm) === 'SC' && !provOk(T(e.prov), c), 'prov'));
  el(113, 'MRG-PROV', 'MRG=1,5-8 și ELS≠SC => PROV=RN; MRG=2,3,4 => PROV=NEC, IMP sau valori din schema eco-tipologică', (e, a, c) => {
    if (T(e.elm) === 'SC') return [];
    if (interv('1,5-8')(e.mrg)) return daca(T(e.prov) !== 'RN', 'prov');
    if (interv('2-4')(e.mrg)) return daca(T(e.prov) === 'RN' || (plin(e.prov) && !provOk(T(e.prov), c)), 'prov');
    return [];
  });
  ua(114, 'SUMA PRP', 'Suma proporțiilor (PRP) tuturor elementelor ≠ 10', (a, c) => daca(c.els.length > 0 && c.els.reduce((x, e) => x + N(e.prp), 0) !== 10, 'prp'));
  el(115, 'PRP-AMS', 'PRP>5 => AMS necompletat', (e) => daca(N(e.prp) > 5 && plin(e.ams), 'ams'));   // la PRP=5 AS2007 acceptă AMS (cf. regula 109: NRS=2, PMX=5 => KAM=2)
  el(116, 'HM-DM', 'HM<1 => DM necompletat', (e) => daca(N(e.hm) < 1 && plin(e.dm), 'dm'));   // HM=1 cu DM=2 acceptat de AS2007 pe 5004
  ua(117, 'DEC1,2,3', 'DEC1, DEC2, DEC3 - valori admise: 0-9', (a) => ['dec1', 'dec2', 'dec3'].filter((k) => !interv('0-9')(a[k])));
  ua(118, 'GF', 'GRUPA FUNCȚIONALĂ - valori admise: 1, 2', (a) => daca(plin(a.gf) && !interv('1,2')(a.gf), 'gf'));
  ua(119, 'FLS-SUP-REG-TA-TE-LP1', 'Lucrarea propusă LP1 nu corespunde (FLS=11, SUP≠G, TE-TA)', (a) => {
    if (fls(a) !== 11 || T(a.sup) === 'G' || gol(a.te)) return []; const d = N(a.te) - N(a.ta), lp = T(a.lp1);
    if (interv('1,2')(a.reg) && d < 10) return daca(!(/^[SPR][0-9]$/.test(lp) || ['CJ', 'CZ', 'CS', 'Z5', 'CG', 'Z0'].includes(lp)), 'lp1');
    if (N(a.reg) === 4 && d < 20) return daca(!['JD', 'J5', 'J0'].includes(lp), 'lp1');
    return [];
  });
  ua(120, 'POL-FCT', 'POL2=1 => FCT=3I; POL2=2,3,4 => FCT=3H', (a) => {
    const p = N(a.pol2); if (!p) return []; const f = [a.fct1, a.fct2, a.fct3].map(T), cere = p === 1 ? '3I' : '3H';
    return daca(!f.includes(cere), 'fct1');
  });
  ua(121, 'ELS-LP-DEC', 'LP1=TC și DEC1≠0 => proporția de SC > 4', (a, c) => daca(T(a.lp1) === 'TC' && N(a.dec1) !== 0 && spDin(c.els, 'SC') <= 4 && c.els.some((e) => T(e.elm) === 'SC'), 'dec1'));
  ua(122, 'EX-PRM', 'EX=1 și PRM=0', (a) => daca(N(a.ex) === 1 && gol(a.prm) && padure(a) && fls(a) !== 11, 'prm'));
  ua(123, 'FLS-SUP-REG-TA-TE-LP', 'FLS=11, SUP≠G, REG=1,2, LP1≠S0,P0,R0 și 9<TE-TA<20 (avertisment)', (a) => {
    if (fls(a) !== 11 || T(a.sup) === 'G' || !interv('1,2')(a.reg) || gol(a.te)) return []; const d = N(a.te) - N(a.ta);
    return daca(d > 9 && d < 20 && !['S0', 'P0', 'R0'].includes(T(a.lp1)), 'lp1');
  }, true);
  ua(124, 'SUP-LP', 'SUP≠G => LP≠TG (avertisment)', (a) => daca(T(a.sup) !== 'G' && lps(a).includes('TG'), 'lp1'), true);
  ua(125, 'VRT-HM', 'VRT, HM necorelate (nu se verifică încă)', () => []);
  ua(126, 'HM-CP', 'HM, CP necorelate (avertisment; nu se verifică încă)', () => [], true);
  ua(127, 'FLS-TS-TP-SOL', 'FLS>30 => TS, TP, SOL nu trebuie completate', (a) => (fls(a) > 30 ? ['ts', 'tp', 'sol'].filter((k) => plin(a[k])) : []));
  ua(128, 'SUP-EX-PRM', 'SUP=X,Y,Z,W și EX=1 => PRM=5, 10 sau necompletat; EX=2 => PRM=10 sau necompletat', (a) => {
    if (!['X', 'Y', 'Z', 'W'].includes(T(a.sup))) return [];
    if (N(a.ex) === 1) return daca(!gol(a.prm) && ![5, 10].includes(N(a.prm)), 'prm');
    if (N(a.ex) === 2) return daca(!gol(a.prm) && N(a.prm) !== 10, 'prm');
    return [];
  });

  const REGULI = R.map(({ nr, cod, mesaj, avertisment }) => ({ nr, cod, mesaj, avertisment }));
  const cheie = (r) => (+r.up || 0) + '|' + (+r.ua1 || 0) + '|' + S(r.ua2);

  function valideaza(A, Sx, structura, up, eco) {
    const elems = new Map(); Sx.forEach((e) => { const k = cheie(e); if (!elems.has(k)) elems.set(k, []); elems.get(k).push(e); });
    const ecoOk = eco && eco.length ? eco : null;
    const ecoPROV = ecoOk ? new Set(ecoOk.map((r) => T(r.prov)).filter(Boolean)) : null;
    const out = [];
    A.filter((a) => up === undefined || N(a.up) === N(up)).forEach((a) => {
      const u = structura && structura.ups ? structura.ups.find((x) => x.up === N(a.up)) : null;
      const c = { els: elems.get(cheie(a)) || [], sups: u ? new Set(u.sups.map((s) => T(s.sup))) : (structura ? new Set() : null), eco: ecoOk, ecoPROV };   // UP absent din structură: niciun SUP nu e în „totalul de control”
      const loc = { up: N(a.up), ua1: a.ua1, ua2: a.ua2 };
      R.forEach((r) => {
        const pune = (camp, elm) => out.push({ nr: r.nr, cod: r.cod, mesaj: r.mesaj, ...loc, ...(elm ? { elm } : {}), camp, ...(r.avertisment ? { avertisment: true } : {}) });
        if (r.ua) r.ua(a, c).forEach((camp) => pune(camp));
        else c.els.forEach((e) => r.el(e, a, c).forEach((camp) => pune(camp, T(e.elm))));
      });
    });
    return out;
  }
  function stareUP(erori, up) { return erori.some((e) => !e.avertisment && N(e.up) === N(up)) ? 'cu erori' : 'corect'; }

  // ---------- cheia PEX (PEX.rtf) ----------
  const CHEI_PEX_VALIDE = new Set([
    ...['01-05', '11-17', '21-23', '34-36', '41-43', '51-55', '61-63', '71-75', '81-85', '97-99'].flatMap((x) => { const [a, b] = x.split('-').map(Number); return Array.from({ length: b - a + 1 }, (_, i) => String(a + i).padStart(2, '0') + ' 0'); }),
    '91 1', '91 2', '92 1', '92 2', '93 1', '93 2', '94 1', '94 2', '95 0', '96 1', '96 2', 'DU 0', 'PI 0', 'PLX0', 'PLY0', 'PLZ0', 'SA 0', 'SC 0']);
  function cheiePEX(tp, elmMax, mrgMax) {
    const t = S(tp).trim().padStart(4, '0'), e = T(elmMax), m = N(mrgMax);
    let c12 = t.slice(0, 2), c3 = ' ', c4 = '0';
    const n = +c12;
    if (n > 90 && n < 97) c4 = [3, 4, 5].includes(m) ? '1' : '2';                                    // 1
    if (c12 === '95') c4 = '0';                                                                     // 2
    if ((c4 === '1' || c4 === '2') && ['PLX', 'PLZ', 'SC', 'SA', 'ULC', 'PLY', 'TE', 'TEM', 'TEP', 'DU', 'PI', 'PIN'].includes(e)) c4 = '0'; // 3
    if (e === 'SA') c12 = [3, 4, 5].includes(m) ? 'SA' : '95';                                     // 4
    if (e === 'PI' || e === 'PIN') c12 = 'PI';                                                      // 5
    if (['PLX', 'PLY', 'PLZ'].includes(e)) { c12 = e.slice(0, 2); c3 = e[2]; }                     // 6
    if (['PLA', 'PLC', 'PLN'].includes(e)) { c12 = '91'; c4 = [3, 4, 5].includes(m) ? '1' : '2'; } // 7
    if (['TEM', 'TEP', 'TE'].includes(e)) c12 = '02';                                               // 8
    if (['SC', 'DU'].includes(e)) { c12 = e.slice(0, 2); c3 = e[2] || ' '; }                        // 9
    return c12 + c3 + c4;
  }

  return { REGULI, valideaza, stareUP, cheiePEX, CHEI_PEX_VALIDE };
});
