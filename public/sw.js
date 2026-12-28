const CACHE_NAME = "paripath-v1";
const ASSETS = [
  "/",
  "/index.html",
  "/manifest.json",
  "/icon.jpeg"
];

// इन्स्टॉल करताना मुख्य फाइल्स सेव्ह करा
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

// जुना कॅश साफ करा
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

// इंटरनेट नसेल तेव्हा कॅशमधून दाखवा
self.addEventListener("fetch", (event) => {
  const req = event.request;

  // फक्त GET रिक्वेस्टसाठी
  if (req.method !== "GET") return;

  // API कॉल्स (/api/...) साठी: आधी इंटरनेट, फेल झाल्यास कॅश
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

  // इतर फाइल्स (HTML, CSS, ऑडिओ, आयकॉन) साठी: कॅश प्राधान्य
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
