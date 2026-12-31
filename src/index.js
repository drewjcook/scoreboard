/* The private server. Everything in public/ is the app itself and holds nothing personal.
   Every request for data comes here, and one Durable Object ("Box") keeps it all in its own small database:
     docs      days, workouts and meals, each with the number of the change that last touched it
     meta      the passcode (scrambled), the Claude key, the sleep link, the widget link, settings
     sessions  phones and computers that are signed in (scrambled)
     used      what Claude has been asked for, by day, for the cost shown in the app
     spent     the same, by who asked: you, or a friend on your key
   A friend you invite gets a Box of their own at /f/<ten random letters>/, with its own passcode and its own log.
   Neither can read the other's log. Two things can be shared: your Claude key, when you turn that on, and the numbers
   behind the Trends page, once both of you have said yes. Either one can stop that at any time. */
import { DurableObject } from 'cloudflare:workers';
import * as Claude from './claude.js';
import { nights, samples, missing, plain } from './sleep.js';
import { product } from './food.js';

const FRIEND = /^\/f\/([a-z2-9]{10})(\/.*)?$/, box = (env, who) => env.BOX.get(env.BOX.idFromName(who === 'main' ? 'main' : 'friend:' + who));

export default {
  async fetch(req, env) {
    const url = new URL(req.url), f = url.pathname.match(FRIEND), who = f ? f[1] : 'main';
    if (f && !f[2]) return Response.redirect(url.origin + url.pathname + '/', 302);
    if (f) url.pathname = f[2];
    if (/^\/(api|s|w)\//.test(url.pathname)) { const r = new Request(url, req); r.headers.set('x-who', who); r.headers.set('x-zone', (req.cf && req.cf.timezone) || ''); return box(env, who).fetch(r); }
    return f ? env.ASSETS.fetch(new Request(url, req)) : new Response('Not found', { status: 404 });   // the same app files, at the friend's own address
  }
};

const YEAR = 34560000, COOKIE = '__Host-scoreboard', DAILY = 200, LENT = 40, KEEP = 30 * 864e5;   // seconds signed in; most Claude requests in a day, for you and for a friend on your key
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const random = (n) => hex(crypto.getRandomValues(new Uint8Array(n)));
const hash = async (t) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));
const stretch = async (pass, salt) => {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 60000 }, k, 256));
};
const same = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
const reply = (body, status = 200, more = {}) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...more } });
const no = (status, error, more) => reply({ error, ...more }, status);
const isMap = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
// one list from two phones: `keys` names the lines this phone changed, and every other line is left as it is here. public/store.js has the same
const id = (x) => String(x.id === undefined ? x.n : x.id), twice = (a) => new Set(a.map(id)).size < a.length;
const join = (theirs, mine, keys) => { const T = new Map(theirs.map((x) => [id(x), x])), ours = mine.filter((x) => keys.includes(id(x)) || T.has(id(x))).map((x) => (keys.includes(id(x)) ? x : T.get(id(x)))), got = ours.map(id); return twice(theirs) || twice(mine) ? mine : ours.concat(theirs.filter((x) => !keys.includes(id(x)) && !got.includes(id(x)))); };
const lines = (x) => x === undefined || (Array.isArray(x) && x.every(isMap));
// what goes to Claude with something said out loud: the words, the day, and the names already in the log. Kept short, because it's paid for by length
const names = (x, most, long = 40) => (Array.isArray(x) ? x : []).slice(0, most).map((n) => String(n).slice(0, long));
const pairs = (x, most) => (Array.isArray(x) ? x : []).slice(0, most).map((p) => names(p, 2, 60));
const spoken = (b) => ({ parts: b.parts === true, text: String(b.text || '').trim().slice(0, 1500), day: b.day, now: b.now, lifts: names(b.lifts, 160), moves: pairs(b.moves, 40), foods: pairs(b.foods, 100), plans: names(b.plans, 30), off: names(b.off, 20),
  was: Array.isArray(b.was) && b.was.length ? b.was.slice(0, 40) : null });
// a dish someone measured, and what's in a food, only as far as they make sense
const size = (x, most) => (+x > 0 && +x <= most ? Math.round(+x * 100) / 100 : undefined);
const measured = (b) => { if (!isMap(b)) return null; const d = { n: String(b.n || '').slice(0, 20), w: size(b.w, 40), v: size(b.v, 40) }; return d.w || d.v ? d : null; };
const usual = (x) => (Array.isArray(x) ? x : []).filter(isMap).slice(0, 14).map((l, i) => ({ i, name: String(l.name || '').slice(0, 26), amount: size(l.amount, 3000), unit: String(l.unit || '').slice(0, 14), grams: size(l.grams, 9999) }));
const known = (b) => (isMap(b) ? { name: String(b.name || '').slice(0, 46), serving: String(b.serving || '').slice(0, 60), grams: size(b.grams, 9999), calories: size(b.calories, 9999) } : null);
// today's food for the Lock Screen: what to call each number, its unit, and what a line of food needs to have for it to be right. public/macros.js works them out the same way
const TOTAL = { c: ['cal', '', []], p: ['protein', 'g', []], k: ['carbs', 'g', ['k']], net: ['net carbs', 'g', ['k', 'fi']], f: ['fat', 'g', ['u', 's']], u: ['unsat fat', 'g', ['u']], s: ['sat fat', 'g', ['s']], fi: ['fiber', 'g', ['fi']], su: ['sugar', 'g', ['su']], na: ['sodium', 'mg', ['na']] };
const bit = (e, k) => (k === 'f' ? (e.u || 0) + (e.s || 0) : k === 'net' ? Math.max(0, (e.k || 0) - (e.fi || 0)) : e[k] || 0);
const total = (eat, k) => (eat.length && !eat.some((e) => TOTAL[k][2].every((f) => e[f] !== undefined)) ? null : Math.round(eat.reduce((a, e) => a + bit(e, k) * e.q, 0)));   // null: not known, which isn't 0
const follow = (b) => { const on = Object.keys(TOTAL).filter((k) => Array.isArray(b.on) && b.on.includes(k)); return on.length && isMap(b.aims) ? { on, top: on.includes(b.top) ? b.top : on[0], aims: Object.fromEntries(Object.keys(TOTAL).filter((k) => +b.aims[k] > 0 && +b.aims[k] <= 20000).map((k) => [k, Math.round(+b.aims[k])])) } : null; };
const DATE = /^\d{4}-\d\d-\d\d$/;
const PATH = /^(days\/\d{4}-\d\d-\d\d|works\/[\w-]{1,60}|app\/main)$/;
const easy = (p) => /^(\d)\1+$/.test(p) || '01234567890'.includes(p) || '09876543210'.includes(p);

export class Box extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.made = this.sql.exec("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'meta'").toArray().length > 0;
    if (this.made) this.make();   // a Box from before a table was added gets it here
  }
  make() {
    this.sql.exec(`CREATE TABLE IF NOT EXISTS docs (p TEXT PRIMARY KEY, body TEXT, v INTEGER NOT NULL);
      CREATE INDEX IF NOT EXISTS docs_v ON docs (v);
      CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, body TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS sessions (h TEXT PRIMARY KEY, at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS used (day TEXT, model TEXT, calls INTEGER, i INTEGER, o INTEGER, w INTEGER, PRIMARY KEY (day, model));
      CREATE TABLE IF NOT EXISTS spent (day TEXT, who TEXT, model TEXT, calls INTEGER, i INTEGER, o INTEGER, w INTEGER, PRIMARY KEY (day, who, model));`);
    this.made = true;
  }
  get(k) { const r = this.sql.exec('SELECT body FROM meta WHERE k = ?', k).toArray()[0]; return r ? JSON.parse(r.body) : null; }
  put(k, v) { if (v === null) this.sql.exec('DELETE FROM meta WHERE k = ?', k); else this.sql.exec('INSERT INTO meta (k, body) VALUES (?1, ?2) ON CONFLICT (k) DO UPDATE SET body = ?2', k, JSON.stringify(v)); }

  async fetch(req) {
    try { return await this.route(req, new URL(req.url)); } catch (e) {
      if (e instanceof Claude.Trouble) return no(502, e.code, { say: e.message });
      console.error(e && e.stack);
      return no(500, 'server');
    }
  }
  async route(req, url) {
    const at = url.pathname, post = req.method === 'POST';
    this.who = req.headers.get('x-who') || 'main';
    if (!this.made) { if (this.who !== 'main') return no(404, 'gone'); this.make(); }   // an address nobody was invited to
    if (this.get('gone')) return no(404, 'gone');   // or a friend who was removed
    if (at.startsWith('/s/')) return this.sleep(req, at.slice(3));
    if (at.startsWith('/w/')) return this.today(req, at.slice(3), url);
    // a page on another site can't send this header here, so it can't act as you
    if (post && req.headers.get('x-scoreboard') !== '1') return no(403, 'origin');
    if (post && +(req.headers.get('content-length') || 0) > 8e6) return no(413, 'big');
    const inside = await this.known(req);
    if (at === '/api/hello') return this.hello(inside);
    const body = post ? await req.json().catch(() => null) : null;
    if (post && !isMap(body)) return no(400, 'body');
    if (at === '/api/enter' && post) return this.enter(String(body.pass || ''));
    if (!inside) return no(401, 'signin');

    if (at === '/api/pull') return this.pull(Math.max(0, +url.searchParams.get('since') || 0));
    if (at === '/api/push' && post) return this.push(body.docs);
    if (at === '/api/leave' && post) { this.sql.exec('DELETE FROM sessions WHERE h = ?', inside); return reply({ ok: true }, 200, { 'set-cookie': this.cookie() + '=; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=0' }); }
    if (at === '/api/key' && post) return this.key(String(body.key || '').trim());
    if (at === '/api/credit' && post) return this.credit(body.left);
    if (at === '/api/model' && post) { if (!Claude.MODELS[body.model]) return no(400, 'model'); this.put('model', body.model); return this.hello(inside); }
    if (at === '/api/sleep-link' && post) return reply({ url: url.origin + (this.who === 'main' ? '' : '/f/' + this.who) + '/s/' + this.link(body.fresh) });
    if (at === '/api/lock' && post) return this.lock(body, url);
    if (at === '/api/code' && !post) { const code = url.searchParams.get('c') || ''; return /^\d{6,14}$/.test(code) ? reply({ got: await product(code, this.env.FOOD_URL) }) : no(400, 'code'); }
    if (at === '/api/food' && post) return this.ask((o) => Claude.food({ ...o, text: String(body.text || '').slice(0, 300), note: String(body.note || '').slice(0, 200), was: body.was, parts: body.parts === true }));
    if (at === '/api/say' && post) return !DATE.test(body.day) || !DATE.test(body.now) ? no(400, 'day') : this.ask((o) => Claude.said({ ...o, ...spoken(body) }));
    if (at === '/api/photo' && post) return this.ask((o) => Claude.photo({ ...o, image: String(body.image || ''), text: String(body.text || '').trim().slice(0, 300), note: String(body.note || '').slice(0, 200), was: body.was, parts: body.parts === true, dish: measured(body.dish), known: known(body.known) }));
    if (at === '/api/amounts' && post) return this.ask((o) => Claude.amounts({ ...o, image: String(body.image || ''), text: String(body.text || '').trim().slice(0, 300), of: String(body.of || '').slice(0, 46), parts: usual(body.parts), dish: measured(body.dish) }));
    if (at === '/api/part' && post) return this.ask((o) => Claude.part({ ...o, text: String(body.text || '').trim().slice(0, 120), of: String(body.of || '').slice(0, 46), has: names(body.has, 14) }));
    if (at === '/api/gaps' && post) return this.ask((o) => Claude.gaps({ ...o, foods: (Array.isArray(body.foods) ? body.foods : []).slice(0, 40) }));
    if (at === '/api/friends') {
      if (this.who === 'main') return post ? this.friend(body, url) : reply({ me: this.get('me') || '', friends: this.friends(url), left: this.left() });
      if (post && typeof body.swap !== 'boolean') return no(400, 'body');   // a friend can say yes or stop, not invite people
      const host = box(this.env, 'main');
      return reply({ friends: post ? await host.answer(this.who, body.swap) : await host.facing(this.who) });
    }
    if (at === '/api/trends') {
      const of = url.searchParams.get('of') || '', got = this.who === 'main' ? this.swapping(of) && await box(this.env, of).trends() : await box(this.env, 'main').trendsFor(this.who);
      return got ? reply(got) : no(403, 'alone', { say: 'You\u2019re not swapping trends any more.' });
    }
    return no(404, 'none');
  }

  // ---------------- signing in
  cookie() { return this.who === 'main' ? COOKIE : COOKIE + '-' + this.who; }
  async known(req) {
    const m = (req.headers.get('cookie') || '').match(new RegExp('(?:^|; *)' + this.cookie() + '=([0-9a-f]{64})'));
    if (!m) return null;
    const h = await hash(m[1]);
    return this.sql.exec('SELECT h FROM sessions WHERE h = ?', h).toArray().length ? h : null;
  }
  async hello(inside) {
    const guest = this.who !== 'main', set = !!((!guest && this.env.PASSCODE) || this.get('pass'));
    if (!inside) return reply({ set, in: false, guest });
    const key = this.mine(), lent = guest && !key && await box(this.env, 'main').lends(this.who), month = new Date().toISOString().slice(0, 7);
    const cost = this.sql.exec('SELECT model, SUM(i) AS i, SUM(o) AS o, SUM(w) AS w FROM used WHERE day LIKE ? GROUP BY model', month + '%').toArray().reduce((a, r) => a + Claude.cost(r), 0), credit = key ? this.get('credit') : null;
    return reply({ set, in: true, guest, lent, key: key ? key.slice(-4) : '', model: this.model(), models: Object.entries(Claude.MODELS).map(([id, m]) => ({ id, name: m.name })), cost, left: credit ? Math.max(0, credit.left) : null, split: guest || !key ? null : this.split(month, cost) });
  }
  // this month's cost by who asked. `before` is what was spent before friends were counted one by one
  split(month, cost) {
    const by = {}, list = this.get('friends') || [];
    this.sql.exec('SELECT who, model, SUM(i) AS i, SUM(o) AS o, SUM(w) AS w FROM spent WHERE day LIKE ? GROUP BY who, model', month + '%').toArray().forEach((r) => { by[r.who] = (by[r.who] || 0) + Claude.cost(r); });
    const friends = list.filter((f) => f.share || by[f.slug]).map((f) => ({ name: f.name, cost: by[f.slug] || 0 })), known = Object.values(by).reduce((a, c) => a + c, 0), me = by.main || 0;
    const gone = Object.keys(by).filter((k) => k !== 'main' && !list.some((f) => f.slug === k)).reduce((a, k) => a + by[k], 0);
    return friends.length || gone ? { me, friends, gone, before: Math.max(0, cost - known) } : null;
  }
  async enter(pass) {   // the first passcode ever entered becomes the passcode; after that it has to match
    if (!/^\d{6}$/.test(pass)) return no(400, 'digits');
    const own = this.who === 'main' && this.env.PASSCODE, kept = this.get('pass');
    if (!own && !kept) {
      if (easy(pass)) return no(400, 'easy');
      const salt = random(16), h = await stretch(pass, salt);
      if (this.get('pass')) return no(409, 'taken');
      this.put('pass', { salt, h });
      return this.session();
    }
    // five free tries, then a wait that doubles up to an hour. Counted before checking, so tries sent all at once don't slip past
    const t = this.get('tries') || { n: 0, until: 0 }, wait = t.until - Date.now();
    if (wait > 0) return no(429, 'wait', { wait: Math.ceil(wait / 1000) });
    const n = t.n + 1;
    this.put('tries', { n, until: n >= 5 ? Date.now() + Math.min(3600, 30 * 2 ** (n - 5)) * 1000 : 0 });
    const right = own ? same(await hash(pass), await hash(own)) : same(await stretch(pass, kept.salt), kept.h);
    if (!right) return no(403, 'wrong', { left: Math.max(0, 5 - n) });
    this.put('tries', null);
    return this.session();
  }
  async session() {
    const token = random(32);
    this.sql.exec('INSERT INTO sessions (h, at) VALUES (?, ?)', await hash(token), Date.now());
    this.sql.exec('DELETE FROM sessions WHERE h NOT IN (SELECT h FROM sessions ORDER BY at DESC LIMIT 20)');
    return reply({ ok: true }, 200, { 'set-cookie': this.cookie() + '=' + token + '; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=' + YEAR });
  }

  // ---------------- saving. Each change gets the next number; a phone asks for everything after the last one it saw
  pull(since) {
    const rows = this.sql.exec('SELECT p, body, v FROM docs WHERE v > ? ORDER BY v', since).toArray();
    return reply({ v: this.get('v') || 0, docs: rows.map((r) => [r.p, r.body === null ? null : JSON.parse(r.body)]), sleep: this.get('sleep'), lock: this.locked() });
  }
  push(docs) {   // { p, set: fields to change, cut: fields to remove, keys: { a list: the lines of it that changed } } or { p, all: the whole thing } or { p, gone: true }
    if (!Array.isArray(docs) || docs.length > 500 || docs.some((d) => !isMap(d) || !PATH.test(d.p) || !(d.gone === true || isMap(d.all) || isMap(d.set)))) return no(400, 'body');
    let v = this.get('v') || 0; const from = v;
    this.ctx.storage.transactionSync(() => {
      docs.forEach((d) => {
        let next = null;
        if (d.all) next = d.all; else if (d.set) {
          const r = this.sql.exec('SELECT body FROM docs WHERE p = ?', d.p).toArray()[0];
          const old = r && r.body ? JSON.parse(r.body) : {};
          next = { ...old, ...d.set };
          (Array.isArray(d.cut) ? d.cut : []).forEach((k) => delete next[k]);
          Object.entries(isMap(d.keys) ? d.keys : {}).forEach(([f, keys]) => { if (!Array.isArray(keys) || !lines(old[f]) || !lines(d.set[f])) return; const all = join(old[f] || [], d.set[f] || [], keys.map(String)); if (all.length) next[f] = all; else delete next[f]; });
        }
        this.sql.exec('INSERT INTO docs (p, body, v) VALUES (?1, ?2, ?3) ON CONFLICT (p) DO UPDATE SET body = ?2, v = ?3', d.p, next && JSON.stringify(next), ++v);
      });
      this.put('v', v);
    });
    return reply({ from, v });
  }

  // ---------------- sleep, sent by an iPhone Shortcut to a link only you have. The link can add sleep and nothing else
  link(fresh) { let t = this.get('link'); if (!t || fresh) this.put('link', t = random(12)); return t; }
  async sleep(req, token) {
    const t = this.get('link'), say = (s, code = 200) => new Response(s + '\n', { status: code, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });
    if (!t || !same(token, t)) return say('This sleep link isn\u2019t right. Copy it again from Scoreboard.', 404);
    const old = this.get('sleep') || { nights: {} }, all = old.nights, now = Date.now(), note = (why, saw) => this.put('sleep', { at: now, n: 0, why, ...(saw ? { saw } : {}), nights: all });
    if (req.method !== 'POST') { if (!old.n || now - old.at > 6e5) note('get'); return say('The link works. The shortcut has to send to it with the method set to POST.', 405); }
    if (+(req.headers.get('content-length') || 0) > 2e6) return say('That was too much at once. Send the last 3 days.', 413);
    const text = await plain(req), mine = samples(text, req.headers.get('x-zone') || '', now);
    // some shortcuts send one stretch at a time, so messages close together count as one
    this.run = this.run && now - this.run.at < 9e4 ? { at: now, rows: this.run.rows.concat(mine).slice(-4000) } : { at: now, rows: mine };
    const got = nights(this.run.rows), dates = Object.keys(got).sort(), full = (n) => n.st.d + n.st.r + n.st.c + n.st.u;
    if (!mine.length || !dates.length) {
      const why = missing(text, this.run.rows);
      if (!dates.length) note(why, why === 'none' ? text.replace(/\s+/g, ' ').trim().slice(0, 90) : '');
      return say('Scoreboard got the message but found no sleep in it. Open Automatic sleep in Scoreboard to see why.', 422);
    }
    // the newest message is right about every night in it but the first, which can be cut off where the message starts
    dates.forEach((d, i) => { if (!all[d] || i || full(got[d]) >= full(all[d])) all[d] = got[d]; });
    this.put('sleep', { at: now, n: dates.length, nights: Object.fromEntries(Object.keys(all).sort().slice(-10).map((d) => [d, all[d]])) });
    const last = got[dates[dates.length - 1]], m = full(last);
    return say('Scoreboard has your sleep: ' + Math.floor(m / 60) + ' h ' + m % 60 + ' min last night.');
  }

  // ---------------- today's food, read by the Lock Screen widgets from a link only you have. The link can read that and nothing else
  locked() { const w = this.get('lock'); return w ? { on: w.on, top: w.top, aims: w.aims, at: w.at || 0 } : null; }
  lock(body, url) {   // what someone follows and is aiming for comes from the phone, which works it out. Only make: true makes a link
    const was = this.get('lock'), next = follow(body);
    if (body.off === true) { this.put('lock', null); return reply({ url: '', lock: null }); }
    if (!next) return no(400, 'body');
    if (!was && body.make !== true) return no(409, 'off');   // turned off on another phone
    const w = { t: was ? was.t : random(12), at: was ? was.at : 0, ...next }; this.put('lock', w);
    return reply({ url: url.origin + (this.who === 'main' ? '' : '/f/' + this.who) + '/w/' + w.t, lock: this.locked() });
  }
  today(req, token, url) {
    const w = this.get('lock'), now = Date.now(); if (!w || !same(token, w.t)) return no(404, 'link');
    if (req.method !== 'GET') return no(405, 'get');
    const z = Math.max(-720, Math.min(840, +url.searchParams.get('z') || 0)), day = new Date(now + z * 6e4 - 3 * 36e5).toISOString().slice(0, 10);   // minutes ahead of UTC. A day ends at 3 am
    const r = this.sql.exec('SELECT body FROM docs WHERE p = ?', 'days/' + day).toArray()[0], d = r && r.body ? JSON.parse(r.body) : {}, eat = Array.isArray(d.eat) ? d.eat : [];
    if (now - (w.at || 0) > 6e4) this.put('lock', { ...w, at: now });
    return reply({ on: w.on, top: w.top, all: Object.fromEntries(Object.entries(TOTAL).map(([k, [t, u]]) => [k, { n: total(eat, k), of: w.aims[k] || 0, t, u }])) });
  }

  // ---------------- Claude
  model() { const m = this.get('model'); return Claude.MODELS[m] ? m : Claude.FIRST; }
  async key(key) {
    if (!/^sk-ant-[\w-]{20,300}$/.test(key)) return no(400, 'shape');
    await Claude.check({ key, home: this.env.CLAUDE_URL, model: this.model(), log: (u) => this.log(u) });
    this.put('key', key);
    return this.hello(true);
  }
  // Claude has no way to ask what credit is left. You copy it from the Billing page, and each request takes its cost off
  credit(left) {
    if (!this.mine()) return no(409, 'nokey', { say: 'Add your Claude key first.' });
    if (left !== null && !(typeof left === 'number' && left >= 0 && left <= 100000)) return no(400, 'credit', { say: 'That isn\u2019t an amount. Try something like 5.00.' });
    this.put('credit', left === null ? null : { left });
    return this.hello(true);
  }
  dry() { if (this.get('credit')) this.put('credit', { left: 0 }); }   // Claude said there's none left, which beats the sum
  log(u, who = 'main') {
    const day = new Date().toISOString().slice(0, 10), c = this.get('credit'), cost = Claude.cost(u);
    if (c && cost) this.put('credit', c.left > 0 ? { left: c.left - cost } : null);   // it worked with nothing left, so credit was added: ask again
    this.sql.exec('INSERT INTO spent (day, who, model, calls, i, o, w) VALUES (?1, ?2, ?3, 1, ?4, ?5, ?6) ON CONFLICT (day, who, model) DO UPDATE SET calls = calls + 1, i = i + ?4, o = o + ?5, w = w + ?6', day, who, u.model, u.i, u.o, u.w);
    this.sql.exec('INSERT INTO used (day, model, calls, i, o, w) VALUES (?1, ?2, 1, ?3, ?4, ?5) ON CONFLICT (day, model) DO UPDATE SET calls = calls + 1, i = i + ?3, o = o + ?4, w = w + ?5', day, u.model, u.i, u.o, u.w);
  }
  mine() { return (this.who === 'main' && this.env.ANTHROPIC_API_KEY) || this.get('key') || ''; }
  async ask(run) {
    const home = this.env.CLAUDE_URL, key = this.mine();
    if (!key && this.who !== 'main') {   // a friend with no key of their own: yours, if you've shared it
      const owner = box(this.env, 'main'), lent = await owner.lend(this.who), used = [];
      if (!lent) return no(409, 'nokey', { say: 'That needs a Claude key. Add your own, or ask the friend who invited you to share theirs.' });
      if (lent.full) return no(429, 'limit', { say: 'That\u2019s ' + LENT + ' requests today, the most you can make on a friend\u2019s key.' });
      const bill = async () => { for (const u of used) await owner.log(u, this.who); };
      let got; try { got = await run({ key: lent.key, home, model: lent.model, log: (u) => used.push(u) }); } catch (e) { await bill(); if (e.code === 'credit') await owner.dry(); throw e; }
      await bill(); return reply({ got });
    }
    if (!key) return no(409, 'nokey', { say: 'Add your Claude key first.' });
    const today = this.sql.exec('SELECT SUM(calls) AS n FROM used WHERE day = ?', new Date().toISOString().slice(0, 10)).toArray()[0].n || 0;
    if (today >= DAILY) return no(429, 'limit', { say: 'That\u2019s ' + DAILY + ' requests today, the most Scoreboard allows.' });
    try { return reply({ got: await run({ key, home, model: this.model(), log: (u) => this.log(u) }) }); } catch (e) { if (e.code === 'credit') this.dry(); throw e; }
  }

  // ---------------- friends. Your Box keeps the list; each friend's Box is opened, and emptied, from here
  friends(url) { return (this.get('friends') || []).map(({ slug, name, share, mine, theirs }) => ({ slug, name, share: !!share, mine: !!mine, theirs: !!theirs, url: url.origin + '/f/' + slug + '/' })); }
  async friend(body, url) {
    const list = this.get('friends') || [], f = list.find((x) => x.slug === body.slug), old = !f && body.back === true && this.left().find((x) => x.slug === body.slug);
    if (old) {
      if (list.length >= 10) return no(400, 'many', { say: 'Ten friends is the most it can hold.' });
      const there = await box(this.env, old.slug).back();
      this.put('left', (this.get('left') || []).filter((x) => x.slug !== old.slug));
      if (there) this.put('friends', (this.get('friends') || []).concat({ slug: old.slug, name: old.name, share: false }));   // your key and swapping trends are asked for again
      return reply({ me: this.get('me') || '', friends: this.friends(url), left: this.left() });
    }
    if (body.slug && !f) return no(404, 'none');
    if (!f) {
      const name = String(body.name || '').trim().slice(0, 24);
      if (!name) return no(400, 'name');
      if (list.length >= 10) return no(400, 'many', { say: 'Ten friends is the most it can hold.' });
      const slug = [...crypto.getRandomValues(new Uint8Array(10))].map((x) => 'abcdefghjkmnpqrstuvwxyz23456789'[x % 31]).join('');
      await box(this.env, slug).begin();
      this.put('friends', (this.get('friends') || []).concat({ slug, name, share: false }));
    } else if (body.gone === true) {
      await box(this.env, f.slug).leave();
      this.put('friends', (this.get('friends') || []).filter((x) => x.slug !== f.slug));
      this.put('left', (this.get('left') || []).filter((x) => Date.now() - x.at < KEEP).concat({ slug: f.slug, name: f.name, at: Date.now() }));
    } else if (typeof body.swap === 'boolean') {
      const me = String(body.me || '').trim().slice(0, 24) || this.get('me');
      if (body.swap && !me) return no(400, 'me', { say: 'Add your name first.' });
      if (me) this.put('me', me);
      this.change(f.slug, body.swap ? { mine: true } : { mine: false, theirs: false });
    } else this.change(f.slug, { share: body.share === true });
    return reply({ me: this.get('me') || '', friends: this.friends(url), left: this.left() });
  }
  left() { return (this.get('left') || []).map(({ slug, name, at }) => ({ slug, name, days: Math.ceil((at + KEEP - Date.now()) / 864e5) })).filter((x) => x.days > 0); }   // removed, and can still come back
  // for swapping trends, a yes counts for one side; stopping ends it for both
  change(slug, more) { this.put('friends', (this.get('friends') || []).map((x) => (x.slug === slug ? { ...x, ...more } : x))); }
  swapping(slug) { return this.made && (this.get('friends') || []).some((x) => x.slug === slug && x.mine && x.theirs); }

  // these are only ever called from one Box to another, never from the web
  facing(slug) { const f = (this.get('friends') || []).find((x) => x.slug === slug); return f ? [{ slug: 'host', name: this.get('me') || 'Your friend', mine: !!f.theirs, theirs: !!f.mine }] : []; }   // the same friendship, seen from the friend's side
  answer(slug, yes) { this.change(slug, yes ? { theirs: true } : { mine: false, theirs: false }); return this.facing(slug); }
  trendsFor(slug) { return this.swapping(slug) ? this.trends() : null; }
  trends() {   // only what the Trends page is drawn from: no food names, no notes, no times of day for workouts
    const days = {}, works = {}, from = new Date(Date.now() - 400 * 864e5).toISOString().slice(0, 10), read = (kind) => this.sql.exec('SELECT p, body FROM docs WHERE p LIKE ? AND body IS NOT NULL', kind + '/%').toArray().map((r) => [r.p.slice(kind.length + 1), JSON.parse(r.body)]);
    if (!this.made) return { days, works };
    read('days').filter(([k]) => k >= from).forEach(([k, d]) => {
      const o = {}, eat = Array.isArray(d.eat) ? d.eat : [];
      if (d.bw) o.bw = d.bw;
      if (d.st) o.st = d.st; else if (d.wake !== undefined && d.bed !== undefined) { o.bed = 0; o.wake = d.wake - d.bed; }   // how long, not when
      if (eat.length) { const sum = { q: 1 }; ['c', 'p', 'k', 's', 'u'].forEach((f) => { if (eat.every((e) => e[f] !== undefined)) sum[f] = eat.reduce((a, e) => a + e[f] * e.q, 0); }); if (sum.c !== undefined) o.eat = [sum]; }
      if (Object.keys(o).length) days[k] = o;
    });
    let n = 0;
    read('works').filter(([, w]) => w.done && w.date >= from && Array.isArray(w.ex)).forEach(([, w]) => {
      const ex = w.ex.filter((x) => x.sets && x.sets.length).map((x) => ({ n: x.n, m: x.m, kind: x.kind, sets: x.sets.map((s) => ({ w: s.w, r: s.r, l: s.l, warm: !!s.warm, d: [] })) }));
      if (ex.length) { const id = 'w' + n++; works[id] = { id, date: w.date, done: true, ex }; }
    });
    return { days, works };
  }
  begin() { this.make(); }
  // a friend who's removed is locked out at once. Their log is emptied 30 days later, unless they're brought back
  async leave() { this.put('gone', Date.now()); await this.ctx.storage.setAlarm(Date.now() + KEEP); }
  async back() { if (!this.made) return false; this.put('gone', null); await this.ctx.storage.deleteAlarm(); return true; }
  async alarm() { const at = this.made && this.get('gone'); if (!at) return; if (Date.now() - at < KEEP - 6e4) { await this.ctx.storage.setAlarm(at + KEEP); return; } await this.ctx.storage.deleteAll(); this.made = false; }
  sharing(slug) { const f = this.made && (this.get('friends') || []).find((x) => x.slug === slug && x.share), key = f && (this.env.ANTHROPIC_API_KEY || this.get('key')); return key ? { f, key } : null; }
  lends(slug) { return !!this.sharing(slug); }
  lend(slug) {
    const s = this.sharing(slug), day = new Date().toISOString().slice(0, 10);
    if (!s) return null;
    const n = s.f.day === day ? s.f.n : 0;
    if (n >= LENT) return { full: true };
    this.put('friends', this.get('friends').map((x) => (x.slug === slug ? { ...x, day, n: n + 1 } : x)));
    return { key: s.key, model: Claude.FRIENDS };   // whatever you use yourself
  }
}
