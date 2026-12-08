const STATIC_CACHE = "voqea-pwa-static-v7";
const AUDIO_CACHE = "voqea-pwa-audio-v5"; // nomi o'zgarmasin: yuklangan audiolar saqlanib qoladi
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon.svg",
  "./icon-192.png",
  "./icon-512.png",
  "./apple-touch-icon.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => cache.addAll(CORE_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== STATIC_CACHE && k !== AUDIO_CACHE)
          .map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);

  // Audio: avval keshdan, bo'lmasa internetdan (va to'liq javobni keshga yozish)
  if (url.hostname.includes("everyayah.com") || url.pathname.endsWith(".mp3")) {
    event.respondWith(
      caches.open(AUDIO_CACHE).then(async (cache) => {
        const cached = await cache.match(req.url);
        if (cached) return cached;
        const res = await fetch(req);
        if (res && res.status === 200 && !req.headers.has("range")) {
          cache.put(req.url, res.clone()).catch(() => {});
        }
        return res;
      })
    );
    return;
  }

  // Sahifa (HTML): avval internetdan — yangilanishlar darhol ko'rinadi; internet bo'lmasa keshdan
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const clone = res.clone();
            caches.open(STATIC_CACHE).then((cache) => cache.put("./index.html", clone));
          }
          return res;
        })
        .catch(async () =>
          (await caches.match(req)) || (await caches.match("./index.html"))
        )
    );
    return;
  }

  // Boshqa fayllar: avval keshdan
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.ok && url.origin === self.location.origin) {
          const clone = res.clone();
          caches.open(STATIC_CACHE).then((cache) => cache.put(req, clone));
        }
        return res;
      });
    })
  );
});
