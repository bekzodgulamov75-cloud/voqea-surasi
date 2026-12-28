// O‘qi · ovozli tekshirish: fon jarayoni. Mikrofon tovushi shu yerda bo‘laklanadi va tekshiriladi, telefondan tashqariga chiqmaydi.
import * as E from "./engine.js";
const url = (f) => new URL(f, import.meta.url).href, V = E.V, SR = E.SR, FR = 320, WARPS = [0.9, 1, 1.1, 1.2, 1.3, 1.4, 1.5];
let F = null, S = null;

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
// ---------- Ikki «quloq» (ear.js): A — jonli kuzatuvchi, B — puxta tinglovchi. Bo‘sh qolgani navbatdagi eng muhim ishni oladi ----------
const ears = [], jobs = []; let ready = null, num = 0;
class Ear {
  constructor(port) { this.port = port; this.wait = new Map(); this.busy = 0; this.win = null; port.onmessage = ({ data: m }) => { const w = this.wait.get(m.i); this.wait.delete(m.i); if (m.err) w.no(new Error(m.err)); else w.ok(m); }; }
  send(m, tr) { return new Promise((ok, no) => { m.i = ++num; this.wait.set(m.i, { ok, no }); this.port.postMessage(m, tr || []); }); }
  async run(win, k) { // win: { id, pcm() }
    this.busy++;
    try { const m = { id: win.id, k }; if (this.win !== win.id) { m.pcm = win.pcm(); this.win = win.id; } return await this.send(m, m.pcm ? [m.pcm.buffer] : []); } catch (e) { this.win = null; throw e; } finally { this.busy--; }
  }
}
const LOST = {}; // bekor bo‘lgan ish
function ask(pri, win, k, own) { return new Promise((ok, no) => { jobs.push({ pri, win, k, own, ok, no, n: ++num }); pump(); }); }
function pump() {
  for (const e of ears) {
    if (e.busy) continue; const live = e === ears[0] && S && S.live; if (live && !S.wait && S.live.n - S.live.seen >= 45 && S.live.n >= 30 && look(e)) continue; // chiziq uzoq yangilanmagan bo‘lsa, avval jonli kuzatuv
    for (let i = jobs.length - 1; i >= 0; i--) if (jobs[i].own.dead || (jobs[i].own.s !== S && !jobs[i].own.keep)) jobs.splice(i, 1)[0].no(LOST);
    let j = null; for (const x of jobs) if ((!live || x.pri === 0) && (!j || x.pri < j.pri || (x.pri === j.pri && (x.win.id === e.win) > (j.win.id === e.win)) || (x.pri === j.pri && (x.win.id === e.win) === (j.win.id === e.win) && x.n < j.n))) j = x;
    if (j) { jobs.splice(jobs.indexOf(j), 1); e.run(j.win, j.k).then(j.ok, j.no).finally(pump); } else if (live) look(e);
  }
}
function load(m) {
  return ready = ready || (async () => {
    const got = {}, tick = (k) => (n, saved) => { got[k] = n; postMessage({ t: "progress", saved, n: (got.a || 0) + (got.b || 0), all: m.bytes }); };
    const [wasm, model] = await Promise.all([file("ort-wasm-simd-threaded.wasm", m.cache, tick("a")), file("model.onnx", m.cache, tick("b"))]);
    for (const p of m.ports) ears.push(new Ear(p));
    await Promise.all(ears.map((e, i) => e.send({ t: "load", wasm, model }, i === ears.length - 1 ? [wasm, model] : [])));
  })();
}

// ---------- Mikrofon oqimi: 16 kHz ga o‘tkazish va nafas (jimlik) bo‘yicha bo‘laklash ----------
class Stream {
  constructor(fs) { this.r = fs / SR; this.half = Math.ceil(12 * Math.max(1, this.r)); this.tail = new Float32Array(this.half * 2); this.pos = 0; this.left = new Float32Array(0); this.lev = []; this.floor = -60; this.reset(); }
  reset() { this.buf = []; this.n = 0; this.talk = 0; this.quiet = 0; this.pre = []; this.on = false; this.gaps = []; }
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
      this.lev.push(db); if (this.lev.length > 1200) this.lev.shift();
      const L = this.lev, m = L.length; let far = -30; this.floor = -30; // far — oxirgi 24 s: bir nafasda uzoq o‘qilganda sokin tugagan so‘z jimlik deb olinmasin
      for (let j = 4; j < m; j++) { const v = (L[j] + L[j - 1] + L[j - 2] + L[j - 3] + L[j - 4]) / 5; if (v < far) far = v; if (j >= m - 400 && v < this.floor) this.floor = v; } this.floor = Math.min(this.floor, far + 6);
      const loud = m > 9 && db > Math.max(this.floor + 9, -56); this.lv = db; this.db = this.floor; if (loud) this.loud = true;
      if (!this.on) { this.pre.push(f); if (this.pre.length > 15) this.pre.shift(); this.talk = loud ? this.talk + 1 : 0; if (this.talk >= 3) { this.on = true; this.buf = this.pre; this.pre = []; this.quiet = 0; this.voiced = 3; } continue; }
      this.buf.push(f); if (loud) { if (this.quiet >= 6) this.gaps.push([this.buf.length - 1 - this.quiet, this.buf.length - 1]); this.quiet = 0; this.voiced++; } else this.quiet++;
      if (this.quiet === 12 && this.voiced >= 15 && this.rest) this.rest();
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
    this.buf = rest; this.pre = []; this.on = rest.length > 0; this.voiced = rest.length; this.quiet = 0; this.talk = 0; this.gaps = [];
    return v < 15 ? { none: true } : b;
  }
}

// ---------- Bir nafas: o‘qilayotgan paytdayoq qism-qism tinglab boriladi, tugaganda javob deyarli tayyor turadi ----------
const CORE = 200, CTX = 75, LEAD = 20, NEAR = 250, key = (k) => k.toFixed(2); // kadrlar (20 ms): qism 4 s, ikki yonidan 1,5 s dan
class Breath {
  constructor(s) { this.s = s; this.f = []; this.n = 0; this.end = 0; this.lp = new Map(); this.wins = new Map(); this.dead = false; this.id = ++num; this.asked = 0; this.seen = 0; this.tried = new Map(); }
  win(a, b) { const id = a + "_" + b; let w = this.wins.get(id); if (!w) { w = { id: (this.uid ??= ++num) + ":" + id, a, b, pcm: () => { const o = new Float32Array((b - a) * FR); for (let i = a; i < b; i++) o.set(this.f[i], (i - a) * FR); return o; } }; this.wins.set(id, w); } return w; }
  get(pri, a, b, k) { const w = this.win(a, b), id = w.id + key(k); let p = this.lp.get(id); if (!p) { p = { k }; p.p = ask(pri, w, k, this).then((m) => (p.lp = m.lp)); p.p.catch(() => {}); this.lp.set(id, p); } else if (!p.lp) for (const j of jobs) if (j.win === w && j.k === k) j.pri = Math.min(j.pri, pri); return p; }
  plan(n) { const m = Math.max(0, Math.floor((n - CTX) / CORE)), o = []; for (let j = 0; j <= m; j++) o.push({ a: Math.max(0, j * CORE - CTX), b: j < m ? (j + 1) * CORE + CTX : n, f0: j ? j * CORE + LEAD : 0, f1: j < m ? (j + 1) * CORE + LEAD : n + 2 * LEAD }); return o; }
  grow() { // yangi to‘lgan qismlar darhol tinglashga beriladi
    const s = this.s; while ((this.asked + 1) * CORE + CTX <= this.n) { const j = this.asked++, a = Math.max(0, j * CORE - CTX), b = (j + 1) * CORE + CTX; this.get(1, a, b, s.fit.k); }
  }
  tail() { const p = this.plan(this.n), x = p[p.length - 1]; this.get(0, x.a, x.b, this.s.fit.k); pump(); } // jimlik boshlanishi bilan oxirgi qism ham tinglanadi
  async whole(k, pri = 0, n = this.end) { // barcha qismlardan butun nafasning jadvali
    const P = this.plan(n), L = await Promise.all(P.map((x) => this.get(pri, x.a, x.b, k).p)), o = new Float32Array((n + 2 * LEAD) * V); P.forEach((x, i) => put(o, L[i], x.a, x.f0, x.f1)); return o;
  }
  async near(lp, spans, k, deep) { // gumonli joyning o‘zi (5 s) bir necha balandlikda yana tinglanadi: avval 3 marta tez, xato tasdiqlansa — 7 tasidan eng aniq eshitilgani
    const o = lp.slice(), n = this.end || this.n, G = []; for (const [a, b] of spans.sort((x, y) => x[0] - y[0])) { const g = G[G.length - 1]; if (g && b - g[0] < NEAR - 100) g[1] = Math.max(g[1], b); else if (!g || a > g[1] || b > g[1]) G.push([a, b]); }
    const c = (x) => Math.round(Math.min(1.5, Math.max(0.9, x)) * 10) / 10, ks = deep ? WARPS : this.s.fit.n ? [k, c(k - 0.1), c(k + 0.1)] : [1, 1.1, 1.3];
    await Promise.all(G.map(async ([a, b]) => {
      const len = Math.max(NEAR, b - a + 150), wa = Math.floor(Math.max(0, Math.min((a + b - len) / 2, n - len)) / 10) * 10, wb = Math.min(n, wa + len), L = await Promise.all(ks.map((q) => this.get(0, wa, wb, q).p)); let use = L;
      if (deep) { const v = L.map((l) => E.decode(l).conf); let m = 1; v.forEach((x, i) => { if (x > v[m]) m = i; }); use = [L[m], L[Math.max(0, m - 1)], L[Math.min(6, m + 1)]]; }
      put(o, E.mean(use), wa, wa ? Math.max(wa + LEAD, a - 5) : 0, wb < n ? Math.min(wb + LEAD, b + 45) : n + 2 * LEAD);
    }));
    return o;
  }
}
const put = (o, lp, a, f0, f1) => { f1 = Math.min(f1, a + lp.length / V, o.length / V); if (f1 > f0) o.set(lp.subarray((f0 - a) * V, (f1 - a) * V), f0 * V); };
const spansOf = (J, M, d, cut) => J.filter((e) => e.i1 !== undefined).map((e) => [d.tm[Math.max(0, M.b[e.i1] - 1)], d.tm[Math.min(d.tm.length - 1, M.b[e.i2] + 1)]].map((t) => Math.max(0, Math.round(t * 50) + cut)));
const m0 = (s) => s.basm && s.lo === 0; // Fotiha: birinchi oyatning o‘zi «Bismilloh»
const unitOf = (s) => s.nat.length > 2 ? [...s.nat].sort((x, y) => x - y)[s.nat.length >> 1] / 2 : 0;
function skipIntro(s, lp) { // «A’uzu…» va «Bismilloh» tekshirilmaydi
  let d = E.decode(lp), cut = 0; const t = s.p === s.lo ? E.intro(d, m0(s)) : 0; if (t === Infinity) return null;
  if (t) { cut = Math.floor((t + 0.4) / 0.02); lp = lp.slice(cut * V); d = E.decode(lp); } return { lp, d, cut };
}

// ---------- Ovozga moslash ----------
async function fit(B, s) { // matnni bilish shart emas: nafasning birinchi qismi qaysi balandlikda aniqroq eshitilsa, o‘shanisi. Javob buni kutmaydi
  const x = B.plan(B.end)[0], c = await Promise.all(WARPS.map((k) => B.get(2, x.a, x.b, k).p.then((l) => E.decode(l).conf))); WARPS.forEach((k, i) => { s.fit.sum[k] = (s.fit.sum[k] || 0) + c[i]; });
  s.fit.n++; let b = 1; for (const k of WARPS) if (s.fit.sum[k] / s.fit.n > s.fit.sum[b] / s.fit.n + (b === 1 ? 0.001 : 0)) b = k; s.fit.k = b;
}
function sameVoice(B, s) { // oldingi safardagi odam bo‘lsa, moslash natijasi ishlatiladi; boshqa ovoz bo‘lsa — qaytadan moslanadi
  if (s.voice || B.n < 60) return; const x = new Float32Array(Math.min(B.n, 400) * FR); B.f.slice(0, 400).forEach((f, i) => x.set(f, i * FR));
  const hz = E.pitch(x); if (!hz) return; s.voice = hz; if (s.old && !s.fit.n && Math.abs(Math.log2(hz / s.old.hz)) < 0.2) s.fit = { sum: { ...s.old.sum }, n: 1, k: s.old.k };
}

// ---------- Nafas tugadi: qaror ----------
async function check(B) {
  const s = B.s, T0 = performance.now(), n = B.end, k0 = s.fit.k; let lp = await B.whole(k0); if (E.decode(lp).h.length < 3) return { none: true };
  let r = await judge(B, s, lp, k0);
  if (r.unclear && !s.fit.n) { // notanish ovoz (bola, ayol) bo‘lishi mumkin: yana ikki balandlikda
    const c = await Promise.all([1.2, 1.4].map(async (k) => { const l = await B.whole(k); return { k, l, c: E.decode(l).conf }; })), b = c[0].c > c[1].c ? c[0] : c[1], q = await judge(B, s, b.l, b.k); if (!q.unclear) r = q;
  }
  const pcm = r.none || r.intro ? undefined : B.win(0, n).pcm(); return { ...r, p0: s.p, fit: s.fit, hz: s.voice, nat: s.nat, ms: performance.now() - T0, sec: n / 50, pcm };
}
// Nafas uzilmay, so‘z oxirida qisqa to‘xtalgan (vaqf) bo‘lsa, so‘zning to‘xtashdagi shakli ham to‘g‘ri («naf’ihi» → «naf’ih»). To‘xtash eshitilmasa — xatoligicha qoladi
function weigh(lp, L, s, unit, w0) {
  let M = E.measure(lp, L.r, unit), J = E.judge(M, L, F, s.p, w0); const seen = new Set();
  for (let i = 0; i < J.length && seen.size < 6; i++) for (const w of [J[i].word, J[i].word - 1]) {
    const q = L.parts.findIndex((x) => w >= x[0] && w + 1 < x[1]); if (seen.has(w) || q < 0 || !(F[w][2] || F[w + 1][1])) continue; seen.add(w);
    const tm = E.decode(lp).tm, at = L.r.word.lastIndexOf(w), z = M.b[L.r.at[at + 1]]; let gap = false; for (let x = Math.max(1, z - 3); x <= Math.min(z, tm.length - 1); x++) if (tm[x] - tm[x - 1] > ("اۥۦ".includes(M.h[x - 1]) ? 0.6 : 0.35)) gap = true; if (!gap) continue;
    const P = [...L.parts.slice(0, q), [L.parts[q][0], w + 1, L.parts[q][2]], [w + 1, L.parts[q][1]], ...L.parts.slice(q + 1)], L2 = { ...L, parts: P, r: E.build(F, P) }, M2 = E.measure(lp, L2.r, unit), J2 = E.judge(M2, L2, F, s.p, w0);
    if (J2.length < J.length) { L = L2; M = M2; J = J2; i = -1; break; }
  }
  return { L, M, J };
}
async function judge(B, s, lp, k) {
  const v = skipIntro(s, lp); if (!v) return { intro: true }; const { d, cut } = v;
  let L = E.locate(F, d.h, s.p, s.lo, s.hi, s.last), M, J; if (!L || L.bad > 0.5) return { unclear: true, heard: d.h, bad: L && L.bad };
  const unit = unitOf(s); ({ L, M, J } = weigh(v.lp, L, s, unit, 3));
  const sp = J.length ? spansOf(J, M, d, cut) : [];
  for (const deep of [false, true]) if (J.length) { if (deep && S === s) postMessage({ t: "maybe", id: B.id, words: J.filter((e) => !s.skip.has(e.type + e.word)).map((e) => e.word) }); const A = await B.near(lp, sp, k, deep); ({ L, M, J } = weigh(A.slice(cut * V), L, s, unit, 0)); }
  J = J.map((x) => E.detail(M, L, x, F)); if (!J.length) { s.nat.push(...M.nat); if (s.nat.length > 40) s.nat = s.nat.slice(-40); }
  return { a: L.a, b: L.b, parts: L.parts, errors: J, unclear: undefined, heard: d.h, good: L.bad < 0.2 };
}
let chain = Promise.resolve(); const queue = (f) => { chain = chain.then(f).catch((e) => { if (e !== LOST) postMessage({ t: "error", m: String(e && e.message || e) }); }); };
function segment(B) {
  const s = B.s; s.wait++; B.live = false; ahead(B, s); postMessage({ t: "busy" }); sameVoice(B, s);
  queue(async () => {
    if (S !== s) return; const r = await check(B); s.wait--; if (S !== s) return; if (!s.wait) s.guess = null; send(s, { ...r, id: B.id });
    if (r.good && s.fit.n < 6) { B.keep = true; fit(B, s).then(() => { if (S === s || !S) postMessage({ t: "fit", fit: s.fit, hz: s.voice, nat: s.nat }); }, () => {}).finally(() => { B.dead = true; }); } else B.dead = true; // javobdan keyin, bo‘sh paytda ovozga aniqroq moslanadi
  });
}
function send(s, r) {
  if (r.errors) { if (r.errors.length && s.strict) stop(); else s.p = Math.max(s.p, r.b); if (s.p >= s.hi) stop(); }
  postMessage({ ...r, t: "result", waiting: s.wait, pace: s.pace }, r.pcm ? [r.pcm.buffer] : []);
}
function stop() { if (S) { S.live = null; if (S.now) S.now.dead = true; } S = null; pump(); }

// ---------- Jonli kuzatuv: o‘qilayotgan so‘z va aniq xato ----------
function look(ear) { const B = S.live, b = B.n; if (!B.f.length || b - B.seen < 15 || b < 30) return false; B.seen = b; watch(ear, S, B, b); return true; }
async function watch(ear, s, B, b) {
  const a = Math.max(0, b - 160), w = { id: "j" + ++num, pcm: B.win(a, b).pcm }; B.wins.delete(a + "_" + b);
  const quiet = s.st.quiet; let m; try { m = await ear.run(w, s.fit.k); } catch (e) { return pump(); } finally { setTimeout(pump); }
  if (S !== s || B.dead) return;
  const acc = new Float32Array((b + 2 * LEAD) * V); if (B.acc) acc.set(B.acc.subarray(0, Math.min(acc.length, (a + (a ? 70 : 0)) * V))); put(acc, m.lp, a, a ? a + 70 : 0, b + 2 * LEAD);
  const old = B.acc; if (old && a) { const e = old.length / V; for (let t = e; t < a + 70; t++) acc.set(m.lp.subarray((t - a) * V, (t - a + 1) * V), t * V); } B.acc = acc;
  const v = skipIntro(s, acc); if (!v || v.d.h.length < 3) return; const { d } = v, L = E.locate(F, d.h, s.wait ? s.guess ?? s.p : s.p, s.lo, s.hi, null); if (!L || L.bad > 0.4) return;
  const c = E.cursor(F, L, d.h, s.hi); if (c.pos > 0) { const u = E.flow(c.ph), i = c.pos - 1, at = Math.min(b / 50, d.tm[d.h.length - 1] + v.cut / 50); line(B, s, c, u, i, at, L.a, m.ms, b); }
  if (L.bad < 0.3 && !B.early && !s.wait) early(B, s, v, L, b).catch(() => {}).finally(() => { B.early = false; });
}
// Chiziq javobni kutib turmaydi: har safar «hozir shu yerda, bundan keyin mana shu tezlikda» degan yo‘l jo‘natiladi, sahifa shu yo‘l bo‘ylab yuradi
function line(B, s, c, u, i, at, a, ms, b, stay) {
  const e = B.way && B.way.end; if (e !== null && e !== undefined && E.where(c, i).w > e) s.join = !s.st.gaps.some((q) => q[1] > B.way.at * 50); // oyatlarni ulab o‘qiyaptimi yoki orasida nafas olyaptimi
  const H = B.path ??= []; H.push([at, u[i]]); while (H.length > 2 && at - H[0][0] > 4) H.shift(); const dt = at - H[0][0], du = u[i] - H[0][1]; // o‘quvchining hozirgi tezligi (oxirgi 4 s), oldingi nafaslarniki bilan birga
  if (du > 0 && dt > 0) B.pace = Math.min(0.5, Math.max(0.05, (dt + 8 * s.pace) / (du + 8)));
  const p = B.pace || s.pace, k = []; let w = -1, g = null, end = null; for (let j = i; j < c.n; j++) {
    const x = E.where(c, j), t = +((u[j] - u[i]) * p).toFixed(2); if (w >= 0 && x.w !== w && s.last.has(w)) { k.push([w + 0.99, t]); if (end !== null) break; end = w; if (!s.join) g = [w + 0.99, t]; } w = x.w; if (stay && w + x.f >= stay) { k.push([stay, t]); break; } k.push([w + Math.min(0.99, x.f), t]); if (t > 4) break; // g — oyat oxiri: chiziq shu yerda nafasni kutadi
    if (j === c.n - 1) k.push([w + 0.99, +((u[c.n] - u[i]) * p).toFixed(2)]);
  }
  const f0 = at * 50, G = s.st.gaps.filter((q) => q[1] > f0); let age = Math.max(0, (B.n - s.st.quiet - f0 - G.reduce((n, q) => n + q[1] - Math.max(f0, q[0]), 0)) / 50); // jimlik hisobga kirmaydi
  if (b) { let j = i; while (j < c.n && c.ph[j] === c.ph[i]) j++; const over = age - Math.max(0, B.n - s.st.quiet - b) / 50 - 0.15 - (u[j] - u[i]) * p; if (over > 0) age -= over; } // keyingi tovush hali eshitilmagan: cho‘zilyapti — chiziq ham kutadi
  B.way = { k, at, g, end }; if (g) for (const q of G) { const v = (Math.max(f0, q[0]) - f0) / 50; if (g[0] - along(k, Math.min(v, g[1])) < 0.6) { age = g[1] + Math.max(0, (B.n - s.st.quiet - q[1]) / 50); g = null; break; } } // oyat oxiridagi nafasdan keyin yangi oyat boshlangan
  postMessage({ t: "word", id: B.id, a, k, g, age, ms });
}
const along = (k, t) => { let i = 1; while (i < k.length && k[i][1] < t) i++; if (i >= k.length) return k[k.length - 1][0]; const [x0, t0] = k[i - 1], [x1, t1] = k[i]; return t1 > t0 ? x0 + (x1 - x0) * Math.max(0, t - t0) / (t1 - t0) : x1; };
function ahead(B, s) { // nafas tugadi: oyat oxirigacha o‘qilgan bo‘lsa, keyingi nafas keyingi oyatdan boshlanadi (tekshiruv tugashini kutmaymiz)
  s.guess = null; s.join = false; if (B.pace) s.pace = (s.pace + B.pace) / 2; if (!B.way) return; const g = B.way.g, x = along(B.way.k, Math.min(g ? g[1] : 99, B.end / 50 - B.way.at + 0.3)), w = Math.floor(x);
  if (s.last.has(w) && x - w > 0.4 && w + 1 < s.hi) s.guess = w + 1;
}
function first(B, s) { // yangi oyat boshi: birinchi tovush bilanoq chiziq yuradi. Eng birinchi nafasda («A’uzu…» aytilishi mumkin) tasdiq kelguncha birinchi so‘zdan nariga o‘tmaydi
  const p = s.wait ? s.guess : s.p; if (p === null || p >= s.hi) return; const sure = p !== s.lo && s.last.has(p - 1);
  const L = { parts: [[p, Math.min(s.hi, p + 3)]] }, c = E.cursor(F, L, "", s.hi), u = E.flow(c.ph); line(B, s, c, u, 0, Math.max(0, B.n / 50 - 0.1), p, 0, 0, sure ? 0 : p + 0.7); B.path = null;
}
async function early(B, s, v, L, b) { // keyingi ikki so‘z ham eshitilgan bo‘lsa, oldingi so‘zdagi aniq xato oxirini kutmay ko‘rsatiladi
  B.early = true; const top = L.b - 3, unit = unitOf(s), pick = (J) => J.filter((e) => e.word <= top && !s.skip.has(e.type + e.word)), g = weigh(v.lp, L, s, unit, 3), M = g.M, J = pick(g.J).filter((e) => {
    const q = e.type + e.word + key(s.fit.k), t = B.tried.get(q); if (e.i1 !== undefined) return t === undefined; // tushgan so‘z: ikki marta ketma-ket shunday chiqsa
    if (t === undefined) B.tried.set(q, b); return t !== undefined && t !== 1 && b - t >= 40;
  });
  const sp = spansOf(J, M, v.d, v.cut); if (!J.length || sp.some((x) => x[1] > b - 50)) return;
  J.forEach((e) => B.tried.set(e.type + e.word + key(s.fit.k), 1)); const k = s.fit.k, base = B.acc; let M2, X;
  for (const deep of [false, true]) { const A = await B.near(base, sp.map((x) => [...x]), k, deep); if (S !== s || B.dead) return; const g2 = weigh(A.slice(v.cut * V), g.L, s, unit, 0); L = g2.L; M2 = g2.M; X = pick(g2.J).filter((e) => !deep || e.sure); if (!X.length) return; }
  const e = X.map((x) => E.detail(M2, L, x, F)); if (!s.strict) return postMessage({ t: "wrong", errors: e });
  const pcm = B.win(0, B.n).pcm(); s.wait = 0; send(s, { id: B.id, a: L.a, b: L.b, parts: L.parts, errors: e, live: true, heard: v.d.h, good: false, p0: s.p, fit: s.fit, hz: s.voice, nat: s.nat, ms: 0, sec: b / 50, pcm });
}
function feed(s, x) {
  const st = s.st, cuts = st.push(x); postMessage({ t: "level", on: st.on, db: st.lv, floor: st.db, loud: !!st.loud }); st.loud = false;
  for (const c of cuts) { const B = s.now; if (!B) continue; s.now = null; s.live = null; if (c.none) { B.dead = true; continue; } B.n = B.end = c.length; segment(B); if (S !== s) return; }
  if (st.on) { const fresh = !s.now; if (fresh) s.now = new Breath(s); const B = s.now; B.f = st.buf; B.n = st.buf.length; if (fresh) first(B, s); sameVoice(B, s); B.grow(); s.live = B; } else if (s.now) { s.now.dead = true; s.now = null; s.live = null; }
  pump();
}
onmessage = ({ data: m }) => {
  if (m.t === "load") queue(async () => { await load(m); postMessage({ t: "ready" }); });
  else if (m.t === "start") {
    stop(); F = m.F; const s = S = { p: m.p, lo: m.lo, hi: m.hi, strict: m.strict, basm: m.basm, last: new Set(m.last), skip: new Set(m.skip), old: m.old, voice: m.hz || 0, fit: m.fit || { sum: {}, n: 0, k: 1 }, nat: m.nat || [], wait: 0, guess: null, pace: m.pace || 0.15, live: null, now: null, st: new Stream(m.fs) };
    s.st.rest = () => { if (!s.now) return; s.now.n = s.st.buf.length; s.now.f = s.st.buf; s.now.tail(); };
  } else if (m.t === "pcm") { if (S) feed(S, m.x); }
  else if (m.t === "flush") { if (S && S.st.on && S.now) { const c = S.st.cut(), B = S.now; S.now = S.live = null; if (!c.none) { B.n = B.end = c.length; segment(B); } } queue(() => postMessage({ t: "flushed" })); }
  else if (m.t === "stop") stop();
};
