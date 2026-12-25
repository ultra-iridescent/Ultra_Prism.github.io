/* Panneau commun UltraJaune / Infra-Rouge / Ultra Bleu (CEP) - v6.0
   Rangement facon Animation Composer / Flow : categories en pastilles, favoris, recents, recherche,
   apercus qui s'animent au survol, reglages fixes en bas. Donnees : window.PLUGIN (data.js) */
(function () {
  "use strict";
  var P = window.PLUGIN, cep = window.__adobe_cep__;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var ROOT = document.documentElement;
  ROOT.style.setProperty("--acc", P.couleur);
  ROOT.style.setProperty("--accInk", P.encre || "#111");
  document.title = P.nom;
  // ---------- hote (Premiere ou After Effects)
  var APP = "PPRO";
  try { APP = JSON.parse(cep.getHostEnvironment()).appName || "PPRO"; } catch (e) {}
  var HOSTFILE = P.host === "io" ? "/host/io.jsx" : (APP === "AEFT" ? "/host/vcae.jsx" : "/host/vcpr.jsx");
  var RUNFN = P.host === "io" ? "IO_run" : "VCP_run";
  var extPath = "";
  try { extPath = decodeURI(cep.getSystemPath("extension")).replace(/^file:\/\/\//, navigator.platform.indexOf("Win") === 0 ? "" : "/").replace(/^file:\/\//, ""); } catch (e) {}
  function evalScript(code, cb) { if (!cep) { if (cb) cb('{"ok":false,"err":"Apercu navigateur : ouvre ce panneau dans ' + (P.hotes || "Premiere Pro") + '."}'); return; } cep.evalScript(code, function (r) { if (cb) cb(r); }); }
  function parse(r) { try { return JSON.parse(r); } catch (e) { return { ok: false, err: r === "EvalScript error." ? "Erreur du script." : String(r || "Pas de reponse du logiciel.") }; } }
  function store(k, v) { try { localStorage.setItem(P.id + "." + k, v); } catch (e) {} }
  function load(k, d) { try { var v = localStorage.getItem(P.id + "." + k); return v === null ? d : v; } catch (e) { return d; } }
  function list(k) { try { return JSON.parse(load(k, "[]")) || []; } catch (e) { return []; } }
  var stT;
  function status(m, bad) { var s = $("#status"); s.textContent = m; s.className = "status " + (bad ? "bad" : "ok"); clearTimeout(stT); stT = setTimeout(function () { s.className = "status"; }, bad ? 7000 : 3500); }

  // ---------- apercus (memes valeurs que celles envoyees au logiciel)
  var SVG = {
    manga: '<svg viewBox="0 0 100 100" class="sp"><path d="M20 52q0-36 30-38t30 38q-2 30-30 34t-30-34z" fill="#fff6ea" stroke="#1a1a1a" stroke-width="3"/><path d="M16 50q4-38 34-40t36 34q-12-16-30-18t-40 24z" fill="#7a5a44" stroke="#f5e6d6" stroke-width="1.5"/><path d="M34 56q6-5 12 0M56 56q6-5 12 0" stroke="#1a1a1a" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M45 72q5 3 10 0" stroke="#1a1a1a" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M30 64h6M64 64h6" stroke="#f39c9c" stroke-width="3" stroke-linecap="round"/></svg>',
    photo: '<svg viewBox="0 0 150 96" class="sp wide"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd0e0"/><stop offset="1" stop-color="#fc7aa8"/></linearGradient></defs><rect width="150" height="96" rx="4" fill="url(#g)"/><circle cx="112" cy="30" r="12" fill="#fff6fa"/><path d="M0 96l40-44 26 26 22-20 62 38z" fill="#5a2340"/></svg>'
  };
  function wave() {
    var b = "";
    for (var i = 0; i < 18; i++) { var h = 12 + Math.abs(Math.sin(i * 1.7) * 26 + Math.sin(i * 0.6) * 14); b += '<rect class="wb" x="' + (8 + i * 7.6) + '" y="' + (48 - h / 2) + '" width="4.5" height="' + h + '" rx="2" style="transform-origin:' + (10 + i * 7.6) + 'px 48px"/>'; }
    return '<svg viewBox="0 0 150 96" class="sp wide wave">' + b + '</svg>';
  }
  function sprite() {
    if (P.sprite === "chibi") return '<img class="sp chibi" src="' + (P.chibi || "img/chibi.png") + '" alt="">';
    if (P.sprite === "wave") return wave();
    return SVG[P.sprite] || SVG.photo;
  }
  function lerp(ch, f, d) { if (!ch || !ch.length) return d; if (f <= ch[0][0]) return ch[0][1]; for (var i = 1; i < ch.length; i++) if (f <= ch[i][0]) { var a = ch[i - 1], b = ch[i], t = (f - a[0]) / Math.max(1e-4, b[0] - a[0]); return a[1] + (b[1] - a[1]) * t; } return ch[ch.length - 1][1]; }
  function anim(el, fx) {
    if (!el || !el.animate || !fx.k) return null;
    var k = fx.k, d = Math.max(1, Math.min(fx.d, 150)), sc = fx.d > 150 ? fx.d / 150 : 1, pv = fx.pv || 1, times = {}, c;
    for (c in k) k[c].forEach(function (p) { times[Math.min(d, p[0] / sc)] = 1; });
    times[0] = 1; times[d] = 1;
    var rep = fx.loop ? Math.max(2, Math.ceil(30 / d)) : 1, tf = fx.loop ? 1 : Math.max(1, 14 / d), ms = rep * d * tf / 30 * 1000, total = ms + 500;
    var ts = Object.keys(times).map(Number).sort(function (a, b) { return a - b; }), frames = [];
    for (var r = 0; r < rep; r++) ts.forEach(function (f) {
      var F = f * sc, s = lerp(k.s, F, 100) / 100, sx = lerp(k.sx, F, 100) / 100, sy = lerp(k.sy, F, 100) / 100;
      var x = k.ax ? (lerp(k.ax, F, 0.5) - 0.5) * 100 : lerp(k.x, F, 0) * pv, y = k.ay ? (lerp(k.ay, F, 0.5) - 0.5) * 100 : lerp(k.y, F, 0) * pv;
      frames.push({ offset: Math.min(1, ((r * d + f) * tf / 30 * 1000) / total), transform: "translate(" + x.toFixed(2) + "%," + y.toFixed(2) + "%) rotate(" + lerp(k.r, F, 0).toFixed(2) + "deg) scale(" + (s * sx).toFixed(4) + "," + (s * sy).toFixed(4) + ")", opacity: lerp(k.o, F, 100) / 100, easing: fx.lin ? "linear" : "ease-in-out" });
    });
    frames = frames.filter(function (f, i) { return i === 0 || f.offset > frames[i - 1].offset; });
    var last = {}; for (var z in frames[frames.length - 1]) last[z] = frames[frames.length - 1][z]; last.offset = 1; frames.push(last);
    var a = el.animate(frames, { duration: total, iterations: Infinity });
    a.pause(); a.currentTime = total * 0.45;   // pose de repos : milieu du mouvement
    return a;
  }
  function waveAnim(stage, w) {
    var bars = stage.querySelectorAll(".wb"), out = [];
    for (var i = 0; i < bars.length; i++) {
      var kf;
      if (w == "pitch") kf = [{ transform: "scaleY(1)" }, { transform: "scaleY(" + (0.4 + (i % 4) * 0.3) + ")" }, { transform: "scaleY(1)" }];
      else if (w == "reverb" || w == "echo") kf = [{ transform: "scaleY(1)", opacity: 1 }, { transform: "scaleY(.5)", opacity: .45 }, { transform: "scaleY(1)", opacity: 1 }];
      else if (w == "muffle" || w == "phone") kf = [{ transform: "scaleY(" + (w == "phone" && (i < 5 || i > 12) ? .2 : .55) + ")", opacity: .55 }, { transform: "scaleY(.75)", opacity: .7 }, { transform: "scaleY(.55)", opacity: .55 }];
      else if (w == "wobble") kf = [{ transform: "translateY(0)" }, { transform: "translateY(" + ((i % 2) ? 6 : -6) + "px)" }, { transform: "translateY(0)" }];
      else if (w == "speed" || w == "ramp") kf = [{ transform: "scaleY(1)" }, { transform: "scaleY(" + (w == "ramp" ? Math.max(0.2, 1 - i / 18) : (i > 5 && i < 12 ? 0.3 : 1)) + ")" }, { transform: "scaleY(1)" }];
      else if (w == "clean") kf = [{ transform: "scaleY(" + (i % 3 == 0 ? 2.6 : 1) + ")" }, { transform: "scaleY(1)" }, { transform: "scaleY(1)" }];
      else kf = [{ transform: "scaleY(.8)" }, { transform: "scaleY(1.1)" }, { transform: "scaleY(.8)" }];
      if (bars[i].animate) { var a = bars[i].animate(kf, { duration: 1100 + i * 17, iterations: Infinity, easing: "ease-in-out", delay: i * 40 }); a.pause(); out.push(a); }
    }
    return { play: function () { out.forEach(function (a) { a.play(); }); }, pause: function () { out.forEach(function (a) { a.pause(); }); } };
  }

  // ---------- donnees
  var ALL = [];
  P.groupes.forEach(function (g) { g.fx.forEach(function (f) { f._g = g.t; ALL.push(f); }); });
  function byId(id) { for (var i = 0; i < ALL.length; i++) if (ALL[i].id === id) return ALL[i]; return null; }
  var CAT = load("cat", "Tout");
  function norm(s) { return String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); }

  // exemples video : seulement ceux qu'on voit, et seulement quand la souris est dans le panneau (rien ne tourne pendant le travail dans AE)
  var DEDANS = false, VUE = null;
  function lire(v) { if (DEDANS && v._vu) { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } else v.pause(); }
  if (P.apercus && window.IntersectionObserver) {
    VUE = new IntersectionObserver(function (l) { l.forEach(function (e) { e.target._vu = e.isIntersecting; lire(e.target); }); });
    var tous = function (on) { DEDANS = on; [].forEach.call(document.querySelectorAll(".reel video"), lire); };
    document.documentElement.addEventListener("mouseenter", function () { tous(true); });
    document.documentElement.addEventListener("mousemove", function () { if (!DEDANS) tous(true); });
    document.documentElement.addEventListener("mouseleave", function () { tous(false); });
  }
  function card(fx) {
    var b = document.createElement("button"); b.type = "button"; b.className = "card"; b.dataset.id = fx.id; if (P.apercus) b.classList.add("grande");
    b.title = fx.n + (fx.info ? " · " + fx.info : "") + (fx.ae === false && APP === "AEFT" ? " (Premiere uniquement)" : "");
    var st = document.createElement("span"); st.className = "stage"; st.innerHTML = sprite();
    if (P.apercus && P.apercus.indexOf(fx.id) >= 0) {   // exemple sur une vraie planche : image fixe, puis video quand la souris est dans le panneau
      st.className = "stage reel"; st.innerHTML = '<video muted loop playsinline preload="none" poster="img/apercus/' + fx.id + '.jpg" src="img/apercus/' + fx.id + '.webm"></video>';
      st.firstChild.muted = true; if (VUE) VUE.observe(st.firstChild);
    }
    var nm = document.createElement("span"); nm.className = "nm"; nm.textContent = fx.n;
    var fav = list("favs").indexOf(fx.id) >= 0;
    var star = document.createElement("span"); star.className = "star" + (fav ? " on" : ""); star.textContent = "★"; star.title = fav ? "Retirer des favoris" : "Ajouter aux favoris"; star.setAttribute("role", "button");
    b.appendChild(st); b.appendChild(nm); b.appendChild(star);
    if (fx.info) { var i = document.createElement("span"); i.className = "info"; i.textContent = fx.info; b.appendChild(i); }
    var a = fx.wave ? waveAnim(st, fx.wave) : anim(st.querySelector(".sp"), fx);
    b.addEventListener("mouseenter", function () { if (a) { if (a.currentTime != null) a.currentTime = 0; a.play(); } });
    b.addEventListener("mouseleave", function () { if (a) { a.pause(); if (a.currentTime != null && a.effect) a.currentTime = a.effect.getTiming().duration * 0.45; } });
    star.addEventListener("click", function (e) { e.stopPropagation(); var f = list("favs"), j = f.indexOf(fx.id); if (j >= 0) f.splice(j, 1); else f.unshift(fx.id); store("favs", JSON.stringify(f)); renderCats(); render(); });
    b.addEventListener("click", function () { apply(fx, b); });
    return b;
  }
  function apply(fx, b) {
    if (APP === "AEFT" && (P.audio || fx.ae === false)) { status("Cet effet ne marche que dans Premiere Pro.", true); return; }
    if (P.host === "io" && APP !== "AEFT" && cep) { status("Infra-Orange marche dans After Effects.", true); return; }
    if (b) b.classList.add("busy");
    var r = list("recents"), j = r.indexOf(fx.id); if (j >= 0) r.splice(j, 1); r.unshift(fx.id); store("recents", JSON.stringify(r.slice(0, 12)));
    var done = function (res0) { if (b) b.classList.remove("busy"); var res = parse(res0); status(res.ok ? res.msg : (res.err || "Echec"), !res.ok); if (res.ok && window.PRISM) PRISM.fait(fx.n, function () { apply(fx, null); }); if (CAT === "Recents") render(); };
    if (P.audio) {
      if (fx.call) evalScript(fx.call + "()", done);
      else if (fx.ramp) evalScript("VCP_ramp(" + fx.ramp.join(",") + ")", done);
      else if (fx.speed) evalScript("VCP_speed(" + fx.speed + ")", done);
      else evalScript("VCP_audio(" + JSON.stringify(fx.id) + ")", done);
      return;
    }
    var spec = JSON.parse(JSON.stringify(fx)); delete spec.info; delete spec.pv; delete spec._g;
    var opt = { dur: parseFloat($("#durV").value) || 2, amp: parseFloat($("#ampV").value) || 100, mb: $("#mb") && $("#mb").checked ? 1 : 0 };
    if (fx.fondu) { evalScript("VCP_fondu(" + JSON.stringify(fx.fondu) + "," + (fx.fin === "duree" ? opt.dur : 0) + ")", done); return; }
    if (fx.vfx) { evalScript("VCP_vfx(" + JSON.stringify(fx.vfx) + "," + JSON.stringify(fx.dir || "") + ")", done); return; }
    if (P.host === "io") { evalScript("IO_run(" + JSON.stringify(fx.id) + "," + JSON.stringify(JSON.stringify(opt)) + ")", done); return; }
    evalScript("VCP_run(" + JSON.stringify(JSON.stringify(spec)) + "," + JSON.stringify(JSON.stringify(opt)) + ")", done);
  }
  // ---------- categories (pastilles), recherche, grille
  function cats() { return ["Tout", "Favoris", "Recents"].concat(P.groupes.map(function (g) { return g.t; })); }
  function catLabel(c) { return c === "Favoris" ? "★ Favoris" : (c === "Recents" ? "Récents" : c); }
  function renderCats() {
    var n = $("#cats"), x = n.scrollLeft; n.innerHTML = "";
    cats().forEach(function (c) {
      var cnt = c === "Tout" ? ALL.length : (c === "Favoris" ? list("favs").length : (c === "Recents" ? list("recents").length : ALL.filter(function (f) { return f._g === c; }).length));
      if ((c === "Favoris" || c === "Recents") && !cnt) return;
      var b = document.createElement("button"); b.type = "button"; b.className = "chip"; b.setAttribute("aria-pressed", c === CAT ? "true" : "false");
      b.textContent = catLabel(c) + " "; var s = document.createElement("small"); s.textContent = cnt; b.appendChild(s);
      b.addEventListener("click", function () { CAT = c; store("cat", c); renderCats(); render(); });
      n.appendChild(b);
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
  function render() {
    var q = norm($("#q").value.trim()), box = $("#list"); box.innerHTML = "";
    var pool;
    if (CAT === "Favoris") pool = list("favs").map(byId).filter(Boolean);
    else if (CAT === "Recents") pool = list("recents").map(byId).filter(Boolean);
    else if (CAT === "Tout") pool = ALL; else pool = ALL.filter(function (f) { return f._g === CAT; });
    if ((CAT === "Favoris" || CAT === "Recents") && !pool.length) { CAT = "Tout"; pool = ALL; renderCats(); }
    var groups = [];
    if (CAT === "Tout" && !q) P.groupes.forEach(function (g) { groups.push({ t: g.t, fx: g.fx }); });
    else groups.push({ t: "", fx: pool.filter(function (f) { return !q || norm(f.n + " " + (f.info || "") + " " + f._g).indexOf(q) >= 0; }) });
    groups.forEach(function (g) {
      if (!g.fx.length) return;
      if (g.t) { var h = document.createElement("h2"); h.textContent = g.t; box.appendChild(h); }
      var grid = document.createElement("div"); grid.className = P.apercus ? "grid exemples" : "grid"; g.fx.forEach(function (f) { grid.appendChild(card(f)); }); box.appendChild(grid);
    });
    if (!box.children.length) { var p = document.createElement("p"); p.className = "hint"; p.textContent = "Aucun effet ne correspond."; box.appendChild(p); }
  }
  // ---------- en-tete
  $("#nom").textContent = P.nom; $("#logo").src = P.logo || "img/logo.png"; $("#logo").alt = "Logo " + P.nom;
  $("#app").textContent = APP === "AEFT" ? "After Effects" : (cep ? "Premiere Pro" : (P.hotes || "Premiere Pro"));
  $("#aide").textContent = APP === "AEFT" && P.aideAE ? P.aideAE : P.aide;
  if (P.mb && APP !== "AEFT") { $("#mbw").hidden = false; $("#mb").checked = load("mb", "1") === "1"; $("#mb").addEventListener("change", function () { store("mb", this.checked ? "1" : "0"); }); }
  if (P.audio) { $("#params").hidden = true; }
  else {
    [["dur", "durV", " s"], ["amp", "ampV", " %"]].forEach(function (a) {
      var el = $("#" + a[0]), out = $("#" + a[1]);
      out.value = load(a[0], P.params[a[0]]); el.value = out.value;
      el.addEventListener("input", function () { out.value = el.value; store(a[0], el.value); });
      out.addEventListener("input", function () { var v = parseFloat(out.value); if (!isNaN(v)) { el.value = v; store(a[0], v); } });
      out.addEventListener("change", function () { var v = parseFloat(out.value); if (!isNaN(v)) { el.value = v; store(a[0], v); } });
    });
  }
  // Infra-Rouge : zoom de A a B + zoom sur zone cliquee
  if (P.zoomPairs) {
    $("#tools").hidden = false; $("#zoompairs").hidden = false;
    var opts = ""; for (var v = 100; v <= 130; v += 5) opts += "<option>" + v + "</option>";
    $("#zfrom").innerHTML = opts; $("#zto").innerHTML = opts; $("#zfrom").value = load("zfrom", "100"); $("#zto").value = load("zto", "110");
    $("#zgo").addEventListener("click", function () {
      var a = +$("#zfrom").value, b = +$("#zto").value, acc = $("#zacc").value;
      store("zfrom", a); store("zto", b);
      if (a === b) { status("Choisis deux valeurs différentes.", true); return; }
      apply({ id: "z" + a + "_" + b, n: (a < b ? "Zoom " : "Dezoom ") + a + " → " + b, d: 59, lin: acc === "lin" ? 1 : 0, k: { s: acc === "tout" ? [[0, a], [8, a + (b - a) * 0.55], [59, b]] : [[0, a], [59, b]] } }, this);
    });
  }
  if (P.zone && APP !== "AEFT") {
    $("#tools").hidden = false; $("#zone").hidden = false;
    var img = $("#zimg"), mark = $("#zmark");
    $("#zshot").addEventListener("click", function () {
      evalScript("VCP_frame()", function (r) {
        var res = parse(r); if (!res.ok) { status(res.err, true); return; }
        img.src = encodeURI("file:///" + res.file).replace(/#/g, "%23") + "?" + Date.now(); $("#zbox").hidden = false; mark.hidden = true; status(res.msg);
      });
    });
    img.addEventListener("click", function (e) {
      var r = img.getBoundingClientRect(), nx = (e.clientX - r.left) / r.width, ny = (e.clientY - r.top) / r.height;
      mark.style.left = (nx * 100) + "%"; mark.style.top = (ny * 100) + "%"; mark.hidden = false;
      var z = parseFloat($("#zz").value) || 160, d = parseFloat($("#durV").value) || 2;
      evalScript("VCP_zoomZone(" + nx.toFixed(4) + "," + ny.toFixed(4) + "," + z + "," + d + ")", function (r2) { var res = parse(r2); status(res.ok ? res.msg : res.err, !res.ok); });
    });
  }
  $("#q").addEventListener("input", render);
  if (cats().indexOf(CAT) < 0) CAT = "Tout";
  renderCats(); render();
  function ouvrir(id) { if (!byId(id)) return; CAT = "Tout"; $("#q").value = ""; renderCats(); render(); PRISM.montre($('.card[data-id="' + id + '"]')); }
  window.PRISM_ICI = { q: ["#q"], cartes: ".card", ouvrir: ouvrir, dernier: function () { var f = byId(list("recents")[0]); return f ? { n: f.n, f: function () { apply(f, null); } } : null; } };
  // ---------- moteur (Premiere : vcpr.jsx ; After Effects : vcae.jsx)
  if (cep) evalScript("typeof VCP_run", function (t) {
    if (t === "function") return;
    evalScript("try{try{$.evalFile(new File(" + JSON.stringify(extPath + "/host/up_core.jsx") + "));}catch(e0){} $.evalFile(new File(" + JSON.stringify(extPath + HOSTFILE) + "));'OK'}catch(e){'ERR '+e}", function (r) {
      if (r !== "OK") status("Impossible de charger le moteur (" + r + ")", true);
    });
  });
})();
