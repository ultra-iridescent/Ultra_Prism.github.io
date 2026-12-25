/* Violet Cypher 6.6 - panneau HTML (CEP) pour After Effects et Premiere Pro : bibliotheque d'effets (recherche, favoris, recents, apercus), palette, preréglages */
(function () {
  "use strict";
  var cep = window.__adobe_cep__;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // ------------------------------------------------------------ hote
  var host = "";
  try { host = JSON.parse(cep.getHostEnvironment()).appName; } catch (e) { host = ""; }
  var extPath = "";
  try {
    extPath = decodeURI(cep.getSystemPath("extension"));
    extPath = extPath.replace(/^file:\/\/\//, navigator.platform.indexOf("Win") === 0 ? "" : "/").replace(/^file:\/\//, "");
  } catch (e) {}
  function evalScript(code, cb) {
    if (!cep) { if (cb) cb("EvalScript error."); return; }
    cep.evalScript(code, function (r) { if (cb) cb(r); });
  }
  function parse(r) {
    if (!r || r === "EvalScript error." || r === "undefined") return { ok: false, err: r === "EvalScript error." ? "Erreur du script hote." : "" };
    try { return JSON.parse(r); } catch (e) { return { ok: false, err: String(r) }; }
  }

  // ------------------------------------------------------------ toast
  var toastT;
  function toast(msg, bad) {
    var t = $("#toast");
    t.textContent = msg;
    t.className = "show" + (bad ? " err" : "");
    clearTimeout(toastT);
    toastT = setTimeout(function () { t.className = bad ? "err" : ""; }, bad ? 6000 : 2200);
  }

  // ------------------------------------------------------------ reglages memorises
  var root, PREFIX;
  function store(k, v) { try { localStorage.setItem(PREFIX + k, v); } catch (e) {} }
  function load(k) { try { return localStorage.getItem(PREFIX + k); } catch (e) { return null; } }
  function restore() {
    $$("[data-k]", root).forEach(function (el) {
      var v = load(el.dataset.k);
      if (v === null || el.tagName === "SELECT" && el.id) return;      // listes dynamiques : restaurees apres chargement
      if (el.type === "checkbox") el.checked = v === "1"; else el.value = v;
    });
    $$("[data-k]", root).forEach(function (el) {
      var save = function () { store(el.dataset.k, el.type === "checkbox" ? (el.checked ? "1" : "0") : el.value); paletteVars(); };
      el.addEventListener("change", save);
      if (el.type === "color" || el.tagName === "TEXTAREA" || el.type === "text") el.addEventListener("input", save);
    });
    paletteVars();
  }
  function paletteVars() {
    ["c1", "c2", "acc"].forEach(function (k) {
      var el = $('[data-k="' + k + '"]', root);
      if (el) document.documentElement.style.setProperty("--" + k, el.value);
    });
    if (root && root.id === "ae") syncMirrors();
  }
  function hex2rgb(h) {
    h = h.replace("#", "");
    return [parseInt(h.substr(0, 2), 16) / 255, parseInt(h.substr(2, 2), 16) / 255, parseInt(h.substr(4, 2), 16) / 255].map(function (x) { return Math.round(x * 1000) / 1000; });
  }
  function gather(extra) {
    var p = {};
    $$("[data-k]", root).forEach(function (el) {
      var k = el.dataset.k, v;
      if (el.type === "checkbox") v = el.checked;
      else if (el.type === "color") v = hex2rgb(el.value);
      else if (el.type === "number") v = parseFloat(el.value);
      else if (el.tagName === "SELECT" && el.dataset.val) v = parseInt(el.value, 10);
      else if (el.tagName === "SELECT" && el.id) v = el.selectedIndex;
      else v = el.value;
      p[k] = v;
    });
    if (p.text !== undefined) p.lines = p.text.split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean);
    if (p.sp0n !== undefined) {
      p.speakers = [0, 1, 2, 3].map(function (i) { return { name: p["sp" + i + "n"], col: p["sp" + i + "c"] }; });
    }
    if (extra) for (var k in extra) p[k] = extra[k];
    return p;
  }

  // ------------------------------------------------------------ AFTER EFFECTS (v5.6 : bibliotheque unique)
  // catalogue : a = action MKX, n = nom, c = categorie, k = mots de recherche, img = apercu tire des videos de reference,
  // v = video du passage d'origine, arg = parametres fixes, sel = demande un calque selectionne
  var FX = window.VC_EFFETS || [];   // effets.js
  function fxId(f) { return f.a + (f.arg ? ":" + f.arg.type : ""); }
  function fxById(id) { for (var i = 0; i < FX.length; i++) if (fxId(FX[i]) === id) return FX[i]; return null; }
  function norm(s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); }
  function getList(k) { try { return JSON.parse(load(k) || "[]"); } catch (e) { return []; } }
  function setList(k, a) { store(k, JSON.stringify(a)); }

  // ------------------------------------------------------------ v6.5 : champs des fenetres du moteur (plus jamais de fenetre After Effects : elles figeaient AE)
  // Le moteur renvoie { ask: { id, title, intro, fields } } ; on affiche les champs dans le panneau puis on relance l'effet avec opts.
  function askFiles(multi, title) {
    try {
      var last = load("lastdir") || "";
      var r = window.cep.fs.showOpenDialogEx(!!multi, false, title || "Choisis une image", last, ["png", "jpg", "jpeg", "psd", "gif", "tif", "tiff", "bmp", "webp", "mp4", "mov"], "Images et vidéos");
      var out = (r && r.data) ? r.data : [];
      if (out.length) { var d = String(out[0]).replace(/[\\\/][^\\\/]*$/, ""); if (d) store("lastdir", d); }
      return out;
    } catch (e) { return []; }
  }
  function baseName(p) { return String(p).replace(/\\/g, "/").split("/").pop(); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }
  function btn(txt, title, fn, cls) { var b = el("button", cls, txt); b.type = "button"; if (title) b.title = title; if (fn) b.addEventListener("click", fn); return b; }
  var askN = 0;
  // construit les champs dans container ; renvoie { cle: lecteur }
  function askFields(container, fields) {
    var getters = {};
    fields.forEach(function (f) {
      var id = "ask_" + (++askN), half = /^(num|color|pos|check)$/.test(f.t) || (f.t === "select" && (f.o || []).length < 7);
      var row = el("div", "askrow" + (half ? " half" : ""));
      if (f.t === "check") {
        var lb = el("label", "askcheck"), cb = el("input"); cb.type = "checkbox"; cb.id = id; cb.checked = !!f.d;
        lb.appendChild(cb); lb.appendChild(document.createTextNode(f.l)); row.appendChild(lb); getters[f.k] = function () { return cb.checked; };
      } else if (f.t === "list") {
        var rows = [], sel = null, head = el("div", "asklab"), cnt = el("span", "cnt");
        head.append(document.createTextNode(f.l), cnt); row.appendChild(head);
        if (f.sel > 0) { var ls = el("label", "askcheck selpill"); sel = el("input"); sel.type = "checkbox"; sel.checked = true; ls.appendChild(sel); ls.appendChild(document.createTextNode("Commencer par les " + f.sel + " calque" + (f.sel > 1 ? "s" : "") + " sélectionné" + (f.sel > 1 ? "s" : ""))); row.appendChild(ls); }
        var list = el("div", "asklist"); row.appendChild(list);
        var addImgs = function () { askFiles(true, "Choisis une ou plusieurs images").forEach(function (pth) { rows.push({ name: baseName(pth).replace(/\.[^.]+$/, ""), path: pth }); }); paint(); };
        var paint = function () {
          list.innerHTML = ""; cnt.textContent = rows.length ? rows.length + "" : "";
          rows.forEach(function (r, j) {
            var it = el("div", "askitem"), nm = el("input"); nm.type = "text"; nm.value = r.name; nm.placeholder = "Nom"; nm.setAttribute("aria-label", "Nom " + (j + 1)); nm.addEventListener("input", function () { r.name = nm.value; });
            var th = thumbBtn(r.path, "Changer l'image", function () { var a = askFiles(false, "Image pour " + (r.name || "l'objet")); if (a.length) { r.path = a[0]; paint(); } });
            var ac = el("span", "itacts");
            ac.append(btn("↑", "Monter", function () { if (j > 0) { rows.splice(j - 1, 0, rows.splice(j, 1)[0]); paint(); } }, "mini"),
              btn("↓", "Descendre", function () { if (j < rows.length - 1) { rows.splice(j + 1, 0, rows.splice(j, 1)[0]); paint(); } }, "mini"),
              btn("✕", "Retirer", function () { rows.splice(j, 1); paint(); }, "mini del"));
            it.append(th, nm, ac); list.appendChild(it);
          });
        };
        var add = btn("", "Ajouter une ou plusieurs images (ou glisse-les ici)", addImgs, "dropadd");
        add.append(el("b", "", "＋ Ajouter des images"), el("small", "", "Clique ou glisse tes fichiers ici · PNG, JPG, PSD, vidéo"));
        var onDrop = function (e) { e.preventDefault(); add.classList.remove("over"); var fl = (e.dataTransfer && e.dataTransfer.files) || [];
          for (var q = 0; q < fl.length; q++) { var pth = fl[q].path || ""; if (pth && /\.(png|jpe?g|psd|gif|tiff?|bmp|webp|mp4|mov)$/i.test(pth)) rows.push({ name: baseName(pth).replace(/\.[^.]+$/, ""), path: pth }); } paint(); };
        [add, list].forEach(function (z) { z.addEventListener("dragover", function (e) { e.preventDefault(); add.classList.add("over"); }); z.addEventListener("dragleave", function () { add.classList.remove("over"); }); z.addEventListener("drop", onDrop); });
        row.append(add, btn("＋ " + (f.empty ? f.empty.replace(/^\+\s*/, "") : "Ligne sans image"), "", function () { rows.push({ name: "Objet " + (rows.length + 1), path: "" }); paint(); setTimeout(function () { var ins = list.querySelectorAll("input"); if (ins.length) ins[ins.length - 1].select(); }, 0); }, "linkbtn"));
        paint();
        getters[f.k] = function () { return rows.map(function (r) { return { name: r.name, path: r.path || "" }; }); };
        if (sel) getters[f.k + "_sel"] = function () { return sel.checked; };
      } else if (f.t === "font") {
        row.className = "askrow"; row.appendChild(el("label", "asklab", f.l));
        var fp = fontPicker(String(f.d || ""), true); row.appendChild(fp.el);
        getters[f.k] = function () { return fp.value() || String(f.d || ""); };
      } else {
        var l = el("label", "asklab", f.l); l.htmlFor = id; row.appendChild(l);
        var e;
        if (f.t === "select" || f.t === "font" || f.t === "pos") {
          e = el("select"); e.id = id;
          (f.o || []).forEach(function (op, k) { var o = el("option", "", op); o.value = f.t === "font" ? op : String(k); e.appendChild(o); });
          e.value = f.t === "font" ? String(f.d) : String(f.d || 0);
          getters[f.k] = function () { return f.t === "font" ? e.value : parseInt(e.value, 10); };
        } else if (f.t === "color") {
          e = el("input"); e.type = "color"; e.id = id; e.value = /^#[0-9a-f]{6}$/i.test(f.d) ? f.d : "#ffffff";
          getters[f.k] = function () { return e.value; };
        } else if (f.t === "file") {
          e = el("div", "filerow"); var path = f.d || "";
          var pick = function () { var a = askFiles(false, f.l); if (a.length) { path = a[0]; upd(); } };
          var upd = function () { e.innerHTML = ""; var bt = btn(path ? baseName(path) : "Choisir une image…", path || "", pick, "fname"); bt.id = id;
            e.append(thumbBtn(path, "Choisir une image", pick), bt); if (path) e.appendChild(btn("✕", "Aucune image", function () { path = ""; upd(); }, "mini del")); };
          upd();
          getters[f.k] = function () { return path; };
        } else {
          e = el("input"); e.type = f.t === "num" ? "number" : "text"; e.id = id; e.value = f.d === undefined || f.d === null ? "" : f.d; if (f.t === "num") e.step = "any";
          getters[f.k] = function () { return f.t === "num" ? parseFloat(e.value) : e.value; };
        }
        if (f.h) e.title = f.h;
        row.appendChild(e);
      }
      container.appendChild(row);
    });
    return getters;
  }
  function fileUrl2(p) { return encodeURI("file:///" + String(p).replace(/\\/g, "/")).replace(/#/g, "%23"); }
  function thumbBtn(path, title, fn) {
    var b = btn("", title, fn, "thumbb");
    if (path && /\.(png|jpe?g|gif|webp|bmp)$/i.test(path)) { var im = el("img"); im.alt = ""; im.src = fileUrl2(path); im.onerror = function () { this.remove(); b.textContent = "IMG"; }; b.appendChild(im); }
    else b.textContent = path ? (/\.(mp4|mov|webm)$/i.test(path) ? "VID" : (/\.psd$/i.test(path) ? "PSD" : "IMG")) : "＋";
    if (!path) b.classList.add("empty");
    return b;
  }
  var FONTS = null;
  try { FONTS = JSON.parse(localStorage.getItem("mk.fonts") || "null"); } catch (e) { FONTS = null; }
  var FONT_FALLBACK = [["Montserrat", [["Black", "Montserrat-Black"], ["Black Italic", "Montserrat-BlackItalic"], ["ExtraBold", "Montserrat-ExtraBold"]]], ["Lilita One", [["Regular", "LilitaOne"]]], ["Fredoka", [["Bold", "Fredoka-Bold"]]],
    ["Pixelify Sans", [["Bold", "PixelifySans-Bold"]]], ["Press Start 2P", [["Regular", "PressStart2P-Regular"]]], ["M PLUS 1p", [["Black", "MPLUS1p-Black"]]], ["Cinzel", [["Black", "CinzelRoman-Black"]]], ["Bevan", [["Regular", "Bevan-Regular"]]], ["Fira Sans", [["Regular", "FiraSans-Regular"]]]];
  function fontList() { return FONTS && FONTS.length ? FONTS : FONT_FALLBACK.map(function (x) { return { f: x[0], s: x[1] }; }); }
  function loadFonts(cb) {
    evalScript("MKX_run('polices','{}')", function (r) {
      var res = parse(r); if (!res.ok || !res.fonts) return;
      FONTS = res.fonts; try { localStorage.setItem("mk.fonts", JSON.stringify(FONTS)); } catch (e) {}
      if (cb) cb();
    });
  }
  var WEIGHTS = [[/hairline|thin/i, 100], [/extra ?light|ultra ?light/i, 200], [/light/i, 300], [/medium/i, 500], [/semi ?bold|demi/i, 600], [/extra ?bold|ultra ?bold/i, 800], [/black|heavy/i, 900], [/bold/i, 700]];
  function weightOf(st) { for (var i = 0; i < WEIGHTS.length; i++) if (WEIGHTS[i][0].test(st)) return WEIGHTS[i][1]; return 400; }
  // ps = nom PostScript choisi ("" = police de l'effet) ; noAuto : pas de choix "Auto"
  function fontPicker(ps, noAuto, onChange) {
    var wrap = el("div", "fontpick"), fam = el("select", "fpfam"), sty = el("select", "fpsty"), prev = el("div", "fpprev", "Aa Bb Cc 123 — Le jeu continue !");
    fam.setAttribute("aria-label", "Famille de police"); sty.setAttribute("aria-label", "Graisse / style");
    var L = fontList(), cur = { f: -1, s: 0 };
    L.forEach(function (x, i) { x.s.forEach(function (s, j) { if (s[1] === ps) { cur.f = i; cur.s = j; } }); });
    if (ps && cur.f < 0) { L = L.concat([{ f: ps, s: [["", ps]] }]); cur.f = L.length - 1; }
    if (!noAuto) { var o0 = el("option", "", "Auto (police de l'effet)"); o0.value = "-1"; fam.appendChild(o0); }
    L.forEach(function (x, i) { var o = el("option", "", x.f); o.value = String(i); fam.appendChild(o); });
    if (noAuto && cur.f < 0) cur.f = 0;
    fam.value = String(cur.f);
    var fillSty = function (keep) {
      sty.innerHTML = ""; var i = parseInt(fam.value, 10);
      if (i < 0) { sty.disabled = true; sty.appendChild(el("option", "", "—")); return; }
      sty.disabled = false;
      L[i].s.forEach(function (s, j) { var o = el("option", "", s[0] || "Normal"); o.value = String(j); sty.appendChild(o); });
      var k = keep !== undefined ? keep : 0;
      if (keep === undefined) L[i].s.forEach(function (s, j) { if (/^(regular|normal|book|roman)$/i.test(s[0])) k = j; });
      sty.value = String(k);
    };
    var value = function () { var i = parseInt(fam.value, 10); return i < 0 ? "" : L[i].s[parseInt(sty.value, 10) || 0][1]; };
    var show = function () {
      var i = parseInt(fam.value, 10);
      if (i < 0) { prev.style.fontFamily = ""; prev.style.fontWeight = ""; prev.style.fontStyle = ""; prev.classList.add("off"); }
      else { var s = L[i].s[parseInt(sty.value, 10) || 0][0] || ""; prev.classList.remove("off"); prev.style.fontFamily = '"' + L[i].f + '", "' + value() + '", sans-serif'; prev.style.fontWeight = weightOf(s); prev.style.fontStyle = /italic|oblique/i.test(s) ? "italic" : "normal"; }
    };
    fillSty(cur.f >= 0 ? cur.s : undefined); show();
    fam.addEventListener("change", function () { fillSty(); show(); if (onChange) onChange(value()); });
    sty.addEventListener("change", function () { show(); if (onChange) onChange(value()); });
    var g = el("div", "fprow"); g.append(fam, sty); wrap.append(g, prev);
    return { el: wrap, value: value };
  }
  function mountFontField() {
    var host = $("#fFontPick"), inp = $("#fFont"); if (!host || !inp) return;
    host.innerHTML = "";
    host.appendChild(fontPicker(inp.value, false, function (v) { inp.value = v; inp.dispatchEvent(new Event("change")); }).el);
  }
  function readGetters(g) { var v = {}; for (var k in g) v[k] = g[k](); return v; }
  // fenetre modale de secours (boutons des formulaires)
  function openAsk(ask, done) {
    var old = $("#askBox"); if (old) old.remove();
    var box = el("div", "askbox"); box.id = "askBox"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", ask.title);
    var card = el("form", "askcard"); box.appendChild(card);
    card.appendChild(el("h3", "", ask.title));
    if (ask.intro) card.appendChild(el("p", "hint", ask.intro));
    var getters = askFields(card, ask.fields);
    var acts = el("div", "askacts"), ok = el("button", "main", "Créer"); ok.type = "submit";
    var close = function () { box.remove(); document.removeEventListener("keydown", onKey); };
    var onKey = function (e) { if (e.key === "Escape") close(); };
    acts.append(btn("Annuler", "", close), ok); card.appendChild(acts);
    document.addEventListener("keydown", onKey);
    box.addEventListener("click", function (e) { if (e.target === box) close(); });
    card.addEventListener("submit", function (e) { e.preventDefault(); var v = readGetters(getters); close(); done(v); });
    document.body.appendChild(box);
    var first = card.querySelector("input, select, button"); if (first) first.focus();
  }
  function runAct(act, extra, label, b, done) {
    var p = gather(extra);
    if (b) b.classList.add("busy");
    evalScript("MKX_run(" + JSON.stringify(act) + "," + JSON.stringify(JSON.stringify(p)) + ")", function (r) {
      if (b) b.classList.remove("busy");
      var res = parse(r);
      if (res.ask) {
        if (S.f && S.act === act) { showAsk(res.ask); toast("Règle l'effet puis clique sur Appliquer."); }
        else openAsk(res.ask, function (v) { var e2 = {}; for (var k in (extra || {})) e2[k] = extra[k]; e2.opts = v; runAct(act, e2, label, b, done); });
        return;
      }
      if (res.ok) toast(res.msg || ("OK : " + label + "  (Ctrl+Z pour annuler)"));
      else toast(res.err || "Echec (aucune reponse d'After Effects).", true);
      if (res.ok && window.PRISM) PRISM.fait(label, function () { runAct(act, extra, label, null, done); });
      if (done) done(res);
      refreshTarget();
    });
  }

  // ------------------------------------------------------------ v6.6 : cartes (clic = fenetre de reglages ; ▶ = appliquer tout de suite)
  var META = window.VC_META || {};
  function metaOf(a) { var m = META[a]; return { f: m && m[0] ? m[0].split(" ") : [], ask: !!(m && (m[1] & 1)), sfx: !!(m && (m[1] & 2)), tip: m ? m[2] : "" }; }
  function varIdx(f) { var vi = parseInt(load("var_" + fxId(f)) || "0", 10); return f.v && vi >= 0 && vi < f.v.length ? vi : 0; }
  function actOf(f, vi) { return f.v ? f.v[vi].a : f.a; }
  function argOf(f, vi) { return f.v ? f.v[vi].arg : (f.arg || null); }
  function labelOf(f, vi) { return f.v ? f.n + " (" + f.v[vi].l + ")" : f.n; }
  function glyphOf(f) { return f.n.replace(/[^A-Za-z0-9ÀÉÈÊéèêàçÔô!?]/g, " ").trim().split(/\s+/).slice(0, 2).map(function (w) { return /^[0-9]+$/.test(w) ? w : w.charAt(0); }).join("").toUpperCase(); }
  function thumbOf(f) { return f.img ? "img/fx/" + f.img + ".jpg" : "img/thumbs/" + fxId(f).replace(/[^a-z0-9_]+/gi, "_") + ".png"; }
  function pushRecent(id) { var rec = getList("recents"), i = rec.indexOf(id); if (i >= 0) rec.splice(i, 1); rec.unshift(id); setList("recents", rec.slice(0, 8)); renderStrips(); }
  function toggleFav(id) { var fav = getList("favs"), i = fav.indexOf(id); if (i >= 0) fav.splice(i, 1); else fav.unshift(id); setList("favs", fav); renderStrips(); markFavs(); return i < 0; }
  function makeCard(f) {
    var id = fxId(f), b = el("button", "fxcard"); b.dataset.id = id;
    b.title = f.n + " : clic = réglages" + (f.sel ? "  (sélectionne d'abord le calque)" : "");
    var media = el("span", "fxmedia");
    if (f.css) { media.appendChild(el("i", "pv pv-" + f.css)); }
    else {
      var im = el("img"); im.alt = ""; im.loading = "lazy"; im.src = thumbOf(f);
      im.onerror = function () { this.remove(); media.classList.add("noimg"); };
      media.appendChild(im);
      if (f.img) { var v = el("video"); v.muted = true; v.loop = true; v.setAttribute("playsinline", ""); v.preload = "none"; v.dataset.src = "img/fx/" + f.img + ".webm"; media.appendChild(v); }
      media.appendChild(el("span", "glyph", glyphOf(f)));
    }
    if (f.sel) media.appendChild(el("span", "needsel", "calque"));
    if (f.v) media.appendChild(el("span", "nvar", f.v.length + " variantes"));
    var q = el("span", "quick", "▶"); q.setAttribute("role", "button"); q.title = "Appliquer tout de suite (réglages actuels)"; media.appendChild(q);
    var star = el("span", "star", "★"); star.title = "Favori"; star.setAttribute("role", "button");
    if (getList("favs").indexOf(id) >= 0) b.classList.add("fav");
    var pk = el("span", "pick"); pk.setAttribute("role", "checkbox"); pk.setAttribute("aria-checked", "false"); pk.setAttribute("aria-label", "Ajouter " + f.n + " a la pile"); pk.title = "Ajouter a la pile (plusieurs effets d'un coup)"; pk.tabIndex = 0;
    pk.addEventListener("click", function (e) { e.stopPropagation(); pileToggle(f); });
    pk.addEventListener("keydown", function (e) { if (e.key === " " || e.key === "Enter") { e.preventDefault(); e.stopPropagation(); pileToggle(f); } });
    media.appendChild(pk);
    b.append(media, el("span", "fxname", f.n), star);
    star.addEventListener("click", function (e) { e.stopPropagation(); toggleFav(id); });
    q.addEventListener("click", function (e) {
      e.stopPropagation(); var vi = varIdx(f), ex = {}, ag = argOf(f, vi), gv = genRead(id);
      if (ag) for (var kq in ag) ex[kq] = ag[kq]; if (gv) ex.gen = gv;
      runAct(actOf(f, vi), ex, labelOf(f, vi), b, function (res) { if (res.ok) pushRecent(id); });
    });
    b.addEventListener("click", function () { openFx(f); });
    var vid = media.querySelector("video");
    if (vid) {
      b.addEventListener("mouseenter", function () {
        if (!vid.getAttribute("src")) vid.setAttribute("src", vid.dataset.src);
        b.classList.add("playing"); try { var pr = vid.play(); if (pr && pr["catch"]) pr["catch"](function () {}); } catch (e) {}
      });
      b.addEventListener("mouseleave", function () { b.classList.remove("playing"); try { vid.pause(); vid.currentTime = 0; } catch (e) {} });
    }
    return b;
  }

  // ------------------------------------------------------------ v6.6 : fenetre de reglages d'un effet (dans le panneau)
  var S = { f: null, vi: 0, act: "", getters: null, tok: 0, askFields: null };
  var FGROUPS = [["Texte", ["text"]], ["Couleurs", ["c1", "c2", "acc"]], ["Police", ["font"]],
    ["Sous-titres", ["style", "anim", "ypct", "wps", "keys", "speakers"]],
    ["Options", ["dir", "tdir", "flashkind", "kind", "wtitle", "gridstyle", "corner", "arrowstyle", "shift", "chatgap", "chatwrap", "bubble", "badge"]],
    ["Timing", ["dur", "tdur", "sfx"]]];
  var COLN = { c1: ["Couleur 1", "fonds, volets"], c2: ["Couleur 2", "motifs, déco"], acc: ["Accent", "textes, contours"] };
  function catName(c) { var d = $('details.cat[data-cat="' + c + '"] > summary', root); return d ? d.firstChild.textContent.trim() : ""; }
  function parkFields() { $$("#shFields .fld[data-f]", root).forEach(function (x) { $("#fstore").appendChild(x); }); }
  function group(title) { var g = el("div", "fgroup"); g.appendChild(el("span", "label", title)); return g; }
  // ---- editeur de couleur : hexa (applique des 6 caracteres) + R/V/B (molette, fleches, Shift = x10) ----
  var HIST_T = {};
  function normHex(v) {
    v = String(v).trim().replace(/^#/, "");
    if (/^[0-9a-fA-F]{3}$/.test(v)) v = v.charAt(0) + v.charAt(0) + v.charAt(1) + v.charAt(1) + v.charAt(2) + v.charAt(2);
    return /^[0-9a-fA-F]{6}$/.test(v) ? "#" + v.toLowerCase() : null;
  }
  function hexToInts(h) { return [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)]; }
  function intsToHex(a) { return "#" + a.map(function (n) { n = Math.max(0, Math.min(255, n | 0)); return (n < 16 ? "0" : "") + n.toString(16); }).join(""); }
  function setColorLive(k, hex) {
    var s = colIn(k); if (!s || !hex) return;
    hex = hex.toLowerCase(); if (s.value === hex) return;
    s.value = hex; s.dispatchEvent(new Event("input"));            // stocke + miroirs + champs
    PIPK = k; clearTimeout(HIST_T[k]); HIST_T[k] = setTimeout(function () { pushHist(hex); }, 700);
  }
  function syncEditors() {
    $$("[data-ced]", root).forEach(function (w) {
      var k = w.dataset.ced, s = colIn(k); if (!s) return;
      var a = hexToInts(s.value), act = document.activeElement;
      var dot = w.querySelector(".cdot"); if (dot) dot.style.background = s.value;
      var hx = w.querySelector(".ced-hex"); if (hx && hx !== act) { hx.value = s.value.toUpperCase(); hx.classList.remove("bad"); }
      $$(".ced-n", w).forEach(function (n, i) { if (n !== act) n.value = String(a[i]); });
    });
  }
  function colorEditor(k) {
    var src = colIn(k), w = el("div", "colf2"); w.dataset.ced = k;
    var head = el("div", "ced-head"), dot = el("i", "cdot"), nm = el("span", "", COLN[k][0]);
    nm.appendChild(el("small", "", COLN[k][1])); head.append(dot, nm); w.appendChild(head);
    var row = el("div", "ced-row"), hx = el("input", "hexc ced-hex");
    hx.type = "text"; hx.maxLength = 7; hx.placeholder = "#RRGGBB"; hx.spellcheck = false; hx.title = "Code hexa : s'applique des le 6e caractere";
    hx.addEventListener("input", function () {
      var v = this.value.trim().replace(/^#/, "");
      if (/^[0-9a-fA-F]{6}$/.test(v)) { this.classList.remove("bad"); setColorLive(k, "#" + v); }
      else this.classList.toggle("bad", v.length > 0 && !/^[0-9a-fA-F]{0,5}$/.test(v));
    });
    hx.addEventListener("change", function () {
      var h = normHex(this.value);
      if (h) setColorLive(k, h); else toast("Code hexa invalide (ex. #FFD11A).", true);
      syncEditors();
    });
    row.appendChild(hx);
    w.appendChild(row);
    return w;
  }
  function colorGroup(keys) {
    var g = group("Couleurs"), cols = el("div", "cols"); cols.style.flex = "1 1 100%";
    keys.forEach(function (k) { cols.appendChild(colorEditor(k)); });
    g.appendChild(cols);
    var pq = el("div", "palquick");
    palAll().forEach(function (p) {
      var b = btn("", "Palette " + p[0], function () { hexSet("c1", p[1], 1); hexSet("c2", p[2], 1); hexSet("acc", p[3], 1); syncMirrors(); toast("Palette " + p[0]); }, "palq");
      var dots = el("i"); [p[1], p[2], p[3]].forEach(function (h) { var d = el("b"); d.style.background = h; dots.appendChild(d); });
      b.append(dots, document.createTextNode(p[0])); pq.appendChild(b);
    });
    g.appendChild(pq);
    syncEditors();
    return g;
  }
  function syncMirrors() { syncEditors(); $$("[data-mirror]", root).forEach(function (c) { c.value = colIn(c.dataset.mirror).value; var s = c.parentNode.querySelector("small"); if (s) s.textContent = c.value.toUpperCase(); }); }
  function renderSheet() {
    var f = S.f, vi = S.vi, a = actOf(f, vi), m = metaOf(a);
    S.act = a; S.getters = null; S.tok++;
    parkFields();
    var box = $("#shFields"); box.innerHTML = "";
    $("#shTip").textContent = m.tip || (f.sel ? "Sélectionne d'abord le calque dans la timeline, puis applique." : "");
    // variantes
    var vb = $("#shVars"); vb.innerHTML = "";
    if (f.v) {
      var vl = el("label", "flab", "Variante"), vs = el("select"); vs.id = "shVarSel"; vl.htmlFor = "shVarSel";
      f.v.forEach(function (v, i) { var op = el("option", "", v.l); op.value = String(i); vs.appendChild(op); });
      vs.value = String(vi);
      vs.addEventListener("change", function () { S.vi = parseInt(vs.value, 10) || 0; store("var_" + fxId(f), String(S.vi)); renderSheet(); });
      var vw = el("div", "varpick"); vw.append(vl, vs); vb.appendChild(vw);
    }
    // reglages du moteur (fenetre propre a l'effet)
    if (m.ask && /^v2_/.test(a)) {
      var g0 = group("Réglages de l'effet"); g0.id = "shAsk"; g0.appendChild(el("div", "skel")); g0.appendChild(el("div", "skel")); box.appendChild(g0);
      probe(a, argOf(f, vi));
    }
    var used = {}; m.f.forEach(function (k) { used[k] = 1; });
    if (m.sfx) used.sfx = 1;
    var any = false;
    FGROUPS.forEach(function (G) {
      var keys = G[1].filter(function (k) { return used[k]; });
      if (!keys.length) return;
      any = true;
      if (G[0] === "Couleurs") { box.appendChild(colorGroup(keys)); return; }
      var g = group(G[0]); g.dataset.g = G[0];
      keys.forEach(function (k) { var fl = $('#fstore .fld[data-f="' + k + '"]', root); if (fl) g.appendChild(fl); });
      if (keys.length === 1 && g.querySelector(".flab")) g.firstChild.remove();   // un seul champ : son libelle suffit
      box.appendChild(g);
    });
    if (!any && !(m.ask && /^v2_/.test(a))) box.appendChild(el("p", "sh-none", advMode() ? "Pas de réglage propre à cet effet : règle-le avec « Mouvement & placement » ci-dessous." : "Pas de réglage propre à cet effet : clique Appliquer."));
    if (advMode()) { plusGroup(box, fxId(f), a); genGroup(box, fxId(f)); } else box.appendChild(advHint());
  }
  function probe(a, arg) {
    var tok = S.tok, p = {}; if (arg) for (var k in arg) p[k] = arg[k]; p.probe = 1;
    evalScript("MKX_run(" + JSON.stringify(a) + "," + JSON.stringify(JSON.stringify(gather(p))) + ")", function (r) {
      if (tok !== S.tok) return;
      var res = parse(r), g = $("#shAsk"); if (!g) return;
      if (res.ask) { showAsk(res.ask); return; }
      $$(".skel", g).forEach(function (x) { x.remove(); });
      var msg = res.err || "Réglages indisponibles.";
      if (/compo/i.test(msg)) msg = "Ouvre une composition (clique dans sa timeline) pour voir les réglages de cet effet.";
      g.appendChild(el("p", "sh-err", msg));
      g.appendChild(btn("Réessayer", "", function () { renderSheet(); }));
    });
  }
  function showAsk(ask) {
    var g = $("#shAsk");
    if (!g) { g = group("Réglages de l'effet"); g.id = "shAsk"; $("#shFields").insertBefore(g, $("#shFields").firstChild); }
    g.innerHTML = ""; g.appendChild(el("span", "label", "Réglages de l'effet"));
    if (ask.intro) g.appendChild(el("p", "hint", ask.intro));
    if (S.pile >= 0 && PILE[S.pile] && PILE[S.pile].opts) { var po = PILE[S.pile].opts; ask.fields.forEach(function (fd) { if (po[fd.k] !== undefined && fd.t !== "list") fd.d = po[fd.k]; }); }
    S.getters = askFields(g, ask.fields);
    // le texte / la police de l'effet sont deja dans ses reglages : on retire les doublons
    var hasT = ask.fields.some(function (x) { return x.t === "text" || x.t === "list"; }), hasF = ask.fields.some(function (x) { return x.t === "font"; });
    [["text", hasT, "Texte"], ["font", hasF, "Police"]].forEach(function (d) {
      if (!d[1]) return; var fl = $('#shFields .fld[data-f="' + d[0] + '"]', root); if (!fl) return;
      var gg = fl.parentNode; $("#fstore").appendChild(fl); if (gg && gg.querySelectorAll(".fld").length === 0) gg.remove();
    });
  }
  function openFx(f, pileIdx) {
    S.f = f; S.pile = (pileIdx === undefined || pileIdx === null) ? -1 : pileIdx; S.vi = S.pile >= 0 && PILE[S.pile] ? (PILE[S.pile].vi || 0) : varIdx(f);
    $("#shApply").textContent = S.pile >= 0 ? "Enregistrer dans la pile" : "Appliquer";
    $("#shTitleTag").textContent = S.pile >= 0 ? "Réglages pour la pile (effet " + (S.pile + 1) + ")" : "";
    var sh = $("#sheet"); sh.classList.remove("out"); sh.hidden = false; document.body.classList.add("sheet-on");
    $("#shName").textContent = f.n; $("#shCat").textContent = catName(f.c) + (f.v ? "  ·  " + f.v.length + " variantes" : "");
    $("#shFav").classList.toggle("on", getList("favs").indexOf(fxId(f)) >= 0);
    var md = $("#shMedia"); md.innerHTML = "";
    if (f.css) { var pv = el("i", "pv pv-" + f.css); pv.style.position = "absolute"; pv.style.left = pv.style.top = "0"; pv.style.width = pv.style.height = "100%"; md.appendChild(pv); }
    else {
      md.appendChild(el("span", "glyph", glyphOf(f)));
      var im = el("img"); im.alt = ""; im.src = thumbOf(f); im.onerror = function () { this.remove(); }; md.appendChild(im);
      if (f.img) { var v = el("video"); v.muted = true; v.loop = true; v.autoplay = true; v.setAttribute("playsinline", ""); v.src = "img/fx/" + f.img + ".webm"; v.onerror = function () { this.remove(); }; md.appendChild(v); }
    }
    renderSheet(); refreshTarget();
    $("#shBody").scrollTop = 0;
    setTimeout(function () { $("#shApply").focus(); }, 30);
  }
  function closeFx() {
    if (!S.f) return;
    S.f = null; S.tok++; var sh = $("#sheet"); document.body.classList.remove("sheet-on");
    sh.classList.add("out");
    setTimeout(function () { if (S.f) return; parkFields(); sh.hidden = true; sh.classList.remove("out"); $("#shMedia").innerHTML = ""; $("#shFields").innerHTML = ""; }, 240);
  }
  function applyFx() {
    var f = S.f; if (!f) return;
    if (S.pile >= 0 && PILE[S.pile]) {   // v7.6 : on garde les reglages pour la pile
      var it = PILE[S.pile], mm = metaOf(actOf(f, S.vi)), g0 = gather({}), base = {}, keys = mm.f.concat(["c1", "c2", "acc", "sfxauto"]);
      keys.forEach(function (k) { if (k === "sfx") k = "sfxauto"; if (g0[k] !== undefined) base[k] = g0[k]; });
      if (base.text !== undefined) base.lines = g0.lines; if (mm.f.indexOf("speakers") >= 0) base.speakers = g0.speakers;
      it.vi = S.vi; it.n = labelOf(f, S.vi); it.opts = S.getters ? readGetters(S.getters) : null; it.base = base; it.gen = genRead(fxId(f));
      pileSave(); closeFx(); toast("Réglages enregistrés dans la pile"); return;
    }
    var vi = S.vi, a = actOf(f, vi), arg = argOf(f, vi), extra = {};
    if (arg) for (var k in arg) extra[k] = arg[k];
    if (S.getters) extra.opts = readGetters(S.getters);
    var gv = genRead(fxId(f)); if (gv) extra.gen = gv;
    runAct(a, extra, labelOf(f, vi), $("#shApply"), function (res) { if (res.ok) { pushRecent(fxId(f)); closeFx(); } });
  }
  // v7.0 : "Mouvement & placement" : memes reglages pour tous les effets (appliques par le moteur apres l'effet), memorises par effet
  var GEN_POS = ["Comme prévu", "Centre", "Haut", "Bas", "Gauche", "Droite", "Haut gauche", "Haut droite", "Bas gauche", "Bas droite"];
  var GEN_F = [
    { k: "vit", l: "Vitesse (%)", t: "num", d: 100, h: "200 = deux fois plus rapide, 50 = deux fois plus lent (images clés de l'effet)" },
    { k: "int", l: "Intensité du mouvement (%)", t: "num", d: 100, h: "Amplitude des images clés : 50 = plus doux, 150 = plus fort" },
    { k: "pos", l: "Position", t: "select", o: GEN_POS, d: 0 },
    { k: "taille", l: "Taille (%)", t: "num", d: 100 },
    { k: "dx", l: "Décalage X (px)", t: "num", d: 0 }, { k: "dy", l: "Décalage Y (px)", t: "num", d: 0 },
    { k: "rot", l: "Rotation (°)", t: "num", d: 0 }, { k: "opa", l: "Opacité (%)", t: "num", d: 100 },
    { k: "mb", l: "Flou de mouvement", t: "select", o: ["Comme prévu", "Activé", "Désactivé"], d: 0 },
    { k: "ombre", l: "Ajouter une ombre", t: "check", d: false }, { k: "precomp", l: "Regrouper dans une pré-compo", t: "check", d: false }];
  function advMode() { return load("advmode") === "1"; }
  function advHint() {
    var p = el("p", "advhint"); p.append(document.createTextNode("Réglages précis (vitesse, intensité, position, taille…) : "));
    var b = btn("passer en mode avancé", "", function () { store("advmode", "1"); syncAdv(); if (S.f) renderSheet(); }, "linkbtn"); p.appendChild(b); return p;
  }
  function syncAdv() { var t = $("#bAdv"); if (t) { t.classList.toggle("on", advMode()); t.setAttribute("aria-pressed", advMode() ? "true" : "false"); t.title = advMode() ? "Mode avancé (clic : mode simple)" : "Mode simple (clic : mode avancé)"; } }
  // rendus "Nouveau" : proposes seulement en mode avance ; l'animation et l'apercu d'origine restent le choix par defaut
  var PLUS = { v2_n8_braises: 1, v2_b_paillettes: 1, confettis: 1, etincelles: 1, v2_b_flare: 1, v2_b_eclair: 1, v2_n8_projecteurs: 1, v2_tr_eau: 1, v2_n8_logo: 1, v2_b_neon: 1, v2_craie: 1, carte: 1, v2_doc_commentaire: 1, v2_doc_tweet: 1, chat: 1, chatsolo: 1, musique: 1, v2_vi_cta: 1, v2_n8_recherche: 1, v2_m9_sms: 1, v2_m9_insta: 1 };
  function plusGroup(box, id, act) {
    var seul = act === "v2_vieilecran2", v = genLoad(id); if (!PLUS[act] && !seul) return;
    var g = el("div", "fgroup plusg"); g.appendChild(el("span", "label", seul ? "Aperçu" : "Rendu"));
    var vd = el("video"); vd.muted = true; vd.loop = true; vd.autoplay = true; vd.setAttribute("playsinline", ""); vd.src = "img/plus/" + act + ".webm";
    vd.onerror = function () { vd.style.display = "none"; };
    if (!seul) {
      var row = el("div", "plusrow"); [["D'origine", 0], ["Nouveau", 1]].forEach(function (x) {
        var b = el("button", "", x[0]); b.type = "button";
        b.addEventListener("click", function () { var w = genLoad(id); w.rendu = x[1]; store("gen_" + id, JSON.stringify(w)); $$("button", row).forEach(function (q) { q.setAttribute("aria-pressed", q === b ? "true" : "false"); }); vd.classList.toggle("off", !x[1]); });
        b.setAttribute("aria-pressed", (v.rendu === 1 ? 1 : 0) === x[1] ? "true" : "false"); row.appendChild(b);
      }); g.appendChild(row); vd.classList.toggle("off", v.rendu !== 1);
    }
    g.appendChild(vd); if (!seul) g.appendChild(el("p", "hint", "Vidéo : aperçu du nouveau rendu. D'origine garde l'animation actuelle.")); box.appendChild(g);
  }
  function genLoad(id) { try { return JSON.parse(load("gen_" + id) || "{}"); } catch (e) { return {}; } }
  function genRead(id) {   // seulement ce qui differe des valeurs par defaut (rien en mode simple)
    if (!advMode()) return null;
    var v = genLoad(id), o = {}, any = false;
    GEN_F.forEach(function (f) { if (v[f.k] !== undefined && v[f.k] !== f.d && !(typeof f.d === "number" && isNaN(v[f.k]))) { o[f.k] = v[f.k]; any = true; } });
    if (v.rendu === 1) { o.rendu = 1; any = true; }
    if (o.mb !== undefined) o.mb = o.mb === 1 ? true : (o.mb === 2 ? false : null);
    return any ? o : null;
  }
  function genGroup(box, id) {
    var v = genLoad(id), g = el("div", "fgroup gen"), head = el("button", "genhead"); head.type = "button";
    var mod = !!genRead(id);
    head.append(el("span", "label", "Mouvement & placement"), el("span", "gentag", mod ? "modifié" : "par défaut"), el("span", "chev", "▾"));
    var body = el("div", "genbody"), fields = GEN_F.map(function (f) { var c = {}; for (var k in f) c[k] = f[k]; if (v[f.k] !== undefined) c.d = v[f.k]; return c; });
    var get = askFields(body, fields);
    var save = function () { var nv = readGetters(get), rv = genLoad(id).rendu; if (rv !== undefined) nv.rendu = rv; store("gen_" + id, JSON.stringify(nv)); var md = !!genRead(id); head.querySelector(".gentag").textContent = md ? "modifié" : "par défaut"; g.classList.toggle("mod", md); };
    body.addEventListener("change", save); body.addEventListener("input", save);
    var rs = btn("Remettre par défaut", "", function () { store("gen_" + id, genLoad(id).rendu === 1 ? '{"rendu":1}' : "{}"); var nb = el("div"); genGroup(nb, id); g.replaceWith(nb.firstChild); }, "linkbtn");
    body.appendChild(rs);
    body.appendChild(el("p", "hint", "S'applique à tous les effets : la vitesse et l'intensité changent les images clés ajoutées ; position, taille, rotation et opacité s'appliquent aux calques créés par l'effet."));
    var open = load("genopen") === "1" || mod; g.classList.toggle("open", open); g.classList.toggle("mod", mod);
    head.addEventListener("click", function () { var o = !g.classList.contains("open"); g.classList.toggle("open", o); store("genopen", o ? "1" : "0"); });
    g.append(head, body); box.appendChild(g);
  }
  // ------------------------------------------------------------ v7.6 : PILE D'EFFETS (cocher plusieurs effets, les ordonner, les appliquer d'un coup)
  // un element : { id (carte), vi (variante), n (nom), on (actif), opts (reglages de sa fenetre), gen (Mouvement & placement), base (texte, police, couleurs, duree...) }
  var PILE = []; try { PILE = JSON.parse(load("pile") || "[]") || []; } catch (e) { PILE = []; }
  function pileSave() { store("pile", JSON.stringify(PILE)); paintPile(); markPicks(); }
  function pileHas(id) { for (var i = 0; i < PILE.length; i++) if (PILE[i].id === id) return i; return -1; }
  function pileToggle(f) {
    var id = fxId(f), i = pileHas(id), vi = varIdx(f);
    if (i >= 0) PILE.splice(i, 1); else PILE.push({ id: id, vi: vi, n: labelOf(f, vi), on: true, opts: null, gen: null, base: null });
    pileSave(); if (i < 0 && PILE.length === 1) { $("#pilePanel").hidden = false; store("pileopen", "1"); paintPile(); }
  }
  function markPicks() { $$(".fxcard", root).forEach(function (b) { var on = pileHas(b.dataset.id) >= 0, k = b.querySelector(".pick"); b.classList.toggle("picked", on); if (k) { k.setAttribute("aria-checked", on ? "true" : "false"); k.textContent = on ? "✓" : ""; } }); }
  function pileItemParams(it) {
    var f = fxById(it.id); if (!f) return null;
    var vi = (f.v && it.vi >= 0 && it.vi < f.v.length) ? it.vi : 0, x = {}, arg = argOf(f, vi), k;
    if (arg) for (k in arg) x[k] = arg[k];
    if (it.base) for (k in it.base) x[k] = it.base[k];
    if (it.opts) x.opts = it.opts;
    var gv = it.gen || (advMode() ? genRead(it.id) : null); if (gv) x.gen = gv;
    return { a: actOf(f, vi), n: it.n, x: x };
  }
  function pileApply() {
    var items = []; PILE.forEach(function (it) { if (!it.on) return; var p = pileItemParams(it); if (p) items.push(p); });
    if (!items.length) { toast("Coche au moins un effet actif dans la pile.", true); return; }
    runAct("pile", { items: items }, "Pile (" + items.length + " effets)", $("#pileGo"), function (res) { if (res.ok) PILE.forEach(function (it) { if (it.on) pushRecent(it.id); }); });
  }
  function paintPile() {
    var bar = $("#pileBar"), list = $("#pileList"); if (!bar) return;
    bar.hidden = !PILE.length; document.body.classList.toggle("pile-on", !!PILE.length);
    var nOn = PILE.filter(function (it) { return it.on; }).length;
    $("#pileCount").textContent = PILE.length + " effet" + (PILE.length > 1 ? "s" : "") + (nOn !== PILE.length ? " · " + nOn + " actif" + (nOn > 1 ? "s" : "") : "");
    list.innerHTML = "";
    PILE.forEach(function (it, i) {
      var f = fxById(it.id), row = el("li", "pitem" + (it.on ? "" : " off"));
      var tg = el("input"); tg.type = "checkbox"; tg.checked = !!it.on; tg.id = "pon" + i; tg.title = "Activer / desactiver"; tg.addEventListener("change", function () { it.on = tg.checked; pileSave(); });
      var nm = el("label", "pname"); nm.htmlFor = tg.id; nm.append(el("b", "", (i + 1) + ". "), document.createTextNode(it.n || (f ? f.n : it.id)));
      if (!f) nm.appendChild(el("small", "", " (effet introuvable)"));
      else if (it.opts || it.base || it.gen) nm.appendChild(el("small", "", " · réglé"));
      var ac = el("span", "pacts");
      ac.append(btn("Régler", "Ouvrir la fenêtre de cet effet pour la pile", function () { if (f) openFx(f, i); }, "mini wide"),
        btn("↑", "Monter", function () { if (i > 0) { PILE.splice(i - 1, 0, PILE.splice(i, 1)[0]); pileSave(); } }, "mini"),
        btn("↓", "Descendre", function () { if (i < PILE.length - 1) { PILE.splice(i + 1, 0, PILE.splice(i, 1)[0]); pileSave(); } }, "mini"),
        btn("✕", "Retirer de la pile", function () { PILE.splice(i, 1); pileSave(); }, "mini del"));
      row.append(tg, nm, ac); list.appendChild(row);
    });
    $("#pilePanel").hidden = !PILE.length || load("pileopen") === "0";
    $("#pileToggle").setAttribute("aria-expanded", $("#pilePanel").hidden ? "false" : "true");
  }
  function setupPile() {
    $("#pileToggle").addEventListener("click", function () { var p = $("#pilePanel"); p.hidden = !p.hidden; store("pileopen", p.hidden ? "0" : "1"); paintPile(); });
    $("#pileGo").addEventListener("click", pileApply);
    $("#pileClear").addEventListener("click", function () { PILE = []; pileSave(); toast("Pile vidée"); });
    paintPile(); markPicks();
  }
  // effet voisin dans la meme categorie, sans repasser par la liste
  function voisinFx(d) {
    if (!S.f || S.pile >= 0) return; var l = FX.filter(function (f) { return f.c === S.f.c; }), i = l.indexOf(S.f); if (i < 0) return;
    openFx(l[(i + d + l.length) % l.length]);
  }
  function setupSheet() {
    [["‹", "Effet précédent de la catégorie (Alt + ←)", -1], ["›", "Effet suivant de la catégorie (Alt + →)", 1]].forEach(function (x) {
      var b = btn(x[0], x[1], function () { voisinFx(x[2]); }, "ico"); b.setAttribute("aria-label", x[1]); $("#shFav").parentNode.insertBefore(b, $("#shFav"));
    });
    document.addEventListener("keydown", function (e) { if (S.f && e.altKey && (e.key === "ArrowLeft" || e.key === "ArrowRight")) { e.preventDefault(); voisinFx(e.key === "ArrowRight" ? 1 : -1); } });
    $("#shBack").addEventListener("click", closeFx);
    $("#shCancel").addEventListener("click", closeFx);
    $("#shApply").addEventListener("click", applyFx);
    $("#shFav").addEventListener("click", function () { if (S.f) this.classList.toggle("on", toggleFav(fxId(S.f))); });
    $("#sheet").addEventListener("keydown", function (e) {
      if (e.key === "Escape") { e.preventDefault(); closeFx(); }
      else if (e.key === "Enter" && (e.ctrlKey || (e.target.tagName !== "TEXTAREA" && e.target.tagName !== "BUTTON"))) { e.preventDefault(); applyFx(); }
    });
  }
  function markFavs2() {}
  function markFavs() { try { markPicks(); } catch (e) {} var fav = getList("favs"); $$(".fxcard", root).forEach(function (b) { b.classList.toggle("fav", fav.indexOf(b.dataset.id) >= 0); }); }
  function renderStrips() {
    [["favs", "#favBox", "#favCards"], ["recents", "#recBox", "#recCards"]].forEach(function (s) {
      var box = $(s[2]); box.innerHTML = "";
      var ids = getList(s[0]).filter(function (id) { return !!fxById(id); });
      ids.forEach(function (id) { box.appendChild(makeCard(fxById(id))); });
      $(s[1]).hidden = !ids.length || !!$("#q").value.trim();
    });
    try { markPicks(); } catch (e) {}
  }
  function renderLib() {
    $$("details.cat", root).forEach(function (d) {
      var box = d.querySelector(":scope > .cards"); if (!box) return;
      box.innerHTML = "";
      FX.forEach(function (f) { if (f.c === d.dataset.cat) box.appendChild(makeCard(f)); });
    });
    $$("details.cat", root).forEach(function (d) {
      var n = d.querySelectorAll(":scope > .cards > .fxcard").length, s = d.querySelector(":scope > summary .n");
      if (s) s.textContent = n ? " " + n : "";
      var key = "open_" + d.dataset.cat, o = load(key);
      if (o !== null) d.open = o === "1";
      d.addEventListener("toggle", function () { if (!$("#q").value.trim()) store(key, d.open ? "1" : "0"); });
    });
    renderStrips();
  }
  function filterLib() {
    var q = norm($("#q").value.trim()), any = false;
    $$("details.cat", root).forEach(function (d) {
      var cards = d.querySelectorAll(":scope > .cards > .fxcard"), hit = 0;
      Array.prototype.forEach.call(cards, function (b) {
        var f = fxById(b.dataset.id), ok = !q || norm(f.n + " " + f.k + " " + d.querySelector("summary").textContent).indexOf(q) >= 0;
        b.hidden = !ok; if (ok) hit++;
      });
      var formHit = d.classList.contains("form") && q && norm(d.textContent).indexOf(q) >= 0;
      d.hidden = !!q && !hit && !formHit;
      if (q) d.open = hit > 0 || formHit; else { var o = load("open_" + d.dataset.cat); d.open = o === "1"; }
      if (hit || formHit) any = true;
    });
    $("#noRes").hidden = !q || any;
    renderStrips();
  }
  // cible : compo active + selection (le panneau indique ou l'effet va s'appliquer)
  var tgtT = null;
  function refreshTarget() {
    evalScript("MKX_run('cible','{}')", function (r) {
      var res = parse(r), el = $("#shTarget"); if (!el) return;
      if (!res.ok) { el.textContent = "Cible : aucune compo ouverte (clique dans une timeline)"; el.classList.add("warn"); return; }
      el.classList.remove("warn");
      el.textContent = "Cible : " + res.comp + "  ·  " + (res.n ? res.n + " calque" + (res.n > 1 ? "s" : "") + " sélectionné" + (res.n > 1 ? "s" : "") : "aucun calque sélectionné") + "  ·  " + res.t;
    });
  }

  // palette : hexa, pipette, historique, palettes enregistrees
  var NOMS = { c1: "Couleur 1", c2: "Couleur 2", acc: "Accent" };
  var PAL_BASE = [["Violet Signal", "#1A1030", "#7B2FF7", "#FFC800"], ["Game Boy", "#0F380F", "#306230", "#9BBC0F"],
    ["Pokémon N&B", "#151515", "#EDEDED", "#E63946"], ["Néon", "#0B0221", "#FF2BD6", "#00F0FF"], ["Monochrome", "#111111", "#5A5A5A", "#FFFFFF"]];
  function colIn(k) { return $('[data-k="' + k + '"]', root); }
  function hexShow(k) { var s = colIn(k), h = $('[data-hex="' + k + '"]', root); if (s && h) h.value = s.value.toUpperCase(); }
  function pushHist(v) {
    v = v.toUpperCase(); var h = getList("colhist"), i = h.indexOf(v);
    if (i >= 0) h.splice(i, 1); h.unshift(v); setList("colhist", h.slice(0, 12)); renderHist();
  }
  function hexSet(k, v, noHist) {
    var s = colIn(k); if (!s) return;
    s.value = v.toLowerCase(); s.dispatchEvent(new Event("change")); hexShow(k);
    if (!noHist) pushHist(v);
  }
  var PIPK = "acc";
  function renderHist() {
    var box = $("#colHist"); box.innerHTML = "";
    getList("colhist").forEach(function (v) {
      var c = document.createElement("button"); c.className = "chip"; c.style.background = v; c.title = v + " : clic = l'appliquer a " + NOMS[PIPK];
      c.addEventListener("click", function () { hexSet(PIPK, v); toast(NOMS[PIPK] + " = " + v); });
      box.appendChild(c);
    });
  }
  function palAll() { var u = {}; try { u = JSON.parse(load("palettes") || "{}"); } catch (e) {} var a = PAL_BASE.slice(); for (var k in u) a.push([k, u[k][0], u[k][1], u[k][2], 1]); return a; }
  function renderPals(keep) {
    var s = $("#palSel"); s.innerHTML = "<option value=''>(choisir...)</option>";
    palAll().forEach(function (p) { var o = document.createElement("option"); o.value = p[0]; o.textContent = p[0] + (p[4] ? "" : "  (fournie)"); s.appendChild(o); });
    s.value = keep || "";
  }
  function setupPalette() {
    ["c1", "c2", "acc"].forEach(function (k) {
      var s = colIn(k), h = $('[data-hex="' + k + '"]', root), b = $('[data-pip="' + k + '"]', root);
      s.addEventListener("input", function () { hexShow(k); });
      s.addEventListener("change", function () { PIPK = k; });
      h.addEventListener("input", function () { var v = this.value.trim().replace(/^#/, ""); if (/^[0-9a-fA-F]{6}$/.test(v)) setColorLive(k, "#" + v); });
      var lb = s.closest("label"); if (lb) lb.addEventListener("click", function (e) { e.preventDefault(); h.focus(); h.select(); });   // plus de sélecteur natif
      h.addEventListener("change", function () {
        var v = this.value.trim().replace(/^#/, "");
        if (/^[0-9a-fA-F]{3}$/.test(v)) v = v.charAt(0) + v.charAt(0) + v.charAt(1) + v.charAt(1) + v.charAt(2) + v.charAt(2);
        if (!/^[0-9a-fA-F]{6}$/.test(v)) { toast("Code hexa invalide : 6 caractères 0-9 / A-F (ex. #FFD11A).", true); hexShow(k); return; }
        hexSet(k, "#" + v); toast(NOMS[k] + " = #" + v.toUpperCase());
      });
      b.addEventListener("click", function () { pipette(k); });
      $('[data-sw="' + k + '"]', root).addEventListener("click", function () { PIPK = k; renderHist(); });
      hexShow(k);
    });
    renderHist(); renderPals();
    $("#palSel").addEventListener("change", function () {
      var n = this.value; if (!n) return;
      palAll().forEach(function (p) { if (p[0] === n) { hexSet("c1", p[1], 1); hexSet("c2", p[2], 1); hexSet("acc", p[3], 1); toast("Palette " + n + " appliquée"); } });
    });
    $("#palSave").addEventListener("click", function () {
      var n = $("#palName").value.trim() || ("Palette " + (Object.keys(JSON.parse(load("palettes") || "{}")).length + 1));
      var u = {}; try { u = JSON.parse(load("palettes") || "{}"); } catch (e) {}
      u[n] = [colIn("c1").value.toUpperCase(), colIn("c2").value.toUpperCase(), colIn("acc").value.toUpperCase()];
      store("palettes", JSON.stringify(u)); renderPals(n); toast("Palette « " + n + " » enregistrée");
    });
    $("#palDel").addEventListener("click", function () {
      var n = $("#palSel").value, u = {}; try { u = JSON.parse(load("palettes") || "{}"); } catch (e) {}
      if (!n || !u[n]) { toast("Choisis une de TES palettes (les palettes fournies ne se suppriment pas).", true); return; }
      delete u[n]; store("palettes", JSON.stringify(u)); renderPals(); toast("Palette « " + n + " » supprimée");
    });
    $("#pipRead").addEventListener("click", function () { pipetteAE(PIPK); });
    $("#pipCancel").addEventListener("click", function () { evalScript("MKX_run('pipetteAnnule','{}')"); $("#pipStep").hidden = true; });
  }
  // pipette : 1) pipette de l'ecran (Chromium, 1 clic, n'importe ou sur l'ecran) si disponible
  //           2) sinon pipette native d'After Effects via un calque d'aide (lit l'image affichee, effets compris)
  function pipette(k) {
    PIPK = k; renderHist();
    if (window.EyeDropper) {
      try {
        new window.EyeDropper().open().then(function (r) { if (r && r.sRGBHex) { hexSet(k, r.sRGBHex); toast(NOMS[k] + " = " + r.sRGBHex.toUpperCase()); } })["catch"](function () {});
        return;
      } catch (e) {}
    }
    pipetteAE(k);
  }
  function pipetteAE(k) {
    evalScript("MKX_run('pipette','{}')", function (r) {
      var res = parse(r);
      if (!res.ok) { toast(res.err || "Pipette indisponible.", true); return; }
      if (res.step === 1) { $("#pipMsg").textContent = res.msg; $("#pipStep").hidden = false; return; }
      $("#pipStep").hidden = true;
      if (res.hex) { hexSet(k, res.hex); toast(NOMS[k] + " = " + res.hex); }
    });
  }
  // preréglages : tous les champs data-k
  function presetsAll() { try { return JSON.parse(load("presets") || "{}"); } catch (e) { return {}; } }
  function renderPresets(keep) {
    var s = $("#preSel"), o = presetsAll(); s.innerHTML = "<option value=''>(choisir...)</option>";
    Object.keys(o).forEach(function (n) { var op = document.createElement("option"); op.value = n; op.textContent = n; s.appendChild(op); });
    s.value = keep || "";
  }
  function setupPresets() {
    renderPresets();
    $("#preSel").addEventListener("change", function () {
      var n = this.value, o = presetsAll()[n]; if (!o) return;
      $$("[data-k]", root).forEach(function (el) {
        var v = o[el.dataset.k]; if (v === undefined || (el.tagName === "SELECT" && el.id)) return;
        if (el.type === "checkbox") el.checked = !!v; else el.value = v;
        el.dispatchEvent(new Event("change"));
      });
      ["c1", "c2", "acc"].forEach(hexShow); mountFontField(); toast("Preréglage « " + n + " » chargé");
    });
    $("#preSave").addEventListener("click", function () {
      var n = $("#preName").value.trim() || $("#preSel").value || ("Réglage " + (Object.keys(presetsAll()).length + 1));
      var o = presetsAll(), v = {};
      $$("[data-k]", root).forEach(function (el) { if (el.tagName === "SELECT" && el.id) return; v[el.dataset.k] = el.type === "checkbox" ? el.checked : el.value; });
      o[n] = v; store("presets", JSON.stringify(o)); renderPresets(n); toast("Preréglage « " + n + " » enregistré");
    });
    $("#preDel").addEventListener("click", function () {
      var n = $("#preSel").value, o = presetsAll(); if (!n || !o[n]) { toast("Choisis d'abord un preréglage.", true); return; }
      delete o[n]; store("presets", JSON.stringify(o)); renderPresets(); toast("Preréglage « " + n + " » supprimé");
    });
  }

  function bootAE() {
    root = $("#ae"); PREFIX = "mk.ae."; root.hidden = false;
    if (load("txt67") === null) { store("text", ""); store("txt67", "1"); }   // v6.7 : plus de texte d'exemple
    restore();
    var file = extPath + "/host/VioletCypher.jsx";
    evalScript("$.global.MK_HEADLESS=true; try{$.evalFile(new File(" + JSON.stringify(extPath + "/host/up_core.jsx") + "));}catch(e0){} try{$.evalFile(new File(" + JSON.stringify(extPath + "/host/vc_plus.jsx") + "));}catch(e1){} try{$.evalFile(new File(" + JSON.stringify(extPath + "/host/vc_jeux.jsx") + "));}catch(e2){} try{$.evalFile(new File(" + JSON.stringify(file) + "));}catch(e){} (typeof MKX_run=='function')?MKX_version():'ERR'", function (r) {
      if (!r || r === "ERR" || r === "EvalScript error.") { toast("Violet Cypher : impossible de charger le script hote (" + file + ")", true); return; }
      $("#ver").textContent = /^V/.test(r) ? "UltraViolet " + r : "v" + r;
      lib("libList");
      loadFonts(mountFontField);
      pk("pkList");
      refreshTarget();
    });
    renderLib();
    $("#q").addEventListener("input", filterLib);
    $("#q").addEventListener("keydown", function (e) {
      if (e.key === "Escape") { this.value = ""; filterLib(); }
      if (e.key === "Enter") { var b = $("details.cat:not([hidden]) .fxcard:not([hidden])", root); if (b) b.click(); }
    });
    // palette / preréglages : popovers (un seul ouvert, clic ailleurs = ferme)
    var drawers = [["#bPal", "#dPal"], ["#bPre", "#dPre"]];
    var shut = function () { drawers.forEach(function (t) { $(t[1]).hidden = true; $(t[0]).classList.remove("on"); }); };
    drawers.forEach(function (t) {
      $(t[0]).addEventListener("click", function (e) { e.stopPropagation(); var was = !$(t[1]).hidden; shut(); if (!was) { $(t[1]).hidden = false; $(t[0]).classList.add("on"); } });
      $(t[1]).addEventListener("click", function (e) { e.stopPropagation(); });
    });
    $$("[data-close]", root).forEach(function (b) { b.addEventListener("click", shut); });
    document.addEventListener("click", function (e) { if (!e.target.closest || !e.target.closest(".drawer")) shut(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") shut(); });
    // barre du haut : se cache quand on descend, revient des qu'on remonte
    var lastY = 0, top = $("#top");
    window.addEventListener("scroll", function () {
      var y = window.pageYOffset || document.documentElement.scrollTop;
      if (y > lastY + 6 && y > 70) top.classList.add("up"); else if (y < lastY - 6 || y < 30) top.classList.remove("up");
      lastY = y;
    }, { passive: true });
    $("#q").addEventListener("focus", function () { top.classList.remove("up"); });
    setupSheet();
    setupPile();
    mountFontField();
    var bS = $("#bSlot"); if (bS) bS.addEventListener("click", function (e) {
      e.stopPropagation(); var fs = askFiles(false, "Image ou video pour le SLOT selectionne"); if (!fs.length) return;
      runAct("slotReplace", { path: fs[0], mode: "remplir" }, "Remplacer le slot", bS);
    });
    var bP = $("#bPr"); if (bP) bP.addEventListener("click", function (e) {
      e.stopPropagation();
      runAct("exportPremiere", {}, "Exporter vers Premiere", bP, function (res) {
        if (res && res.ok && window.confirm("Projet prêt pour Premiere :\n" + (res.path || "") + "\n\nOuvrir Premiere Pro maintenant ?")) runAct("openPremiere", { path: res.path || "" }, "Ouvrir Premiere", bP);
      });
    });
    var bA = $("#bAdv"); if (bA) bA.addEventListener("click", function (e) { e.stopPropagation(); store("advmode", advMode() ? "0" : "1"); syncAdv(); if (S.f) renderSheet(); toast(advMode() ? "Mode avancé : réglages précis visibles" : "Mode simple"); });
    syncAdv();
    setupPalette();
    setupPresets();
    // cible : actualisee au survol du panneau (pas de sondage permanent)
    root.addEventListener("mouseenter", function () { if (!S.f) return; clearTimeout(tgtT); tgtT = setTimeout(refreshTarget, 120); });
    // boutons des formulaires (RPG, Pokemon, Evolution, Export) : meme circuit que les cartes
    $$("[data-act]", root).forEach(function (b) {
      b.addEventListener("click", function () { runAct(b.dataset.act, b.dataset.arg ? JSON.parse(b.dataset.arg) : null, b.textContent.trim(), b); });
    });
    if ($("#bThumbs")) $("#bThumbs").addEventListener("click", function () {
      var acts = FX.filter(function (f) { return !f.css; }).map(function (f) { return { id: fxId(f).replace(/[^a-z0-9_]+/gi, "_"), a: f.a, arg: f.arg || null, sel: !!f.sel }; });
      var b = this; b.classList.add("busy"); toast("Génération des aperçus... (1 à 3 min, ne touche pas à AE)");
      evalScript("MKX_run('apercus'," + JSON.stringify(JSON.stringify(gather({ acts: acts }))) + ")", function (r) {
        b.classList.remove("busy");
        var res = parse(r);
        if (!res.ok) { toast(res.err || "Échec de la génération.", true); return; }
        toast(res.msg); renderLib(); filterLib();
      });
    });
    $$("[data-lib]", root).forEach(function (b) { b.addEventListener("click", function () { lib(b.dataset.lib); }); });
    // Pokemon : recherche dans le catalogue de tes packs
    $$("[data-pk]", root).forEach(function (b) { b.addEventListener("click", function () { pk(b.dataset.pk); }); });
    var pkT = {};
    [["qO", "pko"], ["qJ", "pkj"]].forEach(function (a) {
      $("#" + a[0]).addEventListener("input", function () {
        clearTimeout(pkT[a[0]]);
        pkT[a[0]] = setTimeout(function () { pkSearch(a[1], $("#" + a[0]).value); }, 180);
      });
      $("#" + a[1]).addEventListener("change", function () { var s = $("#" + a[1]); store(a[1] + "_label", s.options[s.selectedIndex] ? s.options[s.selectedIndex].text : ""); pkThumbs(); });
    });
    ["pkter", "pkplat"].forEach(function (id) { $("#" + id).addEventListener("change", function () { store(id + "_i", String($("#" + id).selectedIndex)); pkThumbs(); }); });
    $$("#pkTabs button").forEach(function (b) { b.addEventListener("click", function () { pkCat(+b.dataset.cat); }); });
    $('[data-k="pkdlgmode"]', root).addEventListener("change", function () { pkTexte(parseInt(load("pkcat") || "0", 10)); });
    $("#pkstyle").addEventListener("change", function () {
      var s = $("#pkstyle"); pk("pkList", { style: s.value, reload: true, max: 5000 });
      toast("Style des sprites : " + s.options[s.selectedIndex].text);
    });
    pkCat(parseInt(load("pkcat") || "0", 10));
    ["pa", "pb"].forEach(function (id) {
      $("#" + id).addEventListener("change", function () {
        var sel = $("#" + id), name = sel.options[sel.selectedIndex] ? sel.options[sel.selectedIndex].text : "";
        store(id + "_name", name);
        var n = $(id === "pa" ? "#na" : "#nb"); n.value = name.toUpperCase(); store(id === "pa" ? "na" : "nb", n.value);
      });
    });
    $("#ter").addEventListener("change", function () { var s = $("#ter"); store("ter_name", s.options[s.selectedIndex].text); });
  }

  function fillSelect(sel, items, keep) {
    sel.innerHTML = "";
    items.forEach(function (t, i) { var o = document.createElement("option"); o.textContent = t; o.value = i; sel.appendChild(o); });
    if (!items.length) { var o = document.createElement("option"); o.textContent = "(vide : mets des PNG dans Persos)"; sel.appendChild(o); }
    var i = items.indexOf(keep); sel.selectedIndex = i >= 0 ? i : 0;
  }
  function lib(action) {
    evalScript("MKX_run(" + JSON.stringify(action) + ",'{}')", function (r) {
      var res = parse(r);
      if (!res.ok) { if (res.err) toast(res.err, true); return; }
      if (!res.persos) return;
      $("#libPath").textContent = res.root; $("#libPath").title = res.root;
      fillSelect($("#pa"), res.persos, load("pa_name") || res.persos[0]);
      fillSelect($("#pb"), res.persos, load("pb_name") || res.persos[1]);
      var ter = res.terrainNames.concat(res.terrains.map(function (t) { return "Image : " + t; }));
      fillSelect($("#ter"), ter, load("ter_name") || "Prairie");
      if (!$("#na").value && res.persos.length) $("#na").value = $("#pa").options[$("#pa").selectedIndex].text.toUpperCase();
      if (!$("#nb").value && res.persos.length) $("#nb").value = $("#pb").options[$("#pb").selectedIndex].text.toUpperCase();
      if (action !== "libList") toast(res.persos.length + " perso(s), " + res.terrains.length + " terrain(s) image");
    });
  }

  function pkFillSel(sel, items, keepLabel) {
    sel.innerHTML = "";
    items.forEach(function (it) { var o = document.createElement("option"); o.textContent = it.label; o.value = it.i; if (it.png) o.dataset.png = it.png; sel.appendChild(o); });
    if (!items.length) { var o = document.createElement("option"); o.textContent = "(aucun resultat)"; o.value = -1; sel.appendChild(o); }
    var k = -1; items.forEach(function (it, i) { if (it.label === keepLabel) k = i; });
    sel.selectedIndex = k >= 0 ? k : 0;
  }
  function pkSearch(id, q) {
    evalScript("MKX_run('pkList'," + JSON.stringify(JSON.stringify({ q: q, max: 5000 })) + ")", function (r) {
      var res = parse(r); if (!res.ok) return;
      pkFillSel($("#" + id), res.items, load(id + "_label"));
      pkThumbs();
    });
  }
  // vignettes : PNG fixe du catalogue (jamais le GIF), plateforme choisie
  var PKROOT = "", PLATF = [];
  function fileUrl(rel) { return rel ? encodeURI("file:///" + (PKROOT + "/" + rel).replace(/\\/g, "/")).replace(/#/g, "%23") : ""; }
  function setThumb(img, rel) { if (rel) img.setAttribute("src", fileUrl(rel)); else img.removeAttribute("src"); }
  function pkThumbs() {
    ["pko", "pkj"].forEach(function (id, k) {
      var s = $("#" + id), o = s.options[s.selectedIndex];
      setThumb($(k ? "#thJ" : "#thO"), o && o.dataset.png ? o.dataset.png : "");
    });
    var pi = $("#pkplat").selectedIndex;
    setThumb($("#thP"), pi > 0 ? PLATF[pi - 1] : "");
  }
  // sous-categories Pokemon : Combat / Evolution / Individuel / Interface
  var PKLAB = [["Adversaire", "Joueur", "adv.", "joueur"], ["D\u00e9part", "Arriv\u00e9e", "d\u00e9part", "arriv\u00e9e"],
    ["Pok\u00e9mon (face)", "Pok\u00e9mon (dos)", "face", "dos"], ["Adversaire", "Joueur", "adv.", "joueur"]];
  // texte des boites (combat / evolution) : champs visibles en mode Personnalisee, exemples selon l'onglet
  var PKTXT = [
    { b1: "... entre en scene !", b2: "A toi de jouer, ... !", n1: "Nom adversaire", n2: "Nom joueur" },
    { b1: "Hein ? ... se met a briller...", b2: "... est devenu ... !", n1: "Nom depart", n2: "Nom arrivee" }
  ];
  function pkTexte(k) {
    var m = $('[data-k="pkdlgmode"]', root), perso = $("#pkdlgperso");
    if (!m || !perso) return;
    perso.hidden = m.value !== "texte";
    var t = PKTXT[k === 1 ? 1 : 0];
    $("#pkb1").placeholder = t.b1; $("#pkb2").placeholder = t.b2;
    $("#labN1").textContent = t.n1; $("#labN2").textContent = t.n2;
  }
  function pkCat(k) {
    k = (k >= 0 && k < 4) ? k : 0;
    pkTexte(k);
    $$("#pkTabs button").forEach(function (b) { b.classList.toggle("on", +b.dataset.cat === k); });
    $$('[data-pane="pk"] [data-cats]').forEach(function (el) { el.classList.toggle("hid", el.dataset.cats.split(" ").indexOf(String(k)) < 0); });
    $("#labO").textContent = PKLAB[k][0]; $("#labJ").textContent = PKLAB[k][1];
    $$(".shO").forEach(function (e) { e.textContent = PKLAB[k][2]; }); $$(".shJ").forEach(function (e) { e.textContent = PKLAB[k][3]; });
    store("pkcat", String(k));
  }
  function pk(action, prm) {
    evalScript("MKX_run(" + JSON.stringify(action) + "," + JSON.stringify(JSON.stringify(prm || {})) + ")", function (r) {
      var res = parse(r);
      if (!res.ok) { if (res.err) toast(res.err, true); $("#pkPath").textContent = "Catalogue introuvable : verifie Bureau\\Violet Cypher\\2 - Bibliotheque (ou bouton Dossier...)"; return; }
      if (!res.items) return;
      if (res.style && $("#pkstyle")) $("#pkstyle").value = res.style;
      $("#pkPath").textContent = res.root + "  (" + res.total + " Pokemon)"; $("#pkPath").title = res.root;
      PKROOT = res.root; PLATF = res.platFiles || [];
      pkFillSel($("#pko"), res.items, load("pko_label"));
      pkFillSel($("#pkj"), res.items, load("pkj_label"));
      var t = ["Auto (herbe / fond evolution)"].concat(res.terrains), pl = ["(aucune : deja dans le terrain)"].concat(res.plats);
      [["pkter", t], ["pkplat", pl]].forEach(function (a) {
        var sel = $("#" + a[0]); sel.innerHTML = "";
        a[1].forEach(function (x) { var o = document.createElement("option"); o.textContent = x; sel.appendChild(o); });
        var i = parseInt(load(a[0] + "_i") || "0", 10); sel.selectedIndex = (i >= 0 && i < a[1].length) ? i : 0;
      });
      pkThumbs();
      if (action !== "pkList") toast(res.total + " Pokemon, " + res.terrains.length + " terrains");
    });
  }

  // ------------------------------------------------------------ PREMIERE PRO
  var MG = { dir: "~/Downloads/Violet_Signal/Premiere/MOGRT", lut: "~/Downloads/Violet_Signal/Premiere/LUTs", files: [] };
  function bootPP() {
    root = $("#pp"); PREFIX = "mk.pp."; root.hidden = false;
    restore();
    MG.dir = load("mgdir") || MG.dir; MG.lut = load("lutdir") || MG.lut;
    var file = extPath + "/host/ppro.jsx";
    evalScript("try{$.evalFile(new File(" + JSON.stringify(file) + "));}catch(e){} (typeof MKP_list=='function')?'OK':'ERR'", function (r) {
      if (r !== "OK") { toast("Violet Cypher : impossible de charger le script hote Premiere.", true); return; }
      listMogrt();
    });
    $("#lutDir").textContent = "LUT : " + MG.lut;
    // plan de travail Premiere (v5.7)
    [["#ppPlan", "MKP_plan()"], ["#ppRushs", "MKP_rushs()"]].forEach(function (b) {
      $(b[0]).addEventListener("click", function () {
        var el = $(b[0]); el.classList.add("busy");
        evalScript(b[1], function (r) { el.classList.remove("busy"); var res = parse(r); if (res.ok) toast(res.msg); else if (res.err) toast(res.err, true); });
      });
    });
    $("#q").addEventListener("input", renderMogrt);
    $("#fmt").addEventListener("change", renderMogrt);
    $("#mgRefresh").addEventListener("click", listMogrt);
    $("#mgOpen").addEventListener("click", function () { evalScript("MKP_open(" + JSON.stringify(MG.dir) + ")"); });
    $("#mgChoose").addEventListener("click", function () {
      evalScript('MKP_choose("Dossier des modeles .mogrt")', function (r) { var res = parse(r); if (res.ok) { MG.dir = res.dir; store("mgdir", MG.dir); listMogrt(); } });
    });
    $("#lutChoose").addEventListener("click", function () {
      evalScript('MKP_choose("Dossier des LUT .cube")', function (r) { var res = parse(r); if (res.ok) { MG.lut = res.dir; store("lutdir", MG.lut); $("#lutDir").textContent = "LUT : " + MG.lut; } });
    });
    $("#lutInstall").addEventListener("click", function () {
      evalScript("MKP_luts(" + JSON.stringify(MG.lut) + ")", function (r) { var res = parse(r); toast(res.ok ? res.msg : (res.err || "Echec"), !res.ok); });
    });
  }
  function listMogrt() {
    evalScript("MKP_list(" + JSON.stringify(MG.dir) + ")", function (r) {
      var res = parse(r);
      if (!res.ok) { toast(res.err || "Lecture du dossier impossible", true); return; }
      MG.files = res.files || [];
      $("#mgDir").textContent = "MOGRT : " + res.dir; $("#mgDir").title = res.dir;
      renderMogrt();
      if (!MG.files.length) toast("Aucun modele : genere le pack depuis After Effects (onglet Premiere du panneau).", true);
    });
  }
  function renderMogrt() {
    var q = $("#q").value.trim().toLowerCase(), fmt = $("#fmt").value, box = $("#mogrts"), last = "";
    box.innerHTML = "";
    MG.files.filter(function (n) {
      return (!q || n.toLowerCase().indexOf(q) >= 0) && (!fmt || n.indexOf(fmt) >= 0);
    }).forEach(function (n) {
      var m = n.match(/^(?:MK )?(.*?)(?: (16x9|9x16))?$/), label = m[1], f = m[2] || "";
      var grp = label.split(" ")[0];
      if (grp !== last) { var g = document.createElement("div"); g.className = "group"; g.textContent = grp; box.appendChild(g); last = grp; }
      var b = document.createElement("button");
      b.innerHTML = "<span></span>" + (f ? "<em>" + f.replace("x", ":") + "</em>" : "");
      b.firstChild.textContent = label;
      b.title = "Inserer a la tete de lecture";
      b.addEventListener("click", function () {
        var p = gather();
        b.classList.add("busy");
        evalScript("MKP_insert(" + [MG.dir, n, String(p.track || 1), JSON.stringify(p)].map(function (x) { return JSON.stringify(x); }).join(",") + ")", function (r) {
          b.classList.remove("busy");
          var res = parse(r); toast(res.ok ? res.msg : (res.err || "Echec"), !res.ok);
        });
      });
      box.appendChild(b);
    });
  }

  // ------------------------------------------------------------ demarrage
  if (!cep && location.hash === "#ae") host = "AEFT";   // apercu dans un navigateur
  if (!cep && location.hash === "#pp") host = "PPRO";
  window.PRISM_ICI = {
    q: host === "AEFT" ? ["#q"] : [], cartes: ".fxcard", barre: document.body, apres: function () { var l = $$("details.cat", root); return l[l.length - 1]; },
    ouvrir: function (id) { var f = fxById(id); if (!f && host === "AEFT") FX.forEach(function (x) { (x.v || []).forEach(function (v) { if (v.a === id) f = x; }); }); if (f) openFx(f); }
  };
  if (host === "AEFT") bootAE();
  else if (host === "PPRO") bootPP();
  else $("#nohost").hidden = false;
})();
