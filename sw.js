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
// Notifications of the Back Office (Pengaturan, "Notifikasi di HP ini"). Something is always shown: an iPhone takes the permission back otherwise.
self.addEventListener('push', e => {
  let m = {};
  try { m = e.data.json(); } catch (x) {}
  e.waitUntil(self.registration.showNotification(m.title || 'Red Wash Laundromat', { body: m.body || 'Buka Back Office', tag: m.tag, icon: 'admin-icon-192.png', data: { go: m.go || '' } }));
});
self.addEventListener('notificationclick', e => {
  const go = (e.notification.data || {}).go || '';
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => {
    const w = l.find(c => /\/admin(\.html)?$/.test(new URL(c.url).pathname));
    const open = () => self.clients.openWindow('admin.html' + (go ? '#' + go : ''));
    return w ? w.focus().then(() => w.postMessage({ go })).catch(open) : open();
  }));
});
