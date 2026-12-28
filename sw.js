// Network first, so every push shows up at once; the last copy opens the app when there is no signal, or no answer within 3 seconds.
// Only this site's own files are cached: Google Sheets calls (another origin) are never touched.
const CACHE = 'redwash-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const u = new URL(req.url), key = u.origin + u.pathname.replace(/\/$/, '/index.html'); // one copy per page: "?scan=1" and "/" are the same page
  const saved = () => caches.match(key).then(r => r || caches.match(req, { ignoreSearch: true }));
  const net = fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(key, copy))); }
    return res;
  });
  const slow = new Promise(r => setTimeout(r, 3000)).then(saved).then(old => old || net); // nothing saved yet: keep waiting
  e.waitUntil(net.catch(() => {})); // a late answer is still saved, for the next opening
  e.respondWith(Promise.race([net, slow]).catch(saved));
});
