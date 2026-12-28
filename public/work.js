/* A workout from start to finish: opening one, saving it as it goes, and finishing it. What's on its screen is in lifting.js.
     state.inWork   it's on the screen
     state.mini     it's been put down without finishing: a bar above the tabs, with everything in it as it was. While it slides, both are true
     this.work      the workout that's open, as it's saved. done: it's over, so opening it is only to change it, with no rest timer
     this.aside     the one in the bar, kept here while a workout from another day is open */
const KEPT = ['name', 'ex', 'log', 'w', 'r', 'raw', 'l', 'warm', 'drop', 'edit', 'dur', 'run', 'over', 'tune'];
class Work extends Say {
  // ----------------- open, save, finish
  lastOf(n, date, id) { const w = this.finished().find((q) => q.id !== id && q.date <= date && q.ex.some((x) => x.n === n && x.sets.some((s) => !s.warm))); return w ? w.ex.find((x) => x.n === n).sets.filter((s) => !s.warm).map((s) => [s.w, s.r]) : []; }
  exOf(x, date, id) { const k = this.known(x.n) || x; return { n: x.n, t: k.t || x.n.slice(0, 10), m: k.m, kind: k.kind, w: k.w || 0, r: k.r || 10, last: this.lastOf(x.n, date, id) }; }
  bests() {
    const L = this.lifts(), bw = this.heavy(), top = (x) => Math.max(0, ...this.finished().flatMap((w) => w.ex.filter((y) => y.n === x.n).map((y) => Stats.best(y, bw) || 0)));
    this.best = this.EX.map((x) => (!L[x.n] ? 0 : Math.round(x.kind === 'body' ? top(x) : Math.max(...L[x.n].pts.map((p) => p.v)))));   // pull-ups and dips all count at today's weight, so only getting stronger is a new best
  }
  heavy() { return Stats.weightOn(Store.data.days, this.now); }
  resume() {
    const w = this.works().find((q) => !q.done);
    if (!w) return;
    if (this.longAgo(w)) this.closeOld(w); else this.openWork(w);
  }
  longAgo(w) { return Date.now() - (w.upd || w.start) > 12 * 36e5; }
  closeOld(w) { if (!Store.data.works[w.id]) return; if (w.ex.some((x) => x.sets.length)) Store.setWork({ ...w, done: true, end: w.upd, rest: null }); else Store.dropWork(w.id); this.changed(); }
  openWork(w) {
    if (this.state.mini && this.work && this.work.id === w.id) { this.tuck(false); return; }
    this.setAside();
    this.work = w; this.EX = w.ex.map((x) => this.exOf(x, w.date, w.id)); this.bests();
    const log = {}; w.ex.forEach((x, i) => { log[i] = this.copy(x.sets); });
    const ex = Math.min(w.cur || 0, this.EX.length - 1), r = w.rest, el = r ? Math.floor((Date.now() - r.t0) / 1000) : 0, on = !!r && !w.done, run = on && el < r.dur;   // a rest that ended while the app was closed still says so
    if (on) this.t0 = r.t0;
    this.saved = log; this.savedRest = on ? r.t0 + ':' + r.dur : ''; this.place('at', ex); this.place('down', 1); this.seen = undefined;
    this.after = () => this.enterWork();
    this.setState({ inWork: true, name: w.name, ex, log, ...this.fresh(ex, log[ex]), run, el: run ? el : 0, over: on && !run, ...(on ? { dur: r.dur } : {}) });
  }
  saveWork() {
    const s = this.state;
    if (!this.lifting() || !this.work) return;
    const rest = s.run || s.over ? this.t0 + ':' + s.dur : '';
    if (s.log === this.saved && rest === this.savedRest && !this.listDirty) return;
    const any = Object.values(s.log).some((a) => a.length);
    this.saved = s.log; this.savedRest = rest; this.listDirty = false;
    if (!any && !Store.data.works[this.work.id]) return;
    this.work = { ...this.work, upd: Date.now(), cur: s.ex, rest: s.run || s.over ? { t0: this.t0, dur: s.dur } : null, ex: this.EX.map((x, i) => ({ n: x.n, t: x.t, m: x.m, kind: x.kind, sets: s.log[i] || [] })) };
    Store.setWork(this.work); this.changed();
    if (s.dur !== (Store.data.app.dur || 180)) Store.setApp({ dur: s.dur });
  }
  finish() {
    const s = this.state, by = {}, w = this.work;
    this.land(); this.stopRoll(); this.letGo();
    this.EX.forEach((e, i) => (s.log[i] || []).filter((x) => !x.warm).forEach((x) => {
      const b = by[e.m] = by[e.m] || { m: e.m, lb: 0, sets: 0 };
      b.sets++; b.lb += [x, ...x.d].reduce((a, q) => a + q.w * (e.kind === 'time' ? 0 : q.r), 0);
    }));
    const all = Object.values(by), again = w.done, stored = Store.data.works[w.id];
    if (stored) { if (Object.values(s.log).some((a) => a.length)) Store.setWork({ ...this.work, done: true, end: w.end || Date.now(), rest: null }); else Store.dropWork(w.id); this.changed(); if (s.back) this.sort(); }
    this.work = null; this.saved = undefined;
    if (!all.length || again) { this.leaveWork(); return; }
    const lb = all.reduce((a, b) => a + b.lb, 0), sets = all.reduce((a, b) => a + b.sets, 0), top = lb || sets, room = this.H - 350 - this.low, unit = Math.min(96, room / sets), low = Math.min(62, room / all.length);
    this.after = () => {
      const f = this.box(this.$('finish')), at = (f.x + f.w / 2) + 'px ' + (f.y + 22) + 'px)';
      this.move(this.$('sum'), [{ clipPath: 'circle(0px at ' + at }, { clipPath: 'circle(1000px at ' + at }], { duration: 420, easing: 'cubic-bezier(.45,.05,.45,1)' });
      [...this.el.querySelectorAll('[data-fall]')].reverse().forEach((el, i) => this.move(el, [{ transform: 'translateY(' + -this.H + 'px)', easing: 'cubic-bezier(.5,0,.85,.5)' }, { transform: 'none', offset: 0.55, easing: 'cubic-bezier(.1,.6,.4,1)' }, { transform: 'translateY(-22px)', offset: 0.72, easing: 'cubic-bezier(.6,0,.9,.5)' }, { transform: 'none', offset: 0.88 }, { transform: 'none' }], { duration: 620, delay: 260 + i * 170 }));
      this.later(() => this.setState((q) => (q.sum ? { sum: { ...q.sum, n: top } } : {})), 300);
    };
    this.setState({ run: false, sum: { n: 0, lb, sets, rows: all.map((b) => ({ m: b.m, h: Math.max(low, b.sets * unit), sets: b.sets })) } });
  }
  leaveWork() {   // slides the workout away
    const out = () => { this.setState({ inWork: false, run: false, over: false, sure: false }, () => { if (this.aside) this.putBack(); }); this.DAY().forEach((_, i) => this.to('b' + i, this.heft(i), { k: 90, c: 15 })); };
    this.to('down', 0, { k: 220, c: 26 });
    const a = this.move(this.$('work'), [{ transform: 'none' }, { transform: 'translateY(' + this.H + 'px)' }], { duration: 300, easing: 'cubic-bezier(.6,0,.6,1)', fill: 'both' });
    if (a) a.onfinish = out; else out();
  }
  // a finished workout can be deleted whole. The first tap asks, the second does it
  deleteWork() {
    if (!this.work || !this.work.done || this.noClick) return;
    clearTimeout(this.unsure);
    if (!this.state.sure) { this.setState({ sure: true }); this.unsure = setTimeout(() => this.setState({ sure: false }), 3500); return; }
    const id = this.work.id;
    this.stopRoll(); this.letGo(); this.work = null; this.saved = undefined;
    Store.dropWork(id); this.changed(); this.sort(); this.leaveWork();
  }
  sumClose() {
    if (!this.state.sum || this.shutting) return;
    this.shutting = true;
    this.setState({ inWork: false });
    this.to('down', 0, { k: 220, c: 26 });
    this.later(() => this.DAY().forEach((_, i) => this.to('b' + i, this.heft(i), { k: 90, c: 15 })), 320);
    const end = () => { this.shutting = false; this.setState({ sum: null }); };
    const a = this.move(this.$('sum'), [{ clipPath: 'inset(0 0 0% 0)' }, { clipPath: 'inset(0 0 100% 0)' }], { duration: 340, easing: 'cubic-bezier(.6,0,.3,1)', fill: 'both' });
    if (a) a.onfinish = end; else end();
  }

  // ----------------- put down without finishing, and picked up again
  // It slides between filling the screen (tuck 0) and the bar above the tabs (tuck 1), and nothing in it changes on the way
  lifting() { return this.state.inWork || this.state.mini; }
  barOn() { return this.state.mini || !!this.aside; }
  canTuck() { const s = this.state; return s.inWork && !!this.work && !this.work.done && !s.grow && !s.sum && !s.sheet; }
  fall() { return this.H - 130 - this.m.foot; }   // how far down the bar is
  quiet() { this.sw = null; this.stopRoll(); this.letGo(); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); }
  tuck(down) { if (this.noClick || (down ? !this.canTuck() : !this.state.mini)) return; this.quiet(); this.glide(down); }
  glide(down, v = 0) {
    const t = this.sp('tuck'); if (!this.lifting() || !this.state.mini && !t.held) t.x = 0;
    t.held = false; t.v = v; t.done = () => { this.place('down', down ? 0 : 1); this.setState(down ? { inWork: false } : { mini: false }); };
    if (down) this.DAY().forEach((_, i) => this.to('b' + i, this.heft(i), { k: 90, c: 15 }));
    this.setState({ mini: true, inWork: true }); this.to('tuck', down ? 1 : 0, { k: 300, c: 33, e: 0.0008 });
  }
  // Finish, or another workout, while it was still settling: it's there now
  still(x) { Object.assign(this.sp('tuck'), { x, t: x, v: 0, on: false, done: null, held: false }); }
  land() { if (!this.state.mini) return; this.still(0); this.place('down', 1); this.setState({ mini: false }); }
  // the top of the lift dragged down, or the bar dragged up. home: which of the two it started as
  tuckG(home) {
    return {
      ok: () => (home ? this.state.mini : this.canTuck()),
      start: (axis, g) => {
        if (axis !== 'y' || (!this.state.mini && g.dy < 0)) return false;
        const t = this.sp('tuck'); if (!this.state.mini) t.x = 0;
        this.quiet(); Object.assign(t, { on: false, done: null, held: true }); g.from = t.x; this.setState({ mini: true, inWork: true });
      },
      move: (g) => this.place('tuck', this.rub(g.from + g.dy / this.fall(), 0, 1, 0.12)),
      end: (g, v) => { const x = this.sp('tuck').x + v.vy / this.fall() * 0.16; this.glide(v.cancel ? home : x > (home ? 0.72 : 0.28), v.vy / this.fall()); }
    };
  }
  drawMini() {
    const bar = this.$('mini'), w = this.$('work'), s = this.state, F = this.fall(), t = this.sp('tuck', 0).x;
    // under the bar it's see-through, not hidden or inert: what's inside takes those on, and Chrome can leave something it has animated stuck with them
    if (w) { w.style.opacity = s.inWork ? 1 : 0; w.setAttribute('aria-hidden', !s.inWork); w.style.transform = s.mini ? 'translateY(' + (t * F).toFixed(2) + 'px)' : 'none'; }
    if (!bar) return;
    // on the way down the bar drops in over the lift's name, and the rest of the lift goes black
    const by = (a, b) => (s.mini ? Math.min(1, Math.max(0, (t - a) / (b - a))) : 1), seen = by(0.36, 0.62);
    bar.style.transform = 'translateY(' + (s.mini ? t * F : F + this.sp('down', 0).x * (this.H - F)).toFixed(2) + 'px)';
    this.$('miniK').style.opacity = by(0.5, 0.86).toFixed(3); this.$('miniGo').style.transform = 'translateY(' + ((seen - 1) * 100).toFixed(2) + '%)'; bar.style.pointerEvents = seen > 0.5 ? 'auto' : 'none';
  }
  // a workout from another day is being opened: the one in the bar waits, exactly as it is
  setAside() {
    if (!this.state.mini) return;
    this.saveWork();
    const s = this.state, own = ['work', 'saved', 'savedRest', 'none', 't0'];
    this.aside = { EX: this.EX, title: this.board().entryTitle, own: Object.fromEntries(own.map((k) => [k, this[k]])), s: Object.fromEntries(KEPT.map((k) => [k, s[k]])) };
    this.work = null; this.saved = undefined; this.still(1); this.place('down', 0);
    this.setState({ mini: false, inWork: false, run: false, over: false, tune: false, raw: null });
  }
  restOf(s, t0) { const on = s.run || s.over, el = on ? Math.floor((Date.now() - t0) / 1000) : 0, run = on && el < s.dur; return { run, over: on && !run, el: run ? el : 0 }; }
  putBack() {
    const { EX, own, s } = this.aside;
    this.aside = null; Object.assign(this, own); this.seen = undefined;
    this.EX = EX.map((x) => this.exOf(x, own.work.date, own.work.id)); this.bests();   // last time may be what was just changed
    ['open', 'out'].forEach((k) => this.place(k, 0)); this.place('at', s.ex); this.place('tuck', 1);
    this.after = () => this.follow(Math.max(0, this.board().rows.findIndex((x) => x.on)));
    this.setState({ ...s, ...this.restOf(s, own.t0), mini: true, lag: 0, pr: null });
  }
  tick() {   // one left in the bar for twelve hours is over, the same as one found when the app opens
    super.tick();
    const w = this.work;
    if (!this.state.mini || this.state.inWork || !w || !this.longAgo(w)) return;
    this.closeOld(w); this.work = null; this.saved = undefined; this.place('tuck', 0);
    this.setState({ mini: false, run: false, over: false }); this.sort(); this.DAY().forEach((_, i) => this.to('b' + i, this.heft(i), { k: 90, c: 15 }));
  }
  // an exercise or a day of their own got a new name or muscle
  keepUp(ex, name) {
    const a = this.aside, to = (w) => (w ? { ...w, name: name(w.name), ...(w.ex ? { ex: w.ex.map(ex) } : {}) } : w);
    this.work = to(this.work);
    if (a) { a.own.work = to(a.own.work); a.EX = a.EX.map(ex); a.s.name = name(a.s.name); }
    if (this.lifting() && name(this.state.name) !== this.state.name) this.setState({ name: name(this.state.name) });
  }
  miniVals() {
    const a = this.aside, on = this.barOn(), s = a ? { ...a.s, ...this.restOf(a.s, a.own.t0) } : this.state, x = (a ? a.EX : this.EX)[s.ex], left = Math.max(0, s.dur - s.el), mm = Math.floor(left / 60), ss = String(left % 60).padStart(2, '0');
    const base = { workOn: this.lifting(), miniOn: on, barUp: on ? '56px' : '0px', canTuck: !!this.work && !this.work.done, tuckGo: () => this.tuck(true) };
    if (!on) return base;
    const set = a ? a.title : this.board().entryTitle, room = this.W - 40 - 70 - 20 - set.length * 8.6, short = x.t !== x.n.slice(0, 10) && this.fits(x.n, room) < 26, n = short ? x.t : x.n;
    return { ...base, miniN: n, miniFs: Math.floor(Math.max(26, Math.min(32, this.fits(n, room)))) + 'px', miniSet: set, miniC: COLOR[x.m], miniDim: SHADE[x.m], miniRun: s.run, miniOver: s.over, miniM: this.reel(mm, 1), miniS: this.reel(left % 60, 2, true),
      miniFill: 'scaleX(' + (s.run ? left / s.dur : 1).toFixed(4) + ')', miniT: s.run && s.el ? 'transform 1s linear' : 'transform .32s cubic-bezier(.2,.9,.3,1)', miniSay: 'Back to ' + x.n + ', ' + set + (s.run ? ', ' + mm + ':' + ss + ' of rest left' : s.over ? ', rest is over' : ''), miniGo: () => this.tuck(false) };
  }

  // ----------------- start one, growing out of what was tapped
  begin(name, q, label, size, y, z, x = 0, names, open, day = this.now) {   // open: a workout to go back into instead of a new one. day: the date it's for
    if (this.state.grow || (this.state.inWork && !this.state.mini)) return;
    if (this.state.mini && day === this.now) { this.tuck(false); return; }   // one lift at a time: back to the one that's going
    this.setAside();
    this.EX = open ? open.ex.map((x) => this.exOf(x, open.date, open.id)) : names ? names.map((n) => this.exOf({ n }, day)) : this.listFor(name, day);
    this.bests();
    const c = COLOR[this.EX[0].m];
    this.after = () => {
      const o = { duration: 340, easing: 'cubic-bezier(.55,0,.15,1)', fill: 'both' };
      const a = this.move(this.$('grow'), [{ visibility: 'visible', clipPath: 'inset(' + q.t + 'px ' + (this.W - q.r) + 'px ' + (this.H - q.b) + 'px ' + q.l + 'px)' }, { visibility: 'visible', clipPath: 'inset(0px 0px 0px 0px)' }], o);
      const n = this.move(this.$('growN'), [{ transform: 'translate(' + x + 'px,' + y + 'px) scale(' + z + ')' }, { transform: 'translate(0px,' + this.H * 0.38 + 'px) scale(1.22)' }], o);
      const go = () => {
        if (open) { this.place('open', 0); this.place('out', 0); this.hv = null; this.openWork(open); this.after = () => { if (a) a.cancel(); if (n) n.cancel(); this.setState({ grow: null }); this.enterWork(); }; return; }
        this.place('at', 0); this.place('open', 0); this.place('out', 0); this.seen = undefined; this.hv = null;
        const t = Date.now(); this.work = { id: day + '-' + t.toString(36), date: day, name, start: t, done: day !== this.now }; this.none = {}; this.saved = this.none; this.savedRest = '';
        this.after = () => { if (a) a.cancel(); if (n) n.cancel(); this.setState({ grow: null }); this.enterWork(); };
        this.setState({ inWork: true, name, ex: 0, log: this.none, ...this.fresh(0, []), run: false, over: false, el: 0, lag: 0, tune: false, pr: null });
      };
      if (a) a.onfinish = () => this.later(go, 70); else go();
    };
    this.to('down', 1, { k: 260, c: 30 });
    this.setState({ grow: { label, size, c }, ex: 0 });   // the last workout may have been left on an exercise further down than this one goes
  }
  enterWork() {
    const ease = 'cubic-bezier(.2,.9,.25,1)';
    this.move(this.$('wave'), [{ clipPath: 'inset(0px 0 0 0)' }, { clipPath: 'inset(' + (this.H - this.P) + 'px 0 0 0)' }], { duration: 380, easing: 'cubic-bezier(.4,0,.15,1)' });
    this.move(this.$('panel'), [{ transform: 'translateY(' + this.P + 'px)' }, { transform: 'none' }], { duration: 460, delay: 60, easing: ease });
    this.move(this.$('rail'), [{ transform: 'translateX(60px)' }, { transform: 'none' }], { duration: 380, delay: 140, easing: ease });
    this.rise('name', 200);
    this.rowEls().forEach((el, i) => this.move(el, [{ transform: 'perspective(500px) rotateX(-92deg)' }, { transform: 'perspective(500px) rotateX(0deg)' }], { duration: 240, delay: 300 + i * 60, easing: 'cubic-bezier(.3,1.4,.5,1)' }));
    this.move(this.$('bar'), [{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: 260, delay: 320, easing: ease });
    const i = this.board().rows.findIndex((x) => x.on); if (i > 0) this.follow(i);
  }
}
