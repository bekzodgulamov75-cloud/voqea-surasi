/* O‘qi — ilova ichidagi oynalar: uiAlert / uiConfirm / uiPrompt / uiDate (hammasi Promise qaytaradi).
   Telefonning tizim oynalari (alert, confirm, prompt, sana tanlagich) o‘rniga ishlatiladi:
   ko‘rinishi va shaffofligi ilovaniki (--g-a, --g-blur), tugmalar va kalendar o‘zbekcha. */
(function () {
  const css = `
.dlg-back{position:fixed;inset:0;z-index:900;background:rgba(0,0,0,.45);opacity:0;transition:opacity .2s ease;-webkit-backdrop-filter:blur(2px);backdrop-filter:blur(2px)}
html.glass .dlg-back{background:var(--backdrop,rgba(0,0,0,.22))}
.dlg{position:fixed;left:50%;top:50%;z-index:901;width:min(340px,calc(100vw - 36px));max-height:calc(100vh - 40px);overflow:auto;box-sizing:border-box;padding:20px 18px 16px;border-radius:22px;
  background:var(--card);color:var(--text);border:1px solid var(--border);box-shadow:0 20px 50px rgba(0,0,0,.28);font-family:inherit;
  opacity:0;transform:translate(-50%,-46%) scale(.96);transition:opacity .18s ease,transform .24s cubic-bezier(.2,.8,.2,1)}
html.glass .dlg{background:var(--g-a);border-color:var(--glass-border);box-shadow:var(--glass-edge),0 20px 50px rgba(0,0,0,.22);-webkit-backdrop-filter:var(--g-blur);backdrop-filter:var(--g-blur)}
.dlg-back.on{opacity:1}
.dlg.on{opacity:1;transform:translate(-50%,-50%) scale(1)}
.dlg-t{font-size:17px;font-weight:750;line-height:1.35;letter-spacing:-.1px;text-align:center;white-space:pre-line;overflow-wrap:anywhere}
.dlg-d{margin-top:6px;font-size:14px;line-height:1.45;color:var(--text-2);text-align:center;white-space:pre-line;overflow-wrap:anywhere}
.dlg-in{display:block;width:100%;box-sizing:border-box;height:48px;margin-top:14px;border-radius:14px;border:1px solid var(--border);background:var(--card-2);color:var(--text);font:inherit;font-size:20px;font-weight:700;text-align:center;padding:0 12px;outline:none;-webkit-appearance:none;appearance:none}
.dlg-in:focus{border-color:var(--accent)}
html.glass .dlg-in{background:var(--g-a);border-color:var(--glass-border)}
html.glass .dlg-in:focus{border-color:var(--accent)}
.dlg-err{min-height:18px;margin-top:6px;font-size:13px;font-weight:650;text-align:center;color:#c8402f}
[data-theme="dark"] .dlg-err{color:#ff7a6a}
.dlg-btns{display:flex;gap:8px;margin-top:18px}
.dlg-b{flex:1;min-width:0;height:46px;padding:0 10px;border-radius:14px;border:1px solid var(--border);background:var(--card-2);color:var(--text);font:inherit;font-size:15px;font-weight:700;cursor:pointer;-webkit-tap-highlight-color:transparent}
html.glass .dlg-b{background:var(--g-a);border-color:var(--glass-border)}
.dlg-b.pri,html.glass .dlg-b.pri{background:var(--accent);border-color:var(--accent);color:var(--on-accent)}
.dlg-b.red,html.glass .dlg-b.red{background:#d64535;border-color:#d64535;color:#fff}
[data-theme="dark"] .dlg-b.red{background:#d9503f;border-color:#d9503f}
.dlg-b:disabled{opacity:.45;cursor:default}
.dlg-b:active:not(:disabled){transform:scale(.98)}
.dlg-b:focus{outline:none}
.dlg-b:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.dlg.dlg-cal{width:min(360px,calc(100vw - 28px));padding:16px 14px 14px}
.cal-nav{display:flex;align-items:center;gap:6px;margin-top:10px}
.cal-m{flex:1;text-align:center;font-size:16px;font-weight:750}
.cal-arr{width:38px;height:38px;border-radius:12px;border:1px solid var(--border);background:var(--card-2);color:var(--accent);font:inherit;font-size:22px;font-weight:700;line-height:1;cursor:pointer;padding:0}
html.glass .cal-arr{background:var(--g-a);border-color:var(--glass-border)}
.cal-arr:disabled{opacity:.3;cursor:default}
.cal-wd,.cal-g{display:grid;grid-template-columns:repeat(7,1fr);gap:2px;text-align:center}
.cal-wd{margin-top:10px;font-size:12px;font-weight:750;color:var(--muted)}
.cal-wd span{padding:4px 0}
.cal-wd span:nth-child(7){color:var(--accent)}
.cal-d{position:relative;height:40px;border:0;border-radius:50%;background:transparent;color:var(--text);font:inherit;font-size:15.5px;font-weight:600;cursor:pointer;padding:0;-webkit-tap-highlight-color:transparent}
.cal-d.today{box-shadow:inset 0 0 0 1.5px var(--accent);color:var(--accent);font-weight:800}
.cal-d.mk::after{content:"";position:absolute;left:50%;bottom:5px;width:5px;height:5px;margin-left:-2.5px;border-radius:50%;background:var(--accent)}
.cal-d.on{background:var(--accent);color:var(--on-accent);box-shadow:none;font-weight:800}
.cal-d.on::after{background:var(--on-accent)}
.cal-d:disabled{opacity:.28;cursor:default}
.cal-sel{margin-top:10px;min-height:20px;text-align:center;font-size:14px;font-weight:650;color:var(--text-2)}
`;
  const st = document.createElement("style");
  st.textContent = css;
  document.head.appendChild(st);

  const MON = ["Yanvar", "Fevral", "Mart", "Aprel", "May", "Iyun", "Iyul", "Avgust", "Sentabr", "Oktabr", "Noyabr", "Dekabr"];
  const MON_L = MON.map(m => m.toLowerCase());
  const WD = ["Du", "Se", "Ch", "Pa", "Ju", "Sh", "Ya"];
  const WD_L = ["yakshanba", "dushanba", "seshanba", "chorshanba", "payshanba", "juma", "shanba"];

  const mk = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const iso = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const parse = s => { const p = String(s).split("-").map(Number); return new Date(p[0], p[1] - 1, p[2]); };
  const fmtDay = s => { const d = parse(s); return `${d.getDate()}-${MON_L[d.getMonth()]} ${d.getFullYear()}, ${WD_L[d.getDay()]}`; };

  // bir vaqtda faqat bitta oyna: keyingisi navbatda turadi
  let busy = false;
  const queue = [];
  function show(build) {
    return new Promise(res => {
      const run = () => {
        busy = true;
        build(v => { res(v); busy = false; const n = queue.shift(); if (n) n(); });
      };
      if (busy) queue.push(run); else run();
    });
  }

  function mount(done, cancelVal, extra) {
    const back = mk("div", "dlg-back"), box = mk("div", "dlg" + (extra ? " " + extra : ""));
    box.setAttribute("role", "alertdialog");
    box.setAttribute("aria-modal", "true");
    document.body.append(back, box);
    let closed = false;
    const key = e => {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(cancelVal); }
      else if (e.key === "Enter" && box.okBtn && !(e.target && e.target.tagName === "BUTTON")) { e.preventDefault(); box.okBtn.click(); }
    };
    const close = v => {
      if (closed) return;
      closed = true;
      document.removeEventListener("keydown", key, true);
      back.classList.remove("on");
      box.classList.remove("on");
      setTimeout(() => { back.remove(); box.remove(); }, 230);
      done(v);
    };
    document.addEventListener("keydown", key, true);
    back.addEventListener("click", () => close(cancelVal));
    requestAnimationFrame(() => requestAnimationFrame(() => { back.classList.add("on"); box.classList.add("on"); }));
    return { box, close };
  }
  function head(box, o) {
    if (o.title) box.append(mk("div", "dlg-t", o.title));
    if (o.text) box.append(mk("div", "dlg-d", o.text));
  }
  function buttons(box, list) {
    const row = mk("div", "dlg-btns");
    list.forEach(b => {
      const x = mk("button", "dlg-b" + (b.cls ? " " + b.cls : ""), b.label);
      x.type = "button";
      x.addEventListener("click", b.on);
      if (b.ok) box.okBtn = x;
      row.append(x);
    });
    box.append(row);
  }
  const opts = (o, more) => (typeof o === "string" ? Object.assign({ title: o }, more) : Object.assign({}, o));

  // uiAlert("Xabar") yoki uiAlert({ title, text, ok })
  window.uiAlert = (o, more) => { o = opts(o, more); return show(done => {
    const { box, close } = mount(done, undefined);
    head(box, o);
    buttons(box, [{ label: o.ok || "Yaxshi", cls: "pri", ok: true, on: () => close() }]);
  }); };

  // uiConfirm({ title, text, ok, no, danger }) -> true / false
  window.uiConfirm = (o, more) => { o = opts(o, more); return show(done => {
    const { box, close } = mount(done, false);
    head(box, o);
    buttons(box, [
      { label: o.no || "Bekor qilish", on: () => close(false) },
      { label: o.ok || "Ha", cls: o.danger ? "red" : "pri", ok: true, on: () => close(true) }
    ]);
  }); };

  // uiPrompt({ title, text, value, numeric, placeholder, ok, validate(v) -> xato matni yoki "" }) -> matn / null
  window.uiPrompt = (o, more) => { o = opts(o, more); return show(done => {
    const { box, close } = mount(done, null);
    head(box, o);
    const inp = mk("input", "dlg-in");
    inp.type = "text";
    if (o.numeric) { inp.inputMode = "numeric"; inp.pattern = "[0-9]*"; }
    inp.autocomplete = "off";
    inp.value = o.value != null ? String(o.value) : "";
    if (o.placeholder) inp.placeholder = o.placeholder;
    const err = mk("div", "dlg-err");
    box.append(inp, err);
    inp.addEventListener("input", () => { err.textContent = ""; });
    buttons(box, [
      { label: o.no || "Bekor qilish", on: () => close(null) },
      { label: o.ok || "Saqlash", cls: "pri", ok: true, on: () => {
        const v = inp.value.trim();
        const bad = o.validate ? o.validate(v) : "";
        if (bad) { err.textContent = bad; inp.focus(); return; }
        close(v);
      } }
    ]);
    try { inp.focus({ preventScroll: true }); inp.select(); } catch (e) {}
  }); };

  // uiDate({ title, value, max, today, marked: [iso…], ok }) -> "YYYY-MM-DD" / null
  window.uiDate = o => { o = Object.assign({}, o); return show(done => {
    const { box, close } = mount(done, null, "dlg-cal");
    const max = o.max || "", today = o.today || o.max || iso(new Date()), marked = o.marked || [];
    let sel = o.value || "";
    const view = parse(sel || today);
    view.setDate(1);
    if (o.title) box.append(mk("div", "dlg-t", o.title));
    const nav = mk("div", "cal-nav"), prev = mk("button", "cal-arr", "‹"), lab = mk("div", "cal-m"), next = mk("button", "cal-arr", "›");
    prev.type = next.type = "button";
    prev.setAttribute("aria-label", "Oldingi oy");
    next.setAttribute("aria-label", "Keyingi oy");
    nav.append(prev, lab, next);
    const wd = mk("div", "cal-wd");
    WD.forEach(w => wd.append(mk("span", null, w)));
    const grid = mk("div", "cal-g"), info = mk("div", "cal-sel");
    box.append(nav, wd, grid, info);
    buttons(box, [
      { label: o.no || "Bekor qilish", on: () => close(null) },
      { label: o.ok || "Tanlash", cls: "pri", ok: true, on: () => { if (sel) close(sel); } }
    ]);
    function draw() {
      const y = view.getFullYear(), m = view.getMonth();
      lab.textContent = `${MON[m]} ${y}`;
      grid.textContent = "";
      const lead = (view.getDay() + 6) % 7, n = new Date(y, m + 1, 0).getDate();
      for (let i = 0; i < lead; i++) grid.append(mk("span"));
      for (let d = 1; d <= n; d++) {
        const s = iso(new Date(y, m, d)), b = mk("button", "cal-d", String(d));
        b.type = "button";
        b.dataset.d = s;
        if (max && s > max) b.disabled = true;
        if (s === today) b.classList.add("today");
        if (marked.includes(s)) b.classList.add("mk");
        if (s === sel) b.classList.add("on");
        grid.append(b);
      }
      next.disabled = !!(max && iso(new Date(y, m + 1, 1)) > max);
      info.textContent = sel ? fmtDay(sel) : "Kunni tanlang";
      box.okBtn.disabled = !sel;
    }
    grid.addEventListener("click", e => {
      const b = e.target.closest(".cal-d");
      if (!b || b.disabled) return;
      sel = b.dataset.d;
      draw();
    });
    prev.addEventListener("click", () => { view.setMonth(view.getMonth() - 1); draw(); });
    next.addEventListener("click", () => { if (!next.disabled) { view.setMonth(view.getMonth() + 1); draw(); } });
    draw();
  }); };
  // uiPanel({ title, text, cls, build(box, close) }) — o'zi tuziladigan oyna; close(qiymat) bilan yopiladi (tashqarisi -> null)
  window.uiPanel = o => show(done => {
    const { box, close } = mount(done, null, o.cls);
    head(box, o);
    o.build(box, close, list => buttons(box, list));
  });
  window.uiFmtDay = fmtDay;
})();
