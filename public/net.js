/* Talking to your own server. Every reply is JSON; a problem is thrown as { code, say, wait, left }. */
const Net = (() => {
  let out = () => {};
  const call = async (method, path, body) => {
    let r;
    try { r = await fetch('/api/' + path, { method, credentials: 'same-origin', cache: 'no-store', headers: method === 'POST' ? { 'x-scoreboard': '1', 'content-type': 'application/json' } : {}, ...(method === 'POST' ? { body: JSON.stringify(body || {}) } : {}) }); } catch (e) { throw { code: 'offline', say: 'No signal. Try again when you\u2019re connected.' }; }
    const got = await r.json().catch(() => null);
    if (r.ok && got) return got;
    if (r.status === 401) out();
    throw { code: (got && got.error) || 'server', say: (got && got.say) || 'Scoreboard\u2019s server didn\u2019t answer. Try again in a minute.', ...(got || {}) };
  };
  return { get: (p) => call('GET', p), post: (p, b) => call('POST', p, b), onOut: (f) => { out = f; } };
})();
