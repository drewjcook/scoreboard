/* The lifting screen: sets, drops, the rest timer, the side tabs and every swipe on it.
   this.EX is today's list of exercises; state.log[i] holds the sets of exercise i. */
class Lifting extends Motion {
  sets(s) { return s.log[s.ex] || []; }
  fresh(ex, sets) {
    const x = this.EX[ex], work = sets.filter((q) => !q.warm), l = x.last;
    const prev = work[work.length - 1], [w, r] = prev ? [prev.w, prev.r] : l.length ? l[0] : [x.w, x.r];   // the set you just did, or how last time started
    return { w, r, l: null, warm: false, drop: false, edit: null };
  }
  copy(sets) { return sets.map((x) => ({ ...x, d: x.d.slice() })); }
  board() {
    const s = this.state, ex = this.EX[s.ex], sets = this.sets(s), lb = this.stepOf(ex.n);
    const f = (w, r) => (ex.kind === 'time' ? Math.floor(r / 60) + ':' + String(r % 60).padStart(2, '0') : (ex.kind === 'body' ? (w ? '+' + w : 'BW') : w) + '×' + r);
    const rs = ex.kind === 'time' ? 5 : 1;
    const old = (k) => (ex.last[k] ? f(ex.last[k][0], ex.last[k][1]) : '');
    const rows = [];
    let n = 0;
    sets.forEach((x, i) => {
      const k = n; if (!x.warm) n++;
      const ed = s.edit && s.edit.i === i, on = ed && s.edit.d < 0;
      rows.push({ set: i, d: -1, no: x.warm ? 'W' : String(n), last: x.warm ? '' : old(k), today: on ? f(s.w, s.r) : f(x.w, x.r), left: on ? s.l : x.l, on: !!on, off: false,
        say: 'Edit set ' + (i + 1), pick: () => this.setState({ edit: { i, d: -1 }, drop: false, w: x.w, r: x.r, l: x.l, warm: !!x.warm }) });
      x.d.forEach((d, j) => {
        const dn = ed && s.edit.d === j;
        rows.push({ set: i, d: j, sub: true, no: '', last: 'drop to', today: dn ? f(s.w, s.r) : f(d.w, d.r), left: '', on: !!dn, off: false, say: 'Edit drop',
          pick: () => this.setState({ edit: { i, d: j }, drop: false, w: d.w, r: d.r, l: null, warm: false }) });
      });
      if (!s.edit && s.drop === i + 1) rows.push({ sub: true, no: '', last: 'drop to', today: f(s.w, s.r), left: '', on: true, off: true, say: 'Current drop' });
    });
    const next = n + 1;
    if (!s.edit && !s.drop) rows.push({ no: s.warm ? 'W' : String(next), last: s.warm ? '' : old(n), today: f(s.w, s.r), left: s.l, on: true, off: true, say: 'Current set' });
    for (let k = n + (s.edit || s.drop || s.warm ? 0 : 1); k < ex.last.length; k++)
      rows.push({ no: String(k + 1), last: old(k), today: '', left: '', on: false, off: true, say: 'Set ' + (k + 1) + ', not done yet' });
    const t = sets[(s.drop || (s.edit ? s.edit.i + 1 : sets.length)) - 1], isDrop = s.drop || !!(s.edit && s.edit.d >= 0), none = !s.edit && !s.drop && !t || (!s.edit && !s.drop && this.EX[s.ex].kind === 'time');
    const step = (key, by) => () => this.setState((q) => ({ [key]: Math.max(0, (+q[key] || 0) + by) }));
    const type = (key) => (e) => { const v = e.target.value.replace(/[^0-9.]/g, ''); this.setState({ [key]: v === '' ? '' : +v || 0, raw: { key, v } }); };
    const N = this.EX.length, at = (i) => (i + N) % N;
    return {
      ex, rows, name: ex.n, w: s.w, r: s.r, warm: s.warm,
      rest: Math.floor(s.rest / 60) + ':' + String(s.rest % 60).padStart(2, '0'),
      entryTitle: s.edit ? 'Editing' : s.drop ? 'Drop set' : s.warm ? 'Warm-up' : 'Set ' + next,
      wUp: step('w', lb), wDown: step('w', -lb), rUp: step('r', rs), rDown: step('r', -rs), typeW: type('w'), typeR: type('r'),
      isSet: !isDrop, isDrop, dropFrom: t ? 'Dropping from ' + (t.d.length ? t.d[t.d.length - 1].w : t.w) + ' lb' : '',
      lefts: [0, 1, 2, 3].map((v) => ({ n: v === 3 ? '3+' : String(v), on: s.l === v, say: v + ' reps left in the tank', pick: () => this.setState({ l: s.l === v ? null : v }) })),
      toggleWarm: () => this.setState({ warm: !s.warm }), 
      logLabel: s.edit ? 'Save change' : s.drop ? 'Log drop' : s.warm ? 'Log warm-up' : 'Log set ' + next,
      secondLabel: s.edit ? 'Delete' : s.drop ? 'Cancel' : '+ Drop', secondOff: none, secondDim: none ? 0.4 : 1,
      tabs: this.EX.map((e, i) => ({ label: e.t, m: e.m, on: i === s.ex, pick: () => this.go(i) })),
      place: (s.ex + 1) + ' of ' + N, prevName: this.EX[at(s.ex - 1)].t, nextName: this.EX[at(s.ex + 1)].t,
      prev: () => this.go(at(s.ex - 1)), next: () => this.go(at(s.ex + 1)),
      touchStart: (e) => { this.x0 = e.touches[0].clientX; this.y0 = e.touches[0].clientY; },
      touchEnd: (e) => {
        const p = e.changedTouches[0], dx = p.clientX - this.x0, dy = p.clientY - this.y0;
        if (Math.abs(dx) > 70 && Math.abs(dy) < 50) this.go(at(s.ex + (dx < 0 ? 1 : -1)));
      }
    };
  }
  rowEls() { return this.el ? [...this.el.querySelectorAll('[data-row]')] : []; }
  slide(from, by, frames) {
    this.rowEls().slice(from).forEach((el) => this.move(el, frames || [{ transform: 'translateY(' + by + 'px)' }, { transform: 'none' }], { duration: frames ? 440 : 200, easing: 'cubic-bezier(.2,.9,.3,1)' }));
  }
  follow(i) {
    const l = this.$('list'), need = (i + 1) * 46 - l.clientHeight;
    if (need > l.scrollTop) l.scrollTop = need; else if (i * 46 < l.scrollTop) l.scrollTop = i * 46;
  }
  fly(up, i) {
    const row = this.rowEls()[i], g = this.$('ghost');
    if (!row || !g) return;
    const cell = row.querySelector('[data-cell]'), a = this.box(this.$('nums')), b = this.box(cell), m = this.m, k = 32 / m.fs;
    const big = { transform: 'translate(' + (a.x - 8) + 'px,' + a.y + 'px) scale(1)' };
    const small = { transform: 'translate(' + (b.x - 8 * k) + 'px,' + (b.y + (b.h - m.num * k) / 2) + 'px) scale(' + k + ')' };
    const show = { visibility: 'visible' };
    if (up) {
      this.move(g, [{ ...big, ...show }, { ...small, ...show }], { duration: 230, easing: 'cubic-bezier(.55,0,.8,.4)' });
      this.move(cell, [{ transform: 'scale(1.5)' }, { transform: 'scale(.94)', offset: 0.6 }, { transform: 'none' }], { duration: 190, delay: 230, easing: 'ease-out' });
      this.move(cell, [{ opacity: 0 }, { opacity: 0 }], { duration: 230 });
      this.move(this.$('content'), [{ transform: 'none' }, { transform: 'translateY(-4px)' }, { transform: 'none' }], { duration: 130, delay: 225, fill: 'none' });
      this.move(row.querySelector('[data-stamp]'), [{ transform: 'rotate(-24deg) scale(3.4)', opacity: 0 }, { transform: 'rotate(-23deg) scale(3.2)', opacity: 1, offset: 0.04 }, { transform: 'rotate(-5deg) scale(.86)', opacity: 1, offset: 0.7 }, { transform: 'rotate(-5deg) scale(1)', opacity: 1 }], { duration: 230, delay: 420, easing: 'cubic-bezier(.5,0,.8,.6)' });
    } else {
      this.move(g, [{ ...small, ...show }, { ...big, ...show }], { duration: 230, easing: 'cubic-bezier(.2,.7,.3,1)' });
      ['numW', 'numR'].forEach((n) => this.move(this.$(n), [{ opacity: 0 }, { opacity: 0, offset: 0.99 }, { opacity: 1 }], { duration: 225 }));
    }
  }
  tick() {
    this.minute();
    const s = this.state;
    if (!s.run || s.rd) return;
    const el = Math.floor((Date.now() - this.t0) / 1000);
    if (el === s.el) return;
    if (el < s.dur) return this.setState({ el });
    this.after = () => { ['go', 'miniO'].forEach((n) => this.rise(n, 0)); ['buzz', 'miniB'].forEach((n) => this.move(this.$(n), [0, 1, 0, 1, 0, 0].map((opacity) => ({ opacity, easing: 'steps(1, end)' })), { duration: 900, delay: 300 })); };
    this.setState({ run: false, over: true, el: 0, tune: false });
  }
  tuneBy(d) { this.setState((s) => ({ dur: Math.min(570, Math.max(30, s.dur + d)), over: false })); }
  flipTune(on) {
    this.after = () => this.move(this.$('tune'), [{ transform: 'perspective(400px) rotateX(-90deg)' }, { transform: 'perspective(400px) rotateX(0deg)' }], { duration: 220, easing: 'cubic-bezier(.2,1.3,.4,1)' });
    this.setState({ tune: on });
  }
  railGeo() {
    const N = this.EX.length, H = this.H - 59, o = this.sp('open').x, tall = N > 1 ? 1.35 * H / (N + 0.35) : H, B = tall + (Math.min(tall * 1.2, 128) - tall) * o;
    return { N, H, o, B, S: N > 1 ? (H - B) / (N - 1) : 0, c: Math.min(N - 1, Math.max(0, this.sp('at', this.state.ex).x)) };
  }
  drawRail() {
    const cur = this.$('cur');
    if (!cur) return;
    const g = this.railGeo(), out = this.sp('out', 0).x;
    this.el.querySelectorAll('[data-tab]').forEach((t, i) => {
      const y = i <= g.c ? i * g.S : g.B + (i - 1) * g.S;
      t.style.height = Math.max(0, g.S - 3).toFixed(2) + 'px'; t.style.transform = 'translateY(' + y.toFixed(2) + 'px)';
    });
    cur.style.height = (g.B - 3).toFixed(2) + 'px';
    cur.style.transform = 'translate(' + (-out).toFixed(2) + 'px,' + (g.c * g.S).toFixed(2) + 'px)';
    this.$('curTab').style.opacity = Math.max(0, 1 - g.o * 2.2).toFixed(3);
    this.$('curBig').style.opacity = Math.max(0, Math.min(1, g.o * 2 - 0.7)).toFixed(3);
  }
  railY(e) { const a = this.$('rail').getBoundingClientRect(), k = a.width / 48 || 1; return (e.clientY - a.top) / k; }
  point(i) {
    if (i === this.hot) return;
    const from = this.hot; this.hot = this.seen = i;
    this.after = () => {
      this.fitDrawer();
      if (from !== null) this.move(this.$('flagText'), [{ transform: 'translateY(' + (i > from ? 64 : -64) + 'px)' }, { transform: 'none' }], { duration: 190, easing: 'cubic-bezier(.2,1,.3,1)' });
    };
    this.to('at', i, { k: 520, c: 42 });
    this.setState({ hot: i });
  }
  fitDrawer() { const n = this.$('curName'); if (n && this.state.flag) this.to('out', Math.max(n.offsetWidth, n.nextElementSibling.offsetWidth) + 34, { k: 420, c: 36, e: 0.2 }); }
  pull() { clearTimeout(this.railT); this.after = () => this.fitDrawer(); this.to('open', 1, { k: 420, c: 34 }); this.setState({ flag: true }); }
  railDown(e) {
    const y = this.railY(e), g = this.railGeo(), at = g.c * g.S;
    if (e.button || y > g.H) return;
    const i = Math.min(g.N - 1, Math.max(0, y < at ? Math.floor(y / g.S) : y < at + g.B ? Math.round(g.c) : Math.floor((y - g.B) / g.S) + 1)), u = y / g.H * g.N;
    this.stopRoll(); this.hot = null;
    e.currentTarget.setPointerCapture(e.pointerId);
    this.rail = { x: e.clientX, y: e.clientY, off: u < i ? i + 0.1 - u : u > i + 1 ? i + 0.9 - u : 0 };
    this.point(i);
    this.railT = setTimeout(() => this.pull(), 130);
  }
  railMove(e) {
    if (!this.rail) return;
    if (!this.state.flag && Math.hypot(e.clientX - this.rail.x, e.clientY - this.rail.y) > 7) this.pull();
    const u = this.railY(e) / (this.H - 59) * this.EX.length + this.rail.off, i = this.hot;
    // sliding well away from the edge means "never mind"
    if (this.rail.x - e.clientX > 130) return this.point(this.state.ex);
    if (!(u > i - 0.1 && u < i + 1.1)) this.point(Math.min(this.EX.length - 1, Math.max(0, Math.floor(u))));
  }
  railEnd(pick) {
    if (!this.rail) return;
    clearTimeout(this.railT);
    const i = this.hot;
    this.rail = null; this.hot = null;
    this.to('open', 0, { k: 420, c: 40 }); this.to('out', 0, { k: 460, c: 43, e: 0.2 });
    this.setState({ hot: null, flag: false });
    if (pick && i !== null && i !== this.state.ex) this.go(i); else this.to('at', this.state.ex);
  }
  go(ex) {
    if (ex === this.state.ex) return;
    this.stopRoll();
    this.after = () => {
      const g = this.railGeo(), P = this.box(this.$('page')), w = this.$('wave'), s = this.state;
      const y = ex * g.S + g.B / 2, R = Math.hypot(P.w, Math.max(y, P.h - y)) + 20, top = P.h - this.P * (s.run ? 1 - s.el / s.dur : 1);
      this.move(w, [{ clipPath: 'inset(0px 0 0 0)' }, { clipPath: 'inset(' + top + 'px 0 0 0)' }], { duration: 260, delay: 300, easing: 'cubic-bezier(.3,1,.4,1)' });
      this.move(w, [{ clipPath: 'circle(0px at ' + P.w + 'px ' + y + 'px)' }, { clipPath: 'circle(' + R + 'px at ' + P.w + 'px ' + y + 'px)' }], { duration: 310, easing: 'cubic-bezier(.45,.05,.45,1)' });
      this.rise('name', 230); this.rise('title', 60); this.rise('logText', 60);
      const on = this.board().rows.findIndex((x) => x.on);
      this.rowEls().forEach((el, i) => this.move(el, [{ transform: 'perspective(500px) rotateX(-92deg)' }, { transform: 'perspective(500px) rotateX(0deg)' }], { duration: 230, delay: 340 + i * 55, easing: 'cubic-bezier(.3,1.4,.5,1)' }));
      this.move(this.$('bar'), [{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: 240, delay: 360 + on * 55, easing: 'cubic-bezier(.2,.9,.3,1)' });
      this.follow(on);
    };
    this.to('at', ex, { k: 420, c: 36 });
    this.setState((s) => ({ ex, ...this.fresh(ex, s.log[ex] || []), lag: 0, tune: false }));
  }
  commit() {
    this.stopRoll();
    const s = this.state, v = this.board(), i = v.rows.findIndex((x) => x.on), w = +s.w || 0, r = +s.r || 0, edit = s.edit;
    if (!r) {
      this.move(this.$('numR'), [0, -9, 8, -6, 4, 0].map((x) => ({ transform: 'translateX(' + x + 'px)' })), { duration: 280 });
      return;
    }
    const kind = this.EX[s.ex].kind, one = edit || s.drop || s.warm ? null : Stats.top(kind, [{ w, r, l: s.l }], kind === 'body' ? this.heavy() : 0), ex = s.ex, was = this.best[ex];
    const before = v.rows.length;
    if (!edit) this.t0 = Date.now();
    this.after = () => {
      this.follow(Math.max(i, this.board().rows.findIndex((x) => x.on)));
      this.fly(true, i);
      this.rise('numW', 60); this.rise('numR', 90); this.rise('title', 70); this.rise('logText', 70);
      if (this.rowEls().length > before) this.move(this.rowEls()[this.rowEls().length - 1], [{ transform: 'perspective(500px) rotateX(-92deg)' }, { transform: 'perspective(500px) rotateX(0deg)' }], { duration: 220, delay: 230, easing: 'cubic-bezier(.3,1.4,.5,1)' });
      if (was && one) {
        this.best[ex] = { ...Stats.finest([was, one]), v: Math.max(was.v, one.v) };
        if (Math.round(one.v) > Math.round(was.v)) this.later(() => this.cheer(was.s, one.s, ex, one.d > was.d ? 0 : s.l), 640);
      }
    };
    this.setState((q) => {
      const sets = this.copy(this.sets(q));
      if (q.edit && q.edit.d >= 0) sets[q.edit.i].d[q.edit.d] = { w, r };
      else if (q.edit) Object.assign(sets[q.edit.i], { w, r, l: q.l, warm: q.warm });
      else if (q.drop) sets[q.drop - 1].d.push({ w, r });
      else sets.push({ w, r, l: q.l, warm: q.warm, d: [], t: Date.now() });
      return { log: { ...q.log, [q.ex]: sets }, ...this.fresh(q.ex, sets), lag: 230, ghost: v.rows[i].today, tune: false,
        ...(edit || (this.work && this.work.done) ? {} : { run: true, el: 0, over: false }) };
    });
  }
  second() {
    this.stopRoll();
    const s = this.state, i = this.board().rows.findIndex((x) => x.on), sets = this.copy(this.sets(s));
    this.rise2 = () => { this.rise('title', 0); this.rise('logText', 0); };
    if (s.drop || s.edit) {
      if (s.edit) { if (s.edit.d >= 0) sets[s.edit.i].d.splice(s.edit.d, 1); else sets.splice(s.edit.i, 1); }
      this.after = () => { this.slide(i, 46); this.rise2(); };
      this.setState({ log: { ...s.log, [s.ex]: sets }, ...this.fresh(s.ex, sets), lag: 0 });
      return;
    }
    this.startDrop(sets.length);
  }
  startDrop(n) {
    const t = this.sets(this.state)[n - 1], from = t.d.length ? t.d[t.d.length - 1].w : t.w, lb = this.stepOf(this.EX[this.state.ex].n);
    const fall = [{ transform: 'translateY(-46px)', easing: 'cubic-bezier(.5,0,.9,.5)' }, { transform: 'none', offset: 0.4, easing: 'cubic-bezier(.1,.6,.4,1)' }, { transform: 'translateY(-13px)', offset: 0.6, easing: 'cubic-bezier(.6,0,.9,.5)' }, { transform: 'none', offset: 0.8, easing: 'ease-out' }, { transform: 'translateY(-3px)', offset: 0.9 }, { transform: 'none' }];
    this.after = () => {
      const i = this.board().rows.findIndex((x) => x.on);
      this.follow(i); this.slide(i, 0, fall); this.rise('title', 0); this.rise('logText', 0); this.rise('from', 40);
      this.move(this.$('bar'), fall, { duration: 440, easing: 'linear' });
    };
    this.setState({ drop: n, edit: null, warm: false, w: Math.round(from * 0.75 / lb) * lb, r: 8, lag: 0, tune: false });
  }
  open(x, i) {
    if (this.noClick) return;
    this.stopRoll();
    this.setState({ ghost: x.today, lag: 0, tune: false });
    this.after = () => { this.fly(false, i); this.rise('title', 0); this.rise('logText', 0); };
    x.pick();
  }
  // left: when the set itself isn't better than one before, it's the reps left that make it a best, so that's said
  cheer(from, to, ex, left) {
    this.after = () => {
      const o = this.box(this.$('log')), x = o.x + o.w / 2, y = o.y + o.h / 2;
      this.move(this.$('pr'), [{ clipPath: 'circle(0px at ' + x + 'px ' + y + 'px)' }, { clipPath: 'circle(960px at ' + x + 'px ' + y + 'px)' }], { duration: 380, easing: 'cubic-bezier(.45,.05,.45,1)' });
      this.later(() => this.setState((s) => (s.pr ? { pr: { ...s.pr, s: to } } : {})), 330);
      this.later(() => this.closePr(), 2000);
    };
    this.setState({ pr: { s: from, to, left, kind: this.EX[ex].kind, n: this.EX[ex].n } });
  }
  prVals() {
    const p = this.state.pr; if (!p) return { prOn: false };
    const say = (p.kind === 'time' ? 'best hold yet on ' : p.left ? 'best yet on ' : 'best set yet on ') + this.liftName(p.n) + (p.left ? ', with ' + p.left + ' left in the tank' : ''), wide = Math.max(this.setWide(p.kind, p.s), this.setWide(p.kind, p.to));
    return { prOn: true, bestSet: this.setReel(p.kind, p.s), bestFs: Math.floor(Math.min(200, (this.W - 32) / wide)) + 'px', bestSay: say, bestSayFs: Math.max(18, Math.min(32, Math.floor((this.W - 40) / this.wideAs(say, 1)))) + 'px', prSay: 'New best, ' + this.setWords(p.kind, p.to) + ', ' + say + '. Close' };
  }
  closePr() {
    const el = this.$('pr');
    if (!el || this.closing) return;
    this.closing = true;
    const a = this.move(el, [{ clipPath: 'inset(0 0 0% 0)' }, { clipPath: 'inset(0 0 100% 0)' }], { duration: 260, easing: 'cubic-bezier(.6,0,.4,1)', fill: 'both' });
    const end = () => { this.closing = false; this.setState({ pr: null }); };
    if (a) a.onfinish = end; else end();
  }
  flag(s) {
    const i = s.hot === null ? (this.seen === undefined ? s.ex : this.seen) : s.hot, x = this.EX[i], done = (s.log[i] || []).filter((a) => !a.warm).length, l = x.last[0], t = x.kind === 'time';
    return { flagName: x.n, flagLine: done ? done + (done > 1 ? ' sets' : ' set') + ' done' + (this.work && this.work.date !== this.now ? '' : ' today') : l ? 'Last time ' + (t ? l[1] + ' s' : (l[0] || 'BW') + '×' + l[1]) : 'First time' };
  }
  letGo() { clearTimeout(this.hold); }
  key(step) {
    const run = (n) => { step(); this.hold = setTimeout(() => run(n + 1), n === 0 ? 380 : Math.max(55, 150 - n * 12)); };
    return { down: (e) => { if (!e.button) { this.stopRoll(); this.letGo(); run(0); } }, click: (e) => { if (e.detail === 0) step(); } };
  }
  rowG() {
    return {
      ok: (e) => !!e.target.closest('[data-swipe="1"]'),
      start: (axis, g) => {
        if (axis !== 'x') return false;
        this.stopRoll();
        g.row = g.tgt.closest('[data-row]'); g.i = this.rowEls().indexOf(g.row);
        this.rowEl = g.row; g.row.style.background = '#000'; this.$('under').style.top = g.i * 46 + 'px'; this.place('row', 0);
      },
      move: (g) => this.place('row', g.dx),
      end: (g, v) => {
        const x = this.sp('row').x, r = this.board().rows[g.i], el = g.row, past = !v.cancel && Math.abs(x) > 88;
        const tidy = () => { el.style.transform = 'none'; el.style.background = 'transparent'; const u = this.$('under'); if (u) u.style.visibility = 'hidden'; this.rowEl = null; };
        if (!past || !r) { this.sp('row').done = tidy; this.to('row', 0, { k: 420, c: 34, e: 0.3 }); return; }
        if (x > 0) { this.sp('row').done = tidy; this.to('row', 0, { k: 520, c: 40, e: 0.3 }); if (this.EX[this.state.ex].kind !== 'time') this.startDrop(r.set + 1); return; }
        this.sp('row').done = () => {
          this.after = () => { tidy(); this.slide(g.i, 46); };
          this.setState((s) => {
            const sets = this.copy(this.sets(s));
            if (r.d >= 0) sets[r.set].d.splice(r.d, 1); else sets.splice(r.set, 1);
            return { log: { ...s.log, [s.ex]: sets }, ...this.fresh(s.ex, sets), lag: 0 };
          });
        };
        this.sp('row').v = Math.min(-900, v.vx); this.to('row', -this.W, { k: 300, c: 34, e: 1 });
      }
    };
  }
  drawRow() {
    const el = this.rowEl, u = this.$('under');
    if (!el || !u) return;
    const x = this.sp('row').x, p = Math.min(1, Math.abs(x) / 88), hit = p === 1;
    el.style.transform = 'translateX(' + x.toFixed(2) + 'px)'; el.style.background = '#000';
    u.style.visibility = Math.abs(x) > 1 ? 'visible' : 'hidden';
    u.style.background = x > 0 ? COLOR[this.EX[this.state.ex].m] : '#fff';
    const l = this.$('underL'), r = this.$('underR'), z = 'scale(' + (hit ? 1.12 : 0.75 + 0.2 * p).toFixed(3) + ')';
    l.style.opacity = x > 0 ? 1 : 0; r.style.opacity = x > 0 ? 0 : 1; l.style.transform = r.style.transform = z; l.style.transformOrigin = '0 50%'; r.style.transformOrigin = '100% 50%';
    l.style.transition = r.style.transition = 'transform .12s';
  }
  segG() {
    const at = (g) => Math.min(3, Math.max(0, (g.x - this.circ / 2) / (this.circ + 5)));
    return {
      start: (axis, g) => { const s = this.sp('seg'); if (this.state.l === null) s.x = at(g); this.sliding = true; this.to('segOn', 1, { k: 420, c: 30 }); },
      move: (g) => { const a = at(g), l = Math.round(a); this.to('seg', a, { k: 900, c: 60 }); if (l !== this.state.l) this.setState({ l }); },
      end: () => { this.sliding = false; this.to('seg', this.state.l || 0, { k: 420, c: 30 }); }
    };
  }
  syncSeg() {
    const l = this.state.l;
    if (l === this.segL) return;
    this.segL = l;
    if (this.sliding) return;
    if (l === null) return this.to('segOn', 0, { k: 420, c: 34 });
    if (this.sp('segOn').x < 0.05) this.sp('seg').x = l;
    this.to('seg', l, { k: 420, c: 30 }); this.to('segOn', 1, { k: 420, c: 24 });
  }
  drawSeg() {
    const d = this.$('disc');
    if (!d) return;
    const x = this.sp('seg', 0).x * (this.circ + 5);
    d.style.transform = 'translateX(' + x.toFixed(2) + 'px) scale(' + Math.max(0, this.sp('segOn', 0).x).toFixed(3) + ')';
    this.$('discIn').style.transform = 'translateX(' + (-x).toFixed(2) + 'px)';
  }
  restG() {
    return {
      ok: (e) => !this.edge(e) && !e.target.closest('button:not([data-clock]), [data-drag], [data-seg], input'),
      start: (axis, g) => {
        if (axis !== 'y') return false;
        const s = this.state;
        this.r0 = s.run ? Math.max(0, s.dur - (Date.now() - this.t0) / 1000) : s.dur; g.over = s.over; this.stopRoll();
        this.setState({ rd: { R: Math.round(this.r0 / 5) * 5, ref: s.dur }, tune: false, over: false });
      },
      move: (g) => {
        const s = this.state, R = Math.min(570, Math.max(s.run ? 0 : 30, Math.round((this.r0 - g.dy / this.P * s.dur) / 5) * 5));
        if (s.rd && R !== s.rd.R) this.setState({ rd: { R, ref: Math.max(s.dur, R) } });
      },
      end: (g, v) => {
        const s = this.state, R = s.rd ? s.rd.R : s.dur;
        if (v.cancel) { this.setState({ rd: null, over: g.over }); return; }   // leaving the app starts with a swipe up, and must not change the timer
        if (s.run) { const dur = Math.max(s.dur, R); this.t0 = Date.now() - (dur - R) * 1000; this.setState({ rd: null, dur, el: dur - R }); } else this.setState({ rd: null, dur: R });
      }
    };
  }
  liftVals() {
    const v = this.board(), s = this.state, C = COLOR, D = SHADE, m = v.ex.m, c = C[m];
    const reel = (n, slots, pad) => this.reel(n, slots, pad), time = v.ex.kind === 'time';
    const work = this.sets(s).filter((x) => !x.warm), raw = (k) => (s.raw && s.raw.key === k ? s.raw.v : null), wt = raw('w') === null ? String(s.w) : raw('w'), dot = wt.includes('.'), low = wt.split('.')[1] || '', turns = s.w !== '' && s.w < 1000 && /^\d*(\.\d{0,2})?$/.test(wt);   // anything longer is plain text
    const tag = (x) => {
      const k = +x.no - 1, a = work[k], b = v.ex.last[k];
      if (x.sub || x.on || !a || !b) return '';
      if (v.ex.kind === 'time') return a.r > b[1] ? '+' + (a.r - b[1]) + ' s' : '';
      return a.w > b[0] ? '+' + (a.w - b[0]) : a.w === b[0] && a.r > b[1] ? '+' + (a.r - b[1]) + (a.r - b[1] > 1 ? ' reps' : ' rep') : '';
    };
    const left = s.run ? s.dur - s.el : s.over ? 0 : s.dur, mm = Math.floor(left / 60), ss = left % 60;
    const lines = Math.max(0, v.rows.findIndex((x) => x.on)), fine = !time && this.stepOf(v.ex.n) < 5, after = fine ? Math.max(1, low.length) : low.length;
    // both numbers are one size, as big as fits: the weight has 180 to itself, with the widest digits there are
    const wide = (t) => [...t].reduce((a, x) => a + (x === '.' ? 0.2 : parseFloat(reel(+x, 1)[0].w)), 0), fit = (em) => Math.min(1, 180 / em / this.m.fs), sized = (by) => (this.m.fs * by).toFixed(1) + 'px';
    const by = Math.min(after ? fit((s.w >= 100 ? 1.24 : 0.87) + (0.2 + 0.42 * after) * PART) : 1, s.w >= 100 && s.r >= 10 && this.W < 420 ? 0.84 : 1), int = wide(wt.split('.')[0]), all = wide(wt);
    return { ...v, c, entryTitle: s.warm && !s.edit ? 'Set W' : v.entryTitle, dim: D[m], ghost: s.ghost, canWarm: !v.isDrop,
      root: this.setRoot = this.setRoot || ((el) => { this.el = el; }),
      nameSize: Math.min(50, Math.round((this.W - 142) / Math.max(1, v.name.length) / 0.36)) + 'px', nZoom: 'scale(' + by.toFixed(3) + ')',
      rows: v.rows.map((x, i) => ({ ...x, pick: x.off ? x.pick : () => this.open(x, i), tag: tag(x), fg: x.on ? '#000' : '#fff', dim: x.on ? '#000' : '#C4C4C4' })),
      bar: 'translateY(' + lines * 46 + 'px)', lag: s.lag + 'ms',
      tabs: v.tabs.map((t, i) => ({ ...t, fg: C[t.m], pick: (e) => { if (e.detail === 0) this.go(i); } })),
      curTab: this.EX[s.hot === null ? s.ex : s.hot].t, curC: C[this.EX[s.hot === null ? s.ex : s.hot].m],
      veil: s.flag ? 0.5 : 0, ...this.flag(s),
      railDown: (e) => this.railDown(e), railMove: (e) => this.railMove(e), railUp: () => this.railEnd(true), railCancel: () => this.railEnd(false),
      rollOn: !!s.roll && (s.roll.key === 'w' || s.roll.key === 'r'), numCols: time ? '0px 1fr' : '182px 1fr', numGap: time ? '0px' : '8px', rollX: s.roll && s.roll.key === 'r' && !time ? '190px' : '0px', rollW: time ? '100%' : s.roll && s.roll.key === 'r' ? 'calc(100% - 190px)' : '182px',
      asideW: s.roll && s.roll.key === 'w' ? 0 : 1, asideR: s.roll && s.roll.key === 'r' ? 0 : 1,
      grabW: (e) => this.grabNum('w', e), grabR: (e) => this.grabNum('r', e), spin: (e) => this.spin(e), release: () => this.releaseNum(),
      typeWtap: (e) => this.tapNum(e), typeRtap: (e) => this.tapNum(e), keysW: this.arrows(v.wUp, v.wDown), keysR: this.arrows(v.rUp, v.rDown),
      lefts: v.lefts.map((x) => ({ ...x, fg: x.on ? c : '#000', lamp: x.on ? 'scale(1)' : 'scale(0)' })),
      warmBg: v.warm ? '#000' : 'transparent', warmFg: v.warm ? c : '#000',
      ink: s.warm ? 'transparent' : '#000', stroke: s.warm ? '4px #000' : '0px #000',
      wReel: reel(turns ? Math.floor(s.w) : 0, 3), wDot: dot ? '.2em' : '0em', wLow: [0, 1].map((i) => ({ ...reel(+(low[i] || 5), 1)[0], ...(low[i] ? {} : { w: '0em', p: '0em', m: '0em' }) })), lowFs: PART + 'em', lowAt: 'translateY(' + (SINK / PART - SINK).toFixed(3) + 'em)', rReel: reel(+s.r || 0, 3), wOp: turns && !(s.roll && s.roll.key === 'w') ? 1 : 0, rOp: s.roll && s.roll.key === 'r' ? 0 : 1, wInk: turns || (s.roll && s.roll.key === 'w') ? 'transparent' : '#000', wSize: sized(!turns ? Math.min(by, fit(all)) : dot ? by * (int + (all - int) * PART) / all : by),   // the caret sits right after what's typed
      fineOn: fine, fineBg: fine ? '#fff' : 'transparent', fineRing: fine ? 'none' : 'inset 0 0 0 4px #000', fineGo: () => { if (!this.noClick) this.flipStep(); }, wMinus: fine ? '\u22122.5' : '\u22125', wPlus: fine ? '+2.5' : '+5', wLess: (fine ? '2.5' : '5') + ' pounds less', wMore: (fine ? '2.5' : '5') + ' pounds more', keyFs: fine ? '28px' : '30px',
      wPl: this.key(v.wUp), wDn: this.key(v.wDown), rPl: this.key(v.rUp), rDn: this.key(v.rDown), letGo: () => this.letGo(), grab: (e) => e.target.select(), wIn: raw('w') === null ? s.w : raw('w'), rIn: raw('r') === null ? s.r : raw('r'), typed: () => this.setState({ raw: null }),
      clockM: reel(mm, 1), clockS: reel(ss, 2, true), over: s.over, ticking: !s.over,
      restSay: s.over ? 'Rest is over. Change the timer' : 'Rest timer, ' + mm + ':' + String(ss).padStart(2, '0') + '. Change it',
      level: 'translateY(' + (s.run ? (s.el / s.dur) * 100 : 0).toFixed(2) + '%)', levelT: s.run && s.el ? 'transform 1s linear' : 'transform .32s cubic-bezier(.2,.9,.3,1)',
      tune: s.tune, plain: !s.tune, toggleTune: () => this.flipTune(!s.tune), less: () => this.tuneBy(-30), more: () => this.tuneBy(30),
      skipLabel: s.run ? 'Skip' : 'Done', skip: () => { this.flipTune(false); this.setState({ run: false, over: false, el: 0 }); },
      commit: () => this.commit(), second: () => this.second(),
      ...this.prVals(), closePr: () => this.closePr(),
      touchStart: (e) => { const t = e.touches[0]; this.sw = e.target.closest('[data-key], [data-drag], [data-swipe="1"], [data-seg]') ? null : { x: t.clientX, y: t.clientY, dx: 0, lock: null }; },
      touchMove: (e) => {
        const t = e.touches[0], q = this.sw;
        if (!q) return;
        const dx = t.clientX - q.x, dy = t.clientY - q.y;
        if (q.lock === null && Math.hypot(dx, dy) > 12) q.lock = Math.abs(dx) > Math.abs(dy) * 1.4;
        if (!q.lock) return;
        this.letGo(); q.dx = dx;
        if (!(this.q && this.q.matches)) this.$('content').style.transform = 'translateX(' + dx * 0.85 + 'px)';
      },
      touchEnd: () => {
        const q = this.sw, el = this.$('content');
        this.sw = null;
        if (!q || !q.lock) return;
        el.style.transform = '';
        this.move(el, [{ transform: 'translateX(' + q.dx * 0.85 + 'px)' }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,1.2,.4,1)' });
        const N = this.EX.length;
        if (Math.abs(q.dx) > 80) this.go((s.ex + (q.dx < 0 ? 1 : N - 1)) % N);
      }
    };
  }
}
