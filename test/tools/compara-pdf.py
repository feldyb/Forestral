# Compară PDF-urile desenate cu originalele AS2007 (cuvintele de pe fiecare pagină): python3 test/tools/compara-pdf.py <dir_desenate>
import sys, os, subprocess, collections, re
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); D = R + '/test/date/5004'; N = sys.argv[1]
PERECHI = {'l011s': '011', 'l026s': '026', 'l030s': '030', 'l041ps': '041', 'l042ps': '042', 'l090ps': '090', 'l1011ps': '1011', 'l101ps': '101',
           'l1021ps': '1021', 'l102ps': '102', 'l131s': '130_1', 'l132ps': '130_2', 'l1401ps': '140_1', 'l140ps': '140', 'l160ps': '160', 'l21ips': '21i'}
def pagini(f):
    t = subprocess.run(['pdftotext', '-layout', f, '-'], capture_output=True, text=True).stdout
    return [collections.Counter(re.findall(r'[^\s:]+', pg)) for pg in t.split('\f') if pg.strip()]
tot_ok = 0
for o, c in PERECHI.items():
    f = os.path.join(N, c + '.pdf')
    if not os.path.exists(f): print(f'{c:7} LIPSĂ'); continue
    a, b = pagini(D + '/' + o + '.pdf'), pagini(f)
    A, B = sum(a, collections.Counter()), sum(b, collections.Counter())
    lipsa, plus = A - B, B - A; n = sum(A.values())
    pe_pagini = sum(1 for i in range(min(len(a), len(b))) if a[i] == b[i])
    ok = not lipsa and not plus and len(a) == len(b) and pe_pagini == len(a); tot_ok += ok
    print(f'{c:7} pagini {len(a)}/{len(b)} la fel {pe_pagini}  cuvinte {n}  lipsă {sum(lipsa.values())}  în plus {sum(plus.values())}' + ('  IDENTIC' if ok else '') +
          ('' if ok else '  ex. lipsă: ' + ' '.join(list(lipsa)[:8]) + ' | plus: ' + ' '.join(list(plus)[:8])))
print('identice', tot_ok, '/', len(PERECHI))
