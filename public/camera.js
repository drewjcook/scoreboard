/* The camera on Food: barcodes, labels and photos of food, and the words that go with a photo.
     state.cam     { still, ready, err, hit, busy, note, ask }: still is a photo standing where the live picture was, ask is waiting for words about it
     state.desc    those words. They stay when the photo is taken again, and go when the camera closes
     this.camFor   { label, code, of }: why it was opened. A label isn't described, so it goes to Claude as soon as it's taken. of is for a food that's already there: see dishes.js */
const DESC = { k: 340, c: 34 }, DESC_LINES = 4;
const oneLine = (t) => t.replace(/\s+/g, ' ').trim();
// the answer being corrected, the way Claude gave it
const wasOf = ({ item: it, named }) => ({ name: named, serving: it.sv, grams: it.g, calories: it.c, protein: it.p, carbs: it.k, saturated: it.s, unsaturated: it.u, fiber: it.fi, sugar: it.su, sodium: it.na, ...(it.mix ? { parts: inIt(it.mix).map((i) => ({ name: i.n, amount: muchOf(i), unit: wordFor(i, wayOf(i), 2) })) } : {}) });

class Camera extends Mix {
  // ----------------- the camera. A barcode held in the frame is picked up by itself; only the button takes a photo
  openCam(opts = {}) {
    const again = !!this.state.cam && this.sp('cam').t === 1;   // it's already up, behind a photo: only the photo goes
    this.dropCam();
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    this.stopRoll(); this.shot = null; this.redo = null;
    const me = this.camId = {}; this.camFor = opts;
    this.frameTo(opts.label ? 'label' : 'code', true);
    this.sp('cam').done = null; if (!again) { this.place('cam', 0); this.place('desc', 0); } this.to('cam', 1, { k: 300, c: 32 }); this.to('desc', 0, DESC);
    this.after = async () => {
      const video = this.$('video'), alive = () => { const c = this.state.cam; return this.camId === me && !!c && !c.still && !c.busy; };
      this.$('still').textContent = '';   // the last photo would sit on top of the live picture
      Scan.warm().catch(() => {});
      try {
        const stop = await Scan.camera(video);
        if (!alive()) { stop(); return; }
        this.camStop = stop; this.camNow({ ready: true });
        if (!opts.label && !opts.of) Scan.live(video, alive, (pts) => this.aimed(pts), (code, pts) => this.gotCode(code, pts)).catch(() => {});
      } catch (e) { if (alive()) this.camNow({ err: true }); }
    };
    if (again && this.state.sheet) this.sheetDown(); else { this.sp('sheet').done = null; this.place('sheet', 0); }
    this.setState({ ...(again ? {} : { sheet: null, desc: '' }), cam: { still: false, ready: false, err: false, hit: false, busy: false, note: null, ask: false } });
  }
  camNow(more) { if (this.state.cam) this.setState({ cam: { ...this.state.cam, ...more } }); }
  frameTo(what, now) {   // the corners on screen: wide for a barcode, tall for a label
    const W = this.W, H = this.H, w = what === 'label' ? 230 : 290, h = what === 'label' ? Math.min(340, H - 296) : 170, y = what === 'label' && !now ? (H + 70) / 2 : H * 0.42, at = { bx: (W - w) / 2, by: y - h / 2, bw: w, bh: h };
    Object.entries(at).forEach(([k, v]) => (now ? this.place(k, v) : this.to(k, v, { k: 260, c: 24 })));
  }
  aimed(pts) {   // a barcode at the edge of the picture, or far away, isn't what you're pointing at
    if (!pts) return true;
    const X = pts.map((p) => p.x), Y = pts.map((p) => p.y), x = (Math.max(...X) + Math.min(...X)) / 2, y = (Math.max(...Y) + Math.min(...Y)) / 2, s = (n) => this.sp(n).x;
    return Math.max(Math.max(...X) - Math.min(...X), Math.max(...Y) - Math.min(...Y)) > 70 && x > s('bx') - 20 && x < s('bx') + s('bw') + 20 && y > s('by') - 50 && y < s('by') + s('bh') + 50;
  }
  dropCam() { this.camId = null; if (this.camStop) { this.camStop(); this.camStop = null; } }
  closeCam() {   // the picture keeps moving until it's off the screen
    this.camId = null; this.redo = null; if (!this.state.cam) { this.dropCam(); return; }
    this.sp('cam').done = () => { this.dropCam(); this.setState({ cam: null, desc: '' }); }; this.to('cam', 0, { k: 340, c: 36, e: 0.004 });
  }
  freeze(canvas) {   // the photo stays put while Claude looks at it
    canvas.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block';
    const box = this.$('still'); if (box) { box.textContent = ''; box.append(canvas); }
    this.dropCam();
  }
  async gotCode(code, pts) {   // nothing is photographed: the corners close on the barcode and the camera stays live while it's looked up
    if (pts) {
      const X = pts.map((p) => p.x), Y = pts.map((p) => p.y), pad = 22, o = { k: 420, c: 26 };
      const w = Math.max(120, Math.max(...X) - Math.min(...X) + pad * 2), h = Math.max(90, Math.max(...Y) - Math.min(...Y) + pad * 2);
      this.to('bx', (Math.max(...X) + Math.min(...X)) / 2 - w / 2, o); this.to('by', (Math.max(...Y) + Math.min(...Y)) / 2 - h / 2, o); this.to('bw', w, o); this.to('bh', h, o);
    }
    if (navigator.vibrate) navigator.vibrate(12);
    this.camNow({ hit: true });
    const me = this.shot = {}, on = () => this.shot === me && !!this.state.cam && !this.state.cam.still && !this.state.cam.busy && !this.state.sheet;
    this.later(() => { if (on() && this.state.cam.hit) this.camNow({ note: { t: 'Looking it up' } }); }, 700);
    const [r] = await Promise.all([this.fromCode(code), new Promise((ok) => this.later(ok, 380))]);
    if (!on()) return;
    if (r.kept) { this.howMuch(r.kept, true); this.closeCam(); return; }
    if (r.item) { this.show(r.item, { code, from: r.from }); this.closeCam(); return; }
    // not in either list: the same camera is now ready for the label, whenever you are
    this.camFor = { label: true, code }; this.frameTo('label'); this.camNow({ hit: false, note: { t: 'Not in the food lists', p: r.say || 'Photograph the nutrition label instead. Next time, the barcode is enough.', code } });
  }
  async snap() {
    const v = this.$('video'), me = this.camId, opts = this.camFor;
    if (!v || !v.videoWidth || this.state.cam.still || this.state.cam.busy) return;
    this.shot = null; this.camNow({ busy: true, hit: false, note: null });
    const pic = await Scan.sharp(v, () => this.camId === me);
    if (!pic || this.camId !== me || !this.state.cam) return;
    const send = Scan.jpeg(pic);
    this.freeze(pic); this.move(this.$('still'), [{ filter: 'brightness(4)' }, { filter: 'brightness(1)' }], { duration: 260, easing: 'ease-out' });
    this.askWords(send, opts);
  }
  async photoFile(file) {
    const opts = this.camFor || {}, me = this.shot = {}, img = await Scan.open(file).catch(() => null);
    if (this.shot !== me || !this.state.cam) return;
    if (!img) { this.scanTo({ step: 'fail', say: 'That photo wouldn\u2019t open. Try another one.' }); return; }
    img.alt = ''; this.freeze(img); this.askWords(Scan.jpeg(img), opts);
    if (opts.label || opts.of) return;
    // a barcode in a photo is looked up by itself too, unless you've started on the words
    const code = await Scan.read(img).catch(() => null), c = this.state.cam;
    if (!code || this.shot !== me || !c || !c.ask || this.state.desc || document.activeElement === this.$('desc')) return;
    this.camNow({ ask: false }); this.to('desc', 0, DESC); this.scanTo({ step: 'look', say: 'Looking it up' }); this.lookUp(code, () => this.shot === me && this.state.sheet === 'scan');
  }

  // ----------------- words about a photo: what it can't show, like the oil something was cooked in. They're never needed
  askWords(pic, opts) {
    this.pic = pic; this.camNow({ still: true, busy: false, err: false, hit: false, note: null, ask: !opts.label });
    if (opts.label) { this.estimate({ pic }, opts); return; }
    this.to('desc', 1, DESC); this.later(() => this.fitDesc(), 30);
  }
  fitDesc() { const t = this.$('desc'); if (t) { t.style.height = '0px'; t.style.height = Math.min(DESC_LINES * 32, t.scrollHeight) + 'px'; } }   // it grows with what's in it
  descGo() {
    const c = this.state.cam, text = oneLine(this.state.desc || '');
    if (!c || !c.ask) return;
    const more = { ...this.redo, ...this.camFor }; this.redo = null;
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    this.camNow({ ask: false }); this.to('desc', 0, DESC); this.estimate({ pic: this.pic, text }, more);
  }
  retake() { this.openCam(this.camFor || {}); }
  // from Claude's answer back to where the words were typed: on the photo, or in the box on Food
  reword() {
    const s = this.state.scan, it = s.item || {}, mine = it.n && it.n.trim() !== s.named ? it.n.trim() : '', redo = { old: s, was: s.step === 'found' ? wasOf(s) : (s.more || {}).was, name: mine || (s.more || {}).name }, text = s.src.text || '';
    if (!s.src.pic) { this.closeSheet(); this.redo = redo; this.setState({ food: text }); const f = this.el.querySelector('#food'); f.value = text; f.focus(); f.setSelectionRange(text.length, text.length); return; }
    const t = this.$('desc'); this.redo = redo; this.pic = s.src.pic;
    this.place('desc', 1); this.place('descUp', this.descRoom()); t.value = text; this.fitDesc(); t.focus(); t.setSelectionRange(text.length, text.length);   // an iPhone only opens the keyboard in the same moment as the tap
    this.sheetDown(); this.camNow({ ask: true }); this.setState({ desc: text });
  }
  sheetDown() {   // like closeSheet, but the camera or the photo behind it stays
    this.shot = null; this.solid(false); this.stopRoll();
    this.sp('sheet').done = () => this.setState({ sheet: null, guess: '' }); this.to('sheet', 0, { k: 340, c: 36, e: 0.004 });
  }
  // The words sit right above the keyboard. How tall it is only shows once it's open, so first they go where every phone has room.
  // An iPhone looks at where the box is before it says the box was tapped, and pushes the whole page up if a keyboard would cover it
  // A tap on Retake or Estimate leaves the keyboard open until it has counted (descStay), or they'd drop away under the finger
  descRoom() { return window.matchMedia('(pointer: coarse)').matches ? Math.round(this.H / 2) - this.m.foot : 0; }
  descTap(e) {
    const t = this.$('desc');
    if (document.activeElement === t) { if (e.target !== t) e.preventDefault(); return; }
    this.hop = this.sp('descUp', 0).x; this.place('descUp', this.descRoom());
    if (e.target !== t) { e.preventDefault(); t.focus(); }   // the white around the words
  }
  descIn() { const up = this.descRoom(); if (this.hop !== undefined) this.place('descUp', this.hop); this.hop = undefined; this.to('descUp', up, DESC); this.later(() => this.descLift(), 900); }
  descLift() {
    const t = this.$('desc'), v = window.visualViewport;
    if (!t) return;
    const page = this.$('cam').parentNode.getBoundingClientRect(), hid = v && document.activeElement === t ? (page.bottom - v.offsetTop - v.height) / this.k : 0;
    this.to('descUp', hid > 80 ? Math.max(0, hid + 12 - this.m.foot) : 0, DESC);
  }
  drawCam() {
    const c = this.$('cam'), m = this.$('mark'), sh = this.$('sheet'), lift = this.sp('descUp', 0).x, up = -Math.max(sh ? Math.max(0, Math.min(1, this.sp('sheet').x)) * sh.offsetHeight / 2 : 0, lift / 2);
    if (!c) return;
    const d = this.$('descBar'), off = 1 - this.sp('desc', 0).x; d.style.visibility = off > 0.99 ? 'hidden' : 'visible'; d.style.transform = 'translateY(' + (off * 320 - lift).toFixed(1) + 'px)';
    this.$('still').style.transform = 'translateY(' + up.toFixed(1) + 'px)';
    c.style.transform = 'translateY(' + ((1 - this.sp('cam', 0).x) * 104).toFixed(3) + '%)';
    m.style.transform = 'translate(' + this.sp('bx').x.toFixed(1) + 'px,' + (this.sp('by').x + up).toFixed(1) + 'px)'; m.style.width = Math.max(60, this.sp('bw').x).toFixed(1) + 'px'; m.style.height = Math.max(60, this.sp('bh').x).toFixed(1) + 'px';
  }
  // a barcode scanned before is your own version; then the list in the app; then Open Food Facts
  async fromCode(code) {
    const kept = (Store.data.app.meals || []).find((m) => m.code === code); let lost = false;
    if (kept) return { kept };
    try { const item = await Scan.find(code); if (item) return { item: await this.fuller(item, code), from: 'list' }; } catch (e) { lost = true; }
    try { const { got } = await Net.get('code?c=' + code); if (got) return { item: got, from: 'off' }; } catch (e) { lost = lost || e.code === 'offline'; }
    return lost ? { say: 'The food lists didn\u2019t load. Check your signal, or photograph the nutrition label.' } : {};
  }
  // the list in the app has no fiber, sugar or sodium. If someone follows one, Open Food Facts may know, as long as it's clearly the same food
  async fuller(item, code) {
    if (!item.g || !this.wanted().some((f) => NEWER.includes(f) && item[f] === undefined)) return item;
    const o = await Promise.race([Net.get('code?c=' + code).then((x) => x.got, () => null), new Promise((ok) => setTimeout(ok, 3000))]);
    if (!o || !o.g || Math.abs(o.c / o.g - item.c / item.g) > Math.max(o.c / o.g, item.c / item.g) * 0.15) return item;
    return { ...item, ...Object.fromEntries(NEWER.filter((f) => o[f] !== undefined).map((f) => [f, amount(o[f] * item.g / o.g, 30000)])) };
  }
  async lookUp(code, on) {   // for a barcode found in a photo, where the sheet is already open
    this.setState({ scan: { step: 'look', say: 'Looking it up' } });
    const r = await this.fromCode(code);
    if (!on()) return;
    if (r.kept) this.howMuch(r.kept, true); else if (r.item) this.show(r.item, { code, from: r.from }); else this.setState({ scan: { step: 'missing', code, say: r.say || '' } });
  }

  // ---- everything the camera shows
  camVals() {
    const s = this.state, cam = s.cam || {}, label = !!(this.camFor && this.camFor.label);
    return {
      camOn: !!s.cam, camOpen: () => { if (!this.noClick) this.openCam(); }, camClose: () => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); this.closeCam(); }, camErr: !!cam.err, markC: cam.hit ? '#FFE500' : '#fff', markOp: cam.err || cam.still ? 0 : 1, barY: cam.still || cam.err ? 'translateY(160px)' : 'none', noX: cam.still && s.sheet && !cam.ask ? 'none' : 'flex',
      camNote: !!cam.note, noteT: cam.note ? cam.note.t : '', noteP: cam.note ? cam.note.p || '' : '', noteHand: !!(cam.note && cam.note.code), noteGo: () => { const code = cam.note.code; this.shot = null; this.closeCam(); this.openSheet('meal', { meal: { ...EMPTY, code } }); },
      snapIn: cam.busy ? 'scale(.72)' : 'none', noSnap: !cam.ready || cam.still || cam.busy, snap: () => this.snap(), snapSay: label ? 'Photograph the label' : 'Photograph the food',
      desc: s.desc || '', descSet: (e) => { this.setState({ desc: e.target.value }); this.fitDesc(); }, descKey: (e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } }, descTap: (e) => this.descTap(e), descIn: () => this.descIn(), descOut: () => this.to('descUp', 0, DESC), descStay: (e) => e.preventDefault(), descGo: () => this.descGo(), retake: () => this.retake(), reword: () => this.reword()
    };
  }
}
