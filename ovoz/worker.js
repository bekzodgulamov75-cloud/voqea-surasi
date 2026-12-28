// O‘qi · ovozli tekshirish: fon jarayoni. Mikrofon tovushi shu yerda bo‘laklanadi va tekshiriladi, telefondan tashqariga chiqmaydi.
import * as E from "./engine.js";
import * as ort from "./ort.wasm.min.mjs";
const url = (f) => new URL(f, import.meta.url).href, SR = E.SR, FR = 320, WARPS = [0.9, 1, 1.1, 1.2, 1.3, 1.4, 1.5];
let sess = null, F = null, S = null;

async function file(name, cache, onp) {
  const u = url(name), c = self.caches ? await caches.open(cache).catch(() => null) : null, hit = c && await c.match(u);
  if (hit) { const b = await hit.arrayBuffer(); onp(b.byteLength, true); return b; }
  const r = await fetch(u); if (!r.ok) throw new Error("HTTP " + r.status);
  const rd = r.body.getReader(), parts = []; let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; onp(n); }
  const b = new Uint8Array(n); let o = 0; for (const p of parts) { b.set(p, o); o += p.length; }
  if (c) await c.put(u, new Response(b, { headers: { "content-type": "application/octet-stream", "content-length": String(n) } })).catch(() => {});
  return b.buffer;
}
async function load(m) {
  if (sess) return;
  const got = {}, tick = (k) => (n, saved) => { got[k] = n; postMessage({ t: "progress", saved, n: (got.a || 0) + (got.b || 0), all: m.bytes }); };
  const [wasm, model] = await Promise.all([file("ort-wasm-simd-threaded.wasm", m.cache, tick("a")), file("model.onnx", m.cache, tick("b"))]);
  ort.env.wasm.numThreads = 1; ort.env.wasm.wasmBinary = wasm; ort.env.wasm.wasmPaths = { mjs: url("ort-wasm-simd-threaded.mjs") };
  sess = await ort.InferenceSession.create(new Uint8Array(model), { executionProviders: ["wasm"] });
}
async function hear(sp, k) {
  const out = await sess.run({ mel: new ort.Tensor("float32", E.mel(sp, k), [1, 80, sp.T]), riwaya: new ort.Tensor("int64", BigInt64Array.from([0n]), [1]) });
  return Object.values(out)[0].data;
}

// ---------- Mikrofon oqimi: 16 kHz ga o‘tkazish va nafas (jimlik) bo‘yicha bo‘laklash ----------
class Stream {
  constructor(fs) { this.r = fs / SR; this.half = Math.ceil(12 * Math.max(1, this.r)); this.tail = new Float32Array(this.half * 2); this.pos = 0; this.left = new Float32Array(0); this.lev = []; this.floor = -60; this.reset(); }
  reset() { this.buf = []; this.n = 0; this.talk = 0; this.quiet = 0; this.pre = []; this.on = false; }
  resample(x) {
    const a = new Float32Array(this.tail.length + x.length); a.set(this.tail); a.set(x, this.tail.length);
    const out = [], fc = Math.min(1, 1 / this.r) * 0.96, h = this.half; let t = this.pos;
    for (; t + h < a.length - h; t += this.r) {
      const c = t + h, i0 = Math.floor(c) - h + 1; let s = 0, w = 0;
      for (let i = i0; i < i0 + 2 * h; i++) { const d = i - c, z = d * fc, g = (Math.abs(z) < 1e-9 ? 1 : Math.sin(Math.PI * z) / (Math.PI * z)) * (0.5 + 0.5 * Math.cos(Math.PI * d / h)); if (i >= 0 && i < a.length) s += a[i] * g; w += g; }
      out.push(s / w);
    }
    const keep = a.length - 2 * h; this.pos = t - keep; this.tail = a.slice(keep); return Float32Array.from(out);
  }
  push(x) { // tugagan bo‘laklarni qaytaradi
    const y = this.resample(x), a = new Float32Array(this.left.length + y.length); a.set(this.left); a.set(y, this.left.length);
    const done = []; let i = 0;
    for (; i + FR <= a.length; i += FR) {
      const f = a.slice(i, i + FR); let e = 0; for (const v of f) e += v * v; const db = 10 * Math.log10(e / FR + 1e-10);
      // xona shovqini: oxirgi 8 soniyadagi eng sokin 0,1 s (eng uzun maddan ham uzun oyna — cho‘ziq tovush shovqin sanalmaydi)
      this.lev.push(db); if (this.lev.length > 404) this.lev.shift();
      const L = this.lev, m = L.length; this.floor = -30; for (let j = 4; j < m; j++) { const v = (L[j] + L[j - 1] + L[j - 2] + L[j - 3] + L[j - 4]) / 5; if (v < this.floor) this.floor = v; }
      const loud = m > 9 && db > Math.max(this.floor + 9, -56); this.lv = db; this.db = this.floor;
      if (!this.on) { this.pre.push(f); if (this.pre.length > 15) this.pre.shift(); this.talk = loud ? this.talk + 1 : 0; if (this.talk >= 3) { this.on = true; this.buf = this.pre; this.pre = []; this.quiet = 0; this.voiced = 3; } continue; }
      this.buf.push(f); if (loud) { this.quiet = 0; this.voiced++; } else this.quiet++;
      if (this.quiet >= 32 || this.buf.length >= 1400) done.push(this.cut());
    }
    this.left = a.slice(i); return done.filter(Boolean);
  }
  cut() {
    let b = this.buf, rest = []; const v = this.voiced;
    if (b.length >= 1400) { // nafassiz 28 soniya: oxirgi qismidagi eng sokin joydan bo‘linadi
      let m = 1e9, at = b.length; for (let i = 1050; i < 1390; i++) { let e = 0; for (let j = -3; j <= 3; j++) for (const x of b[i + j]) e += x * x; if (e < m) { m = e; at = i; } }
      rest = b.slice(at); b = b.slice(0, at);
    } else b = b.slice(0, b.length - Math.max(0, this.quiet - 12));
    this.buf = rest; this.pre = []; this.on = rest.length > 0; this.voiced = rest.length; this.quiet = 0; this.talk = 0;
    if (v < 15) return null;
    const o = new Float32Array(b.length * FR); b.forEach((f, i) => o.set(f, i * FR)); return o;
  }
}

// ---------- Bitta bo‘lakni tekshirish ----------
async function fit(sp, st, known, stop) { // o‘quvchining ovoz balandligiga moslash (matnni bilish shart emas)
  const c = { ...known };
  for (const k of WARPS) if (c[k] === undefined) { if (stop && stop()) return false; c[k] = E.decode(await hear(sp, k)).conf; if (stop) await new Promise((r) => setTimeout(r)); }
  for (const k of WARPS) st.sum[k] = (st.sum[k] || 0) + c[k];
  st.n++; let b = 1; for (const k of WARPS) if (st.sum[k] / st.n > st.sum[b] / st.n + (b === 1 ? 0.001 : 0)) b = k;
  st.k = b; return true;
}
async function check(pcm) {
  const s = S, T0 = performance.now(), sp = E.spectrum(pcm); let lp = await hear(sp, s.fit.k), d = E.decode(lp);
  const known = { [s.fit.k]: d.conf };
  if (d.h.length < 3) return { t: "result", none: true, sp: null };
  const res = await judge(s, sp, lp, d); if (res.t2) { // ovozga hali moslanmagan va xato gumoni bor: avval moslanadi, keyin qaror
    await fit(sp, s.fit, known); lp = await hear(sp, s.fit.k); Object.assign(res, await judge(s, sp, lp, E.decode(lp), true)); res.good = false;
  }
  delete res.t2; return { ...res, t: "result", p0: s.p, fit: s.fit, nat: s.nat, ms: performance.now() - T0, sec: pcm.length / SR, pcm: res.none || res.intro ? undefined : pcm, sp, known };
}
async function judge(s, sp, lp, d, fitted = s.fit.n > 0) {
  const cutAt = s.p === s.lo ? E.intro(d, m0(s)) : 0; // «A’uzu…» va «Bismilloh» tekshirilmaydi
  if (cutAt === Infinity) return { intro: true };
  const trim = (x) => cutAt ? x.slice(Math.floor((cutAt + 0.4) / 0.02) * E.V) : x;
  if (cutAt) { lp = trim(lp); d = E.decode(lp); }
  const L = E.locate(F, d.h, s.p, s.lo, s.hi, s.last);
  if (!L || L.bad > 0.5) return { t2: !fitted, unclear: true, heard: d.h, bad: L && L.bad };
  const unit = s.nat.length > 2 ? [...s.nat].sort((x, y) => x - y)[s.nat.length >> 1] / 2 : 0;
  let M = E.measure(lp, L.r, unit), J = E.judge(M, L, F, s.p, 3);
  if (J.length && !fitted) return { t2: true };
  if (J.length) { // xato degan gumon: ovoz yana ikki marta, biroz boshqacha tinglanadi va qaror o‘rtachasidan chiqadi
    const A = E.mean([lp, trim(await hear(sp, s.fit.k - 0.07)), trim(await hear(sp, s.fit.k + 0.07))]);
    M = E.measure(A, L.r, unit); J = E.judge(M, L, F, s.p);
  }
  J = J.map((x) => E.detail(M, L, x, F));
  if (!J.length) { s.nat.push(...M.nat); if (s.nat.length > 40) s.nat = s.nat.slice(-40); }
  return { a: L.a, b: L.b, parts: L.parts, errors: J, unclear: undefined, heard: d.h, good: L.bad < 0.2 };
}
const m0 = (s) => s.basm && s.lo === 0; // Fotiha: birinchi oyatning o‘zi «Bismilloh»
let chain = Promise.resolve();
const queue = (f) => { chain = chain.then(f).catch((e) => postMessage({ t: "error", m: String(e && e.message || e) })); };
function segment(pcm) {
  const s = S; if (!s) return; s.wait++; postMessage({ t: "busy" });
  queue(async () => {
    if (S !== s) return; const r = await check(pcm); s.wait--; if (S !== s) return;
    if (r.errors) { if (r.errors.length && s.strict) S = null; else s.p = Math.max(s.p, r.b); if (s.p >= s.hi) S = null; }
    if (r.unclear) s.bad = (s.bad || 0) + 1; else s.bad = 0;
    const { sp, known, ...msg } = r; postMessage({ ...msg, waiting: s.wait }, r.pcm ? [r.pcm.buffer] : []);
    // javob berilgach, bo‘sh paytda ovozga aniqroq moslanadi (birinchi bir necha nafasda)
    if (sp && r.good && s.fit.n < 6 && await fit(sp, s.fit, known, () => s.wait > 0 || (S && S !== s))) postMessage({ t: "fit", fit: s.fit, nat: s.nat });
  });
}
onmessage = ({ data: m }) => {
  if (m.t === "load") queue(async () => { await load(m); postMessage({ t: "ready" }); });
  else if (m.t === "start") { F = m.F; S = { p: m.p, lo: m.lo, hi: m.hi, strict: m.strict, basm: m.basm, last: new Set(m.last), fit: m.fit || { sum: {}, n: 0, k: m.k || 1 }, nat: m.nat || [], wait: 0, st: new Stream(m.fs) }; }
  else if (m.t === "pcm") { if (!S) return; const done = S.st.push(m.x); postMessage({ t: "level", on: S.st.on, db: S.st.lv, floor: S.st.db }); done.forEach(segment); }
  else if (m.t === "flush") { if (S && S.st.on) { const p = S.st.cut(); if (p) segment(p); } queue(() => postMessage({ t: "flushed" })); }
  else if (m.t === "stop") S = null;
};
