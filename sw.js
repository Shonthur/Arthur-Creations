/* Avalon service worker: the site always tries the network first, so visitors see new work at once.
   When offline it shows the last copy it saved, or a small offline page. */
var CACHE = 'avalon-v1';
self.addEventListener('install', function (e) { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(fetch(r).then(function (res) {
    if (res && res.ok) { var c = res.clone(); caches.open(CACHE).then(function (ca) { ca.put(r, c); }); }
    return res;
  }).catch(function () {
    return caches.match(r).then(function (m) {
      return m || (r.mode === 'navigate' ? new Response('<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><body style="font-family:sans-serif;padding:32px;text-align:center"><h1>You are offline</h1><p>Please connect to the internet and try again.</p></body>', { headers: { 'Content-Type': 'text/html' } }) : Response.error());
    });
  }));
});
