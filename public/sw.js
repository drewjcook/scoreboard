/* A copy of the app on the phone. VERSION changes whenever any file does (see tools/version.js), which is how a new one is noticed. */
const VERSION = "5757e9008a", FILES = ["/app.css","/app.js","/app.webmanifest","/data.js","/dc.js","/fonts/fonts.css","/fonts/sofia-sans-condensed.woff2","/fonts/sofia-sans-extra-condensed.woff2","/gate.js","/icons/180.png","/icons/192.png","/icons/512.png","/","/lifting.js","/main.js","/motion.js","/net.js","/preact.js","/scan.js","/scan/reader.js","/scan/zxing_reader.wasm","/stats.js","/store.js"];
const APP = 'app-' + VERSION, FOOD = 'food-1';
self.addEventListener('install', (e) => { e.waitUntil(caches.open(APP).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== APP && k !== FOOD).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || /^\/(api|s)\//.test(u.pathname)) return;
  if (u.pathname.startsWith('/food/')) {   // packaged-food lists are kept once they've been used
    e.respondWith(caches.open(FOOD).then(async (c) => { const hit = await c.match(e.request); if (hit) return hit; const r = await fetch(e.request); if (r.ok) c.put(e.request, r.clone()); return r; }));
    return;
  }
  e.respondWith(caches.open(APP).then(async (c) => (await c.match(e.request.mode === 'navigate' ? '/' : e.request, { ignoreSearch: true })) || fetch(e.request)));
});
