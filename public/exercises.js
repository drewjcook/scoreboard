/* The list of exercises: today's, the ones to pick from, and your own.
     app/main.custom   [{ n: 'Cable squeeze', t: 'Cable sque', m: 'chest', kind: 'load', w: 20, r: 10 }], the same as LIBRARY in data.js
     app/main.notes    [{ n: 'Squat', t: 'Feet high, seat on 4' }], one line for an exercise, shown under its name every time
     app/main.fine     [{ n: 'Cable pushdown' }], the ones whose weight goes by 2.5 lb instead of 5 */
const KINDS = [['load', 'Weight'], ['body', 'Body weight'], ['time', 'Time']];
const FIRST_TIME = { load: { w: 20, r: 10 }, body: { w: 0, r: 8 }, time: { w: 0, r: 45 } };   // what the first set starts from

class Exercises extends Camera {
  // today's list: from the open workout, or one being put together
  list() { return this.state.inWork ? this.EX : (this.build || []); }
  setsOf(i) { return this.state.inWork ? (this.state.log[i] || []).length : 0; }
  addEx(n) {
    const x = this.exOf(this.known(n), this.work ? this.work.date : this.now, this.work && this.work.id);
    if (this.state.inWork) { this.EX = this.EX.concat(x); this.bests(); this.listDirty = true; this.added = this.EX.length - 1; } else this.build = (this.build || []).concat(x);
    this.setState({});
  }
  arrange(order) {   // order lists the old positions in their new sequence; anything missing is removed
    if (!this.state.inWork) { this.build = order.map((i) => this.build[i]); this.setState({}); return; }
    this.EX = order.map((i) => this.EX[i]); this.bests(); this.listDirty = true; this.added = undefined;
    const ex = Math.max(0, order.indexOf(this.state.ex));
    this.place('at', ex);
    this.setState((s) => { const log = {}; order.forEach((o, i) => { if (s.log[o]) log[i] = s.log[o]; }); return { log, ex, ...(order.indexOf(s.ex) < 0 ? this.fresh(ex, log[ex] || []) : {}) }; });
  }
  orderG() {
    return {
      ok: (e) => !!e.target.closest('[data-grip]'),
      start: (axis, g) => { const el = g.tgt.closest('[data-ex]'); this.dragRow = { el, i: +el.dataset.ex, y: 0, base: 0 }; el.style.zIndex = 2; el.style.background = '#eee'; },
      move: (g) => {
        const d = this.dragRow, n = this.list().length, want = Math.min(n - 1, Math.max(0, Math.round(d.i + (g.dy - d.base) / 48)));
        d.y = g.dy - d.base;
        if (want !== d.i) { const o = this.list().map((_, k) => k); o.splice(want, 0, o.splice(d.i, 1)[0]); d.base += (want - d.i) * 48; d.y = g.dy - d.base; d.i = want; this.arrange(o); }
        this.drawSheet();
      },
      end: () => { const el = this.dragRow.el; this.dragRow = null; el.style.zIndex = ''; el.style.background = ''; const y = el.style.transform; el.style.transform = ''; this.move(el, [{ transform: y }, { transform: 'none' }], { duration: 160 }); }
    };
  }
  // ----------------- a note on an exercise, typed right where it shows
  cueOf(n) { const x = (Store.data.app.notes || []).find((q) => q.n === n); return x ? x.t : ''; }
  openCue() {   // the box is opened by hand first: an iPhone only brings up the keyboard for something it can see, in the same moment as the tap
    const n = this.EX[this.state.ex].n, b = this.$('cueBox'), i = this.$('cue');
    if (this.noClick || !i) return;
    b.style.height = '44px'; i.style.opacity = 1; i.value = this.cueOf(n); i.focus(); i.setSelectionRange(i.value.length, i.value.length);
    this.setState({ cue: { n, t: i.value } }); this.later(() => this.seeSet(), 30);
  }
  keepCue() {
    const c = this.state.cue, t = c && c.t.replace(/\s+/g, ' ').trim();
    if (!c) return;
    if (t !== this.cueOf(c.n)) { const L = (Store.data.app.notes || []).filter((x) => x.n !== c.n).concat(t ? { n: c.n, t } : []); Store.setApp({ notes: L.length ? L : undefined }); this.changed(); }
    this.setState({ cue: null }); this.later(() => this.seeSet(), 30);
  }
  seeSet() { if (this.state.inWork && this.$('list')) this.follow(Math.max(0, this.board().rows.findIndex((x) => x.on))); }   // the list just moved: keep the set you're on in view
  cueVals(n) {
    const c = this.state.cue, t = this.cueOf(n), on = !!c;
    return { cueT: t, cueOn: !!t && !on, cueNone: !t && !on, cueH: on ? '44px' : t ? 'auto' : '0px', cueI: on ? 1 : 0, cueP: on ? 'auto' : 'none', cueV: on ? c.t : '', cueSay: 'Note for ' + n, cueGo: () => this.openCue(), cueType: (e) => this.setState({ cue: { n: c ? c.n : n, t: e.target.value.slice(0, 60) } }), cueKey: (e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } }, cueKeep: () => this.keepCue() };
  }
  // ----------------- how far one step of the weight goes. Some machines go by 2.5, and everything else would take twice as long to scroll
  stepOf(n) { return (Store.data.app.fine || []).some((x) => x.n === n) ? 2.5 : 5; }
  flipStep() {
    const n = this.EX[this.state.ex].n, L = (Store.data.app.fine || []).filter((x) => x.n !== n).concat(this.stepOf(n) < 5 ? [] : { n });
    this.stopRoll(); Store.setApp({ fine: L.length ? L : undefined });
    this.after = () => { this.rise('wMinus', 0); this.rise('wPlus', 40); };
    this.changed(); this.setState({});
  }
  // ----------------- your own exercises: add one, rename it, move it to another muscle, or take it off the list
  yours(n) { return (Store.data.app.custom || []).find((x) => x.n === n); }
  called(n) { const t = n.toLowerCase(); return LIBRARY.concat(Store.data.app.custom || []).find((x) => x.n.toLowerCase() === t); }
  newEx() {
    const n = this.state.fresh.trim().slice(0, 30), had = n && this.called(n);
    if (!n) return;
    if (!had) { const kind = this.state.freshK; Store.setApp({ custom: (Store.data.app.custom || []).concat({ n, t: n.slice(0, 10), m: this.state.muscle, kind, ...FIRST_TIME[kind] }) }); this.changed(); }
    this.setState({ fresh: '', freshK: 'load' });
    if (!this.list().some((x) => x.n === (had || { n }).n)) this.addEx((had || { n }).n);
  }
  logged(n) { return this.works().some((w) => w.ex.some((x) => x.n === n && x.sets.length)) || (this.state.inWork && this.EX.some((x, i) => x.n === n && this.setsOf(i))); }
  editOwn(n) { const x = this.yours(n); if (x && !this.noClick) this.setState({ sheet: 'own', own: { was: n, n, m: x.m, kind: x.kind, fixed: this.logged(n) }, guess: '' }); }
  // a new name goes on every workout it's in, so its line on Trends carries on
  saveOwn() {
    const o = this.state.own, x = this.yours(o.was), n = o.n.trim().slice(0, 30), other = n && this.called(n);
    if (!n) { this.setState({ guess: 'Give it a name first.' }); return; }
    if (other && other.n !== o.was) { this.setState({ guess: 'You already have one called ' + other.n + '.' }); return; }
    const how = o.fixed || o.kind === x.kind ? {} : { kind: o.kind, ...FIRST_TIME[o.kind] }, next = { ...x, n, t: n === o.was ? x.t : n.slice(0, 10), m: o.m, ...how }, as = (e) => (e.n === o.was ? { ...e, n, t: next.t, m: next.m, kind: next.kind } : e), has = (a) => a.some((e) => e.n === o.was);
    const jot = n !== o.was && Store.data.app.notes, fine = n !== o.was && this.stepOf(o.was) < 5 && Store.data.app.fine, plan = Store.data.app.ownDays;
    Store.setApp({ custom: Store.data.app.custom.map((e) => (e.n === o.was ? next : e)), ...(jot && this.cueOf(o.was) ? { notes: jot.map((x) => (x.n === o.was ? { ...x, n } : x)) } : {}), ...(fine ? { fine: fine.map((x) => (x.n === o.was ? { ...x, n } : x)) } : {}), ...(plan && plan.some((d) => has(d.ex)) ? { ownDays: plan.map((d) => (has(d.ex) ? { ...d, ex: d.ex.map(as) } : d)) } : {}) });
    Object.values(Store.data.works).forEach((w) => { if (has(w.ex)) Store.setWork({ ...w, ex: w.ex.map(as) }); });
    if (this.work && this.work.ex) this.work = { ...this.work, ex: this.work.ex.map(as) };
    if (this.build) this.build = this.build.map(as);
    if (this.draft) this.draft.ex = this.draft.ex.map(as);
    this.changed();
    if (this.state.inWork && has(this.EX)) { const cur = this.EX[this.state.ex].n === o.was; this.EX = this.EX.map((e) => (e.n === o.was ? { ...as(e), ...how } : e)); this.bests(); this.listDirty = true; if (cur && how.kind) this.setState({ w: how.w, r: how.r }); }
    this.setState({ sheet: 'ex', own: null, guess: '', muscle: o.m, ...(this.state.lift === o.was ? { lift: n } : {}) });
  }
  dropOwn() { const o = this.state.own; Store.setApp({ custom: (Store.data.app.custom || []).filter((x) => x.n !== o.was) }); this.changed(); this.setState({ sheet: 'ex', own: null, guess: '' }); }   // workouts that have it keep it
  ownVals() {
    const s = this.state, o = s.own || { n: '', m: 'chest', kind: 'load', fixed: true }, kinds = (at, set) => KINDS.map(([k, t]) => ({ n: t, on: at === k, bg: at === k ? '#000' : '#E4E4E4', fg: at === k ? '#fff' : '#000', go: () => set(k) })), put = (more) => this.setState({ own: { ...this.state.own, ...more }, guess: '' });
    return {
      freshOn: !!s.fresh.trim(), freshKinds: kinds(s.freshK, (freshK) => this.setState({ freshK })),
      shOwn: s.sheet === 'own', ownN: o.n, ownSet: (e) => put({ n: e.target.value.slice(0, 30) }), ownKey: (e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } }, ownKinds: kinds(o.kind, (kind) => put({ kind })), ownFree: !o.fixed,
      ownMuscles: Object.keys(MUSCLE).map((k) => ({ n: MUSCLE[k], on: k === o.m, c: k === o.m ? COLOR[k] : '#E4E4E4', go: () => put({ m: k }) })), ownSave: () => this.saveOwn(), ownDrop: () => this.dropOwn()
    };
  }
  sheetDone() {
    if (this.state.inWork) { const go = this.added; this.added = undefined; this.closeSheet(() => { if (go !== undefined && go < this.EX.length) this.go(go); }); return; }
    const names = (this.build || []).map((x) => x.n);
    if (!names.length) return this.closeSheet();
    this.build = [];
    this.closeSheet(() => this.begin('Mixed day', { t: this.H, b: this.H, l: 0, r: this.W }, 'Mixed day', '58px', this.H, 1, 0, names, null, this.state.pastDay || this.now));
  }
}
