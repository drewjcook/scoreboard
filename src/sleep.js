/* Sleep from an Apple Watch. An iPhone Shortcut sends the last few nights from Apple Health as plain text.
   Only times and stage names are taken from it. A night is kept under the day it ended on:
     bed, wake   minutes from that day's midnight (11:50 pm the night before is -10)
     st          minutes in each stage: d deep, r REM, c core, u asleep with no stage, a awake
     seg         the night in order, such as "c22d41c18r12a3" */
const DAY = 1440, MONTHS = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
const dayNum = (y, m, d) => Math.round(Date.UTC(y, m - 1, d) / 864e5);
// the date styles Shortcuts can write: "Dec 20, 2026 at 11:50 PM", "2026-12-20T23:50:00-06:00", "12/20/26, 11:50 PM"
const DATE = /(?:([a-z]{3,9})\.? (\d{1,2}),? (\d{4})|(\d{4})-(\d\d)-(\d\d)|(\d{1,2})\/(\d{1,2})\/(\d{2,4}))(?:,| at|T)* ?(\d{1,2}):(\d\d)(?::\d\d)?(?:\.\d+)? ?([ap])?\.?m?/gi;
const dates = (line) => [...line.matchAll(DATE)].map((m) => {
  const y = +(m[3] || m[4] || m[9]), mo = m[1] ? MONTHS.indexOf(m[1].slice(0, 3).toLowerCase()) + 1 : +(m[5] || m[7]), d = +(m[2] || m[6] || m[8]);
  let h = +m[10]; const half = (m[12] || '').toLowerCase();
  if (half) h = h % 12 + (half === 'p' ? 12 : 0);
  return mo > 0 && mo < 13 && h < 24 ? dayNum(y < 100 ? 2000 + y : y, mo, d) * DAY + h * 60 + +m[11] : null;
}).filter((x) => x !== null);
const stage = (line) => (/\brem\b/i.test(line) ? 'r' : /\bdeep\b/i.test(line) ? 'd' : /\bcore\b/i.test(line) ? 'c' : /\bawake\b/i.test(line) ? 'a' : /\bin ?bed\b/i.test(line) ? 'b' : /\b(asleep|unspecified)\b/i.test(line) ? 'u' : null);

// [[stage, start, end]]: from one line per stretch, or from three lists (stages, starts, ends) one after another
export const samples = (text) => {
  const lines = String(text).replace(/[\u202f\u00a0\u2009]/g, ' ').split(/\r?\n/), rows = [], S = [], D = [];
  lines.forEach((l) => { const s = stage(l), d = dates(l); if (s && d.length > 1) rows.push([s, d[0], d[1]]); if (s && !d.length) S.push(s); if (!s) D.push(...d); });
  const n = S.length, out = rows.length ? rows : n && D.length === n * 2 ? S.map((s, i) => [s, D[i], D[i + n]]) : [];
  return out.filter(([, a, b]) => b > a && b - a < 960);
};
export const nights = (text) => {
  const at = {}, rank = { u: 0, a: 1, c: 1, d: 1, r: 1 };
  samples(text).filter((x) => x[0] !== 'b').sort((x, y) => rank[x[0]] - rank[y[0]] || x[1] - y[1]).forEach(([s, a, b]) => { for (let m = a; m < b; m++) at[m] = s; });   // stages win over plain "asleep"
  const asleep = Object.keys(at).map(Number).filter((m) => at[m] !== 'a').sort((a, b) => a - b), groups = [], out = {};
  asleep.forEach((m) => { const g = groups[groups.length - 1]; if (g && m - g.b <= 150) { g.b = m; g.n++; } else groups.push({ a: m, b: m, n: 1 }); });
  groups.filter((g) => g.n >= 120).forEach((g) => {   // the longest stretch that ends on a day is that day's night; naps are left out
    const day = Math.floor((g.b - 180) / DAY), date = new Date(day * 864e5).toISOString().slice(0, 10);
    if (out[date] && out[date].n >= g.n) return;
    const st = { d: 0, r: 0, c: 0, u: 0, a: 0 }; let seg = '', last = '', run = 0;
    for (let m = g.a; m <= g.b; m++) { const s = at[m] || 'a'; st[s]++; if (s === last) run++; else { if (last) seg += last + run; last = s; run = 1; } }
    out[date] = { n: g.n, bed: g.a - day * DAY, wake: g.b + 1 - day * DAY, st, seg: seg + last + run };
  });
  return out;
};

// Shortcuts can send text as a file, as a form or inside JSON; whichever it was, this returns the words in it
export const plain = async (req) => {
  const type = req.headers.get('content-type') || '';
  if (/form/i.test(type)) {
    try {
      const out = [];
      for (const [k, p] of (await req.formData()).entries()) out.push(k, typeof p === 'string' ? p : await p.text());   // plain text labelled as a form arrives as a name with no value
      return out.join('\n');
    } catch (e) { return ''; }
  }
  const text = await req.text();
  if (!/^\s*[[{"]/.test(text)) return text;
  try { const out = [], walk = (x) => { if (typeof x === 'string') out.push(x); else if (x && typeof x === 'object') Object.values(x).forEach(walk); }; walk(JSON.parse(text)); return out.join('\n'); } catch (e) { return text; }
};
