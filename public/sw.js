importScripts("/offline-assets.js");

const version = "morphkit-" + self.MORPHKIT_OFFLINE.build;
const assets = new Set(self.MORPHKIT_OFFLINE.publicAssets);

async function serveDemoRange(response, range) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(range ?? "");
  if (!match || !match[1] && !match[2]) return response;
  const data = await response.arrayBuffer();
  const length = data.byteLength;
  const start = match[1] ? Number(match[1]) : Math.max(0, length - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(length - 1, Number(match[2])) : length - 1;
  if (start >= length || end < start) return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + length } });
  return new Response(data.slice(start, end + 1), { status: 206, headers: {
    "Content-Type": "video/mp4", "Accept-Ranges": "bytes", "Content-Length": String(end - start + 1),
    "Content-Range": "bytes " + start + "-" + end + "/" + length,
  } });
}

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
  } else if (assets.has(url.pathname) || url.pathname.startsWith("/search/models/") || /^\/(?:_next\/static|runtime|models|demo)\//.test(url.pathname)) {
    event.respondWith(caches.open(version).then(async (cache) => {
      const saved = await cache.match(url.pathname);
      if (saved) return url.pathname === "/demo/background-preview.mp4"
        ? serveDemoRange(saved, request.headers.get("range")) : saved;
      const response = await fetch(request);
      if (response.status === 200) {
        try { await cache.put(url.pathname, response.clone()); } catch { /* A full cache does not block processing. */ }
      }
      return response;
    }));
  }
});
