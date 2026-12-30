/* Looking back at food. The bars on Food are the last days of whichever number is the big one: slide along them to change the day.
   A tap on the bar of the day you're on opens the week: each day is a stack of what was eaten, as tall as its calories, and the day you're on is wide enough to read.
   A tap on a food there opens it.
   Both follow the one day Food is on (cback), so closing the week leaves you there. Each has its own spring for how many days back its right edge is. */
const LEAD = { p: '#FFE500', k: '#4C93FF', s: '#FF8A5C', '': '#9A9A9A' };   // protein, carbs, fat, and gray for one that can't be told
const BAR = 128;   // the tallest a bar on Food can be
const SLIM = 22, STEP = 25, DAYS_WIDE = 7;   // a day that isn't open, how far apart they are, and how many show at once
// The colour of a food: protein if at least a quarter of its calories are, or else whichever of carbs and fat has more
const leadOf = (e) => {
  const p = (e.p || 0) * 4, k = (e.k || 0) * 4, f = ((e.s || 0) + (e.u || 0)) * 9, all = e.c || p + k + f;
  return !all || !(p + k + f) ? '' : p >= all * 0.25 ? 'p' : e.k === undefined || (e.s === undefined && e.u === undefined) ? '' : k >= f ? 'k' : 's';
};

class Week extends Macros {
  // ----------------- what both share
  lastOff(n) { return Math.max(0, this.oldest() + 1 - n); }
  // Keeps the day you're on in sight, however it was changed. Not while a finger is moving it
  keepIn() {
    const c = this.state.cback, go = (n, at, seen) => { if (this.sp(n, 0).t !== at) { if (seen) this.to(n, at, { k: 420, c: 38 }); else this.place(n, at); } };
    if (!this.creeping) [['ebOff', this.eatRoom().n, this.state.page === TAB.food && !this.state.wk], ['wkOff', DAYS_WIDE, !!this.state.wk]].forEach(([k, n, seen]) => { const t = Math.round(this.sp(k, 0).t); go(k, Math.min(this.lastOff(n), Math.max(0, c > t + n - 1 ? c - n + 1 : c < t ? c : t)), seen); });
    go('wkAt', c, !!this.state.wk);
  }
  // A finger held past either end keeps going. push() says how many days a second, and then() finds the day under the finger again
  creep(k, n, push, then) {
    let was = 0; this.creeping = true; this.place(k, this.sp(k).x); cancelAnimationFrame(this.creepR);
    const run = (t) => {
      if (!this.creeping) return;
      const dt = was ? Math.min(0.034, (t - was) / 1000) : 0, v = push(), s = this.sp(k), x = Math.max(0, Math.min(this.lastOff(n), s.x + v * dt)); was = t;
      if (v && x !== s.x) { this.place(k, x); then(); }
      this.creepR = requestAnimationFrame(run);
    };
    this.creepR = requestAnimationFrame(run);
  }
  landOn(k) { this.creeping = false; cancelAnimationFrame(this.creepR); this.to(k, Math.round(this.sp(k).x), { k: 260, c: 30 }); this.setState({}); }
  pickEat(i) { i = Math.max(0, Math.min(this.oldest(), i)); if (i !== this.state.cback) this.setCk(i); }
  // which days are drawn. It only changes once a whole day has gone past, and never while something is being drawn
  drawnDays(k, key, now, put) { const win = Math.round(this.sp(k, 0).x); if (win === now) return; clearTimeout(this[key]); this[key] = setTimeout(() => { const w = Math.round(this.sp(k).x); put(w); }, 0); }

  // ----------------- the bars on Food
  // the big number keeps one size whatever the day, and the bars get the rest
  eatRoom() {
    const { top } = this.macros(), long = top === 'c' || top === 'na', num = long ? 190 : 167, wide = this.W - 40 - 14 - num, n = Math.max(7, Math.min(10, Math.floor(wide / 13.5)));
    return { long, num, wide, n, pitch: wide / n };
  }
  eatBarsG() {
    // the finger's place comes from the left of what it touched, which starts 14 before the first bar and ends at the edge of the screen
    const from = (g) => { const R = this.eatRoom(); return (14 + R.wide - g.x) / R.pitch; }, go = (g) => { const { n } = this.eatRoom(); this.pickEat(Math.floor(this.sp('ebOff').x + Math.max(0.01, Math.min(n - 0.01, from(g))))); };
    const start = (g) => {
      g.was = this.state.cback; go(g);
      this.creep('ebOff', this.eatRoom().n, () => { const { wide } = this.eatRoom(), back = Math.max(0, 16 - g.x), on = Math.max(0, g.x - wide - 20); return back ? 4 + back * 0.24 : on ? -4 - on * 0.5 : 0; }, () => go(g));
    };
    return {
      wait: () => HOLD, hold: (g) => { start(g); return true; }, start: (axis, g) => { if (axis !== 'x') return null; start(g); }, move: go,
      end: (g, v) => { this.landOn('ebOff'); if (v.cancel) this.pickEat(g.was); },
      tap: (g) => {
        const at = this.sp('ebOff').x + from(g), c = this.state.cback; this.noClick = true; setTimeout(() => { this.noClick = false; }, 80);
        if (Math.abs(at - c - 0.5) < 0.9 || (at < c && !c)) this.openWeek(); else this.pickEat(Math.floor(at));   // a bar is thin, so a near miss on the one you're on counts
      }
    };
  }
  drawBars() {
    const e = this.$('ebTape'); if (!e) return;
    e.style.transform = 'translateX(' + (this.sp('ebOff', 0).x * this.eatRoom().pitch).toFixed(2) + 'px)';
    this.drawnDays('ebOff', 'ebT', this.state.barWin, (barWin) => { if (barWin !== this.state.barWin) this.setState({ barWin }); });
  }
  barVals(eat) {
    const s = this.state, R = this.eatRoom(), { top } = this.macros(), M = MACRO[top], px = (n) => n.toFixed(2) + 'px', old = this.oldest(), c = s.cback, from = Math.max(0, s.barWin - 3), to = Math.min(old, s.barWin + R.n + 2);
    const val = (i) => { const e = i === c ? eat : Store.day(this.ago(i)).eat || []; return knows(e, top) ? sumOf(e, top) : 0; }, L = Array.from({ length: Math.max(0, to - from + 1) }, (_, j) => ({ i: from + j, v: val(from + j) })), max = Math.max(1, ...L.filter((x) => x.i >= s.barWin && x.i < s.barWin + R.n).map((x) => x.v));
    const n = Math.round(sumOf(eat, top)), figs = Math.max(R.long ? 4 : 3, String(n).length), gap = Math.max(2, R.pitch * 0.16);
    return {
      prFs: Math.floor(Math.min(128, R.num / (figs * 0.434 + (figs > 3 ? 0.2 : 0)))) + 'px', weekOn: () => this.openWeek(), ebW: px(R.wide), ebAll: px(R.wide + 34), ebLast: old, ebFrom: old - c, ebKey: (e) => this.pickEat(old - +e.target.value), ebSay: this.dated(this.ck(), 'long') + ', ' + (eat.length && !knows(eat, top) ? 'not known' : comma(n) + (M.u === 'g' ? ' g' : M.u ? ' mg' : '') + ' ' + (top === 'c' ? 'calories' : M.w)),
      ebs: L.map(({ i, v }) => ({ id: i, r: px(i * R.pitch), w: px(R.pitch - gap), y: 'scaleY(' + Math.min(1, Math.max(v / max, i === c ? 3 / BAR : 0)).toFixed(4) + ')', bg: i === c ? '#000' : '#C9C9C9', d: 'SMTWTFS'[new Date(this.ago(i) + 'T12:00').getDay()], ink: i === c ? '#000' : '#6A6A6A', b: i === c ? 900 : 500 }))
    };
  }

  // ----------------- the week
  weekRoom() {
    const small = this.H - this.low < 720, fs = small || this.W < 385 ? 34 : 42, by = small ? 126 : 144, top = by + 44 + (small ? 9 : 20), end = this.H - this.low - (small ? 34 : 46);
    return { small, fs, by, top, tall: end - top, all: this.W - 40, wide: this.W - 40 - STEP * (DAYS_WIDE - 1) };
  }
  // where a day is, from the left of the seven: x and w. How open it is runs from 0 to 1, and always adds up to one whole day
  spotOf(i, R = this.weekRoom()) {
    const at = Math.max(0, Math.min(this.oldest(), this.sp('wkAt', 0).x)), o = Math.max(0, 1 - Math.abs(i - at)), w = SLIM + (R.wide - SLIM) * o;
    return { o, w, x: R.all - (i - this.sp('wkOff', 0).x) * STEP - (R.wide - SLIM) * Math.max(0, Math.min(1, i - at)) - w };
  }
  openWeek() {
    if (this.state.wk) return;
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    this.stopRoll(); this.place('wkSide', 0); this.place('wkDrop', 0); this.place('wkOff', this.sp('ebOff').t); this.place('wkAt', this.state.cback);
    this.after = () => {
      this.move(this.$('week'), [{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.2,.9,.25,1)' });
      this.el.querySelectorAll('[data-wgrow]').forEach((e) => { const k = DAYS_WIDE - 1 - (+e.dataset.wgrow - Math.round(this.sp('wkOff').x)); this.move(e, [{ transform: 'scaleY(0)' }, { transform: 'none' }], { duration: 360, delay: 110 + Math.max(0, k) * 26, easing: 'cubic-bezier(.22,1.1,.36,1)' }); });
    };
    this.setState({ wk: { win: Math.round(this.sp('ebOff').t) } });
  }
  shutWeek() { this.creeping = false; cancelAnimationFrame(this.creepR); this.setState({ wk: null }); }
  closeWeek(o = { k: 340, c: 36 }) { if (!this.state.wk) return; this.sp('wkDrop').done = () => this.shutWeek(); this.to('wkDrop', 1, { ...o, e: 0.004 }); }
  dropped(g, v) { if (!v.cancel && (g.dy > 130 || (g.dy > 24 && v.vy > 500))) this.closeWeek({ k: 300, c: 34 }); else this.to('wkDrop', 0, { k: 420, c: 32, e: 0.001 }); }
  // the top: sideways for the next day, down to close, as on the page of nights
  weekTopG() {
    return {
      start: (axis, g) => { g.way = axis; },
      move: (g) => { const c = this.state.cback; if (g.way === 'x') this.place('wkSide', g.dx * ((g.dx < 0 && !c) || (g.dx > 0 && c === this.oldest()) ? 0.12 : 0.4)); else this.place('wkDrop', Math.max(0, g.dy) / this.H); },
      end: (g, v) => { if (g.way === 'y') { this.dropped(g, v); return; } this.to('wkSide', 0, { k: 420, c: 30, e: 0.3 }); if (!v.cancel && Math.abs(g.dx + v.vx * 0.09) > 46) this.pickEat(this.state.cback + (g.dx > 0 ? 1 : -1)); }
    };
  }
  // The days: a tap opens one. A finger that slides starts from the one it's on, and the days to each side are spread over the room there is on that side,
  // so nothing jumps as it starts and both ends can be reached
  weekDaysG() {
    const hit = (x) => { const R = this.weekRoom(), a = Math.round(this.sp('wkOff').x); for (let i = a; i < a + DAYS_WIDE; i++) if (x >= this.spotOf(i, R).x - 1.5) return i; return a + DAYS_WIDE - 1; };
    const go = (g) => { const { all } = this.weekRoom(), x = Math.max(0, Math.min(all, g.x - 20)), p = x <= g.at ? x / g.at * (g.from + 0.5) : g.from + 0.5 + (x - g.at) / (all - g.at) * (DAYS_WIDE - 0.5 - g.from), j = Math.max(0, Math.min(DAYS_WIDE - 1, Math.floor(p))); this.pickEat(Math.round(this.sp('wkOff').x + DAYS_WIDE - 1 - j)); };
    return {
      start: (axis, g) => {
        g.way = axis; if (axis === 'y') return;
        const { all } = this.weekRoom(), i = Math.min(this.oldest(), hit(g.px - 20)); g.was = this.state.cback; g.at = Math.max(1, Math.min(all - 1, g.px - 20)); g.from = DAYS_WIDE - 1 - (i - Math.round(this.sp('wkOff').x));
        this.creep('wkOff', DAYS_WIDE, () => { const back = g.dx < 0 ? Math.max(0, 24 - g.x) : 0, on = g.dx > 0 ? Math.max(0, g.x - all - 16) : 0; return back ? 3 + back * 0.3 : on ? -3 - on * 0.3 : 0; }, () => go(g)); go(g);
      },
      move: (g) => { if (g.way === 'y') this.place('wkDrop', Math.max(0, g.dy) / this.H); else go(g); },
      end: (g, v) => { if (g.way === 'y') { this.dropped(g, v); return; } this.landOn('wkOff'); if (v.cancel) this.pickEat(g.was); },
      tap: (g) => { const i = hit(g.x - 20); this.foodAt = null; if (i !== this.state.cback) this.pickEat(i); else this.foodAt = g.y; }   // the food opens with the click that follows, or that click would close its sheet
    };
  }
  // a tap on a food in the open day: the same sheet as on Food, with what it was that day
  tapFood() {
    const y = this.foodAt; this.foodAt = null; if (y === null || y === undefined) return;
    const far = (x) => Math.max(x.y - y, y - x.y - x.h, 0), x = (this.stack || []).reduce((a, b) => (a && far(a) <= far(b) ? a : b), null);
    if (!x || far(x) > 22 || this.state.sheet) return;
    const e = [...this.el.querySelectorAll('[data-wday="' + this.state.cback + '"] [data-block-of]')].find((q) => q.dataset.blockOf === x.e.n);
    if (e) this.move(e, [{ opacity: 0.55 }, { opacity: 1 }], { duration: 260 });
    this.howMuch(this.asThen(x.e));
  }
  // A saved food can have been changed since. What's in it only goes with the numbers it adds up to, so then it's left out
  asThen(e) {
    const m = this.meals().find((x) => x.n === e.n); if (e.mix || FIELDS.every((f) => m[f] === e[f])) return m;
    const { mix, g, ml, ...more } = keepExtra(m); return { ...more, ...bite(e) };
  }
  drawWeek() {
    const page = this.$('week'), s = this.state; if (!page || !s.wk) return;
    const drop = this.sp('wkDrop', 0).x, side = this.sp('wkSide', 0).x, R = this.weekRoom();
    page.style.transform = drop ? 'translateY(' + (drop * 100).toFixed(3) + '%)' : 'none';
    this.$('wkSlide').style.transform = side ? 'translateX(' + side.toFixed(2) + 'px)' : 'none';
    page.querySelectorAll('[data-wday]').forEach((e) => {   // the blocks stretch, and the words over them don't
      const { o, w, x } = this.spotOf(+e.dataset.wday, R), [blocks, names, cals, day] = e.children, see = Math.max(0, Math.min(1, (o - 0.55) / 0.4)).toFixed(3);
      e.style.transform = 'translateX(' + x.toFixed(2) + 'px)'; blocks.style.opacity = (0.42 + 0.58 * o).toFixed(3); blocks.style.transform = 'scaleX(' + (w / R.wide).toFixed(5) + ')';
      names.style.opacity = cals.style.opacity = see; cals.style.transform = 'translateX(' + (w - R.wide).toFixed(2) + 'px)';
      day.style.transform = 'translateX(' + (w / 2).toFixed(2) + 'px)'; day.children[0].style.opacity = Math.max(0, 1 - o * 2.4).toFixed(3); day.children[1].style.opacity = see;
    });
    this.drawnDays('wkOff', 'wkT', s.wk.win, (win) => { const q = this.state.wk; if (q && win !== q.win) this.setState({ wk: { win } }); });
  }
  // The blocks of one day, from the bottom up. Closed, they're as tall as their calories. Open, each is also tall enough to read, even if the day has to be drawn taller for it
  stackOf(eat, scale, open, R) {
    const L = eat.map((e, n) => ({ e, n, c: (e.c || 0) * e.q, m: leadOf(e) })), all = L.reduce((a, x) => a + x.c, 0), low = open && L.length ? Math.min(R.small ? 25 : 29, R.tall / L.length) : 0, tall = Math.max(all * scale, low * L.length), rank = (x) => 'pks'.indexOf(x.m || 's') + (x.m ? 0 : 1);
    let up = 0; const by = this.state.fr.meals === 'macro' ? L.slice().sort((a, b) => rank(a) - rank(b) || b.c - a.c) : L;
    by.forEach((x) => { x.h = low + (tall - low * L.length) * (all ? x.c / all : 1 / L.length); up += x.h; x.y = R.tall - up; });
    return L;
  }
  sortWeek(meals) { if (this.noClick || (this.state.fr.meals || 'order') === meals) return; const fr = { ...this.state.fr, meals }; try { localStorage.setItem(Net.name('scoreboard-frames'), JSON.stringify(fr)); } catch (e) { /* in order next time */ } this.setState({ fr }); }
  weekVals() {
    const s = this.state; if (!s.wk) return { week: false };
    const R = this.weekRoom(), px = (n) => n.toFixed(1) + 'px', c = s.cback, key = this.ck(), eat = Store.day(key).eat || [], old = this.oldest(), win = s.wk.win, sum = (i) => sumOf(Store.day(this.ago(i)).eat, 'c'), from = Math.max(0, win - 2), to = Math.min(old, win + DAYS_WIDE + 1), scale = R.tall / Math.max(1, ...Array.from({ length: DAYS_WIDE }, (_, j) => sum(win + j))), macro = s.fr.meals === 'macro', say = (e) => (e.q === 1 ? '' : ' \u00d7' + Math.round(e.q * 100) / 100);
    const tot = [['c', 'calories', '#fff'], ['p', 'protein', LEAD.p], ['k', 'carbs', LEAD.k], ['f', 'fat', LEAD.s]].map(([k, t, ink]) => { const none = eat.length > 0 && !knows(eat, k); return { id: k, t, ink, none, some: !none, g: k !== 'c', ...this.rolled(Math.round(sumOf(eat, k))) }; });
    const way = (on) => ({ bg: on ? '#fff' : '#262626', fg: on ? '#000' : '#C4C4C4', on });
    return {
      week: true, weekOff: () => { if (!this.noClick) this.closeWeek(); }, wkDate: this.dated(key, 'long'), wkTot: tot, wkTap: () => this.tapFood(), wkCols: [this.wideAs('0,000', R.fs) + 2].concat([0, 0, 0].map(() => this.wideAs('000 g', R.fs) + 2)).map(px).join(' '), wkM: { fs: px(R.fs), h: px(R.fs * 0.9), by: px(R.by), top: px(R.top), tall: px(R.tall), box: px(R.tall + 44), day: px(R.tall + 9), wide: px(R.wide), upper: px(R.by) },
      wkOrder: { ...way(!macro), go: () => this.sortWeek('order') }, wkMacro: { ...way(macro), go: () => this.sortWeek('macro') },
      wkLast: old, wkFrom: old - c, wkKey: (e) => this.pickEat(old - +e.target.value), wkSay: this.dated(key, 'long') + ': ' + (eat.map((e) => e.n + say(e) + ', ' + comma(e.c * e.q)).join('; ') || 'nothing logged'),
      wkDays: Array.from({ length: Math.max(0, to - from + 1) }, (_, j) => {
        const i = from + j, k = this.ago(i), open = i === c, L = this.stackOf(Store.day(k).eat || [], scale, open, R); if (open) this.stack = L;
        return {
          id: k, i, d: 'SMTWTFS'[new Date(k + 'T12:00').getDay()], day: words(k, { weekday: 'long' }),
          foods: L.map(({ e, c: cal, m, h, y }) => {
            const q = say(e), num = comma(cal), room = R.wide - 30, a = Math.min(30, (h - 3) * 0.84, room / (this.wideAs(e.n + q, 1) + this.wideAs(num, 1))), lines = a < 21 ? Math.max(1, Math.min(3, Math.floor((h - 7) / 22))) : 1, fs = Math.max(11, Math.floor(lines > 1 ? Math.min(24, (h - 7) / lines) : Math.max(a, Math.min(17, (h - 3) * 0.84))));
            return { id: e.n, n: e.n, q, num, bg: LEAD[m], fs: fs + 'px', lines, room: px(room - this.wideAs(num, fs)), at: 'translateY(' + (y + (h - 3) / 2).toFixed(1) + 'px)', box: 'translateY(' + y.toFixed(1) + 'px) scaleY(' + (Math.max(0, h - (open ? 3 : 2)) / 100).toFixed(4) + ')' };
          })
        };
      })
    };
  }
}
