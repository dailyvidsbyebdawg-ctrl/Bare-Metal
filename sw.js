const V = 'bm-xddfb9cf403', FILES = ["./", "./air.js", "./airview.js", "./building.js", "./config.js", "./coop.js", "./crew.js", "./crewview.js", "./data.js", "./decor.js", "./ending.js", "./extras.js", "./fade.js", "./fishlife.js", "./folks.js", "./games.js", "./grow.js", "./growview.js", "./index.html", "./launch.js", "./main.js", "./manifest.webmanifest", "./net.js", "./parts.js", "./pets.js", "./phone.js", "./pwa.js", "./repair.js", "./rewards.js", "./shop.js", "./sim.js", "./social.js", "./specs.js", "./specsheet.js", "./street.js", "./studio.js", "./style.css", "./tank.js", "./town.js", "./townview.js", "./ui.css", "./ui.js", "./variants.js", "./web.css", "./web.js", "./world.js", "./icons/apple-touch-icon.png", "./icons/favicon.png", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/icon-mask.png", "./lib/supabase.js", "./lib/three.min.js"], KEEP = 'bm-extra';
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(u => new Request(u, { cache: 'reload' }))))));
self.addEventListener('message', e => { if (e.data === 'go') self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('bm-') && n !== V && n !== KEEP).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET') return;
  const font = /(^|\.)(googleapis|gstatic)\.com$/.test(u.hostname) && u.hostname.startsWith('fonts.'), mine = u.origin === location.origin; if (!mine && !font) return;
  if (font || /\/music\//.test(u.pathname)) return e.respondWith(caches.open(KEEP).then(async c => (await c.match(q)) || fetch(q).then(r => { if (r.ok || r.type === 'opaque') c.put(q, r.clone()); return r; })));
  e.respondWith(caches.open(V).then(async c => (await c.match(q.mode === 'navigate' ? './index.html' : q, { ignoreSearch: true })) || fetch(q)));
});
