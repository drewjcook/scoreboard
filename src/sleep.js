/* Sleep from Apple Health. An iPhone Shortcut sends the last few nights as text, and every shortcut writes it a little
   differently: one line per stretch, three lists one after another, a list of objects, or one message per stretch.
   Only times and stage names are taken from it. A night is kept under the day it ended on:
     bed, wake   minutes from that day's midnight (11:50 pm the night before is -10)
     st          minutes in each stage: d deep, r REM, c core, u asleep with no stage, a awake
     seg         the night in order, such as "c22d41c18r12a3" */
const DAY = 1440, MONTHS = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
const dayNum = (y, m, d) => Math.round(Date.UTC(y, m - 1, d) / 864e5);
// minutes since 1970 on the clock of whoever sent it. zone is their time zone, when it's known
const local = (ms, zone) => {
  const o = {}; try { new Intl.DateTimeFormat('en-US', { timeZone: zone || 'UTC', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(ms).forEach((p) => { o[p.type] = +p.value; }); } catch (e) { return Math.floor(ms / 6e4); }
  return dayNum(o.year, o.month, o.day) * DAY + o.hour * 60 + o.minute;
};
const MON = '(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*';
// "Dec 20, 2026 at 11:50 PM", "20 Dec 2026 23:50", "2026-12-20T23:50:00-06:00", "12/20/26, 11:50 PM", "yesterday at 11:50 PM"
const WHEN = '(?:(MON)\\.? (\\d{1,2})(?:st|nd|rd|th)?(?:,? (\\d{4}))?|(\\d{1,2})\\.? (MON)\\.?,?(?: (\\d{4}))?|(\\d{4})[-/](\\d\\d?)[-/](\\d\\d?)|(\\d{1,2})[/.](\\d{1,2})[/.](\\d{2,4})|(today|yesterday))(?:,| at|T)* ?(\\d{1,2})[:.](\\d\\d)(?:[:.]\\d\\d)?(?:[.,]\\d+)? ?(?:([ap])\\.?m\\.?)?(?: ?(Z|UTC|GMT|[+-]00:?00)(?![\\d:+-]))?'.replace(/MON/g, MON);
// a stage, however it's put: "Core", "Core Sleep", "Asleep (Core)", "AsleepCore", "In Bed"
const WORD = '(?<![a-z])(?:hkcategoryvaluesleepanalysis)?(?:asleep)?[ (:_-]*(rem|deep|core|awake|in ?bed)(?:sleep)?(?![a-z])|(?<![a-z])(?:hkcategoryvaluesleepanalysis)?(?:asleep(?:[ (:_-]*unspecified)?|unspecified)(?![a-z])';
const KIND = { rem: 'r', deep: 'd', core: 'c', awake: 'a', inbed: 'b' };
// the words and times in order: [['s', 'c'], ['t', minutes], ['t', minutes], ...]
export const tokens = (text, zone, now = Date.now()) => {
  const out = [], today = Math.floor(local(now, zone) / DAY), year = new Date(today * 864e5).getUTCFullYear();
  for (const m of String(text).replace(/[\u202f\u00a0\u2009]/g, ' ').matchAll(new RegExp('(' + WHEN + ')|(' + WORD + ')', 'gi'))) {
    if (!m[1]) { out.push(['s', m[20] ? KIND[m[20].toLowerCase().replace(' ', '')] : 'u']); continue; }
    const [, , mon1, d1, y1, d2, mon2, y2, y3, mo3, d3, a4, b4, y4, rel, hh, mm, half, utc] = m;
    let y = +(y1 || y2 || y3 || y4 || 0), mo = mon1 || mon2 ? MONTHS.indexOf((mon1 || mon2).slice(0, 3).toLowerCase()) + 1 : +(mo3 || a4 || 0), d = +(d1 || d2 || d3 || b4 || 0), h = +hh;
    if (a4 && mo > 12) [mo, d] = [d, mo];   // day first
    if (y && y < 100) y += 2000;
    if (half) h = h % 12 + (half.toLowerCase() === 'p' ? 12 : 0);
    if (h > 23 || +mm > 59 || (!rel && (mo < 1 || mo > 12 || d < 1 || d > 31))) continue;
    let day = rel ? today - (/^y/i.test(rel) ? 1 : 0) : dayNum(y || year, mo, d);
    if (!rel && !y && day > today + 1) day = dayNum(year - 1, mo, d);
    const at = day * DAY + h * 60 + +mm;
    out.push(['t', utc && zone ? local(at * 6e4, zone) : at]);
  }
  return out;
};

const fair = ([, a, b]) => b > a && b - a < 960;
// [[stage, start, end]]
export const samples = (text, zone, now) => {
  const T = tokens(text, zone, now), S = T.filter((x) => x[0] === 's').map((x) => x[1]), D = T.filter((x) => x[0] === 't').map((x) => x[1]), n = S.length;
  if (!n || D.length < 2) return [];
  const flips = T.filter((x, i) => i && x[0] !== T[i - 1][0]).length;
  if (n > 1 && flips <= 2) {   // lists: all the stages, all the starts, all the ends. Or the times come in pairs
    if (D.length !== n * 2) return [];
    const lists = S.map((s, i) => [s, D[i], D[i + n]]).filter(fair), pairs = S.map((s, i) => [s, D[i * 2], D[i * 2 + 1]]).filter(fair);
    return lists.length >= pairs.length ? lists : pairs;
  }
  const rows = [], first = T[0][0] === 's'; let s = null, t = [];   // stretch by stretch, with the stage before its two times or after them
  T.forEach(([k, v]) => {
    if (first) { if (k === 's') { s = v; t = []; } else if (s) { t.push(v); if (t.length === 2) { rows.push([s, ...t]); s = null; } } }
    else if (k === 't') { t.push(v); if (t.length > 2) t.shift(); } else if (t.length === 2) { rows.push([v, ...t]); t = []; }
  });
  return rows.filter(fair);
};
export const nights = (rows) => {
  const at = {}, rank = { u: 0, a: 1, c: 1, d: 1, r: 1 };
  rows.filter((x) => x[0] !== 'b').sort((x, y) => rank[x[0]] - rank[y[0]] || x[1] - y[1]).forEach(([s, a, b]) => { for (let m = a; m < b; m++) at[m] = s; });   // stages win over plain "asleep"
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

// when there was no night in it: what was missing, for the message on the phone
export const missing = (text, rows) => {
  if (!text.replace(/[\s"'{}[\],:]|\bsleep\b/gi, '')) return 'empty';
  if (rows.length) return 'short';
  const T = tokens(text), s = T.some((x) => x[0] === 's'), t = T.some((x) => x[0] === 't');
  return s && !t ? 'times' : t && !s ? 'stages' : 'none';
};

// Shortcuts can send text as a file, as a form or inside JSON; whichever it was, this returns the words in it
const walk = (x, out) => {
  if (typeof x === 'string') { if (/^\s*[[{]/.test(x)) { try { walk(JSON.parse(x), out); return; } catch (e) { /* just text */ } } out.push(x); } else if (Array.isArray(x)) x.forEach((y) => walk(y, out)); else if (x && typeof x === 'object') {
    // the order inside an object means nothing, so its start and end are put last
    const k = Object.keys(x), a = k.find((q) => /start|begin|from/i.test(q)), b = k.find((q) => q !== a && /end|stop|until|finish|^to$/i.test(q));
    (a && b ? k.filter((q) => q !== a && q !== b).concat(a, b) : k).forEach((q) => walk(x[q], out));
  }
};
export const plain = async (req) => {
  const type = req.headers.get('content-type') || '', out = [];
  if (/form/i.test(type)) {
    try {
      for (const [k, p] of (await req.formData()).entries()) { out.push(k); walk(typeof p === 'string' ? p : await p.text(), out); }   // plain text labelled as a form arrives as a name with no value
      return out.join('\n');
    } catch (e) { return ''; }
  }
  const text = await req.text();
  if (!/^\s*[[{"]/.test(text)) return text;
  try { walk(JSON.parse(text), out); return out.join('\n'); } catch (e) { return text; }
};
