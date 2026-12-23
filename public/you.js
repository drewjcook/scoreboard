/* About you: three short questions, asked once, and what the app does with the answers.
     app/main.you   { want: 'muscle', days: 4, work: 'sit' }, each only if it was answered. An old one may also have up, which nothing reads now
   Food targets are the app's own numbers until someone types theirs. Protein is app/main.goal, as it always was, and the rest are in
     app/main.target   { c: 2700, k: 300, f: 85 }, calories, carbs and all fat, each only if it was set
   The gray line on Food is for today only. It never says anything about a day that's over, or about going past a number. */
const ASK = [
  { k: 'want', n: 'Goal', q: 'What are\nyou after?', a: [['strong', 'Get stronger'], ['muscle', 'Build muscle'], ['fat', 'Lose fat'], ['well', 'Feel healthy'], ['all', 'All of it']] },
  { k: 'days', n: 'Days you lift', q: 'How many\ndays can\nyou lift?', a: [1, 2, 3, 4, 5, 6].map((n) => [n, String(n)]) },
  { k: 'work', n: 'Your day', q: 'What\u2019s your\nday like?', a: [['sit', 'Mostly sitting'], ['feet', 'On my feet'], ['hard', 'Hard work']] }
];
const WAY = { strong: 'hold', muscle: 'gain', fat: 'lose', well: 'hold', all: 'hold' };   // which way each goal usually means for body weight. All of it: muscle goes on and fat comes off while the scale stays put
const PROTEIN = { strong: 0.8, muscle: 0.8, fat: 0.9, well: 0.6, all: 0.8 };   // grams a day for each pound of body weight
const ROUGH = { sit: 13, feet: 14.5, hard: 16.5 };   // calories a day for each pound, until three weeks of food and weigh-ins show the real number
const THREE = ['Push', 'Pull', 'Legs'];
const FUEL = [['c', 'Calories', 1500, 9000], ['p', 'Protein', 40, 400], ['k', 'Carbs', 10, 900], ['f', 'Fat', 10, 400]];   // the lowest and highest each can be

class You extends Settings {
  you() { return Store.data.app.you || {}; }
  // asked once, as the app opens and nothing else is going on. It waits for the server, so a second phone doesn't ask again
  greet() {
    const s = this.state;
    if (this.greeted || !Store.ready()) return;
    this.greeted = true;
    if (!Store.data.app.you && !s.inWork && !s.grow && !s.sheet && !s.cam && !s.page && !s.back) this.openAsk(0);
  }
  openAsk(i, one) { this.setState({ quiz: { i, one: !!one } }, () => this.rise('quiz')); }
  askAt(i) {
    const q = this.state.quiz, way = i < q.i ? -60 : 60;
    this.setState({ quiz: { ...q, i, hot: undefined } }, () => this.move(this.$('quizIn'), [{ transform: 'translateX(' + way + 'px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 240, easing: 'cubic-bezier(.2,1.1,.3,1)' }));
  }
  shutAsk() {
    if (!Store.data.app.you) Store.setApp({ you: {} });   // seen, so it isn't asked again
    const el = this.$('quiz'), done = () => this.setState({ quiz: null }), a = el && this.move(el, [{ transform: 'none' }, { transform: 'translateY(100%)' }], { duration: 220, easing: 'cubic-bezier(.5,0,.8,.4)', fill: 'forwards' });
    if (a && a.finished) a.finished.then(done, done); else done();
  }
  reply(v) {   // v undefined: skipped, or cleared if it had an answer
    const q = this.state.quiz;
    if (!q || q.hot !== undefined) return;
    const k = ASK[q.i].k, was = this.you(), you = { ...was, [k]: v };
    if (v === undefined) delete you[k];
    Store.setApp({ you }); if (v !== undefined) this.settle(k, v, was); this.changed(); this.level();
    this.setState({ quiz: { ...q, hot: v === undefined ? null : v } });
    this.later(() => { if (!this.state.quiz) return; if (q.one || q.i === ASK.length - 1) this.shutAsk(); else this.askAt(q.i + 1); }, v === undefined ? 0 : 170);
  }
  // what an answer sets up. Anything someone picked for themselves is left alone
  settle(k, v, was) {
    const app = Store.data.app;
    if (k === 'want' && (!app.aim || WAY[v] !== 'hold' || app.aim === WAY[was.want])) Store.setApp({ aim: WAY[v] });
    const days = (n) => (n < 4 || n === 6 ? THREE : DAYS.slice(0, 4).map((d) => d[0]));
    if (k === 'days' && !this.finished().length && (!app.split || (was.days && app.split.join() === days(was.days).join()))) { Store.setApp({ split: days(v) }); this.changed(); this.sort(); }
  }

  // ----------------- today's line on Check-in
  pounds() { return this.memo('pounds', () => { for (let i = 0; i < 90; i++) { const d = Store.day(this.ago(i)); if (d.bw) return d.bw; } return null; }); }
  proteinFor() { const w = this.you().want, lb = this.pounds(); return w && lb ? Math.min(200, Math.max(60, Math.round(lb * PROTEIN[w] / 5) * 5)) : null; }   // until you set your own
  eatAbout() {
    const y = this.you(), aim = this.aim(), lb = this.pounds();
    if (!y.want || !aim || !lb) return null;
    const B = this.memo('burnMine', () => Stats.burn(Store.data.days, this.now)), burn = B ? B.cal : lb * (ROUGH[y.work] || 14) + 35 * (y.days || 0);
    const n = Math.round((burn + (aim === 'gain' ? 190 : aim === 'lose' ? -lb * 2.5 : 0)) / 50) * 50;   // losing: half a percent of body weight a week
    return n >= 1500 && n <= 5000 ? n : null;
  }
  // ----------------- food targets
  fuel() { const a = Store.data.app; return { ...a.target, p: a.goal }; }   // only the ones they set
  fuelSum() { const t = this.fuel(), n = t.p && t.k && t.f ? Math.round((t.p * 4 + t.k * 4 + t.f * 9) / 10) * 10 : 0; return n >= 1500 ? n : null; }   // calories from the other three
  calGoal() { return this.fuel().c || this.fuelSum(); }
  setFuel(k, v) {   // v undefined: back to the app's own
    const t = { ...Store.data.app.target, [k]: v }; if (v === undefined) delete t[k];
    Store.setApp(k === 'p' ? { goal: v } : { target: Object.keys(t).length ? t : undefined }); this.changed(); this.level();
  }
  openFuel() { this.openSheet('fuel', { up: '', fu: null, fuS: '' }); }
  fuelIn(k, box) { const v = this.fuel()[k]; this.setState({ fu: { k, t: v ? String(v) : '' }, fuS: '' }, () => { if (document.activeElement === box) box.setSelectionRange(0, 9); }); }
  fuelOut() {
    const q = this.state.fu; if (!q) return;
    const [, n, lo, hi] = FUEL.find((x) => x[0] === q.k), v = +q.t || 0, to = v ? Math.max(lo, Math.min(hi, v)) : undefined;
    if (to !== this.fuel()[q.k]) this.setFuel(q.k, to);
    this.setState({ fu: null, fuS: v && to !== v ? n + ' can\u2019t go ' + (v < lo ? 'below ' : 'above ') + comma(to) + (q.k === 'c' ? '.' : ' g.') : '' });
  }
  fuelVals() {
    const s = this.state, t = this.fuel(), any = !!(t.c || t.p || t.k || t.f), on = s.sheet === 'fuel', sum = this.fuelSum(), eat = on && !sum ? this.eatAbout() : null, p = on ? this.proteinFor() : null;
    const own = { c: sum || eat, p: p || 160 }, why = { c: sum ? 'From the other three' : eat ? 'Worked out for you' : 'No target', p: p ? 'Worked out for you' : 'Not set', k: 'No target', f: 'No target' };
    return {
      shFuel: on, fuelOpen: () => { if (!this.noClick) this.openFuel(); }, goalTap: () => { if (!this.dragged && !this.noClick) this.openFuel(); }, prefFuel: () => this.into(() => this.openFuel()), prefFuelT: any ? 'Yours' : this.you().want ? 'Worked out for you' : 'Not set',
      fuels: FUEL.map(([k, n]) => { const v = s.fu && s.fu.k === k ? s.fu.t : t[k] ? comma(t[k]) : ''; return { id: k, box: 'fuel-' + k, n, why: t[k] ? 'Yours' : why[k], v, ph: own[k] ? comma(own[k]) : 'None', g: k !== 'c' && !!(v || own[k]), gc: v ? '#000' : '#6A6A6A', pad: k !== 'c' && (v || own[k]) ? '29px' : '12px', in: (e) => this.fuelIn(k, e.target), set: (e) => { const x = e.target.value, d = x.replace(/\D/g, '').slice(0, 5); this.setState({ fu: { k, t: x && !d ? v.replace(/\D/g, '') : d } }); } }; }),
      fuelEnd: () => this.fuelOut(), fuelKey: (e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } }, fuelS: s.fuS || (sum && t.c ? 'Protein, carbs and fat add up to ' + comma(sum) + ' calories.' : '')
    };
  }
  foodLine() {
    const mine = this.calGoal(), want = this.you().want;
    if (this.state.cback || !(want || mine)) return '';
    const D = Store.day(this.now), had = Stats.cals(D) || 0, goal = mine || this.eatAbout(), cal = goal ? Math.round((goal - had) / 50) * 50 : 0, p = want || this.fuel().p ? Math.round((this.goal() - (Stats.prot(D) || 0)) / 5) * 5 : 0;
    const left = [cal >= 100 ? comma(cal) + ' calories' : '', p >= 5 ? p + ' g of protein' : ''].filter(Boolean).join(' and ');
    return left ? 'About ' + left + (!had ? ' today.' : this.aim() === 'lose' ? ' left.' : ' to go.') : 'All set for today.';
  }

  youVals() {
    const s = this.state, q = s.quiz, y = this.you(), A = q && ASK[q.i], on = q && q.hot !== undefined ? q.hot : A && y[A.k], say = (k) => { const v = y[k], a = ASK.find((x) => x.k === k).a; return v === undefined ? 'Not set' : (a.find((x) => x[0] === v) || ['', ''])[1]; };
    const set = A && y[A.k] !== undefined;
    const opts = A ? A.a.map(([v, n]) => ({ n, on: v === on, bg: v === on ? '#FFE500' : '#262626', fg: v === on ? '#000' : '#fff', go: () => this.reply(v) })) : [];
    return {
      ...this.fuelVals(), foodLine: this.foodLine(), prefYou: () => this.into(() => this.openSheet('you')), prefYouT: say('want'),
      shYou: s.sheet === 'you', yous: ASK.map((x, i) => ({ id: x.k, n: x.n, t: say(x.k), go: () => { if (!this.noClick) this.openAsk(i, true); } })),
      quizOn: !!q, quizT: A ? A.q : '', quizFs: Math.min(84, Math.floor((this.W - 40) / 4.04)) + 'px', quizBack: !!q && !q.one && q.i > 0, quizPrev: () => this.askAt(q.i - 1), quizShut: () => this.shutAsk(),
      quizList: !!A && A.k !== 'days' ? opts : [], quizH: (this.H < 700 ? 60 : 72) + 'px', quizNums: !!A && A.k === 'days', quizDays: opts,
      quizSkip: () => this.reply(undefined), quizSkipT: set ? 'Clear' : 'Skip'
    };
  }
}
