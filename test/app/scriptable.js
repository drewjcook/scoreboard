/* Stands in for Scriptable, the iPhone app that runs public/widget.js, so a test can run the real script and see what it draws.
   It lays things out about the way iPhone does. The letters are the app's own, not iPhone's, and a real Lock Screen is the only place to see the real thing. */
(() => {
  const faces = { 'HelveticaNeue-CondensedBlack': [900, "'Sofia Sans Condensed'"], 'HelveticaNeue-CondensedBold': [700, "'Sofia Sans Condensed'"] };
  class Color { constructor(hex, a = 1) { const n = parseInt(hex.slice(1), 16); this.css = 'rgba(' + [n >> 16, n >> 8 & 255, n & 255, a].join() + ')'; } }
  class Font { constructor(name, size) { if (!faces[name]) throw Error('no font called ' + name); this.css = faces[name][0] + ' ' + size + 'px ' + faces[name][1]; this.size = size; } }
  class Size { constructor(width, height) { Object.assign(this, { width, height }); } }
  class Point { constructor(x, y) { Object.assign(this, { x, y }); } }
  class Rect { constructor(x, y, width, height) { Object.assign(this, { x, y, width, height }); } }
  class Path { constructor() { this.p = new Path2D(); } addLines(a) { a.forEach((q, i) => (i ? this.p.lineTo(q.x, q.y) : this.p.moveTo(q.x, q.y))); } closeSubpath() { this.p.closePath(); } }
  class DrawContext {
    constructor() { this.c = document.createElement('canvas'); this.g = this.c.getContext('2d'); }
    set size(s) { this.s = s; this.c.width = s.width * 3; this.c.height = s.height * 3; this.g.scale(3, 3); }
    setFillColor(c) { this.fillC = c.css; } fillRect(r) { this.g.fillStyle = this.fillC; this.g.fillRect(r.x, r.y, r.width, r.height); }
    addPath(p) { this.p = p.p; } fillPath() { this.g.fillStyle = this.fillC; this.g.fill(this.p); }
    setFont(f) { this.f = f; } setTextColor(c) { this.textC = c.css; } setTextAlignedCenter() { this.mid = true; }
    drawTextInRect(t, r) { const g = this.g; g.font = this.f.css; g.fillStyle = this.textC; g.textAlign = 'center'; g.fillText(t, r.x + r.width / 2, r.y + this.f.size * 0.95); (this.words = this.words || []).push({ t, w: g.measureText(t).width, y: r.y + this.f.size * 0.6, h: this.f.size * 0.72 }); }   // letters start 0.95 of the size down, as they do in Helvetica Neue
    getImage() { return { c: this.c, s: this.s, words: this.words }; }
  }
  const css = (e, o) => Object.assign(e.style, o);
  class Box {
    constructor(e, down) { this.e = e; this.down = down; css(e, { display: 'flex', flexDirection: down ? 'column' : 'row', alignItems: down ? 'flex-start' : 'center', minWidth: 0, flex: 'none', maxWidth: '100%', whiteSpace: 'nowrap', boxSizing: 'border-box' }); }
    kid(tag = 'div') { const k = document.createElement(tag); this.e.append(k); return k; }
    addStack() { const b = new Box(this.kid(), false); if (this.down) css(b.e, { alignSelf: 'stretch' }); return b; }
    layoutVertically() { this.down = true; css(this.e, { flexDirection: 'column', alignItems: 'flex-start' }); }
    topAlignContent() { css(this.e, { alignItems: 'flex-start' }); } centerAlignContent() { css(this.e, { alignItems: 'center' }); } bottomAlignContent() { css(this.e, { alignItems: 'flex-end' }); }
    set spacing(n) { css(this.e, { gap: n + 'px' }); }
    setPadding(t, l, b, r) { css(this.e, { padding: [t, r, b, l].join('px ') + 'px' }); }
    addSpacer(n) { css(this.kid(), n === undefined ? { flex: '1 1 0' } : { flex: 'none', [this.down ? 'height' : 'width']: n + 'px' }); }
    addText(t) { if (typeof t !== 'string') throw Error('addText takes words'); const e = this.kid(); e.textContent = t; e.dataset.t = 1; css(e, { lineHeight: 1.2, flex: 'none' }); return { set font(f) { css(e, { font: f.css, lineHeight: 1.2 }); }, set textColor(c) { css(e, { color: c.css }); }, set lineLimit(n) {}, set minimumScaleFactor(n) { e.dataset.min = n; } }; }
    addImage(i) { i.c.words = i.words; css(i.c, { display: 'block', width: '100%', maxHeight: '100%', objectFit: 'contain', aspectRatio: i.s.width + '/' + i.s.height, flex: 'none' }); this.e.append(i.c); return { applyFittingContentMode() {} }; }
  }
  // runs the script the way a widget does, and hands back the words in it and anything that doesn't fit
  window.widget = async (source, { family, word = '', w, h, x = 0, y = 0, dead = false, on = document.body }) => {
    const out = {}, face = document.createElement('div'); css(face, { position: 'absolute', left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px', overflow: 'hidden', display: 'flex' }); on.append(face);
    class ListWidget extends Box { constructor() { super(document.createElement('div'), true); css(this.e, { width: '100%', height: '100%', justifyContent: 'center' }); } set backgroundColor(c) { css(this.e, { background: c.css }); } set refreshAfterDate(d) { out.again = d - Date.now(); } }
    class Request { constructor(url) { this.url = url; } async loadString() { if (dead) throw Error('offline'); const r = await fetch(this.url, { credentials: 'omit' }); this.response = { statusCode: r.status }; return r.text(); } }
    const kept = window.kept = window.kept || {}, FileManager = { local: () => ({ documentsDirectory: () => '/docs', joinPath: (a, b) => a + '/' + b, writeString: (p, t) => { kept[p] = t; }, readString: (p) => { if (!(p in kept)) throw Error('no file'); return kept[p]; } }) };
    const Script = { setWidget: (q) => { out.set = q; }, complete: () => { out.done = true; } }, all = { args: { widgetParameter: word || null }, config: { runsInWidget: true, widgetFamily: family }, Color, Font, Size, Point, Rect, Path, DrawContext, ListWidget, Request, FileManager, Script };
    await document.fonts.load("900 20px 'Sofia Sans Condensed'"); await document.fonts.load("700 20px 'Sofia Sans Condensed'");
    await new (Object.getPrototypeOf(async () => {}).constructor)(...Object.keys(all), source)(...Object.values(all));
    face.append(out.set.e);
    face.querySelectorAll('[data-min]').forEach((e) => { const px = parseFloat(getComputedStyle(e).fontSize), fits = () => [...face.querySelectorAll('div')].every((q) => q.scrollWidth <= q.clientWidth + 0.5); let k = 1; while (!fits() && k > +e.dataset.min) { k -= 0.02; e.style.fontSize = px * k + 'px'; } });
    const f = face.getBoundingClientRect(), box = [...face.querySelectorAll('[data-t], canvas')].map((e) => e.getBoundingClientRect());
    return { words: [...face.querySelectorAll('[data-t]')].map((e) => e.textContent).concat([...face.querySelectorAll('canvas')].flatMap((c) => (c.words || []).map((q) => q.t))), again: out.again, done: !!out.done, fits: box.every((r) => r.left >= f.left - 0.5 && r.right <= f.right + 0.5 && r.top >= f.top - 0.5 && r.bottom <= f.bottom + 0.5), inRing: [...face.querySelectorAll('canvas')].every((c) => (c.words || []).every((q) => [q.y - q.h / 2, q.y + q.h / 2].every((y) => q.w / 2 <= Math.sqrt(Math.max(0, 61 ** 2 - (y - 76) ** 2))))), high: box.length ? Math.max(...box.map((r) => r.bottom)) - Math.min(...box.map((r) => r.top)) : 0, small: Math.min(99, ...[...face.querySelectorAll('[data-t]')].map((e) => parseFloat(getComputedStyle(e).fontSize))) };
  };
})();
