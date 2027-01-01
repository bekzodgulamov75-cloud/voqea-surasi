/* O‘qi — «Mashg‘ulot vaqti», «Takrorlash» va «Kunlik reja» oynalari hamda ularning hisoblagichlari.
   Hammasi faqat shu telefonda saqlanadi:
     oqi_vaqt   = { m: boshlangan kun, d: { kun: [tinglash, yodlash, ovozli, zikr] } }  — soniyada (zikr vaqtini namoz.html yozadi)
     oqi_takror = { f: boshlangan kun, d: { kun: { sura: { oyat: [eshitildi, yoddan, ovozli] } } }, m: { kun: ["sura:oyat"] } }  — m: shu kuni «Yodladim» belgilanganlar
     oqi_reja   = { t: [vazifalar], h: { kun: [qo‘lda belgilangan vazifalar] } }
   Bir soniya faqat bitta qatorga yoziladi: cat() har lahzada bitta tur qaytaradi. */
(function () {
  const D = document, B = D.body, $ = (id) => D.getElementById(id);
  const VK = "oqi_vaqt", TK = "oqi_takror", RK = "oqi_reja";
  const get = (k) => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } };
  const put = (k, o) => { try { localStorage.setItem(k, JSON.stringify(o)); return true; } catch (e) { return false; } };
  const pad = (n) => String(n).padStart(2, "0"), key = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const day = (i = 0) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + i); return d; }, dk = (i) => key(day(i)), parse = (s) => { const p = s.split("-").map(Number); return new Date(p[0], p[1] - 1, p[2], 12); };
  const wdi = (d) => (d.getDay() + 6) % 7; // 0 — dushanba
  const WD = ["Du", "Se", "Ch", "Pa", "Ju", "Sh", "Ya"], WL = ["dushanba", "seshanba", "chorshanba", "payshanba", "juma", "shanba", "yakshanba"], MN = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];
  const fmtD = (d) => `${d.getDate()}-${MN[d.getMonth()]}`, esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const toast = (t) => { if (typeof repToast === "function") repToast(t); };

  // ================= Hisoblagich =================
  (function migrate() { // avvalgi kunlar: tinglash vaqti eski statistikadan olinadi
    const o = get(VK); if (o.m) return;
    o.d = o.d || {}; const s = get("voqea_stats").days || {};
    Object.keys(s).forEach((k) => { if (s[k] && s[k].s > 0) { const a = o.d[k] || (o.d[k] = [0, 0, 0, 0]); a[0] = Math.max(a[0], Math.round(s[k].s)); } });
    o.m = dk(0); put(VK, o);
  })();
  (function () { const o = get(TK); if (!o.f) { o.f = dk(0); o.d = o.d || {}; o.m = o.m || {}; put(TK, o); } })();

  let pv = {}, pc = [], voiceTo = 0, act = Date.now();
  function cat() { // hozir qaysi ish ketyapti: 0 tinglash, 1 yodlash, 2 ovozli o‘qish, -1 hech biri
    if (performance.now() < voiceTo) return 2;
    if (B.classList.contains("practice-open") && !D.hidden && Date.now() - act < 180000 && $("prBody").querySelector(".pr-card")) return 1;
    if (audio.paused || currentVerse === null || engine === "loading") return -1;
    if (repeatSingleVerse !== null || B.classList.contains("practice-open")) return 1;
    return inGap ? -1 : 0;
  }
  let lt = 0, lc = -1;
  function tick() {
    const n = performance.now(), dt = (n - lt) / 1000;
    if (lt && lc >= 0 && dt > 0 && dt < 3) { const k = dk(0); (pv[k] || (pv[k] = [0, 0, 0, 0]))[lc] += dt; }
    lt = n; lc = cat();
  }
  function hit(i, v, su = SURAH) { pc.push([dk(0), su, v, i]); soon(); }
  function flush() {
    tick(); if (window.__oqiRestoring) return;
    if (Object.keys(pv).length) {
      const o = get(VK); o.d = o.d || {}; for (const k in pv) { const a = o.d[k] || (o.d[k] = [0, 0, 0, 0]); pv[k].forEach((x, i) => { a[i] = Math.round(((a[i] || 0) + x) * 10) / 10; }); }
      const cut = dk(-400); Object.keys(o.d).forEach((k) => { if (k < cut) delete o.d[k]; }); if (put(VK, o)) pv = {};
    }
    if (pc.length) {
      const o = get(TK), d = o.d = o.d || {}; pc.forEach(([k, su, v, i]) => { const s = d[k] || (d[k] = {}), y = s[su] || (s[su] = {}), a = y[v] || (y[v] = [0, 0, 0]); a[i]++; });
      const old = dk(-40), cut = dk(-400); Object.keys(d).forEach((k) => { // 40 kundan eski kunlar: oyatma-oyat emas, suraning jami qoladi (joy tejaladi)
        if (k < cut) { delete d[k]; return; } if (k >= old) return;
        for (const su in d[k]) { const y = d[k][su]; if (y[0] && Object.keys(y).length === 1) continue; const t = [0, 0, 0]; for (const v in y) y[v].forEach((x, i) => { t[i] += x; }); d[k][su] = { 0: t }; }
      });
      if (put(TK, o)) pc = [];
    }
  }
  // Oyat oxirigacha eshitildimi: ijro o‘zi shu joyga yetib kelgan bo‘lsa — ha; o‘tkazib yuborilgan (sakralgan) bo‘lsa — yo‘q
  let T = null;
  function cross(a, b) { seqSegs.forEach((s) => { const e = s.end - 0.05; if (e > a && e <= b && T.from <= s.start + Math.max(0.6, (s.end - s.start) * 0.25)) hit(0, s.v); }); }
  const went = () => (performance.now() - T.w) / 1000 * (audio.playbackRate || 1) + 0.7;
  function track() {
    if (engine !== "seq" || pendingSeek || currentVerse === null || !seqSegs.length) { T = null; return; }
    const t = seqTime(); if (!T || T.s !== seqSegs) { T = { s: seqSegs, t, from: t, w: performance.now() }; return; }
    const d = t - T.t, g = went();
    if (d < -0.05) { if (audio.loop && d + seqTotal <= g) { cross(T.t, Infinity); T.from = 0; cross(-1, t); } else T.from = t; } else if (d <= g) cross(T.t, t); else T.from = t;
    T.t = t; T.w = performance.now();
  }
  function ended() { // index.html: audio «ended», to‘xtatishdan oldin
    tick();
    if (engine === "seq") { if (T && T.s === seqSegs && seqTotal - T.t <= went()) cross(T.t, Infinity); T = null; }
    else if (engine === "legacy" && !inGap && currentVerse !== null) hit(0, currentVerse);
  }
  function mem(v, on) { // «Yodladim» belgisi
    const o = get(TK), k = dk(0), id = `${SURAH}:${v}`; o.m = o.m || {}; const a = (o.m[k] || []).filter((x) => x !== id); if (on) a.push(id); if (a.length) o.m[k] = a; else delete o.m[k];
    const cut = dk(-40); Object.keys(o.m).forEach((x) => { if (x < cut) delete o.m[x]; }); if (!window.__oqiRestoring) put(TK, o); soon();
  }
  window.oqiV = { hit, flush, ended, mem, skip: () => { T = null; }, voice: () => { voiceTo = performance.now() + 700; if (lc !== 2) tick(); } };
  audio.addEventListener("timeupdate", () => { track(); tick(); });
  ["play", "pause", "emptied"].forEach((e) => audio.addEventListener(e, tick));
  ["pointerdown", "keydown", "touchmove", "wheel"].forEach((e) => addEventListener(e, () => { act = Date.now(); }, { passive: true, capture: true }));
  setInterval(tick, 1000); setInterval(() => { flush(); ring(); if (open && open !== "forma" && !D.hidden) live(); }, 10000);
  audio.addEventListener("pause", () => setTimeout(flush, 0));
  D.addEventListener("visibilitychange", () => { if (D.hidden) flush(); else { lt = 0; ring(); if (open && open !== "forma") render(); } });
  addEventListener("pagehide", flush); addEventListener("pageshow", () => ring());
  let sT = 0; function soon() { clearTimeout(sT); sT = setTimeout(() => { ring(); if (open && open !== "forma") live(); }, 250); }

  // ================= Ma’lumotlar =================
  const secs = (k, o) => (o.d && o.d[k] ? [0, 1, 2, 3].map((i) => o.d[k][i] || 0) : [0, 0, 0, 0]), mins = (a) => a.map((x) => Math.floor(x / 60)), sum = (a) => a.reduce((x, y) => x + y, 0);
  const f = (m) => m >= 60 ? `${Math.floor(m / 60)} soat${m % 60 ? " " + m % 60 + " daq" : ""}` : `${m} daq`;
  // Tayyor zikrlar nomi — namoz.html dagi DHIKRS bilan bir xil tartibda (b0, b1 …)
  const ZN = ["Subhanalloh", "Alhamdulillah", "Allohu akbar", "Kalimai tayyiba", "Kalimai shahodat", "Kalimai tamjid", "Kalimai tavhid", "Kalimai istig‘for", "Kalimai raddi kufr", "La ilaha illallohu vahdahu", "Salovat", "La havla va la quvvata", "Hasbunalloh", "Subhanallohi va bihamdihi", "Istig‘for", "Yunus duosi", "Malikul Haqqul Mubin", "Allohumma lakal hamdu", "Sulaymon duosi", "Muso duosi", "Ismi a’zam duosi", "Salovati Tunjiyna", "Hidoyat duosi", "Ilm va rizq duosi", "G‘am va qarzdan panoh"];
  const zikrs = () => ZN.map((n, i) => ["b" + i, n]).concat((get("tasbeh").custom || []).map((c) => [c.id, c.name]));
  const zName = (k) => { if (k === "a") return "99 ism"; if (/^b\d+$/.test(k)) return ZN[+k.slice(1)] || "Zikr"; if (k.startsWith("o:")) return k.slice(2); const c = (get("tasbeh").custom || []).find((x) => x.id === k); return c ? c.name : "O‘chirilgan zikr"; };
  const SN = (su) => SURAHS[su - 1][0], SL = (su) => SURAHS[su - 1][2];
  function counts(n) { // oxirgi n kun: suralar va zikrlar
    const d = get(TK).d || {}, h = get("tasbeh").hist || {}, S = {}, Z = {};
    for (let i = 0; i < n; i++) { const k = dk(-i);
      for (const su in d[k] || {}) for (const v in d[k][su]) { const a = (S[su] || (S[su] = {}))[v] || (S[su][v] = [0, 0, 0]); d[k][su][v].forEach((x, j) => { a[j] += x; }); }
      for (const z in h[k] || {}) { const q = /^a\d+$/.test(z) ? "a" : z; Z[q] = (Z[q] || 0) + h[k][z]; } }
    const s = Object.keys(S).map((su) => { const ay = Object.keys(S[su]).map(Number).sort((a, b) => a - b).map((v) => [v, S[su][v]]), t = [0, 1, 2].map((i) => sum(ay.map((x) => x[1][i]))); return { su: +su, ay, t, n: sum(t) }; }).filter((x) => x.n).sort((a, b) => b.n - a.n || a.su - b.su);
    return { s, t: [0, 1, 2].map((i) => sum(s.map((x) => x.t[i]))), z: Object.entries(Z).filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1]) };
  }
  function dues() { // eslab ko‘rish vaqti kelgan oyatlar: [sura, soni], ochiq turgan sura — birinchi
    const t = dk(0), r = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i), m = k === "voqea_srs" ? [0, 56] : /^s(\d{1,3})_srs$/.exec(k); if (!m || +m[1] === SURAH) continue; const o = get(k), n = Object.keys(o).filter((v) => o[v] && o[v].d <= t).length; if (n) r.push([+m[1], n]); }
    const c = window.oqiF ? oqiF.dueList().length : 0; r.sort((a, b) => a[0] - b[0]); if (c) r.unshift([SURAH, c]); return r;
  }

  // ================= Reja =================
  const KN = { t: "tinglash", y: "yodlash", o: "ovozli o‘qish", z: "zikr", r: "takrorlash", x: "o‘zim yozganman" }, CI = { t: 0, y: 1, o: 2, z: 3, r: 1, x: 4 };
  const plan = () => { const r = get(RK); r.t = r.t || []; r.h = r.h || {}; return r; };
  function savePlan(r) { const a = dk(-14); Object.keys(r.h).forEach((k) => { if (k < a) delete r.h[k]; }); r.t = r.t.filter((t) => !t.o || !t.o.length || t.o.some((x) => x >= a)); if (!put(RK, r)) toast("Saqlanmadi — telefon xotirasi to‘la"); ring(); }
  const on = (t, d) => t.o ? t.o.includes(key(d)) : t.w.includes(wdi(d));
  const place = (t) => t.a === 1 && t.b === SL(t.su) ? SN(t.su) : t.a === t.b ? `${SN(t.su)} ${t.a}-oyat` : `${SN(t.su)} ${t.a}–${t.b}`;
  const title = (t) => t.k === "t" || t.k === "o" ? place(t) : t.k === "y" ? `${SN(t.su)}, yangi oyat` : t.k === "z" ? zName(t.z) : t.k === "r" ? "Takrorlash" : t.x;
  const brief = (t) => t.k === "t" ? `${t.n} marta` : t.k === "o" ? `ovozli · ${t.n} marta` : t.k === "y" ? `${t.n} ta` : t.k === "z" ? `${t.n} marta` : t.k === "r" ? "bugungisi" : "o‘zim";
  function ctx() { flush(); const o = get(TK), k = dk(0); return { c: (o.d || {})[k] || {}, m: (o.m || {})[k] || [], z: (get("tasbeh").hist || {})[k] || {}, h: plan().h[k] || [], due: sum(dues().map((x) => x[1])), r: window.oqiF ? oqiF.reviewed() : 0 }; }
  const cnt = (c, i, su, v) => ((c.c[su] || {})[v] || [0, 0, 0])[i];
  function prog(t, c) { // { p: 0…1, d: bajarildimi, x: yozuv }
    const r = (have, need) => ({ p: need ? Math.min(1, have / need) : 1, d: have >= need, x: `${Math.min(have, need)}/${need}` });
    if (t.k === "t" || t.k === "o") { let lo = Infinity, all = 0; for (let v = t.a; v <= t.b; v++) { const n = Math.min(t.n, cnt(c, t.k === "t" ? 0 : 2, t.su, v)); lo = Math.min(lo, n); all += n; } return { p: all / (t.n * (t.b - t.a + 1)), d: lo >= t.n, x: `${lo}/${t.n}` }; }
    if (t.k === "y") return r(c.m.filter((x) => x.startsWith(t.su + ":")).length, Math.max(1, t.n));
    if (t.k === "z") return r(c.z[t.z] || 0, t.n);
    if (t.k === "r") return r(c.r, c.r + c.due);
    const d = c.h.includes(t.id); return { p: d ? 1 : 0, d, x: d ? "1/1" : "0/1" };
  }
  const today = (c) => plan().t.filter((t) => on(t, new Date())).map((t) => [t, prog(t, c)]);

  // Sarlavhadagi halqa
  const svgRing = (z, w, p, t, fs, tr, cl) => `<svg viewBox="0 0 ${z} ${z}" aria-hidden="true"><circle cx="${z / 2}" cy="${z / 2}" r="${(z - w) / 2}" fill="none" stroke="${tr}" stroke-width="${w}"/>${p > 0 ? `<circle cx="${z / 2}" cy="${z / 2}" r="${(z - w) / 2}" fill="none" stroke="${cl}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${p * Math.PI * (z - w)} 999" transform="rotate(-90 ${z / 2} ${z / 2})"/>` : ""}${t === "+" ? `<path d="M${z / 2} ${z / 2 - 5.5}v11M${z / 2 - 5.5} ${z / 2}h11" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>` : t ? `<text x="${z / 2}" y="${z / 2 + fs * 0.35}" text-anchor="middle" font-size="${fs}" font-weight="800" fill="currentColor">${t}</text>` : ""}</svg>`;
  let rs = "";
  function ring() {
    const b = $("rejaBtn"); if (!b) return; const any = plan().t.length, L = any ? today(ctx()) : [], d = L.filter((x) => x[1].d).length, t = any ? (L.length ? `${d}/${L.length}` : "0") : "+";
    const p = L.length ? d / L.length : 0, s = t + p; if (s === rs) return; rs = s;
    b.innerHTML = svgRing(32, 3.6, p, t, any ? (t.length > 3 ? 8.5 : 10.5) : 17, "rgba(255,255,255,.22)", "#f3d48b");
    b.setAttribute("aria-label", any ? (L.length ? `Kunlik reja: ${L.length} tadan ${d} tasi bajarildi` : "Kunlik reja: bugunga vazifa yo‘q") : "Kunlik reja tuzish");
  }

  // ================= Oyna =================
  const I = ['<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="2.8" y="13.5" width="4.4" height="7" rx="2"/><rect x="16.8" y="13.5" width="4.4" height="7" rx="2"/>', '<path d="M12 6.5C10 5 7 4.5 3.5 4.5V18c3.5 0 6.5.5 8.5 2 2-1.5 5-2 8.5-2V4.5C17 4.5 14 5 12 6.5zM12 6.5V20"/>', '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>', '<circle cx="12" cy="4.5" r="1.6"/><circle cx="17.3" cy="6.7" r="1.6"/><circle cx="19.5" cy="12" r="1.6"/><circle cx="17.3" cy="17.3" r="1.6"/><circle cx="6.7" cy="17.3" r="1.6"/><circle cx="4.5" cy="12" r="1.6"/><circle cx="6.7" cy="6.7" r="1.6"/><path d="M12 18.5v3"/>', '<path d="M4 20l1-4L16 5l3 3L8 19l-4 1z"/>'];
  const IR = '<path d="M17 2l3 3-3 3M4 11V9a4 4 0 0 1 4-4h12M7 22l-3-3 3-3M20 13v2a4 4 0 0 1-4 4H4"/>', sv = (p, w = 2, a = "") => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${a}>${p}</svg>`;
  const ic = (i, p) => `<i class="vi" style="--c:var(--c${i})">${sv(p || I[i])}</i>`, tic = (k) => ic(CI[k], k === "r" ? IR : ""), ok = `<i class="pok">${sv('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 3)}</i>`, PL = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>';
  const N = ["Qur’on tinglash", "Yodlash", "Ovozli o‘qish", "Zikr"], NS = ["tilovat yangragan vaqt", "takrorlash va o‘zini sinash", "mikrofon bilan tekshirish", "tasbeh aytilgan vaqt"], RN = ["eshitildi", "yoddan", "ovozli"];
  const CSS = `.vseg{display:flex;padding:4px;border-radius:14px;background:var(--card-2);border:1px solid var(--border);margin-bottom:14px}
.vseg button{flex:1;padding:9px 0;border:0;border-radius:10px;background:none;font:inherit;font-size:14px;font-weight:700;color:var(--muted);cursor:pointer}
.vseg button.on{background:var(--accent);color:var(--on-accent)}
.vd{position:relative;width:188px;margin:4px auto 10px}
.vd svg{display:block;width:100%}
.vd>div{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center}
.vd small{color:var(--muted);font-size:12.5px;font-weight:600;margin-bottom:3px}
.vd>div>small{text-align:center}
.vd strong{font-size:23px;font-weight:800;line-height:1.15;color:var(--text)}
.vi{flex:none;width:36px;height:36px;display:grid;place-items:center;border-radius:11px;background:var(--c);color:#fff}
.vi svg{width:19px;height:19px}
.vr{display:flex;align-items:center;gap:12px;padding:10px 0}
.vr+.vr{border-top:1px solid var(--border)}
.vr span{flex:1;min-width:0;font-size:15px;font-weight:700;color:var(--text)}
.vr small{display:block;font-size:12.5px;font-weight:500;color:var(--muted);margin-top:1px}
.vr strong{font-size:16px;font-weight:800;color:var(--text);white-space:nowrap}
.cmp .vr{padding:7px 0}
.cmp .vr small{display:none}
.cmp .vi{width:30px;height:30px;border-radius:9px}
.cmp .vi svg{width:16px;height:16px}
.vh{margin:2px 0 14px}
.vh strong{display:block;font-size:27px;font-weight:800;color:var(--text);line-height:1.15}
.vh small{font-size:13px;color:var(--muted);font-weight:600}
.vb{position:relative;display:grid;padding-left:46px;margin:26px 0 8px}
.vc{text-align:center;position:relative;z-index:1;cursor:pointer;min-width:0}
.vc>div{display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:2px;height:150px;border-bottom:1px solid var(--border)}
.vc em{display:block;width:min(24px,64%);border-radius:2px}
.vc em:first-child{border-radius:5px 5px 2px 2px}
.vc small{display:inline-block;line-height:15px;vertical-align:top;margin-top:7px;font-size:12px;font-weight:700;color:var(--muted);padding:2px 7px;border-radius:8px;white-space:nowrap}
.vc.on small{background:var(--accent);color:var(--on-accent)}
.vb.oy .vc small{padding:2px 0;font-size:10.5px;margin-left:-8px;margin-right:-8px}
.vb.oy .vc.on small{padding:2px 5px}
.vb.oy .vc em:first-child{border-radius:3px 3px 1px 1px}
.vc.on>div{background:linear-gradient(0deg,var(--accent-soft),transparent)}
.vy{position:absolute;left:0;right:0;top:0;height:150px}
.vy span{position:absolute;left:0;right:0;border-top:1px solid var(--border)}
.vy small{position:absolute;left:0;top:-15px;font-size:11px;color:var(--muted);font-weight:600}
.vsub{display:flex;justify-content:space-between;align-items:baseline;margin-top:12px;padding-top:12px;border-top:1px solid var(--border);font-size:15px;font-weight:750;color:var(--text)}
.vsub strong{font-weight:800}
.vg{display:grid;grid-template-columns:250px 1fr;gap:26px;align-items:center}
.vg .vd{width:220px}
.vw{--x:0px;display:flex;flex-direction:column}
.vw .rs{flex:1 0 auto;display:flex;flex-direction:column}
.vw .vr{flex:1 0 auto}
.vw>.rd+.ht{margin-top:0}
.vw>.vfill{flex:1 0 auto;display:flex;flex-direction:column;justify-content:center}
.vw>.rw{flex:1 0 auto}
.vw>.rw>div:last-child{display:flex;flex-direction:column}
.vw>.rw .pn{flex:1 0 auto}
.vw>.rg{flex:1 0 auto;display:flex;align-items:center;justify-content:center;margin:0 0 14px}
.vw>.em{flex:1 0 auto;display:flex;flex-direction:column;justify-content:center}
.vw>.ht.c small{min-height:37px;line-height:18.5px}
.vw>.pad{flex:none}
.vw>.mx{flex:1 0 auto;display:flex;flex-direction:column}
.vw>.mx>.mr{flex:0 0 auto}
.vw>.mx>.mr:not(.mh):not(.mf){flex:1 0 auto;max-height:74px}
.vw>.mx+.pad{margin-top:12px}
.vw>.vh{margin:0}
.vw>.vb{margin-bottom:0}
.vw>.vb:last-child{margin-bottom:8px}
.vw>.vd{margin:auto;width:calc(188px + min(var(--x)*.6,76px))}
.vw>.vd+.rs{flex:none;margin-top:10px}
.vw>.vg{flex:1 0 auto;grid-template-columns:270px 1fr;align-items:stretch}
.vw>.vg>div{display:flex;flex-direction:column;justify-content:center}
.vw>.vg .vd{width:calc(220px + min(var(--x),44px))}
.nt{margin:10px 0 0;font-size:12.5px;line-height:1.45;color:var(--muted);font-weight:550}
.vl{display:flex;flex-wrap:wrap;gap:6px 16px;margin:0 0 6px;font-size:13px;font-weight:600;color:var(--text-2)}
.vl span{display:flex;align-items:center;gap:6px}
.vl em{width:10px;height:10px;border-radius:3px}
.vl b{color:var(--text);font-weight:800}
.rd{display:flex;align-items:center;gap:12px;padding:12px 12px 12px 16px;margin-bottom:16px;border-radius:16px;background:var(--accent-soft);border:1px solid color-mix(in srgb,var(--accent) 35%,transparent)}
.rd span{flex:1;min-width:0}
.rd b{display:block;font-size:15px;font-weight:750;color:var(--text)}
.rd small{font-size:12.5px;color:var(--muted);font-weight:600}
.rd button{display:flex;align-items:center;gap:6px;height:42px;padding:0 15px 0 12px;border:0;border-radius:13px;background:var(--accent);color:var(--on-accent);font:inherit;font-size:14.5px;font-weight:750;cursor:pointer}
.rd button svg{width:16px;height:16px}
.rn{flex:none;position:relative;width:38px;height:38px;display:grid;place-items:center;font-style:normal;font-size:13px;font-weight:800;color:var(--accent)}
.rn.n3{font-size:11px}
.rn::before{content:"";position:absolute;inset:6px;border:1.6px solid currentColor;border-radius:3px}
.rn::after{content:"";position:absolute;inset:6px;border:1.6px solid currentColor;border-radius:3px;transform:rotate(45deg)}
.ht{display:flex;justify-content:space-between;align-items:baseline;margin:2px 0 8px;color:var(--text)}
.ht b{font-size:18px;font-weight:800}
.ht strong{font-size:20px;font-weight:800}
.ht small{font-size:12.5px;color:var(--muted);font-weight:600}
.ht.c{display:block}
.ht.c small{display:block;margin-top:2px}
.rr{display:flex;align-items:center;gap:12px;padding:9px 0}
.rr+.rr{border-top:1px solid var(--border)}
.rr[role]{cursor:pointer}
.rr>span{flex:1;min-width:0}
.rr b{display:block;font-size:14.5px;font-weight:700;color:var(--text);margin-bottom:5px}
.rr b small{font-size:12.5px;font-weight:500;color:var(--muted);margin-left:5px}
.rr strong{font-size:18px;font-weight:800;color:var(--text);white-space:nowrap;text-align:right;min-width:74px}
.rr strong small{font-size:12px;color:var(--muted);font-weight:600}
.rr .vi{width:34px;height:34px;margin:0 2px}
.rr u,.ar u{display:flex;gap:2px;height:8px;text-decoration:none}
.rr em,.ar em{display:block;border-radius:2px;min-width:3px}
.rr em:last-child,.ar em:last-child{border-radius:2px 4px 4px 2px}
.cv{flex:none;width:17px;height:17px;color:var(--muted);margin-left:-6px;transition:transform .2s ease}
.cv.o{transform:rotate(90deg);color:var(--accent)}
.rr.sel{background:var(--accent-soft);border-radius:14px;box-shadow:0 0 0 1px var(--accent);padding:10px 8px 10px 4px;margin:0 -4px;border-color:transparent}
.sub{margin:0 0 10px;padding:6px 12px 2px;border-radius:14px;background:var(--card-2);border:1px solid var(--border)}
.more{display:block;width:100%;margin:2px 0 6px;padding:6px;border:0;background:none;text-align:center;font:inherit;font-size:13px;font-weight:700;color:var(--accent);cursor:pointer}
.ar{display:flex;align-items:center;gap:10px;padding:7px 0}
.ar b{width:66px;font-size:13.5px;font-weight:700;color:var(--text)}
.ar u{flex:1}
.ar strong{min-width:64px;text-align:right;font-size:15.5px;font-weight:800;color:var(--text)}
.ar small{font-size:12px;color:var(--muted);font-weight:600}
.pn{padding:16px 18px;border-radius:18px;background:var(--card-2);border:1px solid var(--border)}
.pn .ar{padding:9.5px 0}
.pn .ar+.ar{border-top:1px solid var(--border)}
.rw{display:grid;grid-template-columns:1fr 1fr;gap:30px}
.rw>div{min-width:0}
.em{padding:20px 12px;text-align:center;font-size:14px;line-height:1.5;color:var(--muted);font-weight:600}
.em b{display:block;margin-bottom:4px;font-size:16px;color:var(--text)}
.pok{flex:none;display:grid;place-items:center;width:28px;height:28px;border-radius:50%;background:var(--accent-soft);color:var(--accent)}
.pok svg{width:17px;height:17px}
.pad{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;height:48px;margin-top:12px;border-radius:14px;border:0;background:var(--accent);color:var(--on-accent);font:inherit;font-size:15.5px;font-weight:750;cursor:pointer}
.pad.o{background:transparent;border:1.5px solid var(--accent);color:var(--accent)}
.pad.x{height:42px;background:none;color:#c8402f;font-size:14.5px}
.pad:disabled{opacity:.45}
.qc{display:grid;gap:9px}
.qc>div{display:flex;flex-direction:column;min-width:0;padding:12px;border-radius:16px;background:var(--card-2);border:1px solid var(--border);cursor:pointer}
.qc u{display:flex;justify-content:space-between;align-items:center;text-decoration:none;margin-bottom:8px}
.qc u small{font-size:14px;font-weight:800;color:var(--text)}
.qc b{font-size:14.5px;line-height:1.25;color:var(--text);overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow-wrap:anywhere}
.qc>div>small{font-size:12.5px;color:var(--muted);font-weight:600}
.qc p{height:6px;margin:auto 0 0;border-radius:3px;background:var(--card);overflow:hidden;box-shadow:0 0 0 1px var(--border)}
.qc p em{display:block;height:100%;border-radius:3px}
.qc>div>small{margin-bottom:8px}
.mr{display:grid;grid-template-columns:minmax(0,1fr) repeat(7,27px);gap:4px;align-items:center;padding:8px 0}
.mr+.mr{border-top:1px solid var(--border)}
.mr>b{text-align:center;font-size:12.5px;color:var(--muted);padding:3px 0;border-radius:8px}
.mr>b.on{background:var(--accent);color:var(--on-accent)}
.mr>span{display:flex;align-items:center;gap:8px;min-width:0;font-size:12.5px;font-weight:700;color:var(--muted)}
.mr>span[role]{cursor:pointer}
.mr .vi{width:28px;height:28px;border-radius:9px}
.mr .vi svg{width:15px;height:15px}
.mr em{min-width:0;font-style:normal;color:var(--text);font-size:13px;line-height:1.2;overflow-wrap:anywhere}
.mr em small{display:block;font-size:11.5px;color:var(--muted);font-weight:600}
.mr>button{width:100%;height:34px;padding:0;border-radius:9px;border:1.5px solid var(--border);background:none;box-sizing:border-box;cursor:pointer}
.mr>button.y{background:var(--c);border-color:transparent}
.mr.mf{padding:8px 0 0}
.mr.mf>b{color:var(--text)}
.wide .mr{grid-template-columns:minmax(0,1fr) repeat(7,58px);gap:6px;padding:6px 0}
.wide .mr>button{height:32px}
.wide .mr em{font-size:14px}
.wide .mr em small{display:inline;margin-left:8px}
.sd{grid-template-columns:1fr 1.08fr;gap:20px;min-height:min(520px,64vh)}
.sd>div{display:flex;flex-direction:column}
.sd>div:first-child{justify-content:space-between;gap:14px}
.sd>div:first-child .vd{margin:auto!important}
.sd .pn{padding:16px 14px}
.sd .mx{flex:1;display:flex;flex-direction:column}
.sd .mr{flex:0 1 66px;grid-template-columns:minmax(0,1fr) repeat(7,38px);padding:5px 0}
.sd .mr.mh,.sd .mr.mf{flex:none}
.sd .pad{margin-top:auto}
.tp{display:grid;grid-template-columns:210px 1fr;gap:22px;align-items:center;margin-bottom:16px}
.fl{margin:14px 0 7px;font-size:13px;font-weight:700;color:var(--muted)}
.fl:first-child{margin-top:0}
.fk{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.fk button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:10px 4px;border-radius:14px;background:var(--card-2);border:1.5px solid var(--border);font:inherit;font-size:13px;font-weight:700;color:var(--text);cursor:pointer}
.fk button.on{border-color:var(--accent);background:var(--accent-soft);box-shadow:0 0 0 1.5px var(--accent)}
.fk .vi{width:32px;height:32px}
.fk button{position:relative}
.fc{position:absolute;top:6px;right:6px;display:grid;place-items:center;width:18px;height:18px;border-radius:50%;background:var(--accent);color:var(--on-accent)}
.fc svg{width:12px;height:12px}
.fl small{margin-left:4px;font-size:12px;font-weight:600;opacity:.85}
.fr{display:flex;align-items:center;justify-content:space-between;gap:10px;height:48px;padding:0 14px;border-radius:14px;background:var(--card-2);border:1px solid var(--border);font-size:15px;font-weight:700;color:var(--text)}
.fr+.fr{margin-top:8px}
.fr>span{flex:none;color:var(--muted);font-weight:600;font-size:14px}
.fr select{min-width:0;height:36px;max-width:100%;padding:0 4px;border:0;background:none;color:var(--text);font:inherit;font-size:16px;font-weight:700;text-align:right;text-align-last:right;-webkit-appearance:none;appearance:none;cursor:pointer}
.fr select:focus-visible{outline:2px solid var(--accent);border-radius:8px}
.fr p{display:flex;align-items:center;gap:6px;min-width:0;margin:0}
.fr p svg{flex:none;width:15px;height:15px;color:var(--muted)}
.fr p select.sh{width:52px;height:34px;border-radius:10px;background:var(--card);border:1px solid var(--border);text-align:center;text-align-last:center}
.stp{display:flex;align-items:center;gap:8px}
.stp button{display:grid;place-items:center;width:34px;height:34px;padding:0;border-radius:10px;background:var(--card);border:1px solid var(--border);font:inherit;font-size:19px;color:var(--accent);cursor:pointer}
.stp button.nm{width:auto;min-width:42px;padding:0 6px;border:0;background:none;color:var(--text);font-size:16px;font-weight:800}
.fi{display:block;width:100%;height:50px;padding:0 14px;border-radius:14px;border:1px solid var(--border);background:var(--card-2);color:var(--text);font:inherit;font-size:16px;font-weight:650;outline:none}
.fi:focus{border-color:var(--accent)}
.fn{padding:13px 14px;border-radius:14px;background:var(--card-2);border:1px solid var(--border);font-size:13.5px;line-height:1.45;color:var(--text-2);font-weight:600}
.fb{display:flex;flex-direction:column;min-height:160px}
.fb>.fn{display:flex;align-items:center;flex:1 0 auto}
.fb>.fn.c{justify-content:center;text-align:center}
.fb>.fi{flex:none}
.fb>.fi+.fn{margin-top:8px}
.fz{display:flex;align-items:center;justify-content:center;flex:1 0 auto;min-height:42px;margin-top:8px;text-align:center;font-size:13px;line-height:1.35;font-weight:600;color:var(--muted)}
.fz.d{height:42px;margin-top:10px}
.fd{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;margin-top:10px}
.fd button{height:42px;padding:0;border-radius:12px;background:var(--card-2);border:1px solid var(--border);font:inherit;font-size:13px;font-weight:750;line-height:1.15;color:var(--muted);cursor:pointer}
.fd button.on{background:var(--accent);color:var(--on-accent);border-color:transparent}
.fd button small{display:block;font-size:11px;font-weight:650}
.fw .vseg{margin-bottom:0}
.fw .fl:first-child{margin-top:14px}
.fg .fw .fl:first-child{margin-top:0}
.sm{padding:12px 14px;border-radius:14px;background:var(--accent-soft);border:1px solid color-mix(in srgb,var(--accent) 35%,transparent)}
.fe .sm{display:flex;flex-direction:column;justify-content:center;min-height:104px;box-sizing:border-box}
.sm.m b{font-size:14px;line-height:1.25}
.sm b{display:block;margin:2px 0;font-size:15px;color:var(--text)}
.sm small{font-size:12.5px;color:var(--muted);font-weight:600}
.fg{gap:20px 24px}
.fg .fk{height:calc(100% - 26px)}
.fe{align-self:end}`.replace(/([^{}]+)\{/g, (m, s) => s.split(",").map((x) => "#vqSheet " + x.trim()).join(",") + "{") +
    `#vqSheet{--c0:#12876a;--c1:#b9831c;--c2:#3f78cf;--c3:#cf4f6c;--c4:#7b8a84}:root[data-theme="dark"] #vqSheet{--c0:#2f9f7c;--c1:#c98f2e;--c2:#5b8fe0;--c3:#d9657f}html.glass #vqSheet{background:#fbf9f4;-webkit-backdrop-filter:none;backdrop-filter:none}html.glass[data-theme="dark"] #vqSheet{background:#121b18}
@supports ((backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px))){
html.glass #vqSheet.shf{--rk:rgba(255,255,255,.55);--muted:#3b4944;--text:#101a17;--border:rgba(20,40,34,.16);background:linear-gradient(180deg,rgba(255,255,255,.54),rgba(251,249,244,.46));-webkit-backdrop-filter:blur(32px) saturate(1.6);backdrop-filter:blur(32px) saturate(1.6);border-top:1px solid rgba(255,255,255,.8);box-shadow:inset 0 1px 0 rgba(255,255,255,.6),0 -12px 40px rgba(0,0,0,.18)}
html.glass[data-theme="dark"] #vqSheet.shf{--rk:rgba(255,255,255,.13);--muted:#c6d2cd;--text:#f4f8f6;--border:rgba(255,255,255,.16);background:linear-gradient(180deg,rgba(30,50,44,.47),rgba(10,20,17,.42));border-top-color:rgba(255,255,255,.24);box-shadow:inset 0 1px 0 rgba(255,255,255,.14),0 -12px 40px rgba(0,0,0,.4)}
html.glass #vqSheet.shf .vseg,html.glass #vqSheet.shf .pn,html.glass #vqSheet.shf .sub{background:rgba(255,255,255,.3);border-color:rgba(255,255,255,.45)}
html.glass[data-theme="dark"] #vqSheet.shf .vseg,html.glass[data-theme="dark"] #vqSheet.shf .pn,html.glass[data-theme="dark"] #vqSheet.shf .sub{background:rgba(255,255,255,.08);border-color:rgba(255,255,255,.14)}
html.glass #vqSheet.shf .qc>div,html.glass #vqSheet.shf .fk button:not(.on),html.glass #vqSheet.shf .fr,html.glass #vqSheet.shf .fn,html.glass #vqSheet.shf .fi,html.glass #vqSheet.shf .fd button:not(.on){background:rgba(255,255,255,.3);border-color:rgba(255,255,255,.45)}
html.glass[data-theme="dark"] #vqSheet.shf .qc>div,html.glass[data-theme="dark"] #vqSheet.shf .fk button:not(.on),html.glass[data-theme="dark"] #vqSheet.shf .fr,html.glass[data-theme="dark"] #vqSheet.shf .fn,html.glass[data-theme="dark"] #vqSheet.shf .fi,html.glass[data-theme="dark"] #vqSheet.shf .fd button:not(.on){background:rgba(255,255,255,.08);border-color:rgba(255,255,255,.14)}
html.glass #vqSheet.shf .mr>button[data-tg]:not(.y){background:rgba(255,255,255,.28);border-color:rgba(20,40,34,.2)}
html.glass[data-theme="dark"] #vqSheet.shf .mr>button[data-tg]:not(.y){background:rgba(255,255,255,.05);border-color:rgba(255,255,255,.2)}
html.glass #vqSheet.shf .qc p{background:rgba(255,255,255,.5)}
html.glass[data-theme="dark"] #vqSheet.shf .qc p{background:rgba(0,0,0,.25)}
html.glass #vqSheet.shf:not(.ed) #vqEdit{background:rgba(255,255,255,.4)}
html.glass[data-theme="dark"] #vqSheet.shf:not(.ed) #vqEdit{background:rgba(255,255,255,.1)}
html.glass #vqSheet.shf .fi:focus{border-color:var(--accent)}
html.glass #vqSheet.shf .fi::placeholder{color:var(--muted);opacity:.85}
html.glass body.vq-shf .sheet-backdrop{-webkit-backdrop-filter:none;backdrop-filter:none;background:rgba(0,0,0,.22)}}
:root[data-theme="dark"] #vqSheet .pad.x{color:#ff8a7a}#vqSheet [role=button],#vqSheet button{-webkit-tap-highlight-color:transparent}#vqSheet :focus-visible{outline:2px solid var(--accent);outline-offset:2px}
body.vq-open #vqSheet{visibility:visible;transition-delay:0s;transform:translateY(0)}body.vq-open .sheet-backdrop{opacity:1;pointer-events:auto}body.vq-open{overflow:hidden}
@media(min-width:960px){#vqSheet{max-width:860px}#vqSheet.reja{max-width:1040px}}
@media(max-width:380px){#vqSheet .mr{grid-template-columns:minmax(0,1fr) repeat(7,24px);gap:3px}#vqSheet .mr>button{height:32px}#vqSheet .mr>span{gap:6px}#vqSheet .mr em{font-size:12.5px}}
#vqEdit{margin-left:auto;margin-right:10px;height:34px;padding:0 14px;border:0;border-radius:17px;background:var(--card-2);color:var(--accent);font:inherit;font-size:14px;font-weight:750;cursor:pointer}#vqEdit[hidden]{display:none}#vqSheet.ed #vqEdit{background:var(--accent);color:var(--on-accent)}
#vqSheet .mn{position:relative;display:grid;place-items:center;width:28px;height:28px;padding:0;border:0;border-radius:50%;background:#d9503f;color:#fff;cursor:pointer}#vqSheet .mn::after{content:"";position:absolute;inset:-9px}#vqSheet .mn svg{width:15px;height:15px}#vqSheet .mn:active{transform:scale(.92)}
#vqSheet .qc .mn{position:absolute;top:-8px;right:-6px;box-shadow:0 0 0 3px #fbf9f4}:root[data-theme="dark"] #vqSheet .qc .mn{box-shadow:0 0 0 3px #121b18}#vqSheet.ed .qc>div{position:relative}#vqSheet.ed .qc u>:last-child{visibility:hidden}#vqSheet .tp .qc{padding-top:10px}
#vqSheet.ed .mr:not(.mh):not(.mf){grid-template-columns:24px minmax(0,1fr) repeat(7,24px);gap:3px}#vqSheet.ed .mr.mh,#vqSheet.ed .mr.mf{grid-template-columns:minmax(0,1fr) repeat(7,24px);gap:3px}#vqSheet.ed .mr>.mn{width:24px;height:24px;border:0;border-radius:50%;background:#d9503f}#vqSheet.ed .mr>.mn::after{inset:-14px -5px}#vqSheet.ed .mr>span{padding-left:3px}#vqSheet.ed .mr.mh>span,#vqSheet.ed .mr.mf>span{padding-left:0}
#vqSheet.ed .wide .mr:not(.mh):not(.mf){grid-template-columns:28px minmax(0,1fr) repeat(7,58px);gap:6px}#vqSheet.ed .wide .mr.mh,#vqSheet.ed .wide .mr.mf{grid-template-columns:minmax(0,1fr) repeat(7,58px);gap:6px}#vqSheet.ed .sd .mr:not(.mh):not(.mf){grid-template-columns:24px minmax(0,1fr) repeat(7,34px);gap:4px}#vqSheet.ed .sd .mr.mh,#vqSheet.ed .sd .mr.mf{grid-template-columns:minmax(0,1fr) repeat(7,34px);gap:4px}
@media(max-width:380px){#vqSheet.ed .mr .vi{display:none}}
.vq-un{position:fixed;z-index:400;left:16px;right:16px;bottom:calc(18px + env(safe-area-inset-bottom,0px));max-width:430px;margin:0 auto;display:flex;align-items:center;gap:10px;min-height:54px;padding:6px 8px 6px 18px;box-sizing:border-box;border-radius:17px;background:#22302b;border:1px solid rgba(255,255,255,.14);box-shadow:0 14px 34px rgba(0,0,0,.4);color:#e9efec;font-size:15px;font-weight:700;animation:vqun .22s ease}.vq-un span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.vq-un button{flex:none;height:40px;padding:0 14px;border:0;border-radius:12px;background:rgba(92,202,165,.18);color:#6fd8b5;font:inherit;cursor:pointer}@keyframes vqun{from{opacity:0;transform:translateY(14px)}}
.stat.tapq,#weekChart.tapq{cursor:pointer;-webkit-tap-highlight-color:transparent}#weekChart.tapq:active{opacity:.7}
.stat.tapq{position:relative;transition:transform .16s ease}.stat.tapq:active{transform:scale(.965)}.stat>.sgo{--q:var(--gold);position:absolute;top:6px;right:6px;display:block;width:18px;height:18px;padding:3.5px;box-sizing:border-box;border-radius:50%;color:#fff;background:linear-gradient(145deg,color-mix(in srgb,var(--q) 88%,#fff),var(--q));box-shadow:0 2px 6px color-mix(in srgb,var(--q) 40%,transparent);pointer-events:none}.stat:last-child>.sgo{--q:var(--accent)}.stat>.sgo svg{display:block;width:100%;height:100%;transition:transform .16s ease}.stat.tapq:active>.sgo svg{transform:translateX(1.5px)}@media(max-width:380px){.stat>.sgo{top:5px;right:5px;width:16px;height:16px;padding:3px}}@media(prefers-reduced-motion:reduce){.stat.tapq,.stat>.sgo svg{transition:none}}
.stat.tapq:focus-visible,#weekChart.tapq:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
#rejaBtn{padding:0}#rejaBtn svg{width:32px;height:32px}`;
  const st = D.createElement("style"); st.textContent = CSS; D.head.appendChild(st);
  const el = D.createElement("div"); el.className = "sheet"; el.id = "vqSheet"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-labelledby", "vqTitle");
  el.innerHTML = `<div class="sheet-head"><div class="sheet-handle"></div><div class="sheet-title-row"><span class="sheet-title" id="vqTitle"></span><button id="vqEdit" type="button" hidden></button><button class="sheet-close" type="button" aria-label="Yopish">${sv('<path d="M6 6l12 12M18 6L6 18"/>', 2.4)}</button></div></div><div class="sheet-body"></div>`;
  D.body.appendChild(el); const body = el.querySelector(".sheet-body"), head = el.querySelector(".sheet-head");

  let open = null, tab = 0, sel = null, su = null, full = false, rt = 0, F = null, back = null, ed = false; // ed — reja tahrirlanmoqda (qizil belgilar ko‘rinadi)
  const big = () => innerWidth >= 700, side = () => innerWidth >= 960;
  function show(m) {
    flush(); if (B.classList.contains("sheet-open") && typeof closeSheet === "function") closeSheet(); back = B.classList.contains("vq-open") ? back : D.activeElement;
    open = m; const shf = !matchMedia("(prefers-reduced-transparency: reduce)").matches; el.classList.toggle("shf", shf); B.classList.toggle("vq-shf", shf); el.style.transform = ""; el.classList.toggle("reja", m === "reja" || m === "forma"); render(); B.classList.add("vq-open"); body.scrollTop = 0;
  }
  function hide() { if (!open) return; open = null; F = null; ed = false; el.style.transform = ""; B.classList.remove("vq-open"); setTimeout(() => { if (!open) B.classList.remove("vq-shf"); }, 300); if (D.activeElement && el.contains(D.activeElement)) D.activeElement.blur(); if (back && back.focus && back !== B) back.focus({ preventScroll: true }); back = null; }
  const leave = () => { if (open === "forma" && plan().t.length) show("reja"); else hide(); };
  const seg = (a, i, k) => `<div class="vseg" role="tablist">${a.map((x, j) => `<button type="button" role="tab" aria-selected="${j === i}" class="${j === i ? "on" : ""}" data-${k}="${j}">${x}</button>`).join("")}</div>`;
  const per = () => [1, 7, 30][tab];
  // «Kun», «Hafta», «Oy» bir xil balandlikda tursin: uchalasi o'lchanadi, eng balandi olinadi (ekranga sig'adigan chegarada); ortgan joyni halqa va qatorlar egallaydi
  function same() {
    // boshqa bo'limlar ochilmagan holatida (sura yoyilmagan) o'lchanadi — ularga o'tilganda ham shunday chiqadi
    const t0 = tab, su0 = su, full0 = full, put = (t) => { tab = t; su = t === t0 ? su0 : null; full = t === t0 && full0; body.innerHTML = `<div class="vw">${open === "vaqt" ? vVaqt() : vTakror()}</div>`; return body.getBoundingClientRect().height; };
    const hs = [0, 1, 2].map(put), h = Math.max(...hs); put(t0);
    const w = body.firstElementChild, c = getComputedStyle(body), x = h - hs[t0];
    if (x > 0) { w.style.setProperty("--x", x + "px"); w.style.minHeight = h - parseFloat(c.paddingTop) - parseFloat(c.paddingBottom) + "px"; }
  }
  // «Kunlik reja»: Bugun va Hafta rejasi, oddiy va «Tahrirlash» holatida — bitta balandlik
  function sameReja() {
    const t0 = rt, e0 = ed, one = big() || !plan().t.length, put = (t, e) => { rt = t; ed = e; el.classList.toggle("ed", e); body.innerHTML = `<div class="vw">${vReja()}</div>`; return body.getBoundingClientRect().height; };
    const hs = []; for (const t of one ? [t0] : [0, 1]) for (const e of [false, true]) hs.push(put(t, e));
    const h = Math.max(...hs), x = h - put(t0, e0), c = getComputedStyle(body);
    if (x > 0) body.firstElementChild.style.minHeight = h - parseFloat(c.paddingTop) - parseFloat(c.paddingBottom) + "px";
  }
  function render() { const y = body.scrollTop; $("vqTitle").textContent = { vaqt: "Mashg‘ulot vaqti", takror: "Takrorlash", reja: "Kunlik reja", forma: F && F.id ? "Vazifani o‘zgartirish" : "Yangi vazifa" }[open]; if (open === "vaqt" || open === "takror") same(); else if (open === "reja") sameReja(); else body.innerHTML = vForma();
    const eb = $("vqEdit"); if (!plan().t.length) ed = false; el.classList.toggle("ed", ed && open === "reja"); eb.hidden = open !== "reja" || !body.querySelector("[data-go],[data-ed]"); eb.textContent = ed ? "Tayyor" : "Tahrirlash"; eb.setAttribute("aria-pressed", ed); body.scrollTop = y; }
  function live() { const a = D.activeElement; if (a && el.contains(a) && a.matches("input,select")) return; flush(); render(); }

  // ---------- Mashg‘ulot vaqti ----------
  const rows = (m, c) => `<div class="rs ${c || ""}">${m.map((x, i) => `<div class="vr">${ic(i)}<span>${N[i]}<small>${NS[i]}</small></span><strong>${f(x)}</strong></div>`).join("")}</div>`;
  function donut(m) {
    const R = 70, L = 2 * Math.PI * R, t = sum(m), k = m.filter(Boolean).length, g = k > 1 ? 3 : 0; let a = 0;
    const s = t ? m.map((x, i) => { const l = x / t * L, r = x ? `<circle cx="90" cy="90" r="${R}" fill="none" stroke="var(--c${i})" stroke-width="20" stroke-dasharray="${Math.max(1.5, l - g)} ${L}" stroke-dashoffset="${-a}" transform="rotate(-90 90 90)"/>` : ""; a += l; return r; }).join("") : `<circle cx="90" cy="90" r="${R}" fill="none" stroke="var(--border)" stroke-width="20"/>`;
    const h = Math.floor(t / 60), q = t % 60;
    return `<div class="vd"><svg viewBox="0 0 180 180" aria-hidden="true">${s}</svg><div><small>Bugun jami</small>${h ? `<strong>${h} soat</strong>` : ""}${q || !h ? `<strong>${q} daq</strong>` : ""}</div></div>`;
  }
  function bars(n, o) {
    const ds = Array.from({ length: n }, (_, i) => day(i - n + 1)), v = ds.map((d) => mins(secs(key(d), o))), mx0 = Math.max(10, ...v.map(sum)), stp = [5, 10, 15, 30, 60, 120, 180, 240, 360, 480].find((s) => mx0 <= s * 3) || 480, mx = Math.ceil(mx0 / stp) * stp, H = 150, cur = sel || dk(0);
    const ln = []; for (let s = stp; s <= mx; s += stp) ln.push(`<span style="bottom:${s / mx * H}px"><small>${s % 60 ? s < 60 ? s + " daq" : f(s).replace(" soat ", ":").replace(" daq", "") : s / 60 + " soat"}</small></span>`);
    return `<div class="vb${n > 7 ? " oy" : ""}" style="grid-template-columns:repeat(${n},minmax(0,1fr))"><div class="vy">${ln.join("")}</div>${ds.map((d, i) => { const k = key(d), t = sum(v[i]), on_ = k === cur; return `<div class="vc${on_ ? " on" : ""}" role="button" tabindex="${n > 7 ? -1 : 0}" data-day="${k}" title="${fmtD(d)}: ${f(t)}" aria-label="${fmtD(d)}, ${WL[wdi(d)]}: ${f(t)}"><div>${v[i].map((m, j) => m ? `<em style="height:${Math.max(2, m / mx * H - 2)}px;background:var(--c${j})"></em>` : "").reverse().join("")}</div><small>${n > 7 ? (on_ || (n - 1 - i) % 5 === 0 && Math.abs(i - ds.findIndex((x) => key(x) === cur)) > 1 ? d.getDate() : "&nbsp;") : WD[wdi(d)]}</small></div>`; }).join("")}</div>`;
  }
  function vVaqt() {
    const o = get(VK), t = mins(secs(dk(0), o)), s = seg(["Kun", "Hafta", "Oy"], tab, "tab");
    // izoh uchala oynada birga chiqadi va birga yo'qoladi (30 kundan keyin) — oynadan oynaga o'tganda qatorlar sakramasin
    const from = o.m && o.m > dk(-29) ? `<p class="nt">Yodlash, ovozli o‘qish va zikr vaqti ${fmtD(parse(o.m))}dan hisoblanadi. Undan oldingi kunlarda faqat tinglash bor.</p>` : "";
    if (!tab && !big()) return s + donut(t) + rows(t, "cmp") + from;
    const n = tab === 2 ? 30 : 7, all = Array.from({ length: n }, (_, i) => mins(secs(dk(-i), o))), tot = sum(all.map(sum));
    if (!tab) return s + `<div class="vg"><div>${donut(t)}</div><div>${rows(t)}</div></div><div class="vsub"><span>Oxirgi 7 kun</span><strong>${f(tot)}</strong></div>` + bars(7, o) + from;
    const k = sel || dk(0), d = parse(k), m = mins(secs(k, o));
    return s + `<div class="vh"><strong>${f(tot)}</strong><small>oxirgi ${n} kunda · kuniga o‘rtacha ${f(Math.round(tot / n))}</small></div>` + bars(n, o) + `<div class="vsub"><span>${k === dk(0) ? "Bugun" : k === dk(-1) ? "Kecha" : `${fmtD(d)}, ${WL[wdi(d)]}`}</span><strong>${f(sum(m))}</strong></div>` + rows(m, big() ? "" : "cmp") + from;
  }

  // ---------- Takrorlash ----------
  const k3 = (a) => `<div class="vl">${RN.map((n, i) => `<span><em style="background:var(--c${i})"></em>${n} <b>${a[i]}</b></span>`).join("")}</div>`, bar = (a, mx, c) => `<u>${a.map((m, i) => m ? `<em style="width:${m / mx * 100}%;background:var(--c${c === undefined ? i : c})"></em>` : "").join("")}</u>`;
  const ttl = (a, n, k) => `<div class="ht"><b>${a}</b><strong>${n}<small> marta</small></strong></div>${k || ""}`, ay = (x, mx) => `<div class="ar"><b>${x[0]}-oyat</b>${bar(x[1], mx)}<strong>${sum(x[1])}<small> marta</small></strong></div>`;
  function dueStrip() {
    const d = dues(); if (!d.length) return `<div class="rd"><span><b>Bugun eslab ko‘riladigan oyat yo‘q</b><small>«Yodladim» deb belgilangan oyatlar vaqti kelganda shu yerda chiqadi</small></span></div>`;
    const [s, n] = d[0], r = sum(d.slice(1).map((x) => x[1]));
    return `<div class="rd"><span><b>Bugun eslab ko‘rish kerak</b><small>${s === SURAH ? "" : SN(s) + " · "}${n} ta oyat · taxminan ${Math.ceil(n * 0.6)} daqiqa${r ? `<br>boshqa suralarda yana ${r} ta oyat` : ""}</small></span><button type="button" data-due="${s}">${PL}Boshlash</button></div>`;
  }
  function vTakror() {
    const n = per(), c = counts(n), mx = Math.max(1, ...c.s.map((x) => x.n), ...c.z.map((x) => x[1])), w = big(), f0 = get(TK).f, s = seg(["Kun", "Hafta", "Oy"], tab, "tab") + dueStrip();
    if (w && !c.s.some((x) => x.su === su)) su = c.s.length ? c.s[0].su : null;
    const list = (x) => { const m = Math.max(...x.ay.map((q) => sum(q[1]))), lim = w ? 12 : 6, a = full || x.ay.length <= lim + 1 ? x.ay : x.ay.slice(0, lim); return a.map((q) => ay(q, m)).join("") + (a.length < x.ay.length ? `<button class="more" type="button" data-more="1">yana ${x.ay.length - a.length} ta oyat</button>` : ""); };
    const sur = c.s.map((x) => { const o = su === x.su; return `<div class="rr${o && w ? " sel" : ""}" role="button" tabindex="0" aria-expanded="${o}" data-su="${x.su}"><i class="rn${x.su > 99 ? " n3" : ""}">${x.su}</i><span><b>${SN(x.su)} <small>${x.ay.length} ta oyat</small></b>${bar(x.t, mx)}</span><strong>${x.n}<small> marta</small></strong>${sv('<path d="M9 6l6 6-6 6"/>', 2.4, ` class="cv${o && !w ? " o" : ""}"`)}</div>${o && !w ? `<div class="sub">${list(x)}</div>` : ""}`; }).join("") || `<div class="em"><b>${n > 1 ? "Hali takrorlanmagan" : "Bugun hali takrorlanmagan"}</b>Oyatni oxirigacha eshiting, yoddan ayting yoki ovozli o‘qing — shu yerda sanaladi.</div>`;
    const q = ttl("Qur’on", sum(c.t), k3(c.t)) + `<div class="${c.s.length ? "" : "vfill"}">${sur}</div>` + (f0 && f0 > dk(-29) ? `<p class="nt">Oyatlar hisobi ${fmtD(parse(f0))}dan yuritiladi.</p>` : "");
    const z = ttl("Zikr", sum(c.z.map((x) => x[1]))) + (c.z.length ? `<div>${c.z.map((x) => `<div class="rr">${ic(3)}<span><b>${esc(zName(x[0]))}</b>${bar([x[1]], mx, 3)}</span><strong>${x[1]}<small> marta</small></strong></div>`).join("")}</div>` : `<div class="em${c.s.length ? " vfill" : ""}" style="padding:10px">${n > 1 ? "Zikr aytilmagan" : "Bugun hali zikr aytilmagan"}</div>`);
    const x = c.s.find((y) => y.su === su);
    return w && x ? s + `<div class="rw"><div>${q}<div style="height:18px"></div>${z}</div><div><div class="pn">${ttl(SN(x.su) + " surasi", x.n, k3(x.t))}${list(x)}</div></div></div>` : s + q + `<div style="height:14px"></div>` + z;
  }

  // ---------- Kunlik reja ----------
  const ring2 = (z, d, n) => `<div class="vd" style="width:${z}px;margin:0 auto"><svg viewBox="0 0 180 180" aria-hidden="true"><circle cx="90" cy="90" r="74" fill="none" stroke="var(--rk,var(--card-2))" stroke-width="17"/>${d ? `<circle cx="90" cy="90" r="74" fill="none" stroke="var(--accent)" stroke-width="17" stroke-linecap="round" stroke-dasharray="${d / n * 464.96} 999" transform="rotate(-90 90 90)"/>` : ""}</svg><div><strong style="font-size:${z / 5}px">${d} / ${n}</strong><small>${d === n ? z < 180 ? "hammasi<br>bajarildi" : "hammasi bajarildi" : `${n - d} tasi qoldi`}</small></div></div>`;
  const rm = (t) => ed ? `<button class="mn" type="button" data-rm="${t.id}" aria-label="${esc(title(t))} — o‘chirish">${sv('<path d="M5 12h14"/>', 3.4)}</button>` : "";
  const cards = (L, c) => `<div class="qc" style="grid-template-columns:repeat(${c},minmax(0,1fr))">${L.map(([t, p]) => `<div role="button" tabindex="0" data-${ed ? "ed" : "go"}="${t.id}">${rm(t)}<u>${tic(t.k)}${p.d ? ok : `<small>${p.x}</small>`}</u><b>${esc(title(t))}</b><small>${t.k === "r" ? (p.d && p.x === "0/0" ? "bugun yo‘q" : p.x.split("/")[1] + " ta oyat") : KN[t.k]}</small><p><em style="width:${p.p * 100}%;background:var(--c${CI[t.k]})"></em></p></div>`).join("")}</div>`;
  function table() {
    const mo = day(-wdi(new Date())), ds = WD.map((_, i) => { const d = new Date(mo); d.setDate(d.getDate() + i); return d; }), tw = wdi(new Date()), L = plan().t.filter((t) => !t.o || !t.o.length || t.o.some((x) => x >= key(mo)));
    return `<div class="mx"><div class="mr mh"><span></span>${WD.map((d, i) => `<b class="${i === tw ? "on" : ""}">${d}</b>`).join("")}</div>${L.map((t) => { const nx = t.o && t.o.length && t.o.every((x) => x > key(ds[6])) ? ` · ${fmtD(parse(t.o[0]))}` : ""; return `<div class="mr">${rm(t)}<span role="button" tabindex="0" data-ed="${t.id}" aria-label="${esc(title(t))} — o‘zgartirish">${tic(t.k)}<em>${esc(title(t))}<small>${brief(t)}${nx}</small></em></span>${ds.map((d, i) => `<button type="button" class="${on(t, d) ? "y" : ""}" style="--c:var(--c${CI[t.k]})" data-tg="${t.id}" data-i="${i}" aria-pressed="${on(t, d)}" aria-label="${WL[i]}"></button>`).join("")}</div>`; }).join("")}<div class="mr mf"><span>Jami vazifa</span>${ds.map((d) => `<b>${L.filter((t) => on(t, d)).length}</b>`).join("")}</div></div>`;
  }
  const addB = (c = "o") => `<button class="pad ${c}" type="button" data-add="1">＋ Vazifa qo‘shish</button>`, hint = "katakni bosing — o‘sha kunga qo‘shiladi; nomini bosing — o‘zgartirish", edTip = "qizil belgi — o‘chirish; nomini bosing — o‘zgartirish";
  function vReja() {
    const L = today(ctx()), d = L.filter((x) => x[1].d).length, any = plan().t.length, none = `<div class="em"><b>${any ? "Bugunga vazifa yo‘q" : "Hali reja tuzilmagan"}</b>${any ? "Hafta rejasida bugungi katakni bosing yoki yangi vazifa qo‘shing." : "Har kun yoki hafta kunlari uchun vazifa qo‘shing — bajarilgani o‘zi belgilanadi."}</div>`, tip = `<p class="nt" style="text-align:center">${ed ? "qizil belgi — o‘chirish; vazifani bosing — o‘zgartirish" : "vazifani bosing — darrov boshlanadi"}</p>`;
    const ht = `<div class="ht c"><b>Hafta rejasi</b><small>${ed ? edTip : hint}</small></div>`;
    if (!any) return none + addB("");
    if (side()) return `<div class="rw sd"><div>${L.length ? ring2(L.length > 6 ? 150 : L.length > 4 ? 220 : 240, d, L.length) + cards(L, 2) : none}</div><div class="pn">${ht}${table()}${addB()}</div></div>`;
    if (big()) return (L.length ? `<div class="tp">${ring2(200, d, L.length)}${cards(L, L.length < 3 ? 2 : 3)}</div>` : none) + `<div class="pn wide">${ht}${table()}${addB()}</div>`;
    return seg(["Bugun", "Hafta rejasi"], rt, "rt") + (rt ? ht + table() + addB() : L.length ? `<div class="rg">${ring2(150, d, L.length)}</div>${cards(L, 2)}${tip}` : none + addB());
  }

  // ---------- Vazifa qo‘shish / o‘zgartirish ----------
  const KS = [["t", "Tinglash"], ["y", "Yodlash"], ["o", "Ovozli o‘qish"], ["z", "Zikr"], ["r", "Takrorlash"], ["x", "O‘zim yozaman"]], N0 = { t: 3, y: 2, o: 1, z: 33, r: 1, x: 1 }, ZS = [1, 3, 7, 10, 11, 33, 50, 66, 99, 100, 200, 300, 500, 1000];
  function form(t) { // t — o‘zgartirilayotgan vazifa
    let a = 1, b = Math.min(10, TOTAL_VERSES); F = t ? { a: 1, b: 1, su: SURAH, z: "b0", x: "", ...t, n: t.n || N0[t.k], when: t.o ? 2 : t.w.length === 7 ? 0 : 1, w: t.w ? t.w.slice() : [], o1: t.o && t.o[t.o.length - 1] >= dk(0) ? t.o[t.o.length - 1] : dk(0) } : { k: "", su: SURAH, a, b, n: 1, z: "b0", x: "", when: 0, w: [wdi(new Date())], o1: dk(0) };
    F.ks = t ? [t.k] : []; F.dr = {};
    unOff(); show("forma");
  }
  // Yangi vazifada bir nechta tur birga tanlanadi: F.ks — tanlanganlari, F.k — sozlamasi ko'rinib turgani, F.dr — qolganlarining sozlamasi
  const DF = ["su", "a", "b", "n", "z", "x", "when", "w", "o1"], keep = () => { if (F.k) F.dr[F.k] = Object.fromEntries(DF.map((i) => [i, F[i]])); };
  const pick = (k) => { keep(); F.k = k; if (k) Object.assign(F, F.dr[k] || { n: k === "y" ? Math.min(N0.y, SL(F.su)) : N0[k] }); };
  const part = (k) => k === F.k ? F : { ...F, ...F.dr[k], k }, bad = (k) => { const f = part(k); return k === "x" && !f.x.trim() || f.when === 1 && !f.w.length; }; // nomi yozilmagan yoki kuni tanlanmagan
  function flip(k) { if (F.id) { if (k !== F.k) { F.ks = [k]; pick(k); } return; } if (k === F.k) { F.ks = F.ks.filter((x) => x !== k); pick(F.ks[F.ks.length - 1] || ""); } else { if (!F.ks.includes(k)) F.ks.push(k); pick(k); } } // yangi katak — qo'shiladi va sozlamasi ochiladi; belgilangani — sozlamasi qayta ochiladi; ochiq turgani — olinadi
  const whenTx = () => new Set(F.ks.map((k) => { const f = part(k); return f.when + "/" + (f.when === 1 ? f.w.slice().sort() : f.when ? f.o1 : ""); })).size > 1 ? "har biri o‘z kunida" : F.when === 0 ? "har kuni" : F.when === 1 ? F.w.slice().sort().map((i) => WL[i]).join(", ") || "kun tanlanmagan" : `${fmtD(parse(F.o1))}, ${WL[wdi(parse(F.o1))]}`;
  const say = (F) => F.k === "t" ? `${place(F)} tinglash, ${F.n} marta` : F.k === "o" ? `${place(F)} ovozli o‘qish, ${F.n} marta` : F.k === "y" ? `${SN(F.su)} surasidan yangi ${F.n} ta oyat yodlash` : F.k === "z" ? `${zName(F.z)}, ${F.n} marta` : F.k === "r" ? "Bugungi takrorlash" : (F.x || "").trim() || "Vazifa nomi yozilmagan", sayTx = () => F.ks.length > 1 ? KS.filter(([k]) => F.ks.includes(k)).map(([, n], i) => i ? n.toLowerCase() : n).join(", ") : F.k ? say(F) : "Vazifa tanlanmagan";
  const good = () => F.ks.length && !bad(F.k);
  function vForma() {
    const cvr = sv('<path d="M9 6l6 6-6 6"/>', 2.4), step = (t) => `<div class="fr"><span>${t}</span><div class="stp"><button type="button" data-n="-" aria-label="Kamaytirish">−</button><button class="nm" type="button" data-n="=" aria-label="Sonini yozish">${F.n}</button><button type="button" data-n="+" aria-label="Ko‘paytirish">+</button></div></div>`, num = (k, v, lo) => `<select class="sh" data-s="${k}" aria-label="${k === "a" ? "Qaysi oyatdan" : "Qaysi oyatgacha"}">${Array.from({ length: SL(F.su) - lo + 1 }, (_, i) => `<option${i + lo === v ? " selected" : ""}>${i + lo}</option>`).join("")}</select>`;
    const sura = `<div class="fr"><span>Sura</span><p><select data-s="su" aria-label="Sura">${SURAHS.map((s, i) => `<option value="${i + 1}"${i + 1 === F.su ? " selected" : ""}>${i + 1}. ${s[0]}</option>`).join("")}</select>${cvr}</p></div>`;
    const many = F.ks.length > 1, lab = (t) => `<div class="fl">${many ? `${KS.find(([k]) => k === F.k)[1]}: ${t.toLowerCase()}` : t}</div>`, kind = `<div class="fl">Nima qilasiz?${F.id ? "" : " <small>bir nechtasini tanlash mumkin</small>"}</div><div class="fk">${KS.map(([k, n]) => `<button type="button" class="${k === F.k ? "on" : ""}" aria-pressed="${F.ks.includes(k)}"${k === F.k ? ' aria-current="true"' : ""} data-k="${k}">${!F.id && F.ks.includes(k) ? `<i class="fc">${sv('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 3.4)}</i>` : ""}${tic(k)}${n}</button>`).join("")}</div>`;
    
    const what = !F.k ? `${lab("Sozlamasi")}<div class="fb"><div class="fn c">Yuqoridan bitta yoki bir nechta vazifani tanlang</div></div>` : F.k === "t" || F.k === "o" ? `${lab("Qaysi joyini?")}<div class="fb">${sura}<div class="fr"><span>Oyatlar</span><p>${num("a", F.a, 1)}–${num("b", F.b, F.a)}</p></div>${step("Necha marta")}</div>` : F.k === "y" ? `${lab("Qaysi suradan?")}<div class="fb">${sura}${step("Nechta yangi oyat")}<div class="fz">Birinchi yodlanmagan oyatdan boshlanadi</div></div>` :
      F.k === "z" ? `${lab("Qaysi zikr?")}<div class="fb"><div class="fr"><span>Zikr</span><p><select data-s="z" aria-label="Zikr">${zikrs().map(([k, n]) => `<option value="${esc(k)}"${k === F.z ? " selected" : ""}>${esc(n)}</option>`).join("")}</select>${cvr}</p></div>${step("Necha marta")}<div class="fz">Tasbehda sanaganingiz o‘zi hisoblanadi</div></div>` : F.k === "r" ? `${lab("Nimani?")}<div class="fb"><div class="fn">Shu kuni eslab ko‘rish vaqti kelgan barcha oyatlar. Ilova ularni «Yodladim» deb belgilangan oyatlardan o‘zi tanlaydi.</div></div>` : `${lab("Nima ish?")}<div class="fb"><input class="fi" data-x="1" maxlength="60" placeholder="Masalan: Kahf surasini o‘qish" aria-label="Vazifa nomi" autocomplete="off" value="${esc(F.x)}"><div class="fn">Bajarganingizda o‘zingiz belgilaysiz.</div></div>`;
    const ds = Array.from({ length: 7 }, (_, i) => day(i)), when = `<div class="fw">${lab("Qachon?")}${seg(["Har kuni", "Hafta kunlari", "Bir kun"], F.when, "wh")}${F.when === 1 ? `<div class="fd">${WD.map((d, i) => `<button type="button" class="${F.w.includes(i) ? "on" : ""}" aria-pressed="${F.w.includes(i)}" data-w="${i}" aria-label="${WL[i]}">${d}</button>`).join("")}</div>` : F.when === 2 ? `<div class="fd">${ds.map((d) => `<button type="button" class="${key(d) === F.o1 ? "on" : ""}" data-o="${key(d)}" aria-label="${fmtD(d)}, ${WL[wdi(d)]}">${WD[wdi(d)]}<small>${d.getDate()}</small></button>`).join("")}</div>` : `<div class="fz d">Vazifa har kuni rejada turadi</div>`}</div>`;
    const save = `<button class="pad" type="button" data-save="1"${good() ? "" : " disabled"}>${many ? F.ks.length + " ta vazifani saqlash" : "Saqlash"}</button>${F.id ? `<button class="pad x" type="button" data-del="1" style="margin-top:4px">Vazifani o‘chirish</button>` : ""}`;
    if (!big()) return kind + what + when + save;
    return `<div class="rw fg"><div>${kind}</div><div>${what}</div><div>${when}</div><div class="fe"><div class="sm${many ? " m" : ""}"><small>Shunday qo‘shiladi</small><b>${esc(sayTx())}</b><small>${whenTx()}</small></div>${save}</div></div>`;
  }
  function saveForm() {
    if (!good()) return; const no = KS.map(([k]) => k).find((k) => F.ks.includes(k) && bad(k)); if (no) { pick(no); render(); const i = F.x.trim() ? null : body.querySelector(".fi"); if (i) i.focus(); toast(i ? "O‘zingiz yozadigan vazifaning nomini kiriting" : "Qaysi kunlarga — tanlang"); return; }
    const r = plan(), id0 = Date.now().toString(36); let now = false;
    KS.filter(([k]) => F.ks.includes(k)).forEach(([k], j) => {
      const f = part(k), t = { id: F.id || id0 + (j ? "-" + j : ""), k }; if ("toy".includes(k)) t.su = f.su; if ("to".includes(k)) { t.a = f.a; t.b = f.b; } if ("toyz".includes(k)) t.n = f.n; if (k === "z") t.z = f.z; if (k === "x") t.x = f.x.trim();
      if (f.when === 2) t.o = [f.o1]; else t.w = f.when ? f.w.slice().sort() : [0, 1, 2, 3, 4, 5, 6];
      now = now || on(t, new Date()); const i = r.t.findIndex((x) => x.id === t.id); if (i < 0) r.t.push(t); else r.t[i] = t;
    });
    savePlan(r); rt = now ? 0 : 1; show("reja");
  }

  // ---------- O‘chirish: avval so‘raydi, keyin 6 soniya «Qaytarish» turadi ----------
  let un = null, unT = 0; const unOff = () => { clearTimeout(unT); if (un) un.remove(); un = null; };
  const whenOf = (t) => t.o ? t.o.map((x) => fmtD(parse(x))).join(", ") : t.w.length === 7 ? "har kuni" : t.w.map((i) => WL[i]).join(", ");
  async function drop(id) {
    const t = find(id); if (!t) return false; const wd = whenOf(t);
    if (!(await uiConfirm({ title: "Vazifa o‘chirilsinmi?", text: `${say(t)}${wd ? "\n" + wd : ""}\n\nRejadan butunlay olinadi. Takrorlar va vaqt hisobi o‘chmaydi.`, ok: "O‘chirish", no: "Yo‘q, qolsin", danger: true }))) return false;
    const r = plan(), i = r.t.findIndex((x) => x.id === id); if (i < 0) return false; const old = r.t.splice(i, 1)[0]; savePlan(r); unOff();
    un = D.createElement("div"); un.className = "vq-un"; un.setAttribute("role", "status"); un.innerHTML = `<span>«${esc(title(old))}» o‘chirildi</span><button type="button">Qaytarish</button>`;
    un.querySelector("button").addEventListener("click", () => { unOff(); const r = plan(); if (!r.t.some((x) => x.id === id)) { r.t.splice(Math.min(i, r.t.length), 0, old); savePlan(r); } if (open === "reja") render(); });
    D.body.appendChild(un); unT = setTimeout(unOff, 6000); return true;
  }

  // ---------- Vazifani boshlash ----------
  function first(t) { const c = ctx(), i = t.k === "o" ? 2 : 0; let lo = Infinity, v0 = t.a; for (let v = t.a; v <= t.b; v++) { const n = cnt(c, i, t.su, v); if (n < lo) { lo = n; v0 = v; } } return [lo >= t.n ? t.a : v0, lo]; } // chala joydan; bajarilgan vazifa qayta bosilsa — boshidan
  const unmem = (s) => { for (let v = 1; v <= SL(s); v++) if (localStorage.getItem(s === 56 ? `voqea_mem_${v}` : `s${s}_mem_${v}`) !== "1") return v; return 0; };
  function go(t) {
    if (t.k === "x") { const r = plan(), k = dk(0), a = r.h[k] || []; r.h[k] = a.includes(t.id) ? a.filter((x) => x !== t.id) : a.concat(t.id); savePlan(r); render(); return; }
    if (t.k === "z") { flush(); try { sessionStorage.setItem("oqi_zikr", t.z); } catch (e) {} location.href = "namoz.html#tasbeh"; return; }
    if (t.k === "r") { const d = dues(); if (!d.length) { toast("Bugun eslab ko‘riladigan oyat yo‘q ✨"); return; } return review(d[0][0]); }
    const v = t.k === "y" ? unmem(t.su) : first(t)[0]; if (!v) { toast(`${SN(t.su)} surasi to‘liq yodlangan ✨`); return; }
    if (t.su !== SURAH) return away(t.su, v, t); hide(); run(t);
  }
  function review(s) { if (s !== SURAH) return away(s, 1, { k: "r" }); hide(); $("reviewBtn").click(); }
  function away(s, v, t) { flush(); try { sessionStorage.setItem("oqi_auto", JSON.stringify(t)); } catch (e) {} oqiF.goTo(s, v); }
  function run(t) {
    if (t.k === "r") { $("reviewBtn").click(); return; }
    if (t.k === "y") { const v = unmem(SURAH); if (v) startLoopVerse(v); return; }
    const [v0, lo] = first(t); if (t.k === "o") { if (window.oqiOvoz) oqiOvoz(v0, t.b); return; }
    const L = t.b - t.a + 1, left = Math.min(Math.max(1, Math.ceil((t.n - lo) / Math.max(1, settings.repeat))), Math.max(1, Math.floor(400 / L))), q = []; for (let r = 0; r < left; r++) for (let v = t.a; v <= t.b; v++) q.push(v);
    resetPlayback(); queue = q; queueIndex = 0; startSequence(v0 - t.a);
  }
  try { // boshqa suradagi vazifa: sahifa yangi sura bilan ochilgach davom etadi
    const a = JSON.parse(sessionStorage.getItem("oqi_auto")); sessionStorage.removeItem("oqi_auto");
    if (a) setTimeout(() => { run(a); if (a.k === "t" || a.k === "y") setTimeout(() => { if (currentVerse !== null && audio.paused) toast("Boshlash uchun ▶ tugmasini bosing"); }, 2500); }, 900);
  } catch (e) {}

  // ---------- Bosishlar ----------
  const find = (id) => plan().t.find((t) => t.id === id);
  el.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-tab],[data-rt],[data-wh],[data-day],[data-su],[data-more],[data-due],[data-go],[data-ed],[data-tg],[data-add],[data-k],[data-n],[data-w],[data-o],[data-save],[data-del],[data-rm]"); if (!b) return; const d = b.dataset;
    if (d.rm) { if (!(await drop(d.rm)) || open !== "reja") return; } else if (d.tab !== undefined) { tab = +d.tab; sel = null; full = false; su = null; } else if (d.rt !== undefined) rt = +d.rt; else if (d.day) { sel = d.day; if (!tab) tab = 1; }
    else if (d.su) { su = !big() && su === +d.su ? null : +d.su; full = false; } else if (d.more) full = true; else if (d.due) return review(+d.due); else if (d.go) { const t = find(d.go); if (t) go(t); return; }
    else if (d.ed) { const t = find(d.ed); if (t) form(t); return; } else if (d.add) return form(); else if (d.save) return saveForm();
    else if (d.tg) { const r = plan(), t = r.t.find((x) => x.id === d.tg), i = +d.i; if (!t) return; if (t.o) { const k = dk(i - wdi(new Date())); t.o = t.o.includes(k) ? t.o.filter((x) => x !== k) : t.o.concat(k).sort(); } else t.w = t.w.includes(i) ? t.w.filter((x) => x !== i) : t.w.concat(i).sort(); savePlan(r); }
    else if (d.del) { if (await drop(F.id)) show("reja"); return; }
    else if (d.k) flip(d.k); else if (d.wh !== undefined) F.when = +d.wh; else if (d.w !== undefined) { const i = +d.w; F.w = F.w.includes(i) ? F.w.filter((x) => x !== i) : F.w.concat(i); } else if (d.o) F.o1 = d.o;
    else if (d.n) {
      const mx = F.k === "z" ? 10000 : F.k === "y" ? SL(F.su) : 100;
      if (d.n === "=") { const v = await uiPrompt({ title: F.k === "y" ? "Nechta yangi oyat?" : "Necha marta?", value: F.n, numeric: true, validate: (x) => /^\d+$/.test(x) && +x >= 1 && +x <= mx ? "" : `1 dan ${mx} gacha son yozing` }); if (!v || !F) return; F.n = +v; }
      else if (F.k === "z") F.n = d.n === "+" ? ZS.find((x) => x > F.n) || Math.min(mx, F.n + 1000) : ZS.slice().reverse().find((x) => x < F.n) || 1; else F.n = Math.max(1, Math.min(mx, F.n + (d.n === "+" ? 1 : -1)));
    }
    render();
  });
  el.addEventListener("change", (e) => { const s = e.target.dataset.s; if (!s || !F) return; if (s === "z") F.z = e.target.value; else F[s] = +e.target.value; if (s === "su") { F.a = 1; F.b = F.k === "o" ? SL(F.su) : Math.min(10, SL(F.su)); if (F.k === "y") F.n = Math.min(F.n, SL(F.su)); } if (F.b < F.a) F.b = F.a; e.target.blur(); render(); });
  el.addEventListener("input", (e) => { if (!e.target.dataset.x) return; F.x = e.target.value; const b = body.querySelector("[data-save]"), m = body.querySelector(".sm b"); b.disabled = !good(); if (m) m.textContent = sayTx(); });
  el.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.matches("[role=button]")) { e.preventDefault(); e.target.click(); } else if (e.key === "Enter" && e.target.dataset.x) saveForm(); });
  $("vqEdit").addEventListener("click", () => { ed = !ed; render(); });
  el.querySelector(".sheet-close").addEventListener("click", leave); $("sheetBackdrop").addEventListener("click", hide);
  D.addEventListener("keydown", (e) => { if (e.key === "Escape" && open) leave(); });
  let y0 = null; head.addEventListener("touchstart", (e) => { y0 = e.touches[0].clientY; el.style.transition = "none"; }, { passive: true });
  head.addEventListener("touchmove", (e) => { if (y0 !== null) el.style.transform = `translateY(${Math.max(0, e.touches[0].clientY - y0)}px)`; }, { passive: true });
  head.addEventListener("touchend", (e) => { if (y0 === null) return; const dy = e.changedTouches[0].clientY - y0; y0 = null; el.style.transition = ""; if (dy > 70) hide(); else el.style.transform = ""; });
  let lay = innerWidth; addEventListener("resize", () => { if (innerWidth === lay && open === "forma") return; lay = innerWidth; if (open) render(); });

  const tile = (e, label, fn) => { if (!e) return; e.classList.add("tapq"); e.setAttribute("role", "button"); e.tabIndex = 0; e.setAttribute("aria-label", label); if (e.matches(".stat")) e.insertAdjacentHTML("beforeend", `<i class="sgo" aria-hidden="true">${sv('<path d="M9 5.5l6.5 6.5L9 18.5"/>', 2.8)}</i>`); e.addEventListener("click", fn); e.addEventListener("keydown", (x) => { if (x.key === "Enter" || x.key === " ") { x.preventDefault(); fn(); } }); };
  const start = (m, t) => () => { tab = t; sel = null; su = null; full = false; show(m); };
  tile($("goalRing").closest(".stat"), "Mashg‘ulot vaqti: bugungi vaqt", start("vaqt", 0)); tile($("weekChart"), "Mashg‘ulot vaqti: haftalik vaqt", start("vaqt", 1)); tile($("dueNum").closest(".stat"), "Takrorlash hisobi", start("takror", 0)); tile($("streakStat"), "Mashg‘ulot vaqti: oxirgi 30 kun", start("vaqt", 2));
  $("rejaBtn").addEventListener("click", () => { rt = 0; if (plan().t.length) show("reja"); else form(); });
  ring();
})();
