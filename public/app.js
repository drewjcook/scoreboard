/* The whole app: day picker, check-in, trends, pop-up sheets, and saving.
   Page order inside the strip: 0 Lift, 1 Check-in, 2 Trends. A workout covers all three. */
const BLANK = { n: '', t: '', m: 'chest', kind: 'load', w: 0, r: 0, last: [] };
const RANGE = ['8 weeks', '6 months', '1 year'], SPAN = [56, 182, 365], POINTS = 40;
const words = (key, how) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-US', how); };
const comma = (n) => Math.round(n).toLocaleString('en-US');
const STAGES = [['d', 'Deep', '#4C93FF'], ['r', 'REM', '#C79BFF'], ['c', 'Core', '#9FE8F0'], ['a', 'Awake', '#FF8A5C']];   // sleep, as the watch splits it
const hm = (m) => Math.floor(Math.round(m) / 60) + ':' + String(Math.round(m) % 60).padStart(2, '0');
const cash = (n) => (n > 0 && n < 0.005 ? 'Under $0.01' : '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
const dollars = (t) => { const s = t.replace(/[$\s]/g, '').replace(/,(?=\d{3}(\D|$))/g, '').replace(',', '.'); return /^(\d+\.?\d*|\.\d+)$/.test(s) ? Math.round(+s * 100) / 100 : NaN; };
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

// pasted into "Describe a Shortcut" on iOS 27, with your own link in it
const RECIPE = (link) => 'Make a shortcut named Scoreboard sleep with exactly these three actions, in this order, and no repeat or loop. First, Find Health Samples where Type is Sleep and Start Date is in the last 7 days, with no limit. Second, a Text action with three lines: the Value of the Health Samples, then the Start Date of the Health Samples, then the End Date of the Health Samples. Third, Get Contents of URL ' + link + ' with the method POST and a JSON request body that has one text field named sleep, containing the Text. Do not show the result.';

class App extends You {
  constructor(p) {
    super(p);
    this.EX = [BLANK]; this.best = [0]; this.jobs = []; this.ver = 0; this.hv = null; this.order = [0, 1, 2, 3];
    const app = Store.data.app;
    this.state = {
      ex: 0, log: {}, w: 0, r: 0, raw: null, l: null, warm: false, drop: false, edit: null, dur: app.dur || 180, run: false, el: 0, over: false, tune: false, lag: 0, ghost: '', pr: null, hot: null, flag: false, roll: null, rd: null,
      page: 0, back: 0, near: 0, cback: 0, inWork: false, name: '', grow: null, sum: null, tmp: null, slp: null, fv: null, bwT: null, food: '', guess: '', flyT: '',
      sheet: null, muscle: 'chest', fresh: '', freshK: 'load', own: null, newer: false, quiz: null, meal: null, pastDay: null, act: { k: 'Treadmill', min: 30, d: 0 }, actT: null, col: null, scan: null, amtT: null, cam: null, nt: null, up: '', link: '', acct: null, pop: null, view: null, ask: null, me: '', palMe: '', meT: '', pals: [], palsLeft: [], palN: '', palS: '', palX: '', keyV: '', keyS: '', cashV: '', cashFix: false, cashing: false, fill: '', lift: '', rng: 0, scrub: null, wsc: null, said: ''
    };
    this.tf = this.tt = Array(POINTS).fill(0);
    this.fit(); this.now = this.dayKey(); this.sort();
    const g = (h) => this.gest(h);
    this.g = { home: g(this.homeG()), tabs: g(this.tabsG()), row: g(this.rowG()), rest: g(this.restG()), seg: g(this.segG()), sleep: g(this.sleepG()), five: g(this.fiveG()), meal: g(this.mealG()), chart: g(this.chartG()), lift: g(this.liftG()), wt: g(this.weightG()), sheet: g(this.sheetG()), order: g(this.orderG()), strip: g(this.stripG()), night: g(this.nightG()), cols: g(this.colsG()) };
  }
  componentDidMount() {
    this.q = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.clock = setInterval(() => this.tick(), 200);
    this.onSize = () => { if (this.fit()) this.setState({}); };
    window.addEventListener('resize', this.onSize); Screen.onChange(this.onSize);
    // a photo chosen from the library, or taken with the iPhone's own camera when the live one is blocked
    this.el.addEventListener('change', (e) => { if (e.target.type !== 'file') return; const f = e.target.files[0]; e.target.value = ''; if (f && e.target.id === 'copy-file') this.bringCopy(f); else if (f) this.photoFile(f); });
    this.resume(); this.line();
    Store.start(() => { this.takeSleep(); this.changed(); if (!this.greeted && Store.ready()) this.later(() => this.greet(), 300); if (this.state.page !== 1) this.menuAt = null; if (!this.state.inWork && !this.state.grow && !this.settled) { this.settled = Store.ready(); this.sort(); this.resume(); } else if (this.hv === null) this.DAY().forEach((_, i) => this.to('b' + i, this.heft(i), { k: 90, c: 15 })); this.line(); this.setState({}); });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible' && this.state.cam && !this.state.cam.still) { this.dropCam(); this.closeCam(); } if (document.visibilityState === 'visible') this.checkPals(); });
    this.later(() => this.checkPals(), 1500);
    this.draw();
  }
  componentDidUpdate() { this.saveWork(); this.syncSeg(); this.draw(); const f = this.after; this.after = null; if (f) f(); }
  componentWillUnmount() { clearInterval(this.clock); window.removeEventListener('resize', this.onSize); this.jobs.forEach(clearTimeout); this.letGo(); cancelAnimationFrame(this.raf); this.raf = 1; }
  draw() { this.drawRail(); this.drawRoll(); this.drawNav(); this.drawHome(); this.drawSeg(); this.drawCheck(); this.drawTrend(); this.drawRow(); this.drawSheet(); this.drawCam(); this.drawNights(); }

  // ================= size: fills any phone; on a computer it sits in a phone-sized frame
  fit() {
    const { top: st, under, h } = Screen.size(), w = window.innerWidth, typing = document.activeElement && document.activeElement.tagName === 'INPUT';
    if (this.W && typing && w === this.iw) return false;   // the keyboard opened: leave the layout alone
    this.iw = w;
    const phone = w <= 520, W = phone ? Math.max(350, w) : 390, k = phone ? w / W : Math.max(0.6, Math.min(1.1, h / 800)), H = Math.max(600, Math.round(phone ? h / k : Math.min(844, h / k)));
    if (W === this.W && H === this.H && k === this.k && st === this.st && under === this.under) return false;
    this.st = st; this.under = under;
    const t = Math.min(1, Math.max(0, (H - under / k - 640) / 130)), mix = (a, b) => Math.round(a + (b - a) * t);
    this.W = W; this.H = H; this.k = k; this.left = Math.max(0, (w - W * k) / 2); this.top = st + (phone ? 0 : Math.max(0, (h - H * k) / 2));
    this.m = { num: mix(104, 132), step: mix(50, 56), log: mix(60, 68), gap: mix(9, 14), pad: mix(14, 24), foot: mix(12, 20) };
    this.low = Math.round(under / k); this.m.pad += this.low; this.m.foot += this.low;
    this.m.fs = Math.round(this.m.num * 150 / 132);
    this.P = 8 + 52 + this.m.num + this.m.step + this.m.gap * 2 + 52 + this.m.log + this.m.pad;
    this.BH = H - 183 - 56 - 60 - this.m.foot - 14;
    return true;
  }

  // ================= dates and cached sums
  dayKey(t = Date.now()) { const d = new Date(t - 3 * 36e5); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }   // a day ends at 3 am
  ago(b) { return Stats.key(Stats.num(this.now) - b); }
  minute() { const k = this.dayKey(); if (k !== this.now) { this.now = k; this.changed(); this.sort(); this.setState({}); } }
  changed() { this.ver++; }
  memo(k, f) {   // worked out once per change; the Trends sums wait until a workout is over so logging stays quick
    if (this.mv !== this.ver) { this.was = { ...this.was, ...this.mm }; this.mm = {}; this.mv = this.ver; }
    if (k in this.mm) return this.mm[k];
    if (this.state && this.state.inWork && /^(shown|wt|avg|night|burn|links|foods|plot|scale|old|cardio)/.test(k) && k in this.was) return this.was[k];
    return (this.mm[k] = f());
  }
  works() { return this.memo('works', () => Object.values(Store.data.works).sort((a, b) => (a.date + a.id < b.date + b.id ? 1 : -1))); }   // newest first
  finished() { return this.memo('done', () => this.works().filter((w) => w.done && w.ex.some((x) => x.sets.length))); }
  known(n) { return this.memo('lib', () => { const o = {}; LIBRARY.concat(Store.data.app.custom || []).forEach((x) => { o[x.n] = x; }); return o; })[n]; }
  lifts() { return this.memo('lifts', () => Stats.lifts(this.works(), Store.data.days)); }
  // the Trends page can show a friend's numbers in place of yours; everything else in the app always uses yours
  tData() { return this.state.view || Store.data; }
  tDay(i) { return this.tData().days[this.ago(i)] || {}; }
  tWorks() { return this.state.view ? this.memo('vworks', () => Object.values(this.state.view.works)) : this.works(); }
  tLifts() { return this.state.view ? this.memo('vlifts', () => Stats.lifts(this.tWorks(), this.tData().days)) : this.lifts(); }
  sinceMuscle(m) {
    if (m === 'cardio') { const a = this.moved()[0]; return a ? Stats.num(this.now) - Stats.num(a.date) : undefined; }
    return this.memo('since', () => { const o = {}; this.finished().forEach((w) => w.ex.forEach((x) => { if (x.sets.length && !(x.m in o)) o[x.m] = Stats.num(this.now) - Stats.num(w.date); })); return o; })[m];
  }

  // ================= workouts: open, save, finish
  lastOf(n, date, id) { const w = this.finished().find((q) => q.id !== id && q.date <= date && q.ex.some((x) => x.n === n && x.sets.some((s) => !s.warm))); return w ? w.ex.find((x) => x.n === n).sets.filter((s) => !s.warm).map((s) => [s.w, s.r]) : []; }
  exOf(x, date, id) { const k = this.known(x.n) || x; return { n: x.n, t: k.t || x.n.slice(0, 10), m: k.m, kind: k.kind, w: k.w || 0, r: k.r || 10, last: this.lastOf(x.n, date, id) }; }
  listFor(name, date = this.now) { const w = this.finished().find((q) => q.name === name); return (w ? w.ex : (STARTERS[name] || []).map((n) => ({ n }))).map((x) => this.exOf(x, date)); }
  bests() { const L = this.lifts(); this.best = this.EX.map((x) => (L[x.n] ? Math.round(Math.max(...L[x.n].pts.map((p) => p.v))) : 0)); }
  resume() {
    const w = this.works().find((q) => !q.done);
    if (!w) return;
    if (Date.now() - (w.upd || w.start) > 12 * 36e5) { if (w.ex.some((x) => x.sets.length)) Store.setWork({ ...w, done: true, end: w.upd, rest: null }); else Store.dropWork(w.id); this.changed(); return; }
    this.openWork(w);
  }
  openWork(w) {
    this.work = w; this.EX = w.ex.map((x) => this.exOf(x, w.date, w.id)); this.bests();
    const log = {}; w.ex.forEach((x, i) => { log[i] = this.copy(x.sets); });
    const ex = Math.min(w.cur || 0, this.EX.length - 1), r = w.rest, el = r ? Math.floor((Date.now() - r.t0) / 1000) : 0, run = !!r && !w.done && el < r.dur;
    if (run) this.t0 = r.t0;
    this.saved = log; this.savedRest = run ? r.t0 + ':' + r.dur : ''; this.place('at', ex); this.place('down', 1); this.seen = undefined;
    this.after = () => this.enterWork();
    this.setState({ inWork: true, name: w.name, ex, log, ...this.fresh(ex, log[ex]), run, el: run ? el : 0, over: false, ...(run ? { dur: r.dur } : {}) });
  }
  saveWork() {
    const s = this.state;
    if (!s.inWork || !this.work) return;
    const rest = s.run ? this.t0 + ':' + s.dur : '';
    if (s.log === this.saved && rest === this.savedRest && !this.listDirty) return;
    const any = Object.values(s.log).some((a) => a.length);
    this.saved = s.log; this.savedRest = rest; this.listDirty = false;
    if (!any && !Store.data.works[this.work.id]) return;
    this.work = { ...this.work, upd: Date.now(), cur: s.ex, rest: s.run ? { t0: this.t0, dur: s.dur } : null, ex: this.EX.map((x, i) => ({ n: x.n, t: x.t, m: x.m, kind: x.kind, sets: s.log[i] || [] })) };
    Store.setWork(this.work); this.changed();
    if (s.dur !== (Store.data.app.dur || 180)) Store.setApp({ dur: s.dur });
  }
  finish() {
    const s = this.state, by = {}, w = this.work;
    this.stopRoll(); this.letGo();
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
    const out = () => { this.setState({ inWork: false, run: false, over: false, sure: false }); this.DAY().forEach((_, i) => this.to('b' + i, this.heft(i), { k: 90, c: 15 })); };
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
  // the workout behind a day that says Done
  doneToday(i) { const d = this.DAY()[i]; return this.finished().find((w) => w.date === this.now && w.ex.some((x) => x.sets.length && (x.m === d[2] || x.m === d[3]))); }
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

  // ================= bottom tabs
  tabsG() {
    return {
      tap: (g) => this.goTab(Math.min(2, Math.max(0, Math.floor((g.x - 5) / 98)))),
      start: () => { this.p0 = this.sp('page').x; },
      move: (g) => this.place('page', this.rub(this.p0 + g.dx / 98, 0, 2)),
      end: (g, v) => this.goTab(Math.min(2, Math.max(0, Math.round(this.sp('page').x + v.vx / 98 * 0.12))), v.vx / 98)
    };
  }
  goTab(n, v = 0, cback) {
    const was = this.state.page;
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    this.sp('page').v = v; this.to('page', n, { k: 260, c: 29 });
    if (n !== 2 && this.state.view) { this.changed(); this.setState({ view: null, lift: '' }); }
    if (n !== was) { this.stopRoll(); this.menuAt = null; if (n === 0) this.sort(); this.enter(n); }
    if (n === 0 && was === 0 && this.state.back) this.goDay(0);
    this.setState({ page: n, ...(n === 1 ? { cback: cback === undefined ? 0 : cback } : {}) });
  }
  enter(n) {
    if (n === 1) { this.sp('five').x = 0; this.sp('pb').x = 0; this.later(() => this.level(), 30); }
    if (n === 2) {
      this.el.querySelectorAll('[data-bar]').forEach((b, i) => this.move(b, [{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: 520, delay: 160 + i * 80, easing: 'cubic-bezier(.2,1.2,.3,1)' }));
      this.el.querySelectorAll('[data-dot]').forEach((b, i) => this.move(b, [{ transform: 'scale(0)' }, { transform: 'scale(1.5)', offset: 0.6 }, { transform: 'none' }], { duration: 260, delay: 420 + i * 22 }));
      ['tPath', 'wPath', 'fit'].forEach((p, i) => this.move(this.$(p), [{ strokeDasharray: '0 1.1' }, { strokeDasharray: '1.1 1.1' }], { duration: 700, delay: 90 + i * 160, easing: 'cubic-bezier(.4,0,.2,1)' }));
    }
  }
  drawNav() {
    const x = this.sp('page', 0).x;
    [0, 1, 2].forEach((i) => { const p = this.$('p' + i), d = i - x; if (p) { p.style.visibility = Math.abs(d) < 1 ? 'visible' : 'hidden'; p.style.transform = 'translateX(' + (d * this.W).toFixed(2) + 'px)'; } });
    const a = this.$('pill');
    if (!a) return;
    a.style.transform = 'translateX(' + (x * 98).toFixed(2) + 'px)'; this.$('pillIn').style.transform = 'translateX(' + (-x * 98).toFixed(2) + 'px)';
    this.$('tabs').style.transform = 'translateY(' + (this.sp('down', 0).x * 110).toFixed(2) + 'px)';
  }

  // ================= day picker
  split() { return this.memo('split', () => { const p = Store.data.app.split, a = Array.isArray(p) ? p.map((n) => DAYS.find((d) => d[0] === n)).filter(Boolean) : []; return a.length ? a : DAYS.slice(0, 4); }); }
  DAY() { const a = this.split(); if (this.sortedFor !== a.map((d) => d[0]).join()) this.sort(); return this.order.map((i) => a[i]); }
  rest(d) { const a = [d[2], d[3]].map((m) => this.sinceMuscle(m)).filter((x) => x !== undefined); return a.length ? Math.min(...a) : null; }
  days(i) { return this.rest(this.DAY()[i]); }
  sort() {   // most rested on top; only reshuffled while the list is out of sight
    const a0 = this.split(), r = (i) => { const v = this.rest(a0[i]); return v === null ? 6 : v; };
    this.sortedFor = a0.map((d) => d[0]).join(); this.order = a0.map((_, i) => i).sort((a, b) => r(b) - r(a) || a - b);
    this.order.forEach((_, i) => { const s = this.sp('b' + i); s.x = s.t = this.heft(i); s.v = 0; s.on = false; });
  }
  heft(i) { const r = this.days(i); return (r === null ? 3 : Math.min(7, Math.max(1.25, r))) + (this.hv === i ? 2 : 0); }
  tops(get) {   // share the height out by weight, but never less than a readable, tappable strip
    const LOW = 54, w = this.DAY().map((_, i) => get(i)), thin = {};
    let y = 0, h;
    for (let k = 0; k < Math.max(1, w.length - 1); k++) { const few = Object.keys(thin).length, t = w.reduce((a, b, i) => (thin[i] ? a : a + b), 0); h = w.map((v, i) => (thin[i] ? LOW : v / t * (this.BH - LOW * few))); h.forEach((v, i) => { if (v < LOW) thin[i] = true; }); }
    return h.map((v) => { const at = y; y += v; return at; });
  }
  look(i) {
    const hv = this.hv; this.hv = null; const t = this.tops((k) => this.heft(k)); this.hv = hv;
    const last = t.length - 1, h = (i < last ? t[i + 1] : this.BH) - t[i], r = this.days(i), d = this.DAY()[i], two = h > 134 && d[1].includes('\n'), long = d[0].length > 14;
    const fs = two ? Math.min(long ? 62 : 74, (h * 0.86 - 14) / 1.76) : Math.min(long ? 42 : last < 3 && d[0].length < 7 ? 104 : 58, h * 0.62);
    return { n: two ? d[1] : d[0], fs: Math.round(fs) + 'px', ds: Math.round(r === 0 ? 36 : r === null ? 28 : Math.min(112, h * 0.72)) + 'px' };
  }
  hover(h) { if (h === this.hv) return; this.hv = h; this.DAY().forEach((_, i) => this.to('b' + i, this.heft(i), { k: 330, c: 27 })); }
  blockAt(y) { if (y < 153 || y > 213 + this.BH) return null; const t = this.tops((i) => this.heft(i)); let i = t.length - 1; while (i > 0 && y - 183 < t[i]) i--; return i; }
  oldest() { return this.memo('old', () => { const k = Object.keys(Store.data.days).concat(this.works().map((w) => w.date)).sort()[0]; return Math.max(7, k ? Stats.num(this.now) - Stats.num(k) : 0); }); }
  homeG() {
    const inBlocks = (g) => this.state.back === 0 && g.tgt.closest('[data-block]');
    return {
      ok: () => !this.state.grow && !this.state.sheet,
      wait: (g) => (g.tgt.closest('[data-hold]') ? 380 : 140),
      hold: (g) => { const b = g.tgt.closest('[data-hold]'); if (b) { g.pop = true; this.openPop(b); return true; } if (!inBlocks(g)) return false; g.scrub = true; this.hover(this.blockAt(g.y)); return true; },
      start: (axis, g) => { if (axis === 'y') { if (!inBlocks(g)) return false; g.scrub = true; } else this.d0 = this.sp('day').x; },
      move: (g) => { if (g.pop) this.popOver(g); else if (g.scrub) this.hover(this.blockAt(g.y)); else this.place('day', this.rub(this.d0 - g.dx / this.W, -this.oldest(), 0)); },
      end: (g, v) => {
        if (g.pop) { if (this.state.pop && this.state.pop.on && !v.cancel) this.openSplit(); return; }
        if (g.scrub) { const h = this.hv; if (v.cancel || h === null) this.hover(null); else this.startDay(h); return; }
        const n = Math.round(this.sp('day').x - v.vx / this.W * 0.16);
        this.sp('day').v = -v.vx / this.W;
        this.goDay(-Math.min(0, Math.max(-this.oldest(), Math.min(Math.ceil(this.d0 + 0.01), Math.max(Math.floor(this.d0 - 0.01), n)))));
      }
    };
  }
  // hold Push, Pull or Other: Edit days pops up above it. Slide onto it and let go, or let go and tap it
  openPop(b) {
    const q = this.box(b), w = 150, h = 56, mid = q.x + q.w / 2, x = Math.max(10, Math.min(this.W - w - 10, mid - w / 2));
    this.after = () => { const e = this.$('pop'); if (e) { e.style.transformOrigin = (mid - x) + 'px 72px'; this.move(e, [{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1.07)', opacity: 1, offset: 0.65 }, { transform: 'none' }], { duration: 230, easing: 'cubic-bezier(.2,.9,.3,1)' }); } };
    this.setState({ pop: { x, y: q.y - h - 16, w, h, tip: mid - x, from: b.dataset.hold, on: false } });
  }
  popOver(g) { const p = this.state.pop, on = !!p && g.x > p.x - 14 && g.x < p.x + p.w + 14 && g.y > p.y - 24 && g.y < p.y + p.h + 14; if (p && on !== p.on) this.setState({ pop: { ...p, on } }); }
  closePop() { if (!this.noClick) this.setState({ pop: null }); }
  openSplit() { this.setState({ pop: null }); if (this.state.sheet) this.setState({ sheet: 'split' }); else this.openSheet('split'); }
  // days in the split sit on top in their colours; tapping one moves it in or out
  toggleDay(n) {
    const was = this.split().map((d) => d[0]), on = was.includes(n), rows = () => [...this.el.querySelectorAll('[data-splitrow]')];
    if (on && was.length === 1) { const r = rows().find((e) => e.dataset.splitrow === n); this.move(r, [0, -10, 8, -5, 0].map((x) => ({ transform: 'translateX(' + x + 'px)' })), { duration: 260 }); return; }
    const from = {}; rows().forEach((e) => { from[e.dataset.splitrow] = this.box(e).y; });
    this.after = () => rows().forEach((e) => { const dy = from[e.dataset.splitrow] - this.box(e).y; if (dy) this.move(e, [{ transform: 'translateY(' + dy + 'px)', zIndex: e.dataset.splitrow === n ? 2 : 1 }, { transform: 'none', zIndex: e.dataset.splitrow === n ? 2 : 1 }], { duration: 320, easing: 'cubic-bezier(.3,1.15,.4,1)' }); });
    Store.setApp({ split: on ? was.filter((x) => x !== n) : was.concat(n) }); this.changed(); this.sort(); this.setState({});
  }
  goDay(back) { this.to('day', -back, { k: 240, c: 28 }); this.setState({ back }); }
  drawHome() {
    const d = this.sp('day', 0).x, near = Math.max(0, Math.round(-d));
    if (near !== this.state.near && !this.nearing) { this.nearing = true; this.setState({ near }, () => { this.nearing = false; }); }
    this.el && this.el.querySelectorAll('[data-day]').forEach((p) => { const x = -p.dataset.day - d; p.style.visibility = Math.abs(x) < 1 ? 'inherit' : 'hidden'; p.style.transform = 'translateX(' + (x * this.W).toFixed(2) + 'px)'; });
    const t = this.tops((i) => this.sp('b' + i, this.heft(i)).x), hv = this.hv; this.hv = null;
    this.el && this.el.querySelectorAll('[data-block]').forEach((b, i) => {
      b.style.transform = 'translateY(' + t[i].toFixed(2) + 'px)';
      b.querySelector('[data-bn]').style.transform = 'scale(' + (1 + 0.045 * Math.max(0, this.sp('b' + i).x - this.heft(i))).toFixed(4) + ')';
    });
    this.hv = hv;
  }
  startDay(i) {
    if (this.noClick && !this.G && this.hv === null) return;
    if (this.DAY()[i][0] === 'Cardio') { this.hover(null); this.openMoves('block'); return; }
    const t = this.tops((k) => this.sp('b' + k).x), l = this.look(i), z = this.sp('b' + i).x, h = this.hv; this.hv = null;
    const grown = 1 + 0.045 * Math.max(0, z - this.heft(i)); this.hv = h;
    this.begin(this.DAY()[i][0], { t: 183 + t[i], b: i < t.length - 1 ? 183 + t[i + 1] : 183 + this.BH, l: 0, r: this.W }, l.n, l.fs, 183 + t[i], grown, 0, null, this.doneToday(i));
  }
  startBtn(n, name) {
    if (this.noClick) return;
    const b = this.box(this.el.querySelector('[data-start="' + n + '"]'));
    this.begin(name, { t: b.y, b: b.y + b.h, l: b.x, r: b.x + b.w }, name, '74px', b.y - 14, 0.35, b.x);
  }
  // a workout you forgot to log: pick which day it was, and it opens like any finished workout, with no rest timer
  openPast(key) { this.build = []; this.openSheet('past', { pastDay: key }); }
  startPast(d) {
    if (this.noClick) return;
    const day = this.state.pastDay;
    this.closeSheet(() => this.begin(d[0], { t: this.H, b: this.H, l: 0, r: this.W }, d[1], d[0].length > 14 ? '62px' : '74px', this.H, 1, 0, null, null, day));
  }
  begin(name, q, label, size, y, z, x = 0, names, open, day = this.now) {   // open: a workout to go back into instead of a new one. day: the date it's for
    if (this.state.grow || this.state.inWork) return;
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
    this.setState({ grow: { label, size, c } });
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
  mark(m) { const d = Store.day(this.now), old = d.mark && d.mark.min ? [{ id: 'was', k: d.mark.k, min: d.mark.min }] : []; Store.setDay(this.now, { mark: d.mark && d.mark.k === m.k ? undefined : m, ...(old.length ? { cardio: old.concat(d.cardio || []) } : {}) }); this.changed(); this.setState({}); }
  // what a past day looks like
  recap(b) {
    const key = this.ago(b), d = Store.day(key), W = this.works().filter((w) => w.date === key && w.ex.some((x) => x.sets.length)), w = W[0], ms = [], lines = [];
    let sets = 0, lb = 0;
    W.forEach((q) => q.ex.forEach((x) => {
      const a = x.sets.filter((s) => !s.warm);
      if (!a.length) return;
      if (!ms.includes(x.m)) ms.push(x.m);
      sets += a.length; if (x.kind !== 'time') a.forEach((s) => [s, ...s.d].forEach((z) => { lb += z.w * z.r; }));
      const top = a.reduce((p, s) => ((Stats.score(x.kind, s, 100) || 0) > (Stats.score(x.kind, p, 100) || 0) ? s : p));
      lines.push({ a: x.n, b: x.kind === 'time' ? Math.floor(top.r / 60) + ':' + String(top.r % 60).padStart(2, '0') : (x.kind === 'body' ? (top.w ? '+' + top.w : 'BW') : top.w) + '×' + top.r });
    }));
    // cardio sits under the lifts, or fills the day when there weren't any
    const C = this.moves(key), one = !w && C.length === 1 ? C[0] : null, mins = C.reduce((q, m) => q + m.min, 0);
    if (C.length) ms.push('cardio');
    if (one) { if (one.d) lines.push({ a: this.unit(one.k).t === 'floors' ? 'Climbed' : 'Distance', b: this.far(one.k, one.d) }, { a: 'Average', b: this.pace(one.k, one.min, one.d) }); } else C.forEach((m) => lines.push({ a: m.k, b: this.short(m) }));
    const name = w ? W.map((q) => q.name).join(' + ') : one ? one.k : C.length ? 'Cardio' : d.mark ? 'Rest day' : Object.keys(d).length ? 'No workout' : 'Nothing logged', dark = !w && !C.length, room = Math.max(3, Math.floor((this.BH - 230) / 48)), keep = Math.min(C.length, w ? Math.max(1, room - 3) : room);
    return { i: b, ...this.figures(key, b), name, size: name.length > 14 ? '60px' : '80px', c1: dark ? '#262626' : COLOR[ms[0]] || '#D9D9D9', c2: ms[1] ? COLOR[ms[1]] : '', side: ms[1] ? '84px' : '0px', ink: dark ? '#fff' : '#000',
      big: w ? plural(sets, 'set') + (lb ? ', ' + comma(lb) + ' lb' : '') : mins ? this.hours(mins) : '', lines: w && lines.length > room ? lines.slice(0, room - keep).concat(lines.slice(-C.length || lines.length).slice(0, keep)) : lines.slice(0, room), can: !!w, edit: () => { if (!this.noClick && w) this.openWork(w); },
      canLift: !w && this.split().some((q) => q[0] !== 'Cardio'), lift: () => { if (!this.noClick) this.openPast(key); }, canMove: !w || C.length > 0, moveT: C.length ? 'Edit cardio' : 'Log cardio', moveBg: dark ? '#fff' : '#000', moveFg: dark ? '#000' : '#fff', editMove: () => { if (!this.noClick) this.openMoves('block', key); } };
  }
  hours(m) { return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + (m % 60) + ' min' : ''); }
  figures(key, b) {
    const d = Store.day(key), s = Stats.sleep(d), p = Stats.prot(d), dim = '#6E6E6E', step = (n) => () => { if (!this.noClick) this.goDay(Math.max(0, Math.min(this.oldest(), n))); };
    return { date: words(key, { weekday: 'long', month: 'short', day: 'numeric' }), bw: d.bw ? d.bw.toFixed(1) : '--', bwC: d.bw ? '#fff' : dim, sleep: s === null ? '--' : Math.floor(s) + ':' + String(Math.round(s * 60) % 60).padStart(2, '0'), slC: s === null ? dim : '#fff', rested: d.five ? d.five + '/5' : '--', fvC: d.five ? '#fff' : dim, prot: p === null ? '--' : Math.round(p) + ' g', prC: p === null ? dim : '#fff',
      back: step(b + 1), fwd: step(b - 1), first: b >= this.oldest(), today: b === 0, backC: b >= this.oldest() ? '#5A5A5A' : '#fff', fwdC: b === 0 ? '#5A5A5A' : '#fff', log: () => { if (!this.noClick) this.goTab(1, 0, b); }, noteL: '', noteR: '' };
  }

  // ================= numbers that roll
  cfg(key) {
    const s = this.state, base = { px: 58, u: this.m.num / 2 + 27, sh: 0.66 }, tmp = (v) => ({ tmp: { key, v } });
    if (key === 'w') return { ...base, v: +s.w || 0, step: 5, min: 0, max: 995, box: 'roll', put: (w) => ({ w }) };
    if (key === 'r') { const t = this.EX[s.ex].kind === 'time'; return { ...base, v: +s.r || 0, step: t ? 5 : 1, min: t ? 5 : 1, max: t ? 600 : 99, box: 'roll', put: (r) => ({ r }) }; }
    if (key === 'bw') return { v: this.bw().v, step: 0.1, min: 80, max: 400, px: 22, u: 74, sh: 0.7, box: 'rollB', dec: 1, keep: 1, put: tmp, save: (bw) => this.check({ bw }) };
    if (key === 'goal') return { v: this.goal(), step: 5, min: 40, max: 300, px: 36, u: 26, sh: 0.1, box: 'rollP', pre: 'of ', post: ' g', put: tmp, save: (goal) => { Store.setApp({ goal }); this.changed(); this.level(); } };
    if (key === 'min') return { v: s.act.min, step: 1, min: Math.min(1, s.act.min), max: 600, px: 15, u: 66, sh: 0.68, box: 'rollM', put: (min) => ({ act: { ...this.state.act, min } }) };
    if (key === 'dist') { const u = this.unit(s.act.k); return { v: s.act.d || 0, step: u.step, min: 0, max: u.max, px: u.px, u: 66, sh: 0.68, box: 'rollD', dec: u.dec, keep: u.dec, put: (d) => ({ act: { ...this.state.act, d } }) }; }
    if (key === 'srv') { const u = UNITS[s.scan.unit]; return { v: s.scan.val, step: u.step, min: Math.min(u.min, s.scan.val), max: Math.max(u.max, s.scan.val), px: 34, u: 62, sh: 0.68, box: 'rollS', dec: u.dec, put: (val) => ({ scan: { ...this.state.scan, val } }) }; }
    if (key === 'rng') return { v: s.rng, step: 1, min: 0, max: 2, px: 60, u: 33, sh: 0.25, box: 'rollG', words: true, fmt: (v) => RANGE[v] || '', put: (v) => { this.later(() => this.line(true), 0); return { rng: v }; } };
    const n = key.slice(1);   // a meal's portions
    return { v: this.portion(n), step: 0.5, min: 0, max: 99, px: 36, u: 30, sh: 0.35, box: 'rollQ', dec: 1, put: tmp, save: (q) => this.setPortion(n, q) };
  }

  // ================= check-in. Nothing counts as logged until you touch it.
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
  goal() { const t = this.state.tmp; return t && t.key === 'goal' ? t.v : Store.data.app.goal || this.proteinFor() || 160; }
  level() { const five = this.state.fv || Store.day(this.ck()).five || 0; this.to('five', five, { k: 120, c: 17 }); this.to('pb', (Stats.prot(Store.day(this.ck())) || 0) / this.goal(), { k: 90, c: 15 }); }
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
    const go = (g) => { const x = Math.min(5, Math.max(0.12, g.x / 50)), fv = Math.min(5, Math.max(1, Math.ceil(x))); this.to('five', g.trail.length ? x : fv, { k: 700, c: 48 }); if (fv !== this.state.fv) this.setState({ fv }); };
    return { now: true, start: (a, g) => go(g), move: go, end: (g, v) => { const five = this.state.fv; if (five && !v.cancel) { const same = Math.hypot(g.dx, g.dy) < 7 && five === Store.day(this.ck()).five; Store.setDay(this.ck(), { five: same ? undefined : five }); this.changed(); this.rated = performance.now(); } this.setState({ fv: null }); this.to('five', Store.day(this.ck()).five || 0, { k: 380, c: 26 }); } };
  }
  // a sideways swipe that began on a number wins over changing that number
  sideways(axis) { if (axis !== 'x' || (this.nd && this.nd.on)) return false; if (this.nd) { this.nd = null; this.dragged = true; } return true; }
  // ----------------- sleep from the watch: a Shortcut sends it to the server, and it arrives here with everything else
  takeSleep() { const s = Store.sleep(); if (!s || s.at === this.sleptAt) return; this.sleptAt = s.at; if (this.keepNights(s.nights || {})) this.later(() => this.level(), 30); }
  // Settings holds what you set up once. What you change often stays on the screen where you use it
  openPrefs() { this.openSheet('prefs', { up: '', keyS: '' }); Net.get('hello').then((acct) => this.setState({ acct }), () => {}); }
  goUp() { this.sp('sheet').done = null; this.setState({ sheet: this.state.up, up: '', keyS: '', keyV: '' }); }
  into(open) { open(); this.sp('sheet').done = null; this.place('sheet', 1); this.setState({ up: 'prefs' }); }   // from one sheet to the next, without closing
  openWatch() {
    this.openSheet('watch', { up: '' });
    if (!this.state.link) Net.post('sleep-link').then((r) => this.setState({ link: r.url }), () => {});
    clearInterval(this.listenIn); this.listenIn = setInterval(() => { if (this.state.sheet !== 'watch') clearInterval(this.listenIn); else Store.sync(); }, 4000);   // so you see it land
  }
  copyText(text, tag) { navigator.clipboard.writeText(text).then(() => this.setState({ said: tag }), () => this.setState({ said: 'no copy' })); this.later(() => this.setState({ said: '' }), 2500); }

  // ----------------- friends: each gets their own address, passcode and log on your server
  async openPals() { this.openSheet('pals', { palN: '', palS: '', palX: '', palMe: '' }); await this.palCall(() => Net.get('friends')); }
  async palCall(f) { if (this.palBusy) return; this.palBusy = true; try { const r = await f(); this.setState({ pals: r.friends || [], ...(r.left ? { palsLeft: r.left } : {}), palS: '', ...(r.me === undefined ? {} : { me: r.me }) }); } catch (e) { this.setState({ palS: e.say }); } this.palBusy = false; }
  // someone has asked to swap trends: say so once, when nothing else is going on
  async checkPals() {
    if (Date.now() - (this.palAt || 0) < 12e4) return;
    this.palAt = Date.now();
    const r = await Net.get('friends').catch(() => null), KEY = Net.name('scoreboard-asked'); if (!r || !Array.isArray(r.friends)) return;
    this.setState({ pals: r.friends, ...(r.left ? { palsLeft: r.left } : {}), ...(r.me === undefined ? {} : { me: r.me }) });
    let seen = []; try { seen = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { /* ask again */ }
    const s = this.state, f = r.friends.find((x) => x.theirs && !x.mine && !seen.includes(x.slug)), open = r.friends.filter((x) => x.theirs && !x.mine).map((x) => x.slug);
    seen = seen.filter((x) => open.includes(x));
    if (f && !s.sheet && !s.inWork && !s.grow && !s.cam && !s.sum) { seen.push(f.slug); this.openSheet('ask', { ask: f }); }
    try { localStorage.setItem(KEY, JSON.stringify(seen)); } catch (e) { /* asks again next time */ }
  }
  swap(f, yes) {
    if (yes && Net.own && !this.state.me && !this.state.meT.trim()) { this.setState({ palMe: f.slug }); return; }   // your friend needs to know who's asking
    const me = this.state.meT.trim(); this.setState({ palMe: '', meT: '' });
    return this.palCall(() => Net.post('friends', { slug: f.slug, swap: yes, ...(me ? { me } : {}) }));
  }
  async answer(yes) { const f = this.state.ask; if (!yes) { this.closeSheet(); return; } await this.swap(f, true); this.setState({ sheet: 'pals', palN: '', palX: '' }); }
  async seeTrends(f) {
    if (this.seeing) return;
    this.seeing = true; this.setState({ palS: 'One moment' });
    try {
      const got = await Net.get('trends?of=' + encodeURIComponent(f.slug));
      this.closeSheet(() => {
        if (this.state.page !== 2) this.goTab(2);
        this.after = () => { this.turnTrends(); };
        this.changed(); this.setState({ view: { name: f.name, days: got.days || {}, works: got.works || {} }, lift: '', scrub: null, wsc: null });
      });
    } catch (e) { this.setState({ palS: e.say }); if (e.code === 'alone') this.palCall(() => Net.get('friends')); }
    this.seeing = false;
  }
  leaveView() { this.after = () => this.turnTrends(); this.changed(); this.setState({ view: null, lift: '', scrub: null, wsc: null }); }
  turnTrends() { const p = this.$('p2'); p.scrollTop = 0; this.line(); this.move(p, [{ clipPath: 'inset(0 0 0 100%)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 340, easing: 'cubic-bezier(.45,.05,.3,1)' }); this.enter(2); this.draw(); }
  palAdd() { const name = this.state.palN.trim(); if (!name) return; if (document.activeElement) document.activeElement.blur(); this.setState({ palN: '' }); this.palCall(() => Net.post('friends', { name })); }
  palSend(f) {
    const text = 'Here\u2019s your Scoreboard. Open it in Safari, tap Share, then Add to Home Screen, and open it from there.';
    if (navigator.share) navigator.share({ title: 'Scoreboard', text, url: f.url }).catch(() => {}); else navigator.clipboard.writeText(text + ' ' + f.url).then(() => this.setState({ palS: 'Copied the link for ' + f.name + '.' }), () => this.setState({ palS: f.url }));
  }
  palGone(f) {   // the first tap asks, the second does it
    clearTimeout(this.palT);
    if (this.state.palX !== f.slug) { this.setState({ palX: f.slug }); this.palT = setTimeout(() => this.setState({ palX: '' }), 4000); return; }
    this.setState({ palX: '' }); this.palCall(() => Net.post('friends', { slug: f.slug, gone: true }));
  }

  // ----------------- Claude: which model, what it has cost, and the key
  async openSet() { this.openSheet('set', { keyV: '', keyS: '', cashV: '', cashFix: false, up: '' }); try { this.setState({ acct: await Net.get('hello') }); } catch (e) { this.setState({ keyS: e.say }); } }
  async saveKey() {
    if (!this.state.keyV.trim() || this.state.keyS === 'busy') return;
    this.setState({ keyS: 'busy' });
    try { this.setState({ acct: await Net.post('key', { key: this.state.keyV.trim() }), keyV: '', keyS: 'Claude is ready.' }); } catch (e) { this.setState({ keyS: e.code === 'shape' ? 'A Claude key starts with sk-ant-. Copy the whole thing.' : e.say }); }
  }
  // Claude won't say how much credit is left, so you copy it in and the server takes off what each request costs
  async saveCash() {
    const t = this.state.cashV.trim(), left = t ? dollars(t) : null;
    if (this.state.cashing || Number.isNaN(left)) return;
    if (document.activeElement) document.activeElement.blur();
    this.setState({ cashing: true });
    try { this.setState({ acct: await Net.post('credit', { left }), cashV: '', cashFix: false, keyS: '' }); } catch (e) { this.setState({ keyS: e.say }); }
    this.setState({ cashing: false });
  }
  async setModel(id) { const was = this.state.acct; this.setState({ acct: { ...was, model: id } }); try { this.setState({ acct: await Net.post('model', { model: id }) }); } catch (e) { this.setState({ acct: was, keyS: e.say }); } }
  async leave() { if (Store.pending()) { this.setState({ keyS: 'Some of this hasn\u2019t reached your server yet. Try again when you have signal.' }); return; } try { await Net.post('leave'); } catch (e) { this.setState({ keyS: e.say }); return; } Store.stop(); Store.forget(); try { localStorage.removeItem(Net.name('scoreboard-in')); } catch (e) { /* nothing kept here */ } location.reload(); }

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

  drawCheck() {
    const f = this.$('fill');
    if (!f) return;
    f.style.clipPath = 'inset(0 ' + Math.max(0, 100 - this.sp('five', 0).x * 20).toFixed(2) + '% 0 0)';
    this.$('pbar').style.transform = 'scaleX(' + Math.min(1, Math.max(0, this.sp('pb', 0).x)).toFixed(4) + ')';
    const el = this.mEl, u = this.$('mUnder');
    if (!el) return;
    const x = this.sp('meal').x, p = Math.min(1, Math.abs(x) / 80), z = 'scale(' + (p === 1 ? 1.12 : 0.75 + 0.2 * p).toFixed(3) + ')', l = this.$('mL'), r = this.$('mR');
    el.style.transform = 'translateX(' + x.toFixed(2) + 'px)'; el.style.background = '#000';
    u.style.visibility = Math.abs(x) > 1 ? 'inherit' : 'hidden'; u.style.background = x > 0 ? '#FFE500' : '#fff';
    l.style.opacity = x > 0 ? 1 : 0; r.style.opacity = x > 0 ? 0 : 1; l.style.transform = r.style.transform = z;
  }

  // ================= trends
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
  // ================= sheets that slide up: exercises, a meal, other activity
  solid(on) { ['shade', 'sheet'].forEach((n) => { const e = this.$(n); if (e) e.style.pointerEvents = on ? '' : 'none'; }); }   // a sheet on its way out lets taps through
  openSheet(sheet, more) { this.stopRoll(); this.solid(true); this.sp('sheet').done = null; this.place('sheet', 0); this.to('sheet', 1, { k: 260, c: 28 }); this.setState({ sheet, guess: '', ...more }); }
  closeSheet(then) {
    this.shot = null; this.solid(false); this.closeCam();
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    this.stopRoll(); this.sp('sheet').done = () => { this.setState({ sheet: null, guess: '' }); if (then) then(); }; this.to('sheet', 0, { k: 340, c: 36, e: 0.004 });
  }
  sheetG() { return { start: (axis) => (axis === 'y' ? undefined : false), move: (g) => this.place('sheet', Math.min(1.02, 1 - g.dy / (this.H * 0.8))), end: (g, v) => { if (!v.cancel && (g.dy > 120 || v.vy > 700)) this.closeSheet(); else this.to('sheet', 1, { k: 260, c: 28 }); } }; }
  drawSheet() { const s = this.$('sheet'); if (!s) return; const x = this.sp('sheet', 0).x; s.style.transform = 'translateY(' + ((1 - x) * 100).toFixed(3) + '%)'; this.$('shade').style.opacity = Math.max(0, Math.min(1, x)) * 0.7 * (this.state.cam ? Math.max(0, Math.min(1, 1 - this.sp('cam').x)) : 1); const d = this.dragRow; if (d && d.el) d.el.style.transform = 'translateY(' + d.y.toFixed(1) + 'px)'; }
  // ================= everything the page shows
  renderVals() {
    const v = this.liftVals(), s = this.state, W = this.W, H = this.H, key = s.roll ? s.roll.key : '', kind = this.EX[s.ex].kind, reel = (...a) => this.reel(...a), rd = s.rd, sum = s.sum, px = (n) => n + 'px';
    const num = (k) => (e) => this.grabNum(k, e), ck = this.ck(), D = Store.day(ck), bw = this.bw(), sl = this.slept(), span = sl.wake - sl.bed, slept = sl.st ? sl.st.d + sl.st.r + sl.st.c + sl.st.u : span, m = this.m, mk = Store.day(this.now).mark, days = this.split().map((d) => d[0]), solo = days.length === 1 && days[0] === 'Cardio', did = days.includes('Cardio') ? null : this.moves(this.now).pop();
    const clock = (t) => { const q = ((t % 1440) + 1440) % 1440; return String(Math.floor(q / 60)).padStart(2, '0') + ':' + String(q % 60).padStart(2, '0'); };
    const mins = (e) => { const [h, i] = e.target.value.split(':').map(Number); return Number.isFinite(h) && Number.isFinite(i) ? h * 60 + i : null; };
    const today = s.cback === 0, eatNow = (D.eat || []).map((e) => ({ ...e, q: this.portion(e.n) })), prot = Math.round(eatNow.reduce((a, e) => a + e.p * e.q, 0)), cal = Math.round(eatNow.reduce((a, e) => a + e.c * e.q, 0));
    const sum3 = (f) => Math.round(eatNow.reduce((a, e) => a + (e[f] || 0) * e.q, 0)), gaps = this.gaps(), sn = s.scan || {}, it = sn.item || {}, sq = sn.step === 'found' ? this.servings(sn) : 1, per = (f) => (it[f] === undefined ? '--' : comma(it[f] * sq)), un = UNITS[sn.unit] || UNITS.s, wordOf = (k, n) => (k === 's' ? (it.un ? it.un[n === 1 ? 0 : 1] : n === 1 ? 'serving' : 'servings') : n === 1 && k === 'g' ? 'gram' : n === 1 && k === 'oz' ? 'ounce' : UNITS[k].w), show = (n) => String(Math.round(n * 100) / 100), frac = (n) => (n === 0.5 ? '\u00bd' : String(n));
    const cam = s.cam || {}, ac = s.acct || {}, big1 = (t) => t.charAt(0).toUpperCase() + t.slice(1);
    const panels = []; for (let b = Math.max(1, s.near - 1); b <= Math.min(this.oldest(), s.near + 1); b++) panels.push(this.recap(b));

    // trends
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
    const sp = Store.sleep(), at = sp && sp.at, when = at ? words(this.dayKey(at + 3 * 36e5), { weekday: 'long' }) + ' at ' + new Date(at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : '';
    const rate = WT.rate, sign = (n, d) => (n < 0 ? '\u2212' : '+') + Math.abs(n).toFixed(d), list = this.list(), names = list.map((x) => x.n);

    const cv = this.cardioVals();
    return { ...v, g: this.g, W: px(W), H: px(H), fL: this.left + 'px', fT: this.top + 'px', fW: (W * this.k).toFixed(2) + 'px', fH: (H * this.k).toFixed(2) + 'px', under: px(this.low), place: 'scale(' + this.k + ')', mz: { num: px(m.num), fs: px(m.fs), step: px(m.step), log: px(m.log), gap: px(m.gap), pad: px(m.pad), foot: px(m.foot), P: px(this.P) }, BH: px(this.BH), barLeft: px((W - 304) / 2),
      num: { bw: num('bw'), rng: num('rng'), goal: num('goal'), min: num('min'), dist: num('dist'), srv: num('srv') }, tapNum: (e) => this.tapNum(e),
      // workout
      inWork: s.inWork, wasDone: !!(this.work && this.work.done && Store.data.works[this.work.id]), whenT: this.work && this.work.date !== this.now ? words(this.work.date, { month: 'short', day: 'numeric' }) : 'Today', wipe: () => this.deleteWork(), wipeT: s.sure ? 'Tap again to delete it' : 'Delete workout', wipeC: s.sure ? '#FF8A5C' : '#fff', finish: () => this.finish(), finishT: this.work && this.work.done ? 'Done' : 'Finish', rows: v.rows.map((x) => ({ ...x, swipe: x.set !== undefined && !x.on ? '1' : '0' })),
      isSet: v.isSet && kind !== 'time', isTime: v.isSet && kind === 'time', rMinus: kind === 'time' ? '\u22125' : '\u22121', rPlus: kind === 'time' ? '+5' : '+1', rLess: kind === 'time' ? '5 seconds less' : '1 rep less', rMore: kind === 'time' ? '5 seconds more' : '1 rep more', wOff: kind === 'time' ? 'none' : 'grid',
      lefts: v.lefts.map((x) => ({ ...x, pick: () => { if (!this.noClick) x.pick(); } })), toggleTune: () => { if (!this.noClick) v.toggleTune(); }, tabFs: this.EX.length > 7 ? '19px' : '24px', addMore: () => { this.added = undefined; this.openSheet('ex', { muscle: this.EX[s.ex].m }); },
      ...(rd ? { level: 'translateY(' + ((1 - rd.R / rd.ref) * 100).toFixed(2) + '%)', levelT: 'transform .07s linear', asideW: 0, asideR: 0 } : {}), rdOn: !!rd, rdHide: rd ? 0 : 1, rdText: rd ? Math.floor(rd.R / 60) + ':' + String(rd.R % 60).padStart(2, '0') : '', rdLabel: s.run ? 'left to rest' : 'rest between sets',
      sumOn: !!sum, sumT: s.name, sumK: reel(sum ? Math.floor(sum.n / 1000) : 0, 2).map((q) => (sum && sum.n >= 1000 ? q : { ...q, w: '0em', p: '0em', m: '0em' })), sumR: reel(sum ? Math.round(sum.n) % 1000 : 0, 3, sum && sum.n >= 1000), comma: sum && sum.n >= 1000 ? '.2em' : '0em', sumL: !sum ? '' : sum.lb ? 'lb moved in ' + plural(sum.sets, 'set') : (sum.sets === 1 ? 'set done' : 'sets done'), sumB: sum ? sum.rows.map((b) => ({ n: MUSCLE[b.m], s: plural(b.sets, 'set'), h: px(b.h), c: COLOR[b.m] })) : [], sumClose: () => this.sumClose(),
      // day picker
      past: panels, now: { ...this.figures(this.now, 0), noteL: s.newer ? '' : Store.note(), noteR: 'Days rested' },
      days: this.DAY().map((d, i) => { const r = this.days(i); return { ...this.look(i), id: d[0], c1: COLOR[d[2]], c2: COLOR[d[3]], rest: r === 0 ? 'Done' : r === null ? 'New' : r, say: (r === 0 ? 'Open ' : 'Start ') + d[0] + (r === null ? '' : ', ' + plural(r, 'day') + ' rested'), go: () => this.startDay(i) }; }),
      goPush: () => this.startBtn(4, 'Push'), goPull: () => this.startBtn(5, 'Pull'), other: () => { if (!this.noClick) this.openMoves('other'); }, cant: () => { if (!this.noClick) this.mark({ k: 'rest' }); },
      otherOn: !!did, cantOn: !!(mk && mk.k === 'rest'), otherBg: did ? '#fff' : '#333', otherFg: did ? '#000' : '#fff', otherT: did ? did.k : 'Other', tabT: solo ? 'Cardio' : 'Lift', cantBg: mk && mk.k === 'rest' ? '#fff' : '#333', cantFg: mk && mk.k === 'rest' ? '#000' : '#fff', cantText: mk && mk.k === 'rest' ? 'Rest logged' : solo ? 'Rest day' : 'Can\u2019t lift',
      growC: s.grow ? s.grow.c : '#000', growT: s.grow ? s.grow.label : '', growF: s.grow ? s.grow.size : '74px',
      tab0: (e) => { if (e.detail === 0) this.goTab(0); }, tab1: (e) => { if (e.detail === 0) this.goTab(1); }, tab2: (e) => { if (e.detail === 0) this.goTab(2); }, on0: s.page === 0, on1: s.page === 1, on2: s.page === 2,
      // check-in
      bwT: today ? 'Weight today' : 'Weight, ' + words(ck, { weekday: 'short', month: 'short', day: 'numeric' }), cBack: () => { if (s.cback < this.oldest()) { this.setState({ cback: s.cback + 1 }); this.later(() => this.level(), 20); } }, cFwd: () => { if (s.cback) { this.setState({ cback: s.cback - 1 }); this.later(() => this.level(), 20); } }, cFirst: s.cback >= this.oldest(), cToday: today, cFwdC: today ? '#B8B8B8' : '#000',
      bwA: reel(Math.floor(bw.v + 0.001), 3), bwB: reel(Math.round(bw.v * 10) % 10, 1, true), bwC: bw.on ? '#000' : '#A3A3A3', bwOp: key === 'bw' || s.bwT !== null ? 0 : 1, onBw: key === 'bw', asideB: key === 'bw' ? 0 : 1, asideOn: key === 'bw' ? 'none' : 'auto',
      bwVal: s.bwT === null ? bw.v.toFixed(1) : s.bwT, bwInk: s.bwT === null ? 'transparent' : '#000', bwType: (e) => { const t = e.target.value.replace(/[^0-9.]/g, ''); if (+t >= 80 && +t <= 400) { Store.setDay(ck, { bw: Math.round(+t * 10) / 10 }); this.changed(); } this.setState({ bwT: t }); },
      bwFocus: (e) => { e.target.select(); }, bwBlur: () => this.setState({ bwT: null }), bwKeys: this.arrows(() => this.check({ bw: Math.round((this.bw().v + 0.1) * 10) / 10 }), () => this.check({ bw: Math.round((this.bw().v - 0.1) * 10) / 10 })),
      bwSame: !bw.on, bwHas: !!D.bw, bwClear: () => this.clear('bw'), slHas: D.wake !== undefined, slClear: () => this.clear('sleep'), fvHas: !!D.five, fvUp: D.five ? 'translateY(-9px)' : 'none', fvClear: () => this.clearFive(), bwLog: () => this.check({ bw: bw.v }), bwSay: bw.k ? 'Same as ' + words(bw.k, { weekday: 'short' }) + ', log ' + bw.v.toFixed(1) : 'Log ' + bw.v.toFixed(1), bwNote: (() => { const k = this.before('bw'); if (!bw.on) return ''; if (!k) return 'Logged'; const d = Math.round((bw.v - Store.day(k).bw) * 10) / 10; return d ? sign(d, 1) + ' lb since ' + words(k, { weekday: 'long' }) : 'Same as ' + words(k, { weekday: 'long' }); })(),
      noNights: !this.nights(), slSay: 'Slept ' + hm(slept) + '. See every night', slUnder: this.nights() ? 'inset 0 -3px 0 ' + (sl.on ? '#fff' : '#6E6E6E') : 'none',
      slH: reel(Math.floor(slept / 60), 2), slM: reel(slept % 60, 2, true), slC: sl.on ? '#fff' : '#6E6E6E', slBar: !sl.on ? '#6E6E6E' : sl.seg ? this.nightBar(sl) : '#fff', staged: Stats.staged(sl), stages: sl.st ? STAGES.map(([k, n, c]) => ({ n, c, v: hm(sl.st[k]) })) : [], slT: sl.on ? 'Slept' : 'Slept?', slX: ((sl.bed + 360) / 10.8).toFixed(3) + '%', slW: (span / 10.8).toFixed(3) + '%', gripL: 'scaleY(' + (sl.part === 'l' || sl.part === 'm' ? 1.7 : 1) + ')', gripR: 'scaleY(' + (sl.part === 'r' || sl.part === 'm' ? 1.7 : 1) + ')',
      ticks: [-180, 0, 180, 360, 540].map((t) => ({ x: ((t + 360) / 10.8).toFixed(2) + '%' })), bedV: clock(sl.bed), wakeV: clock(sl.wake), bedSet: (e) => { let t = mins(e); if (t === null) return; if (t >= 720) t -= 1440; this.check(this.mine(Math.max(-360, Math.min(sl.wake - 60, t)), sl.wake)); }, wakeSet: (e) => { const t = mins(e); if (t !== null) this.check(this.mine(sl.bed, Math.min(720, Math.max(sl.bed + 60, t)))); },
      fives: [1, 2, 3, 4, 5].map((n) => ({ n, on: D.five === n, say: 'Rested ' + n + ' of 5', line: n > 1 ? '2px solid #000' : '0', pick: (e) => { if (e.detail === 0 && performance.now() - (this.rated || -1e4) > 700) { const off = D.five === n; this.check({ five: off ? undefined : n }); this.to('five', off ? 0 : n); } } })),
      prR: reel(prot, 3), goalT: 'of ' + this.goal() + ' g', goalOp: key === 'goal' ? 0 : 1, onGoal: key === 'goal', calK: reel(Math.floor(cal / 1000), 2).map((q) => (cal >= 1000 ? q : { ...q, w: '0em', p: '0em', m: '0em' })), calC: cal >= 1000 ? '.2em' : '0em', calR: reel(cal % 1000, 3, cal >= 1000), kR: reel(sum3('k'), 3), uR: reel(sum3('u'), 3), sR: reel(sum3('s'), 3),
      gap: gaps.length > 0, gapT: s.fill === 'busy' ? 'Estimating' : s.fill === 'fail' ? 'Couldn\u2019t estimate. Try again' : 'Fill in carbs and fat for ' + (gaps.length === 1 ? gaps[0].n : gaps.length + ' foods'), gapGo: () => this.fillGaps(), flyText: s.flyT, food: s.food, foodSet: (e) => this.setState({ food: e.target.value, guess: '' }), foodKey: (e) => { if (e.key === 'Enter') { e.preventDefault(); this.addFood(); } }, foodAdd: () => this.addFood(), foodBtn: 'Add', foodOff: false,
      meals: this.menu().map((x) => { const q = this.portion(x.n), on = key === 'm' + x.n; return { id: x.n, n: x.n, info: (q && x.g && !Number.isInteger(tidyQ(q) * 4) ? comma(q * x.g) + (x.ml ? ' ml, ' : ' g, ') : q && x.un ? show(q) + ' ' + x.un[q === 1 ? 0 : 1] + ', ' : '') + comma(x.c * (q || 1)) + ' cal, ' + Math.round(x.p * (q || 1)) + ' g protein', say: 'How much ' + x.n, open: () => { if (!this.noClick) this.howMuch(x); }, grab: num('m' + x.n), chip: () => { if (!this.dragged) this.eat(x.n, q ? -Math.min(this.usual(x), q) : this.usual(x)); }, chipSay: q ? 'Remove one portion' : 'Add one portion', roll: on, z: on ? 3 : 'auto', top: on ? '-26px' : '2px', h: on ? '96px' : '40px', t: q ? show(q) : '+', tz: show(q).length > 3 ? '23px' : '30px', op: on ? 0 : 1, bg: q || on ? '#FFE500' : 'transparent', fg: q ? '#000' : '#fff', ring: q || on ? 'none' : 'inset 0 0 0 3px #6A6A6A' }; }), mRt: this.mN && !this.portion(this.mN) ? 'Forget' : 'Remove',
      // trends
      hasLift: !!o, noLift: !o && !(!s.view && this.weeks().top), mineT: !s.view, theirsT: !!s.view, viewN: s.view ? s.view.name : '', viewOff: () => this.leaveView(), noLiftT: s.view ? 'No lines yet' : 'Your lines start soon', burnH: s.view ? 'Calories burned' : 'Calories you burn', avgH: s.view ? 'Average day' : 'Your average day', nightH: s.view ? 'Average night' : 'Your average night',
      firstT: s.view ? 'They show up after two workouts with the same exercise.' : this.finished().length ? 'One more workout with the same exercise and your first line shows up here.' : 'Finish two workouts with the same exercise and your first line shows up here.', tc: o ? COLOR[o.m] : '#FFE500', pips: L.slice(0, 12).map((x) => ({ w: x === o ? '34px' : L.length > 7 ? '10px' : '14px', o: x === o ? 1 : 0.4 })), plus: gain < 0 ? '\u2212' : '+', plusW: sc ? '0em' : '.42em', tReel: reel(big, 3), capX: px(Math.round(26 + (sc ? 0 : 67) + String(big).split('').reduce((q, n) => q + (DW[+n] - 3) * 160 / 150, 0))),
      cap1: sc ? (secs ? 'seconds on' : 'lb max on') : (secs ? 'seconds,' : 'lb on') + ' ' + (o ? (this.known(o.n) || { t: o.n }).t.replace(/\S+/g, (q) => (/^[A-Z]([A-Z]|-)/.test(q) ? q : q.toLowerCase())) : ''), cap2: sc ? words(sc.date, { month: 'short', day: 'numeric' }) : 'in the last', capSay: 'Next exercise', asideG: key === 'rng' ? 0 : 1, rngText: RANGE[s.rng], rngOp: sc || key === 'rng' ? 0 : 1, onRng: key === 'rng', rngSay: 'Time range, ' + RANGE[s.rng],
      nextLift: () => { if (!this.noClick) this.shift(1); }, nextRng: () => { if (this.dragged || this.noClick) return; this.after = () => this.line(true); this.setState({ rng: (s.rng + 1) % 3 }); }, vA: a.length ? Math.round(a[0].v) : '', vB: a.length ? Math.round(a[a.length - 1].v) : '', endOp: sc ? 0 : 1, dotOp: sc ? 1 : 0, chartW: px(W - 40), chartBox: '0 0 ' + (W - 40) + ' 150', dA: a.length ? words(a[0].date, s.rng === 2 ? { month: 'short', year: 'numeric' } : { month: 'short', day: 'numeric' }) : '', dB: a.length ? words(a[a.length - 1].date, { month: 'short', day: 'numeric' }) : '', dM: secs ? 'Longest hold' : o && o.kind === 'body' ? 'Estimated max with body weight' : 'Estimated one-rep max', chartSay: o ? 'Estimated max on ' + o.n + ', from ' + Math.round((a[0] || {}).v) + ' to ' + Math.round((a[a.length - 1] || {}).v) : '',
      hasW: !!G, noW: !G, wBig: wsc ? wsc.v.toFixed(1) : rate !== null ? sign(rate, 1) : G ? G.pts[G.pts.length - 1].v.toFixed(1) : '', wCap: wsc ? '7-day average, ' + words(Stats.key(wsc.x), { month: 'short', day: 'numeric' }) : rate !== null ? 'lb a week' : '7-day average', wNote: s.view ? (rate === null ? 'The weekly pace needs three weeks of weigh-ins.' : WT.now ? 'Averaging ' + WT.now.toFixed(1) + '.' : '') : this.weightNote(WT.now, rate), wPath: G ? G.path : 'M0 0', wDots: G ? G.dots : 'M0 0', wBox: '0 0 ' + (W - 40) + ' 104', wLine: wsc && G ? 'M' + G.X(wsc.x) + ' 0V104' : 'M-9 0', wBall: wsc && G ? 'M' + G.X(wsc.x) + ' ' + G.Y(wsc.v) + 'h.01' : 'M-9 0',
      hasB: !!BN, noB: !BN, burnT: BN ? comma(Math.round(BN.cal / 10) * 10) : '', burnN: BN && s.view ? 'Eating ' + comma(Math.round(BN.eaten / 10) * 10) + ' a day on average.' : BN ? this.eatNote(BN, WT.now) : '', burnW: Math.min(100, foods / Stats.FIT.food * 100) + '%', burnG: s.view ? 'Needs three weeks of food and weigh-ins.' : foods >= Stats.FIT.food ? 'Food\u2019s covered. Now it needs three weeks of weigh-ins, 3 or 4 a week.' : foods + ' of ' + Stats.FIT.food + ' days of food logged in the last three weeks. Then you\u2019ll see the calories you really burn.',
      ready: LK.ready.length > 0, wait: !LK.ready.length, linkT: LK.top ? 'Good days follow ' + good[LK.top.k][LK.top.r > 0 ? 0 : 1] : 'Nothing stands out yet', linkN: LK.top ? 'How closely each tracks a strong workout. 1.00 is perfect.' : 'These are all small enough to be luck.' + (s.view ? '' : ' Keep logging.'), bars: LK.ready.map((x) => ({ n: NAME[x.k], w: (Math.abs(x.r) / max * 100).toFixed(1) + '%', v: (x.r < 0 ? '\u2212' : '') + Math.abs(x.r).toFixed(2), c: LK.top && x.k === LK.top.k ? '#FFE500' : '#fff' })), waitW: Math.min(100, LK.most / LK.need * 100) + '%', waitN: s.view ? LK.most + ' of ' + LK.need + ' workouts so far.' : LK.most + ' of ' + LK.need + ' workouts. Then you\u2019ll see what your best days have in common.',
      plotOn: !!plot, dots: plot ? plot.dots : [], fit: plot ? plot.fit : 'M0 0', plotLo: plot ? plot.lo : '', plotHi: plot ? plot.hi : '', plotBox: '0 0 ' + (W - 40) + ' 126', saveLifts: () => this.save('lifts'), saveDays: () => this.save('days'), said: s.said,
      // sheets
      sheetOn: !!s.sheet, shEx: s.sheet === 'ex', shMeal: s.sheet === 'meal', shOther: s.sheet === 'other', shScan: s.sheet === 'scan', close: () => { this.build = s.inWork ? this.build : []; if (s.inWork) this.sheetDone(); else this.closeSheet(); }, sheetMax: px(H - 60), hasUp: !!s.up || s.sheet === 'own', upSay: s.up ? 'Back to Settings' : 'Back to the exercises', goUp: () => { if (s.sheet === 'own') this.setState({ sheet: 'ex', own: null, guess: '' }); else this.goUp(); }, shPrefs: s.sheet === 'prefs', prefsOpen: () => this.openPrefs(), prefDays: () => this.into(() => this.openSheet('split')), prefDaysT: plural(days.length, 'day'), prefSleep: () => this.into(() => this.openWatch()), prefClaude: () => this.into(() => this.openSet()), prefSleepT: !Store.sleep() ? 'Off' : Store.sleep().n ? 'On' : Store.sleep().why === 'empty' ? 'Connected' : 'Off', prefClaudeT: !s.acct ? '' : ac.key && ac.left != null ? 'About ' + cash(ac.left) + ' left' : s.acct.key || s.acct.lent ? 'On' : 'Needs a key', sheetT: s.sheet === 'prefs' ? 'Settings' : s.sheet === 'aim' ? 'Weight goal' : s.sheet === 'you' ? 'About you' : s.sheet === 'own' ? 'Edit exercise' : s.sheet === 'watch' ? 'Automatic sleep' : s.sheet === 'set' ? 'Claude' : s.sheet === 'pals' ? 'Friends' : s.sheet === 'past' ? words(s.pastDay, { weekday: 'long', month: 'short', day: 'numeric' }) : s.sheet === 'split' ? 'Your days' : s.sheet === 'ask' ? 'Swap trends with ' + (s.ask || {}).name + '?' : s.sheet === 'scan' ? (sn.step === 'found' ? (sn.from === 'claude' ? (sn.web ? 'From ' + sn.web : 'Claude\u2019s estimate') : sn.from === 'label' ? 'From the label' : it.n) : sn.step === 'missing' ? 'Not in the food lists' : sn.step === 'fail' ? (sn.bad === 'food' ? 'Couldn\u2019t read that' : 'No estimate') : sn.say) : s.sheet === 'meal' ? (s.meal && s.meal.was ? 'Edit meal' : 'Add a meal') : s.sheet === 'other' ? cv.actSheet : s.inWork ? (this.work && this.work.date !== this.now ? 'Exercises' : 'Today\u2019s exercises') : 'Pick your exercises', sheetGo: s.inWork ? 'Done' : names.length ? 'Start with ' + plural(names.length, 'exercise') : 'Pick at least one', sheetDone: () => this.sheetDone(), say: s.guess === 'busy' ? '' : s.guess,
      exList: list.map((x, i) => ({ id: x.n, i, n: x.n, c: COLOR[x.m], sets: this.setsOf(i) ? plural(this.setsOf(i), 'set') : '', can: !this.setsOf(i) && (list.length > 1 || !s.inWork), own: !!this.yours(x.n), edit: () => this.editOwn(x.n), editSay: 'Edit ' + x.n, say: 'Remove ' + x.n, cut: () => this.arrange(list.map((_, k) => k).filter((k) => k !== i)) })), muscles: Object.keys(MUSCLE).map((k) => ({ n: MUSCLE[k], c: k === s.muscle ? COLOR[k] : '#E4E4E4', on: k === s.muscle, go: () => this.setState({ muscle: k }) })), muscleC: COLOR[s.muscle],
      options: LIBRARY.concat(Store.data.app.custom || []).filter((x) => x.m === s.muscle && !names.includes(x.n)).map((x) => ({ id: x.n, n: x.n, own: !!this.yours(x.n), edit: () => this.editOwn(x.n), editSay: 'Edit ' + x.n, add: () => this.addEx(x.n) })), freshV: s.fresh, freshSet: (e) => this.setState({ fresh: e.target.value }), freshKey: (e) => { if (e.key === 'Enter') { e.preventDefault(); this.newEx(); } }, freshAdd: () => this.newEx(), freshHint: 'New ' + MUSCLE[s.muscle].toLowerCase() + ' exercise',
      meal: s.meal || EMPTY, mealN: (e) => this.setState({ meal: { ...s.meal, n: e.target.value } }), mealT: Object.fromEntries(FIELDS.map((f) => [f, (e) => this.setState({ meal: { ...this.state.meal, [f]: e.target.value.replace(/[^0-9.]/g, '') } })])), mealSave: () => this.saveMeal(), mealBtn: s.meal && s.meal.was ? 'Save' : 'Next', mealOld: !!(s.meal && s.meal.was), mealGone: () => { this.forget(s.meal.was); this.closeSheet(); },
      look: sn.step === 'look', found: sn.step === 'found', lost: sn.step === 'missing' || sn.step === 'fail', lostT: sn.say || 'Photograph the nutrition label and Claude reads it. Next time, the barcode is enough.', lostB: sn.step === 'missing' ? 'Photograph the label' : ['nokey', 'key', 'credit'].includes(sn.bad) ? 'Claude settings' : sn.src && (sn.src.text || sn.bad !== 'food') ? 'Try again' : 'Take another photo',
      again: () => { if (sn.step === 'missing') this.openCam({ label: true, code: sn.code }); else if (['nokey', 'key', 'credit'].includes(sn.bad)) { this.closeCam(); this.openSet(); } else if (sn.src && (sn.src.text || sn.bad !== 'food')) this.estimate(sn.src, '', null, { code: sn.code, label: sn.label }); else this.openCam({ label: sn.label, code: sn.code }); },
      byHand: () => { this.shot = null; this.closeCam(); this.setState({ sheet: 'meal', guess: '', meal: { ...EMPTY, n: (sn.name || '').slice(0, 30), code: sn.code } }); },
      scanAsk: !!sn.ask, scanN: it.n || '', scanName: (e) => this.setState({ scan: { ...this.state.scan, bare: false, item: { ...this.state.scan.item, n: e.target.value.slice(0, sn.src ? 80 : 46) } } }), scanKey: (e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } }, scanBare: sn.bare ? 'Give it a name first' : 'Name', redo: !!(sn.src && it.n && it.n.trim() && it.n.trim() !== sn.named), redoGo: () => this.estimate(sn.src, it.n.trim(), { name: sn.named, serving: it.sv, grams: it.g, calories: it.c, protein: it.p, carbs: it.k, saturated: it.s, unsaturated: it.u }),
      serving: sn.seen ? big1(sn.seen) + (it.g ? '. About ' + comma(it.g) + (it.ml ? ' ml' : ' g') + ' in all' : '') : it.sv ? (it.un && /^(1|a|an|one|the) /i.test(it.sv) ? '' : '1 ' + (it.un ? it.un[0] : 'serving') + ' is ') + it.sv + (it.g && !/\d ?(g|ml)\b/i.test(it.sv) ? ' (' + comma(it.g) + (it.ml ? ' ml)' : ' g)') : '') + (sn.from === 'off' ? '. From Open Food Facts' : '') : '',
      srv: show(sn.val || 1), srvOp: key === 'srv' ? 0 : 1, amtOp: key === 'srv' || s.amtT !== null ? 0 : 1, onSrv: key === 'srv', srvW: sn.unit ? wordOf(sn.unit, sn.val) : '', srvLess: () => this.nudge(-1), srvMore: () => this.nudge(1), lessT: '\u2212' + frac(un.by), moreT: '+' + frac(un.by), lessSay: un.by + ' ' + (sn.unit ? wordOf(sn.unit, un.by) : '') + ' less', moreSay: un.by + ' ' + (sn.unit ? wordOf(sn.unit, un.by) : '') + ' more',
      amtSay: 'How much, in ' + (sn.unit ? wordOf(sn.unit, 2) : 'servings'), amtV: s.amtT === null ? show(sn.val || 1) : s.amtT, amtInk: s.amtT === null ? 'transparent' : '#000', amtType: (e) => this.typeAmount(e.target.value.replace(',', '.').replace(/[^0-9.]/g, '').slice(0, 6)), amtBlur: () => this.setState({ amtT: null }), amtKey: (e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); this.nudge(e.key === 'ArrowUp' ? 1 : -1); } },
      hasUnits: this.unitsOf(it).length > 1, units: this.unitsOf(it).map((k) => ({ n: k === 's' ? big1(wordOf('s', 2)) : UNITS[k].t, on: k === sn.unit, bg: k === sn.unit ? '#000' : '#E4E4E4', fg: k === sn.unit ? '#fff' : '#000', go: () => this.setUnit(k) })),
      parts: sn.step === 'found' ? [['Calories', 'c'], ['Protein', 'p'], ['Carbs', 'k'], ['Unsat fat', 'u'], ['Sat fat', 's']].map(([n, f]) => ({ n, v: per(f) + (f === 'c' || it[f] === undefined ? '' : ' g') })) : [], scanAdd: () => this.scanAdd(), addT: sn.had ? 'Save' : 'Add',
      wrongT: sn.from === 'saved' ? 'Edit this food' : sn.from === 'claude' ? 'Enter the numbers myself' : 'Wrong numbers? Photograph the label', wrong: () => { if (sn.from === 'saved' || sn.from === 'claude') { this.closeCam(); this.stopRoll(); this.setState({ sheet: 'meal', guess: '', meal: { ...EMPTY, was: sn.from === 'saved' ? it.n : '', n: it.n.slice(0, 46), ...Object.fromEntries(FIELDS.filter((f) => it[f] !== undefined).map((f) => [f, String(it[f])])) } }); } else this.openCam({ label: true, code: sn.code, name: it.n }); },
      camOn: !!s.cam, camNote: !!cam.note, noteT: cam.note ? cam.note.t : '', noteP: cam.note ? cam.note.p || '' : '', noteHand: !!(cam.note && cam.note.code), noteGo: () => { const code = cam.note.code; this.shot = null; this.closeCam(); this.openSheet('meal', { meal: { ...EMPTY, code } }); }, snapIn: cam.busy ? 'scale(.72)' : 'none', camOpen: () => { if (!this.noClick) this.openCam(); }, camClose: () => this.closeCam(), camErr: !!cam.err, markC: cam.hit ? '#FFE500' : '#fff', markOp: cam.err || cam.still ? 0 : 1, barY: cam.still || cam.err ? 'translateY(160px)' : 'none', noX: cam.still && s.sheet ? 'none' : 'flex', noSnap: !cam.ready || cam.still || cam.busy, snap: () => this.snap(), snapSay: this.camFor && this.camFor.label ? 'Photograph the label' : 'Photograph the food',
      avgOn: !!AV, avgT: AV ? comma(AV.c) + ' cal, over ' + (s.view ? 'the' : 'your') + ' last ' + AV.days + ' full days' : '', avg: AV ? [['Protein', 'p', 4, '#FFE500'], ['Carbs', 'k', 4, '#4C93FF'], ['Unsat fat', 'u', 9, '#35D07F'], ['Sat fat', 's', 9, '#FF8A5C']].map(([n, f, e, c]) => ({ n, c, v: Math.round(AV[f]) + ' g', w: (AV[f] * e / Math.max(1, AV.p * 4 + AV.k * 4 + AV.u * 9 + AV.s * 9) * 100).toFixed(2) + '%' })) : [],
      ...this.nightVals(), ...this.ownVals(), ...this.settingsVals(), ...this.youVals(), handOn: !NT && !s.view && !!HN, hand: HN ? [{ v: hm(HN.min), n: 'a night' }, { v: HN.bed, n: 'asleep' }, { v: HN.wake, n: 'awake' }] : [], handT: HN ? 'Over your last ' + HN.n + ' nights' : '', nightInk: s.view ? 'none' : 'underline', nightOn: !!NT, nightT: NT ? hm(NT.d + NT.r + NT.c + NT.u) + ' asleep, over ' + (s.view ? 'the' : 'your') + ' last ' + NT.n + ' tracked nights' : '', night: NT ? STAGES.map(([k, n, c]) => ({ n, c, v: hm(NT[k]), w: (NT[k] / (NT.d + NT.r + NT.c + NT.a) * 100).toFixed(2) + '%' })) : [],
      watchCopy: () => this.copyText(RECIPE(s.link), 'copied'), watchCopied: !s.link ? 'Getting your link' : s.said === 'copied' ? 'Copied' : s.said === 'no copy' ? 'Couldn\u2019t copy' : 'Copy the setup text', linkCopy: () => this.copyText(s.link, 'linked'), linkCopied: s.said === 'linked' ? 'Copied' : 'Copy just the link', noLink: !s.link,
      shWatch: s.sheet === 'watch', watchOpen: () => this.openWatch(), watchT: !at ? 'Nothing has arrived yet. Once this is set up, last night\u2019s sleep fills in by itself. Already ran the shortcut? Its link may be from someone else\u2019s Scoreboard, so copy it from this screen.' : sp.n ? 'Working. Last arrived ' + when + '.' : sp.why === 'empty' ? 'Connected. Your shortcut got through ' + when + ', with no sleep to send yet. The first night you track fills in the next time it runs. If the Health app already shows your sleep, tap your picture there, then Apps, Shortcuts, and turn on Sleep.' : 'Your shortcut got through ' + when + ', but ' + ({
        get: 'it didn\u2019t send anything. In Get Contents of URL, set Method to POST.',
        times: 'it left out the times. The Text step needs the Start Date on its second line and the End Date on its third.',
        stages: 'it left out whether you were asleep. The first line of the Text step needs the Value of the Health Samples.',
        short: 'it held less than two hours of sleep.'
      }[sp.why] || 'there was no sleep in it.' + (sp.saw ? ' It began with \u201c' + sp.saw + '\u201d' : '')), ownLink: Net.own,
      popOn: !!s.pop, popX: s.pop ? px(s.pop.x) : '0px', popY: s.pop ? px(s.pop.y) : '0px', popTip: s.pop ? px(s.pop.tip - 11) : '0px', popBg: s.pop && s.pop.on ? '#FFE500' : '#fff', popGo: () => { if (!this.noClick) this.openSplit(); }, popClose: () => this.closePop(),
      hasPush: !solo && !days.includes('Push'), hasPull: !solo && !days.includes('Pull'), pushBg: s.pop && s.pop.from === 'Push' ? '#5A5A5A' : '#333', pullBg: s.pop && s.pop.from === 'Pull' ? '#5A5A5A' : '#333',
      shPast: s.sheet === 'past', pastRows: s.sheet === 'past' ? this.split().filter((d) => d[0] !== 'Cardio').map((d) => ({ id: d[0], n: d[0], c1: COLOR[d[2]], c2: COLOR[d[3]], go: () => this.startPast(d) })).concat(DAYS.filter((d) => /^Pu/.test(d[0]) && !days.includes(d[0])).map((d) => ({ id: d[0], n: d[0], c1: '#E4E4E4', c2: '#E4E4E4', go: () => this.startPast(d) }))) : [],
      shSplit: s.sheet === 'split', splitOpen: () => this.openSplit(), splitDone: () => { if (s.up) this.goUp(); else this.closeSheet(); }, splits: (() => { const on = this.split(), off = DAYS.filter((d) => !on.includes(d)); return on.concat(off).map((d) => { const y = on.includes(d); return { id: d[0], n: d[0], on: y, c1: y ? COLOR[d[2]] : '#E4E4E4', c2: y ? COLOR[d[3]] : '#D4D4D4', spin: y ? 'rotate(45deg)' : 'none', say: (y ? 'Take out ' : 'Add ') + d[0], go: () => this.toggleDay(d[0]) }; }); })(),
      owner: Net.own, shPal: s.sheet === 'pals', shAsk: s.sheet === 'ask', askYes: () => this.answer(true), askNo: () => this.answer(false), palOpen: () => this.openPals(), palB: (() => { const f = s.pals.find((x) => x.theirs && !x.mine); return f ? f.name + ' wants to swap trends' : 'Friends'; })(), palBg: s.pals.some((x) => x.theirs && !x.mine) ? '#FFE500' : '#333', palFg: s.pals.some((x) => x.theirs && !x.mine) ? '#000' : '#fff',
      palT: s.palS || (s.pals.length ? 'When you swap trends, you each see the other\u2019s Trends page: lifts, body weight, sleep and food averages. What you ate stays private.' : 'A friend gets their own Scoreboard with their own passcode and their own log.'), palN: s.palN, palSet: (e) => this.setState({ palN: e.target.value.slice(0, 24) }), palKey: (e) => { if (e.key === 'Enter') { e.preventDefault(); this.palAdd(); } }, palAdd: () => this.palAdd(),
      meT: s.meT, meSet: (e) => this.setState({ meT: e.target.value.slice(0, 24) }), meKey: (e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); const f = s.pals.find((x) => x.slug === s.palMe); if (f && s.meT.trim()) this.swap(f, true); } }, meGo: () => { const f = s.pals.find((x) => x.slug === s.palMe); if (f && this.state.meT.trim()) this.swap(f, true); },
      pals: s.pals.map((f) => { const both = f.mine && f.theirs, wait = f.mine && !f.theirs, hot = f.theirs; return { id: f.slug, n: f.name, own: Net.own, send: () => this.palSend(f), gone: () => this.palGone(f), goneT: s.palX === f.slug ? 'Remove them?' : 'Remove', share: () => this.palCall(() => Net.post('friends', { slug: f.slug, share: !f.share })), on: f.share, bg: f.share ? '#000' : '#E4E4E4', fg: f.share ? '#fff' : '#000', shareT: f.share ? 'Using your key' : 'Share your key',
        naming: s.palMe === f.slug, asking: s.palMe !== f.slug, nameSay: 'Your name, so ' + f.name + ' knows it\u2019s you', swapT: both ? 'See ' + f.name + '\u2019s trends' : wait ? 'Waiting for ' + f.name + ' to say yes' : hot ? 'Swap trends with ' + f.name : 'Swap trends', swapBg: hot ? '#FFE500' : wait ? '#E4E4E4' : '#000', swapFg: hot || wait ? '#000' : '#fff', swapOff: wait, swapGo: () => (both ? this.seeTrends(f) : this.swap(f, true)), can: f.mine || f.theirs, stopT: both ? 'Stop swapping' : wait ? 'Cancel' : 'No thanks', stop: () => this.swap(f, false) }; }),
      palsLeft: s.palsLeft.map((f) => ({ id: f.slug, n: f.name, t: 'Removed. Log kept ' + plural(f.days, 'more day'), say: 'Bring back ' + f.name, back: () => this.palCall(() => Net.post('friends', { slug: f.slug, back: true })) })),
      shSet: s.sheet === 'set', setOpen: () => this.openSet(), hasModels: !(ac.lent && !ac.key), models: (ac.models || []).map((m) => ({ n: m.name, on: m.id === ac.model, bg: m.id === ac.model ? '#000' : '#E4E4E4', fg: m.id === ac.model ? '#fff' : '#000', go: () => { if (m.id !== ac.model) this.setModel(m.id); } })),
      setS: s.sheet === 'prefs' && s.keyS !== 'busy' ? s.keyS : '',
      setT: s.keyS && s.keyS !== 'busy' ? s.keyS : !s.acct ? 'One moment' : !ac.key && ac.lent ? 'Food estimates and photos are on, using your friend\u2019s Claude key.' : !ac.key ? 'Add a key to turn on food estimates and photos.' : 'About $' + (ac.cost || 0).toFixed(2) + ' spent so far this month.', cashGap: ac.key && ac.split && ac.left != null && !s.cashFix ? '14px' : '0px',
      cashOn: !!ac.key && ac.left != null, cashT: '$' + (ac.left || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), cashFixT: s.cashFix ? 'Cancel' : 'Change', cashFix: () => this.setState({ cashFix: !s.cashFix, cashV: '', keyS: '' }),
      cashBy: ac.key && ac.split ? [['me', 'You', ac.split.me]].concat(ac.split.friends.map((f, i) => ['f' + i, f.name, f.cost]), ac.split.gone ? [['gone', 'Friends you removed', ac.split.gone]] : [], ac.split.before >= 0.005 ? [['before', 'Before friends were counted', ac.split.before]] : []).map(([id, n, c]) => ({ id, n, c: cash(c) })) : [],
      ...(() => { const v = dollars(s.cashV), none = !s.cashV.trim(), stop = none && s.cashFix; return { cashAsk: !!ac.key && (ac.left == null || s.cashFix), cashV: s.cashV, cashSet: (e) => this.setState({ cashV: e.target.value.slice(0, 12), keyS: '' }), cashKey: (e) => { if (e.key === 'Enter') { e.preventDefault(); if (!none) this.saveCash(); } }, cashGo: () => this.saveCash(), cashOff: s.cashing || (Number.isNaN(v) && !stop), cashB: stop ? 'Stop showing it' : Number.isNaN(v) ? 'Save' : 'Save $' + v.toFixed(2) }; })(),
      keyT: ac.key ? 'Key ending in ' + ac.key + '. Paste a new one to replace it' : 'Your Claude key', keyV: s.keyV, keySet: (e) => this.setState({ keyV: e.target.value, keyS: '' }), keyGo: () => this.saveKey(), keyOff: s.keyS === 'busy' || !s.keyV.trim(), keyB: s.keyS === 'busy' ? 'Checking it with Claude' : 'Save the key', leave: () => this.leave(),
      ...cv, mix: () => { if (this.noClick) return; this.build = []; this.setState({ sheet: 'ex', muscle: 'chest' }); }
    };
  }
}
