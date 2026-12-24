// Bassatab offline: keep the app on the phone, refresh it in the background when online.
const CACHE = 'bassatab-0591f93';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const ours = url.origin === location.origin;
  const libs = /(^|\.)(fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net|tessdata\.projectnaptha\.com)$/.test(url.hostname);
  if (!ours && !libs) return;
  if (req.mode === 'navigate' && ours){
    e.respondWith(caches.open(CACHE).then(async c => {
      // Strax úr símanum (áður beið appið eftir netinu, allt að 3,5 sek.). Ný útgáfa er nýtt sw.js með eigin geymslu: hún sækir sig í bakgrunni og síðan endurhleðst sjálf.
      const hit = await c.match('./index.html'); if (hit) return hit;
      try { const r = await fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }); if (r && r.ok) c.put('./index.html', r.clone()); return r; } catch(err){ return Response.error(); }
    }));
    return;
  }
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(req, { ignoreSearch: ours });
    const net = fetch(req).then(r => { if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r; }).catch(() => null);
    if (hit){ e.waitUntil(net); return hit; }
    return (await net) || (req.mode === 'navigate' ? c.match('./index.html') : Response.error());
  }));
});
// Tilkynning frá Bassaeyranu: lagið er tilbúið. Ýtt á hana = appið opnast á „Niðurhal“
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json(); } catch(err){}
  e.waitUntil(self.registration.showNotification(String(d.t || 'Bassatab').slice(0, 120), { body: String(d.b || '').slice(0, 200), tag: 'bt-' + String(d.id || ''), icon: './icon-192.png', badge: './icon-192.png', lang: 'is' }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(L => { const c = L[0]; if (c){ c.postMessage({ bt: 'dl' }); return c.focus(); } return self.clients.openWindow('./?dl'); }));
});
