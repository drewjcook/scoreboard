/* About you: four short questions, asked once, and what the app does with the answers.
     app/main.you   { want: 'muscle', days: 4, work: 'sit', up: 390 }, each only if it was answered. up is minutes after midnight
   The two gray lines on Check-in are for today only. They never say anything about a day that's over, or about going past a number. */
const ASK = [
  { k: 'want', n: 'Goal', q: 'What are\nyou after?', a: [['strong', 'Get stronger'], ['muscle', 'Build muscle'], ['fat', 'Lose fat'], ['well', 'Feel healthy']] },
  { k: 'days', n: 'Days you lift', q: 'How many\ndays can\nyou lift?', a: [1, 2, 3, 4, 5, 6].map((n) => [n, String(n)]) },
  { k: 'work', n: 'Your day', q: 'What\u2019s your\nday like?', a: [['sit', 'Mostly sitting'], ['feet', 'On my feet'], ['hard', 'Hard work']] },
  { k: 'up', n: 'Up at', q: 'When do you\nget up?' }
];
const WAY = { strong: 'hold', muscle: 'gain', fat: 'lose', well: 'hold' };   // which way each goal usually means for body weight
const PROTEIN = { strong: 0.8, muscle: 0.8, fat: 0.9, well: 0.6 };   // grams a day for each pound of body weight
const ROUGH = { sit: 13, feet: 14.5, hard: 16.5 };   // calories a day for each pound, until three weeks of food and weigh-ins show the real number
const THREE = ['Push', 'Pull', 'Legs'];

class You extends Settings {
  you() { return Store.data.app.you || {}; }
  // asked once, as the app opens and nothing else is going on. It waits for the server, so a second phone doesn't ask again
  greet() {
    const s = this.state;
    if (this.greeted || !Store.ready()) return;
    this.greeted = true;
    if (!Store.data.app.you && !s.inWork && !s.grow && !s.sheet && !s.cam && !s.page && !s.back) this.openAsk(0);
  }
  openAsk(i, one) { this.setState({ quiz: { i, one: !!one, up: this.wakes() } }, () => this.rise('quiz')); }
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
  wakes() {   // your usual time if there are nights to go by, in grey until you touch it or say yes to it
    const L = []; for (let i = 0; i < 21 && L.length < 7; i++) { const d = Store.day(this.ago(i)); if (d.wake !== undefined) L.push(d.wake); }
    return this.you().up !== undefined ? this.you().up : L.length > 2 ? Math.round(Stats.mean(L) / 5) * 5 : 420;
  }

  // ----------------- today's two lines on Check-in
  pounds() { return this.memo('pounds', () => { for (let i = 0; i < 90; i++) { const d = Store.day(this.ago(i)); if (d.bw) return d.bw; } return null; }); }
  proteinFor() { const w = this.you().want, lb = this.pounds(); return w && lb ? Math.min(200, Math.max(60, Math.round(lb * PROTEIN[w] / 5) * 5)) : null; }   // until you set your own
  eatAbout() {
    const y = this.you(), aim = this.aim(), lb = this.pounds();
    if (!y.want || !aim || !lb) return null;
    const B = this.memo('burnMine', () => Stats.burn(Store.data.days, this.now)), burn = B ? B.cal : lb * (ROUGH[y.work] || 14) + 35 * (y.days || 0);
    const n = Math.round((burn + (aim === 'gain' ? 190 : aim === 'lose' ? -lb * 2.5 : 0)) / 50) * 50;   // losing: half a percent of body weight a week
    return n >= 1500 && n <= 5000 ? n : null;
  }
  foodLine() {
    if (this.state.cback || !this.you().want) return '';
    const D = Store.day(this.now), had = Stats.cals(D) || 0, goal = this.eatAbout(), cal = goal ? Math.round((goal - had) / 50) * 50 : 0, p = Math.round((this.goal() - (Stats.prot(D) || 0)) / 5) * 5;
    const left = [cal >= 100 ? comma(cal) + ' calories' : '', p >= 5 ? p + ' g of protein' : ''].filter(Boolean).join(' and ');
    return left ? 'About ' + left + (!had ? ' today.' : this.aim() === 'lose' ? ' left.' : ' to go.') : 'All set for today.';
  }
  bedLine() {
    const up = this.you().up, d = new Date(), m = d.getHours() * 60 + d.getMinutes(), bed = up + 960;   // eight hours before, counted from this midnight
    if (up === undefined || this.state.cback || (m < 180 ? m + 1440 : m) >= bed) return '';
    const [t, half] = this.clockT(up - 480);
    return 'In bed by ' + t + (bed < 1440 ? ' tonight' : ' ' + half) + ' gets you 8 hours.';
  }

  youVals() {
    const s = this.state, q = s.quiz, y = this.you(), A = q && ASK[q.i], on = q && q.hot !== undefined ? q.hot : A && y[A.k], say = (k) => { const v = y[k], a = ASK.find((x) => x.k === k).a; return v === undefined ? 'Not set' : a ? (a.find((x) => x[0] === v) || ['', ''])[1] : this.clockT(v).join(' '); };
    const set = A && y[A.k] !== undefined, up = q ? this.clockT(q.up) : ['', ''], sure = q && (q.touched || y.up !== undefined), two = (n) => String(n).padStart(2, '0');
    const opts = A && A.a ? A.a.map(([v, n]) => ({ n, on: v === on, bg: v === on ? '#FFE500' : '#262626', fg: v === on ? '#000' : '#fff', go: () => this.reply(v) })) : [];
    return {
      bedLine: this.bedLine(), foodLine: this.foodLine(), prefYou: () => this.into(() => this.openSheet('you')), prefYouT: say('want'),
      shYou: s.sheet === 'you', yous: ASK.map((x, i) => ({ id: x.k, n: x.n, t: say(x.k), go: () => { if (!this.noClick) this.openAsk(i, true); } })),
      quizOn: !!q, quizT: A ? A.q : '', quizFs: Math.min(84, Math.floor((this.W - 40) / 4.04)) + 'px', quizBack: !!q && !q.one && q.i > 0, quizPrev: () => this.askAt(q.i - 1), quizShut: () => this.shutAsk(),
      quizList: !!A && A.k !== 'days' ? opts : [], quizNums: !!A && A.k === 'days', quizDays: opts, quizUp: !!A && A.k === 'up', upT: up[0], upHalf: up[1], upC: sure ? '#fff' : '#8A8A8A', upFs: (up[0].length > 4 ? 138 : 180) + 'px',
      upV: q ? two(Math.floor(q.up / 60)) + ':' + two(q.up % 60) : '', upSet: (e) => { const [h, m] = e.target.value.split(':').map(Number); if (e.target.value) this.setState({ quiz: { ...this.state.quiz, up: h * 60 + m, touched: true } }); },
      upGo: () => this.reply(q.up), upTime: up.join(' '), quizSkip: () => this.reply(undefined), quizSkipT: set ? 'Clear' : 'Skip'
    };
  }
}
