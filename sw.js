
<<<<<<< HEAD
const CACHE = "sudoku-v9";
=======
<<<<<<< HEAD
const CACHE = "sudoku-v8";
=======
const CACHE = "sudoku-v7";
>>>>>>> 96e8b7ef8b5704e4733bf55e91b4a71d927ace28
>>>>>>> 8c9ec9c48e0fb675245df0c268d294d81965eed5
const FILES = [
  "./",
  "index.html",
  "css/style.css",
  "js/script.js",
  "js/i18n.js",
  "js/cloud.js",
  "js/firebase-config.js",
  "manifest.json",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable.png",
  "icons/apple-touch-icon.png",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith("sudoku-") && k !== CACHE)
            .map((k) => caches.delete(k)),
        ),
      ),
  );
});

self.addEventListener("fetch", (e) => {
  // Firebase y Google se piden directo a la red
  if (new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request)));
});
