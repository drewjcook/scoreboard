/* Food: what you ate, how much, and Claude's estimates. The camera is in camera.js.
     days/<date>.eat   [{ n: 'Eggs', c, p, k, s, u, fi, su, na, q: 3 }], one line per food: calories, protein, carbs, saturated and unsaturated fat, fiber, sugar
                       and milligrams of sodium for one serving, and how many. Only c and p are always there
                       `mix` is what was in it, only on a day it wasn't quite the saved food: see mix.js
                       `at` is when it was first logged that day, in minutes since midnight. Only if it was logged on the day itself, and only since December 2026
     app/main.meals    every food logged before, the same way, with what one serving is, so adding it again is one tap. `said` is what was typed to get it, and
                       the amount that turned out to be: ['3 fried eggs in butter', 's', 3] */
const FIELDS = ['c', 'p', 'k', 's', 'u', 'fi', 'su', 'na'];
const bite = (m) => { const e = { n: m.n }; FIELDS.concat('g', 'ml').forEach((f) => { if (m[f] !== undefined) e[f] = m[f]; }); return e; };
const EXTRA = ['sv', 'g', 'ml', 'un', 'mix', 'code', 'la', 'said', 'dish'];   // what one serving is, its weight, whether that's ml, its words ["egg", "eggs"], what's in it, its barcode, the amount you last had ["g", 140], the bowl it was in
const keepExtra = (m) => Object.fromEntries(EXTRA.filter((f) => m && m[f] !== undefined).map((f) => [f, m[f]]));
const dishIn = (s) => { const d = s.src && s.src.pic ? s.src.dish : s.dish; return d === undefined ? {} : { dish: d || undefined }; };   // the bowl picked for the photo behind an answer, kept with the food
const amount = (v, max) => { const n = v === '' || v === null || v === undefined ? NaN : Math.round(+v * 10) / 10; return n >= 0 && n <= max ? n : undefined; };
// the ways to say how much: `of` is how many of them make one serving of food x
const UNITS = {
  s: { step: 0.25, by: 0.5, min: 0.25, max: 99, dec: 2, round: 100, of: () => 1 },
  g: { step: 5, by: 10, min: 1, max: 3000, dec: 0, round: 1, of: (x) => x.g, t: 'Grams', w: 'grams' }, ml: { step: 5, by: 10, min: 1, max: 3000, dec: 0, round: 1, of: (x) => x.g, t: 'ml', w: 'ml' },
  oz: { step: 0.5, by: 1, min: 0.5, max: 99, dec: 1, round: 10, of: (x) => x.g / 28.3495, t: 'Ounces', w: 'ounces' }, fl: { step: 0.5, by: 1, min: 0.5, max: 99, dec: 1, round: 10, of: (x) => x.g / 29.5735, t: 'Fl oz', w: 'fl oz' }
};
const AROUND = 150;   // minutes either side of now that still count as this time of day
const tidyQ = (q) => Math.round(q * 1000) / 1000;
// names boiled down so "2 Eggs" finds "Egg": small letters, no accents, no filler, one form for one and many
const SMALL = /^(a|an|and|of|the|with|x|some)$/;
const gist = (t) => t.normalize('NFD').replace(/[\u0300-\u036f'\u2019]/g, '').toLowerCase().split(/[^a-z0-9%]+/).filter((w) => w && !SMALL.test(w)).map((w) => (w.length < 4 || /ss$/.test(w) ? w : w.replace(/ies$/, 'y').replace(/oes$/, 'o').replace(/s$/, '')));
// words in a description that don't say which food it is. Only for finding the closest ones
const PLAIN = /^(for|from|had|ate|was|my|about|like|side|piece|slice|cup|large|small|big|medium|little|extra|bit|top|\d+)$/;
const COUNT = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, half: 0.5 }, WEIGH = { g: 'g', gram: 'g', grams: 'g', oz: 'oz', ounce: 'oz', ounces: 'oz', ml: 'ml' };
const EMPTY = { was: '', n: '', c: '', p: '', k: '', s: '', u: '', fi: '', su: '', na: '' };
const CALLED = { k: 'carbs', u: 'fat', s: 'fat', fi: 'fiber', su: 'sugar', na: 'sodium' };
const numbers = (o) => ({ k: amount(o.k, 999), s: amount(o.s, 999), u: amount(o.u, 999), fi: amount(o.fi, 999), su: amount(o.su, 999), na: amount(o.na, 30000) });
const claudes = (g) => numbers({ k: g.carbs, s: g.saturated, u: g.unsaturated, fi: g.fiber, su: g.sugar, na: g.sodium });

class Food extends Cardio {
  meals() {   // saved meals first, then anything eaten today that isn't saved
    const saved = Store.data.app.meals || [], eaten = Store.day(this.ck()).eat || [];
    return saved.concat(eaten.filter((e) => !saved.some((m) => m.n === e.n)));
  }
  clockNow() { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); }
  stamp(day, had) { const at = had ? had.at : day === this.dayKey() ? this.clockNow() : undefined; return at === undefined ? {} : { at }; }   // goes on every line of food. had: the line it takes the place of
  // How much each food is one for this time of day: 1 for each time it was logged right around now, less the further off it was and the longer ago (half after three weeks).
  // Days from before the time was kept only have an order, first to last. Those are spread from 8 to 8 and count half
  aroundNow() {
    const now = this.clockNow(), o = {};
    for (let i = 1; i <= 90; i++) {
      const eat = Store.day(this.ago(i)).eat || [], kept = eat.some((e) => e.at !== undefined);
      eat.forEach((e, j) => {
        const at = kept ? e.at : eat.length > 1 ? 480 + 720 * j / (eat.length - 1) : undefined; if (at === undefined) return;
        const off = Math.abs(at - now), near = 1 - Math.min(off, 1440 - off) / AROUND;
        if (near > 0) o[e.n] = (o[e.n] || 0) + near * (kept ? 1 : 0.5) * 0.5 ** (i / 21);
      });
    }
    return o;
  }
  // What you ate that day on top. Today, what you usually have around this time comes next. Then whatever you had most recently.
  // Worked out when the page opens, so nothing moves under a finger
  menu() {
    const day = this.ck(), all = this.meals();
    if (!this.menuAt || this.menuAt.day !== day) {
      const last = this.memo('ateOn', () => { const o = {}, D = Store.data.days; Object.keys(D).sort().forEach((k) => (D[k].eat || []).forEach((e) => { o[e.n] = k; })); return o; }), here = (Store.day(day).eat || []).map((e) => e.n);
      const now = day === this.now ? this.aroundNow() : {}, usual = (n) => (now[n] > 0.3 ? now[n] : 0);   // less than that is once, a good while ago
      const rank = (n) => (here.includes(n) ? '9' : usual(n) ? '8' + usual(n).toFixed(4).padStart(9, '0') : last[n] || '0');   // '9' and '8' sort after any date, '0' before
      this.menuAt = { day, t: Date.now(), n: all.map((m) => m.n).sort((a, b) => (rank(a) < rank(b) ? 1 : rank(a) > rank(b) ? -1 : here.indexOf(b) - here.indexOf(a))) };
    }
    const at = new Map(this.menuAt.n.map((n, i) => [n, i])), of = (m) => (at.has(m.n) ? at.get(m.n) : -1);   // anything new since then goes first
    return all.slice().sort((a, b) => of(a) - of(b));
  }
  // While you type: the foods with every word so far. When none has them all, as with a whole description, the ones that share the most words, closest first.
  // The words are looked for in the food's name and in what was typed to get it. `ask` is the amount that was typed, like ['g', 200], when it's clear what of:
  // not when the number is in the name too, like "2 eggs and toast"
  hits() {
    const all = this.menu(), typed = oneLine(this.state.food), how = this.howMany(typed), q = gist(how.name);
    if (!q.length) return all.map((m) => ({ m }));
    const foods = all.map((m) => { const name = gist(m.n); return { m, name, w: m.said ? name.concat(gist(m.said[0])) : name }; }), has = (w, t) => w.some((x) => x.startsWith(t) || (t.length > 3 && x.includes(t)));
    const every = foods.filter((x) => q.every((t) => has(x.w, t))), [again, much] = this.saidBefore(how, all), num = gist(typed);
    const ask = (m, name) => (how.n && this.unitsOf(m).includes(how.unit) && q.every((t) => has(name, t)) && !num.every((t) => has(name, t)) ? [how.unit, this.fitTo(how.unit, how.n)] : null);
    if (every.length) return every.map(({ m, name }) => ({ m, ask: m === again ? much : ask(m, name) }));
    const last = q[q.length - 1], close = (w, t) => w === t || (t.length > 3 && w.includes(t)) || (w.length > 3 && t.includes(w)) || (t === last && t.length > 2 && w.startsWith(t)), words = q.filter((t) => !PLAIN.test(t));
    return foods.map((x) => ({ m: x.m, same: words.filter((t) => x.w.some((w) => close(w, t))).length, of: x.name.filter((w) => words.some((t) => close(w, t))).length / (x.name.length || 1) }))
      .filter((x) => x.same).sort((x, y) => y.same - x.same || y.of - x.of);   // when as many words match, the one with less in it that you didn't say
  }
  howMany(t) {   // "2 eggs", "200 g chicken breast", "half a bagel"
    if (/^\d+([.,]\d*)?\s*$/.test(t)) return { name: '' };
    const [, n, unit, name] = t.trim().match(/^(\d+(?:[.,]\d+)?(?=\s|g|oz|ounce|ml)|(?:a|an|one|two|three|four|five|six|half)(?=\s))\s*(?:(g|grams?|oz|ounces?|ml)\b)?\s*(.*)$/i) || [];
    if (!n) return { name: t };
    return { n: COUNT[n.toLowerCase()] || +n.replace(',', '.'), unit: unit ? WEIGH[unit.toLowerCase()] : 's', name };
  }
  // the list goes to the top of the page while the keyboard is up, so what matches shows above it
  foodFocus(on) {
    if (!on) { this.later(() => { if (!document.activeElement || document.activeElement.id !== 'food') this.setState({ finding: false }); }, 400); return; }   // not at once, or the list could shift under a tap that closes the keyboard
    const p = this.$('p2'), f = this.$('foodBar');
    this.$('meals').style.minHeight = this.H + 'px'; p.scrollTop += this.box(f).y - this.box(p).y - 8; this.setState({ finding: true });
  }
  // The box is as tall as what's in it, so all of it shows, up to 40% of the screen: past that it would go under the keyboard
  fitFood() { const e = this.$('food'), now = this.W + this.state.food; if (!e || now === this.fitted) return; this.fitted = now; e.style.height = '0px'; e.style.height = Math.max(50, Math.min(Math.floor((this.H * 0.4 - 24) / 26) * 26 + 24, e.scrollHeight)) + 'px'; }
  foundIt() { this.redo = null; if (this.state.food) { this.menuAt = null; this.setState({ food: '' }); } }   // back to the whole list, with what you just added on top
  portion(n) { const t = this.state.tmp; if (t && t.key === 'm' + n) return t.v; const e = (Store.day(this.ck()).eat || []).find((x) => x.n === n); return e ? e.q : 0; }
  setPortion(n, q, as) {
    const m = as || this.meals().find((x) => x.n === n), eat = (Store.day(this.ck()).eat || []).filter((e) => e.n !== n || q > 0).map((e) => (e.n === n ? { ...e, q } : e));
    if (q > 0 && !eat.some((e) => e.n === n)) eat.push({ ...(as ? whole(as) : bite(m)), ...this.stamp(this.ck()), q });
    Store.setDay(this.ck(), { eat: eat.length ? eat : undefined }); this.changed();
    this.to('pb', this.bigFill(), { k: 120, c: 16 }); this.setState({});
  }
  mealG() {
    return {
      ok: (e) => !!e.target.closest('[data-meal]'),
      start: (axis, g) => {
        if (!this.sideways(axis)) return false;
        g.row = g.tgt.closest('[data-meal]'); g.n = g.row.dataset.meal; this.mEl = g.row; this.mN = g.n;
        this.$('mUnder').style.top = g.row.offsetTop + 1 + 'px'; this.place('meal', 0);
      },
      move: (g) => this.place('meal', g.dx),
      end: (g, v) => {
        const x = this.sp('meal').x, el = g.row, q = this.portion(g.n);
        if (!v.cancel && Math.abs(x) > 80) { const m = this.meals().find((e) => e.n === g.n), hit = this.hits().find((h) => h.m.n === g.n), one = this.usual(m); if (x > 0) this.eat(g.n, hit && hit.ask ? this.asked(m, hit.ask) : one); else if (q) this.eat(g.n, -Math.min(one, q)); else this.forget(g.n); }
        this.sp('meal').done = () => { el.style.transform = ''; el.style.background = ''; const u = this.$('mUnder'); if (u) u.style.visibility = 'hidden'; this.mEl = null; };
        this.sp('meal').v = Math.max(-900, Math.min(900, v.vx)); this.to('meal', 0, { k: 360, c: 30, e: 0.3 });
      }
    };
  }
  forget(n) { Store.setApp({ meals: (Store.data.app.meals || []).filter((m) => m.n !== n) }); this.changed(); this.setState({}); }
  eat(n, by, as) {   // as: a food that isn't quite the saved one that day
    const was = this.portion(n), q = tidyQ(Math.max(0, Math.min(99, was + by)));
    if (q === was) return;
    const m = as || this.asEaten(this.meals().find((x) => x.n === n));
    if (by > 0) this.foundIt();
    this.after = () => {
      const row = [...this.el.querySelectorAll('[data-meal]')].find((r) => r.dataset.meal === n), page = this.$('p2'), P = this.box(page), down = page.scrollTop;
      if (!row) return;
      this.move(row.querySelector('[data-chip]'), [{ transform: 'scale(.6)' }, { transform: 'scale(1.18)', offset: 0.6 }, { transform: 'none' }], { duration: 300 });
      if (by > 0) {
        const a = this.box(row), b = this.box(this.$('prot')), show = { visibility: 'visible' };
        this.move(this.$('fly'), [{ ...show, transform: 'translate(' + (this.W - 150) + 'px,' + (a.y - P.y + down + 6) + 'px)' }, { ...show, transform: 'translate(' + (b.x - P.x + b.w / 2 - 30) + 'px,' + (b.y - P.y + down + b.h / 2 - 20) + 'px)' }], { duration: 260, easing: 'cubic-bezier(.5,0,.75,.4)' });
        this.move(this.$('prot'), [{ transform: 'none' }, { transform: 'none', offset: 0.55 }, { transform: 'scale(1.08)', offset: 0.7 }, { transform: 'none' }], { duration: 480 });
      }
    };
    const { top } = this.macros(), more = bitOf(m, top); this.setState({ flyT: more === undefined ? '' : '+' + comma(more * by) + (MACRO[top].u ? ' ' + MACRO[top].u : '') }); this.setPortion(n, q, as);
  }
  // Type what you ate; Claude estimates it, looking up a restaurant's or brand's own numbers when you name one
  addFood() {
    const said = oneLine(this.state.food).slice(0, 300), redo = this.redo;
    if (!said) return;
    this.redo = null;
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    // one you've had before never goes to Claude again, however many you say you had
    const all = this.meals(), same = all.find((m) => m.n.toLowerCase() === said.toLowerCase()), how = this.howMany(said), key = gist(how.name).join(' ');
    const old = same || (key && all.find((m) => gist(m.n).join(' ') === key && (!how.n || this.unitsOf(m).includes(how.unit))));
    if (old) { this.howMuch(old, true, !same && how.n ? [how.unit, this.fitTo(how.unit, how.n)] : null); return; }
    const [again, much] = redo ? [] : this.saidBefore(how, all);
    if (again) { this.howMuch(again, true, much); return; }
    // changing the words of an estimate: Claude is told the last answer, so only what you changed moves. Not if it's another food now
    const about = redo && gist(redo.old.src.text || '');
    this.estimate({ text: said }, redo && gist(said).some((w) => about.includes(w)) ? redo : {});
  }
  // The same words as last time are the same food, at the amount they meant then. "2 fried eggs in butter" after "3 fried eggs in butter" is 2 of it,
  // but only when the 3 did turn out to be how many
  saidBefore(how, all) {
    const key = gist(how.name).join(' ');
    for (const m of key ? all : []) {
      if (!m.said) continue;
      const [words, unit, n] = m.said, was = this.howMany(words);
      if (gist(was.name).join(' ') !== key || !this.unitsOf(m).includes(unit)) continue;
      if (was.n === how.n && was.unit === how.unit) return [m, [unit, n]];
      if (was.n === n && was.unit === unit && how.n && how.unit === unit) return [m, [unit, this.fitTo(unit, how.n)]];
    }
    return [];
  }
  // src is { text }, { pic } or both. more: the barcode it goes with, whether it's a label, and when it's another go, the old answer: { old, was, name }
  async estimate(src, more = {}) {
    if (more.old && more.old.step === 'found' && more.old.src.pic === src.pic && more.old.src.text === src.text && more.old.src.dish === src.dish) { this.shot = null; this.scanTo(more.old); return; }   // nothing was changed after all
    const mine = this.shot = {}, on = () => this.shot === mine && this.state.sheet === 'scan';
    this.scanTo({ step: 'look', say: src.pic ? 'Looking at the photo' : 'Working it out' });
    let got = null, bad = null;
    try { got = (await Net.post(src.pic ? 'photo' : 'food', { image: src.pic, text: src.text || undefined, was: more.old && more.old.src.dish !== src.dish ? undefined : more.was, dish: this.dishOf(src.dish), parts: true })).got; } catch (e) { bad = e; }
    if (!on()) return;
    const fail = (say, code) => this.setState({ scan: { step: 'fail', say, bad: code, src, more, code: more.code, label: more.label, name: src.text && (!src.pic || src.text.length <= 30) ? src.text : '' } });
    if (bad) { fail(bad.say, bad.code); return; }
    const digits = got && got.kind === 'barcode' && Scan.tidy(got.digits, String(got.digits).replace(/\D/g, '').length === 8);
    if (digits) { this.lookUp(digits, on); return; }
    const m = got && got.kind !== 'none' && (got.name || got.kind === 'label') ? this.checked(got) : null;
    if (!m) { fail(src.pic ? 'Claude couldn\u2019t tell what that is. Get closer, with more light.' : 'That didn\u2019t look like food.', 'food'); return; }
    if (got.kind === 'label') { m.n = m.n.slice(0, 46) || more.name || ''; delete m.un; this.show(m, { code: more.code, label: more.label, from: 'label', ask: true, src, named: m.n, val: this.fitTo('s', amount(got.count, 50) || 1) }); return; }
    const named = m.n = m.n.slice(0, 30); if (more.name) m.n = more.name;   // a name you typed stays
    const unit = { oz: 'oz', g: 'g', ml: 'ml', 'fl oz': 'fl' }[got.measure], n = amount(got.count, 50) || 1, use = unit && !m.mix && this.unitsOf(m).includes(unit) ? unit : 's';
    this.show(m, { from: 'claude', ask: true, src, named, seen: String(got.seen || '').slice(0, 120), web: /^[\w.-]{3,60}$/.test(got.source || '') ? got.source.replace(/^www\./, '') : '', unit: use, val: this.fitTo(use, n * UNITS[use].of(m)) });
  }
  // the sheet that asks how much, already filled in with the likely answer
  show(item, more) { this.setState({ amtT: null }); this.scanTo({ step: 'found', item, unit: 's', val: 1, ...more }); }
  scanTo(scan) { if (this.state.sheet === 'scan' && this.sp('sheet').t === 1) this.setState({ scan }); else this.openSheet('scan', { scan }); }
  // more: you're adding it again, so it opens at the amount you last had. Otherwise it's a change to what's already logged
  howMuch(m, more, said) {
    const la = said || (m.la && this.unitsOf(m).includes(m.la[0]) ? m.la : null);
    if (more || !this.portion(m.n)) { this.setState({ food: '' }); this.show(m, { from: 'saved', ...(la ? { unit: la[0], val: la[1] } : {}) }); return; }
    const q = this.portion(m.n), odd = q && m.g && !Number.isInteger(Math.round(q * 1000) / 250), unit = odd ? (m.ml ? 'ml' : 'g') : 's'; this.setState({ food: '' }); this.show(m, { from: 'saved', had: true, unit, val: this.fitTo(unit, q * UNITS[unit].of(m)) });
  }
  usual(m) { return m && m.la && UNITS[m.la[0]] && (m.la[0] === 's' || m.g) ? tidyQ(m.la[1] / UNITS[m.la[0]].of(m)) || 1 : 1; }   // what one tap adds
  asked(m, ask) { return tidyQ(ask[1] / UNITS[ask[0]].of(m)); }   // the amount that was typed, in servings
  unitsOf(m) { return m && m.g ? (m.ml ? ['s', 'ml', 'fl'] : ['s', 'g', 'oz']) : ['s']; }
  fitTo(unit, v) { const u = UNITS[unit]; return Math.min(u.max, Math.max(1 / u.round, Math.round(v * u.round) / u.round)); }
  servings(s = this.state.scan) { return tidyQ(s.val / UNITS[s.unit].of(s.item)); }
  setUnit(unit) { const s = this.state.scan; if (unit === s.unit) return; this.stopRoll(); this.setState({ amtT: null, scan: { ...s, unit, val: this.fitTo(unit, this.servings(s) * UNITS[unit].of(s.item)) } }); }
  nudge(way) { const s = this.state.scan, { by, min, max } = UNITS[s.unit], v = way < 0 ? Math.ceil(s.val / by - 1) * by : Math.floor(s.val / by + 1) * by; this.stopRoll(); this.setState({ amtT: null, scan: { ...s, val: Math.min(max, Math.max(Math.min(s.val, Math.max(min, by)), v)) } }); }
  typeAmount(t) { const v = +t, s = this.state.scan, u = UNITS[s.unit]; this.setState({ amtT: t, ...(v > 0 && v <= u.max ? { scan: { ...s, val: Math.round(v * 100) / 100 } } : {}) }); }
  // Claude's numbers, kept only if they make sense
  checked(g0) {
    if (!g0) return null;
    const m = { n: String(g0.name || '').trim(), c: amount(g0.calories, 9999), p: amount(g0.protein, 999), ...claudes(g0) };
    if (m.c === undefined || m.p === undefined) return null;
    m.c = Math.round(m.c); FIELDS.forEach((f) => { if (m[f] === undefined) delete m[f]; });
    const g = amount(g0.grams, 3000), one = String(g0.unit || '').trim().slice(0, 14), many = String(g0.units || '').trim().slice(0, 14);
    if (g0.serving) m.sv = String(g0.serving).slice(0, 60);
    if (g) { m.g = g; if (g0.drink === true) m.ml = 1; }
    if (one && many && !/^servings?$/i.test(one)) m.un = [one.toLowerCase(), many.toLowerCase()];
    return m;
  }
  freeName(n) { let k = n, i = 2; while (this.meals().some((m) => m.n === k)) k = n + ' (' + i++ + ')'; return k; }
  // foods missing something you follow: logged before the app kept it, or typed in without it
  gaps() { const need = this.wanted(); return (Store.day(this.ck()).eat || []).filter((e) => need.some((f) => e[f] === undefined)); }
  gapText(gaps) {
    const need = this.wanted(), miss = [...new Set(Object.keys(CALLED).filter((f) => need.includes(f) && gaps.some((e) => e[f] === undefined)).map((f) => CALLED[f]))];
    return 'Fill in ' + (miss.length > 3 ? 'the rest' : miss.join(', ').replace(/, (?=\w+$)/, ' and ')) + ' for ' + (gaps.length === 1 ? gaps[0].n : gaps.length + ' foods');
  }
  async fillGaps() {
    const list = this.gaps(), need = this.wanted();
    if (!list.length || this.state.fill === 'busy') return;
    this.setState({ fill: 'busy' });
    const got = await Net.post('gaps', { foods: list.map((e, i) => ({ i, food: e.n, calories: e.c, protein: e.p, carbs: e.k, saturated: e.s, unsaturated: e.u, fiber: e.fi, sugar: e.su, sodium: e.na })) }).then((x) => x.got, () => null);
    let done = 0;
    if (Array.isArray(got)) got.forEach((g) => {
      const e = g && list[g.i], add = g && claudes(g);
      if (!e || need.some((f) => e[f] === undefined && add[f] === undefined)) return;
      Object.keys(add).forEach((f) => { if (add[f] === undefined) delete add[f]; });
      const same = (m) => (m.n === e.n && m.c === e.c && m.p === e.p && Object.keys(add).some((f) => m[f] === undefined) ? { ...add, ...m } : m);   // what was already known stays
      done++;
      Store.setApp({ meals: (Store.data.app.meals || []).map(same) });
      Object.keys(Store.data.days).forEach((k) => { const eat = Store.data.days[k].eat; if (eat && eat.some((m) => same(m) !== m)) Store.setDay(k, { eat: eat.map(same) }); });
    });
    this.changed(); this.setState({ fill: done ? '' : 'fail' });
  }

  // the same food logged before under this name: near enough the same calories by weight, or by serving when there's no weight
  twin(it) { const m = this.meals().find((x) => x.n.toLowerCase() === it.n.trim().toLowerCase()); if (!m) return null; const by = m.g && it.g, a = by ? m.c / m.g : m.c, b = by ? it.c / it.g : it.c; return Math.abs(a - b) <= Math.max(a, b) * 0.15 ? { m, k: by ? it.g / m.g : 1 } : null; }
  scanAdd() {
    const s = this.state.scan, { item, code } = s, n = item.n.trim(), q = this.servings(s);
    if (!n) { this.setState({ scan: { ...s, bare: true } }); return; }
    const typed = s.from === 'claude' && s.src && !s.src.pic && s.src.text;
    const done = (name, qty, la = [s.unit, s.val]) => { const keep = { la, ...(typed ? { said: [typed, ...la] } : {}), ...dishIn(s) }; this.setState({ food: '' }); Store.setApp({ meals: (Store.data.app.meals || []).map((m) => (m.n === name ? { ...m, ...keep } : m)) }); this.changed(); this.closeSheet(() => { this.eat(name, qty); this.menuAt = null; }); };
    if (s.from === 'saved') { if (s.had) { const by = tidyQ(q - this.portion(n)); this.closeSheet(() => { if (by) this.eat(n, by); }); } else done(n, q); return; }
    const old = Store.data.app.meals || [], at = old.findIndex((m) => code && m.code === code), tw = code ? null : this.twin(item);
    if (tw) { done(tw.m.n, tidyQ(q * tw.k), s.unit === 's' ? ['s', this.fitTo('s', s.val * tw.k)] : undefined); return; }
    const name = at >= 0 && old[at].n === n ? n : this.freeName(n), m = { ...bite({ ...item, n: name }), ...keepExtra(item), ...(code ? { code } : {}) };
    Store.setApp({ meals: [m].concat(old.filter((_, i) => i !== at)) }); this.changed();
    done(name, q);
  }
  saveMeal() {
    const f = this.state.meal, m = { n: f.n.trim(), c: amount(f.c, 9999), p: amount(f.p, 999), ...numbers(f) };
    if (!m.n || m.c === undefined || m.p === undefined) { this.setState({ guess: 'Fill in at least the name, calories and protein.' }); return; }
    FIELDS.forEach((k) => { if (m[k] === undefined) delete m[k]; });
    const meals = (Store.data.app.meals || []).slice(), i = meals.findIndex((x) => x.n === f.was);
    const kept = keepExtra(meals[i]); if (kept.mix && FIELDS.some((k) => m[k] !== meals[i][k])) delete kept.mix;   // numbers typed by hand don't come from what's in it any more
    if (i >= 0) meals[i] = { ...m, ...kept }; else meals.unshift({ ...m, ...(f.code ? { code: f.code } : {}) });
    Store.setApp({ meals });
    const eat = Store.day(this.ck()).eat;
    if (f.was && eat && eat.some((e) => e.n === f.was)) Store.setDay(this.ck(), { eat: eat.map((e) => (e.n === f.was ? { ...m, ...(e.g ? { g: e.g } : {}), ...(e.ml ? { ml: 1 } : {}), ...this.stamp(this.ck(), e), q: e.q } : e)) });
    this.changed();
    if (!f.was) this.howMuch(meals[0], true); else { this.closeSheet(); this.level(); }
  }
  drawFood() {
    const b = this.$('pbar'), el = this.mEl, u = this.$('mUnder');
    if (b) b.style.transform = 'scaleX(' + Math.min(1, Math.max(0, this.sp('pb', 0).x)).toFixed(4) + ')';
    if (!el) return;
    const x = this.sp('meal').x, p = Math.min(1, Math.abs(x) / 80), z = 'scale(' + (p === 1 ? 1.12 : 0.75 + 0.2 * p).toFixed(3) + ')', l = this.$('mL'), r = this.$('mR');
    el.style.transform = 'translateX(' + x.toFixed(2) + 'px)'; el.style.background = '#000';
    u.style.visibility = Math.abs(x) > 1 ? 'inherit' : 'hidden'; u.style.background = x > 0 ? '#FFE500' : '#fff';
    l.style.opacity = x > 0 ? 1 : 0; r.style.opacity = x > 0 ? 0 : 1; l.style.transform = r.style.transform = z;
  }
  // ---- everything the sheet for one food shows: looking, the answer, or what went wrong
  scanTitle() {
    const s = this.state.scan || {};
    if (s.step === 'found') return s.from === 'claude' ? (s.web ? 'From ' + s.web : 'Claude\u2019s estimate') : s.from === 'label' ? 'From the label' : s.item.n;
    return s.step === 'missing' ? 'Not in the food lists' : s.step === 'fail' ? (s.bad === 'food' ? 'Couldn\u2019t read that' : 'No estimate') : s.say;
  }
  scanVals() {
    const s = this.state, key = s.roll ? s.roll.key : '', sn = s.scan || {}, it = sn.item || {}, found = sn.step === 'found', src = sn.src || {}, un = UNITS[sn.unit] || UNITS.s, set = (scan) => this.setState({ scan: { ...this.state.scan, ...scan } });
    const wordOf = (k, n) => (k === 's' ? (it.un ? it.un[n === 1 ? 0 : 1] : n === 1 ? 'serving' : 'servings') : n === 1 && k === 'g' ? 'gram' : n === 1 && k === 'oz' ? 'ounce' : UNITS[k].w), show = (n) => String(Math.round(n * 100) / 100), frac = (n) => (n === 0.5 ? '\u00bd' : String(n)), big1 = (t) => t.charAt(0).toUpperCase() + t.slice(1);
    const setup = ['nokey', 'key', 'credit'].includes(sn.bad), unclear = sn.bad === 'food' || sn.bad === 'photo', sayWords = src.text ? 'Edit description' : 'Add description', own = sn.from === 'saved' || sn.from === 'edit' || !!sn.src;
    const byHand = (meal) => { this.shot = null; this.closeCam(); this.stopRoll(); this.setState({ sheet: 'meal', guess: '', meal: { ...EMPTY, ...meal } }); };
    return {
      look: sn.step === 'look', found, lost: sn.step === 'missing' || sn.step === 'fail', lostT: sn.say || 'Photograph the nutrition label and Claude reads it. Next time, the barcode is enough.',
      lostB: sn.step === 'missing' ? 'Photograph the label' : setup ? 'Claude settings' : !sn.src ? 'Take another photo' : !unclear ? 'Try again' : src.pic ? 'Retake photo' : 'Edit description',
      again: () => { if (sn.step === 'missing') this.openCam({ label: true, code: sn.code }); else if (setup) { this.closeCam(); this.openSet(); } else if (sn.src && !unclear) this.estimate(sn.src, sn.more); else if (src.text && !src.pic) this.reword(); else this.retake(); },
      lostMore: unclear && !!src.pic && !sn.label, byHand: () => byHand({ n: (sn.name || '').slice(0, 30), code: sn.code }),
      // under an answer from Claude: another photo, or other words
      redoOn: found && !!sn.src, retakeOn: !!src.pic, rewordOn: !sn.label, rewordT: sayWords,
      scanAsk: !!sn.ask, scanN: it.n || '', scanName: (e) => set({ bare: false, item: { ...this.state.scan.item, n: e.target.value.slice(0, 46) } }), scanKey: (e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } }, scanBare: sn.bare ? 'Give it a name first' : 'Name',
      serving: sn.seen ? big1(sn.seen) + (it.g ? '. About ' + comma(it.g) + (it.ml ? ' ml' : ' g') + ' in all' : '') : it.sv ? (it.un && /^(1|a|an|one|the) /i.test(it.sv) ? '' : '1 ' + (it.un ? it.un[0] : 'serving') + ' is ') + it.sv + (it.g && !/\d ?(g|ml)\b/i.test(it.sv) ? ' (' + comma(it.g) + (it.ml ? ' ml)' : ' g)') : '') + (sn.from === 'off' ? '. From Open Food Facts' : '') : '',
      srv: show(sn.val || 1), srvOp: key === 'srv' ? 0 : 1, amtOp: key === 'srv' || s.amtT !== null ? 0 : 1, onSrv: key === 'srv', srvW: sn.unit ? wordOf(sn.unit, sn.val) : '', srvLess: () => this.nudge(-1), srvMore: () => this.nudge(1), lessT: '\u2212' + frac(un.by), moreT: '+' + frac(un.by), lessSay: un.by + ' ' + (sn.unit ? wordOf(sn.unit, un.by) : '') + ' less', moreSay: un.by + ' ' + (sn.unit ? wordOf(sn.unit, un.by) : '') + ' more',
      amtSay: 'How much, in ' + (sn.unit ? wordOf(sn.unit, 2) : 'servings'), amtV: s.amtT === null ? show(sn.val || 1) : s.amtT, amtInk: s.amtT === null ? 'transparent' : '#000', amtType: (e) => this.typeAmount(e.target.value.replace(',', '.').replace(/[^0-9.]/g, '').slice(0, 6)), amtBlur: () => this.setState({ amtT: null }), amtKey: (e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); this.nudge(e.key === 'ArrowUp' ? 1 : -1); } },
      hasUnits: this.unitsOf(it).length > 1, units: this.unitsOf(it).map((k) => ({ n: k === 's' ? big1(wordOf('s', 2)) : UNITS[k].t, on: k === sn.unit, bg: k === sn.unit ? '#000' : '#E4E4E4', fg: k === sn.unit ? '#fff' : '#000', go: () => this.setUnit(k) })),
      ...(found ? this.partVals(it, this.servings(sn)) : { parts: [], partCols: 'none' }), scanAdd: () => this.scanAdd(), addT: sn.had ? 'Save' : 'Add',
      wrongT: sn.from === 'saved' ? 'Edit this food' : own ? 'Enter the numbers myself' : 'Wrong numbers? Photograph the label', wrong: () => { const m = (sn.from === 'saved' && this.meals().find((x) => x.n === it.n)) || it; if (own) byHand({ was: sn.from === 'saved' ? it.n : sn.was || '', n: it.n.slice(0, 46), code: sn.code, ...Object.fromEntries(FIELDS.filter((f) => m[f] !== undefined).map((f) => [f, String(m[f])])) }); else this.openCam({ label: true, code: sn.code, name: it.n }); }
    };
  }
  // ---- everything the Food page shows. Its list waits while a finger slides along the week, which covers it
  foodVals() {
    const s = this.state, H = this.H, key = s.roll ? s.roll.key : '', px = (n) => n + 'px', num = (k) => (e) => this.grabNum(k, e), gaps = this.gaps(), show = (n) => String(Math.round(n * 100) / 100);
    const eatNow = (Store.day(this.ck()).eat || []).map((e) => ({ ...e, q: this.portion(e.n) }));
    return {
      ...this.macroVals(eatNow), ...this.barVals(eatNow),
      gap: gaps.length > 0, gapT: s.fill === 'busy' ? 'Estimating' : s.fill === 'fail' ? 'Couldn\u2019t estimate. Try again' : this.gapText(gaps), gapGo: () => this.fillGaps(), flyText: s.flyT, food: s.food, foodSet: (e) => { if (!e.target.value) this.redo = null; this.setState({ food: e.target.value, guess: '' }); }, foodKey: (e) => { if (e.key === 'Enter') { e.preventDefault(); this.addFood(); } }, foodAdd: () => this.addFood(), foodBtn: 'Add', foodOff: false,
      foodIn: () => this.foodFocus(true), foodOut: () => this.foodFocus(false), mealsMin: s.finding || s.food ? px(H) : '0px', meals: s.wk && this.leafing && this.listed ? this.listed : this.listed = this.hits().map(({ m, ask }) => { const x = this.asEaten(m), q = this.portion(x.n), on = key === 'm' + x.n, want = ask && !q ? this.asked(x, ask) : 0, n = q || want; return { id: x.n, n: x.n, info: (n && x.g && !Number.isInteger(tidyQ(n) * 4) ? comma(n * x.g) + (x.ml ? ' ml, ' : ' g, ') : n && x.un ? show(n) + ' ' + x.un[n === 1 ? 0 : 1] + ', ' : '') + this.lineOf(x, n || 1), say: 'How much ' + x.n, open: () => { if (!this.noClick) this.howMuch(x, !!ask, ask); }, grab: num('m' + x.n), chip: () => { if (!this.dragged) this.eat(x.n, q ? -Math.min(this.usual(x), q) : want || this.usual(x)); }, chipSay: q ? 'Remove one portion' : want ? 'Add this much' : 'Add one portion', roll: on, z: on ? 3 : 'auto', top: on ? '-26px' : '2px', h: on ? '96px' : '40px', t: q ? show(q) : '+', tz: show(q).length > 3 ? '23px' : '30px', op: on ? 0 : 1, bg: q || on ? '#FFE500' : 'transparent', fg: q ? '#000' : '#fff', ring: q || on ? 'none' : 'inset 0 0 0 3px #6A6A6A' }; }), mRt: this.mN && !this.portion(this.mN) ? 'Forget' : 'Remove'
    };
  }
}
