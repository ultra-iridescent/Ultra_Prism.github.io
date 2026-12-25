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
  // apercu : le look, la courbe de chaque couche et le vignettage sont calcules une fois puis reutilises ; un seul dessin par image affichee
  var LK = { de: null, id: null, px: null }, VG = null, TB = [new Float32Array(1025), new Float32Array(1025), new Float32Array(1025)], prevu = false;
  function draw() { if (prevu) return; prevu = true; requestAnimationFrame(function () { prevu = false; dessine(); }); }
  function look(L) {   // image passee dans la LUT (17 points, trilineaire), gardee tant que l'image et le look ne changent pas
    if (LK.de === base && LK.id === CUR.id) return LK.px;
    var s = base.data, o = new Float32Array(s.length), N = 17, k = (N - 1) / 255;
    for (var p = 0; p < s.length; p += 4) {
      var fr = s[p] * k, fg = s[p + 1] * k, fb = s[p + 2] * k, r0 = Math.min(N - 2, fr | 0), g0 = Math.min(N - 2, fg | 0), b0 = Math.min(N - 2, fb | 0), dr = fr - r0, dg = fg - g0, db = fb - b0;
      for (var c = 0; c < 3; c++) {
        var i0 = ((b0 * N + g0) * N + r0) * 3 + c, i1 = i0 + N * 3, i2 = i0 + N * N * 3, i3 = i2 + N * 3;
        var c00 = L[i0] + (L[i0 + 3] - L[i0]) * dr, c10 = L[i1] + (L[i1 + 3] - L[i1]) * dr, c01 = L[i2] + (L[i2 + 3] - L[i2]) * dr, c11 = L[i3] + (L[i3 + 3] - L[i3]) * dr;
        var c0 = c00 + (c10 - c00) * dg, c1 = c01 + (c11 - c01) * dg; o[p + c] = c0 + (c1 - c0) * db;
      }
    }
    LK = { de: base, id: CUR.id, px: o }; return o;
  }
  function courbes() {
    var ev = Math.pow(2, V.exposure), con = V.contrast / 100, hl = V.highlights / 100, sh = V.shadows / 100, fd = V.faded / 100, m = [1 + 0.003 * V.temp, 1 - 0.0022 * V.tint, 1 - 0.003 * V.temp];
    for (var c = 0; c < 3; c++) for (var i = 0; i < 1025; i++) {
      var v = Math.min(1, Math.pow(Math.pow(i / 1024, 2.2) * ev * m[c], 1 / 2.2)); v += con * 0.9 * (v - 0.5) * (1 - Math.abs(2 * v - 1));
      v += sh * 0.22 * Math.exp(-Math.pow((v - 0.25) / 0.2, 2)) + hl * 0.22 * Math.exp(-Math.pow((v - 0.75) / 0.2, 2)); TB[c][i] = v * (1 - fd * 0.2) + fd * 0.1;
    }
  }
  function bords(W, H) {
    if (VG && VG.W === W && VG.H === H) return VG.m; var m = new Float32Array(W * H);
    for (var y = 0, p = 0; y < H; y++) for (var x = 0; x < W; x++, p++) { var dx = (x - W / 2) / (W / 2), dy = (y - H / 2) / (H / 2); m[p] = Math.pow(Math.max(0, (Math.sqrt(dx * dx + dy * dy) / 1.414 - 0.3) / 0.7), 2); }
    VG = { W: W, H: H, m: m }; return m;
  }
  function dessine() {
    if (!base) return; if (before) { g.putImageData(base, 0, 0); return; }
    var out = g.createImageData(base.width, base.height), s = base.data, d = out.data, L = lut(CUR), q = L ? look(L) : null, mix = L ? V.intensity / 100 : 0;
    var sat = V.saturation / 100, vib = V.vibrance / 100, vg = V.vignette / 3 * 0.7, B = vg ? bords(base.width, base.height) : null, T0 = TB[0], T1 = TB[1], T2 = TB[2], e = 1024 / 255; courbes();
    for (var p = 0, i = 0; p < s.length; p += 4, i++) {
      var r = s[p], v = s[p + 1], b = s[p + 2];
      if (q) { r += (q[p] - r) * mix; v += (q[p + 1] - v) * mix; b += (q[p + 2] - b) * mix; }
      r = T0[r < 0 ? 0 : r > 255 ? 1024 : (r * e + 0.5) | 0]; v = T1[v < 0 ? 0 : v > 255 ? 1024 : (v * e + 0.5) | 0]; b = T2[b < 0 ? 0 : b > 255 ? 1024 : (b * e + 0.5) | 0];
      var Y = 0.2126 * r + 0.7152 * v + 0.0722 * b, f = sat * (vib ? 1 + vib * (1 - Math.max(r, v, b) + Math.min(r, v, b)) * 0.8 : 1), k = vg ? 255 * (1 + vg * B[i]) : 255;
      d[p] = (Y + (r - Y) * f) * k; d[p + 1] = (Y + (v - Y) * f) * k; d[p + 2] = (Y + (b - Y) * f) * k; d[p + 3] = 255;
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
      b.dataset.id = l.id;
      b.addEventListener("click", function () { CUR = CUR && CUR.id === l.id ? null : l; store("cur", CUR ? CUR.id : ""); marque(); draw(); status(CUR ? "Look « " + l.n + " » : clique « Appliquer le look »." : "Look retiré de l'aperçu."); });
      box.appendChild(b);
    });
  }
  function marque() { [].forEach.call(document.querySelectorAll(".lk"), function (b) { b.setAttribute("aria-pressed", CUR && CUR.id === b.dataset.id ? "true" : "false"); }); }
  window.PRISM_ICI = {
    q: ["#q"], cartes: ".lk", dernier: null, ouvrir: function (id) {
      var t = document.querySelector('.tabs [data-tab="looks"]'); if (t) t.click(); SRC = "Tous"; $("#q").value = ""; renderCats(); render();
      LOOKS.forEach(function (l) { if (l.id === id) CUR = l; }); store("cur", id); marque(); draw(); PRISM.montre(document.querySelector('.lk[data-id="' + id + '"]'));
    }
  };
  var cid = load("cur", ""); LOOKS.forEach(function (l) { if (l.id === cid) CUR = l; });
  $("#q").addEventListener("input", render);

  // ---------- appliquer
  function copy(t) { var c = $("#clip"); c.value = t; c.select(); try { document.execCommand("copy"); } catch (e) {} }
  function pose(p, n) {
    if (n) copy("IV " + n);
    evalScript("IV_apply(" + JSON.stringify(JSON.stringify(p)) + "," + JSON.stringify(n) + ")", function (r) {
      var res = parse(r); status(res.ok ? res.msg : res.err, !res.ok); if (res.ok && window.PRISM) PRISM.fait(n ? "Look " + n : "Réglages simples", function () { pose(p, n); });
    });
  }
  $("#applyLook").addEventListener("click", function () {
    if (!CUR) { status("Choisis d'abord un look dans la galerie.", true); return; }
    var p = { exposure: 0, contrast: 0, highlights: 0, shadows: 0, whites: 0, blacks: 0, temp: 0, tint: 0, saturation: 100, vibrance: 0, faded: 0, vignette: Math.round(CUR.fx[3] / 100 * 3 * 10) / 10, intensity: V.intensity };
    pose(p, CUR.n);
  });
  $("#applySimple").addEventListener("click", function () {
    var p = {}; for (var k in V) if (k !== "intensity") p[k] = V[k];
    pose(p, "");
  });
  var appData = ""; try { appData = cep.getSystemPath("userData"); appData = decodeURI(appData).replace(/^file:\/\/\//, ""); } catch (e) {}
  $("#dirLut").addEventListener("click", function () { evalScript("IV_open(" + JSON.stringify(appData + "/Adobe/Common/LUTs/Creative") + ")", function (r) { var res = parse(r); status(res.ok ? "Dossier des LUT ouvert (aussi dans Photoshop : Calque > Correspondance de couleurs > Charger LUT 3D)." : res.err, !res.ok); }); });
  $("#dirLr").addEventListener("click", function () { evalScript("IV_open(" + JSON.stringify(appData + "/Adobe/CameraRaw/Settings/Infra-Vert") + ")", function (r) { var res = parse(r); status(res.ok ? "Presets Lightroom / Camera Raw (groupe « Infra-Vert »)." : res.err, !res.ok); }); });

  renderCats(); render(); loadBase("img/sample.png", "image d'essai");
  if (cep) evalScript("typeof IV_apply", function (t) { if (t !== "function") evalScript("try{$.evalFile(new File(" + JSON.stringify(extPath + "/host/up_core.jsx") + "));}catch(e0){} $.evalFile(new File(" + JSON.stringify(extPath + "/host/vert.jsx") + "))"); });
})();
