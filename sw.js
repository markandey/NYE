const CACHE = "nye-countdown-v2";
const BASE = new URL("./", self.location.href);

const ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./css/fonts.css",
  "./css/app.css",
  "./js/app.js",
  "./js/countdown.js",
  "./js/settings.js",
  "./js/audio.js",
  "./js/celebration.js",
  "./js/themes.js",
  "./fonts/bebas-neue-latin.woff2",
  "./fonts/bebas-neue-latin-ext.woff2",
  "./fonts/cinzel-latin.woff2",
  "./fonts/cinzel-latin-ext.woff2",
  "./fonts/cormorant-latin.woff2",
  "./fonts/cormorant-latin-ext.woff2",
  "./fonts/orbitron-latin.woff2",
  "./fonts/oswald-latin.woff2",
  "./fonts/oswald-latin-ext.woff2",
  "./fonts/share-tech-mono-latin.woff2",
  "./fonts/vt323-latin.woff2",
  "./fonts/vt323-latin-ext.woff2",
  "./icons/icon.svg",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/apple-touch-icon.png",
  "./icons/favicon-32.png",
].map((path) => new URL(path, BASE).href);

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return fetch(request)
        .then((response) => {
          const copy = response.clone();
          if (response.ok) {
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => {
          if (request.mode === "navigate") {
            return caches.match(new URL("./index.html", BASE).href);
          }
          return caches.match(new URL("./", BASE).href);
        });
    })
  );
});
