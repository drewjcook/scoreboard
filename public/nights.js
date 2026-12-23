/* Every night you've logged, one at a time. Opens from the sleep on Check-in or on Trends.
   A night with stages shows when each one happened, and a finger on them slides through it. A night typed in shows its times against your usual ones. */
const ROWS = ['a', 'r', 'c', 'd'];   // Awake on top, Deep at the bottom
class Nights extends Lifting {
  inView() { return this.span('strip'); }   // nights in the strip at once
  // newest first: from today back to the first night logged, and never fewer than fill the strip
  nights() {
    const SEEN = this.inView();
    return this.memo('slog' + SEEN, () => {
      const D = Store.data.days, first = Object.keys(D).filter((k) => k <= this.now && D[k].wake !== undefined && D[k].bed !== undefined).sort()[0];
      if (!first) return null;
      const L = Array.from({ length: Math.max(SEEN, Stats.num(this.now) - Stats.num(first) + 1) }, (_, i) => {
        const key = this.ago(i), d = D[key] || {}, on = d.wake !== undefined && d.bed !== undefined;
        if (!on) return { key, on, five: d.five };
        const st = Stats.staged(d) && d.seg ? d.st : null, bits = { a: [], r: [], c: [], d: [] }, runs = [], all = d.wake - d.bed; let at = 0;
        if (st) (d.seg.match(/[a-z]\d+/g) || []).forEach((q) => { const m = +q.slice(1), k = bits[q[0]] ? q[0] : 'c', row = bits[k], last = runs[runs.length - 1]; if (last && last.k === k) { last.b += m; row[row.length - 1][1] += m / all; } else { runs.push({ k, id: k + row.length, a: at, b: at + m }); row.push([at / all, m / all]); } at += m; });
        return { key, on, bed: d.bed, wake: d.wake, five: d.five, st, bits, runs, min: Math.round(Stats.sleep(d) * 60) };
      }), on = L.filter((n) => n.on), lo = Math.max(-420, Math.min(...on.map((n) => n.bed)) - 12), hi = Math.max(lo + 600, Math.min(800, Math.max(...on.map((n) => n.wake)) + 12));
      return { L, lo, hi, slots: Object.fromEntries(ROWS.map((q) => [q, Math.min(40, Math.max(1, ...on.map((n) => n.bits[q].length)))])) };
    });
  }
  usualNight(i) {   // the middle one of the two weeks before it, for bedtime and for waking up
    const a = this.nights().L.slice(i + 1, i + 29).filter((n) => n.on).slice(0, 14), mid = (f) => { const v = a.map((n) => n[f]).sort((x, y) => x - y), h = v.length >> 1; return v.length % 2 ? v[h] : (v[h - 1] + v[h]) / 2; };
    return a.length < 3 ? null : { bed: mid('bed'), wake: mid('wake') };
  }
  offBy(m, u) { const d = Math.round((m - u) / 5) * 5, n = Math.abs(d); return n < 10 ? 'Your usual time' : (n < 60 ? n + ' min' : Math.floor(n / 60) + ' h' + (n % 60 ? ' ' + n % 60 + ' min' : '')) + (d > 0 ? ' later' : ' earlier') + ' than usual'; }
  clockT(m) { const t = (Math.round(m) + 2880) % 1440, h = Math.floor(t / 60); return [(h % 12 || 12) + ':' + String(t % 60).padStart(2, '0'), h < 12 ? 'am' : 'pm']; }
  roomy() {   // where everything goes, on any phone
    const H = this.H, big = H - this.low >= 720, fs = big ? 158 : 118, nh = big ? 126 : 94, top = 74 + nh + 18, free = H - this.low - 14 - top - 9 - 33 - 20 - 30 - 10 - 14 - 22, lane = Math.max(36, Math.min(58, Math.round(free * 0.5 / 4))), bars = Math.max(110, Math.min(240, free - lane * 4));
    return { fs, nh, top, lane, bars, tall: lane * 4 + 9, times: top + lane * 4 + 9 + 5, head: top + lane * 4 + 9 + 53, strip: top + lane * 4 + 9 + 93, pitch: (this.W - 80) / (this.inView() + 0.5) };
  }

  // ---- opening. From Check-in the time grows out of the page and the bar comes apart into its rows
  openNights(from) {
    const N = this.nights(), SEEN = this.inView();
    if (!N || this.state.nt || this.noClick) return;
    const back = from === 'log' ? this.state.cback : 0, day = N.L[back], sel = day && day.on ? back : Math.max(0, N.L.findIndex((n) => n.on)), off = Math.max(0, Math.min(N.L.length - SEEN, sel - SEEN + 1));
    this.stopRoll(); this.solid(true); this.place('nOff', off); this.place('nSide', 0); this.place('nDrop', 0);
    this.after = () => { if (from === 'log' && day && day.on) this.flyNight(false); else this.riseNight(); };
    this.setState({ nt: { sel, win: off, src: from === 'log' && day && day.on ? back : -1 } });
  }
  shutNights() { cancelAnimationFrame(this.nRaf); this.fx = undefined; if (!this.state.sheet) this.solid(false); this.setState({ nt: null }); }
  closeNights() {
    const s = this.state.nt;
    if (!s || this.nOut) return;
    if (s.sel === s.src && this.flyNight(true)) return;
    this.sp('nDrop').done = () => this.shutNights(); this.to('nDrop', 1, { k: 340, c: 36, e: 0.004 });
  }
  riseNight() {
    this.move(this.$('nights'), [{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.2,.9,.25,1)' }); this.growNights(120);
  }
  growNights(wait) { this.$('nights').querySelectorAll('[data-col]').forEach((el) => { const i = +el.dataset.col - Math.round(this.sp('nOff').x); if (i < this.inView() + 1) this.move(el, [{ transform: 'scaleY(0)' }, { transform: 'none' }], { duration: 340, delay: wait + Math.max(0, i) * Math.min(18, 270 / this.inView()), easing: 'cubic-bezier(.22,1.18,.36,1)' }); }); }
  flyNight(back) {
    const page = this.$('nights'), n0 = this.$('slN'), b0 = this.$('slB'), big = this.$('nBig');
    if (!page || !page.animate || (this.q && this.q.matches) || !n0 || !b0 || !big) return false;
    const play = (el, a, b, ms, wait, ease) => { const m = el.animate([a, b], { duration: back ? 210 : ms, delay: back ? 0 : wait, easing: back ? 'cubic-bezier(.4,0,.2,1)' : ease, fill: 'both', direction: back ? 'reverse' : 'normal' }); if (!back) m.onfinish = () => m.cancel(); return m; };
    const SP = 'cubic-bezier(.22,1.18,.36,1)', A = this.box(n0), B = this.box(big), bar = this.box(b0), R = this.roomy(), k = 50 / R.fs, whole = this.$('nPlain');
    const last = play(page, { backgroundColor: 'rgba(0,0,0,0)' }, { backgroundColor: '#000' }, 130, 0, 'linear');
    play(big, { transform: 'translate(' + (A.x - B.x) + 'px,' + (A.y - B.y + (46 - R.nh * k) / 2) + 'px) scale(' + k + ')' }, { transform: 'none' }, 460, 0, SP);
    const from = (el, x, w, wait) => { const t = this.box(el); if (t.w > 0.5) play(el, { transform: 'translate(' + (x - t.x).toFixed(2) + 'px,' + (bar.y - t.y).toFixed(2) + 'px) scale(' + (w / t.w).toFixed(4) + ',' + (bar.h / t.h).toFixed(4) + ')' }, { transform: 'none' }, 480, wait, SP); };
    page.querySelectorAll('[data-bit]').forEach((el) => { const q = this.nBits[el.dataset.bit]; if (q) from(el, bar.x + q[0] * bar.w, q[1] * bar.w, 40 + q[0] * 130); });
    if (whole) from(whole, bar.x, bar.w, 40);
    page.querySelectorAll('[data-fade]').forEach((el) => play(el, { opacity: 0 }, { opacity: 1 }, 200, 190, 'linear'));
    page.querySelectorAll('[data-drop]').forEach((el) => play(el, { opacity: 0, transform: 'translateY(-16px)' }, { opacity: 1, transform: 'none' }, 260, 90, SP));
    if (!back) { this.growNights(180); return true; }
    page.querySelectorAll('[data-col]').forEach((el) => play(el, { transform: 'scaleY(0)' }, { transform: 'none' }, 0, 0, SP));
    this.nOut = true; last.onfinish = () => { this.nOut = false; this.shutNights(); };
    return true;
  }

  widerStrip() {   // more nights at once, each still its own bar. The one picked stays in sight
    const L = this.frames('strip'), i = (this.frameAt('strip') + 1) % L.length, s = this.state.nt, back = SPANS[L[i]], off = Math.max(0, Math.min(Math.max(back, this.nights().L.length) - back, s.sel - back + 1));
    this.place('nOff', off); this.after = () => this.growNights(0); this.setState({ ...this.setFrame('strip', i), nt: { ...s, win: off } });
  }

  weekBars(from, s, R, Y, px, grey) {   // half a year: a gray bar for each week's average, and the night you're on in yellow over it
    const L = this.nights().L, out = [], bar = (id, i, n, bed, wake, bg, d) => out.push({ id, i, w: px(n * R.pitch - (n > 1 ? 2.4 : -1.4)), r: px(i * R.pitch), d, ink: '#C4C4C4', bg, y: px(Y(bed)), h: px(Math.max(3, Y(wake) - Y(bed))) });
    for (let i = Math.floor(from / 7) * 7; i < Math.min(L.length, s.win + this.inView() + 7); i += 7) {
      const w = L.slice(i, i + 7), on = w.filter((x) => x.on), first = w.find((x) => x.key.endsWith('-01')), avg = (f) => Stats.mean(on.map((x) => x[f]));
      bar('w' + i, i, 7, on.length ? avg('bed') : 0, on.length ? avg('wake') : 0, on.length ? grey : 'transparent', first ? words(first.key, { month: 'short' }) : '');
    }
    const n = L[s.sel]; if (n && n.on) bar('on', s.sel, 1, n.bed, n.wake, '#FFE500', '');
    return out;
  }

  // ---- choosing a night
  pickNight(i) { const s = this.state.nt, N = this.nights(); if (!s || !N) return; i = Math.max(0, Math.min(N.L.length - 1, i)); if (i !== s.sel) this.setState({ nt: { ...s, sel: i } }); }
  showNight(i) {   // and bring it into the strip
    const n = this.nights().L.length, SEEN = this.inView(), off = Math.round(this.sp('nOff').t); i = Math.max(0, Math.min(n - 1, i)); this.pickNight(i);
    const to = i > off + SEEN - 1 ? i - SEEN + 1 : i < off ? i : off; this.to('nOff', Math.max(0, Math.min(n - SEEN, to)), { k: 260, c: 30 });
  }
  // the strip: the night under your finger. Holding at the left end keeps going back
  stripG() {
    const follow = () => { const x = Math.max(62, Math.min(this.W - 21, this.fx)); this.pickNight(Math.floor((this.W - 20 - x) / this.roomy().pitch + this.sp('nOff').x)); };
    const run = (t) => {
      if (this.fx === undefined || !this.state.nt) return;
      const dt = this.fT ? Math.min(0.034, (t - this.fT) / 1000) : 0, back = Math.max(0, 74 - this.fx), on = Math.max(0, this.fx - this.W + 26), v = back ? 5 + back * 0.32 : on ? -5 - on * 0.5 : 0; this.fT = t;
      if (v) { const s = this.sp('nOff'), x = Math.max(0, Math.min(this.nights().L.length - this.inView(), s.x + v * dt * this.inView() / 14)); if (x !== s.x) { this.place('nOff', x); follow(); } }
      this.nRaf = requestAnimationFrame(run);
    };
    const go = (g) => { this.fx = g.x; follow(); };
    return {
      now: true, start: (a, g) => { this.fT = 0; this.place('nOff', this.sp('nOff').x); go(g); cancelAnimationFrame(this.nRaf); this.nRaf = requestAnimationFrame(run); }, move: go,
      end: () => { this.fx = undefined; cancelAnimationFrame(this.nRaf); if (!this.state.nt) return; this.to('nOff', Math.round(this.sp('nOff').x), { k: 260, c: 30 }); this.showNight(this.state.nt.sel); }
    };
  }
  // the top: sideways for the next night, down to close
  nightG() {
    return {
      start: (axis, g) => { g.way = axis; },
      move: (g) => { const s = this.state.nt, n = this.nights().L.length; if (!s) return; if (g.way === 'x') this.place('nSide', g.dx * ((g.dx < 0 && !s.sel) || (g.dx > 0 && s.sel === n - 1) ? 0.12 : 0.4)); else this.place('nDrop', Math.max(0, g.dy) / this.H); },
      end: (g, v) => {
        if (!this.state.nt) return;
        if (g.way === 'x') { this.to('nSide', 0, { k: 420, c: 30, e: 0.3 }); if (!v.cancel && Math.abs(g.dx + v.vx * 0.09) > 46) this.showNight(this.state.nt.sel + (g.dx > 0 ? 1 : -1)); return; }
        if (!v.cancel && (g.dy > 130 || (g.dy > 24 && v.vy > 500))) { this.sp('nDrop').done = () => this.shutNights(); this.to('nDrop', 1, { k: 300, c: 34, e: 0.004 }); } else this.to('nDrop', 0, { k: 420, c: 32, e: 0.001 });
      }
    };
  }
  // the rows: slide through the night. A stretch too thin to hit, like most times awake, catches a finger near it, but never one past the middle of the stretch next to it
  lanesG() {
    const page = this.nightG(), off = () => { const s = this.state.nt; if (s && s.hit !== undefined) this.setState({ nt: { ...s, hit: undefined } }); };
    const go = (g) => {
      const s = this.state.nt, n = s && this.nights().L[s.sel]; if (!n || !n.runs || !n.runs.length) return;
      const all = n.wake - n.bed, one = all / (this.W - 108), m = Math.max(0, Math.min(1, (g.x - 88) / (this.W - 108))) * all; const near = (r) => (r ? Math.min(6 * one, (r.b - r.a) / 2) : 0); let hit = n.runs.findIndex((r) => m < r.b), best = Infinity;
      if (hit < 0) hit = n.runs.length - 1;
      n.runs.forEach((r, i) => { const d = Math.abs(m - (r.a + r.b) / 2); if (r.b - r.a < 14 * one && d < best && m >= r.a - near(n.runs[i - 1]) && m <= r.b + near(n.runs[i + 1])) { best = d; hit = i; } });
      this.nAt = Math.max(n.runs[hit].a, Math.min(n.runs[hit].b, Math.round(m)));
      if (s.hit !== hit) this.setState({ nt: { ...s, hit } }); else this.drawRun();
    };
    return {
      now: true, start: (a, g) => { g.t0 = performance.now(); go(g); },
      move: (g) => {
        if (!g.way && Math.hypot(g.dx, g.dy) > 9) { g.way = g.dy > Math.abs(g.dx) * 1.3 && performance.now() - g.t0 < 300 ? 'y' : 'x'; if (g.way === 'y') off(); }   // a quick pull down still closes the page
        if (g.way === 'y') page.move(g); else go(g);
      },
      end: (g, v) => { if (g.way === 'y') page.end(g, v); else off(); }
    };
  }
  drawRun() {   // the line, and the time in the big number's place. These change with every minute, so they skip a full redraw
    const line = this.$('nLine'), s = this.state.nt; if (!line || !s) return;
    const n = this.nights().L[s.sel], t = this.clockT(n.bed + this.nAt), [h, m] = t[0].split(':');
    line.style.transform = 'translateX(' + (88 + this.nAt / (n.wake - n.bed) * (this.W - 108)).toFixed(2) + 'px)';
    [['nH', h], ['nM1', m[0]], ['nM2', m[1]], ['nAm', t[1]]].forEach(([k, v]) => { const e = this.$(k); if (e.textContent !== v) e.textContent = v; });
  }
  drawNights() {
    const page = this.$('nights'), s = this.state.nt; if (!page || !s) return;
    const drop = this.sp('nDrop', 0).x, side = this.sp('nSide', 0).x, off = this.sp('nOff', 0).x;
    page.style.transform = drop ? 'translateY(' + (drop * 100).toFixed(3) + '%)' : 'none';
    this.$('nSlide').style.transform = side ? 'translateX(' + side.toFixed(2) + 'px)' : 'none';
    this.$('nTape').style.transform = 'translateX(' + (off * this.roomy().pitch).toFixed(2) + 'px)';
    this.drawRun();
    const win = Math.round(off); if (win !== s.win) { clearTimeout(this.nWin); this.nWin = setTimeout(() => { const q = this.state.nt, w = Math.round(this.sp('nOff').x); if (q && w !== q.win) this.setState({ nt: { ...q, win: w } }); }, 0); }
  }

  nightVals() {
    const s = this.state.nt, N = this.nights(), can = !!N && !this.state.view;
    if (!s || !N) return { nights: false, canNights: !!N, nightsLog: () => this.openNights('log'), nightsTrend: () => { if (can) this.openNights('trend'); } };
    const px = (v) => (Math.round(v * 100) / 100) + 'px', R = this.roomy(), SEEN = this.inView(), fine = SEEN > 14, W = this.W, n = N.L[Math.min(s.sel, N.L.length - 1)], st = n.on && n.st, grey = '#6E6E6E', of = Object.fromEntries(STAGES.map(([k, name, c]) => [k, { name, c }])), T = W - 108, u = n.on && !st ? this.usualNight(s.sel) : null;
    this.nBits = {};
    const day = (k, how) => words(k, how), win = N.L.slice(s.win, s.win + SEEN), got = win.filter((x) => x.on), scale = R.bars / (N.hi - N.lo), Y = (m) => (m - N.lo) * scale, hours = [];
    for (let h = -480; h <= 780; h += 240) { const y = Y(h); if (y > 6 && y < R.bars - 4) hours.push({ y: px(y), t: px(y - 8), n: this.clockT(h)[0].replace(':00', '') + ' ' + this.clockT(h)[1] }); }
    const bed = n.on ? this.clockT(n.bed) : ['', ''], wake = n.on ? this.clockT(n.wake) : ['', ''], from = Math.max(0, s.win - 2), short = { month: 'short', day: 'numeric' };
    const run = st && s.hit !== undefined ? n.runs[s.hit] : null, a = run && this.clockT(n.bed + run.a), z = run && this.clockT(n.bed + run.b), litW = run && Math.max(12, (run.b - run.a) / (n.wake - n.bed) * T), big = R.fs > 150;
    return {
      nights: true, canNights: true, nightsOff: () => this.closeNights(), nM: { fs: px(R.fs), nh: px(R.nh), top: px(R.top), lane: px(R.lane), tall: px(R.tall), times: px(R.times), head: px(R.head), strip: px(R.strip), upper: px(R.head - 12), bars: px(R.bars), days: px(R.bars + 14), stripH: px(R.bars + 40), restT: px(74 + R.nh - 62), lv: R.lane >= 49 ? '32px' : '26px', ln: R.lane >= 49 ? '16px' : '14px', hand: px(R.top + 76), handFs: R.lane >= 46 ? '68px' : '48px', hf: big ? '100px' : '75px', hh: big ? '80px' : '60px', hs: big && W >= 385 ? '32px' : '27px' },
      nHit: !!run, nTot: run ? 0 : 1, nRun: run ? { n: of[run.k].name + ' ' + (run.b - run.a) + ' min', c: of[run.k].c, when: a[0] + ' to ' + z.join(' '), x: px(88 + (run.a + run.b) / 2 / (n.wake - n.bed) * T - litW / 2), w: px(litW), y: px(ROWS.indexOf(run.k) * (R.lane + 3)) } : {},
      nSay: st ? n.runs.filter((r) => r.k === 'a').map((r) => 'Awake ' + this.clockT(n.bed + r.a).join(' ') + ' for ' + (r.b - r.a) + ' min').join(', ') || 'Never awake' : '',
      nDate: this.dated(n.key, 'long'), nOn: n.on, nNone: !n.on, nInk: n.on ? '#fff' : grey, nH: this.reel(n.on ? Math.floor(n.min / 60) : 0, 2), nMin: this.reel(n.on ? n.min % 60 : 0, 2, true), nFive: n.five ? n.five + '/5' : '--', nFiveC: n.five ? '#fff' : grey,
      nLanes: ROWS.map((q, i) => ({ id: q, n: of[q].name, c: of[q].c, y: px(i * (R.lane + 3)), on: st ? 1 : 0, v: st ? hm(st[q]) : '0:00', bits: Array.from({ length: N.slots[q] }, (_, j) => { const b = st ? n.bits[q][j] : null, l = st ? n.bits[q] : [], end = l.length ? l[l.length - 1] : [0.5, 0], x = b ? b[0] : end[0] + end[1], id = q + j; if (b) this.nBits[id] = b; return { id, o: !run || run.id === id ? 1 : 0.3, x: px(68 + x * T), w: b ? px(Math.max(1.5, b[1] * T)) : '0px' }; }) })),
      nStaged: !!st, nHand: n.on && !st, nX: ((n.on ? n.bed + 360 : 0) / 10.8).toFixed(3) + '%', nW: ((n.on ? n.wake - n.bed : 0) / 10.8).toFixed(3) + '%', nBed: bed.join(' '), nWake: wake.join(' '), nBedT: bed[0], nBedA: bed[1], nWakeT: wake[0], nWakeA: wake[1], nBedU: u ? this.offBy(n.bed, u.bed) : '', nWakeU: u ? this.offBy(n.wake, u.wake) : '',
      nLog: () => { const back = this.state.nt.sel; this.sp('nDrop').done = () => this.shutNights(); this.to('nDrop', 1, { k: 340, c: 36, e: 0.004 }); this.goTab(TAB.check, 0, back); },
      nWider: () => { if (!this.noClick) this.widerStrip(); }, nWiderSay: 'Nights shown, ' + this.frames('strip')[this.frameAt('strip')], nSpan: s.win === 0 ? 'Last ' + this.frames('strip')[this.frameAt('strip')] : day(win[win.length - 1].key, short) + ' to ' + day(win[0].key, short), nMean: got.length ? hm(Stats.mean(got.map((x) => x.min))) + ' a night' : '',
      nHours: hours, nLast: N.L.length - 1, nFrom: N.L.length - 1 - s.sel, nKey: (e) => this.showNight(N.L.length - 1 - +e.target.value), nTapeW: px(N.L.length * R.pitch),
      nCols: SEEN > 60 ? this.weekBars(from, s, R, Y, px, grey) : N.L.slice(from, s.win + SEEN + 3).map((x, j) => { const i = from + j; return { id: i, i, w: px(R.pitch - (fine ? R.pitch * 0.22 : 3.2)), r: px(i * R.pitch), d: !fine ? 'SMTWTFS'[new Date(x.key + 'T12:00').getDay()] : x.key.endsWith('-01') ? day(x.key, { month: 'short' }) : '', ink: i === s.sel && !fine ? '#FFE500' : '#C4C4C4', bg: i === s.sel ? '#FFE500' : grey, y: px(x.on ? Y(x.bed) : R.bars - 3), h: px(x.on ? Math.max(3, (x.wake - x.bed) * scale) : i === s.sel ? 3 : 0) }; })
    };
  }
}
