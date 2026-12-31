/* What a muscle's sets were, and when. Opens from Sets a week on Trends, for you or for a friend, and goes back as far as that does.
   Every exercise has its own line through time. A block is one set, stacked on the day it was done, or on its week once days are too thin to see.
   A finger along the lines reads one day at a time, and only ever stops on days that have something. A tap keeps a day until the next tap. */
const ROOMY = 138, TIGHT = 66;   // the tallest and shortest an exercise's line can be. More than fit, and they scroll
const DAYS_FIT = 56;   // as many days as get a place of their own

class Muscle extends Week {
  // ----------------- the sets, in columns: 0 is the oldest and N - 1 has today in it
  muscleSets() {
    const { m } = this.state.mus, span = this.span('sets');
    return this.memo('setsof ' + m + ' ' + span, () => {
      const S = Stats.muscle(this.tWorks(), this.tData().days, this.now, span, m), all = Math.max(DAYS_FIT, Math.min(span, S.age)), wide = all <= DAYS_FIT ? 1 : 7 * Math.ceil(all / 7 / 60), N = Math.ceil(all / wide), sum = {};
      const ex = S.ex.map((x) => {
        const at = {};
        Object.keys(x.at).map(Number).sort((a, b) => b - a).forEach((ago) => { const c = N - 1 - Math.floor(ago / wide), d = x.at[ago], o = at[c] = at[c] || { k: 0, s: null }; o.k += d.k; if (d.s) o.s = o.s ? Stats.finest([o.s, d.s]) : d.s; sum[c] = (sum[c] || 0) + d.k; });
        return { ...x, at, on: Object.keys(at).map(Number).sort((a, b) => a - b) };
      });
      // a block is as wide as the shortest break any one exercise had, up to a week, so none ever touch
      const gap = wide > 1 ? 1 : Math.min(7, ...ex.flatMap((x) => x.on.slice(1).map((c, i) => c - x.on[i])));
      return { ex, v: S.v, N, wide, gap, sum, on: Object.keys(sum).map(Number).sort((a, b) => a - b), most: Math.max(1, ...ex.flatMap((x) => x.on.map((c) => x.at[c].k))) };
    });
  }
  perWeek(v) { return v > 0 && v < 0.5 ? '<1' : String(Math.round(v)); }
  colDays(c, G) { const to = Stats.num(this.now) - (G.N - 1 - c) * G.wide; return [Stats.key(to - G.wide + 1), Stats.key(to)]; }   // the first and last day in a column
  colWords(c, G) {
    const [a, b] = this.colDays(c, G); if (G.wide === 1) return this.dated(b, 'long');
    const short = { month: 'short', day: 'numeric' }; return words(a, short) + ' to ' + words(b, b.slice(0, 4) === this.now.slice(0, 4) ? short : { ...short, year: 'numeric' });
  }

  // ----------------- where everything goes, on any phone
  muscleRoom(G) {
    const H = this.H - this.low, big = H >= 720, fs = big ? 158 : 118, nh = big ? 126 : 94, top = 70 + nh + (big ? 40 : 18), foot = 36, free = H - top - foot, n = G.ex.length, over = n * TIGHT > free;
    const each = over ? free / (Math.floor(free / TIGHT - 0.5) + 0.5) : Math.min(ROOMY, free / Math.max(1, n));   // half of one shows at the bottom when there are more
    const wide = this.W - 40, step = wide / Math.max(1, G.N - 1), air = Math.min(4, Math.max(1.2, G.gap * step * 0.16)), w = (G.gap * step - air) / (1 + G.gap / Math.max(1, G.N - 1));
    const loose = each >= 100, text = loose ? 48 : 36, foots = loose ? 12 : 8, room = Math.floor(each - 3 - text - foots), unit = Math.min(16, room / G.most);
    return { big, fs, nh, top, free, over, each, tall: over ? free : each * n, w, slide: wide - w, loose, foots, room, unit, sizes: loose ? [30, 34, 24] : [26, 28, 21] };   // sizes: a name, a set, how many sets
  }
  colX(c, G, R) { return c / Math.max(1, G.N - 1) * R.slide; }   // the left of a block
  stackPath(x, c, G, R) {   // one block for every set, or one solid one when there are too many to tell apart
    const k = x.at[c].k, l = this.colX(c, G, R), one = (y, h) => 'M' + l.toFixed(2) + ' ' + y.toFixed(2) + 'h' + R.w.toFixed(2) + 'v' + h.toFixed(2) + 'h-' + R.w.toFixed(2) + 'z', air = R.unit >= 12 ? 3 : R.unit >= 8 ? 2 : 1.3;
    return R.unit < 3.5 ? one(R.room - k * R.unit, k * R.unit) : Array.from({ length: k }, (_, i) => one(R.room - (i + 1) * R.unit + air, R.unit - air)).join('');
  }

  // ----------------- opening and closing: the bar that was tapped grows into the page, and the page goes back into it
  openMuscle(m) {
    if (this.state.mus || this.noClick) return;
    this.stopRoll(); this.place('muDrop', 0); this.muOut = false;
    this.after = () => { this.growMuscle(false); this.growSets(170); };
    this.setState({ mus: { m } });
  }
  growMuscle(back) {
    const bar = this.$('mb-' + this.state.mus.m), page = this.$('muBack'), all = this.$('muIn'), q = bar && this.box(bar);
    if (!page || !q || !q.w || q.y < 0 || q.y + q.h > this.H) return null;
    const small = { transform: 'translate(' + q.x.toFixed(2) + 'px,' + q.y.toFixed(2) + 'px) scale(' + (q.w / this.W).toFixed(5) + ',' + (q.h / this.H).toFixed(5) + ')' }, L = [small, { transform: 'none' }], F = [{ opacity: 0 }, { opacity: 1 }];
    this.move(all, back ? F.reverse() : F, back ? { duration: 110, easing: 'linear', fill: 'both' } : { duration: 170, delay: 110, easing: 'linear' });
    return this.move(page, back ? L.reverse() : L, back ? { duration: 260, delay: 40, easing: 'cubic-bezier(.4,0,.15,1)', fill: 'both' } : { duration: 320, easing: 'cubic-bezier(.3,.9,.2,1)' });
  }
  growSets(wait) { this.el.querySelectorAll('[data-a="muDays"] svg').forEach((e, i) => this.move(e, [{ transform: 'scaleY(0)' }, { transform: 'none' }], { duration: 340, delay: wait + Math.min(i, 8) * 36, easing: 'cubic-bezier(.22,1.18,.36,1)' })); }
  shutMuscle() { this.muOut = false; this.setState({ mus: null }); }
  closeMuscle() {
    if (!this.state.mus || this.muOut) return;
    this.muOut = true; const a = this.growMuscle(true); if (a) { a.onfinish = () => this.shutMuscle(); return; }
    this.sinkMuscle({ k: 340, c: 36 });
  }
  sinkMuscle(o) { this.sp('muDrop').done = () => this.shutMuscle(); this.to('muDrop', 1, { ...o, e: 0.004 }); }
  sunk(g, v) { if (!v.cancel && (g.dy > 130 || (g.dy > 24 && v.vy > 500))) this.sinkMuscle({ k: 300, c: 34 }); else this.to('muDrop', 0, { k: 420, c: 32, e: 0.001 }); }
  drawMuscle() { const page = this.$('muscle'), drop = this.sp('muDrop', 0).x; if (page) page.style.transform = drop ? 'translateY(' + (drop * 100).toFixed(3) + '%)' : 'none'; }

  // ----------------- a finger
  pickSets(at) { const s = this.state.mus; if (s && s.at !== at) this.setState({ mus: { ...s, at } }); }
  nearSets(g) {   // the closest day with something on it, out of the exercises that are on the screen
    const G = this.muscleSets(), R = this.muscleRoom(G), x = g.x - 20 - R.w / 2, up = R.over ? this.$('muDays').scrollTop : 0, see = G.ex.filter((_, i) => (i + 1) * R.each > up + 20 && (i + 0.5) * R.each < up + R.tall), on = [...new Set(see.flatMap((q) => q.on))]; if (!on.length) return undefined;
    return on.reduce((a, c) => (Math.abs(this.colX(c, G, R) - x) < Math.abs(this.colX(a, G, R) - x) ? c : a));
  }
  muscleTopG() {   // down to close, and a tap goes back to the average
    return { start: (axis) => (axis === 'y' ? undefined : null), move: (g) => this.place('muDrop', Math.max(0, g.dy) / this.H), end: (g, v) => this.sunk(g, v), tap: () => this.pickSets(undefined) };
  }
  muscleG() {
    const read = (g) => this.pickSets(this.nearSets(g)), fits = () => !this.muscleRoom(this.muscleSets()).over;
    return {
      wait: () => HOLD, hold: (g) => { read(g); return true; },
      start: (axis, g) => { g.way = axis; if (axis === 'x') read(g); else if (!fits()) return null; },   // when they scroll, up and down is the browser's
      move: (g) => { if (g.way === 'y') this.place('muDrop', Math.max(0, g.dy) / this.H); else read(g); },
      end: (g, v) => { if (g.way === 'y') this.sunk(g, v); else this.pickSets(undefined); },
      tap: (g) => { const at = this.nearSets(g); this.pickSets(at === this.state.mus.at ? undefined : at); }
    };
  }
  widerSets() {   // how far back, the same choice as on Trends
    if (this.noClick) return;
    const L = this.frames('sets'), p = this.$('muDays'); if (p) p.scrollTop = 0;
    this.after = () => { this.growSets(0); this.move(this.$('muFr'), [{ transform: 'translateY(60%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 200, easing: 'cubic-bezier(.2,1.1,.3,1)' }); };
    this.setState({ ...this.setFrame('sets', (this.frameAt('sets') + 1) % L.length), mus: { m: this.state.mus.m } });
  }

  // the names and blocks, which a finger never changes. Measured once: a name is as big as fits beside the widest thing that can be said about any of its days
  setsDrawn(G, R) {
    return this.memo('setsdrawn ' + [this.state.mus.m, this.span('sets'), this.W, R.each, R.top], () => G.ex.map((q) => {
      const [name, best, few] = R.sizes, wide = this.W - 40 - 24 - this.wideAs('00 sets', few) - Math.max(0, ...q.on.map((c) => this.wideAs(this.bestOf(q, c), best)));
      return { fs: Math.max(19, Math.min(name, Math.floor(wide / this.wideAs(q.n, 1)))) + 'px', d: q.on.map((c) => this.stackPath(q, c, G, R)).join('') };
    }));
  }
  bestOf(x, c) { const d = x.at[c]; return d && d.s ? this.setWords(x.kind, d.s.s) : ''; }
  muscleVals() {
    const s = this.state.mus; if (!s) return { muOn: false };
    const G = this.muscleSets(), R = this.muscleRoom(G), L = this.setsDrawn(G, R), px = (n) => (Math.round(n * 100) / 100) + 'px', at = G.on.includes(s.at) ? s.at : undefined, one = at !== undefined, W = this.W, frame = this.frames('sets')[this.frameAt('sets')], span = this.inWords(frame), name = MUSCLE[s.m], few = this.perWeek(G.v), low = !one && few === '<1';
    const much = one ? G.sum[at] : low ? 1 : Math.round(G.v), N = this.reel(much, 3), x = 16 + ((low ? this.wideAs('<', 1) : 0) + N.reduce((a, q) => a + parseFloat(q.w), 0)) * R.fs + 13, when = one ? this.colWords(at, G) : '';
    const cap1 = one ? (much === 1 ? 'set' : 'sets') + (G.wide === 1 ? ' on' : ' from') : 'sets a week', room = W - x - 12, capFs = Math.min(this.snug(cap1, room), this.snug(one ? when : 'over ' + span, room));
    const told = () => when + ': ' + G.ex.filter((q) => q.at[at]).map((q) => q.n + ', ' + plural(q.at[at].k, 'set') + (q.at[at].s ? ', best ' + this.bestOf(q, at) : '')).join('; ');
    return {
      muOn: true, muOff: () => { if (!this.noClick) this.closeMuscle(); }, muNext: () => this.widerSets(), muFrSay: 'Time range, ' + frame,
      mu: {
        n: name, c: COLOR[s.m], low: low ? '<' : '', cap1, span, when, one, avg: !one, none: !G.ex.length, some: G.ex.length > 0, noneT: 'No sets in the last ' + frame.replace(/^1 /, '') + '.', from: words(this.colDays(0, G)[0], G.N * G.wide > 200 ? { month: 'short', year: 'numeric' } : { month: 'short', day: 'numeric' }),
        fs: px(R.fs), nh: px(R.nh), top: px(R.top), x: 'translateX(' + x.toFixed(1) + 'px)', capY: px(R.nh - (R.big ? 14 : 6)), capFs: px(capFs), tall: px(R.tall), foot: px(R.top + R.tall), over: R.over, scroll: R.over ? 'auto' : 'hidden', touch: R.over ? 'pan-y' : 'none',
        box: '0 0 ' + (W - 40) + ' ' + R.room, w: px(W - 40), h: px(R.room), dim: one ? 0.2 : 1, pad: px(R.foots), rowH: px(R.each), gap: R.loose ? '9px' : '5px', bestFs: px(R.sizes[1]), setsFs: px(R.sizes[2])
      },
      muN: N, muKeys: G.on.length, muKeyAt: one ? G.on.indexOf(at) : G.on.length, muKey: (e) => this.pickSets(G.on[+e.target.value]), muSay: one ? told() : name + ', ' + few + ' sets a week over ' + span,
      muEx: G.ex.map((q, i) => { const d = one ? q.at[at] : null; return { id: q.n, n: q.n, ...L[i], v: d ? this.bestOf(q, at) : one ? '' : this.perWeek(q.v), k: d ? plural(d.k, 'set') : '', o: one && !d ? 0.3 : 1, lit: d ? this.stackPath(q, at, G, R) : 'M0 0' }; })
    };
  }
}
