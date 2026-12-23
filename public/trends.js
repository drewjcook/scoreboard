/* Trends: every graph on that page, and what a finger does on each. The sums are in stats.js.
   A friend's numbers can stand in for yours here (state.view); everything else in the app always uses yours. */
const RANGE = ['8 weeks', '6 months', '1 year'], SPAN = [56, 182, 365], POINTS = 40;
const signed = (n, d) => (n < 0 ? '\u2212' : '+') + Math.abs(n).toFixed(d);

class Trends extends You {
  tData() { return this.state.view || Store.data; }
  tDay(i) { return this.tData().days[this.ago(i)] || {}; }
  tWorks() { return this.state.view ? this.memo('vworks', () => Object.values(this.state.view.works)) : this.works(); }
  tLifts() { return this.state.view ? this.memo('vlifts', () => Stats.lifts(this.tWorks(), this.tData().days)) : this.lifts(); }
  shown() { return this.memo('shown', () => Object.values(this.tLifts()).filter((o) => o.pts.length > 1).sort((a, b) => b.pts.length - a.pts.length || (a.n < b.n ? -1 : 1))); }
  cur() { const L = this.shown(); return L.find((o) => o.n === this.state.lift) || L[0]; }
  part(o = this.cur(), rng = this.state.rng) { if (!o) return []; const from = Stats.num(this.now) - SPAN[rng], a = o.pts.filter((p) => p.x >= from); return a.length > 1 ? a : o.pts.slice(-2); }
  even(a) {   // the same line redrawn with a fixed number of points, so any line can bend into any other
    const x0 = a[0].x, x1 = a[a.length - 1].x; let k = 0;
    return Array.from({ length: POINTS }, (_, i) => { const x = x0 + (x1 - x0) * i / (POINTS - 1); while (k < a.length - 2 && a[k + 1].x < x) k++; const p = a[k], q = a[k + 1]; return p.v + (q.v - p.v) * (q.x > p.x ? (x - p.x) / (q.x - p.x) : 0); });
  }
  nowLine() { const m = this.sp('mix', 1).x; return this.tt.map((v, i) => this.tf[i] + (v - this.tf[i]) * m); }
  line(bend) { const a = this.part(); if (!a.length) return; const to = this.even(a); if (bend) { this.tf = this.nowLine(); this.tt = to; const s = this.sp('mix'); s.x = 0; s.v = 0; this.to('mix', 1, { k: 130, c: 17 }); } else { this.tf = this.tt = to; } }
  spot() { const m = this.sp('mix').x, r = (a) => [Math.min(...a), Math.max(...a)], f = r(this.tf), t = r(this.tt), lo = f[0] + (t[0] - f[0]) * m, hi = Math.max(lo + 1, f[1] + (t[1] - f[1]) * m); return (v) => 134 - (v - lo) / (hi - lo) * 92; }
  shift(by) {
    const L = this.shown(), i = L.indexOf(this.cur());
    if (L.length < 2) return;
    const lift = L[(i + by + L.length) % L.length].n;
    this.after = () => {
      this.line(true);
      this.move(this.$('tWave'), [{ clipPath: by > 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 320, easing: 'cubic-bezier(.45,.05,.3,1)' });
      this.move(this.$('tCap'), [{ transform: 'translateX(' + by * 60 + 'px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.2,1.1,.3,1)' });
    };
    this.setState({ lift });
  }
  liftG() {
    return {
      start: (axis) => (this.sideways(axis) ? undefined : false), move: (g) => this.place('nudge', g.dx * 0.45),
      end: (g, v) => { this.to('nudge', 0, { k: 380, c: 28, e: 0.3 }); if (!v.cancel && Math.abs(g.dx + v.vx * 0.08) > 60) this.shift(g.dx < 0 ? 1 : -1); }
    };
  }
  chartG() {
    const go = (g) => {
      const a = this.part(); if (!a.length) return;
      const x0 = a[0].x, w = Math.max(1, a[a.length - 1].x - x0), at = Math.min(1, Math.max(0, (g.x - 26) / (this.W - 52)));
      let i = 0; a.forEach((p, k) => { if (Math.abs((p.x - x0) / w - at) < Math.abs((a[i].x - x0) / w - at)) i = k; });
      if (!this.state.scrub || this.state.scrub.i !== i) this.setState({ scrub: { i, at: (a[i].x - x0) / w, v: a[i].v, date: a[i].date } });
    };
    return { now: true, start: (a, g) => { go(g); this.after = () => { this.draw(); this.move(this.$('tBall'), [{ transform: 'scale(0)' }, { transform: 'scale(1.25)', offset: 0.6 }, { transform: 'none' }], { duration: 220 }); }; }, move: go, end: () => this.setState({ scrub: null }) };
  }
  drawTrend() {
    const p = this.$('tPath');
    if (!p) return;
    const a = this.nowLine(), y = this.spot(), wide = this.W - 52, X = (f) => 6 + f * wide, n = this.sp('nudge', 0).x, last = POINTS - 1;
    p.setAttribute('d', 'M' + a.map((v, i) => X(i / last).toFixed(1) + ' ' + y(v).toFixed(1)).join('L'));
    const over = (p) => 'translateY(' + (Math.min(...p.map(y)) - 44).toFixed(1) + 'px)';   // each end's number sits just above the line
    this.$('tA').style.transform = over(a.slice(0, 7)); this.$('tB').style.transform = over(a.slice(-7));
    this.$('tNum').style.transform = 'translateX(' + n.toFixed(2) + 'px)'; this.$('tCap').parentNode.style.transform = 'translateX(' + (n * 1.5).toFixed(2) + 'px)';
    const s = this.state.scrub;
    if (s) { this.$('tDot').style.transform = 'translateX(' + (20 + X(s.at)).toFixed(2) + 'px)'; this.$('tBall').style.top = (y(s.v) - 15).toFixed(1) + 'px'; }
  }
  // body weight: the faint dots are weigh-ins, the line is the 7-day average
  scale() {
    return this.memo('scale' + this.W, () => {
      const D = this.tData().days, n = Stats.num(this.now), pts = [], dots = [];
      for (let i = 55; i >= 0; i--) { const v = Stats.avg7(D, n - i, 2), d = D[Stats.key(n - i)]; if (v !== null) pts.push({ x: n - i, v }); if (d && d.bw) dots.push({ x: n - i, v: d.bw }); }
      if (pts.length < 2 || dots.length < 3) return null;
      const all = pts.concat(dots).map((p) => p.v), lo = Math.min(...all), hi = Math.max(lo + 1, ...all), x0 = Math.min(pts[0].x, dots[0].x), w = Math.max(1, n - x0), X = (x) => 6 + (x - x0) / w * (this.W - 52), Y = (v) => 96 - (v - lo) / (hi - lo) * 84;
      return { pts, X, Y, path: 'M' + pts.map((p) => X(p.x).toFixed(1) + ' ' + Y(p.v).toFixed(1)).join('L'), dots: dots.map((p) => 'M' + X(p.x).toFixed(1) + ' ' + Y(p.v).toFixed(1) + 'h.01').join('') };
    });
  }
  weightG() {
    const go = (g) => { const s = this.scale(); if (!s) return; let b = s.pts[0]; s.pts.forEach((p) => { if (Math.abs(s.X(p.x) - (g.x - 20)) < Math.abs(s.X(b.x) - (g.x - 20))) b = p; }); if (!this.state.wsc || this.state.wsc.x !== b.x) this.setState({ wsc: b }); };
    return { now: true, start: (a, g) => go(g), move: go, end: () => this.setState({ wsc: null }) };
  }

  trendsVals() {
    const s = this.state, W = this.W, px = (n) => n + 'px', key = s.roll ? s.roll.key : '', reel = (...a) => this.reel(...a);
    const L = this.shown(), o = this.cur(), a = this.part(), sc = s.scrub, secs = o && o.kind === 'time', gain = a.length ? Math.round(a[a.length - 1].v) - Math.round(a[0].v) : 0, big = sc ? Math.round(sc.v) : Math.abs(gain), DW = [66, 57.5, 60, 62, 68, 63, 66, 61.5, 66, 66];
    const WT = this.memo('wt', () => Stats.weight(this.tData().days, this.now)), BN = this.memo('burn', () => Stats.burn(this.tData().days, this.now)), LK = this.memo('links', () => Stats.links(this.tWorks(), this.tData().days)), G = this.scale(), wsc = s.wsc;
    const NAME = { sleep: 'Sleep', rem: 'REM', deep: 'Deep', protein: 'Protein', carbs: 'Carbs', calories: 'Calories' }, foods = this.memo('foods', () => { let n = 0; for (let i = 1; i <= Stats.FIT.days; i++) if (Stats.cals(this.tDay(i)) !== null) n++; return n; }), max = LK.ready.length ? Math.max(...LK.ready.map((x) => Math.abs(x.r))) : 1;
    const good = { sleep: ['good sleep', 'short sleep'], rem: ['more REM sleep', 'less REM sleep'], deep: ['more deep sleep', 'less deep sleep'], protein: ['high protein', 'low protein'], carbs: ['high carbs', 'low carbs'], calories: ['big eating days', 'light eating days'] };
    const plot = this.memo('plot' + W, () => {
      const f = LK.top || (LK.ready[0] ? LK.ready[0] : null); if (!f) return null;
      const q = f.pts, xs = q.map((p) => p[0]), x0 = Math.min(...xs), x1 = Math.max(x0 + 0.1, ...xs), y = Math.max(1, ...q.map((p) => Math.abs(p[1]))), X = (x) => 8 + (x - x0) / (x1 - x0) * (W - 56), Y = (t) => 63 - t / y * 52, [k, b] = LK.line(q), hrs = ['sleep', 'rem', 'deep'].includes(f.k), u = hrs ? ' h' : f.k === 'calories' ? ' cal' : ' g', r = (x) => (hrs ? x.toFixed(1) : comma(x)) + u;
      return { dots: q.slice().sort((c, d) => c[0] - d[0]).map((p) => ({ x: px(X(p[0]) - 5), y: px(Y(p[1]) - 5) })), fit: 'M' + X(x0) + ' ' + Math.max(4, Math.min(122, Y(b + k * x0))) + 'L' + X(x1) + ' ' + Math.max(4, Math.min(122, Y(b + k * x1))), lo: r(x0) + (f.k === 'sleep' ? ' sleep' : f.k === 'calories' ? '' : ' ' + (f.k === 'rem' ? 'REM' : f.k)), hi: r(x1) };
    });
    const AV = this.memo('avg', () => { const L = []; for (let i = 1; i <= 21 && L.length < 7; i++) { const d = this.tDay(i); if (Stats.whole(d)) L.push(d); } return L.length < 3 ? null : Object.fromEntries(FIELDS.map((f) => [f, Stats.mean(L.map((d) => Stats.total(d, f)))]).concat([['days', L.length]])); });
    // without a tracker: the same average night from the times you typed
    const HN = this.memo('nightH', () => { const L = []; for (let i = 0; i <= 21 && L.length < 7; i++) { const d = Store.day(this.ago(i)); if (d.bed !== undefined && d.wake !== undefined) L.push(d); } const mid = (f) => this.clockT(Math.round(Stats.mean(L.map((d) => d[f])) / 5) * 5).join(' '); return L.length < 3 ? null : { n: L.length, min: Stats.mean(L.map((d) => Stats.sleep(d) * 60)), bed: mid('bed'), wake: mid('wake') }; });
    const NT = this.memo('night', () => { const L = []; for (let i = 0; i <= 21 && L.length < 7; i++) { const d = this.tDay(i); if (Stats.staged(d)) L.push(d.st); } return L.length < 3 ? null : { n: L.length, ...Object.fromEntries(['d', 'r', 'c', 'u', 'a'].map((k) => [k, Stats.mean(L.map((s) => s[k]))])) }; });
    const rate = WT.rate, sign = signed;
    return {
      hasLift: !!o, noLift: !o && !(!s.view && this.weeks().top), mineT: !s.view, theirsT: !!s.view, viewN: s.view ? s.view.name : '', viewOff: () => this.leaveView(), noLiftT: s.view ? 'No lines yet' : 'Your lines start soon', burnH: s.view ? 'Calories burned' : 'Calories you burn', avgH: s.view ? 'Average day' : 'Your average day', nightH: s.view ? 'Average night' : 'Your average night',
      firstT: s.view ? 'They show up after two workouts with the same exercise.' : this.finished().length ? 'One more workout with the same exercise and your first line shows up here.' : 'Finish two workouts with the same exercise and your first line shows up here.', tc: o ? COLOR[o.m] : '#FFE500', pips: L.slice(0, 12).map((x) => ({ w: x === o ? '34px' : L.length > 7 ? '10px' : '14px', o: x === o ? 1 : 0.4 })), plus: gain < 0 ? '\u2212' : '+', plusW: sc ? '0em' : '.42em', tReel: reel(big, 3), capX: px(Math.round(26 + (sc ? 0 : 67) + String(big).split('').reduce((q, n) => q + (DW[+n] - 3) * 160 / 150, 0))),
      cap1: sc ? (secs ? 'seconds on' : 'lb max on') : (secs ? 'seconds,' : 'lb on') + ' ' + (o ? (this.known(o.n) || { t: o.n }).t.replace(/\S+/g, (q) => (/^[A-Z]([A-Z]|-)/.test(q) ? q : q.toLowerCase())) : ''), cap2: sc ? words(sc.date, { month: 'short', day: 'numeric' }) : 'in the last', capSay: 'Next exercise', asideG: key === 'rng' ? 0 : 1, rngText: RANGE[s.rng], rngOp: sc || key === 'rng' ? 0 : 1, onRng: key === 'rng', rngSay: 'Time range, ' + RANGE[s.rng],
      nextLift: () => { if (!this.noClick) this.shift(1); }, nextRng: () => { if (this.dragged || this.noClick) return; this.after = () => this.line(true); this.setState({ rng: (s.rng + 1) % 3 }); }, vA: a.length ? Math.round(a[0].v) : '', vB: a.length ? Math.round(a[a.length - 1].v) : '', endOp: sc ? 0 : 1, dotOp: sc ? 1 : 0, chartW: px(W - 40), chartBox: '0 0 ' + (W - 40) + ' 150', dA: a.length ? words(a[0].date, s.rng === 2 ? { month: 'short', year: 'numeric' } : { month: 'short', day: 'numeric' }) : '', dB: a.length ? words(a[a.length - 1].date, { month: 'short', day: 'numeric' }) : '', dM: secs ? 'Longest hold' : o && o.kind === 'body' ? 'Estimated max with body weight' : 'Estimated one-rep max', chartSay: o ? 'Estimated max on ' + o.n + ', from ' + Math.round((a[0] || {}).v) + ' to ' + Math.round((a[a.length - 1] || {}).v) : '',
      hasW: !!G, noW: !G, wBig: wsc ? wsc.v.toFixed(1) : rate !== null ? sign(rate, 1) : G ? G.pts[G.pts.length - 1].v.toFixed(1) : '', wCap: wsc ? '7-day average, ' + words(Stats.key(wsc.x), { month: 'short', day: 'numeric' }) : rate !== null ? 'lb a week' : '7-day average', wNote: s.view ? (rate === null ? 'The weekly pace needs three weeks of weigh-ins.' : WT.now ? 'Averaging ' + WT.now.toFixed(1) + '.' : '') : this.weightNote(WT.now, rate), wPath: G ? G.path : 'M0 0', wDots: G ? G.dots : 'M0 0', wBox: '0 0 ' + (W - 40) + ' 104', wLine: wsc && G ? 'M' + G.X(wsc.x) + ' 0V104' : 'M-9 0', wBall: wsc && G ? 'M' + G.X(wsc.x) + ' ' + G.Y(wsc.v) + 'h.01' : 'M-9 0',
      hasB: !!BN, noB: !BN, burnT: BN ? comma(Math.round(BN.cal / 10) * 10) : '', burnN: BN && s.view ? 'Eating ' + comma(Math.round(BN.eaten / 10) * 10) + ' a day on average.' : BN ? this.eatNote(BN, WT.now) : '', burnW: Math.min(100, foods / Stats.FIT.food * 100) + '%', burnG: s.view ? 'Needs three weeks of food and weigh-ins.' : foods >= Stats.FIT.food ? 'Food\u2019s covered. Now it needs three weeks of weigh-ins, 3 or 4 a week.' : foods + ' of ' + Stats.FIT.food + ' days of food logged in the last three weeks. Then you\u2019ll see the calories you really burn.',
      ready: LK.ready.length > 0, wait: !LK.ready.length, linkT: LK.top ? 'Good days follow ' + good[LK.top.k][LK.top.r > 0 ? 0 : 1] : 'Nothing stands out yet', linkN: LK.top ? 'How closely each tracks a strong workout. 1.00 is perfect.' : 'These are all small enough to be luck.' + (s.view ? '' : ' Keep logging.'), bars: LK.ready.map((x) => ({ n: NAME[x.k], w: (Math.abs(x.r) / max * 100).toFixed(1) + '%', v: (x.r < 0 ? '\u2212' : '') + Math.abs(x.r).toFixed(2), c: LK.top && x.k === LK.top.k ? '#FFE500' : '#fff' })), waitW: Math.min(100, LK.most / LK.need * 100) + '%', waitN: s.view ? LK.most + ' of ' + LK.need + ' workouts so far.' : LK.most + ' of ' + LK.need + ' workouts. Then you\u2019ll see what your best days have in common.',
      plotOn: !!plot, dots: plot ? plot.dots : [], fit: plot ? plot.fit : 'M0 0', plotLo: plot ? plot.lo : '', plotHi: plot ? plot.hi : '', plotBox: '0 0 ' + (W - 40) + ' 126', saveLifts: () => this.save('lifts'), saveDays: () => this.save('days'), said: s.said,
      avgOn: !!AV, avgT: AV ? comma(AV.c) + ' cal, over ' + (s.view ? 'the' : 'your') + ' last ' + AV.days + ' full days' : '', avg: AV ? [['Protein', 'p', 4, '#FFE500'], ['Carbs', 'k', 4, '#4C93FF'], ['Unsat fat', 'u', 9, '#35D07F'], ['Sat fat', 's', 9, '#FF8A5C']].map(([n, f, e, c]) => ({ n, c, v: Math.round(AV[f]) + ' g', w: (AV[f] * e / Math.max(1, AV.p * 4 + AV.k * 4 + AV.u * 9 + AV.s * 9) * 100).toFixed(2) + '%' })) : [],
      handOn: !NT && !s.view && !!HN, hand: HN ? [{ v: hm(HN.min), n: 'a night' }, { v: HN.bed, n: 'asleep' }, { v: HN.wake, n: 'awake' }] : [], handT: HN ? 'Over your last ' + HN.n + ' nights' : '', nightInk: s.view ? 'none' : 'underline', nightOn: !!NT, nightT: NT ? hm(NT.d + NT.r + NT.c + NT.u) + ' asleep, over ' + (s.view ? 'the' : 'your') + ' last ' + NT.n + ' tracked nights' : '', night: NT ? STAGES.map(([k, n, c]) => ({ n, c, v: hm(NT[k]), w: (NT[k] / (NT.d + NT.r + NT.c + NT.a) * 100).toFixed(2) + '%' })) : []
    };
  }
}
