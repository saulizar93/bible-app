/* Service worker: makes the app shell (HTML, JS, CSS, icons, info pages)
 * available offline. Bible text, notes and the lexicon are NOT cached here —
 * the app stores those in IndexedDB itself (src/js/data.js), and the "Download
 * App" panel (src/js/offline.js) downloads whole translations into it.
 *
 * Bump SHELL_VERSION to force every installed copy to drop its old shell. */
const SHELL_VERSION = 5;
const CACHE = `shell-v${SHELL_VERSION}`;
const SCOPE = new URL(self.registration.scope);

// data/ files handled by IndexedDB in the app, and the data manifest (must always
// be the server's current copy) — leave them to the network.
const isAppData = (url) =>
  /\/data\/(bibles|notes|strongs|concord)\//.test(url.pathname) || /\/data\/manifest\.json$/.test(url.pathname);

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      const shell = ["./", "manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png"].map(
        (p) => new URL(p, SCOPE).href,
      );
      await cache.addAll(shell);
      // Precache the hashed JS/CSS referenced by index.html.
      try {
        const html = await (await fetch(SCOPE.href, { cache: "no-store" })).text();
        const assets = [...html.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g)].map((m) => new URL(m[1], SCOPE).href);
        // Reading fonts (Oswald, Comic Relief) bundled in the CSS: cache them too, so they work offline.
        for (const css of assets.filter((a) => a.endsWith(".css"))) {
          try {
            const text = await (await fetch(css)).text();
            const fonts = [...text.matchAll(/url\(["']?([^"')]+\.woff2?)["']?\)/g)].map((m) => new URL(m[1], css).href);
            assets.push(...fonts);
          } catch {
            /* not fatal */
          }
        }
        await cache.addAll(assets);
      } catch {
        /* offline during install — assets get cached on first use instead */
      }
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k.startsWith("shell-") && k !== CACHE).map((k) => caches.delete(k)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  if (url.origin !== SCOPE.origin || !url.pathname.startsWith(SCOPE.pathname)) return;
  if (isAppData(url)) return;

  // Pages: the network's copy if it answers within 2.5 s (to pick up new deployments);
  // otherwise the saved shell at once, so a slow connection never holds up the start.
  // A late network answer still replaces the saved shell for the next launch.
  if (req.mode === "navigate") {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE);
        const network = fetch(req).then((res) => {
          if (res.ok) cache.put(SCOPE.href, res.clone());
          return res;
        });
        event.waitUntil(network.catch(() => {}));
        const cached = await cache.match(SCOPE.href);
        if (!cached) return network.catch(() => Response.error());
        const slow = new Promise((r) => setTimeout(() => r(null), 2500));
        try {
          return (await Promise.race([network, slow])) || cached;
        } catch {
          return cached; // offline
        }
      })(),
    );
    return;
  }

  // Info pages (.md and their pictures): network first, so edits show at
  // once; the saved copy is used only when offline.
  if (/\/data\/pages\//.test(url.pathname)) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE);
        try {
          const res = await fetch(req);
          if (res.ok) cache.put(req, res.clone());
          return res;
        } catch {
          return (await cache.match(req, { ignoreSearch: true })) || Response.error();
        }
      })(),
    );
    return;
  }

  // Everything else in scope (hashed assets, icons): stale-while-revalidate.
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const cached = await cache.match(req);
      const network = fetch(req)
        .then((res) => {
          if (res.ok) cache.put(req, res.clone());
          return res;
        })
        .catch(() => undefined);
      return cached || (await network) || Response.error();
    })(),
  );
});
