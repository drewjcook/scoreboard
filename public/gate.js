/* The passcode, and the two things to do the first time: connect Claude and bring an older log over. */
class Gate extends Motion {
  constructor(p) { super(p); this.jobs = []; this.state = { step: 'wait', code: '', first: '', say: '', text: '', box: false, busy: false, note: '' }; this.root = (e) => { this.el = e; }; }
  draw() {}
  componentDidMount() {
    this.q = matchMedia('(prefers-reduced-motion: reduce)');
    this.onKey = (e) => { if (!this.isPad() || e.metaKey || e.ctrlKey) return; if (/^\d$/.test(e.key)) this.digit(e.key); else if (e.key === 'Backspace') this.back(); };
    window.addEventListener('keydown', this.onKey); this.onSize = () => this.setState({}); window.addEventListener('resize', this.onSize); Screen.onChange(this.onSize);
    this.hello();
  }
  componentWillUnmount() { window.removeEventListener('keydown', this.onKey); window.removeEventListener('resize', this.onSize); clearInterval(this.tick); }
  isPad() { return ['new', 'again', 'enter'].includes(this.state.step); }
  step(step, more) { this.setState({ step, code: '', say: '', text: '', box: false, busy: false, ...more }, () => { const t = this.$('gT'); if (t) this.move(t, [{ transform: 'translateX(60px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.2,1.1,.3,1)' }); }); }
  async hello() {
    this.setState({ busy: true });
    try { const h = await Net.get('hello'); if (h.in) { await this.inside(h); return; } this.step(h.set ? 'enter' : 'new'); } catch (e) { this.step(e.code === 'gone' ? 'gone' : 'off', { say: e.code === 'offline' || e.code === 'gone' ? '' : e.say }); }
  }
  async inside(h) {
    if (!h.guest && !h.key && !this.later1)   /* a friend goes straight in; food estimates can be turned on later */ { this.step('key'); return; }
    await Store.start(() => {});
    if (!h.guest && Store.empty() && !this.later2) { this.step('bring'); return; }
    this.finish();
  }
  finish() { clearInterval(this.tick); this.props.done(); }

  digit(n) {
    const s = this.state;
    if (s.busy || this.held || s.code.length > 5) return;
    const code = s.code + n;
    this.setState({ code, say: s.step === 'enter' || code.length > 1 ? '' : s.say });
    const c = this.el.querySelectorAll('[data-cell]')[code.length - 1]; if (c) this.move(c, [{ transform: 'scale(.7)' }, { transform: 'scale(1.12)', offset: 0.6 }, { transform: 'none' }], { duration: 200 });
    if (code.length === 6) this.later(() => this.full(code), 140);
  }
  back() { if (!this.state.busy) this.setState((s) => ({ code: s.code.slice(0, -1) })); }
  wrong(more) { this.move(this.$('cells'), [0, -16, 13, -9, 5, 0].map((x) => ({ transform: 'translateX(' + x + 'px)' })), { duration: 340 }); this.setState({ code: '', busy: false, ...more }); }
  async full(code) {
    const s = this.state;
    if (s.step === 'new') { if (/^(\d)\1+$/.test(code) || '01234567890'.includes(code) || '09876543210'.includes(code)) { this.wrong({ say: 'Too easy to guess. Try another.' }); return; } this.step('again', { first: code }); return; }
    if (s.step === 'again' && code !== s.first) { this.step('new', { say: 'Those didn\u2019t match. Start over.' }); return; }
    this.setState({ busy: true });
    try {
      await Net.post('enter', { pass: code });
      this.el.querySelectorAll('[data-cell]').forEach((c, i) => this.move(c, [{ transform: 'none' }, { transform: 'translateY(-26px)', offset: 0.4 }, { transform: 'none' }], { duration: 260, delay: i * 35 }));
      const h = await Net.get('hello');
      if (!h.in) { this.wrong({ say: 'This browser is blocking the sign-in. Turn off private browsing and try again.' }); return; }
      this.later(() => this.inside(h), 420);
    } catch (e) { if (e.code === 'wait') { this.wrong(); this.hold(e.wait); } else this.wrong({ say: e.code === 'wrong' ? (e.left ? 'Not it. ' + e.left + (e.left === 1 ? ' try' : ' tries') + ' left.' : 'Not it.') : e.code === 'easy' ? 'Too easy to guess. Try another.' : e.say }); }
  }
  hold(sec) {
    const end = Date.now() + sec * 1000, show = () => { const n = Math.ceil((end - Date.now()) / 1000); this.held = n > 0; if (n > 0) this.setState({ say: 'Too many tries. Wait ' + (n > 90 ? Math.ceil(n / 60) + ' minutes.' : n + ' seconds.') }); else { clearInterval(this.tick); this.setState({ say: '' }); } };
    clearInterval(this.tick); show(); this.tick = setInterval(show, 500);
  }

  // one button: pastes, then checks what it pasted. If the phone won't hand over the clipboard, a box opens to paste into
  async go() {
    const s = this.state;
    if (s.busy) return;
    if (s.step === 'off' || s.step === 'gone') { this.hello(); return; }
    if (s.note) { this.finish(); return; }
    let text = s.text.trim();
    if (!text) { try { text = (await navigator.clipboard.readText()).trim(); } catch (e) { text = ''; } }
    if (!text) { this.setState({ box: true, say: 'Paste it here' }, () => { const i = this.$('gIn'); if (i) i.focus(); }); return; }
    if (s.step === 'key') {
      this.setState({ busy: true, say: '' });
      try { const h = await Net.post('key', { key: text }); this.later1 = true; await this.inside(h); } catch (e) { this.setState({ busy: false, text: '', say: e.code === 'shape' ? 'That isn\u2019t a Claude key. It starts with sk-ant-.' : e.say }); }
      return;
    }
    this.bring(text);
  }
  async picked(e) { const f = e.target.files[0]; e.target.value = ''; if (f && !this.state.busy) this.bring(await f.text().catch(() => '')); }
  bring(text) {
    const n = Store.bring(text), w = (k, t) => (k ? k + ' ' + t + (k === 1 ? '' : 's') : '');
    if (!n) { this.setState({ text: '', say: 'That isn\u2019t a Scoreboard copy.' }); return; }
    const all = [w(n.days, 'day'), w(n.works, 'workout'), w(n.meals, 'food')].filter(Boolean);
    this.setState({ box: false, say: '', note: all.length ? all.join(', ').replace(/, ([^,]*)$/, ' and $1') + ' came over.' : 'There was nothing in it.' });
  }
  skip() { if (this.state.busy) return; if (this.state.step === 'key') { this.later1 = true; this.setState({ busy: true }); Net.get('hello').then((h) => this.inside({ ...h, key: 'later' }), (e) => this.setState({ busy: false, say: e.say })); } else { this.later2 = true; this.finish(); } }

  renderVals() {
    const s = this.state, { top: st, under, h: tall } = Screen.size(), w = innerWidth, phone = w <= 520, W = phone ? w : 390, H = phone ? tall - under : Math.min(844, innerHeight), t = {
      wait: ['Scoreboard', ''], new: ['Pick a\npasscode', ''], again: ['Once\nmore', ''], enter: ['Passcode', ''], off: ['No\nsignal', 'Scoreboard needs a connection the first time you open it.'],
      gone: ['Link\nexpired', 'This invite was removed, or the address has a typo. Ask your friend to send it again.'],
      key: ['Connect\nClaude', 'Copy your key from the Claude Console, then paste it here. It goes to your own server and stays there.'], bring: ['Bring your\nlog over', 'Choose a copy you saved from Settings, or paste one.']
    }[s.step];
    const keys = Object.fromEntries(Array.from({ length: 10 }, (_, n) => ['k' + n, () => this.digit(String(n))]));
    return { root: this.root, fL: Math.max(0, (w - W) / 2) + 'px', fT: st + (phone ? 0 : Math.max(0, (innerHeight - H) / 2)) + 'px', fW: W + 'px', fH: H + 'px', ...keys, kb: () => this.back(),
      pad: this.isPad(), form: !this.isPad(), title: s.note ? 'All\nhere' : t[0], about: s.note || t[1], say: s.say, many: s.code.length + ' of 6 digits', cells: Array.from({ length: 6 }, (_, i) => (i < s.code.length ? '#FFE500' : '#333')), keyH: Math.max(50, Math.min(84, Math.round((H - 330) / 4 - 3))) + 'px',
      box: s.box, boxType: s.step === 'key' ? 'password' : 'text', boxSay: s.step === 'key' ? 'sk-ant-' : 'Paste here', text: s.text, textSet: (e) => this.setState({ text: e.target.value, say: '' }), textKey: (e) => { if (e.key === 'Enter') { e.preventDefault(); this.go(); } },
      pick: s.step === 'bring' && !s.note, picked: (e) => this.picked(e), goBg: s.step === 'bring' && !s.note ? '#333' : '#FFE500', goFg: s.step === 'bring' && !s.note ? '#fff' : '#000',
      go: () => this.go(), off: s.busy, goT: s.busy ? (s.step === 'key' ? 'Checking it with Claude' : 'One moment') : s.note ? 'Open Scoreboard' : s.step === 'off' || s.step === 'gone' ? 'Try again' : s.box && s.text ? (s.step === 'key' ? 'Check the key' : 'Bring it over') : 'Paste',
      skip: !s.busy && !s.note && (s.step === 'key' || s.step === 'bring'), skipT: s.step === 'key' ? 'Do this later' : 'Start fresh', skipGo: () => this.skip() };
  }
}
