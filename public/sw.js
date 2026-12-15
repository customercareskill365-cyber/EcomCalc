const CACHE_NAME = "ecomcalc-pwa-v3";

const PRECACHE_URLS = [
  "/",
  "/compare/",
  "/score/",
  "/calendar/",
  "/guide/",
  "/manifest.webmanifest",
  "/favicon.ico",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-192.png",
  "/icons/icon-maskable-512.png",
  "/icons/icon.svg",
  "/images/anime-bg.jpg",
  "/images/anime-logo.png",
  "/images/mascot-hype.webp",
  "/images/mascot-focus.webp",
  "/images/mascot-shock.webp"
];

const OPTIONAL_PRECACHE_URLS = [
  "/index.txt",
  "/compare/index.txt",
  "/score/index.txt",
  "/calendar/index.txt",
  "/guide/index.txt"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then(async (cache) => {
        await cache.addAll(PRECACHE_URLS);
        await Promise.allSettled(
          OPTIONAL_PRECACHE_URLS.map((url) => cache.add(url))
        );
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") {
    return;
  }

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) {
    return;
  }

  // Network-first for HTML navigations so fresh content arrives when online,
  // falling back cleanly across query-string / trailing-slash variants when offline.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          if (cached) return cached;
          const ignoredSearch = await caches.match(request, {
            ignoreSearch: true
          });
          if (ignoredSearch) return ignoredSearch;
          const normPath = url.pathname.endsWith("/")
            ? url.pathname
            : `${url.pathname}/`;
          const normMatch = await caches.match(normPath, {
            ignoreSearch: true
          });
          if (normMatch) return normMatch;
          const fallback = await caches.match("/");
          return fallback || Response.error();
        })
    );
    return;
  }

  // Stale-while-revalidate for JS, CSS, JSON, RSC payloads, fonts, and images
  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => {
          if (cached) return cached;
          const fallbackMatch = await caches.match(request, {
            ignoreSearch: true
          });
          return fallbackMatch || Response.error();
        });

      return cached || networkFetch;
    })
  );
});
