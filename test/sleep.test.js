import * as W from '../src/sleep.js';
import A from 'node:assert';
const nights = (text, zone, now) => W.nights(W.samples(text, zone, now));
// a night as Shortcuts writes it: three lists, US dates with the narrow space iOS puts before PM
const N = [['In Bed', 23 * 60 + 30 - 1440, 465], ['Core', -10, 12], ['Deep', 12, 53], ['Core', 53, 110], ['REM', 110, 131], ['Awake', 131, 136], ['Core', 136, 260], ['Deep', 260, 281], ['REM', 281, 330], ['Core', 330, 420], ['REM', 420, 458]];
const M = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
const us = (day, m) => { const d = new Date(Date.UTC(2026, 11, day, 0, m)), h = d.getUTCHours(); return M[d.getUTCMonth()] + ' ' + d.getUTCDate() + ', ' + d.getUTCFullYear() + ' at ' + (h % 12 || 12) + ':' + String(d.getUTCMinutes()).padStart(2, '0') + '\u202f' + (h < 12 ? 'AM' : 'PM'); };
const iso = (day, m) => new Date(Date.UTC(2026, 11, day, 0, m)).toISOString().replace('.000Z', '-06:00');
const lists = (f, days) => { const R = days.flatMap((d) => N.map(([s, a, b]) => [s, f(d, a), f(d, b)])); return [0, 1, 2].map((i) => R.map((r) => r[i]).join('\n')).join('\n') + '\n\nSent from my iPhone'; };
const want = { bed: -10, wake: 458, d: 62, r: 108, c: 293, u: 0, a: 5 };
const check = (o, date) => { const x = o[date]; A(x, 'no ' + date + ' in ' + Object.keys(o)); A.deepEqual({ bed: x.bed, wake: x.wake, ...x.st }, want); };
check(nights(lists(us, [21])), '2026-12-21'); check(nights(lists(iso, [21])), '2026-12-21');
const three = nights(lists(us, [19, 20, 21])); ['19', '20', '21'].forEach((d) => check(three, '2026-12-' + d)); A.equal(Object.keys(three).length, 3);
A.equal(three['2026-12-21'].seg, 'c22d41c57r21a5c124d21r49c90r38');
check(nights(N.map(([s, a, b]) => s + ', ' + us(21, a) + ', ' + us(21, b)).join('\n')), '2026-12-21');   // one line each
check(nights(lists(us, [21]).replace(/\n/g, '\r\n').replace(/ at /g, ', ')), '2026-12-21');
// across New Year; an afternoon nap is left out; an iPhone's plain "Asleep" underneath doesn't double anything
A(nights(lists((d, m) => us(d + 11, m), [21]))['2027-01-01']);
const nap = nights(['Core', 'Core', us(21, -10), us(21, 900), us(21, 458), us(21, 1010)].join('\n')); A.equal(nap['2026-12-21'].wake, 458);
const both = N.map(([s, a, b]) => [s, a, b]).concat([['Asleep', -10, 458]]); check(nights([0, 1, 2].map((i) => both.map((r) => (i ? us(21, r[i]) : r[0])).join('\n')).join('\n')), '2026-12-21');
A.deepEqual(nights('hello\nCore\nDec 20, 2026 at 11:50 PM'), {}); A.deepEqual(nights(''), {}); A.deepEqual(nights('<b>REM</b> <script>'), {});

// ---- the other ways a shortcut can write the same night
const R = N.map(([s, a, b]) => [s, us(21, a), us(21, b)]), one = (f, zone, now) => check(nights(typeof f === 'string' ? f : R.map(f).join('\n'), zone, now), '2026-12-21');
one(([s, a, b]) => a + ' | ' + b + ' | ' + s); one(([s, a, b]) => 'Stage: ' + s + ' Start: ' + a + ' End: ' + b); one(R.map((r) => r.join(', ')).join(', ')); one(R.map((r) => r.join(' ')).join(' '));   // times first; with labels; all on one line
one(R.map((r) => r.join('\n')).join('\n\n')); one(['Scoreboard sleep', ...R.map((r) => r.join(', ')), '11 samples from Drew\u2019s Apple Watch'].join('\n'));
const say = { REM: 'Asleep (REM)', Core: 'Asleep (Core)', Deep: 'Asleep (Deep)' }, raw = { REM: 'HKCategoryValueSleepAnalysisAsleepREM', Core: 'AsleepCore', Deep: 'asleepDeep', Awake: 'awake', 'In Bed': 'inBed' }, word = { REM: 'REM Sleep', Core: 'Core Sleep', Deep: 'Deep Sleep' };
[say, raw, word].forEach((q) => { one(([s, a, b]) => [q[s] || s, a, b].join(', ')); one([0, 1, 2].map((i) => R.map((r) => (i ? r[i] : q[r[0]] || r[0])).join('\n')).join('\n')); });
one([1, 2, 0].map((i) => R.map((r) => r[i]).join('\n')).join('\n')); one([1, 0, 2].map((i) => R.map((r) => r[i]).join('\n')).join('\n')); one(R.map((r) => r[0]).join(',') + '\n' + R.map((r) => r[1] + '\n' + r[2]).join('\n'));   // lists in another order, or the times in pairs
// other date styles
const at = (m) => new Date(Date.UTC(2026, 11, 21, 0, m)), p2 = (n) => String(n).padStart(2, '0'), as = (f) => one(N.map(([s, a, b]) => [s, f(at(a)), f(at(b))].join(', ')).join('\n'), 'America/Chicago', Date.UTC(2026, 11, 21, 18));
const D = (d) => d.getUTCDate(), h24 = (d) => p2(d.getUTCHours()) + ':' + p2(d.getUTCMinutes()), h12 = (d) => (d.getUTCHours() % 12 || 12) + ':' + p2(d.getUTCMinutes()) + (d.getUTCHours() < 12 ? ' a.m.' : ' p.m.');
as((d) => D(d) + ' Dec 2026 at ' + h24(d)); as((d) => 'Sun, ' + D(d) + ' Dec 2026 ' + h24(d) + ':00 -0600'); as((d) => 'Sunday, December ' + D(d) + ', 2026 at ' + h12(d)); as((d) => 'Dec ' + D(d) + ', ' + h12(d)); as((d) => '12/' + D(d) + '/2026 ' + h24(d) + ':00'); as((d) => D(d) + '/12/2026, ' + h24(d)); as((d) => '2026-12-' + D(d) + ' ' + h24(d)); as((d) => 'Mon Dec ' + D(d) + ' 2026 ' + h24(d) + ':00 GMT-0600 (Central Standard Time)');
as((d) => (D(d) === 21 ? 'Today at ' : 'Yesterday at ') + h12(d)); as((d) => new Date(+d + 216e5).toISOString()); as((d) => new Date(+d + 216e5).toISOString().slice(0, 19).replace('T', ' ') + ' +0000');   // UTC, turned back into Madison's time
A(nights('Core, Dec 31, 11:50 PM, Jan 1, 7:00 AM', 'America/Chicago', Date.UTC(2027, 0, 1, 18))['2027-01-01']);   // no year, over New Year
// JSON: objects whose parts come in any order, lists inside lists, JSON inside a string
const send = async (body, type = 'application/json') => W.plain(new Request('https://x/s/a', { method: 'POST', headers: { 'content-type': type }, body: typeof body === 'string' ? body : JSON.stringify(body) }));
one(await send({ sleep: R.map(([s, a, b]) => ({ end: b, value: s, start: a })) })); one(await send(R.map(([s, a, b]) => ({ endDate: b, startDate: a, stage: s })))); one(await send({ end: R.map((r) => r[2]).join('\n'), sleep: R.map((r) => r[0]).join('\n'), start: R.map((r) => r[1]).join('\n') })); one(await send({ sleep: JSON.stringify(R.map(([s, a, b]) => ({ s, end: b, start: a }))) })); one(await send({ sleep: R.map((r) => r.join(', ')) })); one(await send(R.map((r) => r.join(', ')).join('\n'), 'text/plain'));
// what to say when it didn't work
const why = (t) => W.missing(t, W.samples(t));
A.equal(why(''), 'empty'); A.equal(why('sleep\n\n'), 'empty'); A.equal(why('Core\nREM\nCore'), 'times'); A.equal(why(us(21, 0) + '\n' + us(21, 60)), 'stages'); A.equal(why('Core, ' + us(21, 0) + ', ' + us(21, 60)), 'short'); A.equal(why('7.4 hours'), 'none'); A.equal(why('Scoreboard'), 'none');
A.deepEqual(W.samples('Core\nREM\n' + us(21, 0)), []);
console.log('watch ok');
