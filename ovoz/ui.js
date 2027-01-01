// O‘qi · ovozli tekshirish: ekranlar. Asosiy ilova (index.html) ishga tushgach yuklanadi.
(function () {
  const BASE = "ovoz/", CACHE = "oqi-ovoz-v1", BYTES = 38022783, KEY = `oqi_ovoz_${SURAH}`, FITK = "oqi_ovoz_moslash", BYK = "oqi_ovoz_oraliq";
  const $ = (id) => document.getElementById(id), D = document, B = D.body;
  const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const I = (d, w = 2.1) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const MIC = I('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>'), PLAY = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>', X = I('<path d="M6 6l12 12M18 6L6 18"/>', 2.4);
  const card = (n) => $("verse-" + n), wordsOf = (n) => card(n).querySelectorAll(".arabic .arabic-word");

  const css = D.createElement("style");
  css.textContent = `
  :root{--ov-g:#1f9d76;--ov-r:#d64535;--ov-y:#b8862a;--ov-bg:var(--card)}
  [data-theme="dark"]{--ov-g:#43b892;--ov-r:#ff6b5e;--ov-y:#e9b949;--ov-bg:#13201b}
  .ov-mic{margin-left:auto;width:42px;height:42px;padding:0;border-radius:50%;border:1.5px solid color-mix(in srgb,var(--accent) 50%,transparent);background:var(--accent-soft);color:var(--accent);display:grid;place-items:center;cursor:pointer;flex:0 0 auto}
  .ov-mic svg{width:20px;height:20px}
  .verse-top .ov-tag{margin-right:auto;display:inline-flex;align-items:center;white-space:nowrap;padding:5px 10px;border-radius:99px;font-size:12px;font-weight:750;background:color-mix(in srgb,var(--ov-g) 16%,transparent);color:var(--ov-g)}
  .verse-top .ov-tag.r{background:color-mix(in srgb,var(--ov-r) 16%,transparent);color:var(--ov-r)}.verse-top .ov-tag.y{background:color-mix(in srgb,var(--ov-y) 16%,transparent);color:var(--ov-y)}
  .verse-card.ov-ok{border-color:color-mix(in srgb,var(--ov-g) 55%,transparent)!important}
  .verse-card.ov-now{border-color:var(--ov-g)!important;box-shadow:0 0 0 4px color-mix(in srgb,var(--ov-g) 17%,transparent)!important}
  .verse-card.ov-bad{border-color:var(--ov-r)!important;background:color-mix(in srgb,var(--ov-r) 9%,var(--card))!important;box-shadow:0 0 0 4px color-mix(in srgb,var(--ov-r) 14%,transparent)!important}
  .verse-card.ov-doubt{border-color:var(--ov-y)!important;box-shadow:0 0 0 4px color-mix(in srgb,var(--ov-y) 16%,transparent)!important}
  .arabic-word.ov-l1::after,.arabic-word.ov-w1::after,.arabic-word.ov-w2::after,.arabic-word.ov-w3::after{opacity:1;background:var(--ov-g)}
  .arabic-word.ov-live::after{opacity:1;background:linear-gradient(to left,var(--ov-g) var(--ovp,0%),color-mix(in srgb,var(--ov-g) 24%,transparent) var(--ovp,0%))}
  .arabic-word.ov-w2::after{background:var(--ov-r)}.arabic-word.ov-w3::after{background:var(--ov-y)}
  .arabic-word.ov-w2,.arabic-word.ov-w2 *{color:var(--ov-r)!important}
  body.ov-mem .verse-card.ov-in .arabic-word:not(.ov-w1):not(.ov-w2):not(.ov-w3):not(.ov-l1){filter:blur(10px);opacity:.55}
  body.ov-mem .verse-card.ov-in:not(.ov-ok) .translit{filter:blur(8px)}
  body.ov-run .sticky-player,body.ov-run .dock-pl,body.ov-run #topFab{visibility:hidden}
  body.ov-run .container{padding-bottom:460px}
  .ovp,.ovs{box-sizing:border-box;color:var(--text)}.ovp *,.ovs *{box-sizing:border-box}
  .ovp{position:fixed;left:10px;right:10px;bottom:max(10px,calc(env(safe-area-inset-bottom,0px) - 8px));z-index:120;max-width:620px;margin:0 auto;max-height:calc(100vh - 24px - env(safe-area-inset-top,0px));overflow:auto;border-radius:26px;padding:15px 16px;background:var(--ov-bg);border:1px solid var(--border);box-shadow:0 14px 40px rgba(0,0,0,.42)}
  .ovp[hidden]{display:none}
  .ov-row{display:flex;align-items:center;gap:13px}.ov-row>div:nth-child(2),.ov-gr{flex:1;min-width:0}
  .ov-big{width:54px;height:54px;border-radius:50%;display:grid;place-items:center;flex:0 0 auto;background:var(--ov-g);color:#fff;box-shadow:0 0 0 calc(4px + var(--lv,0)*13px) color-mix(in srgb,var(--ov-g) 22%,transparent);transition:box-shadow .09s linear}
  [data-theme="dark"] .ov-big{color:#06251b}.ov-big svg{width:25px;height:25px}
  .ov-t{font-weight:800;font-size:16.5px;line-height:1.3}.ov-s{font-size:13px;color:var(--muted);margin-top:2px;line-height:1.4;font-weight:600}
  .ov-x{width:42px;height:42px;padding:0;border:0;border-radius:50%;background:color-mix(in srgb,var(--text) 9%,transparent);color:var(--text);display:grid;place-items:center;flex:0 0 auto;cursor:pointer}.ov-x svg{width:17px;height:17px}
  .ov-wv{display:flex;align-items:center;gap:3px;height:34px}.ov-wv i{width:4px;height:5px;border-radius:3px;background:var(--ov-g);transition:height .1s linear}
  .ov-bar{height:6px;border-radius:4px;background:color-mix(in srgb,var(--text) 12%,transparent);margin-top:11px;overflow:hidden}.ov-bar i{display:block;height:100%;width:0;background:var(--ov-g);border-radius:4px;transition:width .25s}
  .ov-h{display:flex;align-items:center;justify-content:space-between;gap:10px;font-weight:800;font-size:15.5px;color:var(--ov-r)}.ov-h.y{color:var(--ov-y)}.ov-h small{font-size:12.5px;color:var(--muted);font-weight:650}
  .ov-k{font-size:19px;font-weight:800;margin-top:2px;line-height:1.3}
  .ov-c{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin-top:11px}.ov-c>div{border-radius:16px;padding:9px 8px 11px;text-align:center;background:color-mix(in srgb,var(--text) 4%,transparent);border:1px solid var(--border);min-width:0}
  .ov-c small{display:block;font-size:12px;color:var(--muted);font-weight:650}.ov-c b{display:block;font:400 35px/1.75 "Amiri Quran Local","Amiri Quran",serif;direction:rtl;white-space:nowrap;overflow:hidden;color:var(--arabic,var(--text))}.ov-c b.m{font-size:25px;line-height:2.1}.ov-c span{font-size:13px;font-weight:700}.ov-c b span{font:inherit}
  .ov-c .r{border-color:color-mix(in srgb,var(--ov-r) 50%,transparent)}.ov-c .r>span,.ov-c .r b .hi{color:var(--ov-r)}.ov-c .g{border-color:color-mix(in srgb,var(--ov-g) 50%,transparent)}.ov-c .g>span,.ov-c .g b .hi{color:var(--ov-g)}
  .ov-m{display:flex;gap:4px;justify-content:center;margin:1px 0 7px}.ov-m i{width:20px;height:8px;border-radius:5px;background:color-mix(in srgb,var(--text) 13%,transparent)}.ov-c .r .ov-m i.o{background:var(--ov-r)}.ov-c .g .ov-m i.o{background:var(--ov-g)}
  .ov-n{margin-top:9px;padding:10px 12px;border-radius:14px;background:var(--gold-soft);font-size:13.5px;line-height:1.45}.ov-n b{color:var(--gold)}
  .ov-bt{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin-top:10px}.ov-b{height:44px;padding:0 8px;border-radius:99px;display:flex;align-items:center;justify-content:center;gap:7px;font:inherit;font-weight:750;font-size:13.5px;border:1px solid var(--border);background:transparent;color:var(--text);cursor:pointer;white-space:nowrap;min-width:0}.ov-b svg{width:17px;height:17px;flex:0 0 auto}
  .ov-b.p{grid-column:1/-1;height:50px;background:var(--ov-g);color:#fff;border:0;font-size:15.5px}[data-theme="dark"] .ov-b.p{color:#06251b}.ov-b:disabled{opacity:.45}
  .ov-l{display:block;width:100%;margin-top:8px;padding:7px;border:0;background:none;color:var(--muted);font:inherit;font-size:13px;font-weight:650;cursor:pointer;text-align:center}
  .ov-two{display:flex;justify-content:space-between;gap:8px}.ov-two .ov-l{width:auto;white-space:nowrap;min-height:40px;padding:7px 6px;margin-top:6px}
  .ov-back{position:fixed;inset:0;z-index:230;background:var(--backdrop,rgba(0,0,0,.5));opacity:0;pointer-events:none;transition:opacity .22s}.ov-open .ov-back{opacity:1;pointer-events:auto}
  .ovs{position:fixed;left:0;right:0;bottom:0;z-index:231;max-width:620px;margin:0 auto;max-height:94vh;overflow:auto;border-radius:28px 28px 0 0;padding:18px 18px calc(18px + env(safe-area-inset-bottom,0px));background:var(--ov-bg);border:1px solid var(--border);transform:translateY(105%);visibility:hidden;transition:transform .28s cubic-bezier(.2,.8,.2,1),visibility 0s .28s}
  .ov-open .ovs{transform:none;visibility:visible;transition:transform .28s cubic-bezier(.2,.8,.2,1)}
  .ov-tt{display:flex;align-items:center;justify-content:space-between;font-size:21px;font-weight:800;margin-bottom:13px}
  .ov-res{display:flex;align-items:center;gap:12px;padding:12px 14px;margin-bottom:13px;border-radius:18px;background:color-mix(in srgb,var(--ov-g) 13%,transparent);border:1px solid color-mix(in srgb,var(--ov-g) 38%,transparent)}.ov-res .ov-b{height:42px;padding:0 18px;border:0;background:var(--ov-g);color:#fff;font-size:14.5px}[data-theme="dark"] .ov-res .ov-b{color:#06251b}
  .ov-sg{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;padding:5px;border-radius:17px;background:color-mix(in srgb,var(--text) 6%,transparent)}.ov-sg button{height:44px;border:0;border-radius:13px;background:none;font:inherit;font-weight:750;font-size:14px;color:var(--muted);cursor:pointer}.ov-sg .on{background:var(--ov-g);color:#fff}[data-theme="dark"] .ov-sg .on{color:#06251b}
  .ov-rg{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px;margin-top:12px}.ov-rg>div{border-radius:18px;background:color-mix(in srgb,var(--text) 5%,transparent);border:1px solid var(--border);padding:11px 10px;text-align:center}.ov-rg small{font-size:12.5px;color:var(--muted);font-weight:650}.ov-rg p{display:flex;align-items:center;justify-content:space-between;margin:6px 0 0}.ov-rg p button{width:42px;height:42px;padding:0;border:0;border-radius:50%;background:color-mix(in srgb,var(--text) 9%,transparent);color:var(--accent);font:600 23px/1 inherit;font-size:23px;cursor:pointer;flex:0 0 auto}
  .ov-rg select{appearance:none;-webkit-appearance:none;border:0;background:none;color:var(--text);font:inherit;font-size:26px;font-weight:800;text-align:center;text-align-last:center;flex:1 1 0;min-width:0;width:0;padding:0}
  .ov-by{display:grid;grid-template-columns:1fr 1fr;gap:5px;margin-top:12px;padding:4px;border-radius:14px;border:1px solid var(--border)}.ov-by button{height:36px;border:0;border-radius:10px;background:none;font:inherit;font-weight:700;font-size:13.5px;color:var(--muted);cursor:pointer}.ov-by .on{background:color-mix(in srgb,var(--ov-g) 20%,transparent);color:var(--ov-g)}
  .ov-pt label{position:relative;display:block;border-radius:18px;background:color-mix(in srgb,var(--text) 5%,transparent);border:1px solid var(--border);padding:11px 10px 12px;text-align:center;cursor:pointer}.ov-pt span{display:block;margin-top:6px;min-height:42px}.ov-pt b{display:block;font-size:21px;font-weight:800;line-height:1.2}.ov-pt em{display:block;font-style:normal;font-size:12.5px;color:var(--accent);font-weight:650;margin-top:3px}.ov-pt b::after{content:"";display:inline-block;width:7px;height:7px;margin:0 0 4px 8px;border:solid var(--accent);border-width:0 2px 2px 0;transform:rotate(45deg)}.ov-rg.ov-pt select{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;font-size:16px}
  .ov-op{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 2px;border-bottom:1px solid var(--border);font-weight:700;font-size:15px;cursor:pointer}.ov-op small{display:block;color:var(--muted);font-weight:600;font-size:12.5px;margin-top:2px}.ov-op+.ov-op{border:0}
  .ov-ai{margin-top:11px;font-size:12px;line-height:1.45;color:var(--muted);text-align:center}
  .ov-pc{width:104px;height:104px;border-radius:50%;display:grid;place-items:center;flex:0 0 auto;background:radial-gradient(var(--ov-bg) 62%,transparent 63%),conic-gradient(var(--ov-g) var(--p),color-mix(in srgb,var(--text) 11%,transparent) 0);font-size:25px;font-weight:800}
  .ov-lg{display:grid;gap:6px;font-size:14.5px;font-weight:650}.ov-lg i{display:inline-block;width:11px;height:11px;border-radius:50%;margin-right:8px}
  .ov-it{display:flex;align-items:center;gap:10px;width:100%;padding:8px 13px;border:0;border-left:4px solid var(--ov-r);border-radius:14px;background:color-mix(in srgb,var(--text) 5%,transparent);color:var(--text);font:inherit;text-align:left;margin-top:8px;cursor:pointer}.ov-it.ok{border-color:var(--ov-g)}.ov-it div{font-size:14px;font-weight:700;flex:1;min-width:0}.ov-it small{display:block;color:var(--muted);font-size:12.5px;font-weight:600}.ov-it b{font:400 23px/1.7 "Amiri Quran Local","Amiri Quran",serif}
  .ov-ls{max-height:34vh;overflow:auto;margin-top:6px}
  @media(min-width:960px){.verse-card.ov-in>.arabic{margin-bottom:calc(var(--ul-over,0em) + 4px)!important}.ovp.w{left:var(--ovl);width:var(--ovw);right:auto;bottom:14px;margin:0;max-width:none;border-radius:30px;min-height:var(--ovh);display:flex;flex-direction:column;justify-content:center}.ovp.w[hidden]{display:none}
  .ovp.lg{padding:26px 24px}.ovp.lg .ov-h{font-size:19px}.ovp.lg .ov-h small{font-size:14.5px}.ovp.lg .ov-k{font-size:27px;margin-top:6px}.ovp.lg .ov-c{gap:12px;margin-top:20px}.ovp.lg .ov-c>div{padding:18px 8px 20px;border-radius:22px}.ovp.lg .ov-c small{font-size:14.5px}.ovp.lg .ov-c b{font-size:56px}.ovp.lg .ov-c b.m{font-size:36px;line-height:2.7}.ovp.lg .ov-c>div>span{font-size:16px}.ovp.lg .ov-m i{width:28px;height:10px}
  .ovp.lg .ov-n{font-size:16.5px;padding:16px 18px;margin-top:16px;border-radius:18px;line-height:1.5}.ovp.lg .ov-bt{gap:12px;margin-top:18px}.ovp.lg .ov-b{height:54px;font-size:14px;gap:4px}.ovp.lg .ov-b.p{height:64px;font-size:18px}.ovp.lg .ov-l{font-size:13.5px;margin-top:14px}.ovp.lg .ov-t{font-size:22px}.ovp.lg .ov-s{font-size:16px;margin-top:5px}.ovp.lg .ov-big{width:74px;height:74px}.ovp.lg .ov-big svg{width:34px;height:34px}.ovp.lg .ov-bar{height:9px;margin-top:22px}.ovp.lg .ov-pc{width:136px;height:136px;font-size:33px}.ovp.lg .ov-lg{font-size:16.5px;gap:11px}.ovp.lg .ov-it{padding:12px 16px}.ovp.lg .ov-it div{font-size:16px}.ovp.lg .ov-it small{font-size:14px}.ovp.lg .ov-it b{font-size:29px}.ovs{bottom:auto;top:50%;border-radius:28px;padding:24px;transform:translateY(40vh);opacity:0}.ov-open .ovs{transform:translateY(-50%);opacity:1}}
  `;
  D.head.appendChild(css);

  // ---------- Har oyatda mikrofon tugmasi va avtomatik «To‘g‘ri o‘qildi» belgisi ----------
  let store = get(KEY, {}); store.ok = store.ok || {};
  const save = () => put(KEY, store);
  function tag(n, t, k = "") { const c = card(n); if (!c) return; let e = c.querySelector(".ov-tag"); if (!t) { if (e) e.remove(); return; } if (!e) { e = D.createElement("span"); c.querySelector(".verse-num").after(e); } e.className = "ov-tag " + k; e.textContent = t; }
  const okTag = (n) => { tag(n, "✓ To‘g‘ri o‘qildi"); card(n).classList.add("ov-ok"); };
  for (let n = 1; n <= TOTAL_VERSES; n++) {
    const b = D.createElement("button"); b.type = "button"; b.className = "ov-mic"; b.innerHTML = MIC; b.setAttribute("aria-label", `${n}-oyatni ovoz bilan tekshirish`);
    b.onclick = () => choose(n); card(n).querySelector(".verse-actions").appendChild(b); if (store.ok[n]) okTag(n);
  }

  const panel = D.createElement("div"); panel.className = "ovp"; panel.hidden = true; panel.setAttribute("role", "region"); panel.setAttribute("aria-live", "polite"); B.appendChild(panel);
  const back = D.createElement("div"); back.className = "ov-back"; const sheet = D.createElement("div"); sheet.className = "ovs"; sheet.setAttribute("role", "dialog"); sheet.setAttribute("aria-label", "Ovozli tekshirish"); B.append(back, sheet); back.onclick = () => closeSheet_();
  D.addEventListener("keydown", (e) => { if (e.key === "Escape") closeSheet_(); });
  const closeSheet_ = () => B.classList.remove("ov-open");
  function show(html, on) {
    panel.innerHTML = html; panel.hidden = false; B.classList.add("ov-run"); place();
    Object.entries(on || {}).forEach(([k, f]) => { const e = panel.querySelector(`[data-a="${k}"]`); if (e) e.onclick = f; });
  }
  function place() { // planshetda chap ustundagi pleyer o‘rnida
    const d = D.querySelector(".dock-pl"), w = B.classList.contains("dock-on") && d; panel.classList.toggle("w", !!w);
    panel.classList.toggle("lg", !!w && parseFloat(d.style.height) > 600);
    if (w) { panel.style.setProperty("--ovl", d.style.left); panel.style.setProperty("--ovw", d.style.width); panel.style.setProperty("--ovh", d.style.height); }
  }
  addEventListener("resize", () => setTimeout(place, 60)); addEventListener("scroll", () => { if (!panel.hidden) requestAnimationFrame(place); }, { passive: true });

  // ---------- Tanlash oynasi ----------
  let ch = null;
  function choose(n) {
    const [rs, re] = [parseInt($("startVerse").value, 10), parseInt($("endVerse").value, 10)], in_ = n >= rs && n <= re;
    ch = { mode: "oyat", n, from: in_ ? rs : n, to: in_ ? re : Math.min(TOTAL_VERSES, n + 9), mem: !!store.mem, strict: store.strict !== false, by: get(BYK, "oyat") }; if (PARTS) { ch.pf = partAt(ch.from); ch.pt = in_ ? Math.max(ch.pf, partAt(ch.to)) : ch.pf; } drawSheet(); B.classList.add("ov-open");
    if (self.caches) caches.open(CACHE).then((c) => c.match(new URL(BASE + "model.onnx", location.href).href)).then((r) => { const e = sheet.querySelector(".ov-dl"); if (e) e.hidden = !!r; }).catch(() => {});
  }
  // Kunlik rejadan (vaqt.js): oraliq darrov boshlanadi; model hali yuklanmagan bo‘lsa — hajmi yozilgan oyna ochiladi
  window.oqiOvoz = async (a, b) => {
    const has = self.caches ? await caches.open(CACHE).then((c) => c.match(new URL(BASE + "model.onnx", location.href).href)).catch(() => null) : null;
    if (ses) quit(); if (has) return begin({ from: a, to: b, mem: !!store.mem, strict: store.strict !== false });
    choose(a); ch.mode = a === b ? "oyat" : a === 1 && b === TOTAL_VERSES ? "sura" : "oraliq"; ch.by = "oyat"; ch.from = a; ch.to = b; keepDl(drawSheet);
  };
  const PARTS = typeof PART_RANGES !== "undefined" && PART_RANGES.length > 1 ? PART_RANGES : null, partAt = (n) => Math.max(0, PARTS.findIndex(([a, b]) => n >= a && n <= b));
  const rng = () => ch.mode === "oraliq" && PARTS && ch.by === "qism" ? [PARTS[ch.pf][0], PARTS[ch.pt][1]] : ch.mode === "oyat" ? [ch.n, ch.n] : ch.mode === "sura" ? [1, TOTAL_VERSES] : [ch.from, ch.to];
  function drawSheet() {
    const [a, b] = rng(), L = store.last, sel = (v) => Array.from({ length: TOTAL_VERSES }, (_, i) => `<option${i + 1 === v ? " selected" : ""}>${i + 1}</option>`).join(""), byP = PARTS && ch.by === "qism";
    const pick = (id, t, v) => `<label><small>${t}</small><span><b>${v + 1}-qism</b><em>${PARTS[v][0]}–${PARTS[v][1]}-oyatlar</em></span><select data-p="${id}" aria-label="${t}">${PARTS.map(([x, y], i) => `<option value="${i}"${i === v ? " selected" : ""}>${i + 1}-qism (${x}–${y})</option>`).join("")}</select></label>`;
    const step = (id, t, v) => `<div><small>${t}</small><p><button type="button" data-s="${id}-" aria-label="Kamaytirish">−</button><select data-s="${id}" aria-label="${t}">${sel(v)}</select><button type="button" data-s="${id}+" aria-label="Ko‘paytirish">+</button></p></div>`;
    sheet.innerHTML = `<div class="ov-tt">Ovozli tekshirish<button class="ov-x" data-c="x" type="button" aria-label="Yopish">${X}</button></div>` +
      (L ? `<div class="ov-res"><div class="ov-gr"><div class="ov-t" style="font-size:15px">${L.at}-oyatda to‘xtagansiz</div><div class="ov-s">${L.from === L.to ? L.from + "-oyat" : `${L.from}–${L.to}-oyatlar · ${L.done} / ${L.to - L.from + 1} o‘qildi`}</div><div class="ov-bar" style="margin-top:8px"><i style="width:${L.done / (L.to - L.from + 1) * 100}%"></i></div></div><button class="ov-b" data-c="go" type="button">Davom</button></div>` : "") +
      `<div class="ov-sg">${[["oyat", "Shu oyat"], ["oraliq", "Oraliq"], ["sura", "Butun sura"]].map(([k, t]) => `<button type="button" data-m="${k}" class="${ch.mode === k ? "on" : ""}">${t}</button>`).join("")}</div>` +
      (ch.mode === "oraliq" ? (PARTS ? `<div class="ov-by"><button type="button" data-b="oyat" class="${byP ? "" : "on"}">Oyatlar</button><button type="button" data-b="qism" class="${byP ? "on" : ""}">Qismlar</button></div>` : "") + (byP ? `<div class="ov-rg ov-pt">${pick("pf", "Qaysi qismdan", ch.pf)}${pick("pt", "Qaysi qismgacha", ch.pt)}</div>` : `<div class="ov-rg">${step("from", "Qaysi oyatdan", ch.from)}${step("to", "Qaysi oyatgacha", ch.to)}</div>`) : "") +
      `<label class="ov-op"><span>Yoddan o‘qish<small>Matn yashirin, o‘qiganingizcha ochiladi</small></span><input type="checkbox" class="switch" data-o="mem"${ch.mem ? " checked" : ""}></label>` +
      `<label class="ov-op"><span>Har qanday xatoda to‘xtash<small>Harf, harakat, tajvid, tushgan so‘z</small></span><input type="checkbox" class="switch" data-o="strict"${ch.strict ? " checked" : ""}></label>` +
      `<div class="ov-bt" style="margin-top:8px"><button class="ov-b p" data-c="start" type="button">${MIC}Boshlash · ${a === b ? a + "-oyat" : b - a + 1 + " oyat"}</button></div>` +
      `<div class="ov-ai"><span class="ov-dl" hidden>Birinchi marta ${Math.round(BYTES / 1e6)} MB yuklanadi. </span>Ovozingiz telefondan chiqmaydi. Bu sun’iy intellekt yordamchisi: u ham yanglishishi mumkin va ustoz o‘rnini bosmaydi.</div>`;
    sheet.querySelectorAll("[data-m]").forEach((e) => { e.onclick = () => { ch.mode = e.dataset.m; keepDl(drawSheet); }; });
    sheet.querySelectorAll("[data-b]").forEach((e) => { e.onclick = () => { ch.by = e.dataset.b; put(BYK, ch.by); if (ch.by === "qism") { ch.pf = partAt(ch.from); ch.pt = Math.max(ch.pf, partAt(ch.to)); } else [ch.from, ch.to] = [PARTS[ch.pf][0], PARTS[ch.pt][1]]; keepDl(drawSheet); }; });
    sheet.querySelectorAll("[data-p]").forEach((e) => { e.onchange = () => { const k = e.dataset.p; ch[k] = +e.value; if (ch.pf > ch.pt) ch[k === "pf" ? "pt" : "pf"] = ch[k]; keepDl(drawSheet); }; });
    sheet.querySelectorAll("[data-o]").forEach((e) => { e.onchange = () => { ch[e.dataset.o] = store[e.dataset.o] = e.checked; save(); }; });
    sheet.querySelectorAll("[data-s]").forEach((e) => {
      const [, k, d] = e.dataset.s.match(/^(from|to)(.?)$/), set = (v) => { ch[k] = Math.max(1, Math.min(TOTAL_VERSES, v)); if (ch.from > ch.to) ch[k === "from" ? "to" : "from"] = ch[k]; keepDl(drawSheet); };
      if (d) e.onclick = () => set(ch[k] + (d === "+" ? 1 : -1)); else e.onchange = () => set(+e.value);
    });
    const c = (k, f) => { const e = sheet.querySelector(`[data-c="${k}"]`); if (e) e.onclick = f; };
    c("x", closeSheet_); c("start", () => { const [f, t] = rng(); closeSheet_(); begin({ from: f, to: t, mem: ch.mem, strict: ch.strict }); });
    c("go", () => { closeSheet_(); begin({ ...L, mem: ch.mem, strict: ch.strict, resume: true }); });
  }
  const keepDl = (f) => { const h = sheet.querySelector(".ov-dl").hidden; f(); sheet.querySelector(".ov-dl").hidden = h; };

  // ---------- Fon jarayoni va mikrofon ----------
  let wk = null, ears = [], ready = null, REF = null, OFF = [], ses = null, mic = null, lock = null, onMsg = () => {};
  function engine_() {
    if (ready) return ready;
    // Safari fon jarayoni ichidagi «import»larni ilova keshidan (sw.js) emas, internetdan so‘raydi — internetsiz ochilmay qolardi.
    // Shuning uchun fayllarni sahifaning o‘zi oladi (keshdan) va fon jarayoniga tayyor holda beradi.
    const code = async (f, map = {}) => {
      const u = new URL(BASE + f, location.href).href, r = await fetch(u); if (!r.ok) throw new Error("HTTP " + r.status);
      let t = (await r.text()).split("import.meta.url").join(JSON.stringify(u)); for (const k in map) t = t.split(`"./${k}"`).join(JSON.stringify(map[k]));
      return URL.createObjectURL(new Blob([t], { type: "text/javascript" }));
    };
    ready = (async () => {
      const [eng, ort, mjs] = await Promise.all(["engine.js", "ort.wasm.min.mjs", "ort-wasm-simd-threaded.mjs"].map((f) => code(f))), [w, q] = await Promise.all([code("worker.js", { "engine.js": eng }), code("ear.js", { "engine.js": eng, "ort.wasm.min.mjs": ort })]);
      await new Promise((ok, no) => {
        wk = new Worker(w, { type: "module" }); wk.onmessage = ({ data: m }) => { if (m.t === "ready") ok(); else if (m.t === "error" && !REF) no(new Error(m.m)); else onMsg(m); };
        wk.onerror = (e) => no(new Error(e.message || "worker")); ears = [0, 1].map(() => { const e = new Worker(q, { type: "module" }); e.onerror = (x) => no(new Error(x.message || "ear")); return e; });
        const ports = ears.map((e) => { const c = new MessageChannel(); e.postMessage({ port: c.port1, mjs }, [c.port1]); return c.port2; }); wk.postMessage({ t: "load", cache: CACHE, bytes: BYTES, ports }, ports);
      });
    })();
    ready.catch(() => { if (wk) wk.terminate(); ears.forEach((e) => e.terminate()); ears = []; wk = null; ready = null; }); return ready;
  }
  async function refs() {
    if (REF) return; const r = await fetch(`${BASE}ref/s${String(SURAH).padStart(3, "0")}.json`); if (!r.ok) throw new Error("HTTP " + r.status);
    const d = await r.json(); let w = 0; OFF = d.n.map((n) => (w += n) - n); OFF.push(w); d.o = d.o || 0; REF = d;
  }
  const ayahOf = (k) => { let n = 1; while (OFF[n] <= k) n++; return n; };
  const el = (k) => { const n = ayahOf(k); return wordsOf(n)[k - OFF[n - 1] + (n === 1 ? REF.o : 0)]; };
  const WORKLET = 'class M extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(2048);this.n=0}process(i){const c=i[0][0];if(c)for(const v of c){this.b[this.n++]=v;if(this.n===2048){this.port.postMessage(this.b);this.b=new Float32Array(2048);this.n=0}}return true}}registerProcessor("oqi-mic",M)';
  async function micOn() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.AudioWorkletNode) throw new Error("NOMIC");
    const st = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: false, noiseSuppression: false, autoGainControl: true } });
    const ctx = new (window.AudioContext || window.webkitAudioContext)(); // iPhone: ovoz oqimi ochilmasa, kutib qolmaymiz — foydalanuvchi yana bir bosadi
    await Promise.race([ctx.resume().catch(() => {}), new Promise((r) => setTimeout(r, 2500))]);
    if (ctx.state !== "running") { st.getTracks().forEach((t) => t.stop()); ctx.close().catch(() => {}); throw new Error("TAP"); }
    const u = URL.createObjectURL(new Blob([WORKLET], { type: "text/javascript" })); await ctx.audioWorklet.addModule(u); URL.revokeObjectURL(u);
    const src = ctx.createMediaStreamSource(st), nd = new AudioWorkletNode(ctx, "oqi-mic", { numberOfOutputs: 1 }), g = ctx.createGain(); g.gain.value = 0; src.connect(nd); nd.connect(g); g.connect(ctx.destination);
    nd.port.onmessage = ({ data }) => { if (mic && mic.nd === nd && wk) wk.postMessage({ t: "pcm", x: data }, [data.buffer]); };
    mic = { st, ctx, nd }; try { lock = await navigator.wakeLock.request("screen"); } catch (e) {} return ctx.sampleRate;
  }
  function micOff() { unlead(); if (mic) { mic.nd.port.onmessage = null; mic.st.getTracks().forEach((t) => t.stop()); mic.ctx.close().catch(() => {}); mic = null; } if (lock) { lock.release().catch(() => {}); lock = null; } if (wk) wk.postMessage({ t: "stop" }); }

  // ---------- Tekshiruv ----------
  async function begin(o) {
    if (typeof currentVerse !== "undefined" && currentVerse !== null) stopAudio(); hush();
    ses = { from: o.from, to: o.to, mem: o.mem, strict: o.strict, p: 0, ok: new Set(o.resume ? o.ok : []), bad: o.resume ? o.bad || {} : {}, cov: new Set(), doubts: new Set(), skip: new Set(), msg: "" };
    const s = ses, wait = (t, sub, pc) => show(`<div class="ov-row"><div class="ov-big">${MIC}</div><div><div class="ov-t">${t}</div><div class="ov-s">${sub}</div></div><button class="ov-x" data-a="x" type="button" aria-label="Bekor qilish">${X}</button></div>${pc === undefined ? "" : `<div class="ov-bar"><i style="width:${pc}%"></i></div>`}`, { x: quit });
    wait("Tayyorlanmoqda…", "Bir necha soniya");
    let last = 0; onMsg = (m) => { if (m.t === "progress" && !m.saved && ses === s && m.n < m.all && performance.now() - last > 200) { last = performance.now(); wait("Yuklanmoqda…", `${(m.n / 1e6).toFixed(0)} / ${Math.round(m.all / 1e6)} MB · faqat birinchi marta`, m.n / m.all * 100); } };
    try { await Promise.all([refs(), engine_()]); } catch (e) { if (ses === s) fail("Yuklab bo‘lmadi", "Internetni tekshirib, qayta urinib ko‘ring.", () => begin(o)); return; }
    if (ses !== s) return;
    s.lo = OFF[s.from - 1]; s.hi = OFF[s.to]; s.p = o.resume ? Math.max(s.lo, Math.min(s.hi - 1, o.p)) : s.lo;
    clear(); B.classList.toggle("ov-mem", s.mem); for (let n = s.from; n <= s.to; n++) { card(n).classList.add("ov-in"); if (s.ok.has(n)) { paint(OFF[n - 1], OFF[n], 1); okTag(n); } else { tag(n, ""); card(n).classList.remove("ov-ok"); } }
    listen();
  }
  function clear() { D.querySelectorAll(".verse-card").forEach((c) => c.classList.remove("ov-now", "ov-bad", "ov-doubt", "ov-in")); D.querySelectorAll(".ov-w1,.ov-w2,.ov-w3").forEach((w) => w.classList.remove("ov-w1", "ov-w2", "ov-w3")); unlead(); }
  const paint = (a, b, k) => { for (let i = a; i < b; i++) { const w = el(i); if (w) { w.classList.remove("ov-w1", "ov-w2", "ov-w3"); if (k) w.classList.add("ov-w" + k); } } };
  function now(n, cls = "ov-now", scroll = true) {
    D.querySelectorAll(".ov-now,.ov-bad,.ov-doubt").forEach((c) => c.classList.remove("ov-now", "ov-bad", "ov-doubt")); const c = card(n); c.classList.add(cls); if (!scroll) return;
    const r = c.getBoundingClientRect(), wide = panel.classList.contains("w"), top = wide ? 90 : 14, room = innerHeight - (wide ? 20 : panel.offsetHeight + 24);
    scrollTo({ top: scrollY + r.top - (cls === "ov-now" && r.height < room - top - 120 ? top + 70 : top), behavior: "smooth" });
  }
  const count = () => `${ses.ok.size} / ${ses.to - ses.from + 1} oyat to‘g‘ri`;
  async function listen() {
    const s = ses, n = ayahOf(s.p); s.state = "listen"; s.quiet = Date.now();
    show(`<div class="ov-row"><div class="ov-big">${MIC}</div><div><div class="ov-t"></div><div class="ov-s"></div></div><div class="ov-wv">${"<i></i>".repeat(9)}</div><button class="ov-x" data-a="x" type="button" aria-label="To‘xtatish">${I('<rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor"/>')}</button></div><div class="ov-bar"><i></i></div>`, { x: pause });
    status("Mikrofon yoqilmoqda…"); now(n); if (!s.ok.has(n)) tag(n, "Tinglayapman");
    let fs; try { fs = await micOn(); } catch (e) {
      if (ses !== s) return micOff(); const no = e && (e.name === "NotAllowedError" || e.name === "SecurityError");
      if (e && e.message === "TAP") return fail("Mikrofon hali ochilmadi", "«Qayta urinish»ni bosing — shunda ochiladi.", listen);
      return fail(no ? "Mikrofonga ruxsat berilmadi" : "Mikrofon topilmadi", no ? "Telefon sozlamalarida shu sayt uchun mikrofonga ruxsat bering, so‘ng qayta urinib ko‘ring." : "Bu qurilma yoki brauzer mikrofonni ochib bera olmadi.", listen);
    }
    if (ses !== s || s.state !== "listen") return micOff();
    const o = get(FITK, null); lead = new Lead(0.06, s.mem ? 2 : 99); /* 0,06 s — mikrofon yo‘li; yoddan o‘qishda chiziq eshitilgan so‘zdan 2 so‘zdan ortiq o‘zib ketmaydi (matn oldindan ochilib qolmasin) */ wk.postMessage({ t: "start", pace: s.pace, F: REF.w, lo: s.lo, hi: s.hi, p: s.p, fs, strict: s.strict, basm: SURAH === 1, last: OFF.slice(1).map((x) => x - 1), fit: s.fit, nat: s.nat, hz: s.hz, skip: [...s.skip], old: o && o.hz && o.sum ? o : null }); onMsg = heard; status();
  }
  function status(t) {
    const s = ses, e = panel.querySelector(".ov-t"); if (!s || !e) return; const n = ayahOf(Math.min(s.p, s.hi - 1)), mid = s.p > OFF[n - 1] && el(s.p);
    e.textContent = t || (mid ? `${n}-oyat, davom eting` : `${n}-oyatni o‘qing`); panel.querySelector(".ov-s").textContent = s.msg || count(); panel.querySelector(".ov-bar i").style.width = (s.p - s.lo) / (s.hi - s.lo) * 100 + "%";
  }
  // Yashil chiziq o‘qilayotgan so‘z ostidan ovoz bilan birga yuradi. Fon jarayoni «hozir shu yerda, bundan keyin mana shu tezlikda» degan yo‘l beradi;
  // chiziq shu yo‘l bo‘ylab to‘xtovsiz yuradi, ovoz tinsa — darhol to‘xtaydi, yangi yo‘l kelsa — sezdirmay to‘g‘rilanadi.
  // <yurish>
  class Lead {
    constructor(lag = 0, max = 99) { this.lag = lag; this.max = max; this.on = false; this.loud = -9; this.sure = 0; }
    at(t) { const k = this.k; let i = 1; while (i < k.length && k[i][1] < t) i++; if (i >= k.length) return k[k.length - 1][0]; const [x0, t0] = k[i - 1], [x1, t1] = k[i]; return t1 > t0 ? x0 + (x1 - x0) * Math.max(0, t - t0) / (t1 - t0) : x1; }
    ev(m, t) { // t — soniya
      if (m.t === "level") { if (m.loud) { if (this.on && this.g && t - this.loud > 0.14 && this.g[0] - this.x < 0.6) { this.tau = this.g[1]; this.g = null; } this.loud = t; } return; } // oyat oxiridagi nafasdan keyin ovoz chiqdi — keyingi oyat
      if (m.t === "maybe") { this.hold = true; this.on = false; return; }
      if (m.t === "result") { this.hold = false; if (m.id === undefined || m.id === this.id || (m.errors && m.errors.length)) this.on = false; return; }
      if (m.t !== "word" || this.hold) return;
      const old = this.k, tau = this.tau, g = this.g; this.k = m.k; this.g = m.g; const now = Math.min(m.g ? m.g[1] : 99, m.age + this.lag), x = this.at(now);
      if (this.on && this.id === m.id && x < this.x - 1.2 && ++this.back < 2) { this.k = old; this.tau = tau; this.g = g; return; } // bir marta orqaga sakrash — xato eshitish; ikki marta — so‘z qaytarilyapti
      if (!this.on || x < this.x - 1.2 || this.id !== m.id) { this.x = !this.on ? Math.max(m.a, x - 0.4) : x < this.x - 1.2 ? x : this.x; this.a = this.on ? Math.min(this.a, m.a) : m.a; this.jump = this.on && this.x === x; }
      this.on = true; this.id = m.id; this.back = 0; this.tau = now; this.a = Math.min(this.a, m.a); this.sure = m.k[0][0];
    }
    tick(dt, t) {
      if (!this.on) return; const end = this.g ? this.g[0] : this.k[this.k.length - 1][0], still = t - this.loud > 0.16 + this.lag && !(end - this.x < 0.5 && end % 1 > 0.98); if (!still) this.tau += dt; if (this.g) this.tau = Math.min(this.tau, this.g[1]);
      const y = Math.min(this.at(this.tau), this.sure + this.max), e = y - this.x, v = still || (this.g && this.tau >= this.g[1]) ? 0 : (this.at(this.tau + 0.15) - y) / 0.15; this.x = e > 0 ? Math.min(y, this.x + (v + e / 0.1) * dt) : this.x + v * dt * Math.max(0, 1 + e / 0.4);
    }
  }
  // </yurish>
  let lead = null;
  const wipe = () => D.querySelectorAll(".ov-live,.ov-l1").forEach((w) => { w.classList.remove("ov-live", "ov-l1"); w.style.removeProperty("--ovp"); }), unlead = () => { if (lead) lead.on = false; wipe(); };
  function follow(m) {
    const s = ses, was = lead.on, id = lead.id; lead.ev(m, performance.now() / 1000); if (!lead.on) return; if (lead.jump) { D.querySelectorAll(".ov-l1").forEach((w) => w.classList.remove("ov-l1")); lead.jump = false; }
    if (!was) { lead.w = -1; lead.t = performance.now(); if (!lead.raf) { lead.raf = true; requestAnimationFrame(glide); } }
    if (!s.msg || s.msg.startsWith("Eshitil") || s.msg.startsWith("Aniq") || s.msg.startsWith("Endi")) { s.msg = ""; status(); }
  }
  function glide(t) {
    const L = lead, s = ses; if (!L) return; if (!L.on || !s || s.state !== "listen") { L.raf = false; return; } L.tick(Math.min(0.1, Math.max(0, (t - L.t) / 1000)), performance.now() / 1000); L.t = t;
    const w = Math.min(s.hi - 1, Math.floor(L.x)), f = Math.min(1, L.x - w); if (w !== L.w) { D.querySelectorAll(".ov-live").forEach((e) => { e.classList.remove("ov-live"); e.style.removeProperty("--ovp"); }); for (let k = L.a; k < w; k++) { const e = el(k); if (e) e.classList.add("ov-l1"); } const e = el(w); if (e) { e.classList.remove("ov-l1"); e.classList.add("ov-live"); } L.w = w; }
    const e = el(w); if (e) e.style.setProperty("--ovp", (f * 100).toFixed(1) + "%");
    const n = ayahOf(w); if (n >= s.from && n <= s.to && L.x - OFF[n - 1] > 0.6 && !card(n).classList.contains("ov-now")) { now(n); if (!s.ok.has(n)) tag(n, "Tinglayapman"); }
    requestAnimationFrame(glide);
  }
  const lv = [];
  function heard(m) {
    const s = ses; if (m.fit && m.fit.n) { const sum = {}; for (const k in m.fit.sum) sum[k] = m.fit.sum[k] / m.fit.n; if (m.hz) put(FITK, { k: m.fit.k, hz: m.hz, sum }); if (s) { s.fit = m.fit; s.nat = m.nat; s.hz = m.hz; } } // keyingi safar shu odam o‘qisa (ovoz balandligi bir xil), qayta moslash kutilmaydi
    if (!s || m.t === "fit") return;
    if (m.t === "error") { micOff(); return fail("Tekshirib bo‘lmadi", "Qayta urinib ko‘ring.", listen); }
    if (s.state !== "listen") return;
    if (m.t === "level") { lead.ev(m, performance.now() / 1000);
      const v = Math.max(0, Math.min(1, (m.db + 58) / 40)); lv.push(v); if (lv.length > 9) lv.shift(); const b = panel.querySelector(".ov-big"); if (b) b.style.setProperty("--lv", v.toFixed(2)); panel.querySelectorAll(".ov-wv i").forEach((e, i) => { e.style.height = 5 + (lv[i] || 0) * 28 + "px"; });
      if (window.oqiV && (m.on || Date.now() - s.quiet < 8000)) oqiV.voice(); // «Mashg‘ulot vaqti»: o‘qilayotgan vaqt (uzoq jimlik qo‘shilmaydi)
      if (m.on) s.quiet = Date.now(); else if (Date.now() - s.quiet > 9000 && !s.msg) { s.msg = "Eshitilmayapti — mikrofonga yaqinroq o‘qing"; status(); } return;
    }
    if (m.t === "word") return follow(m);
    lead.ev(m, performance.now() / 1000);
    if (m.t === "maybe") { if (!m.words.length) return; unlead(); const k = m.words[0]; paint(OFF[ayahOf(k) - 1], k, 1); m.words.forEach((w) => paint(w, w + 1, 3)); s.msg = `«${el(k).textContent.trim()}» — qayta tinglayapman…`; return status(); }
    if (m.t === "wrong") { m.errors.forEach((x) => { if (!s.skip.has(x.type + x.word)) paint(x.word, x.word + 1, 2); }); return; }
    if (m.t === "busy") { s.msg = "Tekshirilmoqda…"; return status(); }
    if (m.t !== "result") return; if (!lead.on) unlead(); if (m.pace) s.pace = m.pace; s.msg = m.waiting ? "Tekshirilmoqda…" : "";
    if (m.none) return status(); if (m.intro) { s.msg = "Endi oyatni o‘qing"; return status(); }
    if (m.unclear) { s.vague = true; s.msg = "Aniq eshitilmadi — shu joydan yana o‘qing"; return status(); }
    s.pcm = m.pcm; s.res = m;
    const vague = s.vague; s.vague = false; if (vague) m.errors.forEach((x) => { if (x.type === "soz") x.sure = false; }); // hozirgina noaniq eshitilgan edi: tushirgan deb hukm qilinmaydi
    const E = m.errors.filter((x) => !s.skip.has(x.type + x.word)); E.forEach((x) => { if (s.doubts.has(x.type + x.word)) x.sure = true; });
    if (!s.strict) { E.filter((x) => x.sure).forEach((x) => note(x)); return pass(m, new Set(E.filter((x) => x.sure).map((x) => x.word))); }
    if (!E.length) return pass(m, new Set());
    stopAt(E.find((x) => x.sure) || E[0], m);
  }
  function note(x) { const n = ayahOf(x.word), b = ses.bad[n] = ses.bad[n] || { list: [] }; if (!b.list.some((y) => y.type === x.type && y.word === x.word)) b.list.push({ type: x.type, word: x.word, exp: x.exp, got: x.got, rule: x.rule }); }
  function pass(m, badW) { // to‘g‘ri o‘qilgan so‘zlar; oyat to‘liq bo‘lsa — o‘zi belgilanadi
    const s = ses; m.parts.forEach(([a, b]) => { for (let k = a; k < b; k++) { if (badW.has(k)) { paint(k, k + 1, 2); s.cov.delete(k); } else { paint(k, k + 1, 1); s.cov.add(k); } } });
    badW.forEach((k) => paint(k, k + 1, 2)); s.p = Math.max(s.p, m.b);
    for (let n = ayahOf(m.a); n <= s.to && OFF[n] <= s.p; n++) {
      let all = true; for (let k = OFF[n - 1]; k < OFF[n]; k++) if (!s.cov.has(k)) all = false; if (n < s.from || s.ok.has(n)) continue;
      if (all) { s.ok.add(n); store.ok[n] = new Date().toISOString().slice(0, 10); okTag(n); told(n); } else if (!s.strict && s.bad[n]) { tag(n, "✕ Xato", "r"); told(n); }
    }
    remember(); if (s.p >= s.hi) return finish(); const n = ayahOf(s.p); if (lead.on && ayahOf(Math.floor(lead.x)) > n) return status(); if (!card(n).classList.contains("ov-now")) { now(n); if (!s.ok.has(n)) tag(n, "Tinglayapman"); } else now(n, "ov-now", false); status();
  }
  const told = (n) => { const s = ses, a = s.told = s.told || new Set(); if (!a.has(n)) { a.add(n); if (window.oqiV) oqiV.hit(2, n); } }; // oyat oxirigacha ovozli o‘qildi — takrorlar hisobiga
  function remember() { const s = ses; store.last = s.p >= s.hi ? null : { from: s.from, to: s.to, p: s.p, at: ayahOf(s.p), done: s.ok.size, ok: [...s.ok], bad: s.bad }; save(); }
  const long = (h) => h.replace(/<[^>]*>/g, "").replace(/[\u064b-\u0670\u06d6-\u06ed]/g, "").length > 9 ? "m" : "";
  function stopAt(x, m) {
    const s = ses, n = ayahOf(x.word); s.state = "stop"; micOff(); if (navigator.vibrate) navigator.vibrate(x.sure ? [60, 60, 120] : 50);
    for (let k = m.a; k < x.word; k++) { paint(k, k + 1, 1); s.cov.add(k); }
    for (let q = ayahOf(m.a); q < n; q++) { let all = true; for (let k = OFF[q - 1]; k < OFF[q]; k++) if (!s.cov.has(k)) all = false; if (all && !s.ok.has(q)) { s.ok.add(q); store.ok[q] = new Date().toISOString().slice(0, 10); okTag(q); told(q); } }
    paint(x.word, x.word + 1, x.sure ? 2 : 3); if (x.sure) { note(x); s.ok.delete(n); delete store.ok[n]; card(n).classList.remove("ov-ok"); tag(n, "✕ Xato", "r"); } else { s.doubts.add(x.type + x.word); tag(n, "Yana bir o‘qing", "y"); }
    // uzun oyatda boshidan emas, shu nafas boshlangan joydan davom etiladi
    s.p = OFF[n] - OFF[n - 1] <= 14 ? OFF[n - 1] : Math.max(OFF[n - 1], Math.min(m.a, x.word)); s.p = Math.max(s.lo, s.p); for (let k = s.p; k < OFF[n]; k++) s.cov.delete(k); remember();
    x.many = 1; if (x.type === "soz") while (m.errors.some((y) => y.type === "soz" && y.word === x.word + x.many) && x.word + x.many < OFF[n]) x.many++;
    const e = explain(x), i = x.word - OFF[n - 1] + 1, from = s.p > OFF[n - 1] ? `«${el(s.p).textContent.trim()}» dan` : "";
    show(`<div class="ov-h${x.sure ? "" : " y"}">${x.sure ? "Shu yerda to‘xtadik" : "Aniq bilolmadim"}<small>${n}-oyat · ${i}${x.many > 1 ? "–" + (i + x.many - 1) : ""}-so‘z</small></div><div class="ov-k">${x.sure ? e.k : "Shu joyni yana bir o‘qing"}</div>` +
      `<div class="ov-c"><div class="r"><small>${x.sure ? "Siz o‘qidingiz" : "Eshitilgani"}</small><b class="${long(e.a)}">${e.a}</b>${e.ma || ""}<span>${e.as}</span></div><div class="g"><small>To‘g‘risi</small><b class="${long(e.b)}">${e.b}</b>${e.mb || ""}<span>${e.bs}</span></div></div><div class="ov-n">${e.t}</div>` +
      `<div class="ov-bt"><button class="ov-b" data-a="right" type="button">${PLAY}To‘g‘risini eshitish</button><button class="ov-b" data-a="mine" type="button">${PLAY}O‘zimni eshitish</button><button class="ov-b p" data-a="again" type="button">${MIC}Qayta o‘qish${from ? " · " + from : ""}</button></div>` +
      `<div class="ov-two"><button class="ov-l" data-a="x" type="button">To‘xtatish</button><button class="ov-l" data-a="fine" type="button">Men to‘g‘ri o‘qidim, davom etish ›</button></div>`, {
      right: () => play(getAudioUrl(n)), mine: () => play(URL.createObjectURL(wav(m.pcm))), again: () => { hush(); paint(s.p, OFF[n], 0); listen(); }, x: pause,
      fine: () => { hush(); for (let q = 0; q < x.many; q++) { s.skip.add(x.type + (x.word + q)); s.cov.add(x.word + q); paint(x.word + q, x.word + q + 1, 1); } const b = s.bad[n]; if (b) { b.list = b.list.filter((y) => !(y.type === x.type && y.word === x.word)); if (!b.list.length) delete s.bad[n]; }
        const left = m.errors.filter((y) => !s.skip.has(y.type + y.word)); s.state = "listen"; if (left.length) return stopAt(left.find((y) => y.sure) || left[0], m); for (let k = OFF[n - 1]; k < m.a; k++) s.cov.add(k); s.quietPass = true; pass(m, new Set()); if (ses === s && s.p < s.hi) listen(); }
    }); now(n, x.sure ? "ov-bad" : "ov-doubt");
  }
  function pause() {
    const s = ses; if (!s) return; hush(); micOff(); s.state = "pause"; if (s.p >= s.hi) return finish(); const n = ayahOf(s.p); if (!s.ok.has(n)) tag(n, "Shu yerdan"); remember();
    show(`<div class="ov-row"><div class="ov-gr"><div class="ov-t">To‘xtatildi · ${n}-oyat</div><div class="ov-s" style="flex:1">${s.from === s.to ? "" : `${s.from}–${s.to}-oyatlar · `}${count()}</div></div><button class="ov-x" data-a="q" type="button" aria-label="Yopish">${X}</button></div><div class="ov-bar"><i style="width:${(s.p - s.lo) / (s.hi - s.lo) * 100}%"></i></div><div class="ov-bt" style="margin-top:13px"><button class="ov-b p" data-a="go" type="button">${MIC}${n}-oyatdan davom etish</button><button class="ov-b" data-a="re" type="button">Boshidan</button><button class="ov-b" data-a="end" type="button">Yakunlash</button></div>`,
      { go: listen, re: () => begin({ from: s.from, to: s.to, mem: s.mem, strict: s.strict }), end: finish, q: quit }); now(n);
  }
  function finish() {
    const s = ses; hush(); micOff(); s.state = "end"; const T = s.to - s.from + 1, bad = Object.keys(s.bad).map(Number).sort((a, b) => a - b), read = Math.max(1, new Set([...s.ok, ...bad]).size), clean = [...s.ok].filter((n) => !s.bad[n]).length, pc = Math.round(clean / read * 100); if (s.p >= s.hi) { store.last = null; save(); }
    show(`<div class="ov-tt" style="margin-bottom:10px;font-size:19px">Natija · ${s.from === s.to ? s.from + "-oyat" : `${s.from}–${s.to}-oyatlar`}<button class="ov-x" data-a="q" type="button" aria-label="Yopish">${X}</button></div><div class="ov-row" style="gap:18px"><div class="ov-pc" style="--p:${pc}%">${pc}%</div><div class="ov-lg"><div><i style="background:var(--ov-g)"></i>${clean} oyat birinchi o‘qishda to‘g‘ri</div><div><i style="background:var(--ov-r)"></i>${bad.length} oyatda xato</div>${T - read > 0 && s.ok.size < T ? `<div><i style="background:var(--muted)"></i>${T - read} oyat o‘qilmadi</div>` : ""}</div></div>` +
      (bad.length ? `<div class="ov-ls">${bad.map((n) => { const x = s.bad[n].list[0]; return `<button class="ov-it${s.ok.has(n) ? " ok" : ""}" data-n="${n}" type="button"><div>${n}-oyat · ${explain({ ...x, ew: "", hw: "", em: [0, 0], hm: [0, 0] }).k}<small>${s.ok.has(n) ? "keyin to‘g‘ri o‘qildi" : "hali tuzatilmagan"}</small></div><b>${el(x.word).textContent}</b></button>`; }).join("")}</div>` : `<div class="ov-n">${s.ok.size === T ? "Barakalla! Hammasi to‘g‘ri o‘qildi." : "Hozircha xato topilmadi."}</div>`) +
      `<div class="ov-bt">${bad.length ? `<button class="ov-b p" data-a="fix" type="button">${MIC}Xatolarni qayta o‘qish</button>` : ""}<button class="ov-b" data-a="re" type="button">Boshidan</button><button class="ov-b" data-a="q" type="button">Tayyor</button></div>`,
      { re: () => begin({ from: s.from, to: s.to, mem: s.mem, strict: s.strict }), fix: () => begin({ from: bad.find((n) => !s.ok.has(n)) || bad[0], to: bad.find((n) => !s.ok.has(n)) || bad[0], mem: s.mem, strict: s.strict }) });
    panel.querySelectorAll('[data-a="q"]').forEach((e) => { e.onclick = quit; }); panel.querySelectorAll("[data-n]").forEach((e) => { e.onclick = () => card(+e.dataset.n).scrollIntoView({ behavior: "smooth", block: "start" }); });
    D.querySelectorAll(".ov-now").forEach((c) => c.classList.remove("ov-now"));
  }
  function quit() { hush(); micOff(); ses = null; panel.hidden = true; B.classList.remove("ov-run", "ov-mem"); clear(); D.querySelectorAll(".ov-tag").forEach((e) => { const n = +e.closest(".verse-card").id.slice(6); if (!store.ok[n]) e.remove(); else okTag(n); }); }
  function fail(t, sub, again) { micOff(); show(`<div class="ov-h">${t}</div><div class="ov-s" style="font-size:14px;margin-top:6px">${sub}</div><div class="ov-bt"><button class="ov-b" data-a="x" type="button">Yopish</button><button class="ov-b" data-a="go" type="button">Qayta urinish</button></div>`, { x: quit, go: again }); }
  D.addEventListener("visibilitychange", () => { if (D.hidden && ses && ses.state === "listen") pause(); });

  // ---------- Tinglab ko‘rish ----------
  let au = null, auU = null;
  function hush() { if (au) { au.pause(); au = null; } if (auU) { URL.revokeObjectURL(auU); auU = null; } }
  // Bir vaqtda bitta ovoz: oxirgi bosilgani eshitiladi, oldingisi to‘xtaydi
  function play(u) { if (typeof currentVerse !== "undefined" && currentVerse !== null) stopAudio(); hush(); if (u.startsWith("blob:")) auU = u; au = new Audio(u); au.play().catch(() => {}); }
  if (typeof audio !== "undefined") audio.addEventListener("play", () => { hush(); if (ses && ses.state === "listen") pause(); }); // tinglash paytida qori ovozi yoqilsa, tekshiruv kutib turadi
  function wav(p) { const b = new ArrayBuffer(44 + p.length * 2), v = new DataView(b), s = (o, t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0))); s(0, "RIFF"); v.setUint32(4, 36 + p.length * 2, true); s(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 16000, true); v.setUint32(28, 32000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); s(36, "data"); v.setUint32(40, p.length * 2, true); let m = 0.05; for (const x of p) m = Math.max(m, Math.abs(x)); const g = Math.min(6, 0.9 / m); p.forEach((x, i) => v.setInt16(44 + 2 * i, Math.max(-1, Math.min(1, x * g)) * 32767, true)); return new Blob([b], { type: "audio/wav" }); }

  // ---------- Xatoni o‘zbekcha tushuntirish ----------
  const NM = { "ء": "hamza", "ب": "bo", "ت": "to", "ث": "so (til uchida)", "ج": "jim", "ح": "ho (halqdan)", "خ": "xo", "د": "dol", "ذ": "zol", "ر": "ro", "ز": "zo", "س": "sin", "ش": "shin", "ص": "sod", "ض": "dod", "ط": "to (yo‘g‘on)", "ظ": "zo (yo‘g‘on)", "ع": "ayn", "غ": "g‘ayn", "ف": "fo", "ق": "qof", "ك": "kof", "ل": "lom", "م": "mim", "ن": "nun", "ه": "ho (yumshoq)", "و": "vov", "ي": "yo" };
  const MX = { "ء": "bo‘g‘izning eng tubidan chiqadi", "ه": "bo‘g‘izning eng tubidan, yumshoq havo bilan chiqadi", "ع": "bo‘g‘izning o‘rtasidan chiqadi", "ح": "bo‘g‘izning o‘rtasidan, bo‘g‘iq havo bilan chiqadi", "غ": "bo‘g‘izning og‘izga yaqin joyidan chiqadi", "خ": "bo‘g‘izning og‘izga yaqin joyidan, xirillab chiqadi", "ق": "til tubi yumshoq tanglayga tegib, yo‘g‘on chiqadi", "ك": "til tubining qofdan oldinroq joyidan, ingichka chiqadi", "ج": "til o‘rtasi tanglayga tegib chiqadi", "ش": "til o‘rtasidan, havo yoyilib chiqadi", "ي": "til o‘rtasidan chiqadi", "ض": "tilning yon tomoni yuqori jag‘ tishlarga tegib, yo‘g‘on chiqadi", "ل": "til uchining yonlari yuqori milkka tegib chiqadi", "ن": "til uchi yuqori milkka tegib, burun ovozi bilan chiqadi", "ر": "til uchi yuqori milk yaqinida titrab chiqadi", "ط": "til uchi yuqori tishlar tubiga tegib, yo‘g‘on chiqadi", "د": "til uchi yuqori tishlar tubiga tegib, jarangli chiqadi", "ت": "til uchi yuqori tishlar tubiga tegib, ingichka chiqadi", "ص": "til uchi pastki tishlar yaqinida, yo‘g‘on sirg‘alib chiqadi", "س": "til uchi pastki tishlar yaqinida, ingichka sirg‘alib chiqadi", "ز": "til uchi pastki tishlar yaqinida, jarangli sirg‘alib chiqadi", "ظ": "til uchi yuqori tishlar uchiga tegib, yo‘g‘on chiqadi", "ذ": "til uchi yuqori tishlar uchiga tegib, jarangli chiqadi", "ث": "til uchi yuqori tishlar uchiga tegib, havo bilan chiqadi", "ف": "pastki lab yuqori tishlar uchiga tegib chiqadi", "ب": "ikki lab yopilib chiqadi", "م": "ikki lab yopilib, burun ovozi bilan chiqadi", "و": "lablar yumaloqlanib chiqadi" };
  const LT = { "ء": "’", "ب": "b", "ت": "t", "ث": "s", "ج": "j", "ح": "h", "خ": "x", "د": "d", "ذ": "z", "ر": "r", "ز": "z", "س": "s", "ش": "sh", "ص": "s", "ض": "d", "ط": "t", "ظ": "z", "ع": "‘", "غ": "g‘", "ف": "f", "ق": "q", "ك": "k", "ل": "l", "م": "m", "ن": "n", "ه": "h", "و": "v", "ي": "y", "َ": "a", "ُ": "u", "ِ": "i", "ں": "n", "۾": "m" };
  const HR = { "َ": ["fatha", "a"], "ُ": ["zamma", "u"], "ِ": ["kasra", "i"] }, isC = (c) => NM[c] !== undefined;
  const runs = (p) => { const r = []; for (let i = 0; i < p.length;) { let j = i; while (p[j] === p[i]) j++; r.push([p[i], j - i, i]); i = j; } return r; };
  function arab(p, [a, b]) { // tovush yozuvi → harakatli arabcha so‘z, xato joyi rangli
    const R = runs(p); let o = "";
    R.forEach(([c, n, i], k) => { const nx = R[k + 1] && R[k + 1][0]; let t = ""; if (c === "ڇ") return; if (c === "ا") t = "ا"; else if (c === "ۥ") t = "و"; else if (c === "ۦ") t = "ي"; else if (HR[c]) t = c; else { const q = c === "ں" ? "ن" : c === "۾" ? "م" : c; if (!isC(q)) return; t = q + (n > 1 ? "ّ" : !nx || !HR[nx] ? (nx === "ڇ" || c === "ں" || c === "۾" || !HR[nx] ? "ْ" : "") : ""); }
      o += i < b && i + n > a ? `<span class="hi">${t}</span>` : t; });
    return o || "—";
  }
  const latin = (p) => runs(p).map(([c, n], i) => (LT[c] || "") + (i && n > 1 && isC(c) ? LT[c] : "")).join(""), first = (s) => [...(s || "")].find(isC), vow = (s) => [...(s || "")].find((c) => HR[c]);
  const dots = (n, all) => `<div class="ov-m">${Array.from({ length: all }, (_, i) => `<i class="${i < n ? "o" : ""}"></i>`).join("")}</div>`;
  function explain(x) {
    const w = el(x.word), b = w ? w.innerHTML : "", bt = w ? w.textContent.trim() : "", nxt = el(x.word + 1), a = arab(x.hw, x.hm), e = first(x.exp), g = first(x.got), q = (c) => `«${c}»`, nm = (c) => c ? `${NM[c]} ${q(c)}` : "—", o = { a, b, as: latin(x.hw) || "o‘qilmadi", bs: latin(x.ew) };
    const after = nxt ? first(REF.w[x.word + 1][0][0]) : "";
    switch (x.type) {
      case "soz": { const c = x.many || 1, L = Array.from({ length: c }, (_, i) => el(x.word + i)).filter(Boolean), whole = c > 1 && c >= OFF[ayahOf(x.word)] - OFF[ayahOf(x.word) - 1]; if (c > 1) return { ...o, k: whole ? "Oyat o‘qilmadi" : `${c} ta so‘z tushib qoldi`, a: "—", as: "o‘qilmadi", b: L.slice(0, 3).map((q) => q.innerHTML).join(" ") + (c > 3 ? " …" : ""), bs: whole ? "butun oyat" : `${c} ta so‘z`, t: `<b>Tuzatish:</b> ${whole ? "bu oyat o‘tkazib yuborildi. Uni boshidan o‘qing." : "bu so‘zlar o‘qilmay qoldi. Oyatni ular bilan birga o‘qing."}` }; }
      case "soz1": return { ...o, k: "So‘z tushib qoldi", a: "—", as: "o‘qilmadi", t: `<b>Tuzatish:</b> ${bt} (${latin(x.ew)}) so‘zi o‘qilmay qoldi. Oyatni shu so‘z bilan birga o‘qing.` };
      case "harf": return e && g && e !== g ? { ...o, k: "Harf almashdi", as: nm(g), bs: nm(e), t: `<b>Mahraji:</b> ${q(e)} ${MX[e]}. ${q(g)} esa ${MX[g]}.` } : { ...o, k: "Boshqacha o‘qildi", t: `<b>Tuzatish:</b> bu joy «${latin(x.ew)}» deb o‘qiladi. To‘g‘risini eshitib, takrorlang.` };
      case "harakat": { const p = vow(x.exp), r = vow(x.got); return { ...o, k: r ? "Harakat xato" : "Harakat tushib qoldi", t: p && r ? `<b>Tuzatish:</b> bu yerda ${HR[p][0]} — «${HR[p][1]}» o‘qiladi, siz ${HR[r][0]} — «${HR[r][1]}» o‘qidingiz.` : `<b>Tuzatish:</b> bu yerda ${p ? HR[p][0] + " — «" + HR[p][1] + "» o‘qiladi" : "harakat bor"}.` }; }
      case "tushdi": return { ...o, k: "Harf tushib qoldi", t: `<b>Tuzatish:</b> ${e ? `${nm(e)} o‘qilmay qoldi: u ${MX[e]}` : "shu joydagi cho‘ziq tovush o‘qilmay qoldi"}.` };
      case "qoshildi": return { ...o, k: "Ortiqcha tovush qo‘shildi", t: `<b>Tuzatish:</b> bu yerda «${latin(x.got || "")}» tovushi yo‘q. So‘z «${latin(x.ew)}» deb o‘qiladi.` };
      case "mad": { const n = x.need, h = Math.max(0, Math.min(n - 1, Math.round(x.rel || 0))); return { ...o, k: "Mad qisqa bo‘ldi", a: b, as: `${h || 0} harakat atrofida`, bs: `${n === 4 ? "4–5" : n} harakat`, ma: dots(h, n), mb: dots(n, n), t: `<b>Tuzatish:</b> ${{ NormalMaddRule: "tabiiy mad, 2 harakat", MonfaselMaddRule: "ajralgan mad (munfasil), 4–5 harakat", LazemMaddRule: "lozim mad, 6 harakat" }[x.rule] || "qo‘shilgan mad (muttasil), 4–5 harakat"} cho‘ziladi.` }; }
      case "ixfo": return { ...o, k: "Tajvid: ixfo qilinmadi", a: b, as: "«ن» ochiq o‘qildi", bs: "«ن» yashiriladi", t: "<b>Tuzatish:</b> tilni milkka tegizmay, «n» tovushini burundan 2 harakat cho‘zib, keyingi harfga o‘ting." };
      case "iqlob": return { ...o, k: "Tajvid: iqlob qilinmadi", a: b, as: "«ن» ochiq o‘qildi", bs: "«م»ga aylanadi", t: "<b>Tuzatish:</b> «ب» oldidan «ن» tovushi «م» bo‘lib, burundan 2 harakat cho‘ziladi." };
      case "gunna": return { ...o, k: "Tajvid: g‘unna qisqa", a: b, as: "qisqa o‘qildi", bs: "2 harakat", ma: dots(1, 2), mb: dots(2, 2), t: `<b>Tuzatish:</b> tashdidli ${q(x.char || "ن")} burundan 2 harakat cho‘zib o‘qiladi.` };
      case "idgom": return { ...o, k: "Tajvid: idg‘om qilinmadi", a: b, as: "ajratib o‘qildi", bs: "qo‘shib o‘qiladi", t: `<b>Tuzatish:</b> «ن» tovushi keyingi ${after ? q(after) : "harf"}ga singib, bitta tashdidli harf bo‘lib o‘qiladi.` };
      case "qalqala": { const c = [...(x.ew || x.exp || "")].reverse().find((y) => "قطبجد".includes(y)); return { ...o, k: "Tajvid: qalqala yo‘q", a: b, as: "tebranishsiz", bs: "tebranib chiqadi", t: `<b>Tuzatish:</b> sukunli ${c ? q(c) : "harf"} yengil qaytarib, tebratib o‘qiladi. Unga «a» yoki «i» qo‘shilmaydi.` }; }
      case "tashdid": return { ...o, k: "Tashdid o‘qilmadi", as: latin(x.hw), t: `<b>Tuzatish:</b> ${nm(x.char)} ikkilantirib, bosib o‘qiladi.` };
    }
    return { ...o, k: "Xato", t: "" };
  }
})();
