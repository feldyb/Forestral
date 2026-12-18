# Extrage machetele rapoartelor (FRX, platforma Windows) din as2007.exe in as2007_machete.json.
# Rulare: python3 test/tools/extrage-machete.py <cale/as2007.exe> [as2007_machete.json]
import re, struct, sys, json
d = open(sys.argv[1], 'rb').read()
iesire = sys.argv[2] if len(sys.argv) > 2 else 'as2007_machete.json'

def dbf_la(s):
    n, hl, rl = struct.unpack('<IHH', d[s+4:s+12]); f = []; o = s + 32; off = 1
    while d[o] != 0x0d:
        f.append((d[o:o+11].split(b'\0')[0].decode('latin1'), chr(d[o+11]), off, d[o+16])); off += d[o+16]; o += 32
    return n, hl, rl, f

def inceputuri():
    r = []
    for m in re.finditer(b'OBJTYPE\x00\x00\x00\x00N', d):
        for s in range(m.start() - 128, m.start() - 31):
            if d[s] in (0x30, 0x31, 0xf5):
                try:
                    n, hl, rl, f = dbf_la(s)
                    if f and f[0][0] == 'PLATFORM' and any(x[0] == 'VPOS' for x in f): r.append(s); break
                except Exception: pass
    return r

def citeste(s):
    n, hl, rl, f = dbf_la(s); sf = s + hl + n * rl; fpt = sf + (1 if d[sf] == 0x1a else 0)
    blk = struct.unpack('>H', d[fpt+6:fpt+8])[0] or 64
    def memo(p):
        if p <= 0: return ''
        o = fpt + p * blk; t, l = struct.unpack('>II', d[o:o+8])
        return d[o+8:o+8+l].decode('cp1250', 'replace') if l < 100000 else ''
    rez = []
    for i in range(n):
        r = d[s+hl+i*rl: s+hl+(i+1)*rl]
        if r[0] == 0x2a: continue
        x = {}
        for nm, t, off, l in f:
            v = r[off:off+l]
            if t == 'M': x[nm] = memo(struct.unpack('<I', v)[0]) if l == 4 else memo(int(v.strip() or 0))
            elif t in 'NF': z = v.decode('latin1').strip(); x[nm] = float(z) if z else 0.0
            elif t == 'L': x[nm] = v in (b'T', b'Y')
            else: x[nm] = v.decode('cp1250', 'replace').rstrip()
        if x.get('PLATFORM', '').strip().upper() == 'WINDOWS': rez.append(x)
    return rez

machete = {}
for s in inceputuri():
    ob = citeste(s)
    titlu = next((o['EXPR'] for o in ob if int(o['OBJTYPE']) == 5 and '(L' in o['EXPR']), '').strip().strip('"')
    if not titlu or titlu in machete: continue
    rap = next((o for o in ob if int(o['OBJTYPE']) == 1), {})
    lista = []
    for o in ob:
        t = int(o['OBJTYPE'])
        if t not in (5, 6, 7, 8, 9): continue
        e = {'t': t, 'v': round(o['VPOS']), 'h': round(o['HPOS']), 'w': round(o['WIDTH']), 'ht': round(o['HEIGHT'])}
        if t == 9: e['c'] = int(o['OBJCODE']); e['e'] = o['EXPR'].strip()
        if t == 9 and o.get('PAGEBREAK'): e['pb'] = 1                            # grupul începe pe pagină nouă
        if t in (5, 8): e.update({'e': o['EXPR'].strip(), 's': o['FONTSIZE'] or 8, 'b': int(o['FONTSTYLE']) & 1, 'o': int(o['OFFSET'])})
        if t == 8 and o['PICTURE'].strip(): e['pic'] = o['PICTURE'].strip().strip('"')
        if t in (6, 7): e['p'] = int(o['PENSIZE'])
        if o.get('SUPEXPR', '').strip(): e['pw'] = o['SUPEXPR'].strip()          # tipărește dacă
        if t == 8 and o.get('NOREPEAT'): e['rb'] = 1                              # „Remove line if blank”
        if o.get('SUPVALCHNG'): e['sv'] = 1                                       # nu repeta valoarea
        if o.get('SUPVALCHNG') and o.get('SUPGROUP'): e['sg'] = int(o['SUPGROUP'])   # ...dar tipărește la schimbarea grupului sg
        lista.append(e)
    machete[titlu] = {'ob': lista}
json.dump(machete, open(iesire, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(machete), 'machete ->', iesire)
