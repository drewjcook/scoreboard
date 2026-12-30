/* Your macros: which food numbers someone follows, which one is the big one on Food, and what they're aiming for.
     app/main.macros   { on: ['c', 'p', 'k', 'u', 's'], top: 'p' }, only once someone has changed it. Until then, what everyone starts with
     app/main.goal     the protein someone set, as it always was
     app/main.target   { c: 2700, k: 300, f: 85 }, the rest, each only if it was set. One that's unchecked keeps its number for later
   A target is the app's own number, shown gray, until someone types theirs. Nothing is ever said about going past one. */
const MACRO = {   // n name, t under the number, w read aloud, u unit, lo and hi what a target can be, by one step of a finger, at where sliding starts when there's no target
  c: { n: 'Calories', t: 'cal', w: 'calories', u: '', lo: 1500, hi: 9000, by: 50, at: 2000, c: '#fff' },
  p: { n: 'Protein', t: 'protein', w: 'protein', u: 'g', lo: 40, hi: 400, by: 5, at: 160, c: '#FFE500' },
  k: { n: 'Carbs', t: 'carbs', w: 'carbs', u: 'g', lo: 10, hi: 900, by: 5, at: 250, c: '#4C93FF' },
  net: { n: 'Net carbs', t: 'net carbs', w: 'net carbs', u: 'g', lo: 5, hi: 900, by: 5, at: 100, c: '#4C93FF' },   // carbs without the fiber
  f: { n: 'Fat', t: 'fat', w: 'fat', u: 'g', lo: 10, hi: 400, by: 5, at: 70, c: '#35D07F' },   // both kinds together
  u: { n: 'Unsat fat', t: 'unsat fat', w: 'unsaturated fat', u: 'g', lo: 5, hi: 300, by: 5, at: 45, c: '#35D07F' },
  s: { n: 'Sat fat', t: 'sat fat', w: 'saturated fat', u: 'g', lo: 5, hi: 200, by: 1, at: 20, c: '#FF8A5C' },
  fi: { n: 'Fiber', t: 'fiber', w: 'fiber', u: 'g', lo: 5, hi: 150, by: 1, at: 30, c: '#C79BFF' },
  su: { n: 'Sugar', t: 'sugar', w: 'sugar', u: 'g', lo: 5, hi: 500, by: 5, at: 50, c: '#FF9EC8' },
  na: { n: 'Sodium', t: 'mg sodium', w: 'sodium', u: 'mg', lo: 500, hi: 10000, by: 100, at: 2300, c: '#9FE8F0' }
};
const MADE = { k: ['k'], net: ['k', 'fi'], f: ['u', 's'], u: ['u'], s: ['s'], fi: ['fi'], su: ['su'], na: ['na'] };   // what a food needs to have for each to be right
const NEWER = ['fi', 'su', 'na'];   // foods logged before these were kept don't have them
// one of them for one serving of a food, or undefined when it isn't known
const bitOf = (e, k) => (k === 'f' ? (e.u === undefined && e.s === undefined ? undefined : (e.u || 0) + (e.s || 0)) : k === 'net' ? (e.k === undefined || e.fi === undefined ? undefined : Math.max(0, e.k - e.fi)) : e[k]);
const knows = (eat, k) => eat.some((e) => (MADE[k] || []).every((f) => e[f] !== undefined));   // without this it shows -- and not 0, which would be a guess
const sumOf = (eat, k) => (eat || []).reduce((a, e) => a + (bitOf(e, k) ?? ((k === 'net' && e.k) || 0)) * e.q, 0);   // for net carbs, all of a food's carbs count until its fiber is known

class Macros extends You {
  macros() {
    const app = Store.data.app, m = app.macros, on = m && Array.isArray(m.on) ? Object.keys(MACRO).filter((k) => m.on.includes(k)) : [];
    if (on.length) return { on, top: on.includes(m.top) ? m.top : on[0] };
    return { on: ['c', 'p', 'k'].concat(app.target && app.target.f ? 'f' : 'u', 's'), top: 'p' };
  }
  setMacros(on, top) { Store.setApp({ macros: { on, top } }); this.changed(); this.level(); this.setState({ fuS: null }); }
  tickMacro(k) {
    const { on, top } = this.macros(), has = on.includes(k), next = Object.keys(MACRO).filter((x) => (x === k ? !has : on.includes(x)));
    if (!next.length) { this.setState({ fuS: { k, t: 'Keep at least one' } }); return; }
    this.setMacros(next, next.includes(top) ? top : next[0]);
  }
  wanted() { return [...new Set(this.macros().on.flatMap((k) => MADE[k] || []))]; }

  // ----------------- targets
  fuel() { const app = Store.data.app, all = { ...app.target, p: app.goal }; return Object.fromEntries(this.macros().on.filter((k) => all[k]).map((k) => [k, all[k]])); }   // only the ones they set, and still follow
  fuelSum() { const t = this.fuel(), n = t.p && t.k && t.f ? Math.round((t.p * 4 + t.k * 4 + t.f * 9) / 10) * 10 : 0; return n >= 1500 ? n : null; }   // calories from the other three
  calGoal() { return this.fuel().c || this.fuelSum(); }
  aimAt(k) { return this.fuel()[k] || (k === 'c' ? this.fuelSum() || this.eatAbout() : k === 'p' ? this.proteinFor() || 160 : null); }
  bigAim() { const t = this.state.tmp; return t && t.key === 'goal' ? t.v : this.aimAt(this.macros().top); }
  bigFill() { const aim = this.bigAim(); return aim ? sumOf(Store.day(this.ck()).eat, this.macros().top) / aim : 0; }
  setFuel(k, v) {   // v undefined: back to the app's own
    const app = Store.data.app, t = { ...app.target, [k]: v }; if (v === undefined) delete t[k];
    Store.setApp(k === 'p' ? { goal: v } : { target: Object.keys(t).length ? t : undefined, ...(k === 'f' && !app.macros ? { macros: this.macros() } : {}) }); this.changed(); this.level();   // Fat stays checked when its target goes
  }
  openFuel() { this.openSheet('fuel', { up: '', fu: null, fuS: null }); }
  fuelIn(k, box) { const v = this.fuel()[k]; this.setState({ fu: { k, t: v ? String(v) : '' }, fuS: null }, () => { if (document.activeElement === box) box.setSelectionRange(0, 9); }); }
  fuelOut() {
    const q = this.state.fu; if (!q) return;
    const M = MACRO[q.k], v = +q.t || 0, to = v ? Math.max(M.lo, Math.min(M.hi, v)) : undefined;
    if (to !== this.fuel()[q.k]) this.setFuel(q.k, to);
    this.setState({ fu: null, fuS: v && to !== v ? { k: q.k, t: 'Can\u2019t go ' + (v < M.lo ? 'below ' : 'above ') + comma(to) + (M.u ? ' ' + M.u : '') } : null });
  }

  // ----------------- on Food
  // how wide each column has to be for the numbers under the big one, or for a food's own. As many across as fit, with the rows as even as they can be
  inCols(list, size, room) {
    const pen = (t) => { this.wideAs('', 1); this.pen.font = "500 16px 'Sofia Sans Condensed', 'Arial Narrow', sans-serif"; return this.pen.measureText(t).width; }, W = list.map(([v, t]) => Math.max(this.wideAs(v, size), pen(t)) + 1);
    for (let most = 4; ; most--) {
      const across = Math.ceil(W.length / Math.ceil(W.length / most)), col = Array.from({ length: across }, (_, i) => Math.max(...W.filter((w, j) => j % across === i)));
      if (col.reduce((a, w) => a + w, 0) + 12 * (across - 1) <= room || most === 2) return col;
    }
  }
  rolled(n) { const big = n >= 1000; return { K: this.reel(Math.floor(n / 1000), 2).map((q) => (big ? q : { ...q, w: '0em', p: '0em', m: '0em' })), C: big ? '.2em' : '0em', Co: big ? 1 : 0, R: this.reel(n % 1000, 3, big) }; }   // the columns of a number with a comma in it
  macroVals(eat) {
    const s = this.state, { on, top } = this.macros(), t = this.fuel(), M = MACRO[top], room = this.W - 40, none = (k) => eat.length > 0 && !knows(eat, k);
    const small = on.filter((k) => k !== top).map((k) => { const m = MACRO[k], n = Math.round(sumOf(eat, k)), of = k === 'c' ? this.calGoal() : t[k]; return { id: k, ...this.rolled(n), none: none(k), some: !none(k), g: m.u === 'g', t: of ? 'of ' + comma(of) + (m.u && k !== 'na' ? ' ' + m.u : '') + ' ' + m.t : k === 'c' ? 'calories' : m.t, bar: !!of, c: m.c, x: 'scaleX(' + (of ? Math.min(1, n / of) : 0).toFixed(4) + ')', say: (none(k) ? 'Not known' : comma(n)) + (of ? ' of ' + comma(of) : '') + (k === 'c' ? ' calories' : (m.u === 'g' ? ' g of ' : ' mg of ') + m.w) }; });
    const col = small.length ? this.inCols(small.map((x) => [x.g ? '00 g' : '0,000', x.t]), 38, room) : [], even = Math.max(...col) <= (room - 12 * (col.length - 1)) / col.length, aim = this.bigAim(), on2 = s.roll && s.roll.key === 'goal';
    return {
      prT: M.n + (s.cback ? ', ' + this.dated(this.ck(), 'short') : ' today'), prOp: on2 ? 0.25 : 1, pr: { ...this.rolled(Math.round(sumOf(eat, top))), none: none(top), some: !none(top) }, goalT: aim ? 'of ' + comma(aim) + (M.u ? ' ' + M.u : '') : top === 'c' ? 'calories' : M.u === 'g' ? 'grams' : 'milligrams', goalOp: on2 ? 0 : 1, onGoal: !!on2,
      small, smallOn: small.length > 0, smallCols: small.length > 2 && small.length === col.length && !small.some((x) => x.bar) ? 'repeat(' + col.length + ', auto)' : even ? 'repeat(' + col.length + ', 1fr)' : col.map((w) => w.toFixed(1) + 'fr').join(' '), smallSay: small.map((x) => x.say).join(', ') + '. Your macros'
    };
  }
  // a food's own numbers, before it's added: in one row if they fit
  partVals(it, q) {
    const parts = this.macros().on.map((k) => { const v = bitOf(it, k), m = MACRO[k]; return { n: m.n, v: v === undefined ? '--' : comma(v * q) + (m.u ? ' ' + m.u : '') }; }), list = parts.map((x) => [x.v, x.n]), room = this.W - 40;
    const one = list.reduce((a, x) => a + this.inCols([x], 36, room)[0], 0) + 6 * (list.length - 1) <= room;
    return { parts, partCols: 'repeat(' + (one ? list.length : this.inCols(list, 36, room).length) + ', auto)' };
  }
  // the two numbers under a food's name: calories and the big one, or the next one they follow
  lineOf(x, q) {
    const { on, top } = this.macros(), two = [...new Set((on.includes('c') ? ['c'] : []).concat(top, on))].slice(0, 2);
    return two.map((k) => { const v = bitOf(x, k), m = MACRO[k]; return v === undefined ? '' : comma(v * q) + ' ' + (m.u === 'g' ? 'g ' : '') + m.t; }).filter(Boolean).join(', ');
  }

  // ----------------- the sheet
  fuelVals() {
    const s = this.state, { on, top } = this.macros(), t = this.fuel(), open = s.sheet === 'fuel', sum = open ? this.fuelSum() : null, eat = open && !sum ? this.eatAbout() : null, p = open ? this.proteinFor() : null, own = { c: sum || eat, p: p || 160 };
    const note = (k) => (s.fuS && s.fuS.k === k ? s.fuS.t : !on.includes(k) ? '' : k === 'c' ? (t.c ? (sum ? 'Macros add up to ' + comma(sum) : '') : sum ? 'From the other three' : eat ? 'Worked out for you' : '') : k === 'p' && !t.p && p ? 'Worked out for you' : '');
    return {
      shFuel: open, shBig: s.sheet === 'big', fuelOpen: () => { if (!this.noClick) this.openFuel(); }, goalTap: () => { if (!this.dragged && !this.noClick) this.openFuel(); }, prefFuel: () => this.into(() => this.openFuel()), prefFuelT: on.length + ' shown',
      bigT: MACRO[top].n, bigGo: () => this.setState({ sheet: 'big', fuS: null }), bigs: open || s.sheet !== 'big' ? [] : Object.keys(MACRO).map((k) => ({ id: k, n: MACRO[k].n, on: k === top, bg: k === top ? '#000' : '#E4E4E4', fg: k === top ? '#fff' : '#000', go: () => { this.setMacros(Object.keys(MACRO).filter((x) => x === k || on.includes(x)), k); this.setState({ sheet: 'fuel' }); } })),
      fuels: !open ? [] : Object.keys(MACRO).map((k) => {
        const m = MACRO[k], yes = on.includes(k), v = s.fu && s.fu.k === k ? s.fu.t : t[k] ? comma(t[k]) : '', unit = m.u && (v || own[k]) ? m.u : '';
        return { id: k, box: 'fuel-' + k, n: m.n, yes, ink: yes ? '#000' : '#6A6A6A', tick: () => this.tickMacro(k), bg: yes ? '#000' : 'transparent', ring: yes ? 'none' : 'inset 0 0 0 3px #8A8A8A', note: note(k), v, ph: own[k] ? comma(own[k]) : 'None', unit, gc: v ? '#000' : '#6A6A6A', pad: unit === 'mg' ? '37px' : unit ? '27px' : '12px', in: (e) => this.fuelIn(k, e.target), set: (e) => { const x = e.target.value, d = x.replace(/\D/g, '').slice(0, 5); this.setState({ fu: { k, t: x && !d ? v.replace(/\D/g, '') : d } }); } };
      }),
      fuelEnd: () => this.fuelOut(), fuelKey: (e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } }
    };
  }
}
