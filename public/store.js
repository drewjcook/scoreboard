/* Saving. Every change is kept on this phone at once, then sent to your server.
   If there's no signal it waits and tries again, so a dead zone never loses a set.
     days/2027-01-04   one check-in, sent field by field (weight, sleep, food...)
     works/<id>        one workout, sent whole
     app/main          meals, exercise lists, goals, sent field by field
   Lists (food, cardio, saved meals, your own exercises and days) go with the names of the lines that changed, so lunch added on
   one phone and dinner on another both stay. Without those names the whole list counts, which is how it was before.
   The server numbers every change. This phone remembers the last number it saw and asks only for what came after. */
const Store = (() => {
  const KEY = Net.name('scoreboard-v2'), data = { days: {}, works: {}, app: {} };
  let dirty = {}, seen = 0, sleep = null, lock = null, tick = 0, listen = () => {}, on = false, heard = false, busy = false, again = false, timer = 0, wait = 0, asked = 0;
  const copy = (x) => JSON.parse(JSON.stringify(x));
  const split = (path) => { const i = path.indexOf('/'); return [path.slice(0, i), path.slice(i + 1)]; };
  try {
    const old = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (old) { Object.assign(data, old.data); dirty = old.dirty || {}; seen = old.seen || 0; sleep = old.sleep || null; lock = old.lock || null; }
  } catch (e) { /* private mode or a damaged copy: the server still has everything */ }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ data, dirty, seen, sleep, lock })); } catch (e) { /* full or blocked: the server copy still goes out */ } };
  const value = (path) => { const [kind, id] = split(path); return kind === 'app' ? data.app : data[kind][id]; };

  // the server has the same three lines, in src/index.js. A list with two lines of the same name can't be matched up, so it counts whole
  const LISTS = ['eat', 'cardio', 'meals', 'custom', 'notes', 'ownDays', 'fine', 'dishes'], id = (x) => String(x.id === undefined ? x.n : x.id), twice = (a) => new Set(a.map(id)).size < a.length;
  const join = (theirs, mine, keys) => { const T = new Map(theirs.map((x) => [id(x), x])), ours = mine.filter((x) => keys.includes(id(x)) || T.has(id(x))).map((x) => (keys.includes(id(x)) ? x : T.get(id(x)))), got = ours.map(id); return twice(theirs) || twice(mine) ? mine : ours.concat(theirs.filter((x) => !keys.includes(id(x)) && !got.includes(id(x)))); };
  const changed = (was = [], now = []) => { if (twice(was) || twice(now)) return null; const a = new Map(was.map((x) => [id(x), JSON.stringify(x)])), b = new Map(now.map((x) => [id(x), JSON.stringify(x)])); return [...new Set([...a.keys(), ...b.keys()])].filter((k) => a.get(k) !== b.get(k)); };
  const pack = (path) => {
    const v = value(path), d = dirty[path];
    if (v === undefined) return { p: path, gone: true };
    if (path.startsWith('works/')) return { p: path, all: v };
    const set = {}, cut = []; d.f.forEach((f) => { if (v[f] === undefined) cut.push(f); else set[f] = v[f]; });
    return { p: path, set, cut, keys: d.k || {} };
  };
  const take = (path, body) => {   // a newer copy from the server; anything still waiting to go out from here wins
    const [kind, id] = split(path), d = dirty[path], mine = value(path);
    if (d && (kind === 'works' || mine === undefined)) return;
    if (body === null) { if (kind === 'app') return; if (!d) delete data[kind][id]; return; }
    const next = copy(body);
    if (d) d.f.forEach((f) => { const all = d.k && d.k[f] ? join(next[f] || [], mine[f] || [], d.k[f]) : mine[f]; if (all === undefined || (d.k && d.k[f] && !all.length)) delete next[f]; else next[f] = all; });
    if (kind === 'app') data.app = next; else data[kind][id] = next;
  };
  const sync = async () => {   // send what's waiting, then ask what's new. One at a time
    if (!on) return;
    if (busy) { again = true; return; }
    busy = true; again = false; clearTimeout(timer);
    let ok = false;
    try {
      const paths = Object.keys(dirty).slice(0, 200), sent = {};
      if (paths.length) {
        paths.forEach((p) => { sent[p] = dirty[p].n; });
        const r = await Net.post('push', { docs: paths.map(pack) });
        paths.forEach((p) => { if (dirty[p] && dirty[p].n === sent[p]) delete dirty[p]; });
        if (r.from === seen) seen = r.v; else asked = 0;   // nothing else changed in between, so there's no need to read these back
        keep();
      }
      if (!heard || !paths.length || Date.now() - asked > 6e4) {
        const got = await Net.get('pull?since=' + seen);
        if (got.v < seen) { seen = 0; again = true; Object.keys(data.days).forEach((k) => touch('days/' + k, Object.keys(data.days[k]))); Object.keys(data.works).forEach((k) => touch('works/' + k)); touch('app/main', Object.keys(data.app)); }   // a new, empty server: give it everything
        else { got.docs.forEach(([p, b]) => take(p, b)); seen = got.v; sleep = got.sleep; lock = got.lock || null; }
        heard = true; asked = Date.now(); keep();
      }
      wait = 0; ok = true;
    } catch (e) { if (e && e.code === 'signin') on = false; wait = Math.min(60000, (wait || 2000) * 2); }
    busy = false;
    if (on && (again || Object.keys(dirty).length || !ok)) timer = setTimeout(sync, ok ? 50 : wait);
    listen();
  };
  // was: how it looked before, so only the lines of a list that changed are sent. Without it, all of it is
  const touch = (path, fields, was) => {
    const d = dirty[path] = dirty[path] || { f: [], at: Date.now() };
    d.n = ++tick; d.k = d.k || {};
    if (fields) fields.forEach((f) => {
      const had = d.f.includes(f), k = was && LISTS.includes(f) ? changed(was[f], value(path)[f]) : null; if (!had) d.f.push(f);
      if (!k) delete d.k[f]; else if (!had) d.k[f] = k; else if (d.k[f]) d.k[f] = [...new Set(d.k[f].concat(k))];
    });
    keep(); clearTimeout(timer); timer = setTimeout(sync, 500);
  };
  window.addEventListener('online', () => { wait = 0; sync(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') asked = 0; if (document.visibilityState === 'visible' || Object.keys(dirty).length) sync(); });
  setInterval(() => { if (document.visibilityState === 'visible') sync(); }, 90000);

  const setDay = (id, patch) => { const was = data.days[id] || {}; data.days[id] = { ...(data.days[id] || {}), ...patch }; Object.keys(patch).forEach((k) => { if (patch[k] === undefined) delete data.days[id][k]; }); touch('days/' + id, Object.keys(patch), was); };
  const setApp = (patch) => { const was = data.app; data.app = { ...was, ...patch }; touch('app/main', Object.keys(patch), was); };
  const setWork = (w) => { data.works[w.id] = w; touch('works/' + w.id); };
  return {
    data, setDay, setApp, setWork, sync,
    forget: () => { try { localStorage.removeItem(KEY); } catch (e) { /* nothing kept here */ } },
    start: (onChange) => { listen = onChange; on = true; return sync(); },
    stop: () => { on = false; clearTimeout(timer); },
    day: (id) => data.days[id] || {},
    dropWork: (id) => { delete data.works[id]; touch('works/' + id); },
    sleep: () => sleep,
    lock: (next) => { if (next !== undefined) { lock = next; keep(); } return lock; },   // what the Lock Screen widgets were told, and when they last looked. null: none
    // '' when all is well; otherwise a short line for the screen
    note: () => (Object.values(dirty).some((d) => Date.now() - d.at > 6000) ? 'Saved on this phone. Waiting to sync' : ''),
    pending: () => Object.keys(dirty).length,
    ready: () => heard,   // everything has arrived at least once
    empty: () => !Object.keys(data.days).length && !Object.keys(data.works).length,
    // everything, as one file. bring() reads it
    copy: () => JSON.stringify({ scoreboard: 1, saved: new Date().toISOString(), days: data.days, works: data.works, app: data.app }),
    // brings in a copy from another Scoreboard. Whatever is already here stays; only what's missing is filled in
    bring: (text) => {
      let o; try { o = JSON.parse(text); } catch (e) { return null; }
      const map = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
      if (!map(o) || o.scoreboard !== 1 || !map(o.days) || !map(o.works) || !map(o.app)) return null;
      const n = { days: 0, works: 0, meals: 0 };
      Object.keys(o.days).filter((k) => /^\d{4}-\d\d-\d\d$/.test(k) && map(o.days[k])).forEach((k) => { const here = data.days[k] || {}, add = {}; Object.keys(o.days[k]).forEach((f) => { if (here[f] === undefined) add[f] = o.days[k][f]; }); if (Object.keys(add).length) { setDay(k, add); n.days++; } });
      Object.values(o.works).filter((w) => map(w) && /^[\w-]{1,60}$/.test(w.id) && Array.isArray(w.ex) && !data.works[w.id]).forEach((w) => { setWork(w); n.works++; });
      const { meals = [], custom = [], notes = [], ownDays = [], fine = [], dishes = [], ...rest } = o.app, jot = data.app.notes || [], tiny = data.app.fine || [], ware = data.app.dishes || [], days = data.app.ownDays || [], mine = data.app.meals || [], own = data.app.custom || [], add = {};
      const more = (Array.isArray(meals) ? meals : []).filter((m) => map(m) && m.n && !mine.some((x) => x.n === m.n)), ex = (Array.isArray(custom) ? custom : []).filter((m) => map(m) && m.n && !own.some((x) => x.n === m.n));
      if (more.length) { add.meals = mine.concat(more); n.meals = more.length; } if (ex.length) add.custom = own.concat(ex);
      const said = (Array.isArray(notes) ? notes : []).filter((m) => map(m) && m.n && typeof m.t === 'string' && !jot.some((x) => x.n === m.n)); if (said.length) add.notes = jot.concat(said);
      const by = (Array.isArray(fine) ? fine : []).filter((m) => map(m) && typeof m.n === 'string' && m.n && !tiny.some((x) => x.n === m.n)); if (by.length) add.fine = tiny.concat(by);
      const cups = (Array.isArray(dishes) ? dishes : []).filter((m) => map(m) && typeof m.n === 'string' && m.n && (m.w > 0 || m.v > 0) && !ware.some((x) => x.n === m.n)); if (cups.length) add.dishes = ware.concat(cups);
      const plan = (Array.isArray(ownDays) ? ownDays : []).filter((d) => map(d) && typeof d.n === 'string' && d.n && Array.isArray(d.ex) && d.ex.length && d.ex.every((x) => map(x) && x.n) && !days.some((x) => x.n === d.n)); if (plan.length) add.ownDays = days.concat(plan);
      ['goal', 'target', 'macros', 'dur', 'split', 'aim', 'you'].forEach((f) => { if (rest[f] !== undefined && data.app[f] === undefined) add[f] = rest[f]; });
      if (Object.keys(add).length) setApp(add);
      return n;
    }
  };
})();
