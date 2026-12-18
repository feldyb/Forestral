/*
 * as2007-pdf.js - listele AS2007 in PDF dupa machetele originale (rapoartele FRX din as2007.exe, as2007_machete.json).
 *   evalueaza(expr, vars)                       evaluator mic de expresii FoxPro (print-when, campuri)
 *   randeaza(doc, macheta, inregistrari, opt)   deseneaza benzile in jsPDF (unitati FRX: 1/10000 inch)
 *     inregistrari: [{banda: 0|3|4|5|8, grup: indexul benzii de grup (pentru 3 si 5), v: {variabile}}]
 *     opt: {glob: {variabile pe pagina}, nouaPagina: fn(doc)}
 *   paginaPeisaj(macheta)
 * Browser: window.AS2007PDF. Node: require('./as2007-pdf.js').
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.AS2007PDF = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ---------- evaluator FoxPro ----------
  function tokeni(s) {
    const t = []; let i = 0;
    while (i < s.length) {
      const c = s[i];
      if (/\s/.test(c)) { i++; continue; }
      if (c === "'" || c === '"') { const j = s.indexOf(c, i + 1); if (j < 0) throw new Error('șir neînchis'); t.push({ k: 's', v: s.slice(i + 1, j) }); i = j + 1; continue; }
      if (c === '[') { const j = s.indexOf(']', i + 1); if (j < 0) throw new Error('șir neînchis'); t.push({ k: 's', v: s.slice(i + 1, j) }); i = j + 1; continue; }
      const m = s.slice(i).match(/^(\.t\.|\.f\.|\.and\.|\.or\.|\.not\.)/i);
      if (m) { const w = m[1].toLowerCase(); t.push(w === '.t.' || w === '.f.' ? { k: 'n', v: w === '.t.' } : { k: 'o', v: w.replace(/\./g, '') }); i += m[1].length; continue; }
      const n = s.slice(i).match(/^\d+(\.\d+)?|^\.\d+/);
      if (n) { t.push({ k: 'n', v: parseFloat(n[0]) }); i += n[0].length; continue; }
      const id = s.slice(i).match(/^[A-Za-z_][A-Za-z0-9_]*(\.[A-Za-z_][A-Za-z0-9_]*)?/);
      if (id) { const w = id[0].toLowerCase(); t.push(['and', 'or', 'not'].includes(w) ? { k: 'o', v: w } : { k: 'i', v: w }); i += id[0].length; continue; }
      const op = s.slice(i).match(/^(<>|!=|<=|>=|==|[=#<>+\-*/$(),!^%])/);
      if (op) { t.push({ k: 'o', v: op[1] === '!=' ? '#' : op[1] === '<>' ? '#' : op[1] === '==' ? '=' : op[1] === '!' ? 'not' : op[1] }); i += op[1].length; continue; }
      throw new Error('caracter neașteptat ' + c);
    }
    return t;
  }
  const PREC = { or: 1, and: 2, '=': 4, '#': 4, '<': 4, '>': 4, '<=': 4, '>=': 4, $: 4, '+': 5, '-': 5, '*': 6, '/': 6, '%': 6, '^': 7 };
  const num = (x) => (typeof x === 'number' ? x : typeof x === 'boolean' ? +x : parseFloat(x) || 0);
  const str = (x) => (x === undefined || x === null ? '' : String(x));
  const egal = (a, b) => {
    if (typeof a === 'string' || typeof b === 'string') { const x = str(a).replace(/\s+$/, ''), y = str(b).replace(/\s+$/, ''); return x === y; }   // SET EXACT OFF ~ comparatie fara spatii la coada
    return num(a) === num(b);
  };
  function binar(o, a, b) {
    switch (o) {
      case 'or': return !!a || !!b; case 'and': return !!a && !!b;
      case '=': return egal(a, b); case '#': return !egal(a, b);
      case '<': return typeof a === 'string' ? a < str(b) : num(a) < num(b); case '>': return typeof a === 'string' ? a > str(b) : num(a) > num(b);
      case '<=': return typeof a === 'string' ? a <= str(b) : num(a) <= num(b); case '>=': return typeof a === 'string' ? a >= str(b) : num(a) >= num(b);
      case '$': return str(b).includes(str(a));
      case '+': return typeof a === 'string' || typeof b === 'string' ? str(a) + str(b) : num(a) + num(b);
      case '-': return num(a) - num(b); case '*': return num(a) * num(b); case '/': return num(b) === 0 ? 0 : num(a) / num(b);
      case '%': return num(a) % num(b); case '^': return Math.pow(num(a), num(b));
    }
    return '';
  }
  const rnd = (x, n) => { const f = Math.pow(10, n || 0); return Math.round((num(x) + (num(x) >= 0 ? 1e-9 : -1e-9)) * f) / f; };
  const FUNCTII = {
    iif: (c, a, b) => (c ? a : b),
    round: (x, n) => rnd(x, n),
    int: (x) => Math.trunc(num(x)),
    abs: (x) => Math.abs(num(x)),
    str: (x, l, d) => { const s = num(x).toFixed(d || 0); const L = l === undefined ? 10 : l; return s.length > L ? '*'.repeat(L) : s.padStart(L); },
    val: (s) => parseFloat(str(s)) || 0,
    substr: (s, a, l) => str(s).substr(num(a) - 1, l === undefined ? undefined : num(l)),
    left: (s, l) => str(s).slice(0, num(l)), right: (s, l) => str(s).slice(-num(l)),
    allt: (s) => str(s).trim(), alltrim: (s) => str(s).trim(), trim: (s) => str(s).replace(/\s+$/, ''), rtrim: (s) => str(s).replace(/\s+$/, ''), ltrim: (s) => str(s).replace(/^\s+/, ''),
    space: (n) => ' '.repeat(Math.max(0, num(n))), upper: (s) => str(s).toUpperCase(), lower: (s) => str(s).toLowerCase(),
    len: (s) => str(s).length, empty: (x) => (typeof x === 'number' ? x === 0 : str(x).trim() === ''),
    max: (...a) => Math.max(...a.map(num)), min: (...a) => Math.min(...a.map(num)),
    transform: (x) => str(x), dtoc: (x) => str(x)
  };
  function valoare(id, vars) {
    if (id in vars) return vars[id];
    const k = id.includes('.') ? id.split('.')[1] : id;
    if (k in vars) return vars[k];
    return '';
  }
  function parse(t, vars) {
    let i = 0;
    const urm = () => t[i], ia = () => t[i++];
    function primar() {
      const x = ia(); if (!x) throw new Error('sfârșit neașteptat');
      if (x.k === 'n' || x.k === 's') return x.v;
      if (x.k === 'o' && x.v === '(') { const v = expr(0); if (!urm() || urm().v !== ')') throw new Error(')'); ia(); return v; }
      if (x.k === 'o' && x.v === '-') return -num(primar());
      if (x.k === 'o' && x.v === '+') return num(primar());
      if (x.k === 'o' && x.v === 'not') return !expr(3);
      if (x.k === 'i') {
        if (urm() && urm().k === 'o' && urm().v === '(') {
          ia(); const a = [];
          if (!(urm() && urm().v === ')')) { a.push(expr(0)); while (urm() && urm().v === ',') { ia(); a.push(expr(0)); } }
          if (!urm() || urm().v !== ')') throw new Error(')'); ia();
          const f = FUNCTII[x.v]; if (!f) return ''; return f(...a);
        }
        return valoare(x.v, vars);
      }
      throw new Error('neașteptat ' + x.v);
    }
    function expr(min) {
      let a = primar();
      while (urm() && urm().k === 'o' && PREC[urm().v] !== undefined && PREC[urm().v] > min) { const o = ia().v; const b = expr(PREC[o]); a = binar(o, a, b); }
      return a;
    }
    const v = expr(0); if (i < t.length) throw new Error('rest');
    return v;
  }
  function evalueaza(e, vars) {
    const s = str(e).trim(); if (!s) return '';
    const v = {}; Object.keys(vars || {}).forEach((k) => { v[k.toLowerCase()] = vars[k]; });
    try { return parse(tokeni(s), v); } catch (err) { return ''; }
  }

  // ---------- desenare ----------
  const U = 10000, BARA = 2083;
  function benzi(mac) {
    let y = 0; const g = { 3: 0, 5: 0 };
    return mac.ob.filter((o) => o.t === 9).map((b) => {
      const z = { c: b.c, e: b.e || '', y0: y, ht: b.ht, pb: !!b.pb, idx: g[b.c] !== undefined ? g[b.c]++ : 0 }; y += b.ht + BARA; return z;
    });
  }
  function obiecte(mac) {
    const bz = benzi(mac);
    const banda = (o) => { let r = bz[0]; bz.forEach((b) => { if (o.v >= b.y0 - 300) r = b; }); return r; };
    const pe = new Map(bz.map((b) => [b, []]));
    mac.ob.filter((o) => o.t !== 9).forEach((o) => pe.get(banda(o)).push(o));
    return { bz, pe };
  }
  function paginaPeisaj(mac) { return Math.max(...mac.ob.filter((o) => o.t !== 9).map((o) => o.h + o.w)) > 85000; }

  function format(x, pic) {
    if (typeof x === 'boolean') return x ? '.T.' : '.F.';
    const p = str(pic);
    if (typeof x === 'number') {
      if (x === 0 && /@Z/i.test(p)) return '';
      const m = p.match(/[9#]+\.([9#]+)/); if (m) return x.toFixed(m[1].length);
      return Number.isInteger(x) ? String(x) : String(rnd(x, 4));
    }
    const s = str(x); if (/@Z/i.test(p) && /^\s*-?0*(\.0*)?\s*$/.test(s) && s.trim() !== '') return '';
    return s;
  }

  function randeaza(doc, mac, inregistrari, opt) {
    opt = opt || {};
    const { bz, pe } = obiecte(mac);
    const glob = opt.glob || {};
    const K = doc.internal.scaleFactor || 1, IN = 72 / K;            // documentul poate fi în pt sau mm: IN = unități de document pe inch
    const H = doc.internal.pageSize.getHeight() / IN * U;            // în unități FRX
    // sfârșitul zonei tipăribile: ~1 pt de la marginea foii, minus subsolul de pagină (calibrat pe PDF-urile AS2007 ale ocolului 5004)
    const limita = H - (doc.internal.pageSize.getWidth() > doc.internal.pageSize.getHeight() ? +(globalThis.__JOS_L || 1) : +(globalThis.__JOS_P || 1)) / 72 * U;
    const B = (c, idx) => bz.find((b) => b.c === c && (idx === undefined || b.idx === idx));
    const scrie = (o, s, x, yy, w) => {
      const ty = yy + (o.s || 8) * 0.95 / K;
      if (o.o === 1) doc.text(s.replace(/\s+$/, ''), x + w, ty, { align: 'right' });
      else if (o.o === 2) doc.text(s.trim(), x + w / 2, ty, { align: 'center' });
      else doc.text(s.replace(/\s+$/, ''), x, ty);
    };
    let pag = 0, y = 0; let repetat = new Map();
    const valoare = (o, v) => {
      const k = o.e.toLowerCase();                                   // adaptorul poate da direct valoarea unei expresii
      let val = o.t === 8 && Object.prototype.hasOwnProperty.call(v, k) ? v[k] : evalueaza(o.e, v);
      if (o.t === 8 && typeof val === 'number' && val === 0) val = '';   // AS2007 lasă goale câmpurile zero
      return o.t === 5 ? str(val).replace(/\r/g, '') : format(val, o.pic);
    };
    const ascuns = (o, v) => (v.__ascunde && v.__ascunde.includes(o.e)) || (o.pw && !evalueaza(o.pw, v));
    // „Remove line if blank”: un rând al benzii în care toate obiectele sunt câmpuri goale (marcate rb) dispare, cele de sub el urcă
    const asezare = (b, v) => {
      const ob = pe.get(b), rand = []; let r = null;
      [...ob].sort((p, q) => p.v - q.v).forEach((o) => { if (!r || o.v - r.v0 >= 500) { r = { v0: o.v, ob: [] }; rand.push(r); } r.ob.push(o); });
      const mut = new Map(); let sc = 0;
      rand.forEach((rd, i) => {
        const tx = rd.ob.filter((o) => o.t === 5 || o.t === 8);       // liniile și chenarele nu decid (rândul doar cu linii rămâne)
        const gol = tx.length > 0 && tx.every((o) => o.rb && (ascuns(o, v) || (o.t === 8 && !valoare(o, v).trim())));   // marcat „remove line if blank” și netipărit (print when) sau gol
        if (gol) sc += (i + 1 < rand.length ? rand[i + 1].v0 : b.y0 + b.ht) - rd.v0;
        else rd.ob.forEach((o) => mut.set(o, sc));
      });
      return { mut, ht: Math.max(0, b.ht - sc) };
    };
    const deseneaza = (b, vars, as) => {
      const v = Object.assign({}, glob, vars || {}, { _pageno: pag });
      as = as || asezare(b, v);
      pe.get(b).forEach((o) => {
        if (v.__ascunde && v.__ascunde.includes(o.e)) return;           // obiect pe care AS2007 nu îl tipărește (stabilit pe listă)
        if (o.pw && !evalueaza(o.pw, v)) { if (o.sv) repetat.set(o, null); return; }   // netipărit: următoarea valoare nu mai e „repetată”
        if (!as.mut.has(o)) return;                                    // pe un rând eliminat
        const X0 = o.h / U * IN, yy = (y + o.v - as.mut.get(o) - b.y0) / U * IN, w = o.w / U * IN, h = o.ht / U * IN; const x = X0;
        if (o.t === 6 || o.t === 7) {
          doc.setLineWidth((o.p >= 2 ? 1.1 : o.p === 1 ? 0.6 : 0.3) / K);
          if (o.t === 7) doc.rect(x, yy, w, h); else if (w >= h) doc.line(x, yy + h / 2, x + w, yy + h / 2); else doc.line(x + w / 2, yy, x + w / 2, yy + h);
          return;
        }
        const s = valoare(o, v);
        if (o.sv && o.t === 8) { const ant = repetat.get(o); repetat.set(o, s); if (ant === s && s !== '') return; }   // „nu repeta valoarea”: față de înregistrarea anterioară, inclusiv goală
        if (s === '' || !s.trim()) return;
        doc.setFont('times', o.b ? 'bold' : 'normal'); doc.setFontSize(o.s || 8);
        if (o.t === 8 && !(v.__netaiat && v.__netaiat.includes(o.e))) { let c = s.replace(/\s+$/, ''); while (c.length > 1 && doc.getTextWidth(c.trim()) > w + 0.2 / K) c = c.slice(0, -1); if (c !== s.replace(/\s+$/, '')) return scrie(o, c, x, yy, w); }   // FoxPro taie textul la lățimea câmpului
        scrie(o, s, x, yy, w);
      });
      y += as.ht;
    };
    const subsolB = B(7), antet = B(1);
    const subsol = subsolB;
    const pagina = (vars) => {
      if (pag) { if (subsol && subsol.ht) { y = limita - subsol.ht; deseneaza(subsol, vars); } doc.addPage(); }
      pag++; y = 0; repetat = new Map(); if (antet) deseneaza(antet, vars);
    };
    let ultim = {};
    const titlu = B(0);
    pagina(inregistrari[0] ? inregistrari[0].v : {});
    if (titlu && titlu.ht) deseneaza(titlu, inregistrari[0] ? inregistrari[0].v : {});
    inregistrari.forEach((r) => {
      const b = B(r.banda, r.banda === 3 || r.banda === 5 ? (r.grup || 0) : undefined);
      if ((r.paginaNoua || (b && b.c === 3 && b.pb)) && y > (antet ? antet.ht : 0)) pagina(r.v);   // grup „pe pagină nouă”
      if (!b) return;
      if (r.banda === 3) repetat.forEach((_, o) => { if (o.sg && o.sg - 6 >= (r.grup || 0)) repetat.delete(o); });   // SUPGROUP: la schimbarea grupului valoarea se tipărește din nou
      const as = asezare(b, Object.assign({}, glob, r.v));
      if (y + as.ht > limita - (subsol ? subsol.ht : 0)) pagina(r.v);
      deseneaza(b, r.v); ultim = r.v;
    });
    const sumar = B(8); if (sumar && sumar.ht && !inregistrari.some((r) => r.banda === 8)) { if (y + sumar.ht > limita) pagina(ultim); deseneaza(sumar, ultim); }
    if (subsol && subsol.ht) { y = limita - subsol.ht; deseneaza(subsol, ultim); }
    return pag;
  }

  return { evalueaza, randeaza, paginaPeisaj, benzi, format };
});
