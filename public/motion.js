/* Movement: springs, finger tracking and the rolling numbers. Knows nothing about lifting.
   One loop moves everything, by elapsed time, so it runs as fast as the screen refreshes. */
// What comes after the point in a weight is half the size, standing on the same line: 27 stays as big as it was, and .5 fits beside it.
// SINK is how far that is below the middle of a line, in this font
const PART = 0.5, SINK = 0.3;
class Motion extends DCLogic {
  // One rolling column per digit; unused columns on the left close to nothing
  reel(n, slots, pad) {
    const W = [66, 57.5, 60, 62, 68, 63, 66, 61.5, 66, 66];
    return Array.from({ length: slots }, (_, i) => {
      const p = slots - 1 - i, d = Math.floor(n / Math.pow(10, p)) % 10, on = pad || p === 0 || n >= Math.pow(10, p);
      return { w: on ? (W[d] / 150 - 0.02).toFixed(3) + 'em' : '0em', p: on ? '.03em' : '0em', m: on ? '-.03em' : '0em', y: 'translateY(-' + d * 10 + '%)' };
    });
  }
  // A set as it's written everywhere: 165×8, +20×8, BW×8, or 1:05 for one that's held. The rolling one is a word, digits, a small part, a mark and more digits
  setWords(kind, s) { return kind === 'time' ? Math.floor(s.r / 60) + ':' + String(s.r % 60).padStart(2, '0') : (kind === 'body' ? (s.w ? '+' + s.w : 'BW') : s.w) + '\u00d7' + s.r; }
  setReel(kind, s) {
    if (kind === 'time') return { pre: '', A: this.reel(Math.floor(s.r / 60), 2), low: '', mid: ':', midFs: '1em', B: this.reel(s.r % 60, 2, true) };
    const n = Math.floor(s.w), bare = kind === 'body' && !s.w;
    return { pre: bare ? 'BW' : kind === 'body' ? '+' : '', A: this.reel(n, 4).map((q) => (bare ? { ...q, w: '0em', p: '0em', m: '0em' } : q)), low: s.w > n ? String(Math.round((s.w - n) * 100) / 100).slice(1) : '', mid: '\u00d7', midFs: '.72em', B: this.reel(s.r, 3) };
  }
  setWide(kind, s) { const q = this.setReel(kind, s), t = (x, k) => (x ? this.wideAs(x, 1) * k : 0), d = (L) => L.reduce((a, x) => a + parseFloat(x.w), 0); return t(q.pre, 1) + d(q.A) + t(q.low, PART) + t(q.mid, parseFloat(q.midFs)) + d(q.B); }   // how wide that is, in ems
  $(n) { return this.el && this.el.querySelector('[data-a="' + n + '"]'); }
  move(el, frames, opts) {
    if (!el || !el.animate || (this.q && this.q.matches)) return null;
    return el.animate(frames, { fill: 'backwards', ...opts });
  }
  box(el) {
    const a = this.el.getBoundingClientRect(), b = el.getBoundingClientRect(), k = a.width / this.el.offsetWidth || 1;
    return { x: (b.left - a.left) / k, y: (b.top - a.top) / k, w: b.width / k, h: b.height / k };
  }
  rise(n, delay) { this.move(this.$(n), [{ transform: 'translateY(105%)' }, { transform: 'none' }], { duration: 240, delay, easing: 'cubic-bezier(.2,1.2,.4,1)' }); }
  later(f, ms) { this.jobs.push(setTimeout(f, ms)); }
  sp(n, x = 0, k = 420, c = 36) { this.S = this.S || {}; return this.S[n] || (this.S[n] = { x, v: 0, t: x, k, c, on: false }); }
  to(n, t, o = {}) {
    const s = this.sp(n); Object.assign(s, o); s.t = t;
    if (this.q && this.q.matches) { s.x = t; s.v = 0; this.draw(); if (s.done) { const f = s.done; s.done = null; f(); } return; }
    s.on = true;
    if (!this.raf) { this.last = 0; this.raf = requestAnimationFrame((ts) => this.frame(ts)); }
  }
  frame(ts) {
    const dt = this.last ? Math.min(0.034, (ts - this.last) / 1000) : 1 / 120;
    this.last = ts; this.raf = 0;
    let busy = false; const ends = [];
    Object.values(this.S).forEach((s) => {
      if (!s.on) return;
      const n = Math.max(1, Math.ceil(dt / 0.004)), h = dt / n;
      for (let i = 0; i < n; i++) { s.v += (-s.k * (s.x - s.t) - s.c * s.v) * h; s.x += s.v * h; }
      const e = s.e || 0.002;
      if (Math.abs(s.x - s.t) < e && Math.abs(s.v) < e * 12) { s.x = s.t; s.v = 0; s.on = false; if (s.done) { ends.push(s.done); s.done = null; } } else busy = true;
    });
    this.draw(); ends.forEach((f) => f());
    if ((busy || Object.values(this.S).some((s) => s.on)) && !this.raf) this.raf = requestAnimationFrame((t2) => this.frame(t2));
  }
  place(n, x) { const s = this.sp(n); s.x = s.t = x; s.v = 0; s.on = false; this.draw(); }
  rub(x, lo, hi, k = 0.3) { return x < lo ? lo - (lo - x) * k : x > hi ? hi + (x - hi) * k : x; }
  gest(h) {
    const grab = (g) => { g.on = true; try { g.el.setPointerCapture(g.id); } catch (e) { /* pointer already gone */ } };
    const fin = (cancel) => {
      const g = this.G;
      if (!g || g.h !== h) return;
      this.G = null; clearTimeout(g.wait); if (h.off) h.off(g);
      if (!g.on) { if (!cancel && h.tap && !g.far) h.tap(g); return; }
      this.noClick = true; setTimeout(() => { this.noClick = false; }, 80);
      const now = performance.now(), t = g.trail.filter((p) => now - p[0] < 90), a = t[0], b = t[t.length - 1], s = a && b ? Math.max(0.016, (b[0] - a[0]) / 1000) : 1;
      h.end(g, { vx: a ? (b[1] - a[1]) / s : 0, vy: a ? (b[2] - a[2]) / s : 0, cancel });
    };
    return {
      down: (e) => {
        this.noClick = false;
        if (e.button || (h.ok && !h.ok(e))) return;
        const r = this.el.getBoundingClientRect(), k = r.width / this.el.offsetWidth || 1, b = e.currentTarget.getBoundingClientRect(), was = this.G;
        const g = this.G = { h, id: e.pointerId, el: e.currentTarget, tgt: e.target, k, x0: e.clientX, y0: e.clientY, x: (e.clientX - b.left) / k, y: (e.clientY - b.top) / k, dx: 0, dy: 0, on: false, trail: [] };
        g.px = g.x; g.py = g.y; g.quit = () => fin(true); if (was && was.h.off && was.h !== h) was.h.off(was); if (h.down) h.down(g);
        if (h.now) { grab(g); h.start('', g); } else if (h.hold) g.wait = setTimeout(() => { if (this.G === g && !g.on && h.hold(g)) grab(g); }, h.wait ? h.wait(g) : 140);
      },
      move: (e) => {
        const g = this.G;
        if (!g || g.h !== h || e.pointerId !== g.id) return;
        g.dx = (e.clientX - g.x0) / g.k; g.dy = (e.clientY - g.y0) / g.k; g.x = g.px + g.dx; g.y = g.py + g.dy;
        if (!g.on) {
          if (Math.hypot(g.dx, g.dy) < 7) return;
          clearTimeout(g.wait);
          const go = h.start(Math.abs(g.dx) > Math.abs(g.dy) ? 'x' : 'y', g);
          if (go === false) { this.G = null; if (h.off) h.off(g); return; }
          if (go === null) { g.far = true; return; }   // not the way it wants yet, and too far to be a tap
          grab(g);
        }
        g.trail.push([performance.now(), g.dx, g.dy]); if (g.trail.length > 8) g.trail.shift();
        h.move(g);
      },
      up: () => fin(false), cancel: () => fin(true)
    };
  }
  // the app was left with a finger still down. An iPhone doesn't always say the touch is over, and whatever was held would stay held
  cutOff() { if (this.G) this.G.quit(); this.releaseNum(); }
  // where swiping up leaves the app
  edge(e) { return e.clientY > window.innerHeight - Math.max(20, this.under || 0); }
  spin(e) {
    const q = this.nd;
    if (!q) return;
    const k = this.el.getBoundingClientRect().width / this.el.offsetWidth || 1, up = (q.y - e.clientY) / k;
    if (!q.on) {
      if (Math.abs(up) < (q.key === 'rng' ? 16 : 6)) return;   // the time range sits where a thumb swipes between lifts, so it waits to see which way that's going
      q.on = this.dragged = true; q.y = e.clientY;
      return this.openRoll(q.key);
    }
    const d = this.d, p = q.p + up / d.px, s = this.sp('roll');
    s.on = false; s.v = 0; s.x = p < d.lo ? d.lo - (d.lo - p) * 0.25 : p > d.hi ? d.hi + (p - d.hi) * 0.25 : p;
    this.drawRoll();
    q.trail.push([performance.now(), s.x]);
    if (q.trail.length > 8) q.trail.shift();
  }
  openRoll(key) {
    const c = this.cfg(key), v0 = c.v;
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    const part = (String(v0).split('.')[1] || '').length;   // 147.5 keeps its half while it moves
    this.d = { ...c, key, v0, dec: Math.max(c.dec || 0, c.words ? 0 : part), lo: -Math.floor(Math.max(0, v0 - c.min) / c.step + 1e-6), hi: Math.floor((c.max - v0) / c.step + 1e-6) };
    const s = this.sp('roll'); Object.assign(s, { x: 0, v: 0, t: 0, on: false, done: null, e: 0.02 });
    Object.assign(this.sp('spread'), { x: 0, v: 0, done: null });
    this.at = 0;
    this.to('spread', 1, { k: 360, c: 34 });
    this.val = v0;
    this.setState({ roll: { key, at: 0 }, tune: false });
  }
  // A number being dragged turns over like a car's odometer: every digit keeps its size and its place, and only
  // the digits that change slide. The value before and the value after sit small above and below it.
  buildRoll(box, d) {
    const cs = getComputedStyle(box), pen = document.createElement('canvas').getContext('2d'), wide = {}, make = (up, css) => { const e = document.createElement('span'); e.style.cssText = css; up.append(e); return e; };
    pen.font = cs.fontWeight + ' 100px ' + cs.fontFamily;
    '0123456789'.split('').forEach((c) => { wide[c] = pen.measureText(c).width / 100 - 0.02; });
    wide['.'] = 0.2; wide.tab = Math.max(...'0123456789'.split('').map((c) => wide[c])) - 0.012;
    box.textContent = '';
    const sink = (SINK / PART - SINK).toFixed(3) + 'em', face = (low) => 'position:absolute;inset:' + (low ? sink + ' 0 -' + sink : '0') + ';text-align:' + (d.words ? 'left' : 'center') + ';white-space:pre;will-change:transform';
    const whole = d.words ? 0 : String(Math.floor(d.max)).length, spots = d.words ? 1 : whole + (d.dec ? d.dec + 1 : 0);
    const reels = [-1, 0, 1].map((off) => {
      const el = make(box, 'position:absolute;inset:0;display:flex;justify-content:' + (d.words ? 'flex-start' : 'center') + ';letter-spacing:0;white-space:pre;will-change:transform;transform-origin:' + (d.words ? '0' : '50%') + ' 50%;' + (off ? 'opacity:0;transition:opacity .18s' : ''));
      if (d.pre) make(el, 'flex:none').textContent = d.pre;
      const cols = Array.from({ length: spots }, (_, i) => { const low = d.low && i >= whole, c = make(el, 'position:relative;flex:none;height:100%;overflow:hidden;' + (low ? 'font-size:' + PART + 'em;' : '') + (d.words ? 'width:100%' : 'width:0;padding:0 .03em;margin:0 -.03em')); return { c, a: make(c, face(low)), b: make(c, face(low)), w: -1 }; });
      if (d.post) make(el, 'flex:none').textContent = d.post;
      return { off, el, cols };
    });
    return { d, reels, wide, whole };
  }
  face(k) {   // the characters shown at step k, one for each column
    const d = this.d, v = Math.round((d.v0 + k * d.step) * 100) / 100;
    if (d.words) return [d.fmt(v)];
    const [n, f] = v.toFixed(d.dec || 0).split('.');
    return (n.padStart(this.roll.whole, ' ') + (f ? '.' + f : '')).split('');
  }
  drawRoll() {
    const q = this.state.roll, d = this.d;
    if (!q || !d) return;
    const x = this.sp('roll').x, at = Math.min(d.hi, Math.max(d.lo, Math.round(x)));
    if (at !== this.at) { this.at = at; const v = Math.round((d.v0 + at * d.step) * 100) / 100; this.val = v; this.setState((st) => ({ ...d.put(v, st), roll: { key: d.key, at } })); }
    const box = this.$(d.box), o = this.sp('spread').x;
    if (!box) return;
    if (!this.roll || this.roll.d !== d || !box.firstChild) { this.roll = this.buildRoll(box, d); this.speed = 0; this.rx = x; this.rt = 0; }
    // The faster it goes, the quicker each digit snaps over, so what's on screen is always whole digits you can read
    const now = performance.now(), dt = now - this.rt;
    if (dt > 0) { const v = this.rt && dt < 80 ? Math.abs(x - this.rx) / dt * 1000 : 0; this.speed += (v - this.speed) * Math.min(1, dt / 50); this.rx = x; this.rt = now; }
    clearTimeout(this.calm);
    if (this.speed > 1) this.calm = setTimeout(() => { this.speed = 0; this.rt = 0; if (this.state.roll) this.drawRoll(); }, 120);
    const { reels, wide, whole } = this.roll, cx = Math.min(d.hi, Math.max(d.lo, x)), snap = 1 + this.speed * 0.45, round = Math.round((d.v0 + at * d.step) * 100) / 100;
    const rest = d.keep || (Number.isInteger(round) ? 0 : (String(round).split('.')[1] || '').length);   // decimals still showing once it stops
    reels.forEach(({ off, el, cols }) => {
      const p = cx + off, a = Math.floor(p + 1e-6), out = Math.round(p) < d.lo || Math.round(p) > d.hi, g = Math.min(1, Math.max(0, (p - a - 0.5) * snap + 0.5)), e = g * g * (3 - 2 * g);
      el.style.transform = off ? 'translateY(' + (off * d.u * (0.8 + 0.2 * o)).toFixed(2) + 'px) scale(' + (1 - d.sh).toFixed(3) + ')' : 'translateY(' + ((cx - x) * 0.35).toFixed(3) + 'em)';
      if (off) el.style.opacity = out || this.speed > 9 ? 0 : (0.42 * o).toFixed(3);
      if (out && off) return;
      const A = this.face(Math.max(d.lo, a)), B = this.face(Math.min(d.hi, a + 1));
      cols.forEach((c, i) => {
        const s = A[i], t = B[i];
        if (c.s !== s) c.a.textContent = c.s = s;
        if (c.t !== t) c.b.textContent = c.t = t;
        const y = s === t ? 0 : e;
        if (c.y !== y) { c.y = y; c.a.style.transform = 'translateY(' + (-y * 100).toFixed(2) + '%)'; c.b.style.transform = 'translateY(' + ((1 - y) * 100).toFixed(2) + '%)'; c.a.style.opacity = Math.min(1, 1.2 - y * 1.4).toFixed(3); c.b.style.opacity = Math.min(1, y * 1.4 - 0.2).toFixed(3); }
        if (d.words) return;
        // equal widths while it's moving, so nothing shuffles sideways; true widths once it settles
        const need = (ch, m) => (ch === ' ' ? 0 : ch === '.' ? wide['.'] : wide[ch] + (wide.tab - wide[ch]) * m), show = i > whole && i - whole > rest ? o : i === whole && !rest ? o : 1;
        const w = ((need(s, o) * (1 - y) + need(t, o) * y) * show).toFixed(4);
        if (c.w !== w) { c.w = w; c.c.style.width = w + 'em'; c.c.style.opacity = show; }
      });
    });
  }
  grabNum(key, e) {
    if (e.button) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const live = this.state.roll && this.state.roll.key === key;
    if (this.state.roll && !live) this.stopRoll();
    clearTimeout(this.shutT);
    if (live) { const p = this.sp('roll'); p.on = false; p.done = null; this.sp('spread').done = null; this.to('spread', 1); }
    this.nd = { key, y: e.clientY, p: live ? this.sp('roll').x : 0, on: !!live, trail: [] };
    this.dragged = !!live;
  }
  releaseNum() {
    const q = this.nd, d = this.d, s = this.sp('roll');
    this.nd = null;
    if (!q || !q.on || !d) return;
    const now = performance.now(), t = q.trail.filter((x) => now - x[0] < 90);
    let v = t.length > 1 ? (t[t.length - 1][1] - t[0][1]) / Math.max(0.016, (t[t.length - 1][0] - t[0][0]) / 1000) : 0;
    v = Math.max(-45, Math.min(45, v)); s.v = v;
    s.done = () => { this.shutT = setTimeout(() => this.closeRoll(), 90); };
    this.to('roll', Math.min(d.hi, Math.max(d.lo, Math.round(s.x + v * 0.14))), { k: 150, c: 24.5 });
  }
  // the value is saved once, when the number comes to rest
  keepRoll() { const d = this.d; if (d && d.save && this.val !== d.v0) { d.save(this.val); d.v0 = this.val; } }
  closeRoll() { this.keepRoll(); this.sp('spread').done = () => this.setState({ roll: null, tmp: null }); this.to('spread', 0, { k: 520, c: 46 }); }
  stopRoll() {
    clearTimeout(this.shutT); this.nd = null;
    ['roll', 'spread'].forEach((n) => { const s = this.sp(n); s.on = false; s.done = null; });
    if (this.state.roll) { this.keepRoll(); this.setState({ roll: null, tmp: null }); }
  }
  tapNum(e) { if (!this.dragged) e.currentTarget.querySelector('input').focus(); }
  arrows(up, down) { return (e) => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); (e.key === 'ArrowUp' ? up : down)(); } }; }
}
