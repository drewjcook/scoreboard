/* Every number on the Trends screen comes from here. Plain functions, no page code.
   days:  { '2027-01-04': { bw, bed, wake, five, eat: [{ n, c, p, q }] } }
   works: [{ date, done, ex: [{ n, m, kind, sets: [{ w, r, l, warm, d }] }] }] */
const Stats = (() => {
  const DAY = 864e5;
  const num = (key) => { const [y, m, d] = key.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / DAY); };   // whole days, safe across clock changes
  const key = (n) => new Date(n * DAY).toISOString().slice(0, 10);
  const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;

  // Estimated one-rep max, counting the reps you say you had left
  const e1rm = (w, r, l) => w * (1 + (r + (l || 0)) / 30);
  // A single number for how good a set was: pounds for loads, reps or seconds otherwise
  const score = (kind, s, bw) => {
    if (kind === 'time') return s.r;
    if (kind === 'body') return bw ? e1rm(bw + s.w, s.r, s.l) : null;
    return s.w ? e1rm(s.w, s.r, s.l) : null;
  };
  // Of some sets, the best one as anyone would see it on a page (s: only its weight and reps, d: how good that is), and the best score with the reps left counted (v).
  // at: the body weight to compare by, the same for every day. Warm-ups and drops don't count
  const finest = (a) => a.reduce((p, q) => (q.d >= p.d ? q : p));   // the latest, if there are two
  const top = (kind, sets, bw, at = bw) => {
    const a = sets.filter((s) => !s.warm && s.r).map((s) => ({ s: { w: s.w, r: s.r }, v: score(kind, s, bw), d: score(kind, { w: s.w, r: s.r }, at) })).filter((x) => x.v !== null);
    return a.length ? { ...finest(a), v: Math.max(...a.map((x) => x.v)) } : null;
  };
  const weightOn = (days, date) => { let hit = null; for (const k of Object.keys(days).sort()) { if (k > date) break; if (days[k].bw) hit = days[k].bw; } return hit; };

  const line = (pts) => {   // least squares: [slope, value at x = 0]
    const mx = mean(pts.map((p) => p[0])), my = mean(pts.map((p) => p[1])), v = pts.reduce((a, p) => a + (p[0] - mx) ** 2, 0);
    const b = v ? pts.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0) / v : 0;
    return [b, my - b * mx];
  };
  const corr = (pts) => {
    const mx = mean(pts.map((p) => p[0])), my = mean(pts.map((p) => p[1]));
    let xy = 0, xx = 0, yy = 0;
    pts.forEach(([x, y]) => { xy += (x - mx) * (y - my); xx += (x - mx) ** 2; yy += (y - my) ** 2; });
    return xx && yy ? xy / Math.sqrt(xx * yy) : 0;
  };

  // { 'Bench press': { m, kind, pts: [{ date, x, v, s, d }] } }
  const lifts = (works, days) => {
    const out = {}, lately = weightOn(days, '9999');
    works.filter((w) => w.done).sort((a, b) => (a.date < b.date ? -1 : 1)).forEach((w) => w.ex.forEach((x) => {
      const b = top(x.kind, x.sets, x.kind === 'body' ? weightOn(days, w.date) : 0, lately);
      if (!b) return;
      const o = out[x.n] = out[x.n] || { n: x.n, m: x.m, kind: x.kind, pts: [] }, last = o.pts[o.pts.length - 1];
      if (last && last.date === w.date) Object.assign(last, finest([last, b]), { date: w.date, v: Math.max(last.v, b.v) }); else o.pts.push({ date: w.date, x: num(w.date), ...b });
    }));
    return out;
  };

  // working sets a week for each muscle, most first. A log younger than the time asked for is only divided by its own weeks
  const lifted = (works) => works.filter((w) => w.ex.some((x) => x.sets.length));
  const age = (W, n) => n - Math.min(...W.map((w) => num(w.date))) + 1;   // days since the first of them
  const weeksOf = (W, n, span) => Math.max(7, Math.min(span, age(W, n))) / 7;
  const working = (x) => x.sets.filter((s) => !s.warm).length;
  const sets = (works, today, span) => {
    const n = num(today), by = {}, W = lifted(works), weeks = weeksOf(W, n, span);
    W.forEach((w) => { if (n - num(w.date) < span) w.ex.forEach((x) => { const k = working(x); if (k) by[x.m] = (by[x.m] || 0) + k; }); });
    return Object.keys(by).map((m) => ({ m, v: by[m] / weeks })).sort((a, b) => b.v - a.v);
  };
  // the same sets for one muscle, by exercise, most first: how many a week (v), and for each day it was done (by how many days ago) how many and the best of them (s, see top)
  const muscle = (works, days, today, span, m) => {
    const n = num(today), by = {}, W = lifted(works), weeks = weeksOf(W, n, span), at = weightOn(days, '9999') || 170;   // any weight will do: it only puts sets of the same exercise in order
    W.slice().sort((a, b) => (a.date < b.date ? -1 : 1)).forEach((w) => {
      const ago = n - num(w.date); if (ago >= span) return;
      w.ex.forEach((x) => {
        const k = working(x); if (x.m !== m || !k) return;
        const o = by[x.n] = by[x.n] || { n: x.n, kind: x.kind, k: 0, at: {} }, d = o.at[ago] = o.at[ago] || { k: 0, s: null }, b = top(x.kind, x.sets, at);
        o.k += k; d.k += k; if (b) d.s = d.s ? finest([d.s, b]) : b;
      });
    });
    return { age: age(W, n), v: Object.values(by).reduce((a, o) => a + o.k, 0) / weeks, ex: Object.values(by).map((o) => ({ ...o, v: o.k / weeks })).sort((a, b) => b.k - a.k || (a.n < b.n ? -1 : 1)) };
  };

  const cals = (d) => (d && d.eat && d.eat.length ? d.eat.reduce((a, e) => a + e.c * e.q, 0) : null);
  const prot = (d) => (d && d.eat && d.eat.length ? d.eat.reduce((a, e) => a + e.p * e.q, 0) : null);
  const FOOD = ['c', 'p', 'k', 's', 'u'];   // calories, protein, carbs, saturated and unsaturated fat
  const whole = (d) => !!(d && d.eat && d.eat.length && d.eat.every((e) => FOOD.every((f) => e[f] !== undefined)));   // every food that day has all five
  const total = (d, f) => (d && d.eat && d.eat.length && d.eat.every((e) => e[f] !== undefined) ? d.eat.reduce((a, e) => a + e[f] * e.q, 0) : null);
  // hours asleep: from the watch, without the minutes awake; otherwise from when you say you fell asleep and woke up
  const sleep = (d) => (d && d.st ? (d.st.d + d.st.r + d.st.c + d.st.u) / 60 : d && d.bed !== undefined && d.wake !== undefined ? (d.wake - d.bed) / 60 : null);
  const staged = (d) => !!(d && d.st && d.st.d + d.st.r + d.st.c > 0);

  // Average weight over the 7 days ending at n, when there are at least `least` weigh-ins
  const avg7 = (days, n, least = 3) => { const a = []; for (let i = 0; i < 7; i++) { const d = days[key(n - i)]; if (d && d.bw) a.push(d.bw); } return a.length >= least ? mean(a) : null; };
  // Pounds gained per day: the slope through every weigh-in of the last `span` days. Two single weeks
  // compared would mostly show water; three weeks or more of weigh-ins average that out.
  const FIT = { days: 21, most: 28, weighs: 9, food: 15 };
  const slope = (days, n, span) => {
    const pts = [];
    for (let i = 0; i < span; i++) { const d = days[key(n - i)]; if (d && d.bw) pts.push([-i, d.bw]); }
    return pts.length >= FIT.weighs && pts[0][0] - pts[pts.length - 1][0] >= FIT.days - 4 ? line(pts)[0] : null;
  };
  const weight = (days, today) => { const n = num(today), b = slope(days, n, FIT.most); return { now: avg7(days, n), rate: b === null ? null : b * 7 }; };
  // What you burn: calories eaten, less what went into (or came out of) body weight. 3,500 cal is about a pound.
  const burn = (days, today) => {
    const n = num(today);
    for (let span = FIT.most; span >= FIT.days; span--) {
      const b = slope(days, n, span), eaten = [];
      if (b === null) continue;
      for (let i = 1; i <= span; i++) { const c = cals(days[key(n - i)]); if (c !== null) eaten.push(c); }   // today isn't over yet
      if (eaten.length < Math.max(FIT.food, span * 0.7)) continue;
      return { cal: mean(eaten) - 3500 * b, eaten: mean(eaten), span, days: eaten.length };
    }
    return null;
  };

  // How far above or below its own trend each workout was, so getting stronger over time doesn't fake a link.
  // The trend is the six weeks either side: one straight line through a whole year calls every workout of a long diet a bad day
  const NEAR = 42;
  const AGAIN = 4;   // a lift needs this many days before it has a trend to be above or below
  const sessions = (works, days, least = AGAIN) => {
    const L = lifts(works, days), by = {};
    Object.values(L).filter((o) => o.pts.length >= least).forEach((o) => {
      o.pts.forEach((p) => { const near = o.pts.filter((q) => Math.abs(q.x - p.x) <= NEAR), [b, a] = line((near.length >= 4 ? near : o.pts).map((q) => [q.x, q.v])); (by[p.date] = by[p.date] || []).push((p.v / (a + b * p.x) - 1) * 100); });
    });
    return Object.keys(by).sort().map((date) => {
      const before = days[key(num(date) - 1)];
      return { date, score: mean(by[date]), sleep: sleep(days[date]), rem: staged(days[date]) ? days[date].st.r / 60 : null, deep: staged(days[date]) ? days[date].st.d / 60 : null, protein: prot(before), carbs: total(before, 'k'), calories: cals(before) };
    });
  };
  const NEED = 20;
  const links = (works, days) => {
    const S = sessions(works, days), out = ['sleep', 'rem', 'deep', 'protein', 'carbs', 'calories'].map((k) => {
      const pts = S.filter((s) => s[k] !== null).map((s) => [s[k], s.score]);
      return { k, n: pts.length, r: pts.length >= NEED ? corr(pts) : null, pts };
    });
    const ready = out.filter((o) => o.r !== null).sort((a, b) => Math.abs(b.r) - Math.abs(a.r));
    // the more things are checked at once, the more often one looks strong by luck, so the bar rises with the number
    const bar = [0, 1.96, 2.24, 2.39, 2.5, 2.58, 2.64][ready.length];
    const top = ready[0], real = top && Math.abs(top.r) >= bar / Math.sqrt(top.n);
    // How far along it is: workouts with something to compare, whether or not their lifts have a trend yet. They all count once those do, so a new log doesn't sit at 0
    const S1 = sessions(works, days, 1), far = ['sleep', 'calories'].map((k) => ({ k, n: S1.filter((s) => s[k] !== null).length })).reduce((a, b) => (b.n > a.n ? b : a));
    return { all: out, ready, top: real ? top : null, count: far.n, by: far.k, need: NEED, again: AGAIN, line };
  };
  return { FIT, num, key, mean, e1rm, score, top, finest, weightOn, line, corr, lifts, sets, muscle, cals, prot, total, whole, staged, sleep, avg7, weight, burn, sessions, links };
})();
if (typeof module !== 'undefined') module.exports = Stats;
