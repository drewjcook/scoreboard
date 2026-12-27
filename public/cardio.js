/* Cardio and anything else that isn't lifting: the sheet that logs it, and its part of Trends.
     days/<date>.cardio   [{ id, k: 'Treadmill', min: 30, d: 2.1 }], d in that machine's own unit and left out when there isn't one
   Before this, a day could hold one activity as mark: { k, min }. Those still show up here, under the id "mark". */
const UNIT = {
  mi: { step: 0.1, max: 99.9, dec: 1, em: 1.45, one: 'mile', many: 'miles', t: 'mi', px: 12 }, m: { step: 100, max: 60000, dec: 0, em: 2.15, one: 'meter', many: 'meters', t: 'm', px: 8 },
  yd: { step: 50, max: 9950, dec: 0, em: 1.75, one: 'yard', many: 'yards', t: 'yd', px: 12 }, fl: { step: 1, max: 500, dec: 0, em: 1.3, one: 'floor', many: 'floors', t: 'floors', px: 7 }
};
// what it's measured in, and whether it reads better as a speed or as a pace
const MOVES = {
  Treadmill: ['mi', 'mph'], Elliptical: ['mi', 'mph'], Bike: ['mi', 'mph'], Stairs: ['fl'], Run: ['mi', 'pace'], Walk: ['mi', 'pace'], Climbing: [],
  Rower: ['m'], Ski: [], Swim: ['yd'], Hike: ['mi', 'pace'], Sport: []
};

class Cardio extends Nights {
  moves(day) { const d = Store.data.days[day] || {}; return (d.mark && d.mark.min ? [{ id: 'mark', k: d.mark.k, min: d.mark.min }] : []).concat(d.cardio || []); }
  moved() { return this.memo('moved', () => Object.keys(Store.data.days).sort().reverse().flatMap((date) => this.moves(date).reverse().map((m) => ({ ...m, date })))); }   // newest first
  unit(k) { return UNIT[(MOVES[k] || [])[0]]; }
  far(k, d) { const u = this.unit(k); return u && d ? (u.dec ? d.toFixed(1) : comma(d)) + ' ' + (u.t === 'floors' && d === 1 ? 'floor' : u.t) : ''; }
  short(m) { return this.hours(m.min) + (m.d ? ', ' + this.far(m.k, m.d) : ''); }
  pace(k, min, d) {
    if (!d || !min) return '';
    const [u, how] = MOVES[k] || [], per = (q) => { const s = Math.round(min * 60 / q); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
    return how === 'mph' ? (d / min * 60).toFixed(1) + ' mph' : how === 'pace' ? per(d) + ' a mile' : u === 'm' ? per(d / 500) + ' per 500 m' : u === 'yd' ? per(d / 100) + ' per 100 yd' : u === 'fl' ? (d / min).toFixed(1) + ' floors a minute' : '';
  }

  // what they've done, latest first, then the rest. Something of their own, like Pickleball, comes from saying it
  moveNames() { const done = [...new Set(this.moved().map((m) => m.k))]; return done.concat(Object.keys(MOVES).filter((k) => !done.includes(k))); }
  // the button under the days says what was done today, if there's room beside the others
  nameFits(k, days, solo) { return ['Push', 'Pull'].filter((n) => !solo && !days.includes(n)).reduce((a, n) => a + this.wideAs(n, 26) + 43, 0) + this.wideAs(k, 26) + this.wideAs('Can\u2019t lift', 26) + 55 <= this.W ? k : 'Cardio'; }

  // ================= the sheet
  usualFor(k) { const m = this.moved().find((x) => x.k === k); return { k, min: m ? m.min : 30, d: m && this.unit(k) ? m.d || 0 : 0 }; }   // starts from last time
  openMoves(from, day = this.now) {
    const order = this.moveNames();
    this.build = []; this.openSheet('other', { act: { ...this.usualFor(order[0]), day, from, order, all: false }, actT: null, pastDay: null });
  }
  setAct(more) { this.setState({ act: { ...this.state.act, ...more } }); }
  pickMove(k) { this.stopRoll(); this.setState({ act: { ...this.state.act, ...this.usualFor(k) }, actT: null }); }
  typeAct(f, t, max) { const v = +t || 0; this.setState({ actT: { f, t }, ...(v <= max ? { act: { ...this.state.act, [f]: f === 'min' ? Math.round(v) : Math.round(v * 10) / 10 } } : {}) }); }
  putMoves(day, list) { const old = list.find((m) => m.id === 'mark'), rest = list.filter((m) => m.id !== 'mark'), d = Store.day(day), patch = { cardio: rest.length ? rest : undefined }; if (d.mark && d.mark.min && !old) patch.mark = undefined; Store.setDay(day, patch); this.changed(); this.setState({}); }
  logMove() {
    this.stopRoll();
    const a = this.state.act;
    if (!a.min) { this.move(this.$('actMin'), [0, -9, 8, -6, 4, 0].map((x) => ({ transform: 'translateX(' + x + 'px)' })), { duration: 280 }); return; }
    this.putMoves(a.day, this.moves(a.day).concat({ id: Date.now().toString(36), k: a.k, min: a.min, ...(a.d && this.unit(a.k) ? { d: a.d } : {}) }));
    this.closeSheet(); this.DAY().forEach((_, i) => this.to('b' + i, this.heft(i), { k: 90, c: 15 }));
  }
  dropMove(id) { const a = this.state.act; this.putMoves(a.day, this.moves(a.day).filter((m) => m.id !== id)); this.DAY().forEach((_, i) => this.to('b' + i, this.heft(i), { k: 90, c: 15 })); }

  // ================= Trends: minutes a week, counting back from today. A log of years gets wider bars, never more than 60
  weeks() {
    const back = this.span('move');
    return this.memo('cardioW' + back, () => {
      const n = Stats.num(this.now), M = this.moved(), first = M.length ? n - Stats.num(M[M.length - 1].date) + 1 : 0, all = Math.max(8, Math.ceil(Math.min(back, Math.max(56, first)) / 7)), wide = 7 * Math.ceil(all / 60), N = Math.ceil(all * 7 / wide);
      const W = Array.from({ length: N }, (_, i) => ({ min: 0, to: n - (N - 1 - i) * wide })), by = {};
      M.forEach((m) => { const b = Math.floor((n - Stats.num(m.date)) / wide); if (b < 0 || b >= N) return; W[N - 1 - b].min += m.min; const o = by[m.k] = by[m.k] || { k: m.k, n: 0, min: 0, d: 0 }; o.n++; o.min += m.min; o.d += m.d || 0; });
      return { W, wide, top: Math.max(...W.map((w) => w.min)), kinds: Object.values(by).sort((a, b) => b.min - a.min).slice(0, 4) };
    });
  }
  colsG() {
    const go = (g) => { const N = this.weeks().W.length, i = Math.min(N - 1, Math.max(0, Math.floor((g.x - 20) / (this.W - 40) * N))); if (this.state.col !== i) this.setState({ col: i }); };
    return { now: true, start: (a, g) => go(g), move: go, end: () => this.setState({ col: null }) };
  }

  cardioVals() {
    const s = this.state, a = s.act, key = s.roll ? s.roll.key : '', px = (v) => Math.round(v) + 'px', open = s.sheet === 'other', u = this.unit(a.k), cell = u ? (this.W - 48) / 2 : this.W - 40, T = s.actT;
    const fs = (em) => Math.min(112, Math.floor(cell / em)), size = u ? Math.min(fs(1.3), fs(u.em)) : 112, D = a.d || 0, last = open ? this.moved().find((m) => m.k === a.k) : null, rate = open ? this.pace(a.k, a.min, D) : '';
    const today = open ? this.moves(a.day) : [], names = a.order || [], shown = a.all || names.length <= 8 ? names : names.slice(0, 7), fit = (k) => Math.min(25, Math.floor(((this.W - 49) / 4 - 6) / this.wideAs(k, 1))) + 'px', pick = (k) => ({ n: k, f: fit(k), bg: a.k === k ? '#000' : '#E4E4E4', fg: a.k === k ? '#fff' : '#000', on: a.k === k, go: () => this.pickMove(k) });
    const G = this.weeks(), N = G.W.length, at = s.col === null || s.col === undefined ? N - 1 : Math.min(N - 1, s.col), w = G.W[at], sum = w.min, short = { month: 'short', day: 'numeric' }, hrs = sum >= 1000, much = hrs ? Math.round(sum / 60) : sum, big = String(much), DW = [66, 57.5, 60, 62, 68, 63, 66, 61.5, 66, 66],
      capX = 26 + big.split('').reduce((q, n) => q + (DW[+n] - 3) * 160 / 150, 0), cCap1 = hrs ? 'hours of cardio' : sum === 1 ? 'minute of cardio' : 'minutes of cardio', cCap2 = at === N - 1 ? 'in the last ' + G.wide + ' days' : words(Stats.key(w.to - G.wide + 1), short) + ' to ' + words(Stats.key(w.to), short);
    return {
      acts: open ? shown.map(pick).concat(shown.length < names.length ? [{ n: 'More', f: '25px', bg: '#E4E4E4', fg: '#000', on: false, go: () => this.setAct({ all: true }) }] : []) : [],
      actR: this.reel(a.min, 3), actOp: key === 'min' || (T && T.f === 'min') ? 0 : 1, onMin: key === 'min', actLb: key === 'min' || key === 'dist' ? 0 : 1, actU: a.min === 1 ? 'minute' : 'minutes',
      actCols: u ? '1fr 1fr' : '1fr', actFs: px(size), hasDist: !!u, distU: u ? (D === 1 ? u.one : u.many) : '', distC: D ? '#000' : '#A3A3A3', distOp: key === 'dist' || (T && T.f === 'd') ? 0 : 1, onDist: key === 'dist',
      distA: this.reel(Math.floor(D + 0.001), u ? String(u.max).split('.')[0].length : 1), distDot: !!(u && u.dec), distB: this.reel(Math.round(D * 10) % 10, 1, true),
      minV: T && T.f === 'min' ? T.t : String(a.min), minInk: T && T.f === 'min' ? '#000' : 'transparent', minType: (e) => this.typeAct('min', e.target.value.replace(/\D/g, '').slice(0, 3), 600),
      distV: T && T.f === 'd' ? T.t : u && u.dec ? D.toFixed(1) : String(D), distInk: T && T.f === 'd' ? '#000' : 'transparent', distType: (e) => this.typeAct('d', e.target.value.replace(',', '.').replace(/[^0-9.]/g, '').slice(0, 5), u ? u.max : 0),
      actBlur: () => this.setState({ actT: null }), actKey: (e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } }, distSay: 'Distance in ' + (u ? u.many : 'miles'),
      minKeys: this.arrows(() => this.setAct({ min: Math.min(600, a.min + 1) }), () => this.setAct({ min: Math.max(1, a.min - 1) })), distKeys: this.arrows(() => this.setAct({ d: Math.min(u ? u.max : 0, Math.round((D + (u ? u.step : 0)) * 10) / 10) }), () => this.setAct({ d: Math.max(0, Math.round((D - (u ? u.step : 0)) * 10) / 10) })),
      actNote: [rate, last ? 'Last time ' + this.short(last) : ''].filter(Boolean).join('. '),
      actLog: () => this.logMove(), actT: 'Log ' + this.short({ k: a.k, min: a.min, d: D }), actMore: a.from === 'other',
      hasActs: today.length > 0, actList: today.map((m) => ({ id: m.id, n: m.k, v: this.short(m), say: 'Remove ' + m.k + ', ' + this.short(m), cut: () => this.dropMove(m.id) })),
      actSheet: a.day && a.day !== this.now ? words(a.day, { weekday: 'long', month: 'short', day: 'numeric' }) : a.from === 'other' ? 'Something else' : 'Cardio',
      // trends
      hasCardio: !s.view && G.top > 0, cR: this.reel(much, 3), cCapX: px(capX), cCap1, cCap2, cCapFs: px(Math.min(this.snug(cCap1, this.W - capX - 12), this.snug(cCap2, this.W - capX - 12))),
      cCols: G.W.map((x, i) => ({ h: px(x.min ? Math.max(8, x.min / Math.max(1, G.top) * 108) : 4), o: i === at ? 1 : 0.42 })), cGap: N > 30 ? '2px' : N > 10 ? '3px' : '6px', cFrom: words(Stats.key(G.W[0].to - G.wide + 1), N * G.wide > 200 ? { month: 'short', year: 'numeric' } : short), cTo: 'Today',
      cKinds: G.kinds.map((k) => ({ n: k.k, v: plural(k.n, 'time') + ', ' + (k.d ? this.far(k.k, k.d) : this.hours(k.min)) })), cSay: 'Minutes of cardio every ' + G.wide + ' days: ' + G.W.map((x) => x.min).join(', ')
    };
  }
}
