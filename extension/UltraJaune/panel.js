/* Panneau commun UltraJaune / Infrarouge / Ultra Bleu (CEP, Premiere Pro). Donnees : window.PLUGIN (data.js) */
(function () {
  "use strict";
  var P = window.PLUGIN, cep = window.__adobe_cep__;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  document.documentElement.style.setProperty("--acc", P.couleur);
  document.title = P.nom;
  var extPath = "";
  try { extPath = decodeURI(cep.getSystemPath("extension")).replace(/^file:\/\/\//, navigator.platform.indexOf("Win") === 0 ? "" : "/").replace(/^file:\/\//, ""); } catch (e) {}
  function evalScript(code, cb) { if (!cep) { if (cb) cb('{"ok":false,"err":"Apercu navigateur : ouvre ce panneau dans Premiere Pro."}'); return; } cep.evalScript(code, function (r) { if (cb) cb(r); }); }
  function parse(r) { try { return JSON.parse(r); } catch (e) { return { ok: false, err: r === "EvalScript error." ? "Erreur du script Premiere." : String(r || "Pas de reponse de Premiere.") }; } }
  var toastT;
  function toast(m, bad) { var t = $("#toast"); t.textContent = m; t.className = "show" + (bad ? " err" : ""); clearTimeout(toastT); toastT = setTimeout(function () { t.className = ""; }, bad ? 6000 : 2400); }
  function store(k, v) { try { localStorage.setItem(P.id + "." + k, v); } catch (e) {} }
  function load(k, d) { try { var v = localStorage.getItem(P.id + "." + k); return v === null ? d : v; } catch (e) { return d; } }

  // ---------- apercus (memes valeurs que celles envoyees a Premiere)
  var SPR = {
    chibi: '<svg viewBox="0 0 100 100" class="sp"><ellipse cx="50" cy="96" rx="26" ry="4" fill="#0006"/><rect x="30" y="56" width="40" height="36" rx="12" fill="#3a3550"/><circle cx="50" cy="38" r="28" fill="#ffd9b8"/><path d="M22 34q4-26 28-26t28 26q-10-8-28-8t-28 8z" fill="#2b2140"/><circle cx="40" cy="42" r="4.5" fill="#1c1a24"/><circle cx="60" cy="42" r="4.5" fill="#1c1a24"/><path d="M44 54q6 5 12 0" stroke="#1c1a24" stroke-width="3" fill="none" stroke-linecap="round"/></svg>',
    photo: '<svg viewBox="0 0 150 96" class="sp wide"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb36b"/><stop offset="1" stop-color="#ff5e7a"/></linearGradient></defs><rect width="150" height="96" rx="4" fill="url(#g)"/><circle cx="112" cy="30" r="12" fill="#fff3c4"/><path d="M0 96l40-44 26 26 22-20 62 38z" fill="#3b2a55"/></svg>'
  };
  function wave(kind) {
    var b = "";
    for (var i = 0; i < 18; i++) { var h = 12 + Math.abs(Math.sin(i * 1.7) * 26 + Math.sin(i * 0.6) * 14); b += '<rect class="wb" x="' + (8 + i * 7.6) + '" y="' + (48 - h / 2) + '" width="4.5" height="' + h + '" rx="2" fill="#8fb6ff" style="transform-origin:' + (10 + i * 7.6) + 'px 48px"/>'; }
    return '<svg viewBox="0 0 150 96" class="sp wide">' + b + '</svg>';
  }
  function lerp(ch, f, d) { if (!ch || !ch.length) return d; if (f <= ch[0][0]) return ch[0][1]; for (var i = 1; i < ch.length; i++) if (f <= ch[i][0]) { var a = ch[i - 1], b = ch[i], t = (f - a[0]) / Math.max(1e-4, b[0] - a[0]); return a[1] + (b[1] - a[1]) * t; } return ch[ch.length - 1][1]; }
  function anim(el, fx) {
    if (!el || !el.animate || !fx.k) return null;
    var k = fx.k, d = Math.max(1, Math.min(fx.d, 150)), sc = fx.d > 150 ? fx.d / 150 : 1, pv = fx.pv || 1, times = {}, c;
    for (c in k) k[c].forEach(function (p) { times[Math.min(d, p[0] / sc)] = 1; });
    times[0] = 1; times[d] = 1;
    var rep = fx.loop ? Math.max(2, Math.ceil(30 / d)) : 1, tf = fx.loop ? 1 : Math.max(1, 14 / d), ms = rep * d * tf / 30 * 1000, total = ms + 600; // effets tres courts ralentis pour rester lisibles
    var ts = Object.keys(times).map(Number).sort(function (a, b) { return a - b; }), frames = [];
    for (var r = 0; r < rep; r++) ts.forEach(function (f) {
      var F = f * sc, s = lerp(k.s, F, 100) / 100, sx = lerp(k.sx, F, 100) / 100, sy = lerp(k.sy, F, 100) / 100;
      var x = k.ax ? (lerp(k.ax, F, 0.5) - 0.5) * 100 : lerp(k.x, F, 0) * pv, y = k.ay ? (lerp(k.ay, F, 0.5) - 0.5) * 100 : lerp(k.y, F, 0) * pv;
      frames.push({ offset: Math.min(1, ((r * d + f) * tf / 30 * 1000) / total), transform: "translate(" + x.toFixed(2) + "%," + y.toFixed(2) + "%) rotate(" + lerp(k.r, F, 0).toFixed(2) + "deg) scale(" + (s * sx).toFixed(4) + "," + (s * sy).toFixed(4) + ")", opacity: lerp(k.o, F, 100) / 100, easing: fx.lin ? "linear" : "ease-out" });
    });
    frames = frames.filter(function (f, i) { return i === 0 || f.offset > frames[i - 1].offset; });
    var last = {}; for (var z in frames[frames.length - 1]) last[z] = frames[frames.length - 1][z]; last.offset = 1; frames.push(last);
    return el.animate(frames, { duration: total, iterations: Infinity });
  }
  function waveAnim(stage, w) {
    var bars = stage.querySelectorAll(".wb");
    for (var i = 0; i < bars.length; i++) {
      var kf;
      if (w == "pitch") kf = [{ transform: "scaleY(1)" }, { transform: "scaleY(" + (0.4 + (i % 4) * 0.3) + ")" }, { transform: "scaleY(1)" }];
      else if (w == "reverb") kf = [{ transform: "scaleY(1)", opacity: 1 }, { transform: "scaleY(.5)", opacity: .45 }, { transform: "scaleY(1)", opacity: 1 }];
      else if (w == "muffle") kf = [{ transform: "scaleY(.5)", opacity: .5 }, { transform: "scaleY(.7)", opacity: .6 }, { transform: "scaleY(.5)", opacity: .5 }];
      else if (w == "wobble") kf = [{ transform: "translateY(0)" }, { transform: "translateY(" + ((i % 2) ? 6 : -6) + "px)" }, { transform: "translateY(0)" }];
      else if (w == "speed") kf = [{ transform: "scaleY(1)" }, { transform: "scaleY(" + (i > 5 && i < 12 ? 0.3 : 1) + ")" }, { transform: "scaleY(1)" }];
      else if (w == "clean") kf = [{ transform: "scaleY(" + (i % 3 == 0 ? 2.6 : 1) + ")" }, { transform: "scaleY(1)" }, { transform: "scaleY(1)" }];
      else kf = [{ transform: "scaleY(.8)" }, { transform: "scaleY(1.1)" }, { transform: "scaleY(.8)" }];
      if (bars[i].animate) bars[i].animate(kf, { duration: 1100 + i * 17, iterations: Infinity, easing: "ease-in-out", delay: i * 40 });
    }
  }
  var REDUCE = false; try { REDUCE = matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}

  // ---------- interface
  var FAV = []; try { FAV = JSON.parse(load("favs", "[]")); } catch (e) { FAV = []; }
  function card(fx) {
    var b = document.createElement("button"); b.className = "card"; b.dataset.id = fx.id; b.title = fx.n + (fx.info ? " · " + fx.info : "");
    var st = document.createElement("span"); st.className = "stage";
    st.innerHTML = fx.wave ? wave(fx.wave) : SPR[P.sprite];
    var nm = document.createElement("span"); nm.className = "nm"; nm.textContent = fx.n;
    var star = document.createElement("span"); star.className = "star" + (FAV.indexOf(fx.id) >= 0 ? " on" : ""); star.textContent = "★"; star.title = "Favori";
    b.appendChild(st); b.appendChild(nm); b.appendChild(star);
    if (fx.info) { var i = document.createElement("span"); i.className = "info"; i.textContent = fx.info; b.appendChild(i); }
    if (!REDUCE) { if (fx.wave) waveAnim(st, fx.wave); else anim(st.querySelector(".sp"), fx); }
    star.addEventListener("click", function (e) { e.stopPropagation(); var j = FAV.indexOf(fx.id); if (j >= 0) FAV.splice(j, 1); else FAV.unshift(fx.id); store("favs", JSON.stringify(FAV)); render(); });
    b.addEventListener("click", function () { apply(fx, b); });
    return b;
  }
  function apply(fx, b) {
    if (b) b.classList.add("busy");
    var done = function (r) { if (b) b.classList.remove("busy"); var res = parse(r); toast(res.ok ? res.msg : (res.err || "Echec"), !res.ok); };
    if (P.audio) {
      if (fx.speed) evalScript("VCP_speed(" + fx.speed + ")", done);
      else evalScript("VCP_audio(" + JSON.stringify(fx.id) + ")", done);
      return;
    }
    var spec = JSON.parse(JSON.stringify(fx)); delete spec.info; delete spec.pv;
    var opt = { dur: parseFloat($("#dur").value) || 2, amp: parseFloat($("#amp").value) || 100 };
    evalScript("VCP_run(" + JSON.stringify(JSON.stringify(spec)) + "," + JSON.stringify(JSON.stringify(opt)) + ")", done);
  }
  function all() { var a = []; P.groupes.forEach(function (g) { g.fx.forEach(function (f) { a.push(f); }); }); return a; }
  function norm(s) { return String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); }
  function render() {
    var q = norm($("#q").value.trim()), box = $("#list"); box.innerHTML = "";
    var favs = all().filter(function (f) { return FAV.indexOf(f.id) >= 0; });
    var groups = (favs.length && !q ? [{ t: "★ Favoris", fx: favs }] : []).concat(P.groupes);
    groups.forEach(function (g) {
      var fx = g.fx.filter(function (f) { return !q || norm(f.n + " " + (f.info || "") + " " + g.t).indexOf(q) >= 0; });
      if (!fx.length) return;
      var h = document.createElement("h2"); h.textContent = g.t; box.appendChild(h);
      var grid = document.createElement("div"); grid.className = "grid"; fx.forEach(function (f) { grid.appendChild(card(f)); }); box.appendChild(grid);
    });
    if (!box.children.length) { var p = document.createElement("p"); p.className = "hint"; p.textContent = "Aucun effet ne correspond."; box.appendChild(p); }
  }
  // ---------- en-tete
  $("#nom").textContent = P.nom; $("#logo").textContent = P.nom.charAt(0); $("#aide").textContent = P.aide;
  if (P.audio) $("#params").hidden = true;
  else {
    $("#dur").value = load("dur", P.params.dur); $("#amp").value = load("amp", P.params.amp);
    $("#dur").addEventListener("change", function () { store("dur", this.value); });
    $("#amp").addEventListener("change", function () { store("amp", this.value); });
  }
  // Infrarouge : zoom de A a B + zoom sur zone cliquee
  if (P.zoomPairs) {
    var zp = $("#zoompairs"); zp.hidden = false;
    var opts = ""; for (var v = 100; v <= 130; v += 5) opts += "<option>" + v + "</option>";
    $("#zfrom").innerHTML = opts; $("#zto").innerHTML = opts; $("#zfrom").value = load("zfrom", "100"); $("#zto").value = load("zto", "110");
    $("#zgo").addEventListener("click", function () {
      var a = +$("#zfrom").value, b = +$("#zto").value, acc = $("#zacc").value;
      store("zfrom", a); store("zto", b);
      if (a === b) { toast("Choisis deux valeurs différentes.", true); return; }
      // Mx6 : 59 images ; « au tout debut » = depart encore plus sec (cle de depart lineaire, arrivee tres freinee)
      apply({ id: "z" + a + "_" + b, n: (a < b ? "Zoom " : "Dezoom ") + a + " → " + b, d: 59, lin: acc === "lin" ? 1 : 0, k: { s: acc === "tout" ? [[0, a], [8, a + (b - a) * 0.55], [59, b]] : [[0, a], [59, b]] } }, this);
    });
  }
  if (P.zone) {
    $("#zone").hidden = false;
    var img = $("#zimg"), mark = $("#zmark");
    $("#zshot").addEventListener("click", function () {
      evalScript("VCP_frame()", function (r) {
        var res = parse(r); if (!res.ok) { toast(res.err, true); return; }
        img.src = encodeURI("file:///" + res.file).replace(/#/g, "%23") + "?" + Date.now(); $("#zbox").hidden = false; mark.hidden = true; toast(res.msg);
      });
    });
    img.addEventListener("click", function (e) {
      var r = img.getBoundingClientRect(), nx = (e.clientX - r.left) / r.width, ny = (e.clientY - r.top) / r.height;
      mark.style.left = (nx * 100) + "%"; mark.style.top = (ny * 100) + "%"; mark.hidden = false;
      var z = parseFloat($("#zz").value) || 160, d = parseFloat($("#dur").value) || 2;
      evalScript("VCP_zoomZone(" + nx.toFixed(4) + "," + ny.toFixed(4) + "," + z + "," + d + ")", function (r2) { var res = parse(r2); toast(res.ok ? res.msg : res.err, !res.ok); });
    });
  }
  $("#q").addEventListener("input", render);
  render();
  // ---------- moteur Premiere
  // le manifeste charge host/vcpr.jsx ; secours si Premiere ne l'a pas fait
  if (cep) evalScript("typeof VCP_run", function (t) {
    if (t === "function") return;
    evalScript("try{$.evalFile(new File(" + JSON.stringify(extPath + "/host/vcpr.jsx") + "));'OK'}catch(e){'ERR '+e}", function (r) {
      if (r !== "OK") toast("Impossible de charger le moteur Premiere (" + r + ")", true);
    });
  });
})();
