/* Kuhn Paradigm service worker: precaches every app file for offline use.
   IMPORTANT: bump APP_VERSION in js/version.js on every change to any cached file. */
importScripts('js/version.js');
var CACHE_NAME = 'kuhn-paradigm-v' + APP_VERSION;

var FILES = [
  './',
  'index.html',
  'css/style.css',
  'js/version.js',
  'js/app.js',
  'manifest.webmanifest',
  'icons/icon.svg',
  'icons/icon-180.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'content/ch-intro.json',
  'content/ch00.json', 'content/ch01.json', 'content/ch02.json', 'content/ch03.json',
  'content/ch04.json', 'content/ch05.json', 'content/ch06.json', 'content/ch07.json',
  'content/ch08.json', 'content/ch09.json', 'content/ch10.json', 'content/ch11.json',
  'content/ch12.json', 'content/ch13.json', 'content/ch14.json', 'content/ch15.json'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) { return cache.addAll(FILES); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k.indexOf('kuhn-paradigm-') === 0 && k !== CACHE_NAME; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // external source links are not cached
  // Network first (always the newest files when online), cache as the offline fallback.
  event.respondWith(
    fetch(req).then(function (res) {
      if (res && res.ok) {
        var copy = res.clone();
        caches.open(CACHE_NAME).then(function (cache) { cache.put(req, copy); });
      }
      return res;
    }).catch(function () {
      return caches.match(req, { ignoreSearch: true }).then(function (hit) {
        if (hit) return hit;
        if (req.mode === 'navigate') return caches.match('index.html');
        return new Response('Offline', { status: 503, statusText: 'Offline' });
      });
    })
  );
});
