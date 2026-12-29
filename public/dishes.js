/* How much there is, from a photo. The camera button on a food logged before only asks how much of each thing there is today,
   because what's in it is already known. A bowl or plate that was measured once is the ruler.
     app/main.dishes   [{ n: 'Blue bowl', w: 6.5, v: 2.5 }]: inches across, and cups it holds. A plate has no v, a lunch box may have no w
     dish              on a saved food, the one it was in last time
     state.dish        the one picked for this photo, by its name. '' is none
     state.dishEd      the one being measured: { was, n, w, v }. was is '' for a new one
     this.camFor.of    the sheet the camera was opened from, as it was */
const DISH = { w: { key: 'across', id: 'dish-w', box: 'rollR', at: 6, min: 1, max: 40, say: 'Inches across' }, v: { key: 'holds', id: 'dish-v', box: 'rollV', at: 2, min: 0.25, max: 40, say: 'Cups it holds' } };
const DISH_NAME = 20, DISHES = 12;
// an amount from a photo, no finer than it can be: in cups to the quarter when it's near one, and otherwise the way that thing goes up and down
const roughly = (i, w, v) => {
  if (w === 'cup') { const q = Math.round(v * 4) / 4, by = v < 1 ? 20 : 10; return q && Math.abs(q - v) <= 0.04 ? q : Math.max(0.05, Math.round(v * by) / by); }
  const { step, by } = pace(i, w), s = w === 'x' ? by : step; return Math.max(s, Math.round(v / s) * s);
};

class Dishes extends Camera {
  dishes() { return Store.data.app.dishes || []; }
  dishOf(n) { return n ? this.dishes().find((d) => d.n === n) : undefined; }

  // ----------------- the camera, for a food that's already there
  measure() { if (this.noClick) return; this.openCam({ of: { ...this.pot(), open: null, mixT: null } }); }
  openCam(opts = {}) {
    const up = !!this.state.cam && this.sp('cam').t === 1, { of } = opts;
    super.openCam(opts);
    if (up) return;
    const last = of ? of.dish === undefined ? of.item.dish : of.dish : '', dish = this.dishOf(last) ? last : '';
    this.setState({ dish }); this.dishTop = dish;   // the last one it was in is picked, and first in the row
  }
  async estimate(src, more = {}) {
    if (src.pic) src = { ...src, dish: this.state.dish };
    if (!more.of) { super.estimate(src, more); return; }
    const { of } = more, it = of.item, mine = this.shot = {}, on = () => this.shot === mine && this.state.sheet === 'scan', rows = it.mix && it.mix.map((i, k) => ({ i, k })).filter(({ i }) => i.q > 0);
    this.scanTo({ step: 'look', say: 'Looking at the photo' });
    const ask = { image: src.pic, text: src.text || undefined, dish: this.dishOf(src.dish) };
    let got = null, bad = null;
    try {
      got = (await (rows ? Net.post('amounts', { ...ask, of: it.n, parts: rows.map(({ i }) => ({ name: i.n, amount: muchOf(i), unit: wordFor(i, wayOf(i), 2), grams: i.g && Math.round(i.g * i.q) })) })
        : Net.post('photo', { ...ask, parts: true, known: { name: it.n, serving: it.sv, grams: it.g, calories: it.c } }))).got;
    } catch (e) { bad = e; }
    if (!on()) return;
    const now = bad ? null : rows ? this.portions(it, rows, got) : this.portioned(of, got);
    if (!now) { this.setState({ scan: { step: 'fail', say: bad ? bad.say : 'Claude couldn\u2019t see how much there is. Get closer, with more light.', bad: bad ? bad.code : 'food', src, more } }); return; }
    this.setState({ amtT: null }); this.scanTo({ ...of, val: 1, unit: 's', add: '', addS: '', dish: src.dish, ...now });
  }
  // One amount for each thing in it. What Claude couldn't see stays as it was, in gray until it's opened
  portions(it, rows, got) {
    const said = new Map((got && Array.isArray(got.parts) ? got.parts : []).filter((p) => p && typeof p.amount === 'number').map((p) => [p.i, p.amount])), mix = it.mix.slice(); let seen = 0;
    rows.forEach(({ i: { dim, ...i }, k }, n) => {
      const v = said.get(n), w = wayOf(i);
      if (v === 0) mix[k] = { ...i, q: 0, was: i.q };
      else if (v > 0 && v <= pace(i, w).max) { mix[k] = { ...i, q: roughly(i, w, v) / allOf(i, w) }; seen++; } else mix[k] = { ...i, dim: 1 };
    });
    return seen ? { item: remade(it, mix) } : null;
  }
  // A food saved before the app kept what's in it gets a list now. One that's a single thing stays as it is, and only how much of it there is changes: eggs are counted, chicken is weighed
  portioned(of, got) {
    const m = got && got.kind === 'food' ? this.checked(got) : null, it = of.item, n = m && (amount(got.count, 50) || 1);
    if (!m) return null;
    if (m.mix && it.un && !it.code) return { grown: true, item: { ...remade(it, m.mix.map((i) => ({ ...i, q: n }))), ...(m.sv ? { sv: m.sv } : {}) } };
    const q = it.g && m.g ? m.g * n / it.g : it.c ? m.c * n / it.c : 0, near = Math.round(q * 4) / 4, unit = of.unit !== 's' ? of.unit : it.ml ? 'ml' : 'g';
    if (!(q > 0)) return null;
    if (!it.g || (of.unit === 's' && it.un && near && Math.abs(near - q) < q * 0.08)) return { unit: 's', val: this.fitTo('s', it.g ? near : Math.max(0.1, Math.round(q * 10) / 10)) };
    const v = q * UNITS[unit].of(it), s = v < 20 ? Math.min(1, UNITS[unit].step) : UNITS[unit].step; return { unit, val: this.fitTo(unit, Math.max(s, Math.round(v / s) * s)) };
  }

  // ----------------- measuring one
  openDish(d) { if (this.noClick) return; this.openSheet('dish', { dishEd: d ? { ...d, was: d.n } : { was: '', n: '' }, dishT: null }); }
  dishSet(patch, dishT = null) { this.setState({ dishEd: { ...this.state.dishEd, ...patch }, dishT }); }
  dishCfg(key) { const f = key === 'across' ? 'w' : 'v', D = DISH[f], v = this.state.dishEd[f] || D.at; return { v, step: 0.25, min: Math.min(D.min, v), max: D.max, px: 18, u: 36, sh: 0.72, box: D.box, dec: 2, put: (x) => ({ dishEd: { ...this.state.dishEd, [f]: x } }) }; }
  dishNudge(f, way) {   // the first tap starts it at an ordinary size
    this.stopRoll(); const D = DISH[f], v = this.state.dishEd[f], to = !v ? D.at : (way < 0 ? Math.ceil(v * 4 - 1 - 1e-6) : Math.floor(v * 4 + 1 + 1e-6)) / 4;
    this.dishSet({ [f]: Math.min(D.max, Math.max(D.min, to)) });
  }
  dishType(f, t) { const v = +t; if (t && !(v > 0 && v <= DISH[f].max)) this.setState({ dishT: { f, t } }); else this.dishSet({ [f]: t ? cent(v) : undefined }, { f, t }); }
  dishSave() {
    this.stopRoll(); const { was, n: typed, w, v } = this.state.dishEd, n = oneLine(typed), go = (id) => { const e = this.el.querySelector('#' + id); if (e) e.focus(); };
    if (!n) { go('dish-name'); return; } if (!w && !v) { go(DISH.w.id); return; }
    const d = { n, ...(w ? { w } : {}), ...(v ? { v } : {}) }, all = this.dishes(), at = all.findIndex((x) => x.n === (was || n));
    Store.setApp({ dishes: at < 0 ? all.concat(d) : all.map((x, k) => (k === at ? d : x)) }); this.changed(); this.setState({ dish: n }); this.sheetDown();
  }
  dishDrop() { const { was } = this.state.dishEd; Store.setApp({ dishes: this.dishes().filter((d) => d.n !== was) }); this.changed(); if (this.state.dish === was) this.setState({ dish: '' }); this.sheetDown(); }

  // ----------------- everything they show
  scanVals() {
    const v = super.scanVals(), sn = this.state.scan || {}, lens = v.found && sn.from === 'saved', of = (sn.more || {}).of;
    return { ...v, lensOn: lens, lensCols: lens ? '72px 1fr' : '1fr', lens: () => this.measure(), byHandT: of ? 'Leave it as it was' : 'Enter the numbers', ...(of ? { byHand: () => this.scanTo(of) } : {}) };
  }
  camVals() {
    const v = super.camVals(), s = this.state, cam = s.cam || {}, of = cam && this.camFor && this.camFor.of, all = this.dishes(), some = all.length > 0, box = (on) => ({ on, bg: on ? '#fff' : '#000', fg: on ? '#000' : '#fff' });
    const row = !s.cam || !(of || (cam.ask && some)) ? [] : all.filter((d) => d.n === this.dishTop).concat(all.filter((d) => d.n !== this.dishTop)).map((d) => ({ id: d.n, n: d.n, say: d.n, ...box(d.n === s.dish), go: () => { if (s.dish === d.n) this.openDish(d); else this.setState({ dish: d.n }); } }))
      .concat(some ? [{ id: ' none', n: 'None', say: 'None', ...box(!s.dish), go: () => this.setState({ dish: '' }) }] : [], all.length < DISHES ? [{ id: ' new', n: some ? '+' : 'Add a bowl or plate', say: 'Add a bowl or plate', ...box(false), on: undefined, go: () => this.openDish() }] : []);
    const e = s.dishEd || {}, open = s.sheet === 'dish', name = oneLine(e.n || ''), typing = s.dishT, words = { w: 'in across', v: e.v && e.v <= 1 ? 'cup' : 'cups' }, key = s.roll ? s.roll.key : '', wide = (f) => (e[f] || DISH[f].at).toFixed(2), big = (f) => (key === DISH[f].key ? wide(f) : e[f] ? inParts(e[f], 'cup') : '--'), room = this.W - 40 - 144 - 12;
    const k = Math.min(1, ...['w', 'v'].map((f) => room / (this.wideAs(wide(f), 64) + this.wideAs(' ' + words[f], 34))));   // as big as 6.75 allows, which is what 6 and 3/4 is while it rolls
    return {
      ...v, dishRow: row, dishLive: row.length > 0 && !cam.still && !cam.err, dishAsk: row.length > 0 && !!cam.ask, dishOp: s.descOn ? 0 : 1, dishPe: s.descOn ? 'none' : 'auto',
      descIn: () => { v.descIn(); this.setState({ descOn: true }); }, descOut: () => { v.descOut(); this.setState({ descOn: false }); },
      noX: open ? 'none' : v.noX, ...(row.length && v.barY !== 'none' ? { barY: 'translateY(230px)' } : {}),
      ...(of ? { markOp: 0, camNote: true, noteT: of.item.n, noteHand: false, snapSay: 'Photograph ' + of.item.n, camClose: () => { v.camClose(); this.openSheet('scan', { scan: of }); } } : {}),
      shDish: open, dishNew: open && !e.was, dishN: e.n || '', dishName: (x) => this.dishSet({ n: x.target.value.slice(0, DISH_NAME) }), dishKey: (x) => { if (x.key === 'Enter') { x.preventDefault(); x.target.blur(); } },
      dishRows: !open ? [] : ['w', 'v'].map((f) => {
        const D = DISH[f], roll = key === D.key, on = typing && typing.f === f;
        return { id: f, box: D.box, inp: D.id, v: big(f), u: words[f], ink: e[f] ? '#000' : '#767676', fs: Math.floor(64 * k) + 'px', us: Math.floor(34 * k) + 'px', vOp: roll || on ? 0 : 1, uOp: on ? 0 : 1, roll, t: on ? typing.t : e[f] ? String(e[f]) : '', tInk: on ? '#000' : 'transparent', say: D.say, lessSay: D.say + ', less', moreSay: D.say + ', more',
          less: () => this.dishNudge(f, -1), more: () => this.dishNudge(f, 1), grab: (x) => this.grabNum(D.key, x), type: (x) => this.dishType(f, x.target.value.replace(',', '.').replace(/[^0-9.]/g, '').slice(0, 5)), blur: () => this.setState({ dishT: null }), keys: this.arrows(() => this.dishNudge(f, 1), () => this.dishNudge(f, -1)) };
      }),
      dishGoT: !name ? 'Name it first' : !e.w && !e.v ? 'Give it a size' : 'Save', dishGo: () => this.dishSave(), dishOld: !!e.was, dishGoneT: 'Remove ' + (e.was || ''), dishGone: () => this.dishDrop()
    };
  }
}
