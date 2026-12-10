
<<<<<<< HEAD
const CACHE = "sudoku-v20";
=======
const CACHE = "sudoku-v19";
>>>>>>> 2967616a7281ce92392b9105a50c7e7c6273fdcc
const FILES = [
  "./",
  "index.html",
  "css/style.css",
  "js/script.js",
  "js/i18n.js",
  "js/sort.js",
  "js/cloud.js",
  "js/supabase-config.js",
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
          )
          .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  // Supabase y Google se piden directo a la red
  if (new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request)));
});