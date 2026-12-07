importScripts("/offline-assets.js");

const version = "morphkit-" + self.MORPHKIT_OFFLINE.build;
const assets = new Set(self.MORPHKIT_OFFLINE.publicAssets);

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(version);
    const list = [...assets];
    for (let offset = 0; offset < list.length; offset += 12) {
      await cache.addAll(list.slice(offset, offset + 12));
    }
    await cache.add(new Request("/", { cache: "reload" }));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    await Promise.all((await caches.keys()).filter((key) => key.startsWith("morphkit-") && key !== version)
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (request.mode === "navigate" && url.pathname === "/") {
    // Keep the cached shell paired with the chunks from the same build.
    event.respondWith(caches.open(version).then(async (cache) => (await cache.match("/")) ?? fetch(request)));
  } else if (assets.has(url.pathname)) {
    event.respondWith(caches.open(version).then(async (cache) => (await cache.match(url.pathname)) ?? fetch(request)));
  }
});
