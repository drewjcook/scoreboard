import * as W from '../src/sleep.js';
import A from 'node:assert';
// a night as Shortcuts writes it: three lists, US dates with the narrow space iOS puts before PM
const N = [['In Bed', 23 * 60 + 30 - 1440, 465], ['Core', -10, 12], ['Deep', 12, 53], ['Core', 53, 110], ['REM', 110, 131], ['Awake', 131, 136], ['Core', 136, 260], ['Deep', 260, 281], ['REM', 281, 330], ['Core', 330, 420], ['REM', 420, 458]];
const M = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
const us = (day, m) => { const d = new Date(Date.UTC(2026, 11, day, 0, m)), h = d.getUTCHours(); return M[d.getUTCMonth()] + ' ' + d.getUTCDate() + ', ' + d.getUTCFullYear() + ' at ' + (h % 12 || 12) + ':' + String(d.getUTCMinutes()).padStart(2, '0') + '\u202f' + (h < 12 ? 'AM' : 'PM'); };
const iso = (day, m) => new Date(Date.UTC(2026, 11, day, 0, m)).toISOString().replace('.000Z', '-06:00');
const lists = (f, days) => { const R = days.flatMap((d) => N.map(([s, a, b]) => [s, f(d, a), f(d, b)])); return [0, 1, 2].map((i) => R.map((r) => r[i]).join('\n')).join('\n') + '\n\nSent from my iPhone'; };
const want = { bed: -10, wake: 458, d: 62, r: 108, c: 293, u: 0, a: 5 };
const check = (o, date) => { const x = o[date]; A(x, 'no ' + date + ' in ' + Object.keys(o)); A.deepEqual({ bed: x.bed, wake: x.wake, ...x.st }, want); };
check(W.nights(lists(us, [21])), '2026-12-21'); check(W.nights(lists(iso, [21])), '2026-12-21');
const three = W.nights(lists(us, [19, 20, 21])); ['19', '20', '21'].forEach((d) => check(three, '2026-12-' + d)); A.equal(Object.keys(three).length, 3);
A.equal(three['2026-12-21'].seg, 'c22d41c57r21a5c124d21r49c90r38');
check(W.nights(N.map(([s, a, b]) => s + ', ' + us(21, a) + ', ' + us(21, b)).join('\n')), '2026-12-21');   // one line each
check(W.nights(lists(us, [21]).replace(/\n/g, '\r\n').replace(/ at /g, ', ')), '2026-12-21');
// across New Year; an afternoon nap is left out; an iPhone's plain "Asleep" underneath doesn't double anything
A(W.nights(lists((d, m) => us(d + 11, m), [21]))['2027-01-01']);
const nap = W.nights(['Core', 'Core', us(21, -10), us(21, 900), us(21, 458), us(21, 1010)].join('\n')); A.equal(nap['2026-12-21'].wake, 458);
const both = N.map(([s, a, b]) => [s, a, b]).concat([['Asleep', -10, 458]]); check(W.nights([0, 1, 2].map((i) => both.map((r) => (i ? us(21, r[i]) : r[0])).join('\n')).join('\n')), '2026-12-21');
A.deepEqual(W.nights('hello\nCore\nDec 20, 2026 at 11:50 PM'), {}); A.deepEqual(W.nights(''), {}); A.deepEqual(W.nights('<b>REM</b> <script>'), {});
console.log('watch ok');
