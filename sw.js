/* Service worker: makes the whole site work offline.
   - Pages, CSS, JS and data: network first (so a new deploy shows up straight away),
     falling back to the cache when offline or when the network takes over 3 s.
   - Images and fonts: cache first. The CV PDF is network first so a rebuilt CV is never stale.
   Bump VERSION when the PRECACHE list changes. */

var VERSION = "2026-12-04-2";
var CORE = "core-" + VERSION;
var RUNTIME = "runtime-" + VERSION;

var PRECACHE = [
  "./",
  "index.html",
  "cv.html",
  "manifest.webmanifest",
  "assets/css/style.css",
  "assets/css/cv.css",
  "assets/js/script.js",
  "assets/js/demo.js",
  "assets/js/cv.js",
  "assets/data/profile.js",
  "assets/data/land.js",
  "assets/imgs/favicon.svg",
  "assets/imgs/apple-touch-icon.png",
  "assets/imgs/icon-192.png",
  "assets/imgs/icon-512.png",
  "assets/imgs/work/salio.webp",
  "assets/imgs/work/urizon.webp",
  "assets/imgs/work/lemawasi.webp",
  "assets/imgs/work/seasmart.webp",
  "assets/imgs/work/clickconnect.webp",
  "assets/imgs/work/strobell.webp",
  "assets/imgs/work/stonefield.webp",
  "assets/imgs/work/drnadia.webp",
  "assets/pdfs/Joseph_Theuri_CV.pdf"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CORE).then(function (cache) { return cache.addAll(PRECACHE); }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CORE && k !== RUNTIME; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

function networkFirst(request, cacheName, fallbackUrl) {
  return caches.open(cacheName).then(function (cache) {
    var network = fetch(request).then(function (res) {
      if (res && res.ok) cache.put(request, res.clone());
      return res;
    });
    var fromCache = function () {
      return cache.match(request, { ignoreSearch: true }).then(function (hit) {
        return hit || (fallbackUrl ? cache.match(fallbackUrl) : undefined);
      });
    };
    var timeout = new Promise(function (resolve) {
      setTimeout(function () { fromCache().then(function (hit) { if (hit) resolve(hit); }); }, 3000);
    });
    return Promise.race([
      network.catch(function () { return fromCache().then(function (hit) { return hit || Promise.reject(new Error("offline")); }); }),
      timeout
    ]);
  });
}

function cacheFirst(request, cacheName) {
  return caches.match(request, { ignoreSearch: true }).then(function (hit) {
    if (hit) return hit;
    return fetch(request).then(function (res) {
      // opaque (status 0) responses come from cross-origin requests such as Google Fonts CSS
      if (res && (res.ok || res.type === "opaque")) {
        var copy = res.clone();
        caches.open(cacheName).then(function (cache) { cache.put(request, copy); });
      }
      return res;
    });
  });
}

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);

  if (url.origin === self.location.origin) {
    if (req.mode === "navigate") {
      event.respondWith(networkFirst(req, CORE, url.pathname.endsWith("cv.html") ? "cv.html" : "./"));
    } else if (/\.(?:js|css|webmanifest|pdf)$/.test(url.pathname)) {
      event.respondWith(networkFirst(req, CORE));
    } else {
      event.respondWith(cacheFirst(req, CORE));
    }
    return;
  }

  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    event.respondWith(cacheFirst(req, RUNTIME));
  } else if (url.hostname === "api.github.com") {
    event.respondWith(networkFirst(req, RUNTIME));
  }
});
