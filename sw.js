/* global APP_VERSION */
importScripts("./js/version.js");

const VERSION = self.APP_VERSION || "dev";
const CACHE = `nye-countdown-${VERSION}`;
const BASE = new URL("./", self.location.href);
const NAV_TIMEOUT_MS = 2500;

const ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./css/fonts.css",
  "./css/app.css",
  "./js/version.js",
  "./js/polyfills.js",
  "./js/app.bundle.js",
  "./js/app.js",
  "./js/countdown.js",
  "./js/settings.js",
  "./js/audio.js",
  "./js/celebration.js",
  "./js/themes.js",
  "./js/cocktails.js",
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
      Promise.all(
        keys
          .filter((key) => key.startsWith("nye-countdown-") && key !== CACHE)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});

function fetchWithTimeout(request, ms) {
  if (typeof AbortController === "undefined") {
    return fetch(request, { cache: "no-store" });
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  return fetch(request, { cache: "no-store", signal: controller.signal }).then(
    (response) => {
      clearTimeout(timer);
      return response;
    },
    (error) => {
      clearTimeout(timer);
      throw error;
    }
  );
}

function isNavigationRequest(request, url) {
  if (request.mode === "navigate") return true;
  const path = url.pathname;
  return path.endsWith("/index.html") || path.endsWith("/");
}

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    const fresh = await fetchWithTimeout(request, NAV_TIMEOUT_MS);
    if (fresh && fresh.ok) {
      cache.put(request, fresh.clone());
      if (request.mode === "navigate" || new URL(request.url).pathname.endsWith("/index.html")) {
        cache.put(new URL("./index.html", BASE).href, fresh.clone());
      }
      return fresh;
    }
  } catch (error) {
    /* offline, timed out, or blocked */
  }
  return (
    (await cache.match(request, { ignoreSearch: true })) ||
    (await cache.match(new URL("./index.html", BASE).href)) ||
    (await cache.match(new URL("./", BASE).href)) ||
    Response.error()
  );
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request, { ignoreSearch: true });
  if (cached) return cached;
  const fresh = await fetch(request);
  if (fresh && fresh.ok) cache.put(request, fresh.clone());
  return fresh;
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Never let a cached service worker script pin the app to an old release.
  if (url.pathname.endsWith("/sw.js")) {
    event.respondWith(
      fetch(request, { cache: "no-store" }).catch(() => fetch(new URL("./sw.js", BASE).href, { cache: "no-store" }))
    );
    return;
  }

  if (
    isNavigationRequest(request, url) ||
    url.pathname.endsWith("/js/version.js") ||
    url.pathname.endsWith("/manifest.webmanifest")
  ) {
    event.respondWith(networkFirst(request));
    return;
  }

  event.respondWith(
    cacheFirst(request).catch(() => caches.match(request, { ignoreSearch: true }))
  );
});
