/* Trends: every graph on that page, and what a finger does on each. The sums are in stats.js.
   A friend's numbers can stand in for yours here (state.view); everything else in the app always uses yours. */
const POINTS = 40;
const HOLD = 250;   // how long a finger rests on a graph before it's reading it, not swiping
const LIVE = { head: 'tHead', num: 'tNum', cap: 'tCap', chart: 'chart', path: 'tPath', a: 'tA', b: 'tB', dot: 'tDot', ball: 'tBall' };   // what the lift on the page is known by. Its neighbours have no names
// how far back a graph can go, in days. Every graph has its own choice, and this phone remembers it
const SPANS = { '7 days': 7, '2 weeks': 14, '8 weeks': 56, '6 months': 182, '1 year': 365, 'All time': 1e5 };
const SPOKEN = { lift: 'Lift', move: 'Cardio', wt: 'Weight', day: 'Food', night: 'Sleep', sets: 'Sets', good: 'Good days', strip: 'Nights' };   // what VoiceOver calls each graph's time range
const FRAMES = { lift: ['8 weeks', '6 months', '1 year', 'All time'], sets: ['8 weeks', '6 months', '1 year', 'All time'], move: ['8 weeks', '6 months', '1 year', 'All time'], wt: ['8 weeks', '6 months', '1 year', 'All time'], day: ['7 days', '8 weeks', '6 months', '1 year'], night: ['7 days', '8 weeks', '6 months', '1 year'], good: ['6 months', '1 year', 'All time'], strip: ['2 weeks', '8 weeks', '6 months'] };
const signed = (n, d) => (n < 0 ? '\u2212' : '+') + Math.abs(n).toFixed(d);

class Trends extends Muscle {
  tData() { return this.state.view || Store.data; }
  tDay(i) { return this.tData().days[this.ago(i)] || {}; }
  tWorks() { return this.state.view ? this.memo('vworks', () => Object.values(this.state.view.works)) : this.works(); }
  tLifts() { return this.state.view ? this.memo('vlifts', () => Stats.lifts(this.tWorks(), this.tData().days)) : this.lifts(); }
  // ----------------- time frames
  // "All time" is only there once the log is more than a year old. A friend's never is: only their last year comes over
  frames(k) { return this.memo('frames' + k, () => { const old = !this.state.view && this.oldest() > 365; return FRAMES[k].filter((t) => t !== 'All time' || old); }); }
  frameAt(k) { const L = this.frames(k), at = L.indexOf(this.state.fr[k]); return at < 0 ? (k === 'good' ? L.length - 1 : 0) : at; }   // what makes a good day starts with everything there is
  span(k) { return SPANS[this.frames(k)[this.frameAt(k)]]; }
  setFrame(k, i) {   // gives back what changes, so a finger rolling the words and a tap do the same
    const fr = { ...this.state.fr, [k]: this.frames(k)[i] };
    try { localStorage.setItem(Net.name('scoreboard-frames'), JSON.stringify(fr)); } catch (e) { /* starts from the shortest next time */ }
    this.later(() => this.redraw(k), 0);
    return { fr, scrub: null, wsc: null, col: null };
  }
  redraw(k) {   // the words slide up into place, and the graph that changed draws itself in again
    if (k !== 'lift') this.move(this.$('fr-' + k), [{ transform: 'translateY(60%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 200, easing: 'cubic-bezier(.2,1.1,.3,1)' });
    if (k === 'lift') this.line(true);
    if (k === 'wt') this.move(this.$('wPath'), [{ strokeDasharray: '0 1.1' }, { strokeDasharray: '1.1 1.1' }], { duration: 420, easing: 'cubic-bezier(.4,0,.2,1)' });
    if (k === 'move') { const c = [...this.el.querySelectorAll('[data-week]')]; c.forEach((b, i) => this.move(b, [{ transform: 'scaleY(0)' }, { transform: 'none' }], { duration: 260, delay: i / c.length * 180, easing: 'cubic-bezier(.2,1.1,.3,1)' })); }
    if (k === 'day' || k === 'night') this.el.querySelectorAll('[data-of="' + k + '"] [data-bar]').forEach((b) => this.move(b, [{ opacity: 0.35 }, { opacity: 1 }], { duration: 260 }));
    if (k === 'sets') this.el.querySelectorAll('[data-of="sets"] [data-bar]').forEach((b) => this.move(b, [{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.2,1.1,.3,1)' }));
    if (k === 'good') this.scatter(0);
  }
  scatter(wait) {   // the dots pop in from left to right, all within a second however many there are
    const d = [...this.el.querySelectorAll('[data-dot]')], gap = Math.min(22, 640 / Math.max(1, d.length));
    d.forEach((b, i) => this.move(b, [{ transform: 'scale(0)' }, { transform: 'scale(1.5)', offset: 0.6 }, { transform: 'none' }], { duration: 260, delay: wait + i * gap }));
  }
  // {{ fr.wt.t }} and so on, the same for every graph. A tap goes to the next one along
  frameVals() { return Object.fromEntries(Object.keys(FRAMES).map((k) => { const L = this.frames(k), i = this.frameAt(k); return [k, { t: L[i], say: SPOKEN[k] + ' time range, ' + L[i], next: () => { if (!(k === 'lift' && this.dragged) && !this.noClick) this.setState(this.setFrame(k, (i + 1) % L.length)); } }]; })); }
  wideAs(t, size) { const pen = this.pen = this.pen || document.createElement('canvas').getContext('2d'); pen.font = "900 100px 'Sofia Sans Extra Condensed', 'Arial Narrow', sans-serif"; return pen.measureText(t).width * size / 100; }
  snug(t, room) { return Math.max(18, Math.min(30, Math.floor(room / this.wideAs(t, 1)))); }   // the biggest a line of heavy type can be, up to 30, and still fit
  inWords(t) { return t === 'All time' ? 'all time' : t || ''; }

  // ----------------- lifts
  shown() { return this.memo('shown', () => Object.values(this.tLifts()).filter((o) => o.pts.length > 1).sort((a, b) => b.pts.length - a.pts.length || (a.n < b.n ? -1 : 1))); }
  cur() { const L = this.shown(); return L.find((o) => o.n === this.state.lift) || L[0]; }
  part(o = this.cur()) { if (!o) return []; const from = Stats.num(this.now) - this.span('lift'), a = o.pts.filter((p) => p.x >= from); return a.length > 1 ? a : o.pts.slice(-2); }
  even(a) {   // the same line redrawn with a fixed number of points, so any line can bend into any other
    const x0 = a[0].x, x1 = a[a.length - 1].x; let k = 0;
    return Array.from({ length: POINTS }, (_, i) => { const x = x0 + (x1 - x0) * i / (POINTS - 1); while (k < a.length - 2 && a[k + 1].x < x) k++; const p = a[k], q = a[k + 1]; return p.v + (q.v - p.v) * (q.x > p.x ? (x - p.x) / (q.x - p.x) : 0); });
  }
  nowLine() { const m = this.sp('mix', 1).x; return this.tt.map((v, i) => this.tf[i] + (v - this.tf[i]) * m); }
  line(bend) { const a = this.part(); if (!a.length) return; const to = this.even(a); if (bend) { this.tf = this.nowLine(); this.tt = to; const s = this.sp('mix'); s.x = 0; s.v = 0; this.to('mix', 1, { k: 130, c: 17 }); } else { this.tf = this.tt = to; } }
  spot(was = this.tf, now = this.tt, m = this.sp('mix').x) { const r = (a) => [Math.min(...a), Math.max(...a)], f = r(was), t = r(now), lo = f[0] + (t[0] - f[0]) * m, hi = Math.max(lo + 1, f[1] + (t[1] - f[1]) * m); return (v) => 134 - (v - lo) / (hi - lo) * 92; }
  trace(a, y) { return 'M' + a.map((v, i) => (6 + i / (POINTS - 1) * (this.W - 52)).toFixed(1) + ' ' + y(v).toFixed(1)).join('L'); }
  liftName(n) { return (this.known(n) || { t: n }).t.replace(/\S+/g, (q) => (/^[A-Z]([A-Z]|-)/.test(q) ? q : q.toLowerCase())); }
  lineBelow(t) { return Math.min(POINTS, Math.max(7, Math.ceil(this.wideAs(t, 32) / (this.W - 52) * POINTS) + 1)); }   // how much of the line is below a number that wide
  above(a, y) { return 'translateY(' + (Math.min(...a.map(y)) - 44).toFixed(1) + 'px)'; }   // each end's number sits just above the line
  // Lifts sit side by side, like the days on Lift. Every one has a place in the row (slot), and "line" is how far along the row the page is.
  // One picked from the list comes in from the right, wherever it belongs: this.placed has what's really in each place until it stops moving
  beside(k) {
    const L = this.shown(), at = this.state.slot + k, was = this.placed && L.find((o) => o.n === this.placed[at]);
    return was || L[((L.indexOf(this.cur()) + k) % L.length + L.length) % L.length];
  }
  turnLift(by, pick) {
    const { slot } = this.state, o = this.cur(), to = pick || (by && this.shown().length > 1 ? this.beside(by) : null), at = slot + (to ? by : 0), s = this.sp('line');
    s.done = () => { const odd = this.placed && this.placed.odd; this.placed = null; if (odd) this.setState({}); };
    if (to) { this.placed = { ...this.placed, [slot]: o.n, [at]: to.n }; if (pick) this.placed.odd = true; this.after = () => { this.line(); this.draw(); }; this.setState({ lift: to.n, slot: at, scrub: null }); }
    this.to('line', at, { k: 260, c: 29, e: 0.001 });
  }
  // every lift with its best set, in blocks of its muscle's colour. The one on the page is the other way round
  liftList() {
    if (this.state.sheet !== 'lifts') return [];
    const now = this.cur(), M = Object.keys(MUSCLE);
    return this.shown().map((o, i) => ({ o, i })).sort((a, b) => M.indexOf(a.o.m) - M.indexOf(b.o.m) || a.i - b.i).map(({ o }) => {
      const on = o === now, c = COLOR[o.m];
      return { id: o.n, n: o.n, v: this.setWords(o.kind, Stats.finest(this.part(o)).s), on, bg: on ? '#000' : c, fg: on ? c : '#000', go: () => this.pickLift(o.n) };
    });
  }
  pickLift(n) { const same = this.cur().n === n; this.closeSheet(); if (!same) this.turnLift(1, this.shown().find((o) => o.n === n)); }
  // Anywhere on the block, a sideways finger pulls the next lift in. On the graph, a finger that rests first reads it, and a tap shows one point
  liftG() {
    const on = (g) => !!g.tgt.closest('[data-a="chart"]');
    return {
      wait: () => HOLD, hold: (g) => { if (!on(g)) return false; g.read = true; this.readAt(g, true); this.peek(); return true; },
      start: (axis, g) => {
        if (axis !== 'x') return null;   // a thumb often sets off a little upward. If the page really is scrolling, the browser takes the finger
        if (!this.sideways(axis)) return false;
        this.peek(); if (this.state.scrub) this.setState({ scrub: null });
        g.dx0 = g.dx; this.l0 = this.sp('line').x;
      },
      move: (g) => { if (g.read) { this.readAt(g); return; } const { slot } = this.state, far = this.shown().length > 1 ? 1 : 0; this.place('line', this.rub(this.l0 - (g.dx - g.dx0) / this.W, slot - far, slot + far)); },
      end: (g, v) => {
        if (g.read) { this.setState({ scrub: null }); return; }
        // a flick turns however short it is, a slow pull once it's a quarter of the way. Flicked back the other way, it stays
        const quick = Math.abs(v.vx) > 150 && Math.abs(g.dx) > 20, by = v.cancel ? 0 : quick ? (v.vx * g.dx > 0 ? -Math.sign(g.dx) : 0) : Math.abs(g.dx) > this.W * 0.25 ? -Math.sign(g.dx) : 0;
        this.sp('line').v = -v.vx / this.W; this.turnLift(by);
      },
      tap: (g) => { if (on(g)) { this.readAt(g, true); this.peek(() => this.setState({ scrub: null })); } }
    };
  }
  readAt(g, pop) {
    const a = this.part(); if (!a.length) return;
    const x0 = a[0].x, w = Math.max(1, a[a.length - 1].x - x0), at = Math.min(1, Math.max(0, (g.x - 26) / (this.W - 52)));
    let i = 0; a.forEach((p, k) => { if (Math.abs((p.x - x0) / w - at) < Math.abs((a[i].x - x0) / w - at)) i = k; });
    if (pop) this.after = () => { this.draw(); this.move(this.$('tBall'), [{ transform: 'scale(0)' }, { transform: 'scale(1.25)', offset: 0.6 }, { transform: 'none' }], { duration: 220 }); };
    if (pop || !this.state.scrub || this.state.scrub.i !== i) this.setState({ scrub: { i, at: (a[i].x - x0) / w, v: a[i].v, s: a[i].s, date: a[i].date } });
  }
  peek(off) { clearTimeout(this.peekT); if (off) this.peekT = setTimeout(off, 2000); }   // what a tap showed goes away by itself
  // a graph with nothing on either side: slide along it, rest on it or tap it. Scrolling past leaves it alone
  graphG(read, off) {
    const go = (g) => { this.peek(); read(g); };
    return { wait: () => HOLD, hold: (g) => { go(g); return true; }, start: (axis, g) => { if (axis !== 'x') return null; go(g); }, move: read, end: off, tap: (g) => { go(g); this.peek(off); } };
  }
  drawTrend() {
    const P = this.el ? this.el.querySelectorAll('[data-lift]') : [];
    if (!P.length) return;
    const x = this.sp('line', this.state.slot).x, a = this.nowLine(), y = this.spot(), s = this.state.scrub;
    P.forEach((e) => { e.style.transform = 'translateX(' + ((e.dataset.lift - x) * (this.W + 3)).toFixed(2) + 'px)'; });
    this.$('tPath').setAttribute('d', this.trace(a, y)); const [n, m] = this.ends || [7, 7]; this.$('tA').style.transform = this.above(a.slice(0, n), y); this.$('tB').style.transform = this.above(a.slice(-m), y);
    if (s) { this.$('tDot').style.transform = 'translateX(' + (26 + s.at * (this.W - 52)).toFixed(2) + 'px)'; this.$('tBall').style.top = (y(s.v) - 15).toFixed(1) + 'px'; }
  }
  // One lift's block, k places along from the one on the page. Its number is the best set in that time, or the best of the day a finger is on.
  // The line is how strong each day's sets add up to, reps left and all, but that's a guess, so it's never said as a number
  panel(k) {
    const s = this.state, W = this.W, px = (n) => n + 'px', rolling = !k && !!s.roll && s.roll.key === 'rng', o = k ? this.beside(k) : this.cur(), a = this.part(o), p = this.even(a), y = this.spot(p, p, 1), sc = k ? null : s.scrub, best = Stats.finest(a).s, set = sc ? sc.s : best;
    const say = (q) => this.setWords(o.kind, q), A = say(a[0].s), B = say(a[a.length - 1].s), nA = this.lineBelow(A), nB = this.lineBelow(B), name = this.liftName(o.n), all = this.span('lift') > 365, tail = all ? ' of' : ' in', day = (d) => words(d, { month: 'short', day: 'numeric' });
    const room = Math.min(W * 0.4, Math.max(96, this.wideAs(name + tail, 24))), fs = Math.floor(Math.min(136, (W - 14 - 12 - 12 - room) / Math.max(...a.map((q) => this.setWide(o.kind, q.s))))), x = 14 + this.setWide(o.kind, set) * fs + 12;   // one size for every set it can show
    if (!k) this.ends = [nA, nB];
    return {
      id: s.slot + k, off: k ? 'true' : undefined, tab: k ? -1 : undefined, el: k ? {} : LIVE, c: COLOR[o.m], set: this.setReel(o.kind, set), big: px(fs), x: px(Math.round(x)), room: px(Math.floor(W - x - 8)), fs: px(this.snug(name + tail, room)), aside: rolling ? 0 : 1, cap1: 'best on', capN: sc ? '' : name,
      cap2: sc ? day(sc.date) : tail, say: o.n + '. Best set ' + say(set) + '. Pick an exercise', rng: rolling, rngOp: sc || rolling ? 0 : 1, d: this.trace(p, y), upA: this.above(p.slice(0, nA), y), upB: this.above(p.slice(-nB), y), vA: A, vB: B, endOp: sc ? 0 : 1, dotOp: sc ? 1 : 0,
      dA: words(a[0].date, this.span('lift') > 200 ? { month: 'short', year: 'numeric' } : { month: 'short', day: 'numeric' }), dB: day(a[a.length - 1].date), dM: o.kind === 'time' ? 'Longest hold each day' : 'Best set each day', chartSay: 'Best set each day on ' + o.n + ', from ' + A + ' to ' + B
    };
  }
  // the lift on the page, one on each side ready to be pulled in, and any still on its way out
  row() { const { slot } = this.state, x = this.sp('line', slot).x, one = this.shown().length < 2, lo = one ? 0 : Math.max(-3, Math.min(-1, Math.floor(x) - slot)), hi = one ? 0 : Math.min(3, Math.max(1, Math.ceil(x) - slot)); return this.cur() ? Array.from({ length: hi - lo + 1 }, (_, i) => this.panel(lo + i)) : []; }
  // body weight: the faint dots are weigh-ins, the line is the 7-day average
  scale() {
    const back = this.span('wt');
    return this.memo('scale' + this.W + ' ' + back, () => {
      const D = this.tData().days, n = Stats.num(this.now), pts = [], dots = [];
      for (let i = Math.min(back, this.reach()) - 1; i >= 0; i--) { const v = Stats.avg7(D, n - i, 2), d = D[Stats.key(n - i)]; if (v !== null) pts.push({ x: n - i, v }); if (d && d.bw) dots.push({ x: n - i, v: d.bw }); }
      if (pts.length < 2 || dots.length < 3) return null;
      const all = pts.concat(dots).map((p) => p.v), lo = Math.min(...all), hi = Math.max(lo + 1, ...all), x0 = Math.min(pts[0].x, dots[0].x), w = Math.max(1, n - x0), X = (x) => 6 + (x - x0) / w * (this.W - 52), Y = (v) => 96 - (v - lo) / (hi - lo) * 84;
      return { pts, X, Y, x0, thin: w > 70 ? 3.5 : 7, thick: w > 70 ? 5 : 7, path: 'M' + pts.map((p) => X(p.x).toFixed(1) + ' ' + Y(p.v).toFixed(1)).join('L'), dots: dots.map((p) => 'M' + X(p.x).toFixed(1) + ' ' + Y(p.v).toFixed(1) + 'h.01').join('') };
    });
  }
  reach() { return this.memo('reach', () => { const k = Object.keys(this.tData().days).sort()[0]; return Math.max(56, k ? Stats.num(this.now) - Stats.num(k) + 1 : 0); }); }   // days since the first thing logged
  weightG() {
    const go = (g) => { const s = this.scale(); if (!s) return; let b = s.pts[0]; s.pts.forEach((p) => { if (Math.abs(s.X(p.x) - (g.x - 20)) < Math.abs(s.X(b.x) - (g.x - 20))) b = p; }); if (!this.state.wsc || this.state.wsc.x !== b.x) this.setState({ wsc: b }); };
    return this.graphG(go, () => this.setState({ wsc: null }));
  }

  // what the good days are still waiting for, and only that
  goodWait({ count, by, need, again }) {
    if (count >= need) return 'Enough workouts. Now it needs the same lifts on ' + again + ' different days.';
    return (count ? count + ' of ' + need + ' workouts with ' + (by === 'sleep' ? 'sleep logged the night before.' : 'food logged the day before.') : 'It needs ' + need + ' workouts, with sleep logged the night before or food the day before.') + (this.state.view ? '' : ' Then you\u2019ll see what your best days have in common.');
  }
  trendsVals() {
    const s = this.state, W = this.W, px = (n) => n + 'px', L = this.shown(), o = this.cur();
    const gap = L.length > 14 ? 3 : 5, pip = Math.min(L.length > 7 ? 10 : 14, Math.max(2, (W - 40 - 34) / Math.max(1, L.length - 1) - gap)).toFixed(2);   // one mark for every lift, however many
    const WT = this.memo('wt', () => Stats.weight(this.tData().days, this.now)), BN = this.memo('burn', () => Stats.burn(this.tData().days, this.now)), LK = this.memo('links ' + this.span('good'), () => { const from = Stats.num(this.now) - this.span('good'); return Stats.links(this.tWorks().filter((w) => Stats.num(w.date) >= from), this.tData().days); }), G = this.scale(), wsc = s.wsc;
    const foods = this.memo('foods', () => { let n = 0; for (let i = 1; i <= Stats.FIT.days; i++) if (Stats.cals(this.tDay(i)) !== null) n++; return n; });
    const SW = this.memo('setsw ' + this.span('sets'), () => Stats.sets(this.tWorks(), this.now, this.span('sets')));
    const good = { sleep: ['good sleep', 'short sleep'], rem: ['more REM sleep', 'less REM sleep'], deep: ['more deep sleep', 'less deep sleep'], protein: ['high protein', 'low protein'], carbs: ['high carbs', 'low carbs'], calories: ['big eating days', 'light eating days'] };
    const plot = this.memo('plot' + W + ' ' + this.span('good'), () => {
      const f = LK.top; if (!f) return null;
      const q = f.pts, xs = q.map((p) => p[0]), x0 = Math.min(...xs), x1 = Math.max(x0 + 0.1, ...xs), y = Math.max(1, ...q.map((p) => Math.abs(p[1]))), X = (x) => 8 + (x - x0) / (x1 - x0) * (W - 56), Y = (t) => 63 - t / y * 52, [k, b] = LK.line(q), hrs = ['sleep', 'rem', 'deep'].includes(f.k), u = hrs ? ' h' : f.k === 'calories' ? ' cal' : ' g', r = (x) => (hrs ? x.toFixed(1) : comma(x)) + u;
      return { dots: q.slice().sort((c, d) => c[0] - d[0]).map((p) => ({ x: px(X(p[0])), y: px(Y(p[1])) })), fit: 'M' + X(x0) + ' ' + Math.max(4, Math.min(122, Y(b + k * x0))) + 'L' + X(x1) + ' ' + Math.max(4, Math.min(122, Y(b + k * x1))), lo: r(x0) + (f.k === 'sleep' ? ' sleep' : f.k === 'calories' ? '' : ' ' + (f.k === 'rem' ? 'REM' : f.k)), hi: r(x1) };
    });
    // a week's average is the last 7 days with something in them, looking back three weeks at most. Longer ones take every day there is
    const most = (k) => (this.span(k) === 7 ? 7 : 1e5), far = (k) => (this.span(k) === 7 ? 21 : Math.min(this.span(k), this.reach()));
    const AV = this.memo('avg ' + this.span('day'), () => { const L = []; for (let i = 1; i <= far('day') && L.length < most('day'); i++) { const d = this.tDay(i); if (Stats.whole(d)) L.push(d); } return L.length < 3 ? null : Object.fromEntries(FIELDS.map((f) => [f, Stats.mean(L.map((d) => Stats.total(d, f)))]).concat([['days', L.length]])); });
    // without a tracker: the same average night from the times you typed
    const HN = this.memo('nightH ' + this.span('night'), () => { const L = []; for (let i = 0; i <= far('night') && L.length < most('night'); i++) { const d = Store.day(this.ago(i)); if (d.bed !== undefined && d.wake !== undefined) L.push(d); } const mid = (f) => this.clockT(Math.round(Stats.mean(L.map((d) => d[f])) / 5) * 5).join(' '); return L.length < 3 ? null : { n: L.length, min: Stats.mean(L.map((d) => Stats.sleep(d) * 60)), bed: mid('bed'), wake: mid('wake') }; });
    const NT = this.memo('night ' + this.span('night'), () => { const L = []; for (let i = 0; i <= far('night') && L.length < most('night'); i++) { const d = this.tDay(i); if (Stats.staged(d)) L.push(d.st); } return L.length < 3 ? null : { n: L.length, ...Object.fromEntries(['d', 'r', 'c', 'u', 'a'].map((k) => [k, Stats.mean(L.map((s) => s[k]))])) }; });
    const rate = WT.rate, sign = signed, long = !!G && this.span('wt') > 56 && G.pts[G.pts.length - 1].x - G.pts[0].x > 56, when = (n, back) => words(Stats.key(n), back > 200 ? { month: 'short', year: 'numeric' } : { month: 'short', day: 'numeric' });
    const wBig = wsc ? wsc.v.toFixed(1) : long ? sign(Math.round((G.pts[G.pts.length - 1].v - G.pts[0].v) * 10) / 10, 1) : rate !== null ? sign(rate, 1) : G ? G.pts[G.pts.length - 1].v.toFixed(1) : '', wCap = wsc ? '7-day average, ' + words(Stats.key(wsc.x), { month: 'short', day: 'numeric' }) : long ? 'lb since ' + words(Stats.key(G.pts[0].x), { month: 'short', year: 'numeric' }) : rate !== null ? 'lb a week' : '7-day average';
    return {
      hasLift: !!o, noLift: !o && !(!s.view && this.weeks().top), mineT: !s.view, theirsT: !!s.view, viewN: s.view ? s.view.name : '', viewOff: () => this.leaveView(), noLiftT: s.view ? 'No lines yet' : 'Your lines start soon', burnH: s.view ? 'Calories burned' : 'Calories you burn', avgH: s.view ? 'Average day' : 'Your average day', nightH: s.view ? 'Average night' : 'Your average night',
      firstT: s.view ? 'They show up after two workouts with the same exercise.' : this.finished().length ? 'One more workout with the same exercise and your first line shows up here.' : 'Finish two workouts with the same exercise and your first line shows up here.', pips: L.map((x) => ({ w: x === o ? '34px' : pip + 'px', o: x === o ? 1 : 0.4 })), pipG: gap + 'px', panels: this.row(), rngText: this.inWords(this.frames('lift')[this.frameAt('lift')]),
      shLifts: s.sheet === 'lifts', liftRows: this.liftList(), fr: this.frameVals(),
      pickOpen: () => { if (!this.noClick) this.openSheet('lifts'); }, chartW: px(W - 40), chartBox: '0 0 ' + (W - 40) + ' 150',
      hasW: !!G, noW: !G, wFrom: G ? when(G.x0, Stats.num(this.now) - G.x0) : '', wThin: G ? G.thin : 7, wThick: G ? G.thick : 7, wSay: '7-day average weight, ' + this.frames('wt')[this.frameAt('wt')], wBig, wCap, wCapFs: px(Math.min(28, this.snug(wCap, W - 40 - 10 - this.wideAs(wBig, 96)))), wNote: s.view ? (rate === null ? 'The weekly pace needs three weeks of weigh-ins.' : WT.now ? 'Averaging ' + WT.now.toFixed(1) + '.' : '') : this.weightNote(WT.now, rate), wPath: G ? G.path : 'M0 0', wDots: G ? G.dots : 'M0 0', wBox: '0 0 ' + (W - 40) + ' 104', wLine: wsc && G ? 'M' + G.X(wsc.x) + ' 0V104' : 'M-9 0', wBall: wsc && G ? 'M' + G.X(wsc.x) + ' ' + G.Y(wsc.v) + 'h.01' : 'M-9 0',
      hasB: !!BN, noB: !BN, burnT: BN ? comma(Math.round(BN.cal / 10) * 10) : '', burnN: BN && s.view ? 'Eating ' + comma(Math.round(BN.eaten / 10) * 10) + ' a day on average.' : BN ? this.eatNote(BN, WT.now) : '', burnW: Math.min(100, foods / Stats.FIT.food * 100) + '%', burnG: s.view ? 'Needs three weeks of food and weigh-ins.' : foods >= Stats.FIT.food ? 'Food\u2019s covered. Now it needs three weeks of weigh-ins, 3 or 4 a week.' : foods + ' of ' + Stats.FIT.food + ' days of food logged in the last three weeks. Then you\u2019ll see the calories you really burn.',
      setsOn: this.tWorks().some((w) => w.ex.some((x) => x.sets.length)), setsNo: !SW.length, sets: SW.map((x) => ({ id: x.m, n: MUSCLE[x.m], c: COLOR[x.m], w: (x.v / SW[0].v * 100).toFixed(1) + '%', v: this.perWeek(x.v), a: 'mb-' + x.m, say: MUSCLE[x.m] + ', ' + this.perWeek(x.v) + ' sets a week', go: () => this.openMuscle(x.m) })), setsN: 'No sets in the last ' + this.frames('sets')[this.frameAt('sets')].replace(/^1 /, '') + '.',
      goodPick: LK.ready.length > 0 || this.frameAt('good') < this.frames('good').length - 1, ready: LK.ready.length > 0, wait: !LK.ready.length, linkH: LK.top ? 'Good days follow' : 'What makes a good day', linkT: LK.top ? good[LK.top.k][LK.top.r > 0 ? 0 : 1].replace(/^./, (c) => c.toUpperCase()) : 'Nothing stands out yet', linkFs: LK.top ? '64px' : '40px', linkOff: !LK.top, linkN: 'Any link so far is small enough to be luck.' + (s.view ? '' : ' Keep logging.'), waitW: Math.min(100, LK.count / LK.need * 100) + '%', waitN: this.goodWait(LK),
      plotOn: !!plot, dots: plot ? plot.dots : [], dotW: plot && plot.dots.length > 90 ? '7px' : '10px', fit: plot ? plot.fit : 'M0 0', plotLo: plot ? plot.lo : '', plotHi: plot ? plot.hi : '', plotBox: '0 0 ' + (W - 40) + ' 126', saveLifts: () => this.save('lifts'), saveDays: () => this.save('days'), said: s.said,
      avgOn: !!AV, avgT: AV ? comma(AV.c) + ' cal, over ' + (this.span('day') === 7 ? (s.view ? 'the' : 'your') + ' last ' : '') + AV.days + ' full days' : '', avg: AV ? [['Protein', 'p', 4, '#FFE500'], ['Carbs', 'k', 4, '#4C93FF'], ['Unsat fat', 'u', 9, '#35D07F'], ['Sat fat', 's', 9, '#FF8A5C']].map(([n, f, e, c]) => ({ n, c, v: Math.round(AV[f]) + ' g', w: (AV[f] * e / Math.max(1, AV.p * 4 + AV.k * 4 + AV.u * 9 + AV.s * 9) * 100).toFixed(2) + '%' })) : [],
      handOn: !NT && !s.view && !!HN, hand: HN ? [{ v: hm(HN.min), n: 'a night' }, { v: HN.bed, n: 'asleep' }, { v: HN.wake, n: 'awake' }] : [], handT: HN ? 'Over ' + (this.span('night') === 7 ? 'your last ' : '') + HN.n + ' nights' : '', nightInk: s.view ? 'none' : 'underline', nightOn: !!NT, nightT: NT ? hm(NT.d + NT.r + NT.c + NT.u) + ' asleep, over ' + (this.span('night') === 7 ? (s.view ? 'the' : 'your') + ' last ' : '') + NT.n + ' tracked nights' : '', night: NT ? STAGES.map(([k, n, c]) => ({ n, c, v: hm(NT[k]), w: (NT[k] / (NT.d + NT.r + NT.c + NT.a) * 100).toFixed(2) + '%' })) : []
    };
  }
}
