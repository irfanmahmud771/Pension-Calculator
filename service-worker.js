// No caching: the app is always loaded live from the network.
// This file replaces the old caching worker; it clears every saved copy and reloads open pages once.
self.addEventListener("install", () => { self.skipWaiting(); });
self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.map((k) => caches.delete(k)));
    await self.clients.claim();
    const wins = await self.clients.matchAll({ type: "window" });
    wins.forEach((w) => { try { w.navigate(w.url); } catch (e) { } });
  })());
});
// Pass-through handler (keeps the app installable); every request goes straight to the network.
self.addEventListener("fetch", () => { });
