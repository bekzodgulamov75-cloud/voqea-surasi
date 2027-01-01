const STATIC_CACHE = "voqea-pwa-static-v115";
const DATA_CACHE = "oqi-sura-data-v1"; // ochilgan suralar matni: versiya yangilansa ham saqlanib qoladi
const AUDIO_CACHE = "voqea-pwa-audio-v5"; // nomi o'zgarmasin: yuklangan audiolar saqlanib qoladi
const OVOZ_CACHE = "oqi-ovoz-v1"; // ovozli tekshirish modeli (38 MB): model almashsagina yangilanadi (ovoz/ui.js bilan birga)
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./namoz.html",
  "./manifest.json",
  "./oqi-g2-icon.svg",
  "./oqi-g2-192.png",
  "./oqi-g2-512.png",
  "./oqi-g2-180.png",
  "./tajvid-56.json",
  "./fonts/amiri-quran.woff2",
  "./dialog.js",
  "./vaqt.js",
  "./ovoz/ui.js",
  "./ovoz/worker.js",
  "./ovoz/engine.js",
  "./ovoz/ear.js",
  "./ovoz/ort.wasm.min.mjs",
  "./ovoz/ort-wasm-simd-threaded.mjs"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => cache.addAll(CORE_ASSETS.map((u) => new Request(u, { cache: "reload" }))))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== STATIC_CACHE && k !== AUDIO_CACHE && k !== DATA_CACHE && k !== OVOZ_CACHE)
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

  // Ovozli tekshirish: modelni fon jarayoni o'zi saqlaydi; talaffuz namunalari shu keshga yoziladi
  if (url.origin === self.location.origin && /\/ovoz\/[^/]+\.(onnx|wasm)$/.test(url.pathname)) return;
  if (url.origin === self.location.origin && /\/ovoz\/ref\/s\d{3}\.json$/.test(url.pathname)) {
    event.respondWith(
      caches.open(OVOZ_CACHE).then(async (cache) => {
        const cached = await cache.match(req.url);
        if (cached) return cached;
        const res = await fetch(req);
        if (res && res.ok) cache.put(req.url, res.clone()).catch(() => {});
        return res;
      })
    );
    return;
  }

  // Suralar matni (data/sNNN.json): avval keshdan, bo'lmasa internetdan va keshga yoziladi
  if (url.origin === self.location.origin && /\/data\/s\d{3}\.json$/.test(url.pathname)) {
    event.respondWith(
      caches.open(DATA_CACHE).then(async (cache) => {
        const cached = await cache.match(req.url);
        if (cached) return cached;
        const res = await fetch(req);
        if (res && res.ok) cache.put(req.url, res.clone()).catch(() => {});
        return res;
      })
    );
    return;
  }

  // Sahifa (HTML). "no-cache": GitHub sahifani 10 daqiqa keshlaydi — bu bilan har safar serverdan tekshiriladi
  //  • Ilova ichida o'tish (namoz sahifasi va undan uyga qaytish): telefondagi nusxa DARHOL ochiladi, yangisi orqa fonda olinadi
  //  • Ilova endi ochilganda (index): avval internetdan — yangilanishlar darhol ko'rinadi; internet bo'lmasa keshdan
  if (req.mode === "navigate") {
    const isNamoz = url.pathname.endsWith("/namoz.html");
    const page = isNamoz ? "./namoz.html" : "./index.html";
    const fresh = () => fetch(req.url, { cache: "no-cache" }).then((res) => {
      if (res && res.ok && !res.redirected) {
        const c1 = res.clone();
        const c2 = isNamoz ? null : res.clone();
        caches.open(STATIC_CACHE).then((cache) => {
          cache.put(page, c1);
          if (c2) cache.put("./", c2);
        });
      }
      return res;
    });
    const saved = async () =>
      (await caches.match(page)) || (await caches.match(req, { ignoreSearch: true })) || (await caches.match("./index.html"));
    if (isNamoz || /\/namoz\.html([?#]|$)/.test(req.referrer)) {
      const net = fresh();
      event.waitUntil(net.catch(() => {}));
      event.respondWith(caches.match(page).then((hit) => hit || net).catch(saved));
    } else event.respondWith(fresh().catch(saved));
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
