const CACHE = "pension-app-v4";
const ASSETS = ["./", "./manifest.json", "./logo.gif", "./pmad.jpeg", "./tailwind.min.css"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);
  // Never touch database or other outside requests; let update checks go straight to the network
  if (req.method !== "GET" || url.origin !== location.origin || url.search) return;

  const network = fetch(req).then(async (res) => {
    if (res.ok) await (await caches.open(CACHE)).put(req, res.clone());
    return res;
  });
  event.waitUntil(network.catch(() => {}));

  if (/\.(png|gif|jpe?g|json)$/.test(url.pathname)) {
    // Images: saved copy first, refreshed in the background
    event.respondWith(caches.match(req).then((hit) => hit || network));
  } else {
    // Page: network first, but use the saved copy if it takes over 3 seconds
    event.respondWith((async () => {
      const hit = (await caches.match(req)) || (req.mode === "navigate" ? await caches.match("./") : undefined);
      if (!hit) return network;
      const slow = new Promise((resolve) => setTimeout(() => resolve(hit), 3000));
      return Promise.race([network.catch(() => hit), slow]);
    })());
  }
});
