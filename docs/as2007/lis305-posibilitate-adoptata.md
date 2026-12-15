# L305 — posibilitatea adoptată (cercetare din as2007.exe, modulul lis305)

Stare: **neconfirmat** — motorul (`as2007.js`) nu a fost schimbat.

## Ce e sigur

- Formularul `prognoza.scx` editează tabelul `t305mic` (coloanele `sup`, `nume`, `valoare`), titlul ferestrei e „Posibilitate adoptata (Actuala amenajare | Dupa 10 ani | Dupa 20 ani | Dupa 30 ani)”, mesajul „Introduceti posibilitatea adoptata”.
- Pentru fiecare SUP și fiecare deceniu `INDJ = 1..4`: `bb2 = 'posca' + STR(INDJ)`; dacă `valoare` > 0 atunci `&bb2 = valoare`, altfel `&bb2 = 0`; apoi `tabsup(14, INDJ) = &bb2`. Rândul 14 al `tabsup` este rândul „P” al listei.
- Rândurile `tabsup`: 5 = V1, 9 = V2, 17 = V3, 10 = V4, 18 = V5, 11 = V6, 12 = Q, 13 = m, 14 = P, 19 = CI, 20 = suprafețe.
- La trecerea la deceniul următor volumele scad cu **10 × POSCA** (posibilitatea adoptată a deceniului), nu cu posibilitatea calculată; la deceniile 3 și 4 se scad sumele cumulate (`POSCA1 + POSCA2`, `POSCA2 + POSCA3`). Valoarea implicită e 0 (nimic de scăzut).
- `as2007.js` (`evolutieClaseVarsta`) scade azi `10 × P` calculat. Pe ocolul 5004, UP 4, P = 0 la toate deceniile, deci cele două variante dau același rezultat și lista se potrivește cu AS2007.

## Ce nu e sigur

Decodificarea expresiilor (tokeni postfix, operatorii x04 = ×, x06 = +, x08 = −, x0c = /, x03 = închidere de paranteză) dă pentru deceniul 2 formule de forma `V2' = V2 + (V3 − V2)/2 − 10·POSCA1`, iar pentru deceniul 3 indici luați din coloana 1. Aceste formule **nu reproduc** lista L305 a ocolului 5004 (ex. V5' ar fi 5844, AS2007 a listat 11689), în timp ce formula actuală din `as2007.js` o reproduce exact. Deci citirea operanzilor sau a indicilor din bytecode e greșită undeva.

## Ce trebuie pentru a închide

O listă 305 scoasă din AS2007 cu posibilitatea adoptată introdusă (nenulă), plus fișele UP-ului și valorile introduse. Cu ea se poate verifica direct dacă scăderea folosește valorile adoptate (cum indică bytecode-ul) și în ce formă.
