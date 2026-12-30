/* Say it: the microphone on Lift. The iPhone keyboard's own microphone does the listening, Claude turns the words into
   lines, and nothing is logged until they've been checked. Everything goes on the day that was open, unless they named another.
     state.talk   { step: 'say', 'look' or 'check', day, rows, text: the words the rows came from, off: names of lines taken out, open: the line being fixed, box: the number being typed }
     a row        { id, day, do: 'lift', n, t, m, kind, fresh, sets: [{ w, r, as: '', 'warm' or 'drop' }] }, { id, day, do: 'cardio', k, min, d } or { id, day, do: 'food', m, q, saved, web }
   A number they didn't say is null. It shows as a gray box to fill in, and a line with one isn't logged.
   The box for the words is always on the page, because an iPhone only opens its keyboard for a box that's there when the microphone is tapped */
const TALK_BAR = 66, LATE = 350;   // the height of the button at the bottom; how long the keyboard gets to put in the last words it heard
const reads = (v, lo, hi, dec = 1) => (typeof v === 'number' && v >= lo && v <= hi ? Math.round(v * dec) / dec : null);
const clip = (t, n) => String(t || '').replace(/\s+/g, ' ').trim().slice(0, n).trim();

class Say extends Checkin {
  talkOpen(day) {
    const p = this.$('talk'), t = this.$('talkIn');
    if (this.noClick || this.state.talk || this.state.sheet || this.state.grow) return;
    this.dropUndo(); this.talkAt = null; this.sp('talkUp').done = null; this.place('talkUp', 0);
    p.style.visibility = 'visible'; this.$('talkSay').style.visibility = 'inherit'; t.value = ''; this.talkRoom(this.keysUp()); t.focus();
    this.after = () => { const at = 'px at ' + (this.W - 118) + 'px 37px)'; this.move(p, [{ clipPath: 'circle(0' + at }, { clipPath: 'circle(1000' + at }], { duration: 380, easing: 'cubic-bezier(.45,.05,.45,1)' }); };
    this.setState({ talk: { step: 'say', day, rows: [], text: '', off: [], left: '', plan: '', err: '', bad: '', open: null, box: null } });
    // no key, no answer: better to hear that before saying it all
    Net.get('hello').then((acct) => { this.setState({ acct }); if (!acct.key && !acct.lent) this.talkSet({ err: acct.guest ? 'This needs a Claude key. Add your own, or ask the friend who invited you to share theirs.' : 'This needs a Claude key.', bad: 'nokey' }); }, () => {});
  }
  talkSet(more) { if (this.state.talk) this.setState({ talk: { ...this.state.talk, ...more } }); }
  talkClose() {
    const p = this.$('talk'), end = () => { p.style.visibility = 'hidden'; p.style.pointerEvents = ''; this.$('talkIn').value = ''; this.setState({ talk: null }); };
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    this.talkAt = null; p.style.pointerEvents = 'none';   // a second tap on Log on its way out would log it twice
    const a = this.move(p, [{ clipPath: 'inset(0 0 0% 0)' }, { clipPath: 'inset(0 0 100% 0)' }], { duration: 300, easing: 'cubic-bezier(.6,0,.3,1)', fill: 'both' }); if (a) a.onfinish = () => { end(); a.cancel(); }; else end();
  }

  // ----------------- what's typed or spoken, and the keyboard under it. Until the keyboard says how tall it is, the box stays in the top half, where none reaches
  keysUp() { return window.matchMedia('(pointer: coarse)').matches ? Math.round(this.H / 2) : this.m.foot; }
  talkRoom(under) { ['talkSay', 'talkList'].forEach((n) => { const e = this.$(n); if (e) e.style.bottom = Math.max(this.m.foot, under) + TALK_BAR + 'px'; }); }
  talkLift() {
    const e = document.activeElement, v = window.visualViewport, page = this.el.getBoundingClientRect(), hid = v && e && this.$('talk').contains(e) && /^(INPUT|TEXTAREA)$/.test(e.tagName) ? (page.bottom - v.offsetTop - v.height) / this.k : 0, up = hid > 80 ? hid : 0;
    this.talkRoom(up); this.to('talkUp', Math.max(0, up - this.m.foot), { k: 340, c: 34 });
  }
  talkIn() { this.later(() => this.talkLift(), 900); }
  talkOut() { this.later(() => { if (this.state.talk) this.talkLift(); }, 60); }
  drawTalk() { const b = this.$('talkBar'); if (b) b.style.transform = 'translateY(' + -this.sp('talkUp', 0).x.toFixed(1) + 'px)'; }
  talkGo() {
    const t = this.state.talk, box = this.$('talkIn');
    if (!t || t.step !== 'say') return;
    if (t.bad) { this.talkSet({ err: '', bad: '' }); this.openSet(); return; }
    if (!box.value.trim()) { box.focus(); this.shake(box); return; }
    const me = this.talkAt = {}; box.blur(); this.talkSet({ step: 'look', err: '' }); this.later(() => this.talkAsk(me), LATE);
  }
  async talkAsk(me) {
    const on = () => this.talkAt === me && !!this.state.talk && this.state.talk.step === 'look', t = this.state.talk, text = clip(this.$('talkIn').value, 1500);
    if (!on()) return;
    if (t.rows.length && text === t.text) { this.talkShow({}); return; }   // nothing was added after all
    let got = null, bad = null;
    try { got = (await Net.post('say', this.talkWords(t, text))).got; } catch (e) { bad = e; }
    if (!on()) return;
    const next = bad ? null : this.talkTake(got);
    if (!next || !next.rows.length) { this.talkSet({ step: 'say', err: bad ? bad.say : got && got.workout ? 'Say which exercises, with the weight and reps.' : 'No workout, cardio or food in that. Say it another way.', bad: bad && ['nokey', 'key', 'credit'].includes(bad.code) ? bad.code : '' }); return; }
    this.talkShow({ ...next, text });
  }
  talkShow(more) {
    this.after = () => { const l = this.$('talkList'); if (l) l.scrollTop = 0; this.talkLift(); [...this.el.querySelectorAll('[data-said]')].slice(0, 12).forEach((e, i) => this.move(e, [{ transform: 'perspective(500px) rotateX(-92deg)' }, { transform: 'perspective(500px) rotateX(0deg)' }], { duration: 240, delay: i * 45, easing: 'cubic-bezier(.3,1.4,.5,1)' })); };
    this.talkSet({ step: 'check', err: '', open: null, box: null, ...more });
  }
  talkMore() {   // back to the words, with room to carry on
    const t = this.$('talkIn'), v = t.value.trim();
    this.talkAt = null; this.$('talkSay').style.visibility = 'inherit'; t.value = v && v + ' '; this.talkRoom(this.keysUp()); t.focus(); t.setSelectionRange(t.value.length, t.value.length); t.scrollTop = t.scrollHeight;
    this.talkSet({ step: 'say', rows: this.talkNow(), open: null, box: null });
  }

  // ----------------- what Claude is told: the names already in the log, so it uses those, and what it said before
  talkWords(t, text) {
    const one = (m) => [m.n, [m.sv, m.g && !/\d ?(g|ml)\b/i.test(m.sv || '') ? comma(m.g) + (m.ml ? ' ml' : ' g') : ''].filter(Boolean).join(', ')], foods = this.menu(); this.menuAt = null;
    return {
      parts: true, text, day: t.day, now: this.now, lifts: (Store.data.app.custom || []).concat(LIBRARY).map((x) => x.n), moves: this.moveNames().map((k) => [k, this.unit(k) ? this.unit(k).many : '']), foods: foods.slice(0, 100).map(one), plans: this.allDays().map((d) => d[0]).filter((n) => n !== 'Cardio'),
      ...(t.rows.length ? { was: t.rows.map((r) => ({ id: r.id, do: r.do, ...(r.do === 'lift' ? { name: r.n, sets: r.sets.map((s) => ({ lb: s.w, [r.kind === 'time' ? 'seconds' : 'reps']: s.r, as: s.as })) } : r.do === 'cardio' ? { name: r.k, minutes: r.min, distance: r.d || null } : { name: r.m.n, count: r.q }) })) } : {}), off: t.off
    };
  }
  talkTake(got) {
    const t = this.state.talk, L = got && Array.isArray(got.items) ? got.items : [], lost = [], old = new Map(t.rows.map((r) => [r.id, r]));
    const rows = L.slice(0, 40).map((x) => {
      const was = x && old.get(x.id); if (was) old.delete(x.id);
      if (was && !x.do) return was;   // unchanged, with anything fixed by hand
      const r = x && this.talkRow(x); if (!r && x && (x.name || x.saved)) lost.push(clip(x.name || x.saved, 30)); return r && { ...r, id: was ? was.id : this.talkN = (this.talkN || 0) + 1 };
    }).filter(Boolean);
    return { rows, left: [clip(got && got.left, 120)].concat(lost).filter(Boolean).join(', '), plan: this.allDays().some((d) => d[0] === (got || {}).workout && d[0] !== 'Cardio') ? got.workout : '' };
  }
  // one line, kept only if it makes sense. Anything that doesn't is asked for, like something they never said
  talkRow(x) {
    const day = /^\d{4}-\d\d-\d\d$/.test(x.day) && x.day <= this.now && x.day >= this.ago(60) ? x.day : this.state.talk.day;
    if (x.do === 'lift') {
      const n = clip(x.name, 30), k = n && this.called(n), m = k ? k.m : x.muscle, kind = k ? k.kind : FIRST_TIME[x.kind] ? x.kind : 'load', sets = (Array.isArray(x.sets) && x.sets.length ? x.sets : [{}]).slice(0, 30);
      if (!n || !MUSCLE[m]) return null;
      return { day, do: 'lift', n: k ? k.n : n, t: k ? k.t : n.slice(0, 10), m, kind, fresh: !k, sets: sets.map((s, i) => ({ w: kind === 'time' ? 0 : kind === 'body' ? reads(s.lb, 0, 995, 10) || 0 : reads(s.lb, 0, 995, 10), r: kind === 'time' ? reads(s.seconds, 1, 600) : reads(s.reps, 1, 99), as: s.as === 'warm' || (s.as === 'drop' && i) ? s.as : '' })) };
    }
    if (x.do === 'cardio') {
      const n = clip(x.name, 16), k = this.moveNames().find((q) => q.toLowerCase() === n.toLowerCase()) || n, u = this.unit(k);
      return k ? { day, do: 'cardio', k, min: reads(x.minutes, 1, 600), d: u ? reads(x.distance, 0, u.max, u.dec ? 10 : 1) || 0 : 0 } : null;
    }
    if (x.do !== 'food') return null;
    // one they've had before keeps the numbers it has
    const all = this.meals(), key = gist(clip(x.saved, 60)).join(' '), had = x.saved && (all.find((m) => m.n === x.saved) || (key && all.find((m) => gist(m.n).join(' ') === key))), q = reads(x.count, 0.01, 99, 100);
    if (had) return { day, do: 'food', m: had, q: q || this.usual(had), saved: true };
    const m = this.checked(x); if (!m || !m.n) return null;
    m.n = m.n.slice(0, 30); const tw = this.twin(m);
    return tw ? { day, do: 'food', m: tw.m, q: tidyQ((q || 1) * tw.k), saved: true } : { day, do: 'food', m, q: q || 1, saved: false, web: /^[\w.-]{3,60}$/.test(x.source || '') ? x.source.replace(/^www\./, '') : '' };
  }

  // ----------------- fixing a line. box: { id, i: which set, or -1 for all of the missing ones, f, t }. What's being typed counts at once
  talkNow() { const { rows, box } = this.state.talk; return box ? rows.map((r) => (r.id === box.id ? this.talkPut(r, box) : r)) : rows; }
  talkPut(r, { i, f, t }) {
    const v = t === '' ? NaN : +t, u = r.do === 'cardio' && this.unit(r.k);
    if (r.do === 'food') return v > 0 && v <= 99 ? { ...r, q: Math.round(v * 100) / 100 } : r;
    if (r.do === 'cardio') return { ...r, [f]: f === 'min' ? reads(v, 1, 600) : reads(v, 0, u ? u.max : 0, u && u.dec ? 10 : 1) || 0 };
    const n = f === 'w' ? reads(v, 0, 995, 10) : reads(v, 1, r.kind === 'time' ? 600 : 99);
    return { ...r, sets: r.sets.map((s, j) => (i === j || (i < 0 && s[f] === null) ? { ...s, [f]: n === null && f === 'w' && r.kind === 'body' ? 0 : n } : s)) };
  }
  talkKeep() { const t = this.state.talk; if (t && t.box) this.talkSet({ rows: this.talkNow(), box: null }); }
  talkCut(id, i) {   // a whole line, or one of its sets
    const t = this.state.talk, r = t.rows.find((x) => x.id === id), rows = this.talkNow();
    if (this.noClick || !r) return;
    if (i === undefined) this.talkSet({ rows: rows.filter((x) => x.id !== id), open: null, box: null, off: t.off.concat(r.n || r.k || r.m.n) });
    else this.talkSet({ box: null, rows: rows.map((x) => (x.id === id ? { ...x, sets: x.sets.filter((_, j) => j !== i).map((s, j) => (j ? s : { ...s, as: s.as === 'drop' ? '' : s.as })) } : x)) });
  }
  talkHole(r) { return r.do === 'lift' ? r.sets.some((s) => s.w === null || s.r === null) : r.do === 'cardio' ? !r.min : false; }
  // a number near the bottom would be under the keyboard, so its line moves up before it opens
  talkNear(e) {
    const i = e.target, l = this.$('talkList'), y = this.box(i).y, up = y - 120;
    if (document.activeElement === i || !window.matchMedia('(pointer: coarse)').matches || y < this.H / 2 - 60) return;
    e.preventDefault(); this.$('talkEnd').style.height = this.H + 'px'; l.scrollTop += up; i.focus(); if (i.select) i.select();
  }

  // ----------------- logging it, and taking it back
  sumOfTalk(rows) {
    const min = rows.reduce((a, r) => a + (r.min || 0), 0), sets = rows.flatMap((r) => (r.sets || []).filter((s) => s.as !== 'drop')), work = sets.filter((s) => !s.as).length, foods = rows.filter((r) => r.do === 'food').length;
    return [min && this.hours(min), work ? plural(work, 'set') : sets.length && plural(sets.length, 'warm-up'), foods && plural(foods, 'food')].filter(Boolean).join(', ');
  }
  talkLog() {
    const t = this.state.talk, rows = this.talkNow().filter((r) => !this.talkHole(r)), back = [], days = [...new Set(rows.map((r) => r.day))], to = this.talkDay(rows, t.day);
    if (!rows.length || this.noClick || this.$('talk').style.pointerEvents === 'none') return;
    days.forEach((day) => {
      const of = (k) => rows.filter((r) => r.day === day && r.do === k), lifts = of('lift'), cardio = of('cardio');
      if (lifts.length) this.talkLift1(day, lifts, t.plan, back);
      if (cardio.length) { const add = cardio.map((r, i) => ({ id: Date.now().toString(36) + (i || ''), k: r.k, min: r.min, ...(r.d ? { d: r.d } : {}) })); this.putMoves(day, this.moves(day).concat(add)); back.push(() => this.putMoves(day, this.moves(day).filter((m) => !add.some((a) => a.id === m.id)))); }
      of('food').forEach((r) => this.talkEat(day, r, back));
    });
    this.takeBack = back.reverse(); this.changed(); this.menuAt = null; this.sort();   // the list of days is out of sight, so it can be put in its new order
    const ago = Stats.num(this.now) - Stats.num(to); if (ago !== this.state.back) { Object.assign(this.sp('day'), { x: -ago, t: -ago, v: 0, on: false }); this.setState({ back: ago, near: ago }); }
    this.setState({ undo: { day: to, t: this.sumOfTalk(rows) } }); clearTimeout(this.undoT); this.undoT = setTimeout(() => this.dropUndo(), 15000);
    this.talkClose();
  }
  // into the workout already finished that day, or a new one. It's over either way, so no rest timer
  talkLift1(day, lifts, plan, back) {
    const mine = lifts.filter((r) => r.fresh && !this.called(r.n)); if (mine.length) { const add = mine.filter((r, i) => mine.findIndex((q) => q.n.toLowerCase() === r.n.toLowerCase()) === i); Store.setApp({ custom: (Store.data.app.custom || []).concat(add.map((r) => ({ n: r.n, t: r.t, m: r.m, kind: r.kind, ...FIRST_TIME[r.kind] }))) }); this.changed(); back.push(() => Store.setApp({ custom: (Store.data.app.custom || []).filter((x) => !add.some((r) => r.n === x.n)) })); }
    const old = this.works().find((w) => w.date === day && w.done), now = Date.now(), ex = old ? old.ex.map((x) => ({ ...x })) : [];
    lifts.forEach((r) => {
      const n = (this.called(r.n) || r).n, sets = []; r.sets.forEach((s) => { if (s.as === 'drop' && sets.length) sets[sets.length - 1].d.push({ w: s.w, r: s.r }); else sets.push({ w: s.w, r: s.r, l: null, warm: s.as === 'warm', d: [] }); });
      const at = ex.find((x) => x.n === n); if (at) at.sets = at.sets.concat(sets); else ex.push({ n, t: r.t, m: r.m, kind: r.kind, sets });
    });
    const w = old ? { ...old, ex, upd: now } : { id: day + '-' + now.toString(36), date: day, name: plan || MIXED, start: now, end: now, upd: now, done: true, rest: null, ex };
    Store.setWork(w); this.changed();
    back.push(() => { const is = Store.data.works[w.id]; if (is && is.upd === now) { if (old) Store.setWork(old); else Store.dropWork(w.id); } });
  }
  talkEat(day, r, back) {
    const all = Store.data.app.meals || [], was = all.find((m) => m.n === r.m.n), tw = r.saved ? null : this.twin(r.m), n = r.saved ? r.m.n : tw ? tw.m.n : this.freeName(r.m.n), q = tidyQ(r.saved || !tw ? r.q : r.q * tw.k), m = r.saved || tw ? this.meals().find((x) => x.n === n) || r.m : { ...bite({ ...r.m, n }), ...keepExtra(r.m) }, la = ['s', q];
    Store.setApp({ meals: r.saved || tw ? all.map((x) => (x.n === n ? { ...x, la } : x)) : [{ ...m, la }].concat(all) });
    const eat = Store.day(day).eat || [], had = eat.find((e) => e.n === n), now = had ? tidyQ(Math.min(99, had.q + q)) : q;
    Store.setDay(day, { eat: had ? eat.map((e) => (e.n === n ? { ...e, q: now } : e)) : eat.concat({ ...bite(m), ...this.stamp(day), q }) }); this.changed();
    back.push(() => {
      const L = (Store.day(day).eat || []).map((e) => (e.n === n ? { ...e, q: tidyQ(e.q - (now - (had ? had.q : 0))) } : e)).filter((e) => e.q > 0.001); Store.setDay(day, { eat: L.length ? L : undefined });
      Store.setApp({ meals: (Store.data.app.meals || []).filter((x) => r.saved || tw || x.n !== n).map((x) => (was && x.n === was.n && x.n === n ? { ...x, la: was.la } : x)) });
    });
  }
  talkDay(rows, day) { const d = [...new Set(rows.map((r) => r.day))]; return d.length === 1 ? d[0] : day; }   // the day at the top
  undoTalk() {
    if (this.noClick || !this.takeBack) return;
    const back = this.takeBack; this.dropUndo(); back.forEach((f) => { f(); this.changed(); });
    this.menuAt = null; this.DAY().forEach((_, i) => this.to('b' + i, this.heft(i), { k: 90, c: 15 })); this.setState({});
  }
  dropUndo() { clearTimeout(this.undoT); this.takeBack = null; if (this.state.undo) this.setState({ undo: null }); }

  // ----------------- what the page needs
  // the top of a day on Lift: the date as big as fits beside the microphone, and Undo right after logging
  sayHead(key, date) {
    const u = this.state.undo, on = !!u && u.day === key && !this.state.talk;
    return { dateF: Math.min(36, Math.floor((this.W - 158) / this.wideAs(date, 1))) + 'px', mic: () => this.talkOpen(key), undoOn: on, undoT: on ? 'Logged ' + u.t : '', undoGo: () => this.undoTalk() };
  }
  today() { const f = this.figures(this.now, 0); return { ...f, noteL: (this.state.newer && !this.barOn()) || f.undoOn ? '' : Store.note(), noteR: f.undoOn ? '' : 'Days rested' }; }
  talkShown(r) {
    const t = this.state.talk, on = t.open === r.id, b = t.box, show = (v) => String(Math.round(v * 100) / 100), mine = (i, f) => !!b && b.id === r.id && b.i === i && b.f === f, to = this.talkDay(t.rows, t.day), when = r.day === to ? '' : words(r.day, { weekday: 'short', month: 'short', day: 'numeric' });
    const box = (i, f, v, say, more) => ({ key: r.id + f + (i < 0 ? '' : i), v: mine(i, f) ? b.t : v === null ? '' : show(v), bg: (mine(i, f) ? b.t : v !== null) ? '#fff' : '#8A8A8A', ph: '?', say, mode: f === 'w' || f === 'd' || f === 'q' ? 'decimal' : 'numeric', w: '58px', u: '', in: (e) => { const el = e.target; this.talkIn(); if (!mine(i, f)) this.setState({ talk: { ...this.state.talk, rows: this.talkNow(), box: { id: r.id, i, f, t: el.value } } }, () => { if (document.activeElement === el) el.select(); }); }, set: (e) => this.talkSet({ box: { id: r.id, i, f, t: e.target.value.replace(',', '.').replace(/[^0-9.]/g, '').slice(0, 6) } }), ...more });
    const wt = (s) => (r.kind === 'body' ? (s.w ? '+' + show(s.w) : 'BW') : show(s.w)), rep = (s) => (r.kind === 'time' ? Math.floor(s.r / 60) + ':' + String(s.r % 60).padStart(2, '0') : s.r), row = { id: r.id, on, c: '#fff', bits: [], holes: [], sets: [], cut: () => this.talkCut(r.id), open: () => { if (!this.noClick) this.setState({ talk: { ...this.state.talk, rows: this.talkNow(), box: null, open: on ? null : r.id } }); } };
    let n, info = [when], v = '';
    if (r.do === 'lift') {
      const full = r.sets.filter((s) => s.w !== null && s.r !== null), miss = r.sets.filter((s) => s.w === null || s.r === null), W = miss.some((s) => s.w === null), R = miss.some((s) => s.r === null), many = full.filter((s) => !s.as).length, warm = full.filter((s) => s.as === 'warm').length, tm = r.kind === 'time', G = [];
      full.forEach((s) => { const g = G[G.length - 1]; if (g && g.w === s.w && g.as === s.as && s.as !== 'drop') g.r.push(rep(s)); else G.push({ w: s.w, as: s.as, t: (s.as === 'warm' ? 'W ' : s.as === 'drop' ? 'Drop ' : '') + (tm ? '' : wt(s) + ' \u00d7 '), r: [rep(s)] }); });
      n = r.n; row.c = COLOR[r.m]; row.bits = G.map((g) => ({ t: g.t + g.r.join(', ') })); if (r.fresh) info.push('New exercise');
      if (miss.length) row.holes = [{ pre: W || tm ? '' : [...new Set(miss.map(wt))].join(', ') + ' \u00d7', ...(W ? box(-1, 'w', null, 'Weight for ' + n, { ph: 'Weight?', w: '86px' }) : box(-1, 'r', null, (tm ? 'Seconds for ' : 'Reps for ') + n, { ph: tm ? 'Seconds?' : 'Reps?', w: tm ? '100px' : '68px' })), post: W ? '\u00d7' + (R ? '' : ' ' + miss.map(rep).join(', ')) : '' }].concat(W && R ? [{ pre: '', ...box(-1, 'r', null, 'Reps for ' + n, { ph: 'Reps?', w: '68px' }), post: '' }] : []);
      if (miss.length > 1 || (many && !miss.length)) info.push(plural(miss.length ? r.sets.filter((s) => !s.as).length : many, 'set')); if (warm) info.push(plural(warm, 'warm-up'));
      row.sets = r.sets.map((s, i) => ({ id: i, tag: s.as === 'warm' ? 'W' : s.as === 'drop' ? 'Drop' : String(r.sets.slice(0, i + 1).filter((q) => !q.as).length), boxes: (tm ? [] : [box(i, 'w', s.w, 'Weight, set ' + (i + 1), { u: (r.kind === 'body' ? 'lb added' : 'lb') + ' \u00d7', w: '66px' })]).concat(box(i, 'r', s.r, (tm ? 'Seconds' : 'Reps') + ', set ' + (i + 1), { u: tm ? 'seconds' : s.r === 1 ? 'rep' : 'reps' })), x: r.sets.length > 1, cut: () => this.talkCut(r.id, i), cutSay: 'Remove set ' + (i + 1) }));
    } else if (r.do === 'cardio') {
      const u = this.unit(r.k); n = r.k; row.c = COLOR.cardio; if (r.min) row.bits = [{ t: this.short({ k: r.k, min: r.min, d: r.d }) }]; else row.holes = [{ pre: '', ...box(-1, 'min', null, 'Minutes of ' + n, { ph: 'Minutes?', w: '94px' }), post: r.d ? this.far(r.k, r.d) : '' }];
      row.sets = [{ id: 0, tag: '', boxes: [box(0, 'min', r.min, 'Minutes', { u: 'min' })].concat(u ? box(0, 'd', r.d || null, 'Distance in ' + u.many, { u: u.t, w: '78px' }) : []), x: false }];
    } else {
      const m = r.m, un = (q) => (m.un ? m.un[q === 1 ? 0 : 1] : q === 1 ? 'serving' : 'servings'), nums = this.lineOf(m, r.q).split(', '); n = m.n; [v] = nums; row.bits = [{ t: v }];
      info.push(r.saved ? '' : r.web ? 'From ' + r.web : 'Estimate', (r.saved && m.un) || r.q !== 1 ? show(r.q) + ' ' + un(r.q) : '', nums[1] || '');
      row.sets = [{ id: 0, tag: '', boxes: [box(0, 'q', r.q, 'How many', { u: un(r.q), w: '66px' })], x: false }];
    }
    const said = row.bits.map((x) => x.t).join(', ');
    return { ...row, n, bg: on ? '#262626' : 'transparent', info: info.filter(Boolean).join(', '), say: (on ? 'Close ' : 'Change ') + n + (said ? ', ' + said : ''), cutSay: 'Remove ' + n, shut: !on, hole: row.holes.length > 0 };
  }
  sayVals() {
    const s = this.state, t = s.talk, step = t ? t.step : '', check = step === 'check', now = check ? this.talkNow() : [], can = now.filter((r) => !this.talkHole(r)), go = can.length ? 'Log ' + this.sumOfTalk(can) : 'Nothing to log yet', date = t ? this.dated(check ? this.talkDay(t.rows, t.day) : t.day, 'long') : '', look = step === 'look', bar = check ? go : look ? 'Working it out' : t && t.bad ? 'Claude settings' : t && t.err ? 'Try again' : 'Done';
    return { tk: {
      v: t ? 'visible' : 'hidden', say: check ? 'hidden' : 'inherit', check, look, date, dateF: t ? Math.min(36, Math.floor((this.W - 130) / this.wideAs(date, 1))) + 'px' : '36px', dim: look ? 0.4 : 1, pe: look ? 'none' : 'auto', ink: this.H < 700 ? '31px' : '37px',
      topT: check ? 'Say more' : 'Cancel', top: () => { if (this.noClick) return; if (check) this.talkMore(); else this.talkClose(); }, quit: () => { if (!this.noClick) this.talkClose(); }, typed: () => { if (t && t.err && !t.bad) this.talkSet({ err: '' }); }, key: (e) => { if (e.key === 'Enter') { e.preventDefault(); this.talkGo(); } }, in: () => this.talkIn(), out: () => this.talkOut(), stay: (e) => e.preventDefault(),
      err: t ? t.err : '', left: check && t.left ? 'Not logged: ' + t.left : '', rows: check ? (t.box && t.box.i >= 0 ? now : t.rows).map((r) => this.talkShown(r)) : [], near: (e) => this.talkNear(e), done: () => { this.talkKeep(); this.talkOut(); this.$('talkEnd').style.height = '0px'; }, enter: (e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } },
      bar, barF: Math.min(33, Math.floor((this.W - 40) / this.wideAs(bar, 1))) + 'px', barBg: look || (check && !can.length) ? '#333' : '#FFE500', barFg: look || (check && !can.length) ? '#fff' : '#000', off: look || (check && !can.length), go: () => { if (check) this.talkLog(); else this.talkGo(); }, pad: TALK_BAR + this.m.foot + 'px', padB: this.m.foot + 'px'
    } };
  }
}
