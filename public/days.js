/* The days someone lifts: which ones are in their split, and the days they've made themselves.
     app/main.split     ['Upper A', 'Legs'], by name. The app's days are DAYS in data.js
     app/main.ownDays   [{ n: 'Upper A', at: 1798000000000, ex: [{ n, t, m, kind }] }], at is when it was last edited
   A day opens with what was done on it last time, or with its own list if that was changed since. */
const DAY_NAME = 22;   // letters, at most
const MIXED = 'Mixed day';   // what a workout put together on the spot is called, so nobody's own day can be

class Days extends Exercises {
  ownDays() { return this.memo('own', () => (Store.data.app.ownDays || []).filter((d) => d.n && Array.isArray(d.ex) && d.ex.length)); }
  ownDay(n) { return this.ownDays().find((d) => d.n === n); }
  // your own look just like the ones in DAYS. The first two muscles in the list are its colours
  asDay(d) { const m = [...new Set(d.ex.map((x) => (this.known(x.n) || x).m))]; return [d.n, this.twoLines(d.n), m[0], m[1] || m[0]]; }
  allDays() { return this.memo('every', () => this.ownDays().map((d) => this.asDay(d)).concat(DAYS)); }
  twoLines(n) {   // a long name breaks at the space that leaves the shortest lines, for when its block is tall
    const long = (i) => Math.max(i, n.length - i - 1), at = [...n].map((c, i) => (c === ' ' ? i : 0)).filter(Boolean).sort((a, b) => long(a) - long(b))[0];
    return n.length < 10 || !at ? n : n.slice(0, at) + '\n' + n.slice(at + 1);
  }
  split() { return this.memo('split', () => { const p = Store.data.app.split, a = Array.isArray(p) ? [...new Set(p)].map((n) => this.allDays().find((d) => d[0] === n)).filter(Boolean) : []; return a.length ? a : DAYS.slice(0, 4); }); }
  DAY() { const a = this.split(); if (this.sortedFor !== a.map((d) => d[0]).join()) this.sort(); return this.order.map((i) => a[i]); }

  // ----------------- how rested each one is
  lastDone(n) { return this.memo('last:' + n, () => this.finished().find((w) => w.name === n)); }
  rest(d) {
    return this.memo('rest:' + d[0], () => {
      const w = this.ownDay(d[0]) && this.lastDone(d[0]), a = [d[2], d[3]].map((m) => this.sinceMuscle(m)).filter((x) => x !== undefined);
      return w && w.date === this.now ? 0 : a.length ? Math.min(...a) : null;
    });
  }
  days(i) { return this.rest(this.DAY()[i]); }
  sort() {   // most rested on top; only reshuffled while the list is out of sight. Upper A and Upper B are always as rested as each other, so the one done longest ago goes first
    const a0 = this.split(), r = (i) => { const v = this.rest(a0[i]); return v === null ? 6 : v; }, old = (i) => { const n = a0[i][0], w = this.lastDone(n); return !this.ownDay(n) ? 0 : w ? Stats.num(this.now) - Stats.num(w.date) : 9999; };
    this.sortedFor = a0.map((d) => d[0]).join(); this.order = a0.map((_, i) => i).sort((a, b) => r(b) - r(a) || old(b) - old(a) || a - b);
    this.order.forEach((_, i) => { const s = this.sp('b' + i); s.x = s.t = this.heft(i); s.v = 0; s.on = false; });
  }
  // opening the app: the days slide up from the bottom, the top one first. Each stays under the one above it, and any of them can be tapped on the way
  comeIn() {
    if (this.q && this.q.matches) return;
    const n = this.came = this.DAY().length;
    for (let i = 0; i < n; i++) { const late = n > 1 ? i / (n - 1) : 0; this.place('in' + i, this.BH); this.to('in' + i, 0, { k: 210 - 84 * late, c: 27 - 5.4 * late, e: 0.2 }); }
  }
  coming(i) { return this.came ? this.sp('in' + Math.min(i, this.came - 1)).x : 0; }   // how far below its place a day still is
  // the workout behind a day that says Done. Your own has to be that very day: doing Upper A doesn't finish Upper B
  doneToday(i) { const d = this.DAY()[i], own = this.ownDay(d[0]); return this.finished().find((w) => w.date === this.now && (own ? w.name === d[0] : w.ex.some((x) => x.sets.length && (x.m === d[2] || x.m === d[3])))); }
  tag(i) { const r = this.days(i); return r === null ? 'New' : r === 0 && (!this.ownDay(this.DAY()[i][0]) || this.doneToday(i)) ? 'Done' : r; }
  listFor(name, date = this.now) {
    const w = this.lastDone(name), d = this.ownDay(name);
    return (w && (!d || w.start > d.at) ? w.ex : d ? d.ex : (STARTERS[name] || []).map((n) => ({ n }))).map((x) => this.exOf(x, date));
  }
  fits(t, room) { return room / Math.max(...t.split('\n').map((x) => this.wideAs(x, 1))); }   // the biggest a name can be without running out of room

  // ----------------- Your days: tap one to move it in or out
  openSplit() { this.setState({ pop: null }); if (this.state.sheet) this.setState({ sheet: 'split' }); else this.openSheet('split'); }
  toggleDay(n) {
    const was = this.split().map((d) => d[0]), on = was.includes(n), rows = () => [...this.el.querySelectorAll('[data-splitrow]')];
    if (on && was.length === 1) { this.shake(rows().find((e) => e.dataset.splitrow === n)); return; }
    const from = {}; rows().forEach((e) => { from[e.dataset.splitrow] = this.box(e).y; });
    this.after = () => rows().forEach((e) => { const dy = from[e.dataset.splitrow] - this.box(e).y, z = e.dataset.splitrow === n ? 2 : 1; if (dy) this.move(e, [{ transform: 'translateY(' + dy + 'px)', zIndex: z }, { transform: 'none', zIndex: z }], { duration: 320, easing: 'cubic-bezier(.3,1.15,.4,1)' }); });
    Store.setApp({ split: on ? was.filter((x) => x !== n) : was.concat(n) }); this.changed(); this.sort(); this.setState({});
  }
  shake(e) { this.move(e, [0, -10, 8, -5, 0].map((x) => ({ transform: 'translateX(' + x + 'px)' })), { duration: 260 }); }

  // ----------------- making one, on the same sheet as picking exercises
  sheetTop() { const e = this.$('sheetIn'); if (e) e.scrollTop = 0; }
  newDay() {   // one that was started and left comes back
    const d = this.draft || { n: '', ex: [] };
    this.build = d.ex; this.after = () => this.sheetTop();
    this.setState({ sheet: 'ex', dayEd: { was: '', n: d.n }, muscle: d.ex.length ? d.ex[0].m : 'chest', fresh: '', guess: '' });
  }
  editDay(n) {
    this.build = this.listFor(n); this.after = () => this.sheetTop();
    this.setState({ sheet: 'ex', dayEd: { was: n, n }, muscle: this.build[0].m, fresh: '', guess: '' });
  }
  keepDraft() { const d = this.state.dayEd, ex = this.build || []; if (d && !d.was) this.draft = d.n.trim() || ex.length ? { n: d.n, ex } : null; }
  dayBack() { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); this.build = []; this.after = () => this.sheetTop(); this.setState({ sheet: 'split', dayEd: null, guess: '' }); }
  saveDay() {
    const d = this.state.dayEd, n = d.n.replace(/\s+/g, ' ').trim(), ex = this.build.map((x) => ({ n: x.n, t: x.t, m: x.m, kind: x.kind })), box = this.$('dayName');
    const other = n && this.allDays().map((x) => x[0]).concat(MIXED).find((x) => x !== d.was && x.toLowerCase() === n.toLowerCase());
    if (!ex.length) { this.shake(this.$('sheetGo')); return; }
    if (!n || other) { this.sheetTop(); if (box) box.focus(); this.setState({ guess: other ? 'You already have one called ' + other + '.' : '' }); return; }
    const all = Store.data.app.ownDays || [], next = { n, at: Date.now(), ex }, was = this.split().map((x) => x[0]), old = all.some((x) => x.n === d.was);
    Store.setApp({ ownDays: old ? all.map((x) => (x.n === d.was ? next : x)) : all.concat(next), ...(!d.was ? { split: was.concat(n) } : n !== d.was && was.includes(d.was) ? { split: was.map((x) => (x === d.was ? n : x)) } : {}) });
    if (d.was && n !== d.was) Object.values(Store.data.works).forEach((w) => { if (w.name === d.was) Store.setWork({ ...w, name: n }); });   // the workouts done on it go by the new name too
    if (d.was) this.keepUp((x) => x, (x) => (x === d.was ? n : x));
    if (!d.was) this.draft = null;
    this.changed(); this.sort(); this.dayBack();
    if (!d.was) this.after = () => { const e = [...this.el.querySelectorAll('[data-splitrow]')].find((x) => x.dataset.splitrow === n), s = this.$('sheetIn'); if (!e) return; s.scrollTop = 0; s.scrollTop = Math.max(0, e.offsetTop + 62 - s.offsetTop - s.clientHeight); this.move(e, [{ transform: 'scaleX(0)', transformOrigin: '0 0' }, { transform: 'none', transformOrigin: '0 0' }], { duration: 340, easing: 'cubic-bezier(.3,1.15,.4,1)' }); };
  }
  dropDay() {   // the first tap asks, the second does it. Workouts done on it stay
    const d = this.state.dayEd;
    if (this.noClick) return;
    clearTimeout(this.unsure);
    if (!d.sure) { this.setState({ dayEd: { ...d, sure: true } }); this.unsure = setTimeout(() => this.setState((s) => (s.dayEd ? { dayEd: { ...s.dayEd, sure: false } } : {})), 3500); return; }
    const all = (Store.data.app.ownDays || []).filter((x) => x.n !== d.was), left = this.split().map((x) => x[0]).filter((x) => x !== d.was);
    Store.setApp({ ownDays: all.length ? all : undefined, split: left.length ? left : undefined });
    this.changed(); this.sort(); this.dayBack();
  }
  sheetDone() { if (this.state.dayEd) this.saveDay(); else super.sheetDone(); }

  // ----------------- what the page needs
  dayVals() {
    const s = this.state, d = s.dayEd, on = this.split(), names = on.map((x) => x[0]), k = (this.build || []).length, n = d ? d.n.replace(/\s+/g, ' ').trim() : '', room = this.W - 40;
    const row = (x, y) => ({ id: x[0], n: x[0], on: y, own: !!this.ownDay(x[0]), fs: Math.floor(Math.max(18, Math.min(34, this.fits(x[0], room - 72 - 16 - (this.ownDay(x[0]) ? 68 : 8))))) + 'px', gap: this.ownDay(x[0]) ? '68px' : '8px', c1: y ? COLOR[x[2]] : '#E4E4E4', c2: y ? COLOR[x[3]] : '#D4D4D4', spin: y ? 'rotate(45deg)' : 'none', say: (y ? 'Take out ' : 'Add ') + x[0], go: () => { if (!this.noClick) this.toggleDay(x[0]); }, edit: () => { if (!this.noClick) this.editDay(x[0]); }, editSay: 'Edit ' + x[0] });
    const mine = (a) => a.filter((x) => this.ownDay(x[0])).concat(a.filter((x) => !this.ownDay(x[0]))), past = (x, y) => ({ ...row(x, y), gap: '8px', c2: y ? COLOR[x[3]] : '#E4E4E4', go: () => this.startPast(x) });
    const full = 'Save ' + n + ', ' + plural(k, 'exercise'), go = s.inWork ? 'Done' : !k ? 'Pick at least one' : !d ? 'Start with ' + plural(k, 'exercise') : !n ? 'Name it first' : this.wideAs(full, 24) < room - 20 ? full : 'Save ' + n;
    return {
      shSplit: s.sheet === 'split', splitOpen: () => this.openSplit(), splitDone: () => { if (s.up) this.goUp(); else this.closeSheet(); }, splits: s.sheet === 'split' ? mine(on).map((x) => row(x, true)).concat(mine(this.allDays().filter((x) => !names.includes(x[0]))).map((x) => row(x, false))) : [],
      shPast: s.sheet === 'past', pastRows: s.sheet === 'past' ? on.filter((x) => x[0] !== 'Cardio').map((x) => past(x, true)).concat(DAYS.filter((x) => /^Pu/.test(x[0]) && !names.includes(x[0])).map((x) => past(x, false))) : [],
      ownNew: () => { if (!this.noClick) this.newDay(); }, dayOn: !!d, dayOld: !!(d && d.was), dayN: d ? d.n : '', dayBad: !!d && !!s.guess, dayWipe: () => this.dropDay(), dayWipeT: d && d.sure ? 'Tap again to delete it' : 'Delete this day',
      daySet: (e) => this.setState({ dayEd: { ...this.state.dayEd, n: e.target.value.slice(0, DAY_NAME) }, guess: '' }), dayKeyed: (e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } },
      sheetGo: go, sheetGoFs: this.snug(go, room - 20) + 'px'
    };
  }
}
