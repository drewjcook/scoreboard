/* What's in a food that's made of several things, one line each, so one can be changed, taken out or added.
     mix   on a saved food, and on what was eaten when that day's wasn't quite the same: [{ n: 'White rice', c, p, k, s, u, fi, su, na, g: 158, cup: 158, by: 'cup', q: 1 }]
           The numbers and the weight are for the amount Claude gave, and q is how much of that there is now: 0.5 is half.
           cup: what one cup of it weighs. un and ct: ["egg", "eggs"] and how many. by: how it's measured. as: how someone chose to measure it instead. dim, only while it's open: a photo didn't show how much
   A food's own numbers are always all of it added up, so nothing else in the app has to know about this */
const CUPS = { cup: 1, tbsp: 16, tsp: 48 };
const NAMED = { cup: ['cup', 'cups', 'cup', 'cups', 'Cups'], tbsp: ['tbsp', 'tbsp', 'tbsp', 'tbsp', 'Tbsp'], tsp: ['tsp', 'tsp', 'tsp', 'tsp', 'Tsp'], oz: ['oz', 'oz', 'ounce', 'ounces', 'Ounces'], g: ['g', 'g', 'gram', 'grams', 'Grams'], fl: ['fl oz', 'fl oz', 'fl oz', 'fl oz', 'Fl oz'], ml: ['ml', 'ml', 'ml', 'ml', 'ml'] };   // one and many in the list, one and many when it's open, and the button
const SAID = { cup: 'cup', cups: 'cup', tbsp: 'tbsp', tbsps: 'tbsp', tablespoon: 'tbsp', tablespoons: 'tbsp', tsp: 'tsp', tsps: 'tsp', teaspoon: 'tsp', teaspoons: 'tsp', oz: 'oz', ounce: 'oz', ounces: 'oz', g: 'g', gram: 'g', grams: 'g', 'fl oz': 'fl', 'fluid ounce': 'fl', 'fluid ounces': 'fl', ml: 'ml' };
const HALVES = { '\u00bd': 0.5, '\u00bc': 0.25, '\u00be': 0.75 };
const FEW = 14, cent = (v) => Math.round(v * 100) / 100;
// the ways to measure one, four at most, and how many of each there are in the amount Claude gave
const waysOf = (i) => (!i.g ? ['x'] : (i.ct ? ['x'] : !i.cup ? [] : i.g / i.cup >= 0.2 ? ['cup', 'tbsp'] : ['tbsp', 'tsp']).concat(i.ml ? ['fl', 'ml'] : ['oz', 'g']));
const wayOf = (i) => { const w = waysOf(i); return w.includes(i.as) ? i.as : w.includes(i.by) ? i.by : w[0]; };
const allOf = (i, w) => (w === 'x' ? i.ct || 1 : CUPS[w] ? i.g / i.cup * CUPS[w] : w === 'oz' ? i.g / 28.3495 : w === 'fl' ? i.g / 29.5735 : i.g);
const muchOf = (i, w = wayOf(i)) => { const v = allOf(i, w) * i.q; return w === 'g' || w === 'ml' ? Math.round(v * (v < 10 ? 10 : 1)) / (v < 10 ? 10 : 1) : cent(v); };
// how far a tap and a drag move it
const pace = (i, w) => { const all = allOf(i, w); return w === 'cup' ? { by: 0.25, step: 0.25, dec: 2, max: 99 } : w === 'x' ? { by: all >= 4 ? 1 : 0.5, step: 0.5, dec: 1, max: 99 } : w === 'g' || w === 'ml' ? { by: all <= 15 ? 1 : all < 50 ? 5 : 10, step: all < 50 ? 1 : 5, dec: 0, max: 3000 } : { by: 0.5, step: 0.5, dec: 1, max: 99 }; };
// 1.5 is 1½. Anything that isn't close to a quarter stays a number
const inParts = (v, w) => { const n = Math.floor(v + 0.02), r = v - n, f = Math.abs(r) < 0.02 ? '' : Math.abs(r - 0.25) < 0.02 ? '\u00bc' : Math.abs(r - 0.5) < 0.02 ? '\u00bd' : Math.abs(r - 0.75) < 0.02 ? '\u00be' : null; return w === 'g' || w === 'ml' || f === null || (!n && !f) ? String(v < 1 ? cent(v) : Math.round(v * 10) / 10) : (n || (f ? '' : 0)) + f; };
const wordFor = (i, w, v, open) => (w === 'x' ? i.un || ['serving', 'servings'] : NAMED[w].slice(open ? 2 : 0))[v < 1.05 ? 0 : 1];   // 1.04 shows as 1
const inIt = (mix) => mix.filter((i) => i.q > 0);
const sameMix = (a, b) => !!a && !!b && a.length === b.length && a.every((i, k) => i.n === b[k].n && i.c === b[k].c && Math.abs(i.q - b[k].q) < 0.002);
// everything in it added up. A number that one of them doesn't have can't be known for the whole
const addUp = (mix) => {
  const on = inIt(mix), o = {}, sum = (f) => on.reduce((a, i) => a + i[f] * i.q, 0);
  FIELDS.forEach((f) => { if (on.every((i) => i[f] !== undefined)) o[f] = f === 'c' || f === 'na' ? Math.round(sum(f)) : Math.round(sum(f) * 10) / 10; });
  if (on.every((i) => i.g)) o.g = Math.round(sum('g')) || 1;
  return o;
};
// the food with other things in it, and its own numbers to match
const remade = (food, mix) => { const f = { ...food, mix }; FIELDS.concat('g').forEach((k) => delete f[k]); return { ...f, ...addUp(mix) }; };
const whole = (m) => ({ ...bite(m), ...(m.un ? { un: m.un } : {}), mix: m.mix });   // a line for a day that had its own version

class Mix extends Food {
  // ----------------- what Claude says is in it, kept only if every line makes sense
  bit(g) {
    if (!g || typeof g !== 'object') return null;
    const i = { n: String(g.name || '').trim().slice(0, 26), c: amount(g.calories, 9999), p: amount(g.protein, 999), ...claudes(g) }, a = +g.amount, w = String(g.unit || '').trim().toLowerCase(), by = SAID[w], one = w.slice(0, 14);
    let gr = +g.grams > 0 && +g.grams <= 3000 ? +g.grams : 0;
    if (!i.n || i.c === undefined || i.p === undefined || !(a > 0 && a <= 3000)) return null;
    FIELDS.forEach((f) => { if (i[f] === undefined) delete i[f]; });
    if (by === 'oz') gr = a * 28.3495; else if (by === 'g' || by === 'ml') gr = a; else if (by === 'fl') gr = a * 29.5735;
    if (gr) i.g = cent(gr);
    if (by === 'ml' || by === 'fl') i.ml = 1;
    if (CUPS[by] && gr) i.cup = cent(gr / a * CUPS[by]); else if (by && gr && !i.ml && +g.cup >= 10 && +g.cup <= 600) i.cup = +g.cup;
    if (!by || (CUPS[by] && !gr)) { i.un = [one || 'serving', String(g.units || '').trim().toLowerCase().slice(0, 14) || (one || 'serving') + 's']; i.ct = cent(a); }
    i.by = i.un ? 'x' : by; i.q = 1;
    const as = this.asBefore(i.n); if (as && waysOf(i).includes(as)) i.as = as;
    return i;
  }
  // The lines have to come to what the whole food is, which can be a restaurant's own number, so they're moved to fit it
  bits(list, m) {
    if (!Array.isArray(list) || list.length < 2 || list.length > FEW) return null;
    const mix = list.map((g) => this.bit(g)); if (mix.some((i) => !i)) return null;
    FIELDS.forEach((f) => {
      const sum = mix.every((i) => i[f] !== undefined) ? mix.reduce((a, i) => a + i[f], 0) : 0, by = sum && m[f] !== undefined ? m[f] / sum : 0;
      if (by > 0.4 && by < 2.5) mix.forEach((i) => { i[f] = cent(i[f] * by); });
    });
    return mix;
  }
  checked(g0) { const m = super.checked(g0), mix = m && this.bits(g0.parts, m); if (mix) m.mix = mix; return m; }
  // someone who measures chicken in grams wants the next chicken in grams too
  asBefore(n) { const key = gist(n).join(' '); for (const m of Store.data.app.meals || []) for (const i of m.mix || []) if (i.as && gist(i.n).join(' ') === key) return i.as; return ''; }

  // ----------------- the list, open in the sheet for one food
  pot() { return this.state.scan; }
  mixPut(mix, more) { const s = this.pot(); this.setState({ scan: { ...s, item: remade(s.item, mix), ...more } }); }
  mixSet(k, patch, more) { this.mixPut(this.pot().item.mix.map((i, j) => (j === k ? { ...i, ...patch } : i)), more); }
  // The sheet stands on the bottom of the screen, so a line that opens makes it taller. Everything slides from where it was
  mixSlide(change, see) {
    const S = this.$('sheet'), L = () => [...S.querySelectorAll('[data-mixrow]')], inn = this.$('sheetIn');
    [S, ...L()].forEach((e) => (e.getAnimations ? e.getAnimations() : []).forEach((a) => a.finish()));
    const was = new Map(L().map((e) => [e.dataset.mixrow, this.box(e).y])), h = this.box(S).h;
    this.after = () => {
      const row = see !== undefined && L().find((e) => e.dataset.mixrow === String(see)), end = this.$('mixEnd');
      if (row && end) { const a = this.box(row), b = this.box(inn), low = a.y + a.h - this.box(end).y; if (low > 0) inn.scrollTop += low; else if (a.y < b.y) inn.scrollTop -= b.y - a.y; }
      const grow = this.box(S).h - h, now = L().map((e) => [e, this.box(e).y]), how = { duration: 240, easing: 'cubic-bezier(.2,.8,.2,1)' };
      if (grow) this.move(S, [{ transform: 'translateY(' + grow + 'px)' }, { transform: 'none' }], how);
      now.forEach(([e, y]) => { const from = was.get(e.dataset.mixrow); if (from === undefined) this.move(e, [{ opacity: 0 }, { opacity: 1 }], how); else if (Math.abs(from - y - grow) > 0.5) this.move(e, [{ transform: 'translateY(' + (from - y - grow) + 'px)' }, { transform: 'none' }], how); });
    };
    change();
  }
  mixOpen(k) { if (this.noClick) return; const s = this.pot(), open = s.open === k ? null : k; this.stopRoll(); this.mixSlide(() => this.setState({ scan: { ...this.pot(), open, mixT: null, item: { ...s.item, mix: s.item.mix.map(({ dim, ...i }, j) => (dim && j !== open ? { ...i, dim } : i)) } } }), open === null ? undefined : k); }
  mixTo(v, mixT) { const s = this.pot(), i = s.item.mix[s.open]; this.mixSet(s.open, { q: v / allOf(i, wayOf(i)) }, { mixT }); }
  mixNudge(way) {
    this.stopRoll();
    const s = this.pot(), i = s.item.mix[s.open], w = wayOf(i), { by, max } = pace(i, w), v = muchOf(i), to = way < 0 ? Math.ceil(v / by - 1 - 1e-6) * by : Math.floor(v / by + 1 + 1e-6) * by;
    if (to > 0) this.mixTo(Math.min(max, to), null);
  }
  mixWay(w) { this.stopRoll(); const s = this.pot(); this.mixSet(s.open, { as: w }, { mixT: null }); }
  mixType(t) { const s = this.pot(), i = s.item.mix[s.open], { max } = pace(i, wayOf(i)), v = +t; if (v > 0 && v <= max) this.mixTo(v, t); else this.setState({ scan: { ...s, mixT: t } }); }
  mixCut(k) { if (this.noClick) return; const i = this.pot().item.mix[k]; this.stopRoll(); this.mixSlide(() => this.mixSet(k, { q: 0, was: i.q }, { open: null, mixT: null })); }
  mixBack(k) { if (this.noClick) return; const i = this.pot().item.mix[k]; this.mixSlide(() => this.mixSet(k, { q: i.was, was: undefined })); }

  // ----------------- adding one. What's been in a food before, or eaten by itself, is free. Anything else is asked about
  mixSaid(t) {
    const [, n, a, u, name] = t.trim().match(/^(?:(\d+(?:[.,]\d+)?|[\u00bc\u00bd\u00be])\s*|(an?|half(?: an?)?)\s+)(?:(cups?|tbsps?|tablespoons?|tsps?|teaspoons?|oz|ounces?|g|grams?|ml)\b)?\s*(?:of\s+)?(\S.*)$/i) || [];
    return name ? { name, n: n ? HALVES[n] || +n.replace(',', '.') : /^h/i.test(a) ? 0.5 : 1, w: u ? SAID[u.toLowerCase()] : '' } : { name: t.trim() };
  }
  // every ingredient there's ever been, then every food, as an ingredient
  mixPast() {
    const all = Store.data.app.meals || [], seen = new Map(), put = (i) => { const k = gist(i.n).join(' '); if (k && !seen.has(k)) seen.set(k, i); };
    all.forEach((m) => (m.mix || []).forEach((i) => put(i)));
    all.forEach((m) => {
      const { mix, said, code, sv, la, un, dish, ...i } = m, how = this.mixSaid((sv || '') + ' x'), by = la && (la[0] === 'g' || la[0] === 'oz') && m.g ? la[0] : '', spoon = !un && m.g && CUPS[how.w] && how.n;   // "2 tbsp" is what a serving of peanut butter is
      put({ ...i, ...(spoon ? { cup: cent(m.g / how.n * CUPS[how.w]), by: by || how.w } : { un: un || ['serving', 'servings'], ct: 1, by: by || 'x' }), q: this.usual(m) });
    });
    return [...seen.values()];
  }
  mixHits() {
    const s = this.pot(), how = this.mixSaid(s.add || ''), q = gist(how.name); if (!q.length) return [];
    const out = s.item.mix.filter((i) => !i.q).map(({ was, ...i }) => ({ ...i, q: was })), have = inIt(s.item.mix).map((i) => i.n), found = out.concat(this.mixPast().filter((i) => !out.some((o) => o.n === i.n))).filter((i) => { const w = gist(i.n); return !have.includes(i.n) && q.every((t) => w.some((x) => x.startsWith(t))); }).map((i) => {
      const w = how.w || (how.n && i.ct ? 'x' : ''); if (!how.n) return i;
      return waysOf(i).includes(w) ? { ...i, by: w, as: undefined, q: how.n / allOf(i, w) } : null;   // cups of something only ever weighed: Claude knows
    }).filter(Boolean);
    return found.map((i) => ({ i, same: gist(i.n).join(' ') === q.join(' ') })).sort((a, b) => b.same - a.same).slice(0, 3);
  }
  mixPush(i) { const mix = this.pot().item.mix.filter((o) => o.q || o.n !== i.n).concat({ ...i, ...(i.as ? {} : { as: undefined }) }); this.mixSlide(() => this.mixPut(mix, { add: '', addS: '', open: null, mixT: null }), mix.length - 1); }
  async mixAdd() {
    const s = this.pot(), text = oneLine(s.add || '').slice(0, 120); if (!text || s.addS === 'busy') return;
    const hit = this.mixHits().find((h) => h.same); if (hit) { this.mixPush(hit.i); return; }
    if (inIt(s.item.mix).length >= FEW) { this.setState({ scan: { ...s, addS: 'That\u2019s as many as fit in one food.' } }); return; }
    const mine = this.mixJob = {}, on = () => this.mixJob === mine && this.state.sheet === 'scan' && this.pot().addS === 'busy'; this.setState({ scan: { ...s, addS: 'busy' } });
    let i = null, say = '';
    try { i = this.bit((await Net.post('part', { text, of: s.item.n, has: inIt(s.item.mix).map((x) => x.n) })).got); if (!i) say = 'That didn\u2019t look like food. Write it another way, or clear it.'; } catch (e) { say = e.say; }
    if (!on()) return;
    if (i) this.mixPush(i); else this.setState({ scan: { ...this.pot(), addS: say } });
  }
  // The box is low on the screen, where the keyboard would cover it. It moves to the top of the sheet first, in the same moment as the tap
  mixNear(e) {
    const t = e.target, inn = this.$('sheetIn');
    if (document.activeElement === t || !window.matchMedia('(pointer: coarse)').matches) return;
    e.preventDefault(); this.$('mixRoom').style.height = this.H + 'px'; inn.scrollTop += this.box(t).y - this.box(inn).y - 6; t.focus();
  }
  mixLeft() { this.later(() => { const r = this.$('mixRoom'), a = document.activeElement; if (r && r.style.height !== '0px' && !(a && a.id === 'mix-add')) this.mixSlide(() => { r.style.height = '0px'; this.setState({}); }); }, 300); }   // not at once, or the line being tapped would move away

  // ----------------- opening and saving
  eaten(n) { return (Store.day(this.ck()).eat || []).find((e) => e.n === n); }
  // a food as it was had that day, if it was a little different
  asEaten(m) { const e = this.eaten(m.n); if (!e || !e.mix) return m; const { q, ...x } = e; return { ...m, ...x }; }
  howMuch(m, more, said) {
    const x = this.asEaten(m), q = this.portion(m.n), had = !more && q > 0, la = said || m.la;
    if (!x.mix) { super.howMuch(m, more, said); return; }
    const n = had ? q : la && this.unitsOf(x).includes(la[0]) ? this.asked(x, la) : 1;
    this.setState({ food: '' }); this.show(x, { from: 'saved', had, val: this.fitTo('s', n) });
  }
  scanAdd() {
    const s = this.pot(); if (!s.item.mix) { super.scanAdd(); return; }
    if ((s.add || '').trim()) { this.mixAdd(); return; }   // something is still in the box: it goes in first
    const n = s.item.n.trim(), item = { ...s.item, n, mix: inIt(s.item.mix).map(({ was, as, dim, ...i }) => ({ ...i, ...(as ? { as } : {}) })) }, all = Store.data.app.meals || [], q = this.servings(s), la = ['s', s.val];
    if (!n) { this.setState({ scan: { ...s, bare: true } }); return; }
    if (s.from === 'edit') { this.mixKeep(item, s.was); return; }
    const typed = s.src && !s.src.pic && s.src.text, extra = { la, ...(typed ? { said: [typed, ...la] } : {}), ...dishIn(s) }; let name = n;
    if (s.from !== 'saved') {
      const tw = this.twin(item), same = tw && sameMix(tw.m.mix, item.mix), old = tw && !tw.m.mix && Math.abs(tw.k - 1) < 0.05 && !this.eaten(tw.m.n);   // one saved before the app kept what's in it gets that now
      name = same || old ? tw.m.n : this.freeName(n);
      Store.setApp({ meals: same ? all.map((x) => (x.n === name ? { ...x, ...extra } : x)) : [{ ...bite({ ...item, n: name }), ...keepExtra(item), ...extra }].concat(all.filter((x) => x.n !== name)) });
    } else {   // The saved food stays as it is. Only how things are measured is kept, and the amount. One with no list yet gets this one
      const as = new Map(item.mix.map((i) => [i.n, i.as])), list = (x) => s.grown && !x.mix && (s.had || !this.eaten(n));
      Store.setApp({ meals: all.map((x) => (x.n !== n ? x : list(x) ? { ...bite(item), ...keepExtra({ ...item, code: x.code }), ...extra } : { ...x, ...(s.had ? dishIn(s) : extra), ...(x.mix ? { mix: x.mix.map((i) => (as.get(i.n) ? { ...i, as: as.get(i.n) } : i)) } : {}) })) });
    }
    this.changed(); this.setState({ food: '' });
    this.closeSheet(() => {
      const m = (Store.data.app.meals || []).find((x) => x.n === name), line = this.eaten(name), own = m && sameMix(m.mix, item.mix) ? null : { ...item, n: name };
      if (s.had && line) { Store.setDay(this.ck(), { eat: Store.day(this.ck()).eat.map((e) => (e.n === name ? { ...(own ? whole(own) : bite(m)), ...this.stamp(this.ck(), e), q } : e)) }); this.changed(); this.level(); this.setState({}); return; }
      if (line && !(line.mix ? sameMix(line.mix, item.mix) : !own)) { const o = { ...item, n: this.freeName(name) }; this.eat(o.n, q, o); }   // had one way already today, and now another
      else this.eat(name, q, own || undefined);
      this.menuAt = null;
    });
  }
  // for good: the saved food, and today's if it was eaten today. Days before stay as they were
  mixKeep(item, was) {
    const all = (Store.data.app.meals || []).slice(), at = all.findIndex((m) => m.n === was), n = item.n === was ? was : this.freeName(item.n), m = { ...bite({ ...item, n }), ...keepExtra(item) };
    if (at >= 0) all[at] = m; else all.unshift(m);
    Store.setApp({ meals: all });
    if (this.eaten(was)) Store.setDay(this.ck(), { eat: Store.day(this.ck()).eat.map((e) => (e.n === was ? { ...bite(m), ...this.stamp(this.ck(), e), q: e.q } : e)) });
    this.changed(); this.closeSheet(); this.level();
  }

  // ----------------- everything the list shows
  scanVals() {
    const v = super.scanVals(), s = this.state, sn = s.scan || {}, it = sn.item || {}, mixOn = v.found && !!it.mix, key = s.roll ? s.roll.key : '', set = (more) => this.setState({ scan: { ...this.pot(), ...more } });
    if (!mixOn) return { ...v, mixOff: v.found, mixOn: false, tailUp: '0px' };
    const typing = sn.mixT !== null && sn.mixT !== undefined, left = inIt(it.mix).length, room = this.W - 40 - 144 - 12, busy = sn.addS === 'busy', edit = sn.from === 'edit';
    const snug = (a, b, big, small) => { const w = this.wideAs(a, big) + this.wideAs(' ' + b, small), k = Math.min(1, room / w); return [Math.floor(big * k) + 'px', Math.floor(small * k) + 'px']; };
    const rows = it.mix.map((i, k) => {
      const id = String(k), open = sn.open === k && i.q > 0, w = wayOf(i), much = muchOf(i, w), word = wordFor(i, w, much), named = w === 'x' && gist(i.n).join(' ').includes(gist(word).join(' '));
      if (!open) return { id, n: i.n, shut: i.q > 0, gone: !i.q, ink: i.dim ? '#767676' : '#000', a: inParts(much, w) + (named ? '' : ' ' + word), go: () => this.mixOpen(k), back: () => this.mixBack(k), backSay: 'Put back ' + i.n };
      const { by } = pace(i, w), big = inParts(much, w), said = wordFor(i, w, much, true), [fs, ws] = snug(big, said, 56, 34), all = waysOf(i), roll = key === 'bit';
      return { id, n: i.n, open: true, go: () => this.mixOpen(k), cutOn: left > 1, cut: () => this.mixCut(k), cutSay: 'Remove ' + i.n, v: big, fs, ws, said, vOp: roll || typing ? 0 : 1, wOp: typing ? 0 : 1, roll, t: typing ? sn.mixT : String(much), ink: typing ? '#fff' : 'transparent', say: 'How much ' + i.n + ', in ' + wordFor(i, w, 2, true),
        lessT: '\u2212' + inParts(by, w), moreT: '+' + inParts(by, w), less: () => this.mixNudge(-1), more: () => this.mixNudge(1), grab: (e) => this.grabNum('bit', e), type: (e) => this.mixType(e.target.value.replace(',', '.').replace(/[^0-9.]/g, '').slice(0, 6)), blur: () => set({ mixT: null }),
        hasWays: all.length > 1, ways: all.map((x) => { const on = x === w; return { n: x === 'x' ? wordFor(i, x, 2).replace(/^./, (c) => c.toUpperCase()) : NAMED[x][4], on, bg: on ? '#fff' : '#333', fg: on ? '#000' : '#fff', go: () => this.mixWay(x) }; }) };
    });
    const [sf, sw] = snug(inParts(sn.val || 1), v.srvW, 64, 34), had = sn.add || '';
    return {
      ...v, mixOff: false, mixOn, tailUp: '-24px', mixOne: edit, mixRows: rows, mixMany: !edit, mixSrv: inParts(sn.val || 1), mixSf: sf, mixSw: sw, mixSo: s.amtT !== null ? 0 : 1, serving: '',
      mixT: had, mixTyped: (e) => set({ add: e.target.value, addS: this.pot().addS === 'busy' ? 'busy' : '' }), mixKey: (e) => { if (e.key === 'Enter') { e.preventDefault(); if (had.trim()) this.mixAdd(); else e.target.blur(); } }, mixHint: !had, mixGo: () => { if (document.activeElement && document.activeElement.id === 'mix-add') document.activeElement.blur(); this.mixAdd(); }, mixGoOn: !!had.trim(), mixGoT: 'Add', mixBusy: busy, amtKeys: (e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); this.mixNudge(e.key === 'ArrowUp' ? 1 : -1); } }, mixSay: busy ? '' : sn.addS || '', mixNear: (e) => this.mixNear(e), mixLeft: () => this.mixLeft(),
      mixHits: busy ? [] : this.mixHits().map(({ i }) => { const w = wayOf(i), a = muchOf(i, w); return { id: i.n, n: i.n, a: inParts(a, w) + ' ' + wordFor(i, w, a), go: () => { if (document.activeElement) document.activeElement.blur(); this.mixPush(i); }, say: 'Add ' + i.n }; }),
      addT: edit || sn.had ? 'Save' : 'Add', wrongT: sn.from === 'saved' ? 'Edit this food' : 'Enter the numbers myself',
      ...(sn.from === 'saved' ? { wrong: () => { this.stopRoll(); this.after = () => this.sheetTop(); this.setState({ amtT: null, scan: { ...this.pot(), from: 'edit', was: it.n, ask: true, had: false, open: null, val: 1, unit: 's' } }); } } : {})
    };
  }
  scanTitle() { return (this.state.scan || {}).from === 'edit' ? 'Edit food' : super.scanTitle(); }
}
