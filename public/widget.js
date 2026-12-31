// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: yellow; icon-glyph: utensils;

// Scoreboard on the Lock Screen. This link can read today's food totals and nothing else. Keep it to yourself.
const LINK = '';

const NAMES = { cal: 'c', calories: 'c', calorie: 'c', protein: 'p', carbs: 'k', carb: 'k', 'net carbs': 'net', fat: 'f', 'unsat fat': 'u', unsat: 'u', 'sat fat': 's', sat: 's', fiber: 'fi', sugar: 'su', sodium: 'na', salt: 'na' };
const asked = String(args.widgetParameter || '').trim().toLowerCase(), family = config.widgetFamily || 'accessoryRectangular', onLock = family.startsWith('accessory');
const now = new Date(), zone = -now.getTimezoneOffset(), today = new Date(now.getTime() + zone * 6e4 - 3 * 36e5).toISOString().slice(0, 10);   // a day ends at 3 am

// ---- the numbers. With no signal, today's last ones. Yesterday's are never shown as today's
async function numbers() {
  const files = FileManager.local(), file = files.joinPath(files.documentsDirectory(), 'scoreboard-today.json'), ask = new Request(LINK + '?z=' + zone);
  ask.timeoutInterval = 12;
  try {
    const got = JSON.parse(await ask.loadString());
    if (got.all) { files.writeString(file, JSON.stringify({ today, got })); return got; }
    if (ask.response.statusCode === 404) return { say: 'Copy the widget again' };   // the link was turned off
  } catch (e) { /* no signal */ }
  try {
    const was = JSON.parse(files.readString(file));
    if (was.today !== today) Object.values(was.got.all).forEach((x) => { x.n = null; });
    return was.got;
  } catch (e) { return { say: 'No signal' }; }
}
const comma = (n) => (n === null ? '--' : String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ','));
const full = (x) => (x.of && x.n ? Math.min(1, x.n / x.of) : 0);
const unit = (x) => (x.u ? x.u + ' ' : '') + x.t;
const big = (size) => new Font('HelveticaNeue-CondensedBlack', size), small = (size) => new Font('HelveticaNeue-CondensedBold', size), white = (a = 1) => new Color('#ffffff', a);

function put(where, words, font, a = 1) { const t = where.addText(words); t.font = font; t.textColor = white(a); t.lineLimit = 1; t.minimumScaleFactor = 0.6; return t; }
function canvas(w, h) { const d = new DrawContext(); d.size = new Size(w, h); d.opaque = false; d.respectScreenScale = true; return d; }
function bar(where, x, h) {   // as wide as the widget is, whatever the phone
  const d = canvas(320, h * 2), wide = 320 * full(x);
  d.setFillColor(white(0.3)); d.fillRect(new Rect(wide, 0, 320 - wide, h * 2)); d.setFillColor(white()); d.fillRect(new Rect(0, 0, wide, h * 2));
  where.addImage(d.getImage()).applyFittingContentMode();
}
function line(where, x) {   // 1,460 of 2,400 cal
  const row = where.addStack(); row.bottomAlignContent(); put(row, comma(x.n), big(20)); row.addSpacer(4);
  const rest = row.addStack(); rest.setPadding(0, 0, 1.5, 0); put(rest, (x.of ? 'of ' + comma(x.of) + ' ' : '') + unit(x), small(13)); row.addSpacer();
}

// ---- the shapes
function bars(w, list) { list.forEach((x, i) => { if (i) w.addSpacer(5); line(w, x); w.addSpacer(1); bar(w, x, 5); }); }
function one(w, x, other) {
  const row = w.addStack(); row.centerAlignContent(); put(row, comma(x.n), big(37)); row.addSpacer(6);
  const side = row.addStack(); side.layoutVertically(); if (x.of) put(side, 'of ' + comma(x.of) + (x.u ? ' ' + x.u : ''), small(13)); put(side, x.t === 'cal' ? 'calories' : x.t, small(13)); row.addSpacer();
  bar(w, x, 5); if (other) { w.addSpacer(2); put(w, comma(other.n) + ' ' + unit(other), small(12)); }
}
function every(w, list) {   // two rows of three at most
  const row = w.addStack(), wide = Math.ceil(list.length / 2); row.topAlignContent();
  for (let i = 0; i < wide; i++) {
    if (i) row.addSpacer();
    const col = row.addStack(); col.layoutVertically();
    [list[i], list[i + wide]].filter(Boolean).forEach((x) => { const cell = col.addStack(); cell.layoutVertically(); put(cell, comma(x.n), big(17)); put(cell, x.t, small(10.5)); });
  }
}
function ring(w, x) {
  const S = 152, R = S / 2, d = canvas(S, S), word = x.t, part = full(x);
  const at = (r, turn) => new Point(R + r * Math.sin(turn * 2 * Math.PI), R - r * Math.cos(turn * 2 * Math.PI));
  const band = (from, to, a) => { if (to <= from) return; const p = new Path(), n = Math.ceil((to - from) * 120), turns = Array.from({ length: n + 1 }, (_, i) => from + (to - from) * i / n); p.addLines(turns.map((t) => at(R - 1, t)).concat(turns.reverse().map((t) => at(R - 15, t)))); p.closeSubpath(); d.addPath(p); d.setFillColor(white(a)); d.fillPath(); };
  if (x.of) { band(part, 1, 0.3); band(0, part, 1); }
  const n = comma(x.n), size = n.length < 4 ? 54 : n.length < 6 ? 42 : 35, sub = word.length < 8 ? 24 : 20;
  d.setTextAlignedCenter(); d.setTextColor(white());
  d.setFont(big(size)); d.drawTextInRect(n, new Rect(0, R - 11 - size * 0.6, S, size * 1.3)); d.setFont(small(sub)); d.drawTextInRect(word, new Rect(0, R + 11, S, sub * 1.3));
  w.addImage(d.getImage()).applyFittingContentMode();
}

// ---- which one. Nothing typed under Parameter: two bars on the wide one, and the big number from Food on the round one
const got = await numbers(), w = new ListWidget(), all = got.all, two = all ? [...new Set((got.on.includes('c') ? ['c'] : []).concat(got.top, got.on))].map((k) => all[k]) : [], pick = all && (all[NAMES[asked]] || all[got.top]);
if (onLock) w.setPadding(0, 0, 0, 0); else w.backgroundColor = new Color('#000000');
if (family === 'accessoryInline') w.addText(all ? two.slice(0, 2).map((x) => comma(x.n) + ' ' + unit(x)).join(', ') : got.say);
else if (family === 'accessoryCircular') { if (all) ring(w, pick); else put(w, '--', big(24)); }
else if (!all) put(w, got.say, small(14));
else if (asked === 'all') every(w, [...new Set([...two, ...got.on.map((k) => all[k])])].slice(0, 6));
else if (asked === 'big' || NAMES[asked]) one(w, pick, two.find((x) => x !== pick));
else bars(w, two.slice(0, 2));
w.refreshAfterDate = new Date(now.getTime() + 5 * 6e4);   // the soonest. iPhone decides when it really happens
if (config.runsInWidget) Script.setWidget(w); else await w.presentAccessoryRectangular();
Script.complete();
