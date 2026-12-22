/* The private server. Everything in public/ is the app itself and holds nothing personal.
   Every request for data comes here, and one Durable Object ("Box") keeps it all in its own small database:
     docs      days, workouts and meals, each with the number of the change that last touched it
     meta      the passcode (scrambled), the Claude key, the sleep link, settings
     sessions  phones and computers that are signed in (scrambled)
     used      what Claude has been asked for, by day, for the cost shown in the app */
import { DurableObject } from 'cloudflare:workers';
import * as Claude from './claude.js';
import { nights, plain } from './sleep.js';

export default {
  async fetch(req, env) {
    const { pathname } = new URL(req.url);
    if (!/^\/(api|s)\//.test(pathname)) return new Response('Not found', { status: 404 });
    return env.BOX.get(env.BOX.idFromName('main')).fetch(req);
  }
};

const YEAR = 34560000, COOKIE = '__Host-scoreboard', DAILY = 200;   // seconds signed in; most Claude requests in a day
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
const PATH = /^(days\/\d{4}-\d\d-\d\d|works\/[\w-]{1,60}|app\/main)$/;
const easy = (p) => /^(\d)\1+$/.test(p) || '01234567890'.includes(p) || '09876543210'.includes(p);

export class Box extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS docs (p TEXT PRIMARY KEY, body TEXT, v INTEGER NOT NULL);
      CREATE INDEX IF NOT EXISTS docs_v ON docs (v);
      CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, body TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS sessions (h TEXT PRIMARY KEY, at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS used (day TEXT, model TEXT, calls INTEGER, i INTEGER, o INTEGER, w INTEGER, PRIMARY KEY (day, model));`);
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
    if (at.startsWith('/s/')) return this.sleep(req, at.slice(3));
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
    if (at === '/api/leave' && post) { this.sql.exec('DELETE FROM sessions WHERE h = ?', inside); return reply({ ok: true }, 200, { 'set-cookie': COOKIE + '=; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=0' }); }
    if (at === '/api/key' && post) return this.key(String(body.key || '').trim());
    if (at === '/api/model' && post) { if (!Claude.MODELS[body.model]) return no(400, 'model'); this.put('model', body.model); return this.hello(inside); }
    if (at === '/api/sleep-link' && post) return reply({ url: url.origin + '/s/' + this.link(body.fresh) });
    if (at === '/api/food' && post) return this.ask((o) => Claude.food({ ...o, text: String(body.text || '').slice(0, 300), note: String(body.note || '').slice(0, 200), was: body.was }));
    if (at === '/api/photo' && post) return this.ask((o) => Claude.photo({ ...o, image: String(body.image || ''), note: String(body.note || '').slice(0, 200), was: body.was }));
    if (at === '/api/gaps' && post) return this.ask((o) => Claude.gaps({ ...o, foods: (Array.isArray(body.foods) ? body.foods : []).slice(0, 40) }));
    return no(404, 'none');
  }

  // ---------------- signing in
  async known(req) {
    const m = (req.headers.get('cookie') || '').match(new RegExp('(?:^|; *)' + COOKIE + '=([0-9a-f]{64})'));
    if (!m) return null;
    const h = await hash(m[1]);
    return this.sql.exec('SELECT h FROM sessions WHERE h = ?', h).toArray().length ? h : null;
  }
  hello(inside) {
    const set = !!(this.env.PASSCODE || this.get('pass'));
    if (!inside) return reply({ set, in: false });
    const key = this.env.ANTHROPIC_API_KEY || this.get('key') || '', month = new Date().toISOString().slice(0, 7);
    const cost = this.sql.exec("SELECT model, SUM(calls) AS n, SUM(i) AS i, SUM(o) AS o, SUM(w) AS w FROM used WHERE day LIKE ? GROUP BY model", month + '%').toArray().reduce((a, r) => { const m = Claude.MODELS[r.model]; return a + (m ? r.i / 1e6 * m.in + r.o / 1e6 * m.out : 0) + r.w * 0.01; }, 0);
    return reply({ set, in: true, key: key ? key.slice(-4) : '', model: this.model(), models: Object.entries(Claude.MODELS).map(([id, m]) => ({ id, name: m.name })), cost });
  }
  async enter(pass) {   // the first passcode ever entered becomes the passcode; after that it has to match
    if (!/^\d{6}$/.test(pass)) return no(400, 'digits');
    const own = this.env.PASSCODE, kept = this.get('pass');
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
    return reply({ ok: true }, 200, { 'set-cookie': COOKIE + '=' + token + '; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=' + YEAR });
  }

  // ---------------- saving. Each change gets the next number; a phone asks for everything after the last one it saw
  pull(since) {
    const rows = this.sql.exec('SELECT p, body, v FROM docs WHERE v > ? ORDER BY v', since).toArray();
    return reply({ v: this.get('v') || 0, docs: rows.map((r) => [r.p, r.body === null ? null : JSON.parse(r.body)]), sleep: this.get('sleep') });
  }
  push(docs) {   // { p, set: fields to change, cut: fields to remove } or { p, all: the whole thing } or { p, gone: true }
    if (!Array.isArray(docs) || docs.length > 500 || docs.some((d) => !isMap(d) || !PATH.test(d.p) || !(d.gone === true || isMap(d.all) || isMap(d.set)))) return no(400, 'body');
    let v = this.get('v') || 0; const from = v;
    this.ctx.storage.transactionSync(() => {
      docs.forEach((d) => {
        let next = null;
        if (d.all) next = d.all; else if (d.set) {
          const r = this.sql.exec('SELECT body FROM docs WHERE p = ?', d.p).toArray()[0];
          next = { ...(r && r.body ? JSON.parse(r.body) : {}), ...d.set };
          (Array.isArray(d.cut) ? d.cut : []).forEach((k) => delete next[k]);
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
    if (req.method !== 'POST') return say('The link works. The shortcut has to send to it with the method set to POST.', 405);
    if (+(req.headers.get('content-length') || 0) > 2e6) return say('That was too much at once. Send the last 3 days.', 413);
    const got = nights(await plain(req)), dates = Object.keys(got).sort(), old = this.get('sleep') || { nights: {} }, all = old.nights, full = (n) => n.st.d + n.st.r + n.st.c + n.st.u;
    dates.forEach((d) => { if (!all[d] || full(got[d]) >= full(all[d])) all[d] = got[d]; });
    this.put('sleep', { at: Date.now(), n: dates.length, nights: Object.fromEntries(Object.keys(all).sort().slice(-10).map((d) => [d, all[d]])) });
    if (!dates.length) return say('Scoreboard got the message but found no sleep in it. Check that each line has the value, the start date and the end date.', 422);
    const last = got[dates[dates.length - 1]], m = full(last);
    return say('Scoreboard has your sleep: ' + Math.floor(m / 60) + ' h ' + m % 60 + ' min last night.');
  }

  // ---------------- Claude
  model() { const m = this.get('model'); return Claude.MODELS[m] ? m : Claude.FIRST; }
  async key(key) {
    if (!/^sk-ant-[\w-]{20,300}$/.test(key)) return no(400, 'shape');
    await Claude.check({ key, home: this.env.CLAUDE_URL, model: this.model(), log: (u) => this.log(u) });
    this.put('key', key);
    return this.hello(true);
  }
  log(u) {
    const day = new Date().toISOString().slice(0, 10);
    this.sql.exec('INSERT INTO used (day, model, calls, i, o, w) VALUES (?1, ?2, 1, ?3, ?4, ?5) ON CONFLICT (day, model) DO UPDATE SET calls = calls + 1, i = i + ?3, o = o + ?4, w = w + ?5', day, u.model, u.i, u.o, u.w);
  }
  async ask(run) {
    const key = this.env.ANTHROPIC_API_KEY || this.get('key');
    if (!key) return no(409, 'nokey', { say: 'Add your Claude key first.' });
    const today = this.sql.exec('SELECT SUM(calls) AS n FROM used WHERE day = ?', new Date().toISOString().slice(0, 10)).toArray()[0].n || 0;
    if (today >= DAILY) return no(429, 'limit', { say: 'That\u2019s ' + DAILY + ' requests today, the most Scoreboard allows.' });
    return reply({ got: await run({ key, home: this.env.CLAUDE_URL, model: this.model(), log: (u) => this.log(u) }) });
  }
}
