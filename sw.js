/* Servis çalışanı: siteyi telefona kurulabilir ve internetsiz kullanılabilir yapar.
   Sayfalar, JSON, JS ve CSS için önce ağ (güncel kalsın), olmazsa kayıtlı kopya; diğer dosyalar için önce kayıtlı kopya,
   arkada güncelleme. Admin paneli ve başka sitelere giden istekler hiç kaydedilmez. */
var V = 'atolye-v9';
var CORE = [
  './', 'index.html', 'cv/', 'gizlilik/', '404.html', 'manifest.webmanifest',
  'assets/fonts/fonts.css', 'assets/de.js', 'assets/theme.js', 'assets/fx.js', 'assets/skies.js', 'assets/cursor.js', 'assets/nav.js', 'assets/locks.js',
  'assets/quotes.js', 'assets/gallery.js', 'assets/certs.js', 'assets/analytics.js', 'assets/home.js', 'assets/kilit.js', 'assets/logo-e.svg',
  'tools/mohr-cemberi/', 'tools/kam-tasarimi/', 'tools/sasi-kural-kontrol/'
];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(V).then(function (c) { return Promise.all(CORE.map(function (u) { return c.add(u).catch(function () {}); })); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== V; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || /\/admin\//.test(u.pathname)) return;
  var fresh = r.mode === 'navigate' || /\.(html|json|enc|webmanifest|js|mjs|css)$/.test(u.pathname) || /\/$/.test(u.pathname);
  if (fresh) {
    e.respondWith(fetch(r).then(function (res) {
      if (res.ok) { var cp = res.clone(); caches.open(V).then(function (c) { c.put(r, cp); }); }
      return res;
    }).catch(function () {
      return caches.match(r, { ignoreSearch: true }).then(function (hit) { return hit || (r.mode === 'navigate' ? caches.match('404.html') : Response.error()); });
    }));
    return;
  }
  e.respondWith(caches.match(r).then(function (hit) {
    var net = fetch(r).then(function (res) { if (res.ok) { var cp = res.clone(); caches.open(V).then(function (c) { c.put(r, cp); }); } return res; }).catch(function () { return hit; });
    return hit || net;
  }));
});
