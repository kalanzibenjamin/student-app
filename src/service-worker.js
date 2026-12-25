const CACHE_NAME = __CACHE_NAME__;
const PRECACHE_URLS = __PRECACHE_URLS__;
const APP_ROUTES = __APP_ROUTES__;
const OFFLINE_URL = new URL("./offline.html", self.registration.scope).href;

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      await cache.addAll(PRECACHE_URLS);
      await Promise.all(
        Object.entries(APP_ROUTES).map(async ([route, page]) => {
          const routeUrl = new URL(route, self.registration.scope).href;
          const pageUrl = new URL(page, self.registration.scope).href;
          const response = await cache.match(pageUrl);
          if (response) await cache.put(routeUrl, response.clone());
        }),
      );
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("student-app-") && key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        try {
          const response = await fetch(request);
          if (response.ok && response.type === "basic") {
            await cache.put(request, response.clone());
          }
          return response;
        } catch {
          const cachedPage = await cache.match(request, { ignoreSearch: true });
          if (cachedPage) return cachedPage;

          const route = Object.keys(APP_ROUTES).find(
            (path) => new URL(path, self.registration.scope).pathname === url.pathname,
          );
          if (route) {
            const pageUrl = new URL(APP_ROUTES[route], self.registration.scope).href;
            const routePage = await cache.match(pageUrl);
            if (routePage) return routePage;
          }

          return cache.match(OFFLINE_URL);
        }
      })(),
    );
    return;
  }

  const isStaticAsset =
    /\.(?:js|css|svg|png|jpe?g|webp|ico|json|webmanifest|woff2?|ttf)$/i.test(url.pathname) &&
    !url.pathname.startsWith("/api/");

  if (!isStaticAsset) return;

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const cachedResponse = await cache.match(request, { ignoreSearch: true });
      if (cachedResponse) return cachedResponse;

      try {
        const response = await fetch(request);
        if (response.ok && response.type === "basic") {
          await cache.put(request, response.clone());
        }
        return response;
      } catch {
        return cache.match(request, { ignoreSearch: true });
      }
    })(),
  );
});
