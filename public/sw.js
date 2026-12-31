/* A copy of the app on the phone. VERSION changes whenever any file does (see tools/version.js), which is how a new one is noticed. */
const VERSION = "6b6e611897", FILES = ["app.css","app.js","app.webmanifest","camera.js","cardio.js","checkin.js","data.js","days.js","dc.js","dishes.js","exercises.js","fonts/fonts.css","fonts/sofia-sans-condensed.woff2","fonts/sofia-sans-extra-condensed.woff2","food.js","gate.js","icons/180.png","icons/192.png","icons/512.png","./","lifting.js","macros.js","main.js","mix.js","motion.js","muscle.js","net.js","nights.js","preact.js","say.js","scan.js","scan/reader.js","scan/zxing_reader.wasm","screen.js","settings.js","stats.js","store.js","trends.js","week.js","widget.js","work.js","you.js"];
const HOME = new URL('./', location).pathname, MINE = HOME === '/' ? 'app-' : 'app-' + HOME, APP = MINE + VERSION, FOOD = 'food-1';   // a friend's address keeps its own copy
self.addEventListener('install', (e) => { e.waitUntil(caches.open(APP).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== APP && k.startsWith(MINE) && (HOME !== '/' || !k.startsWith('app-/'))).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(HOME)) return;
  const at = u.pathname.slice(HOME.length);
  if (/^(api|s|w)\//.test(at) || (HOME === '/' && at.startsWith('f/'))) return;
  if (at.startsWith('food/')) {   // packaged-food lists are kept once they've been used
    e.respondWith(caches.open(FOOD).then(async (c) => { const hit = await c.match(e.request); if (hit) return hit; const r = await fetch(e.request); if (r.ok) c.put(e.request, r.clone()); return r; }));
    return;
  }
  e.respondWith(caches.open(APP).then(async (c) => (await c.match(e.request.mode === 'navigate' ? HOME : e.request, { ignoreSearch: true })) || fetch(e.request)));
});
