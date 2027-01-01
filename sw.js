// Opens the newest page when online, and the last good copy when Wi-Fi is down.
var CACHE = 'wall-page', PAGE = 'index.html', WAIT_MS = 8000;

function newest() {
  return fetch(PAGE + '?load=' + Date.now(), { cache: 'no-store' }).then(function (res) {
    if (!res.ok) throw new Error('HTTP ' + res.status);
    var copy = res.clone();
    return caches.open(CACHE).then(function (c) { return c.put(PAGE, copy); }).then(function () { return res; });
  });
}
function saved() {
  return caches.open(CACHE).then(function (c) { return c.match(PAGE); });
}

self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(newest());
});
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function (e) {
  if (e.request.mode !== 'navigate') return;
  var fresh = newest();
  var slow = new Promise(function (resolve) { setTimeout(resolve, WAIT_MS); }).then(saved);
  e.respondWith(
    Promise.race([fresh, slow.then(function (copy) { return copy || fresh; })])
      .catch(function () { return saved().then(function (copy) { return copy || Response.error(); }); })
  );
});
