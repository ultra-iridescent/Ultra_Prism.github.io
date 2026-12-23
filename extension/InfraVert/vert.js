/* Infra-Vert : galerie de looks (LUT + presets Lightroom) et reglages simples, apercu en direct. Donnees : window.IV_LOOKS (looks.js) */
(function () {
  "use strict";
  var cep = window.__adobe_cep__, $ = function (s) { return document.querySelector(s); };
  var LOOKS = window.IV_LOOKS || [], APP = "PPRO";
  try { APP = JSON.parse(cep.getHostEnvironment()).appName || "PPRO"; } catch (e) {}
  document.documentElement.style.setProperty("--acc", "#96be71"); document.documentElement.style.setProperty("--accInk", "#10210a");
  $("#app").textContent = APP === "AEFT" ? "Étalonnage · After Effects" : (cep ? "Étalonnage · Premiere Pro" : "Étalonnage");
  var extPath = ""; try { extPath = decodeURI(cep.getSystemPath("extension")).replace(/^file:\/\/\//, "").replace(/^file:\/\//, ""); } catch (e) {}
  function evalScript(code, cb) { if (!cep) { if (cb) cb('{"ok":false,"err":"Aperçu navigateur : ouvre le panneau dans Premiere Pro ou After Effects."}'); return; } cep.evalScript(code, cb || function () {}); }
  function parse(r) { try { return JSON.parse(r); } catch (e) { return { ok: false, err: String(r || "Pas de réponse.") }; } }
  var stT; function status(m, bad) { var s = $("#status"); s.textContent = m; s.className = "status " + (bad ? "bad" : "ok"); clearTimeout(stT); stT = setTimeout(function () { s.className = "status"; }, bad ? 8000 : 6000); }
  function store(k, v) { try { localStorage.setItem("iv." + k, v); } catch (e) {} }
  function load(k, d) { try { var v = localStorage.getItem("iv." + k); return v === null ? d : v; } catch (e) { return d; } }

  // ---------- reglages simples (noms Lumetri)
  var SL = [["exposure", "Lumière", -2, 2, 0.05, 0], ["contrast", "Contraste", -100, 100, 1, 0], ["highlights", "Hautes lum.", -100, 100, 1, 0], ["shadows", "Ombres", -100, 100, 1, 0],
    ["temp", "Chaleur", -100, 100, 1, 0], ["tint", "Teinte", -100, 100, 1, 0], ["saturation", "Couleurs", 0, 200, 1, 100], ["vibrance", "Vibrance", -100, 100, 1, 0],
    ["faded", "Fondu", 0, 100, 1, 0], ["vignette", "Vignette", -3, 3, 0.1, 0], ["intensity", "Force du look", 0, 200, 1, 100]];
  var V = {};
  SL.forEach(function (s) {
    V[s[0]] = parseFloat(load("v_" + s[0], s[5]));
    var lab = document.createElement("label"); lab.className = "sl";
    lab.innerHTML = '<span></span><input type="range"><input type="number">';
    lab.querySelector("span").textContent = s[1];
    var r = lab.querySelectorAll("input")[0], n = lab.querySelectorAll("input")[1];
    [r, n].forEach(function (el) { el.min = s[2]; el.max = s[3]; el.step = s[4]; el.value = V[s[0]]; el.setAttribute("aria-label", s[1]); });
    var upd = function (v) { v = parseFloat(v); if (isNaN(v)) return; V[s[0]] = v; r.value = v; n.value = v; store("v_" + s[0], v); draw(); };
    r.addEventListener("input", function () { upd(r.value); }); n.addEventListener("change", function () { upd(n.value); });
    lab.reset = function () { upd(s[5]); };
    $("#sliders").appendChild(lab);
  });
  $("#reset").addEventListener("click", function () { Array.prototype.forEach.call(document.querySelectorAll("#sliders .sl"), function (l) { l.reset(); }); });

  // ---------- apercu (LUT 17 points + reglages, meme logique que les plugins)
  var cv = $("#cv"), g = cv.getContext("2d"), base = null, CUR = null, LUTB = {}, before = false;
  function lut(look) { if (!look) return null; if (!LUTB[look.id]) { var b = atob(look.lut), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); LUTB[look.id] = a; } return LUTB[look.id]; }
  function loadBase(src, label) {
    var im = new Image(); im.onload = function () {
      var w = 480, h = Math.round(480 * im.height / im.width); cv.width = w; cv.height = h;
      var c2 = document.createElement("canvas"); c2.width = w; c2.height = h; var g2 = c2.getContext("2d"); g2.drawImage(im, 0, 0, w, h);
      base = g2.getImageData(0, 0, w, h); $("#tag").textContent = "Aperçu : " + label; draw();
    }; im.onerror = function () { status("Image d'aperçu illisible.", true); }; im.src = src;
  }
  function draw() {
    if (!base) return;
    var out = g.createImageData(base.width, base.height), s = base.data, d = out.data, L = before ? null : lut(CUR), N = 17, k = (N - 1) / 255;
    var mix = V.intensity / 100, ev = Math.pow(2, V.exposure), con = V.contrast / 100, hl = V.highlights / 100, sh = V.shadows / 100;
    var tr = 1 + 0.003 * V.temp, tb = 1 - 0.003 * V.temp, tg = 1 - 0.0022 * V.tint, sat = V.saturation / 100, vib = V.vibrance / 100, fd = V.faded / 100, vg = V.vignette / 3;
    var W = base.width, H = base.height;
    for (var y = 0, p = 0; y < H; y++) for (var x = 0; x < W; x++, p += 4) {
      var r = s[p], gg = s[p + 1], b = s[p + 2];
      if (L) {   // trilineaire
        var fr = r * k, fg = gg * k, fb = b * k, r0 = Math.min(N - 2, fr | 0), g0 = Math.min(N - 2, fg | 0), b0 = Math.min(N - 2, fb | 0), dr = fr - r0, dg = fg - g0, db = fb - b0, o = [0, 0, 0];
        for (var c = 0; c < 3; c++) {
          var i000 = ((b0 * N + g0) * N + r0) * 3 + c, i100 = i000 + 3, i010 = i000 + N * 3, i110 = i010 + 3, i001 = i000 + N * N * 3, i101 = i001 + 3, i011 = i001 + N * 3, i111 = i011 + 3;
          var c00 = L[i000] + (L[i100] - L[i000]) * dr, c10 = L[i010] + (L[i110] - L[i010]) * dr, c01 = L[i001] + (L[i101] - L[i001]) * dr, c11 = L[i011] + (L[i111] - L[i011]) * dr;
          var c0 = c00 + (c10 - c00) * dg, c1 = c01 + (c11 - c01) * dg; o[c] = c0 + (c1 - c0) * db;
        }
        r = r + (o[0] - r) * mix; gg = gg + (o[1] - gg) * mix; b = b + (o[2] - b) * mix;
      }
      var R = r / 255, G = gg / 255, B = b / 255;
      if (!before) {
        R = Math.pow(Math.pow(R, 2.2) * ev * tr, 1 / 2.2); G = Math.pow(Math.pow(G, 2.2) * ev * tg, 1 / 2.2); B = Math.pow(Math.pow(B, 2.2) * ev * tb, 1 / 2.2);
        var arr = [R, G, B];
        for (var j = 0; j < 3; j++) { var v = Math.min(1, arr[j]); v = v + con * 0.9 * (v - 0.5) * (1 - Math.abs(2 * v - 1)); v += sh * 0.22 * Math.exp(-Math.pow((v - 0.25) / 0.2, 2)) + hl * 0.22 * Math.exp(-Math.pow((v - 0.75) / 0.2, 2)); v = v * (1 - fd * 0.2) + fd * 0.1; arr[j] = v; }
        var Y = 0.2126 * arr[0] + 0.7152 * arr[1] + 0.0722 * arr[2], mx = Math.max(arr[0], arr[1], arr[2]), mn = Math.min(arr[0], arr[1], arr[2]), st = mx - mn;
        var f = sat * (1 + vib * (1 - st) * 0.8);
        R = Y + (arr[0] - Y) * f; G = Y + (arr[1] - Y) * f; B = Y + (arr[2] - Y) * f;
        if (vg) { var dx = (x - W / 2) / (W / 2), dy = (y - H / 2) / (H / 2), rr = Math.sqrt(dx * dx + dy * dy) / 1.414, m = 1 + vg * 0.7 * Math.pow(Math.max(0, (rr - 0.3) / 0.7), 2); R *= m; G *= m; B *= m; }
      }
      d[p] = R * 255; d[p + 1] = G * 255; d[p + 2] = B * 255; d[p + 3] = 255;
    }
    g.putImageData(out, 0, 0);
  }
  var ba = $("#ba");
  ["mousedown", "touchstart"].forEach(function (ev) { ba.addEventListener(ev, function () { before = true; draw(); }); });
  ["mouseup", "mouseleave", "touchend"].forEach(function (ev) { ba.addEventListener(ev, function () { if (before) { before = false; draw(); } }); });
  $("#shot").addEventListener("click", function () {
    evalScript("IV_frame()", function (r) { var res = parse(r); if (!res.ok) { status(res.err, true); return; } loadBase(encodeURI("file:///" + res.file).replace(/#/g, "%23") + "?" + Date.now(), "ton image"); status("Aperçu sur ton image."); });
  });

  // ---------- galerie
  var SRC = load("src", "Tous");
  function renderCats() {
    var n = $("#cats"), x = n.scrollLeft; n.innerHTML = "";
    ["Tous", "alexandergrades", "fancienton"].forEach(function (c) {
      var b = document.createElement("button"); b.type = "button"; b.className = "chip"; b.setAttribute("aria-pressed", c === SRC ? "true" : "false");
      b.textContent = c === "Tous" ? "Tous " : c + " "; var sm = document.createElement("small"); sm.textContent = c === "Tous" ? LOOKS.length : LOOKS.filter(function (l) { return l.src === c; }).length; b.appendChild(sm);
      b.addEventListener("click", function () { SRC = c; store("src", c); renderCats(); render(); }); n.appendChild(b);
    });
    catsKeep(n, x);
  }
  // barre des categories : garde sa position au clic, molette = defilement horizontal, fondu quand il reste des onglets
  function catsEdges() { var n = $("#cats"); n.classList.toggle("g", n.scrollLeft > 2); n.classList.toggle("d", n.scrollLeft + n.clientWidth < n.scrollWidth - 2); }
  function catsKeep(n, x) {
    n.scrollLeft = x;
    var on = n.querySelector('[aria-pressed="true"]');
    if (on) { var l = on.offsetLeft, r = l + on.offsetWidth; if (l < n.scrollLeft) n.scrollLeft = l - 24; else if (r > n.scrollLeft + n.clientWidth) n.scrollLeft = r - n.clientWidth + 24; }
    catsEdges();
  }
  $("#cats").addEventListener("wheel", function (e) { if (this.scrollWidth <= this.clientWidth || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; e.preventDefault(); this.scrollLeft += e.deltaY; }, { passive: false });
  $("#cats").addEventListener("scroll", catsEdges);
  window.addEventListener("resize", catsEdges);
  function norm(s) { return String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); }
  function render() {
    var q = norm($("#q").value.trim()), box = $("#list"); box.innerHTML = "";
    LOOKS.filter(function (l) { return (SRC === "Tous" || l.src === SRC) && (!q || norm(l.n + " " + l.src).indexOf(q) >= 0); }).forEach(function (l) {
      var b = document.createElement("button"); b.type = "button"; b.className = "lk"; b.setAttribute("aria-pressed", CUR && CUR.id === l.id ? "true" : "false");
      b.title = l.n + (l.note ? " · " + l.note : "");
      var im = document.createElement("img"); im.src = "img/looks/" + l.id + ".jpg"; im.alt = ""; im.loading = "lazy";
      var sp = document.createElement("span"); sp.textContent = l.n; var sm = document.createElement("small"); sm.textContent = l.src; sp.appendChild(sm);
      b.appendChild(im); b.appendChild(sp);
      b.addEventListener("click", function () { CUR = CUR && CUR.id === l.id ? null : l; store("cur", CUR ? CUR.id : ""); render(); draw(); status(CUR ? "Look « " + l.n + " » : clique « Appliquer le look »." : "Look retiré de l'aperçu."); });
      box.appendChild(b);
    });
  }
  var cid = load("cur", ""); LOOKS.forEach(function (l) { if (l.id === cid) CUR = l; });
  $("#q").addEventListener("input", render);

  // ---------- appliquer
  function copy(t) { var c = $("#clip"); c.value = t; c.select(); try { document.execCommand("copy"); } catch (e) {} }
  $("#applyLook").addEventListener("click", function () {
    if (!CUR) { status("Choisis d'abord un look dans la galerie.", true); return; }
    var p = { exposure: 0, contrast: 0, highlights: 0, shadows: 0, whites: 0, blacks: 0, temp: 0, tint: 0, saturation: 100, vibrance: 0, faded: 0, vignette: Math.round(CUR.fx[3] / 100 * 3 * 10) / 10, intensity: V.intensity };
    copy("IV " + CUR.n);
    evalScript("IV_apply(" + JSON.stringify(JSON.stringify(p)) + "," + JSON.stringify(CUR.n) + ")", function (r) { var res = parse(r); status(res.ok ? res.msg : res.err, !res.ok); });
  });
  $("#applySimple").addEventListener("click", function () {
    var p = {}; for (var k in V) if (k !== "intensity") p[k] = V[k];
    evalScript("IV_apply(" + JSON.stringify(JSON.stringify(p)) + ",\"\")", function (r) { var res = parse(r); status(res.ok ? res.msg : res.err, !res.ok); });
  });
  var appData = ""; try { appData = cep.getSystemPath("userData"); appData = decodeURI(appData).replace(/^file:\/\/\//, ""); } catch (e) {}
  $("#dirLut").addEventListener("click", function () { evalScript("IV_open(" + JSON.stringify(appData + "/Adobe/Common/LUTs/Creative") + ")", function (r) { var res = parse(r); status(res.ok ? "Dossier des LUT ouvert (aussi dans Photoshop : Calque > Correspondance de couleurs > Charger LUT 3D)." : res.err, !res.ok); }); });
  $("#dirLr").addEventListener("click", function () { evalScript("IV_open(" + JSON.stringify(appData + "/Adobe/CameraRaw/Settings/Infra-Vert") + ")", function (r) { var res = parse(r); status(res.ok ? "Presets Lightroom / Camera Raw (groupe « Infra-Vert »)." : res.err, !res.ok); }); });

  renderCats(); render(); loadBase("img/sample.png", "image d'essai");
  if (cep) evalScript("typeof IV_apply", function (t) { if (t !== "function") evalScript("try{$.evalFile(new File(" + JSON.stringify(extPath + "/host/up_core.jsx") + "));}catch(e0){} $.evalFile(new File(" + JSON.stringify(extPath + "/host/vert.jsx") + "))"); });
})();
