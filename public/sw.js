const CACHE_NAME = "paripath-v4";

const AUDIO_FILES = [
  "/audio/anthem.mp3",
  "/audio/state.mp3",
  "/audio/pasaydan.mp3",
  "/audio/mon.mp3",
  "/audio/tue.mp3",
  "/audio/wed.mp3",
  "/audio/thu.mp3",
  "/audio/fri.mp3",
  "/audio/sat.mp3",
  "/audio/welcome.mp3",
  "/audio/vatan.mp3"
];

const ASSETS = [
  "/",
  "/index.html",
  "/manifest.json",
  "/icon.jpeg",
  "/special-days.json"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      for (const url of ASSETS) {
        try {
          const res = await fetch(url, { cache: "no-store" });
          if (res.ok) await cache.put(url, res);
        } catch (e) {}
      }
      for (const url of AUDIO_FILES) {
        try {
          const res = await fetch(url);
          if (res.ok) await cache.put(url, res);
        } catch (e) {}
      }
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

async function handleRangeRequest(req, cachedResponse) {
  const rangeHeader = req.headers.get("range");
  if (!rangeHeader || !cachedResponse) return cachedResponse;

  const arrayBuffer = await cachedResponse.arrayBuffer();
  const total = arrayBuffer.byteLength;
  const match = /bytes=(\d*)-(\d*)/.exec(rangeHeader);
  if (!match) return cachedResponse;

  const start = match[1] ? parseInt(match[1], 10) : 0;
  const end = match[2] ? Math.min(parseInt(match[2], 10), total - 1) : total - 1;
  if (start > end || start >= total) {
    return new Response(null, {
      status: 416,
      headers: { "Content-Range": `bytes */${total}` }
    });
  }

  const chunk = arrayBuffer.slice(start, end + 1);
  return new Response(chunk, {
    status: 206,
    statusText: "Partial Content",
    headers: {
      "Content-Type": cachedResponse.headers.get("Content-Type") || "audio/mpeg",
      "Content-Length": String(chunk.byteLength),
      "Content-Range": `bytes ${start}-${end}/${total}`,
      "Accept-Ranges": "bytes"
    }
  });
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const cleanUrl = req.url.split("?")[0];

  // १. MP3 ऑडिओ फाइल्ससाठी कॅश + Range (206) सपोर्ट
  if (cleanUrl.includes("/audio/") || cleanUrl.endsWith(".mp3")) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        let cached = await cache.match(cleanUrl, { ignoreSearch: true });
        if (!cached) {
          try {
            const netRes = await fetch(cleanUrl);
            if (netRes.status === 200) {
              await cache.put(cleanUrl, netRes.clone());
              cached = netRes;
            } else {
              return netRes;
            }
          } catch (e) {
            return new Response("", { status: 503 });
          }
        }
        return req.headers.get("range")
          ? handleRangeRequest(req, cached)
          : cached;
      })
    );
    return;
  }

  // २. HTML नेव्हिगेशनसाठी Network-First (नवीन बदल लगेच दिसण्यासाठी)
  if (req.mode === "navigate" || cleanUrl.endsWith("/index.html")) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put("/index.html", clone));
          }
          return res;
        })
        .catch(() => caches.match("/index.html"))
    );
    return;
  }

  // ३. API कॉल्ससाठी (आधी नेटवर्क, नसेल तर कॅश)
  if (req.url.includes("/api/")) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
          return res;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  // ४. इतर सर्व फाइल्ससाठी (कॅश प्राधान्य)
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
          }
          return res;
        })
        .catch(() => caches.match("/index.html"));
    })
  );
});
