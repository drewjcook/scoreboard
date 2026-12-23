/* Food: what you ate, how much, Claude's estimates, and the camera that reads barcodes and labels.
     days/<date>.eat   [{ n: 'Eggs', c, p, k, s, u, q: 3 }], one line per food: calories, protein, carbs, saturated and unsaturated fat for one serving, and how many
     app/main.meals    every food logged before, the same way, with what one serving is, so adding it again is one tap */
const FIELDS = ['c', 'p', 'k', 's', 'u'];   // calories, protein, carbs, saturated and unsaturated fat, per serving
const bite = (m) => { const e = { n: m.n }; FIELDS.concat('g', 'ml').forEach((f) => { if (m[f] !== undefined) e[f] = m[f]; }); return e; };
const EXTRA = ['sv', 'g', 'ml', 'un', 'code', 'la'];   // what one serving is, its weight, whether that's ml, its words ["egg", "eggs"], its barcode, the amount you last had ["g", 140]
const keepExtra = (m) => Object.fromEntries(EXTRA.filter((f) => m && m[f] !== undefined).map((f) => [f, m[f]]));
const amount = (v, max) => { const n = v === '' || v === null || v === undefined ? NaN : Math.round(+v * 10) / 10; return n >= 0 && n <= max ? n : undefined; };
// the ways to say how much: `of` is how many of them make one serving of food x
const UNITS = {
  s: { step: 0.25, by: 0.5, min: 0.25, max: 99, dec: 2, round: 100, of: () => 1 },
  g: { step: 5, by: 10, min: 1, max: 3000, dec: 0, round: 1, of: (x) => x.g, t: 'Grams', w: 'grams' }, ml: { step: 5, by: 10, min: 1, max: 3000, dec: 0, round: 1, of: (x) => x.g, t: 'ml', w: 'ml' },
  oz: { step: 0.5, by: 1, min: 0.5, max: 99, dec: 1, round: 10, of: (x) => x.g / 28.3495, t: 'Ounces', w: 'ounces' }, fl: { step: 0.5, by: 1, min: 0.5, max: 99, dec: 1, round: 10, of: (x) => x.g / 29.5735, t: 'Fl oz', w: 'fl oz' }
};
const tidyQ = (q) => Math.round(q * 1000) / 1000;
// names boiled down so "2 Eggs" finds "Egg": small letters, no accents, no filler, one form for one and many
const SMALL = /^(a|an|and|of|the|with|x|some)$/;
const gist = (t) => t.normalize('NFD').replace(/[\u0300-\u036f'\u2019]/g, '').toLowerCase().split(/[^a-z0-9%]+/).filter((w) => w && !SMALL.test(w)).map((w) => (w.length < 4 || /ss$/.test(w) ? w : w.replace(/ies$/, 'y').replace(/oes$/, 'o').replace(/s$/, '')));
const COUNT = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, half: 0.5 }, WEIGH = { g: 'g', gram: 'g', grams: 'g', oz: 'oz', ounce: 'oz', ounces: 'oz', ml: 'ml' };
const EMPTY = { was: '', n: '', c: '', p: '', k: '', s: '', u: '' };

class Food extends Cardio {
  meals() {   // saved meals first, then anything eaten today that isn't saved
    const saved = Store.data.app.meals || [], eaten = Store.day(this.ck()).eat || [];
    return saved.concat(eaten.filter((e) => !saved.some((m) => m.n === e.n)));
  }
  // what you ate that day on top, then whatever you had most recently. Worked out when the page opens, so nothing moves under a finger
  menu() {
    const day = this.ck(), all = this.meals();
    if (!this.menuAt || this.menuAt.day !== day) {
      const last = this.memo('ateOn', () => { const o = {}, D = Store.data.days; Object.keys(D).sort().forEach((k) => (D[k].eat || []).forEach((e) => { o[e.n] = k; })); return o; }), here = (Store.day(day).eat || []).map((e) => e.n);
      const rank = (n) => (here.includes(n) ? '9' : last[n] || '0');   // '9' sorts after any date, '0' before
      this.menuAt = { day, n: all.map((m) => m.n).sort((a, b) => (rank(a) < rank(b) ? 1 : rank(a) > rank(b) ? -1 : here.indexOf(b) - here.indexOf(a))) };
    }
    const at = new Map(this.menuAt.n.map((n, i) => [n, i])), of = (m) => (at.has(m.n) ? at.get(m.n) : -1);   // anything new since then goes first
    return all.slice().sort((a, b) => of(a) - of(b));
  }
  // while you type, only the foods with every word you've typed so far. A number in front is how much, not part of the name
  hits() {
    const all = this.menu(), q = gist(this.howMany(this.state.food).name);
    if (!q.length) return all;
    return all.filter((m) => { const w = gist(m.n); return q.every((t) => w.some((x) => x.startsWith(t) || (t.length > 3 && x.includes(t)))); });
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
  foundIt() { if (this.state.food) { this.menuAt = null; this.setState({ food: '' }); } }   // back to the whole list, with what you just added on top
  portion(n) { const t = this.state.tmp; if (t && t.key === 'm' + n) return t.v; const e = (Store.day(this.ck()).eat || []).find((x) => x.n === n); return e ? e.q : 0; }
  setPortion(n, q) {
    const m = this.meals().find((x) => x.n === n), eat = (Store.day(this.ck()).eat || []).filter((e) => e.n !== n || q > 0).map((e) => (e.n === n ? { ...e, q } : e));
    if (q > 0 && !eat.some((e) => e.n === n)) eat.push({ ...bite(m), q });
    Store.setDay(this.ck(), { eat: eat.length ? eat : undefined }); this.changed();
    this.to('pb', (Stats.prot(Store.day(this.ck())) || 0) / this.goal(), { k: 120, c: 16 }); this.setState({});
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
        if (!v.cancel && Math.abs(x) > 80) { const one = this.usual(this.meals().find((m) => m.n === g.n)); if (x > 0) this.eat(g.n, one); else if (q) this.eat(g.n, -Math.min(one, q)); else this.forget(g.n); }
        this.sp('meal').done = () => { el.style.transform = ''; el.style.background = ''; const u = this.$('mUnder'); if (u) u.style.visibility = 'hidden'; this.mEl = null; };
        this.sp('meal').v = Math.max(-900, Math.min(900, v.vx)); this.to('meal', 0, { k: 360, c: 30, e: 0.3 });
      }
    };
  }
  forget(n) { Store.setApp({ meals: (Store.data.app.meals || []).filter((m) => m.n !== n) }); this.changed(); this.setState({}); }
  eat(n, by) {
    const was = this.portion(n), q = tidyQ(Math.max(0, Math.min(99, was + by)));
    if (q === was) return;
    const m = this.meals().find((x) => x.n === n);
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
    this.setState({ flyT: '+' + Math.round(m.p * by) + ' g' }); this.setPortion(n, q);
  }
  // Type what you ate; Claude estimates it, looking up a restaurant's or brand's own numbers when you name one
  addFood() {
    const said = this.state.food.trim().slice(0, 200);
    if (!said) return;
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    // one you've had before never goes to Claude again, however many you say you had
    const all = this.meals(), same = all.find((m) => m.n.toLowerCase() === said.toLowerCase()), how = this.howMany(said), key = gist(how.name).join(' ');
    const old = same || (key && all.find((m) => gist(m.n).join(' ') === key && (!how.n || this.unitsOf(m).includes(how.unit))));
    if (old) { this.howMuch(old, true, !same && how.n ? [how.unit, this.fitTo(how.unit, how.n)] : null); return; }
    this.estimate({ text: said });
  }
  // src is { text } or { pic }; note is your correction of an earlier answer
  async estimate(src, note, was, more = {}) {
    const mine = this.shot = {}, on = () => this.shot === mine && this.state.sheet === 'scan', q = note ? { note, was } : {};
    this.scanTo({ step: 'look', say: src.pic ? 'Looking at the photo' : 'Working it out' });
    let got = null, bad = null;
    try { got = (await Net.post(src.pic ? 'photo' : 'food', src.pic ? { image: src.pic, ...q } : { text: src.text, ...q })).got; } catch (e) { bad = e; }
    if (!on()) return;
    const fail = (say, code) => this.setState({ scan: { step: 'fail', say, bad: code, src, code: more.code, label: more.label, name: src.text || '' } });
    if (bad) { fail(bad.say, bad.code); return; }
    const digits = got && got.kind === 'barcode' && Scan.tidy(got.digits, String(got.digits).replace(/\D/g, '').length === 8);
    if (digits) { this.lookUp(digits, on); return; }
    const m = got && got.kind !== 'none' && (got.name || got.kind === 'label') ? this.checked(got) : null;
    if (!m) { fail(src.pic ? 'Claude couldn\u2019t tell what that is. Get closer, with more light.' : 'That didn\u2019t look like food.', 'food'); return; }
    if (got.kind === 'label') { m.n = m.n.slice(0, 46) || more.name || ''; delete m.un; this.show(m, { code: more.code, from: 'label', ask: true }); return; }
    m.n = m.n.slice(0, 30);
    const unit = { oz: 'oz', g: 'g', ml: 'ml', 'fl oz': 'fl' }[got.measure], n = amount(got.count, 50) || 1, use = unit && this.unitsOf(m).includes(unit) ? unit : 's';
    this.show(m, { from: 'claude', ask: true, src, named: m.n, seen: String(got.seen || '').slice(0, 120), web: /^[\w.-]{3,60}$/.test(got.source || '') ? got.source.replace(/^www\./, '') : '', unit: use, val: this.fitTo(use, n * UNITS[use].of(m)) });
  }
  // the sheet that asks how much, already filled in with the likely answer
  show(item, more) { this.setState({ amtT: null }); this.scanTo({ step: 'found', item, unit: 's', val: 1, ...more }); }
  scanTo(scan) { if (this.state.sheet === 'scan') this.setState({ scan }); else this.openSheet('scan', { scan }); }
  // more: you're adding it again, so it opens at the amount you last had. Otherwise it's a change to what's already logged
  howMuch(m, more, said) {
    const la = said || (m.la && this.unitsOf(m).includes(m.la[0]) ? m.la : null);
    if (more || !this.portion(m.n)) { this.setState({ food: '' }); this.show(m, { from: 'saved', ...(la ? { unit: la[0], val: la[1] } : {}) }); return; }
    const q = this.portion(m.n), odd = q && m.g && !Number.isInteger(Math.round(q * 1000) / 250), unit = odd ? (m.ml ? 'ml' : 'g') : 's'; this.setState({ food: '' }); this.show(m, { from: 'saved', had: true, unit, val: this.fitTo(unit, q * UNITS[unit].of(m)) });
  }
  usual(m) { return m && m.la && UNITS[m.la[0]] && (m.la[0] === 's' || m.g) ? tidyQ(m.la[1] / UNITS[m.la[0]].of(m)) || 1 : 1; }   // what one tap adds
  unitsOf(m) { return m && m.g ? (m.ml ? ['s', 'ml', 'fl'] : ['s', 'g', 'oz']) : ['s']; }
  fitTo(unit, v) { const u = UNITS[unit]; return Math.min(u.max, Math.max(1 / u.round, Math.round(v * u.round) / u.round)); }
  servings(s = this.state.scan) { return tidyQ(s.val / UNITS[s.unit].of(s.item)); }
  setUnit(unit) { const s = this.state.scan; if (unit === s.unit) return; this.stopRoll(); this.setState({ amtT: null, scan: { ...s, unit, val: this.fitTo(unit, this.servings(s) * UNITS[unit].of(s.item)) } }); }
  nudge(way) { const s = this.state.scan, { by, min, max } = UNITS[s.unit], v = way < 0 ? Math.ceil(s.val / by - 1) * by : Math.floor(s.val / by + 1) * by; this.stopRoll(); this.setState({ amtT: null, scan: { ...s, val: Math.min(max, Math.max(Math.min(s.val, Math.max(min, by)), v)) } }); }
  typeAmount(t) { const v = +t, s = this.state.scan, u = UNITS[s.unit]; this.setState({ amtT: t, ...(v > 0 && v <= u.max ? { scan: { ...s, val: Math.round(v * 100) / 100 } } : {}) }); }
  // Claude's numbers, kept only if they make sense
  checked(g0) {
    if (!g0) return null;
    const m = { n: String(g0.name || '').trim(), c: amount(g0.calories, 9999), p: amount(g0.protein, 999), k: amount(g0.carbs, 999), s: amount(g0.saturated, 999), u: amount(g0.unsaturated, 999) };
    if (m.c === undefined || m.p === undefined) return null;
    m.c = Math.round(m.c); FIELDS.forEach((f) => { if (m[f] === undefined) delete m[f]; });
    const g = amount(g0.grams, 3000), one = String(g0.unit || '').trim().slice(0, 14), many = String(g0.units || '').trim().slice(0, 14);
    if (g0.serving) m.sv = String(g0.serving).slice(0, 60);
    if (g) { m.g = g; if (g0.drink === true) m.ml = 1; }
    if (one && many && !/^servings?$/i.test(one)) m.un = [one.toLowerCase(), many.toLowerCase()];
    return m;
  }
  freeName(n) { let k = n, i = 2; while (this.meals().some((m) => m.n === k)) k = n + ' (' + i++ + ')'; return k; }
  // foods logged before carbs and fat were tracked, or typed in without them
  gaps() { return (Store.day(this.ck()).eat || []).filter((e) => FIELDS.some((f) => e[f] === undefined)); }
  async fillGaps() {
    const list = this.gaps();
    if (!list.length || this.state.fill === 'busy') return;
    this.setState({ fill: 'busy' });
    const got = await Net.post('gaps', { foods: list.map((e, i) => ({ i, food: e.n, calories: e.c, protein: e.p })) }).then((x) => x.got, () => null);
    let done = 0;
    if (Array.isArray(got)) got.forEach((g) => {
      const e = g && list[g.i], add = g && { k: amount(g.carbs, 999), s: amount(g.saturated, 999), u: amount(g.unsaturated, 999) };
      if (!e || Object.values(add).some((v) => v === undefined)) return;
      const same = (m) => (m.n === e.n && m.c === e.c && m.p === e.p ? { ...add, ...m } : m);
      done++;
      Store.setApp({ meals: (Store.data.app.meals || []).map(same) });
      Object.keys(Store.data.days).forEach((k) => { const eat = Store.data.days[k].eat; if (eat && eat.some((m) => same(m) !== m)) Store.setDay(k, { eat: eat.map(same) }); });
    });
    this.changed(); this.setState({ fill: done ? '' : 'fail' });
  }

  // ----------------- the camera. A barcode held in the frame is picked up by itself; only the button takes a photo
  openCam(opts = {}) {
    if (this.state.cam) this.dropCam();
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    this.stopRoll(); this.shot = null;
    const me = this.camId = {}; this.camFor = opts;
    this.frameTo(opts.label ? 'label' : 'code', true);
    this.sp('cam').done = null; this.place('cam', 0); this.to('cam', 1, { k: 300, c: 32 });
    this.after = async () => {
      const video = this.$('video'), alive = () => { const c = this.state.cam; return this.camId === me && !!c && !c.still && !c.busy; };
      this.$('still').textContent = '';   // the last photo would sit on top of the live picture
      Scan.warm().catch(() => {});
      try {
        const stop = await Scan.camera(video);
        if (!alive()) { stop(); return; }
        this.camStop = stop; this.camNow({ ready: true });
        if (!opts.label) Scan.live(video, alive, (pts) => this.aimed(pts), (code, pts) => this.gotCode(code, pts)).catch(() => {});
      } catch (e) { if (alive()) this.camNow({ err: true }); }
    };
    this.sp('sheet').done = null; this.place('sheet', 0);
    this.setState({ sheet: null, cam: { still: false, ready: false, err: false, hit: false, busy: false, note: null } });
  }
  camNow(more) { if (this.state.cam) this.setState({ cam: { ...this.state.cam, ...more } }); }
  frameTo(what, now) {   // the corners on screen: wide for a barcode, tall for a label
    const W = this.W, H = this.H, w = what === 'label' ? 230 : 290, h = what === 'label' ? Math.min(340, H - 296) : 170, y = what === 'label' && !now ? (H + 70) / 2 : H * 0.42, at = { bx: (W - w) / 2, by: y - h / 2, bw: w, bh: h };
    Object.entries(at).forEach(([k, v]) => (now ? this.place(k, v) : this.to(k, v, { k: 260, c: 24 })));
  }
  aimed(pts) {   // a barcode at the edge of the picture, or far away, isn't what you're pointing at
    if (!pts) return true;
    const X = pts.map((p) => p.x), Y = pts.map((p) => p.y), x = (Math.max(...X) + Math.min(...X)) / 2, y = (Math.max(...Y) + Math.min(...Y)) / 2, s = (n) => this.sp(n).x;
    return Math.max(Math.max(...X) - Math.min(...X), Math.max(...Y) - Math.min(...Y)) > 70 && x > s('bx') - 20 && x < s('bx') + s('bw') + 20 && y > s('by') - 50 && y < s('by') + s('bh') + 50;
  }
  dropCam() { this.camId = null; if (this.camStop) { this.camStop(); this.camStop = null; } }
  closeCam() {   // the picture keeps moving until it's off the screen
    this.camId = null; if (!this.state.cam) { this.dropCam(); return; }
    this.sp('cam').done = () => { this.dropCam(); this.setState({ cam: null }); }; this.to('cam', 0, { k: 340, c: 36, e: 0.004 });
  }
  freeze(canvas) {   // the photo stays put while Claude looks at it
    canvas.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block';
    const box = this.$('still'); if (box) { box.textContent = ''; box.append(canvas); }
    this.dropCam();
  }
  async gotCode(code, pts) {   // nothing is photographed: the corners close on the barcode and the camera stays live while it's looked up
    if (pts) {
      const X = pts.map((p) => p.x), Y = pts.map((p) => p.y), pad = 22, o = { k: 420, c: 26 };
      const w = Math.max(120, Math.max(...X) - Math.min(...X) + pad * 2), h = Math.max(90, Math.max(...Y) - Math.min(...Y) + pad * 2);
      this.to('bx', (Math.max(...X) + Math.min(...X)) / 2 - w / 2, o); this.to('by', (Math.max(...Y) + Math.min(...Y)) / 2 - h / 2, o); this.to('bw', w, o); this.to('bh', h, o);
    }
    if (navigator.vibrate) navigator.vibrate(12);
    this.camNow({ hit: true });
    const me = this.shot = {}, on = () => this.shot === me && !!this.state.cam && !this.state.cam.still && !this.state.cam.busy && !this.state.sheet;
    this.later(() => { if (on() && this.state.cam.hit) this.camNow({ note: { t: 'Looking it up' } }); }, 700);
    const [r] = await Promise.all([this.fromCode(code), new Promise((ok) => this.later(ok, 380))]);
    if (!on()) return;
    if (r.kept) { this.howMuch(r.kept, true); this.closeCam(); return; }
    if (r.item) { this.show(r.item, { code, from: r.from }); this.closeCam(); return; }
    // not in either list: the same camera is now ready for the label, whenever you are
    this.camFor = { label: true, code }; this.frameTo('label'); this.camNow({ hit: false, note: { t: 'Not in the food lists', p: r.say || 'Photograph the nutrition label instead. Next time, the barcode is enough.', code } });
  }
  async snap() {
    const v = this.$('video'), me = this.camId, opts = this.camFor;
    if (!v || !v.videoWidth || this.state.cam.still || this.state.cam.busy) return;
    this.shot = null; this.camNow({ busy: true, hit: false, note: null });
    const pic = await Scan.sharp(v, () => this.camId === me);
    if (!pic || this.camId !== me || !this.state.cam) return;
    const send = Scan.jpeg(pic);
    this.freeze(pic); this.move(this.$('still'), [{ filter: 'brightness(4)' }, { filter: 'brightness(1)' }], { duration: 260, easing: 'ease-out' });
    this.camNow({ still: true, busy: false });
    this.estimate({ pic: send }, '', null, opts);
  }
  async photoFile(file) {
    const opts = this.camFor || {}, me = this.shot = {}, img = await Scan.open(file).catch(() => null);
    if (this.shot !== me || !this.state.cam) return;
    if (!img) { this.scanTo({ step: 'fail', say: 'That photo wouldn\u2019t open. Try another one.' }); return; }
    img.alt = ''; this.freeze(img); this.camNow({ still: true, err: false, hit: false, note: null });
    if (!opts.label) { this.scanTo({ step: 'look', say: 'Looking at the photo' }); const code = await Scan.read(img).catch(() => null), on = () => this.shot === me && this.state.sheet === 'scan'; if (!on()) return; if (code) { this.lookUp(code, on); return; } }
    this.estimate({ pic: Scan.jpeg(img) }, '', null, opts);
  }
  drawCam() {
    const c = this.$('cam'), m = this.$('mark'), sh = this.$('sheet'), up = sh ? -Math.max(0, Math.min(1, this.sp('sheet').x)) * sh.offsetHeight / 2 : 0;
    if (!c) return;
    this.$('still').style.transform = 'translateY(' + up.toFixed(1) + 'px)';
    c.style.transform = 'translateY(' + ((1 - this.sp('cam', 0).x) * 104).toFixed(3) + '%)';
    m.style.transform = 'translate(' + this.sp('bx').x.toFixed(1) + 'px,' + (this.sp('by').x + up).toFixed(1) + 'px)'; m.style.width = Math.max(60, this.sp('bw').x).toFixed(1) + 'px'; m.style.height = Math.max(60, this.sp('bh').x).toFixed(1) + 'px';
  }
  // a barcode scanned before is your own version; then the list in the app; then Open Food Facts
  async fromCode(code) {
    const kept = (Store.data.app.meals || []).find((m) => m.code === code); let lost = false;
    if (kept) return { kept };
    try { const item = await Scan.find(code); if (item) return { item, from: 'list' }; } catch (e) { lost = true; }
    try { const { got } = await Net.get('code?c=' + code); if (got) return { item: got, from: 'off' }; } catch (e) { lost = lost || e.code === 'offline'; }
    return lost ? { say: 'The food lists didn\u2019t load. Check your signal, or photograph the nutrition label.' } : {};
  }
  async lookUp(code, on) {   // for a barcode found in a photo, where the sheet is already open
    this.setState({ scan: { step: 'look', say: 'Looking it up' } });
    const r = await this.fromCode(code);
    if (!on()) return;
    if (r.kept) this.howMuch(r.kept, true); else if (r.item) this.show(r.item, { code, from: r.from }); else this.setState({ scan: { step: 'missing', code, say: r.say || '' } });
  }
  // the same food logged before under this name: near enough the same calories by weight, or by serving when there's no weight
  twin(it) { const m = this.meals().find((x) => x.n.toLowerCase() === it.n.trim().toLowerCase()); if (!m) return null; const by = m.g && it.g, a = by ? m.c / m.g : m.c, b = by ? it.c / it.g : it.c; return Math.abs(a - b) <= Math.max(a, b) * 0.15 ? { m, k: by ? it.g / m.g : 1 } : null; }
  scanAdd() {
    const s = this.state.scan, { item, code } = s, n = item.n.trim(), q = this.servings(s);
    if (!n) { this.setState({ scan: { ...s, bare: true } }); return; }
    const la = [s.unit, s.val], done = (name, qty) => { this.setState({ food: '' }); Store.setApp({ meals: (Store.data.app.meals || []).map((m) => (m.n === name ? { ...m, la } : m)) }); this.changed(); this.closeSheet(() => { this.eat(name, qty); this.menuAt = null; }); };
    if (s.from === 'saved') { if (s.had) { const by = tidyQ(q - this.portion(n)); this.closeSheet(() => { if (by) this.eat(n, by); }); } else done(n, q); return; }
    const old = Store.data.app.meals || [], at = old.findIndex((m) => code && m.code === code), tw = code ? null : this.twin(item);
    if (tw) { done(tw.m.n, tidyQ(q * tw.k)); return; }
    const name = at >= 0 && old[at].n === n ? n : this.freeName(n), m = { ...bite({ ...item, n: name }), ...keepExtra(item), ...(code ? { code } : {}) };
    Store.setApp({ meals: [m].concat(old.filter((_, i) => i !== at)) }); this.changed();
    done(name, q);
  }
  saveMeal() {
    const f = this.state.meal, m = { n: f.n.trim(), c: amount(f.c, 9999), p: amount(f.p, 999), k: amount(f.k, 999), s: amount(f.s, 999), u: amount(f.u, 999) };
    if (!m.n || m.c === undefined || m.p === undefined) { this.setState({ guess: 'Fill in at least the name, calories and protein.' }); return; }
    FIELDS.forEach((k) => { if (m[k] === undefined) delete m[k]; });
    const meals = (Store.data.app.meals || []).slice(), i = meals.findIndex((x) => x.n === f.was);
    if (i >= 0) meals[i] = { ...m, ...keepExtra(meals[i]) }; else meals.unshift({ ...m, ...(f.code ? { code: f.code } : {}) });
    Store.setApp({ meals });
    const eat = Store.day(this.ck()).eat;
    if (f.was && eat && eat.some((e) => e.n === f.was)) Store.setDay(this.ck(), { eat: eat.map((e) => (e.n === f.was ? { ...m, ...(e.g ? { g: e.g } : {}), ...(e.ml ? { ml: 1 } : {}), q: e.q } : e)) });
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
  // ---- everything the Food page shows
  goal() { const t = this.state.tmp; return t && t.key === 'goal' ? t.v : Store.data.app.goal || this.proteinFor() || 160; }
  foodVals() {
    const s = this.state, H = this.H, key = s.roll ? s.roll.key : '', px = (n) => n + 'px', num = (k) => (e) => this.grabNum(k, e), reel = (...a) => this.reel(...a), gaps = this.gaps(), show = (n) => String(Math.round(n * 100) / 100);
    const D = Store.day(this.ck()), eatNow = (D.eat || []).map((e) => ({ ...e, q: this.portion(e.n) })), prot = Math.round(eatNow.reduce((a, e) => a + e.p * e.q, 0)), cal = Math.round(eatNow.reduce((a, e) => a + e.c * e.q, 0));
    const sum3 = (...f) => Math.round(eatNow.reduce((a, e) => a + f.reduce((b, x) => b + (e[x] || 0), 0) * e.q, 0)), F = this.fuel(), C = this.calGoal(), carbs = sum3('k'), fat = F.f ? sum3('u', 's') : sum3('u'), full = (n, of) => 'scaleX(' + (of ? Math.min(1, n / of) : 0).toFixed(4) + ')';   // one fat target covers both kinds
    return {
      prT: s.cback ? 'Protein, ' + this.dated(this.ck(), 'short') : 'Protein today', prOp: key === 'goal' ? 0.25 : 1, prR: reel(prot, 3), goalT: 'of ' + this.goal() + ' g', goalOp: key === 'goal' ? 0 : 1, onGoal: key === 'goal', calK: reel(Math.floor(cal / 1000), 2).map((q) => (cal >= 1000 ? q : { ...q, w: '0em', p: '0em', m: '0em' })), calC: cal >= 1000 ? '.2em' : '0em', calR: reel(cal % 1000, 3, cal >= 1000), kR: reel(carbs, 3), uR: reel(fat, 3), sR: reel(sum3('s'), 3),
      fuelCols: C || F.k || F.f ? '1.25fr 1.25fr 1fr .7fr' : 'auto auto auto auto', calL: C ? 'of ' + comma(C) + ' cal' : 'calories', kL: F.k ? 'of ' + F.k + ' g carbs' : 'carbs', uL: F.f ? 'of ' + F.f + ' g fat' : 'unsat fat', calB: !!C, kB: !!F.k, uB: !!F.f, calX: full(cal, C), kX: full(carbs, F.k), uX: full(fat, F.f),
      fuelSay: comma(cal) + (C ? ' of ' + comma(C) : '') + ' calories, ' + carbs + (F.k ? ' of ' + F.k : '') + ' g of carbs, ' + fat + (F.f ? ' of ' + F.f + ' g of fat, ' : ' g of unsaturated fat, ') + sum3('s') + ' g of saturated fat. Food targets',
      gap: gaps.length > 0, gapT: s.fill === 'busy' ? 'Estimating' : s.fill === 'fail' ? 'Couldn\u2019t estimate. Try again' : 'Fill in carbs and fat for ' + (gaps.length === 1 ? gaps[0].n : gaps.length + ' foods'), gapGo: () => this.fillGaps(), flyText: s.flyT, food: s.food, foodSet: (e) => this.setState({ food: e.target.value, guess: '' }), foodKey: (e) => { if (e.key === 'Enter') { e.preventDefault(); this.addFood(); } }, foodAdd: () => this.addFood(), foodBtn: 'Add', foodOff: false,
      foodIn: () => this.foodFocus(true), foodOut: () => this.foodFocus(false), mealsMin: s.finding || s.food ? px(H) : '0px', meals: this.hits().map((x) => { const q = this.portion(x.n), on = key === 'm' + x.n; return { id: x.n, n: x.n, info: (q && x.g && !Number.isInteger(tidyQ(q) * 4) ? comma(q * x.g) + (x.ml ? ' ml, ' : ' g, ') : q && x.un ? show(q) + ' ' + x.un[q === 1 ? 0 : 1] + ', ' : '') + comma(x.c * (q || 1)) + ' cal, ' + Math.round(x.p * (q || 1)) + ' g protein', say: 'How much ' + x.n, open: () => { if (!this.noClick) this.howMuch(x); }, grab: num('m' + x.n), chip: () => { if (!this.dragged) this.eat(x.n, q ? -Math.min(this.usual(x), q) : this.usual(x)); }, chipSay: q ? 'Remove one portion' : 'Add one portion', roll: on, z: on ? 3 : 'auto', top: on ? '-26px' : '2px', h: on ? '96px' : '40px', t: q ? show(q) : '+', tz: show(q).length > 3 ? '23px' : '30px', op: on ? 0 : 1, bg: q || on ? '#FFE500' : 'transparent', fg: q ? '#000' : '#fff', ring: q || on ? 'none' : 'inset 0 0 0 3px #6A6A6A' }; }), mRt: this.mN && !this.portion(this.mN) ? 'Forget' : 'Remove'
    };
  }
}
