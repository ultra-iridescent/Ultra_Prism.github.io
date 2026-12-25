/* Barre Prism, commune aux 6 plugins : passer d'un plugin a l'autre, chercher un effet dans tous les plugins,
   refaire le dernier effet, aller d'un effet pose a l'autre dans la timeline, tout au clavier.
   Source : outils/commun (copie dans chaque extension par outils/synchro.py).
   Le panneau peut fournir window.PRISM_ICI = { q: [champs], cartes: "selecteur", ouvrir: function (id) {}, dernier: function () { return { n, f } } } */
(function () {
  "use strict";
  var cep = window.__adobe_cep__, fs = window.cep && window.cep.fs, ICI = window.PRISM_ICI || {}, H = {};
  var PL = [
    { d: "VioletCypher", id: "com.motionkit.panel.main", n: "Violet Cypher", h: ["AEFT", "PPRO"], fx: ["AEFT"], f: ["effets.js"], c: "#b8a6e6" },
    { d: "UltraJaune", id: "com.gseven.ultrajaune.panel", n: "UltraJaune", h: ["AEFT", "PPRO"], f: ["data.js"], c: "#f8e6c2" },
    { d: "Infrarouge", id: "com.gseven.infrarouge.panel", n: "Infra-Rouge", h: ["PPRO"], f: ["data.js"], c: "#fc7aa8" },
    { d: "UltraBleu", id: "com.gseven.ultrableu.panel", n: "Ultra Bleu", h: ["PPRO"], f: ["data.js", "sfxdata.js"], c: "#6db8ff" },
    { d: "InfraOrange", id: "com.gseven.infraorange.panel", n: "Infra-Orange", h: ["AEFT"], f: ["data.js"], c: "#ff9f3a" },
    { d: "InfraVert", id: "com.gseven.infravert.panel", n: "Infra-Vert", h: ["AEFT", "PPRO"], f: ["looks.js"], c: "#96be71" }
  ];
  var ext = "", APP = "PPRO", data = "";
  try { ext = decodeURI(cep.getSystemPath("extension")).replace(/^file:\/\/\//, navigator.platform.indexOf("Win") === 0 ? "" : "/").replace(/^file:\/\//, ""); } catch (e) {}
  try { APP = JSON.parse(cep.getHostEnvironment()).appName || APP; } catch (e) {}
  try { data = decodeURI(cep.getSystemPath("userData")).replace(/^file:\/\/\//, navigator.platform.indexOf("Win") === 0 ? "" : "/").replace(/^file:\/\//, "") + "/VioletCypher"; } catch (e) {}
  if (!cep && /#ae/.test(location.hash)) APP = "AEFT";
  var MOI = (ext || decodeURI(location.pathname).replace(/\/[^\/]*$/, "")).split("/").pop();
  function lire(d, f) {   // fichier d'un plugin voisin
    if (fs) { var r = fs.readFile(ext.replace(/\/[^\/]*$/, "") + "/" + d + "/" + f); return r.err ? null : r.data; }
    try { var x = new XMLHttpRequest(); x.open("GET", "../" + d + "/" + f, false); x.send(); return x.status === 200 ? x.responseText : null; } catch (e) { return null; }
  }
  function la(p) { return p.d === MOI || (fs ? !fs.stat(ext.replace(/\/[^\/]*$/, "") + "/" + p.d + "/index.html").err : true); }
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; }
  function norm(s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }
  function visible(e) { return e.getClientRects().length > 0; }
  function dire(m, bad) {
    var s = document.querySelector("#status"), t = document.querySelector("#toast");
    if (s) { s.textContent = m; s.className = "status " + (bad ? "bad" : "ok"); }
    else if (t) { t.textContent = m; t.className = "on" + (bad ? " err" : ""); clearTimeout(H.t); H.t = setTimeout(function () { t.className = bad ? "err" : ""; }, 2600); }
  }
  function hote(code, cb) {   // moteur charge au premier besoin
    if (!cep) { cb({ ok: false, err: "Ouvre ce panneau dans Premiere Pro ou After Effects." }); return; }
    cep.evalScript("try{if(typeof PRISM_saut!='function')$.evalFile(new File(" + JSON.stringify(ext + "/host/prism.jsx") + "));" + code + "}catch(e){'{\"ok\":false,\"err\":\"'+String(e).replace(/[\"\\\\\\r\\n]/g,' ')+'\"}'}", function (r) {
      var o; try { o = JSON.parse(r); } catch (e) { o = { ok: false, err: "Le logiciel ne répond pas." }; } cb(o);
    });
  }

  // ---------------------------------------------------------------- barre
  var bar = el("nav"), ps = PL.filter(function (p) { return p.h.indexOf(APP) >= 0 && la(p); });
  bar.id = "prism"; bar.setAttribute("aria-label", "Plugins Prism");
  ps.forEach(function (p) {
    var b = el("button", "pp"), im = el("img"); b.type = "button"; b.title = p.d === MOI ? p.n + " (ici)" : "Ouvrir " + p.n; b.setAttribute("aria-label", b.title);
    im.src = p.d === MOI ? "img/logo.png" : "../" + p.d + "/img/logo.png"; im.alt = ""; b.style.setProperty("--pc", p.c); b.appendChild(im);
    if (p.d === MOI) b.setAttribute("aria-current", "true"); else b.addEventListener("click", function () { aller(p); });
    bar.appendChild(b);
  });
  bar.appendChild(el("span", "ps"));
  function outil(txt, titre, fn) { var b = el("button", "po", txt); b.type = "button"; b.title = titre; b.setAttribute("aria-label", titre); b.addEventListener("click", fn); bar.appendChild(b); return b; }
  outil("◀", "Effet posé précédent dans la timeline", function () { saut(-1); });
  outil("▶", "Effet posé suivant dans la timeline", function () { saut(1); });
  var re = outil("↻ Refaire", "Refaire le dernier effet", refaire);
  (ICI.barre || document.querySelector(".top") || document.body).insertBefore(bar, (ICI.barre || document.querySelector(".top") || document.body).firstChild);
  function saut(d) { hote("PRISM_saut(" + d + ")", function (r) { dire(r.ok ? r.msg : r.err, !r.ok); }); }

  // ---------------------------------------------------------------- refaire
  var DER = null;
  function der() { return DER || (ICI.dernier ? ICI.dernier() : null); }
  function peintRe() { var d = der(); re.disabled = !d; re.title = d ? "Refaire : " + d.n + " (mêmes réglages)" : "Aucun effet posé pour l'instant"; re.setAttribute("aria-label", re.title); }
  function refaire() { var d = der(); if (d) d.f(); }
  window.PRISM = { fait: function (n, f) { DER = { n: n, f: f }; peintRe(); }, norm: norm };
  peintRe();

  // ---------------------------------------------------------------- aller a un effet d'un autre plugin
  // panneau deja ouvert : evenement ; panneau ferme : petit fichier lu a son ouverture
  var EV = "com.gseven.prism.ouvrir";
  function aller(p, id) {
    if (!cep) { location.href = "../" + p.d + "/index.html" + (id ? "?prism=" + encodeURIComponent(id) : "") + location.hash; return; }
    if (id) {
      var m = JSON.stringify({ d: p.d, id: id, t: Date.now() });
      if (fs && data) { fs.makedir(data); fs.writeFile(data + "/prism.json", m); }
      try { cep.dispatchEvent({ type: EV, scope: "APPLICATION", appId: APP, extensionId: cep.getExtensionId ? cep.getExtensionId() : "", data: m }); } catch (e) {}
    }
    cep.requestOpenExtension(p.id, "");
  }
  function recu(m) {
    try { if (typeof m === "string") m = JSON.parse(m); } catch (e) { return; }
    if (!m || m.d !== MOI || !(Date.now() - m.t < 20000) || H.vu === m.t) return;
    H.vu = m.t; if (fs && data) fs.deleteFile(data + "/prism.json"); ouvrir(m.id);
  }
  function ouvrir(id) { if (ICI.ouvrir) ICI.ouvrir(id); }
  window.PRISM.montre = function (c) {   // amene une carte sous les yeux et la fait clignoter
    if (!c) return; c.scrollIntoView({ block: "center" }); c.classList.remove("prism-ici"); void c.offsetWidth; c.classList.add("prism-ici"); vise(c);
    setTimeout(function () { c.classList.remove("prism-ici"); }, 1800);
  };
  if (cep) {
    try { cep.addEventListener(EV, function (e) { recu(e.data); }); } catch (e) {}
    setTimeout(function () { if (fs && data) { var r = fs.readFile(data + "/prism.json"); if (!r.err) recu(r.data); } }, 400);
  } else { var qm = /[?&]prism=([^&#]+)/.exec(location.search); if (qm) setTimeout(function () { ouvrir(decodeURIComponent(qm[1])); }, 300); }

  // ---------------------------------------------------------------- recherche dans les autres plugins (catalogues lus une seule fois, a la premiere recherche)
  var CAT = null;
  function catalogue() {
    if (CAT) return CAT; CAT = [];
    ps.forEach(function (p) {
      if (p.d === MOI || (p.fx && p.fx.indexOf(APP) < 0)) return;
      var w = {}, ok = true;
      p.f.forEach(function (f) { var s = lire(p.d, f); if (s) try { new Function("window", s)(w); } catch (e) { ok = false; } });
      if (!ok) return;
      function aj(id, n, k) { CAT.push({ p: p, id: id, n: n, t: norm(n + " " + (k || "")) }); }
      (w.VC_EFFETS || []).forEach(function (f) { aj(f.a + (f.arg ? ":" + f.arg.type : ""), f.n, f.k); });
      ((w.PLUGIN || {}).groupes || []).forEach(function (g) { g.fx.forEach(function (f) { if (!(APP === "AEFT" && f.ae === false)) aj(f.id, f.n, (f.info || "") + " " + g.t); }); });
      ((w.SFX || {}).moments || []).forEach(function (m) { aj("sfx:" + m.id, m.n, "son sfx " + m.g + " " + m.i); });
      (w.IV_LOOKS || []).forEach(function (l) { aj(l.id, "Look " + l.n, "couleur etalonnage " + l.src); });
    });
    return CAT;
  }
  var box = el("section"); box.id = "prismRes"; box.hidden = true;
  function chercher(q) {
    q = norm(q.trim()); box.innerHTML = ""; box.hidden = true; if (q.length < 2) return;
    var mots = q.split(/\s+/), r = catalogue().filter(function (x) { return mots.every(function (m) { return x.t.indexOf(m) >= 0; }); });
    if (!r.length) return;
    r.sort(function (a, b) { return (norm(b.n).indexOf(q) === 0) - (norm(a.n).indexOf(q) === 0); });
    box.appendChild(el("h2", "", "Dans les autres plugins"));
    r.slice(0, 12).forEach(function (x) {
      var b = el("button", "pr"), im = el("img"); b.type = "button"; im.src = "../" + x.p.d + "/img/logo.png"; im.alt = ""; b.append(im, el("b", "", x.n), el("small", "", x.p.n));
      b.title = "Ouvrir dans " + x.p.n; b.addEventListener("click", function () { aller(x.p, x.id); }); box.appendChild(b);
    });
    if (r.length > 12) box.appendChild(el("p", "hint", "+ " + (r.length - 12) + " autres : précise ta recherche."));
    box.hidden = false;
  }
  var QS = (ICI.q || ["#q"]).map(function (s) { return document.querySelector(s); }).filter(Boolean), CARTES = (ICI.cartes || ".card") + ", #prismRes .pr", tq;
  QS.forEach(function (q) {
    q.addEventListener("input", function () { clearTimeout(tq); tq = setTimeout(function () { place(q); chercher(q.value); }, 140); });
  });
  function place(q) { var z = ICI.apres ? ICI.apres(q) : document.querySelector("#list"); if (z && box.previousElementSibling !== z) z.parentNode.insertBefore(box, z.nextSibling); }

  // ---------------------------------------------------------------- clavier
  // Les fleches ne sont prises a Premiere / After Effects que pendant une recherche ou un parcours au clavier :
  // apres un clic a la souris, elles continuent de deplacer la tete de lecture.
  var PRIS = false;
  function prendre(on) {
    if (PRIS === on) return; PRIS = on; document.documentElement.classList.toggle("prism-clavier", on);
    if (cep && cep.registerKeyEventsInterest) try { cep.registerKeyEventsInterest(on ? JSON.stringify([13, 27, 37, 38, 39, 40].map(function (k) { return { keyCode: k }; })) : ""); } catch (e) {}
  }
  function vise(c) { prendre(true); try { c.focus({ preventScroll: true }); } catch (e) {} c.scrollIntoView({ block: "nearest" }); }
  function cartes() { return [].filter.call(document.querySelectorAll(CARTES), visible); }
  function voisin(c, k) {
    var a = c.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2, best = null, bd = 1e9;
    cartes().forEach(function (o) {
      if (o === c) return; var r = o.getBoundingClientRect(), dx = r.left + r.width / 2 - ax, dy = r.top + r.height / 2 - ay, m = Math.min(a.height, r.height) / 2, d;
      if (k === "ArrowRight" || k === "ArrowLeft") { var s = k === "ArrowRight" ? 1 : -1; if (Math.abs(dy) > m || dx * s <= 1) return; d = Math.abs(dx); }
      else { var v = k === "ArrowDown" ? 1 : -1; if (dy * v <= m) return; d = Math.abs(dy) * 4 + Math.abs(dx); }
      if (d < bd) { bd = d; best = o; }
    });
    if (!best && (k === "ArrowRight" || k === "ArrowLeft")) { var l = cartes(), i = l.indexOf(c) + (k === "ArrowRight" ? 1 : -1); best = l[i] || null; }
    return best;
  }
  document.addEventListener("focusin", function (e) { if (QS.indexOf(e.target) >= 0) prendre(true); else if (!e.target.closest || !e.target.closest(CARTES)) prendre(false); });
  document.addEventListener("mousedown", function (e) { if (QS.indexOf(e.target) < 0) prendre(false); }, true);
  window.addEventListener("blur", function () { prendre(false); });
  document.addEventListener("keydown", function (e) {
    var a = document.activeElement, q = QS.filter(visible)[0], c = a && a.closest ? a.closest(CARTES) : null, fl = /^Arrow/.test(e.key);
    if (document.body.classList.contains("sheet-on")) return;
    if (e.key === "/" && q && !/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) { e.preventDefault(); e.stopImmediatePropagation(); q.focus(); q.select(); return; }
    if (QS.indexOf(a) >= 0) {
      if (e.key === "ArrowDown") { var p = cartes()[0]; if (p) { e.preventDefault(); vise(p); } }
      else if (e.key === "Enter" && a.value.trim()) { var x = cartes()[0]; e.preventDefault(); e.stopImmediatePropagation(); if (x) x.click(); }
      else if (e.key === "Escape") { a.value = ""; a.dispatchEvent(new Event("input")); a.blur(); prendre(false); }
      return;
    }
    if (c && fl) {
      e.preventDefault(); var n = voisin(c, e.key); if (n) vise(n); else if (e.key === "ArrowUp" && q) q.focus();
    } else if (c && e.key === "Escape") { a.blur(); prendre(false); }
  }, true);
})();
