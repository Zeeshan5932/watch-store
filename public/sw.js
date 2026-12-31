// Shows /offline.html when a shop page is opened without internet. Nothing else is stored:
// prices, stock and orders must always come from the server.
// After changing offline.html or its icon, raise the number, so that phones fetch them again.
const CACHE = "azvora-offline-2", FILES = ["/offline.html", "/app/icon-192.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((k) => k.startsWith("azvora-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const { pathname } = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  if (e.request.mode === "navigate" && !pathname.startsWith("/admin")) {
    e.respondWith(fetch(e.request).catch(async () => (await caches.match("/offline.html")) ?? Response.error()));
  } else if (pathname === "/app/icon-192.png") {
    e.respondWith(fetch(e.request).catch(async () => (await caches.match(pathname)) ?? Response.error()));
  }
});
