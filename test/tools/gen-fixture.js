// Genereaza fixture-ul fisa-5004-up4 (prima UA din UP 4 cu >=3 elemente) din codul VECHI (forestral-liste.js inainte de extragere).
// Ruleaza o singura data, inainte de Task 1 Step 5.
const fs = require('fs'), vm = require('vm'), path = require('path'), XLSX = require('xlsx');
const root = path.join(__dirname, '..', '..');
const AS = require(path.join(root, 'as2007.js')); AS.init(require(path.join(root, 'as2007_data.json')));
const AS2007F = require(path.join(root, 'as2007-forestral.js'));
const rd = (f) => XLSX.utils.sheet_to_json(XLSX.readFile(path.join(root, 'test/date/5004', f)).Sheets[XLSX.readFile(path.join(root, 'test/date/5004', f)).SheetNames[0]], { defval: '' });
const lc = (r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k.toLowerCase(), v]));
const A = rd('os5004a.xls').map(lc), S = rd('os5004s.xls').map(lc);
const elsOf = (u) => S.filter((e) => +e.up === +u.up && +e.ua1 === +u.ua1 && String(e.ua2) === String(u.ua2));
const ua = A.find((r) => +r.up === 4 && elsOf(r).length >= 3);
const els = elsOf(ua); console.log('UA', ua.ua1, JSON.stringify(ua.ua2));
const data = {};
['adm','up','ua1','dec1','dec2','dec3','sup','ff','spr','fls','gf','fct1','fct2','fct3','rlf','cnf','exp','inc','alt1','alt2','sol','erz','flr','ts','inv','tp','crti','pol1','pol2','pol3','lit','drm','dst','str','cns','clp','ta','reg','te','ex','urg','prm','nin','nid','lx1','lx2','lp1','lp2','lp3','dc1','dc2','dc3','dc4','sba','so','mr','ds','vs','soc','rs'].forEach((k) => { data[k] = ua[k] === undefined ? '' : String(ua[k]); });
data.ua2 = String(ua.ua2).trim();
els.slice().sort((a, b) => b.prp - a.prp).forEach((e, i) => { data['csp' + (i + 1)] = e.elm; data['cpr' + (i + 1)] = String(e.prp); });
const m = { elm: 'elm', mrg: 'mrg', prov: 'prov', prp: 'prp', spf: 'spf', vrt: 'vrt', ams: 'ams', elg: 'elg', vi: 'vit', tel: 'tel', cal: 'cal', px1: 'pex1', px2: 'pex2', px3: 'pex3', dm: 'dm', hm: 'hm', m: 'm', hsi: 'hsi', cp: 'cp', crs: 'crs' };
els.forEach((e, i) => Object.entries(m).forEach(([k, src]) => { data['e-' + k + (i + 1)] = e[src] === undefined ? '' : String(e[src]); }));
// codul vechi, intr-un context cu window/document minimal
const ctx = { console, localStorage: { getItem: () => null, setItem() {} }, document: { getElementById: () => null, querySelectorAll: () => [] }, AS2007: AS, AS2007F, showToast() {} };
ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(root, 'forestral-liste.js'), 'utf8'), ctx);
const out = ctx.ForestralListe.fisaLaAS(data);
fs.writeFileSync(path.join(root, 'test/fixtures/fisa-5004-up4.json'), JSON.stringify(data, null, 1));
fs.writeFileSync(path.join(root, 'test/fixtures/fisa-5004-up4.as.json'), JSON.stringify(out, null, 1));
console.log('elemente:', els.length, 'S out:', out.s.length);
