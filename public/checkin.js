/* Check-in: weight, sleep and how rested you feel, for today or any day before it.
   Nothing counts as logged until it's touched, so guesses show in grey. Under them, what that day held and a calendar. */
class Checkin extends Trends {
  ck() { return this.ago(this.state.cback); }
  check(patch) { Store.setDay(this.ck(), patch); this.changed(); this.setState({}); }
  before(f) { return this.memo('b' + f + this.ck(), () => { const at = this.ck(), D = Store.data.days; return Object.keys(D).filter((k) => k < at && D[k][f] !== undefined).sort().pop(); }); }
  bw() { const t = this.state.tmp, d = Store.day(this.ck()); if (t && t.key === 'bw') return { v: t.v, on: true }; if (d.bw) return { v: d.bw, on: true }; const k = this.before('bw'); return { v: k ? Store.day(k).bw : 180, on: false, k }; }
  slept() { const s = this.state.slp, d = Store.day(this.ck()); if (s) return { ...s, on: true }; if (d.wake !== undefined) return { bed: d.bed, wake: d.wake, on: true, st: d.st, seg: d.seg }; const k = this.before('wake'), p = k ? Store.day(k) : { bed: -30, wake: 450 }; return { bed: p.bed, wake: p.wake, on: false }; }
  // changing a night the watch logged makes it yours: the stages no longer fit, and the watch won't change it back
  mine(bed, wake) { return { bed, wake, st: undefined, seg: undefined, src: Store.day(this.ck()).src ? 'me' : undefined }; }
  // takes a number back off the day. A night the watch sent is marked as yours, so the watch doesn't put it straight back
  clear(what) {
    if (this.noClick) return;
    this.stopRoll();
    this.check(what === 'bw' ? { bw: undefined } : what === 'five' ? { five: undefined } : { bed: undefined, wake: undefined, st: undefined, seg: undefined, src: Store.day(this.ck()).src ? 'me' : undefined });
  }
  clearFive() { this.clear('five'); this.to('five', 0, { k: 380, c: 34 }); }
  level() { const five = this.state.fv || Store.day(this.ck()).five || 0; this.to('five', five, { k: 120, c: 17 }); this.to('pb', this.bigFill(), { k: 90, c: 15 }); }
  // the bar runs from 6 pm to noon; minutes count from midnight, so 6 pm is -360
  sleepG() {
    const full = () => this.W - 40, A = -360, Z = 720, all = Z - A;
    return {
      tap: () => { const s = this.slept(); if (!s.on) this.check(this.mine(s.bed, s.wake)); else this.later(() => this.openNights('log'), 0); },
      start: (axis, g) => {
        if (axis !== 'x') return false;
        const s = this.slept(), m = g.px / full() * all + A, near = 36 / full() * all, L = Math.abs(m - s.bed), R = Math.abs(m - s.wake);
        this.s0 = { bed: s.bed, wake: s.wake, part: Math.min(L, R) < near ? (L < R ? 'l' : 'r') : m > s.bed && m < s.wake ? 'm' : L < R ? 'l' : 'r' }; this.setState({ slp: this.s0 });
      },
      move: (g) => {
        const d = Math.round(g.dx / full() * all / 5) * 5, a = this.s0, p = a.part; let { bed, wake } = a;
        if (p === 'l') bed = Math.max(A, Math.min(wake - 60, bed + d)); else if (p === 'r') wake = Math.min(Z, Math.max(bed + 60, wake + d));
        else { const q = Math.max(A - bed, Math.min(Z - wake, d)); bed += q; wake += q; }
        const s = this.state.slp; if (!s || bed !== s.bed || wake !== s.wake) this.setState({ slp: { bed, wake, part: p } });
      },
      end: () => { const s = this.state.slp; if (s) { Store.setDay(this.ck(), this.mine(s.bed, s.wake)); this.changed(); } this.setState({ slp: null }); }
    };
  }
  fiveG() {   // tapping the number that's lit turns it off
    const go = (g) => { const x = Math.min(5, Math.max(0.12, g.x / this.fw)), fv = Math.min(5, Math.max(1, Math.ceil(x))); this.to('five', g.trail.length ? x : fv, { k: 700, c: 48 }); if (fv !== this.state.fv) this.setState({ fv }); };
    return { now: true, start: (a, g) => go(g), move: go, end: (g, v) => { const five = this.state.fv; if (five && !v.cancel) { const same = Math.hypot(g.dx, g.dy) < 7 && five === Store.day(this.ck()).five; Store.setDay(this.ck(), { five: same ? undefined : five }); this.changed(); this.rated = performance.now(); } this.setState({ fv: null }); this.to('five', Store.day(this.ck()).five || 0, { k: 380, c: 26 }); } };
  }
  // ----------------- sleep from the watch: a Shortcut sends it to the server, and it arrives here with everything else
  takeSleep() { const s = Store.sleep(); if (!s || s.at === this.sleptAt) return; this.sleptAt = s.at; if (this.keepNights(s.nights || {})) this.later(() => this.level(), 30); }
  keepNights(nights) {
    let n = 0;
    Object.keys(nights).forEach((k) => {
      const d = Store.day(k), { bed, wake, st, seg } = nights[k], same = d.seg === seg && d.bed === bed && d.wake === wake;
      if (k > this.now || d.src === 'me' || same) return;   // yours, or already here
      Store.setDay(k, { bed, wake, st, seg, src: 'watch' }); n++;
    });
    return n;
  }
  nightBar(sl) {   // the night in order, one colour for each stage
    const total = sl.wake - sl.bed, of = Object.fromEntries(STAGES.map(([k, , c]) => [k, c])); let at = 0; const stops = [];
    (sl.seg.match(/[a-z]\d+/g) || []).forEach((q) => { const from = at / total * 100, c = of[q[0]] || '#fff'; at += +q.slice(1); stops.push(c + ' ' + from.toFixed(2) + '% ' + (at / total * 100).toFixed(2) + '%'); });
    return stops.length > 1 ? 'linear-gradient(90deg,' + stops.join(',') + ')' : '#fff';
  }

  drawCheck() { const f = this.$('fill'); if (f) f.style.clipPath = 'inset(0 ' + Math.max(0, 100 - this.sp('five', 0).x * 20).toFixed(2) + '% 0 0)'; }

  // ================= the calendar: a month at a time, each day in the colours of what was trained. Tap one to see it or fill it in
  monthsTo(key) { const [a, b] = this.now.split('-').map(Number), [y, m] = key.split('-').map(Number); return (a - y) * 12 + b - m; }   // how many months ago
  lastMonth() { return this.monthsTo(this.ago(this.oldest())); }
  // what was trained that day, in the same words and colours as a past day on Lift
  did(key) {
    const W = this.memo('did', () => { const o = {}; this.works().forEach((w) => { if ((w.done || w.date !== this.now) && w.ex.some((x) => x.sets.length)) (o[w.date] = o[w.date] || []).push(w); }); return o; })[key] || [];
    const C = this.moves(key), mark = Store.day(key).mark;
    return { ms: [...new Set(W.flatMap((w) => w.ex.filter((x) => x.sets.some((q) => !q.warm)).map((x) => x.m)))], cardio: C.length > 0, name: W.length ? W.map((w) => w.name).join(' + ') : C.length === 1 ? C[0].k : C.length ? 'Cardio' : mark ? 'Rest day' : '' };
  }
  paint(d) { const c = d.ms.slice(0, 2).map((m) => COLOR[m]).concat(d.cardio ? COLOR.cardio : []); return !c.length ? '' : c.length === 1 ? c[0] : 'linear-gradient(90deg,' + (c.length === 2 ? c[0] + ' 0 68%,' + c[1] + ' 68%' : c[0] + ' 0 50%,' + c[1] + ' 50% 76%,' + c[2] + ' 76%') + ')'; }
  // back: how many months ago. This month stops at the end of this week
  month(back) {
    return this.memo('month' + back, () => {
      const [Y, M] = this.now.split('-').map(Number), first = new Date(Y, M - 1 - back, 1), y = first.getFullYear(), m = first.getMonth(), at = first.getDay(), all = new Date(y, m + 1, 0).getDate(), k0 = Stats.num(this.now), old = this.oldest();
      const today = new Date(Y, M - 1, Number(this.now.slice(8))), n = back ? all : Math.min(all, today.getDate() + 6 - today.getDay()), base = y + '-' + String(m + 1).padStart(2, '0') + '-';
      return { id: base, back, name: first.toLocaleDateString('en-US', y === Y ? { month: 'long' } : { month: 'long', year: 'numeric' }), rows: Math.ceil((at + n) / 7), at,
        cells: Array.from({ length: n }, (_, i) => {
          const key = base + String(i + 1).padStart(2, '0'), ago = k0 - Stats.num(key), can = ago >= 0 && ago <= old, d = can ? this.did(key) : null, bg = d ? this.paint(d) : '';
          return { id: i, d: i + 1, off: !can, col: i ? 'auto' : at + 1, bg: can ? bg || '#262626' : 'transparent', fg: !can ? '#5A5A5A' : bg ? '#000' : '#C4C4C4', say: words(key, { weekday: 'long', month: 'long', day: 'numeric' }) + (d && d.name ? ', ' + d.name : ''), go: () => { if (!this.noClick) this.pickDay(ago); } };
        }) };
    });
  }
  // the day this page is on. The calendar follows it
  setCk(cback) {
    this.stopRoll(); this.setState({ cback }); this.later(() => this.level(), 20);
    const mon = this.monthsTo(this.ago(cback)); if (mon !== this.state.mon) this.goMonth(mon);
  }
  pickDay(back) {
    const p = this.$('p1'); this.setCk(back);
    if (p.scrollTop) p.scrollTo({ top: 0, behavior: this.q && this.q.matches ? 'auto' : 'smooth' });
  }
  goMonth(mon) { this.to('mon', -mon, { k: 240, c: 28 }); this.setState({ mon }); }
  monthG() {
    return {
      start: (axis) => { if (axis !== 'x') return false; this.m0 = this.sp('mon').x; },
      move: (g) => this.place('mon', this.rub(this.m0 - g.dx / this.W, -this.lastMonth(), 0)),
      end: (g, v) => {
        const n = Math.round(this.sp('mon').x - v.vx / this.W * 0.16); this.sp('mon').v = -v.vx / this.W;
        this.goMonth(-Math.min(0, Math.max(-this.lastMonth(), Math.min(Math.ceil(this.m0 + 0.01), Math.max(Math.floor(this.m0 - 0.01), n)))));
      }
    };
  }
  drawMonths() { const x = this.sp('mon', 0).x; if (this.el) this.el.querySelectorAll('[data-mon]').forEach((e) => { const d = -e.dataset.mon - x; e.style.visibility = Math.abs(d) < 1 ? 'inherit' : 'hidden'; e.style.transform = 'translateX(' + (d * this.W).toFixed(2) + 'px)'; }); }

  checkVals() {
    const s = this.state, key = s.roll ? s.roll.key : '', reel = (...a) => this.reel(...a), ck = this.ck(), today = s.cback === 0, D = Store.day(ck), bw = this.bw(), sl = this.slept(), span = sl.wake - sl.bed, slept = sl.st ? sl.st.d + sl.st.r + sl.st.c + sl.st.u : span;
    const did = this.did(ck), ate = Math.round(Stats.cals(D) || 0), last = this.lastMonth(), near = [s.mon - 1, s.mon, s.mon + 1].filter((b) => b >= 0 && b <= last), tall = this.tall = Math.max(5, this.state.page === TAB.check ? this.tall || 0 : 0, this.month(s.mon).rows);   // never shorter while you look, so the page can't jump
    const clock = (t) => { const q = ((t % 1440) + 1440) % 1440; return String(Math.floor(q / 60)).padStart(2, '0') + ':' + String(q % 60).padStart(2, '0'); };
    const mins = (e) => { const [h, i] = e.target.value.split(':').map(Number); return Number.isFinite(h) && Number.isFinite(i) ? h * 60 + i : null; };
    const going = s.mini && !!this.work && this.work.date === ck && !did.ms.length, bg = this.paint(going ? { ms: [...new Set(this.EX.map((x) => x.m))], cardio: did.cardio } : did);   // the lift that's been put down
    return {
      bwT: today ? 'Weight today' : 'Weight, ' + this.dated(ck, 'short'), cBack: () => { if (s.cback < this.oldest()) this.setCk(s.cback + 1); }, cFwd: () => { if (s.cback) this.setCk(s.cback - 1); }, cFirst: s.cback >= this.oldest(), cToday: today, cFwdC: today ? '#B8B8B8' : '#000',
      bwA: reel(Math.floor(bw.v + 0.001), 3), bwB: reel(Math.round(bw.v * 10) % 10, 1, true), bwC: bw.on ? '#000' : '#A3A3A3', bwOp: key === 'bw' || s.bwT !== null ? 0 : 1, onBw: key === 'bw', asideB: key === 'bw' ? 0 : 1, asideOn: key === 'bw' ? 'none' : 'auto',
      bwVal: s.bwT === null ? bw.v.toFixed(1) : s.bwT, bwInk: s.bwT === null ? 'transparent' : '#000', bwType: (e) => { const t = e.target.value.replace(/[^0-9.]/g, ''); if (+t >= 80 && +t <= 400) { Store.setDay(ck, { bw: Math.round(+t * 10) / 10 }); this.changed(); } this.setState({ bwT: t }); },
      bwFocus: (e) => { e.target.select(); }, bwBlur: () => this.setState({ bwT: null }), bwKeys: this.arrows(() => this.check({ bw: Math.round((this.bw().v + 0.1) * 10) / 10 }), () => this.check({ bw: Math.round((this.bw().v - 0.1) * 10) / 10 })),
      bwSame: !bw.on, bwHas: !!D.bw, bwClear: () => this.clear('bw'), slHas: D.wake !== undefined, slClear: () => this.clear('sleep'), fvHas: !!D.five, fvUp: D.five ? 'translateY(-9px)' : 'none', fvClear: () => this.clearFive(), bwLog: () => this.check({ bw: bw.v }), bwSay: bw.k ? 'Same as ' + words(bw.k, { weekday: 'short' }) + ', log ' + bw.v.toFixed(1) : 'Log ' + bw.v.toFixed(1), bwNote: (() => { const k = this.before('bw'); if (!bw.on) return ''; if (!k) return 'Logged'; const d = Math.round((bw.v - Store.day(k).bw) * 10) / 10; return d ? signed(d, 1) + ' lb since ' + words(k, { weekday: 'long' }) : 'Same as ' + words(k, { weekday: 'long' }); })(),
      noNights: !this.nights(), slSay: 'Slept ' + hm(slept) + '. See every night', slUnder: this.nights() ? 'inset 0 -3px 0 ' + (sl.on ? '#fff' : '#6E6E6E') : 'none',
      slH: reel(Math.floor(slept / 60), 2), slM: reel(slept % 60, 2, true), slC: sl.on ? '#fff' : '#6E6E6E', slBar: !sl.on ? '#6E6E6E' : sl.seg ? this.nightBar(sl) : '#fff', staged: Stats.staged(sl), stages: sl.st ? STAGES.map(([k, n, c]) => ({ n, c, v: hm(sl.st[k]) })) : [], slT: sl.on ? 'Slept' : 'Slept?', slX: ((sl.bed + 360) / 10.8).toFixed(3) + '%', slW: (span / 10.8).toFixed(3) + '%', gripL: 'scaleY(' + (sl.part === 'l' || sl.part === 'm' ? 1.7 : 1) + ')', gripR: 'scaleY(' + (sl.part === 'r' || sl.part === 'm' ? 1.7 : 1) + ')',
      ticks: [-180, 0, 180, 360, 540].map((t) => ({ x: ((t + 360) / 10.8).toFixed(2) + '%' })), bedV: clock(sl.bed), wakeV: clock(sl.wake), bedSet: (e) => { let t = mins(e); if (t === null) return; if (t >= 720) t -= 1440; this.check(this.mine(Math.max(-360, Math.min(sl.wake - 60, t)), sl.wake)); }, wakeSet: (e) => { const t = mins(e); if (t !== null) this.check(this.mine(sl.bed, Math.min(720, Math.max(sl.bed + 60, t)))); },
      fives: [1, 2, 3, 4, 5].map((n) => ({ n, on: D.five === n, say: 'Rested ' + n + ' of 5', line: n > 1 ? '2px solid #000' : '0', pick: (e) => { if (e.detail === 0 && performance.now() - (this.rated || -1e4) > 700) { const off = D.five === n; this.check({ five: off ? undefined : n }); this.to('five', off ? 0 : n); } } })),
      fiveW: this.fw * 5 + 'px', fw: this.fw + 'px',
      // what the day held, and where to change it
      didT: going ? s.name : did.name || (today ? 'No workout yet' : 'No workout'), didBg: bg || '#333', didFg: bg ? '#000' : '#fff', didGo: () => { if (this.noClick) return; if (going) this.tuck(false); else this.goTab(TAB.lift, 0, s.cback); }, ateT: ate ? comma(ate) + ' cal' : 'No food', ateGo: () => { if (!this.noClick) this.goTab(TAB.food, 0, s.cback); },
      months: near.map((b) => { const m = this.month(b), on = m.id === ck.slice(0, 8), i = on ? m.at + Number(ck.slice(8)) - 1 : 0; return { ...m, h: 44 + m.rows * 47 + 4 + 'px', on, x: (i % 7) / 7 * 100 + '%', y: 44 + Math.floor(i / 7) * 47 - 3 + 'px' }; }),
      monH: 44 + tall * 47 + 4 + 'px', monBack: () => { if (!this.noClick && s.mon < last) this.goMonth(s.mon + 1); }, monFwd: () => { if (!this.noClick && s.mon) this.goMonth(s.mon - 1); }, monOld: s.mon >= last, monNew: !s.mon, monBackC: s.mon >= last ? '#5A5A5A' : '#fff', monFwdC: s.mon ? '#fff' : '#5A5A5A'
    };
  }
}
