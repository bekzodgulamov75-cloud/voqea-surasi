// O‘qi · ovozli tekshirish: tovushni matnga solishtiruvchi qism (brauzerda ham, Node'da ham ishlaydi).
// Model: HisnLabs/tajweed-v2 (Apache-2.0). Talaffuz namunasi: quran-transcript 0.6.4 (MIT).
export const PH = "ءبتثجحخدذرزسشصضطظعغفقكلمنهوياۦۥَُِ۪ـٲڇں۾ؙۜ";
const V = PH.length + 1, SR = 16000, LEAD = 6400, STEP = 0.02;
const ID = new Map([...PH].map((c, i) => [c, i + 1]));
const VOW = "َُِ", LONG = "اۥۦ", NAS = "نمں۾";
export const KIND = ["madd", "qalqalah", "ikhfa", "iqlab", "ghunnah", "idgham_ghunnah", "idgham", "shadda"];
export const RULE = ["", "NormalMaddRule", "MonfaselMaddRule", "MottaselMaddRule", "MottaselMaddPauseRule", "LazemMaddRule", "AaredMaddRule", "LeenMaddRule"];

// ---------- Ovoz → log-mel (Whisper'niki bilan bir xil) ----------
const N = 400, HOP = 160, BINS = 201, MELS = 80;
const COS = new Float64Array(N), SIN = new Float64Array(N), WIN = new Float64Array(N);
for (let i = 0; i < N; i++) { COS[i] = Math.cos(2 * Math.PI * i / N); SIN[i] = Math.sin(2 * Math.PI * i / N); WIN[i] = 0.5 - 0.5 * COS[i]; }
function fft(x, n, off, st, out, o) { // haqiqiy kirish; natija out[o..o+2n): re, im navbat bilan
  if (n % 2) {
    for (let k = 0; k < n; k++) {
      let re = 0, im = 0;
      for (let t = 0; t < n; t++) { const a = (k * t % n) * (N / n), v = x[off + t * st]; re += v * COS[a]; im -= v * SIN[a]; }
      out[o + 2 * k] = re; out[o + 2 * k + 1] = im;
    }
    return;
  }
  const h = n / 2, e = new Float64Array(2 * n);
  fft(x, h, off, st * 2, e, 0); fft(x, h, off + st, st * 2, e, n);
  for (let k = 0; k < h; k++) {
    const a = k * (N / n), c = COS[a], s = -SIN[a], r = e[n + 2 * k], i = e[n + 2 * k + 1], tr = r * c - i * s, ti = r * s + i * c;
    out[o + 2 * k] = e[2 * k] + tr; out[o + 2 * k + 1] = e[2 * k + 1] + ti;
    out[o + 2 * (k + h)] = e[2 * k] - tr; out[o + 2 * (k + h) + 1] = e[2 * k + 1] - ti;
  }
}
const FB0 = (() => {
  const fs = 200 / 3, ls = Math.log(6.4) / 27, h2m = (f) => f >= 1000 ? 1000 / fs + Math.log(f / 1000) / ls : f / fs, m2h = (m) => m >= 1000 / fs ? 1000 * Math.exp(ls * (m - 1000 / fs)) : fs * m;
  const top = h2m(SR / 2), pts = Array.from({ length: MELS + 2 }, (_, i) => m2h(top * i / (MELS + 1)));
  return Array.from({ length: MELS }, (_, m) => Float64Array.from({ length: BINS }, (_, b) => {
    const f = b * SR / N; return Math.max(0, Math.min((f - pts[m]) / (pts[m + 1] - pts[m]), (pts[m + 2] - f) / (pts[m + 2] - pts[m + 1]))) * 2 / (pts[m + 2] - pts[m]);
  }));
})();
const FBS = new Map();
function bank(k) { // baland (ayol, bola) ovoz uchun: spektr k marta cho‘zilgan shkalada o‘qiladi
  k = Math.round(k * 100) / 100;
  if (!FBS.has(k)) FBS.set(k, FB0.map((row) => {
    const r = new Float64Array(BINS); let lo = BINS, hi = 0;
    for (let b = 0; b < BINS; b++) { const x = b / k, i = Math.floor(x); r[b] = x > BINS - 1 ? 0 : (row[i] + ((row[i + 1] ?? row[i]) - row[i]) * (x - i)) / k; if (r[b]) { lo = Math.min(lo, b); hi = b + 1; } }
    return { r, lo, hi };
  }));
  return FBS.get(k);
}
export function spectrum(pcm) {
  const L = pcm.length + 2 * LEAD, a = new Float32Array(L + N); // atrofida 0,4 s jimlik (aks ettirish ham nol)
  a.set(pcm, LEAD + N / 2);
  const T = Math.min(3000, (Math.floor(L / HOP) >> 1) << 1), P = new Float32Array(T * BINS), x = new Float64Array(N), o = new Float64Array(2 * N);
  for (let t = 0; t < T; t++) {
    for (let i = 0; i < N; i++) x[i] = a[t * HOP + i] * WIN[i];
    fft(x, N, 0, 1, o, 0);
    for (let b = 0; b < BINS; b++) P[t * BINS + b] = o[2 * b] * o[2 * b] + o[2 * b + 1] * o[2 * b + 1];
  }
  return { P, T };
}
export function mel({ P, T }, k) {
  const m = new Float32Array(MELS * T), fb = bank(k); let mx = -1e9;
  for (let i = 0; i < MELS; i++) {
    const { r, lo, hi } = fb[i];
    for (let t = 0; t < T; t++) { let s = 0; for (let b = lo, q = t * BINS; b < hi; b++) s += r[b] * P[q + b]; const v = Math.log10(Math.max(s, 1e-10)); m[i * T + t] = v; if (v > mx) mx = v; }
  }
  for (let i = 0; i < m.length; i++) m[i] = (Math.max(m[i], mx - 8) + 4) / 4;
  return m;
}

// ---------- CTC ----------
const lae = (a, b) => { if (a < b) { const c = a; a = b; b = c; } const d = b - a; return d < -36 ? a : a + Math.log1p(Math.exp(d)); };
export function decode(lp) { // eng ehtimolli yozuv va har tovushning vaqti
  const T = lp.length / V; let s = "", prev = 0, last = -1, conf = 0; const tm = [];
  for (let t = 0; t < T; t++) {
    let m = 0; for (let v = 1; v < V; v++) if (lp[t * V + v] > lp[t * V + m]) m = v;
    conf += lp[t * V + m];
    if (m && m !== prev) { s += PH[m - 1]; tm.push((t + 0.5) * STEP - LEAD / SR); }
    if (m) last = t; prev = m;
  }
  tm.push(last < 0 ? 0 : (last + 1) * STEP - LEAD / SR);
  return { h: s, tm, conf: conf / T };
}
export function logp(lp, s) { // log P(yozuv | ovoz)
  const n = s.length, L = 2 * n + 1, T = lp.length / V, lab = new Int32Array(L); for (let i = 0; i < n; i++) lab[2 * i + 1] = ID.get(s[i]);
  let a = new Float64Array(L).fill(-1e30), b = new Float64Array(L); a[0] = lp[0]; if (n) a[1] = lp[lab[1]];
  for (let t = 1; t < T; t++) {
    const q = t * V, lo = Math.max(0, L - 2 * (T - t)), hi = Math.min(L, 2 * t + 2);
    for (let i = 0; i < lo; i++) b[i] = -1e30;
    for (let i = lo; i < hi; i++) { let x = a[i]; if (i) x = lae(x, a[i - 1]); if (i > 1 && lab[i] && lab[i] !== lab[i - 2]) x = lae(x, a[i - 2]); b[i] = x + lp[q + lab[i]]; }
    for (let i = hi; i < L; i++) b[i] = -1e30;
    const c = a; a = b; b = c;
  }
  return n ? lae(a[L - 1], a[L - 2]) : a[0];
}
export function mean(list) { // bir necha o‘qishning o‘rtachasi
  if (list.length === 1) return list[0];
  const n = Math.min(...list.map((x) => x.length)), o = new Float32Array(n), c = Math.log(list.length);
  for (let i = 0; i < n; i++) { let x = list[0][i]; for (let j = 1; j < list.length; j++) x = lae(x, list[j][i]); o[i] = x - c; }
  return o;
}

// ---------- Solishtirish ----------
export function dist(a, b) {
  let p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { let d = p[0]; p[0] = i; for (let j = 1; j <= b.length; j++) { const u = p[j]; p[j] = Math.min(u + 1, p[j - 1] + 1, d + (a[i - 1] !== b[j - 1])); d = u; } }
  return p[b.length];
}
export function opcodes(a, b) { // [tur, i1, i2, j1, j2]
  let s = 0; while (s < a.length && s < b.length && a[s] === b[s]) s++;
  let e = 0; while (e < a.length - s && e < b.length - s && a[a.length - 1 - e] === b[b.length - 1 - e]) e++;
  const n = a.length - s - e, m = b.length - s - e, W = m + 1, D = new Uint16Array((n + 1) * W);
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) D[i * W + j] = !i ? j : !j ? i : Math.min(D[(i - 1) * W + j] + 1, D[i * W + j - 1] + 1, D[(i - 1) * W + j - 1] + (a[s + i - 1] !== b[s + j - 1]));
  const ops = []; let i = n, j = m;
  while (i || j) {
    if (i && D[i * W + j] === D[(i - 1) * W + j] + 1) { i--; ops.push(["delete", s + i, s + j]); }
    else if (j && (!i || (D[i * W + j - 1] < D[(i - 1) * W + j - 1] && D[i * W + j] === D[i * W + j - 1] + 1))) { j--; ops.push(["insert", s + i, s + j]); }
    else { i--; j--; if (a[s + i] !== b[s + j]) ops.push(["replace", s + i, s + j]); }
  }
  ops.reverse(); const out = []; let I = 0, J = 0;
  const eq = (x, y) => { if (x > I || y > J) out.push(["equal", I, x, J, y]); I = x; J = y; };
  for (const [t, x, y] of ops) {
    eq(x, y); const l = out[out.length - 1];
    const ni = x + (t !== "insert"), nj = y + (t !== "delete");
    if (l && l[0] === t && l[2] === x && l[4] === y) { l[2] = ni; l[4] = nj; } else out.push([t, x, ni, y, nj]);
    I = ni; J = nj;
  }
  eq(a.length, b.length); return out;
}
const strip = (s) => { let o = "", p = ""; for (const c of s) { if (c !== p && !(LONG + "ںڇ۾").includes(c)) o += c; p = c; } return o; };

// ---------- Namuna: so‘zlarning to‘rt shaklidan istalgan a..b bo‘lagi yig‘iladi ----------
export function build(F, parts) {
  const r = { ph: "", units: [], at: [], word: [], ends: [] };
  parts.forEach(([a, b, join], i) => { // join: oldidagi so‘z tushirilib, to‘xtamay davom etilgan
    const next = i + 1 < parts.length && parts[i + 1][2];
    for (let k = a; k < b; k++) {
      const [m, st0, sp0, so0] = F[k], st = st0 || m, sp = sp0 || m, so = so0 || sp, A = k === a && !join, Z = k === b - 1 && !next, f = A && Z ? so : A ? st : Z ? sp : m, o = r.ph.length;
      for (const [s, n, kind, rule, w] of f[1]) r.units.push({ s: o + s, e: o + s + n, kind: KIND[kind], rule: RULE[rule], word: k + w, at: k, char: f[0][s] });
      r.at.push(o); r.word.push(k); r.ph += f[0];
    }
    if (!next) r.ends.push(b - 1);
  });
  return r;
}
const wordAt = (r, i) => { let k = 0; while (k + 1 < r.at.length && r.at[k + 1] <= i) k++; return r.word[k]; };

// Eshitilgan tovush qaysi so‘zlarga to‘g‘ri keladi: p — navbatdagi so‘z, [lo, hi) — tekshirilayotgan oraliq
// (joy faqat harflar bo‘yicha topiladi: cho‘zish, g‘unna va qalqala farqi so‘z o‘rnini chalg‘itmasin)
const NORM = { "ں": "ن", "۾": "م", "ڇ": "" };
const core = (x) => { let o = "", q = ""; for (const c0 of x) { const c = NORM[c0] ?? c0; if (c && c !== q) { o += c; q = c; } } return o; };
export function locate(F, h, p, lo, hi, last) { // last: oyat oxirgi so‘zlari — odatda shu yerda to‘xtaladi
  const far = (b) => last && !last.has(b - 1) ? 1.5 : 0;
  const c = []; if (!h) return null; h = core(h);
  for (let a = Math.max(lo, p - 12); a <= Math.min(hi - 1, p + 6); a++) {
    let row = Array.from({ length: h.length + 1 }, (_, i) => i), n = 0;
    for (let k = a; k < hi && n < h.length * 1.7 + 12; k++) {
      const w = core((k === a && F[k][1] || F[k][0])[0]);
      for (const ch of w) { n++; let d = row[0]; row[0] = n; for (let j = 1; j <= h.length; j++) { const u = row[j]; row[j] = Math.min(u + 1, row[j - 1] + 1, d + (h[j - 1] !== ch)); d = u; } }
      c.push([row[h.length] + (a === p ? 0 : a < p ? 1.5 : 2.5) + far(k + 1), a, k + 1]);
    }
  }
  c.sort((x, y) => x[0] - y[0]);
  const one = split(F, h, p, c.slice(0, 10), far); if (one.d <= 4) return one;
  // kutilgan joydan boshlab o‘qib, oxirgi so‘zlarni yoki butun iborani takrorlagan bo‘lishi mumkin
  const mine = c.filter((x) => x[1] === p), again = [];
  for (const [, a, b] of mine) for (let j = Math.max(a, b - 8); j < b; j++) { const x = core(build(F, [[a, b], [j, b]]).ph); if (Math.abs(x.length - h.length) < h.length * 0.2) again.push([dist(x, h), a, b, j]); }
  again.sort((x, y) => x[0] - y[0]);
  const two = split(F, h, p, [...mine.slice(0, 6), ...again.slice(0, 3)], far);
  return two && two.d <= one.d + 2 ? two : one;
}
function split(F, h, p, c, far) {
  let best = null; if (!c.length) return null;
  for (const [, a, b, j] of c) { const parts = j === undefined ? [[a, b]] : [[a, b], [j, b]], r = build(F, parts), d = dist(core(r.ph), h) + (a === p ? 0 : a < p ? 1.5 : 2.5) + far(b); if (!best || d < best.d) best = { d, parts, r, b }; }
  for (let it = 0; it < 4; it++) { // o‘rtada nafas olib, bir necha so‘z orqadan qaytgan bo‘lsa
    let nb = null;
    best.parts.forEach(([a, b, jn], i) => {
      if (b - a > 45) return;
      for (let k = a + 1; k <= b; k++) for (let j = Math.max(a, k - 5); j <= Math.min(k + 4, b - 1); j++) { // k = b: oxirigacha o‘qib, yana qaytgan; j > k: so‘z tushirilgan
        const parts = [...best.parts.slice(0, i), [a, k, jn], j > k ? [j, b, 1] : [j, b], ...best.parts.slice(i + 1)], r = build(F, parts), x = core(r.ph); if (Math.abs(x.length - h.length) >= best.d - 3) continue;
        const d = dist(x, h) + parts.length - 1 + far(best.b); if (d <= best.d - 3 && (!nb || d < nb.d)) nb = { d, parts, r, b: best.b };
      }
    });
    if (!nb) break; best = nb;
  }
  best.a = best.parts[0][0]; best.b = best.parts[best.parts.length - 1][1]; best.bad = best.d / Math.max(core(best.r.ph).length, 1);
  return best;
}
// Jonli chiziq: eshitilgan tovushlar matnning qaysi so‘zigacha va shu so‘zning qancha qismigacha yetdi
export function cursor(F, L, h, hi) {
  const q = L.parts.map((x) => [...x]), z = q[q.length - 1]; z[1] = Math.min(hi, z[1] + 5);
  const r = build(F, q), R = r.ph; let p = Array.from({ length: h.length + 1 }, (_, i) => i), best = p[h.length], pos = 0;
  for (let i = 1; i <= R.length; i++) { let d = p[0]; p[0] = i; for (let j = 1; j <= h.length; j++) { const u = p[j]; p[j] = Math.min(u + 1, p[j - 1] + 1, d + (R[i - 1] !== h[j - 1])); d = u; } if (p[h.length] < best) { best = p[h.length]; pos = i; } }
  return { at: r.at, word: r.word, n: R.length, pos, ph: R };
}
export const where = (c, pos) => { let i = 0; while (i + 1 < c.at.length && c.at[i + 1] <= pos) i++; const e = i + 1 < c.at.length ? c.at[i + 1] : c.n; return { w: c.word[i], f: Math.min(1, (pos - c.at[i]) / Math.max(1, e - c.at[i])) }; };
// Yashil chiziq uchun: har tovush odatda qancha cho‘ziladi (qorilar tilovatidan o‘lchangan, shartli birlikda). out[i] — i-tovushgacha o‘tadigan vaqt
export function flow(R) {
  const o = [0]; for (let i = 0; i < R.length;) {
    let j = i; const c = R[i]; while (j < R.length && R[j] === c) j++; const n = j - i, t = "َُِ".includes(c) ? 1.15 : "اۥۦ".includes(c) ? (n < 3 ? 1.27 : 1.9) * n : "نمںۑ".includes(c) ? (n < 3 ? 0.18 * n : 5.1) : c === "ڇ" ? 1.6 : c === "ي" ? 1 * n : c === "و" ? 0.6 * n : n > 1 ? 1.8 : 0.2;
    for (; i < j; i++) o.push(o[i] + t / n);
  } return o;
}
// Ovoz balandligi (Hz, o‘rtacha): keyingi safar shu odam o‘qiyaptimi yoki boshqami — shundan bilinadi
export function pitch(x) {
  const out = [], N0 = 1024;
  for (let o = 0; o + N0 + 280 < x.length; o += 1600) {
    let e = 0; for (let i = 0; i < N0; i += 2) e += x[o + i] * x[o + i]; if (e / N0 < 2e-6) continue;
    let b = 0, at = 0; const c = new Float32Array(281);
    for (let l = 36; l <= 280; l++) { let s = 0, g = 0; for (let i = 0; i < N0; i += 2) { const v = x[o + i + l]; s += x[o + i] * v; g += v * v; } c[l] = s / Math.sqrt(e * g + 1e-12); if (c[l] > b) { b = c[l]; at = l; } }
    if (b < 0.6) continue; for (let l = 37; l < at; l++) if (c[l] > b * 0.9 && c[l] >= c[l - 1] && c[l] >= c[l + 1]) { at = l; break; }
    out.push(SR / at);
  }
  return out.length < 5 ? 0 : out.sort((a, b) => a - b)[out.length >> 1];
}
const bounds = (ref, h) => { const b = new Array(ref.length + 1).fill(0); for (const [, i1, i2, j1, j2] of opcodes(ref, h)) for (let k = i1; k <= i2; k++) b[k] = j1 + (i2 > i1 ? Math.round((k - i1) * (j2 - j1) / (i2 - i1)) : 0); b[ref.length] = h.length; return b; };
function run(h, a, b, c) { let k = -1; for (let x = a; x < b; x++) if (h[x] === c) { k = x; break; } if (k < 0) return [0, a, a]; let s = k, e = k; while (s > 0 && h[s - 1] === c) s--; while (e < h.length && h[e] === c) e++; return [e - s, s, e]; }
function repeated(ref, g) { if (g.length < 3) return false; const r = ref + ref; let m = 1e9; for (let a = 0; a + g.length <= r.length; a++) m = Math.min(m, dist(g, r.slice(a, a + g.length))); return m <= g.length * 0.4; }

// O‘qilgan bo‘lakdagi barcha o‘lchovlar. unit — o‘quvchining bir harakati necha soniya (tabiiy maddan)
export function measure(lp, r, unit) {
  const { h, tm } = decode(lp), R = r.ph, base = logp(lp, h), b = bounds(R, h), diffs = [], units = [], nat = [];
  const alt = (a, z, x) => logp(lp, h.slice(0, a) + x + h.slice(z)), top = (a, z, L) => Math.max(...L.map((x) => alt(a, z, x)));
  for (const [t, i1, i2, j1, j2] of opcodes(R, h)) {
    if (t === "equal") continue;
    const e = R.slice(i1, i2), g = h.slice(j1, j2);
    if (strip(e) === strip(g) || (t === "insert" && (i1 === 0 || i1 === R.length)) || (g.length - e.length >= 3 && repeated(R, g))) continue;
    diffs.push({ i1, i2, e, g, word: wordAt(r, t === "insert" ? Math.max(0, i1 - 1) : i1), last: wordAt(r, Math.max(i1, i2 - 1)), v: base - alt(j1, j2, e) });
  }
  const dur = (u) => { const [n, x, y] = run(h, Math.max(0, b[u.s] - 1), Math.min(h.length, b[u.e] + 1), u.char); return n ? tm[Math.min(y, tm.length - 1)] - (u.kind === "madd" && x && VOW.includes(h[x - 1]) ? tm[x - 1] : tm[x]) : 0; };
  for (const u of r.units) { u.end = r.ends.includes(u.at); u.sec = dur(u); if (u.rule === "NormalMaddRule" && !u.end && u.sec > 0.1) nat.push(u.sec); }
  if (!unit && nat.length > 1) unit = [...nat].sort((x, y) => x - y)[nat.length >> 1] / 2;
  for (const u of r.units) {
    const a = b[u.s], z = b[u.e], c = u.char, want = R.slice(u.s, u.e); u.rel = unit ? u.sec / unit : null;
    if (u.kind === "madd") u.v = u.rel !== null && u.rel < 3.6 && !u.end ? base - alt(a, z, want) : 0;
    else if (u.kind === "qalqalah") u.v = alt(a, z, "") - alt(a, z, "ڇ");
    else if (u.kind === "idgham") u.v = top(a, z, ["ن" + c, "ن" + c + c]) - alt(a, z, c + c);
    else if (u.kind === "ikhfa" || u.kind === "iqlab") u.v = top(a, z, u.kind === "iqlab" ? ["ن", "نن", "ننن"] : ["ن", "نن", "ننن", "م", "مم"]) - top(a, z, [c + c + c, c + c, c + c + c + c]);
    else if (u.kind === "shadda") u.v = alt(a, z, c) - alt(a, z, c + c);
    else u.v = top(a, z, u.kind === "idgham_ghunnah" ? [c, c + c, "ن" + c, "ن" + c + c] : [c, c + c]) - top(a, z, [c + c + c, c + c + c + c]);
    u.have = h.slice(a, z); units.push(u);
  }
  return { h, base, b, diffs, units, nat, unit };
}

// «A’uzu billahi…» va «Bismilloh…»: oyatdan oldin aytilsa, xato sanalmaydi. Qaytaradi: 0 — yo‘q, soniya — shu yergacha, Infinity — faqat shu aytilgan
const ISTI = "ءَعُۥۥذُبِللََهِمِنَلشََيطَاانِلرََجِۦۦۦۦم", BASM = "بِسمِللَااهِررَحمَاانِررَحِۦۦۦۦم", BOTH = "ءَعُۥۥذُبِللََهِمِنَلشََيطَاانِلرََجِۦۦمِبِسمِللَااهِررَحمَاانِررَحِۦۦۦۦم";
export function intro({ h, tm }, own) { // own: tekshiriladigan matnning o‘zi «Bismilloh» bilan boshlanadi (Fotiha)
  for (const X of own ? [ISTI] : [BOTH, ISTI, BASM]) {
    let p = Array.from({ length: h.length + 1 }, (_, i) => i);
    for (let i = 1; i <= X.length; i++) { let d = p[0]; p[0] = i; for (let j = 1; j <= h.length; j++) { const u = p[j]; p[j] = Math.min(u + 1, p[j - 1] + 1, d + (X[i - 1] !== h[j - 1])); d = u; } }
    let j = 0; for (let q = 1; q <= h.length; q++) if (p[q] <= p[j]) j = q;
    if (p[j] <= X.length * 0.3) return h.length - j < 4 ? Infinity : tm[j] - 0.03;
  }
  return 0;
}

// ---------- Qaror ----------
// Chegaralar 7 qori (672 tilovat) va 159 o‘quvchi yozuvida tanlangan. sure: aniq xato; aks holda — shubhali, yana bir bor o‘qitiladi
const isV = (x) => x && [...x].every((c) => VOW.includes(c)), isN = (x) => [...x].every((c) => NAS.includes(c));
const NEED = { NormalMaddRule: [1, 2], MonfaselMaddRule: [1.2, 4], MottaselMaddRule: [3.3, 4], MottaselMaddPauseRule: [3.3, 4], LazemMaddRule: [4, 6] };
export function judge(M, L, F, p, w0 = 0) { // w0: birinchi tinglashda chegaralar yumshoqroq — gumon bo‘lsa qayta tinglanadi
  const out = [], r = L.r, add = (type, word, sure, o) => out.push({ type, word, sure, ...o });
  if (L.a > p && L.bad < 0.35) for (let k = p; k < L.a; k++) add("soz", k, L.bad < 0.25, { score: 99 });
  L.parts.forEach((x, i) => { if (x[2]) for (let k = L.parts[i - 1][1]; k < x[0]; k++) add("soz", k, L.bad < 0.3, { score: 99 }); });
  for (const d of M.diffs) {
    const e = strip(d.e), g = strip(d.g); if (isN(d.e) && isN(d.g)) continue; // burun tovushlari — ixfo, iqlob, idg‘om qoidasida
    const son = e && g && [...e + g].every((c) => "لنم".includes(c)), lim = !e || !g ? [25, 30] : son ? [14, 18] : [10, 14];
    if (d.v <= lim[0] - w0) continue;
    const o = { score: d.v, exp: d.e, got: d.g, i1: d.i1, i2: d.i2 }, sure = d.v > lim[1];
    if (!g && r.ends.includes(d.last) && d.i2 >= r.ph.length - 1 && /[قطبجد]ڇ?$/.test(d.e)) { add("qalqala", d.last, d.v > 30, o); continue; }
    if (!g) { // butun so‘z tushib qoldimi
      let whole = -1; r.at.forEach((s, i) => { const z = i + 1 < r.at.length ? r.at[i + 1] : r.ph.length; if (whole < 0 && Math.min(z, d.i2) - Math.max(s, d.i1) >= Math.max(3, (z - s) * 0.75)) whole = r.word[i]; });
      if (whole >= 0) { add("soz", whole, sure, o); continue; }
    }
    add(isV(e) && isV(g) ? "harakat" : !g ? (isV(e) ? "harakat" : "tushdi") : !e ? "qoshildi" : "harf", d.word, sure, o);
  }
  const has = (k) => out.some((x) => x.word === k);
  for (const u of M.units) {
    const o = { score: u.v, rel: u.rel, i1: u.s, i2: u.e, char: u.char, rule: u.rule }, w = u.word;
    if (u.kind === "madd") { const n = NEED[u.rule]; if (n && !u.end && u.rel !== null && u.rel < n[0] && u.v > 8) add("mad", w, u.rel < n[0] * 0.85, { ...o, need: n[1] }); }
    else if (u.kind === "qalqalah") { if (u.v > -3 - w0 && !out.some((x) => x.type === "qalqala" && x.word === w)) add("qalqala", w, u.v > 2, o); }
    else if (has(w)) continue;
    else if (u.kind === "ikhfa") { if (u.v > -20 - w0 || (u.sec > 0 && u.sec < 0.5 && u.rel !== null && u.rel < 2.5)) add("ixfo", w, u.v > -10, o); }
    else if (u.kind === "iqlab") { if (u.v > -14) add("iqlob", w, u.v > -4, o); }
    else if (u.kind === "ghunnah") { if ((u.v > -10 - w0 && !(u.rel >= 3 && u.v < -5)) || (u.sec > 0 && u.sec < 0.5 && u.rel !== null && u.rel < 2.2)) add("gunna", w, u.v > -2 || (u.rel !== null && u.rel < 1.4), o); }
    else if (u.kind === "idgham_ghunnah") { if (u.v > 2 || (u.rel !== null && u.rel < 1.5 && u.v > -6)) add("idgom", w, u.v > 6, o); }
    else if (u.kind === "idgham") { if (u.v > -8) add("idgom", w, u.v > -3, o); }
    else if (u.kind === "shadda") { if (u.v > 3) add("tashdid", w, u.v > 7, o); }
  }
  return out.sort((x, y) => x.word - y.word || y.score - x.score);
}
// Ko‘rsatish uchun: xato turgan so‘zning kutilgan va eshitilgan tovushlari, xato joyi bilan
export function detail(M, L, x, F) {
  const r = L.r; if (x.i1 === undefined) return { ...x, ew: F[x.word][0][0], hw: "", em: [0, 0], hm: [0, 0] };
  let i = 0; while (i + 1 < r.at.length && r.at[i + 1] <= x.i1) i++;
  if (r.word[i] !== x.word && x.type !== "idgom") { const q = r.word.lastIndexOf(x.word, i); if (q >= 0) i = q; }
  const s = r.at[i], z = i + 1 < r.at.length ? r.at[i + 1] : r.ph.length, B = M.b, c = (v, a, b) => Math.max(a, Math.min(b, v));
  return { ...x, ew: r.ph.slice(s, z), hw: M.h.slice(B[s], B[z]), em: [c(x.i1, s, z) - s, c(x.i2, s, z) - s], hm: [B[c(x.i1, s, z)] - B[s], B[c(x.i2, s, z)] - B[s]] };
}
export { strip, wordAt, V, SR };
