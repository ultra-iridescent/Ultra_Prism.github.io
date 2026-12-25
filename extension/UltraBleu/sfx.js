/* Ultra Bleu : pose automatique des SFX + bibliotheque de sons (moteur : host/vcsfx.jsx, recettes : sfxdata.js) */
(function () {
  "use strict";
  var D = window.SFX, cep = window.__adobe_cep__, fsx = window.cep && window.cep.fs, T = window.SFX_TEST;   // SFX_TEST : essais dans un navigateur
  var $ = function (s, r) { return (r || document).querySelector(s); };
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; if (t === "button") e.type = "button"; return e; }
  function store(k, v) { try { localStorage.setItem("ultrableu.s." + k, JSON.stringify(v)); } catch (e) {} }
  function load(k, d) { try { var v = localStorage.getItem("ultrableu.s." + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }
  function norm(s) { return String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }
  function base(p) { return p.replace(/^.*\//, ""); }
  function db(x) { return 20 * Math.log(x + 1e-9) / Math.LN10; }
  var stT; function status(m, bad) { var s = $("#status"); s.textContent = m; s.title = m; s.className = "status " + (bad ? "bad" : "ok"); clearTimeout(stT); if (!bad) stT = setTimeout(function () { s.className = "status"; }, 6000); }
  function host(fn, arg, cb) {
    var done = function (r) { var o; try { o = JSON.parse(r); } catch (e) { o = { ok: false, err: r === "EvalScript error." ? "Erreur du script dans Premiere." : String(r || "Pas de réponse de Premiere.") }; } cb(o); };
    if (T) { T.host(fn, arg, done); return; }
    if (!cep) { done('{"ok":false,"err":"Ouvre ce panneau dans Premiere Pro."}'); return; }
    cep.evalScript(fn + "(" + (arg === undefined ? "" : JSON.stringify(typeof arg === "number" ? arg : JSON.stringify(arg))) + ")", done);
  }

  // ---------------------------------------------------------------- fichiers
  var AUD = /\.(wav|mp3|m4a|aac|aif|aiff|ogg|flac)$/i, PASDOSSIER = /\.(pkf|txt|jpe?g|png|gif|webp|mp4|mov|mkv|opus|ini|db|zip|rar|cfa|pek|xmp|url|lnk|html?|pdf|asd|reapeaks)$/i;
  var FILES = load("index", []), scanning = false;
  function roots() { var r = load("roots", null); return r || (window.SFX_DOSSIERS || []).concat(window.MUSIQUE_DOSSIERS || []); }
  function rd(d) { if (T) return T.list(d); var r = fsx ? fsx.readdir(d) : { err: 1 }; return r.err ? null : r.data; }
  function isDir(p) { if (T) return T.dir(p); var r = fsx.stat(p); return !r.err && r.data.isDirectory(); }
  function scan(cb) {
    if (scanning) return; scanning = true; var out = [], todo = roots().map(function (r) { return [r, base(r)]; }), miss = [];
    (function pas() {
      var t = Date.now();
      while (todo.length && Date.now() - t < 25) {
        var q = todo.shift(), l = rd(q[0]); if (!l) { miss.push(q[0]); continue; }
        l.forEach(function (n) {
          if (n.charAt(0) === ".") return; var p = q[0] + "/" + n;
          if (AUD.test(n)) out.push([p, q[1] + "/" + n]); else if (!PASDOSSIER.test(n) && isDir(p)) todo.push([p, q[1] + "/" + n]);
        });
      }
      if (todo.length) { setTimeout(pas, 0); return; }
      scanning = false; out.sort(function (a, b) { return a[1].localeCompare(b[1], "fr", { numeric: true }); });
      FILES = out; NORM = null; AMB = null; store("index", out); if (cb) cb(miss);
    })();
  }
  var NORM = null;
  function pool(k) {   // sons d'une famille, ceux du montage de reference d'abord
    if (!NORM) NORM = { n: FILES.map(function (f) { return norm(f[1]); }), c: {} };
    if (NORM.c[k]) return NORM.c[k];
    var P = D.pools[k], a = [], b = [], vus = {};
    (P.first || []).forEach(function (m) { for (var i = 0; i < FILES.length; i++) if (NORM.n[i].indexOf(m) >= 0) { a.push(FILES[i][0]); vus[i] = 1; vus[base(NORM.n[i]).replace(/\.\w+$/, "")] = 1; break; } });
    FILES.forEach(function (f, i) { var n = NORM.n[i], s = base(n).replace(/\.\w+$/, ""); if (vus[i] || vus[s] || !P.re.test(n) || (P.no && P.no.test(base(n)))) return; vus[s] = 1; b.push(f[0]); });
    return (NORM.c[k] = { a: a, all: a.concat(b) });
  }
  // le moins utilise d'abord : jamais deux fois le meme d'affilee tant qu'il en reste d'autres
  var usage = load("usage", {}), MORTS = {};
  function choisir(k, varier, sauf) {
    var P = pool(k), l = P.all.filter(function (p) { return !MORTS[p] && !(sauf && sauf[p]); }); if (!l.length) return null;
    if (!varier) return l[0];
    // les sons du montage de reference reviennent trois fois plus souvent que les autres
    var u = function (p) { return usage[p] || 0; }, note = function (p) { return P.a.indexOf(p) >= 0 ? Math.floor(u(p) / 3) : u(p); };
    var min = Math.min.apply(null, l.map(note)), m = l.filter(function (p) { return note(p) === min; }), z = m.filter(function (p) { return P.a.indexOf(p) >= 0; });
    z.sort(function (x, y) { return u(x) - u(y) || P.a.indexOf(x) - P.a.indexOf(y); });
    if (z.length) return z[0]; return m[Math.floor(Math.random() * m.length)];
  }

  // ---------------------------------------------------------------- mesure d'un son (comme dans le montage : pic + LUFS)
  var SR = 48000, BUF = [], AC = null;
  function octets(p, cb) {
    if (T) { T.read(p, cb); return; }
    var r = fsx.readFile(p, "Base64"); if (r.err) { cb(null); return; }
    var s = atob(r.data), n = s.length, a = new Uint8Array(n); for (var i = 0; i < n; i++) a[i] = s.charCodeAt(i); cb(a.buffer);
  }
  function lire(p, cb) {
    for (var i = 0; i < BUF.length; i++) if (BUF[i].p === p) { cb(BUF[i].b); return; }
    octets(p, function (a) {
      if (!a) { cb(null); return; }
      var fini = false, ok = function (b) { if (fini) return; fini = true; if (b) { BUF.push({ p: p, b: b }); var t = 0; for (var j = BUF.length - 1; j >= 0; j--) { t += BUF[j].b.length; if (t > SR * 400 && j < BUF.length - 1) { BUF.splice(0, j + 1); break; } } } cb(b); };
      try { var q = new OfflineAudioContext(2, 1, SR).decodeAudioData(a, ok, function () { ok(null); }); if (q && q.catch) q.catch(function () { ok(null); }); } catch (e) { ok(null); }
    });
  }
  function maxi(b, a, z) { var m = 0, at = a; for (var c = 0; c < b.numberOfChannels; c++) { var x = b.getChannelData(c); for (var i = a; i < z; i++) { var v = Math.abs(x[i]); if (v > m) { m = v; at = i; } } } return [at, m]; }
  function pic(b, seul) {   // instant fort : premier passage a 80 % du maximum (ou le maximum pour un riser)
    var M = maxi(b, 0, b.length); if (seul || M[1] <= 0) return M[0] / SR;
    var s = M[1] * 0.8; for (var i = 0; i < M[0]; i++) for (var c = 0; c < b.numberOfChannels; c++) if (Math.abs(b.getChannelData(c)[i]) >= s) return maxi(b, i, Math.min(b.length, i + SR * 0.12))[0] / SR;
    return M[0] / SR;
  }
  function attaque(b) { var s = maxi(b, 0, b.length)[1] * 0.12, x = b.getChannelData(0), y = b.numberOfChannels > 1 ? b.getChannelData(1) : x; for (var i = 0; i < b.length; i++) if (Math.abs(x[i]) >= s || Math.abs(y[i]) >= s) return i / SR; return 0; }   // debut audible du son
  function env(t, d, fi, fo) { return (fi ? Math.sin(Math.min(1, t / fi) * Math.PI / 2) : 1) * (fo ? Math.sin(Math.max(0, Math.min(1, (d - t) / fo)) * Math.PI / 2) : 1); }
  function niveau(b, ss, d, fi, fo) {   // LUFS integre (BS.1770) de l'extrait repete au moins 1,2 s, et crete
    var a = Math.round(ss * SR), n = Math.min(b.length - a, Math.round(d * SR)), rep = Math.ceil(1.2 / d), N = Math.round(d * SR) * rep, C = b.numberOfChannels, cr = 0, h = SR / 10, E = new Float64Array(Math.floor(N / h)), per = Math.round(d * SR);
    for (var c = 0; c < C; c++) {
      var x = b.getChannelData(c), x1 = 0, x2 = 0, y1 = 0, y2 = 0, z1 = 0, z2 = 0;
      for (var i = 0; i < N; i++) {
        var j = i % per, v = j < n ? x[a + j] * env(j / SR, d, fi, fo) : 0; if (Math.abs(v) > cr) cr = Math.abs(v);
        var y = 1.53512485958697 * v - 2.69169618940638 * x1 + 1.19839281085285 * x2 + 1.69065929318241 * y1 - 0.73248077421585 * y2; x2 = x1; x1 = v;
        var z = y - 2 * y1 + y2 + 1.99004745483398 * z1 - 0.99007225036621 * z2; y2 = y1; y1 = y; z2 = z1; z1 = z;
        var k = Math.floor(i / h); if (k < E.length) E[k] += z * z / h;
      }
    }
    var mono = C === 1 ? 2 : 1, B = [], q; for (q = 0; q + 3 < E.length; q++) B.push((E[q] + E[q + 1] + E[q + 2] + E[q + 3]) / 4 * mono);
    var L = function (s) { var g = B.filter(function (w) { return w > s; }); return g.length ? g.reduce(function (u, w) { return u + w; }, 0) / g.length : 0; };
    var abs = Math.pow(10, (-70 + 0.691) / 10), m = L(abs); m = L(Math.max(abs, m / 10)); return { l: m > 0 ? -0.691 + 10 * Math.log(m) / Math.LN10 : -70, c: db(cr) };
  }
  function regle(p) { var n = norm(p); for (var k in D.coupe) if (n.indexOf(k) >= 0) return D.coupe[k]; return null; }
  // une couche -> un clip a poser (temps dans la sequence) ; o = { rise, vol }
  function couche(L, p, T0, cible, o, cb) {
    lire(p, function (b) {
      if (!b) { MORTS[p] = 1; cb(null); return; }
      var dur = b.duration, r = regle(p), d = L.d, pre = L.pre || 0, ss, pk, at = T0 + (L.dt || 0), ref = T0;
      if (L.fin && cible) { ref = cible.end; at = ref + (L.dt || 0); }
      if (L.riser) { pk = pic(b, true); pre = L.court ? pre : (pre > 1.5 ? Math.max(pre, o.rise || 0) : o.rise || pre); if (pk < Math.min(pre, 2) * 0.7) { cb(null); return; } pre = Math.min(pre, pk); ss = pk - pre; d = pre + 0.02; }
      else if ((L.fin || L.court) && L.p === "riser") { pk = pic(b, true); if (pk < pre * 0.7) { cb(null); return; } ss = Math.max(0, pk - pre); d = pk - ss + 0.02; }
      else if (r) { ss = r[0]; d = L.clip ? L.d : Math.min(L.d > r[1] ? L.d : r[1], dur - ss); pk = maxi(b, Math.round(ss * SR), Math.min(b.length, Math.round((ss + r[1]) * SR)))[0] / SR; }
      else if (L.att) { pk = attaque(b); ss = Math.max(0, pk - 0.015); }
      else { pk = pic(b); ss = L.deb ? 0 : Math.max(0, pk - pre); }
      if (L.clip && cible) d = Math.max(0.3, cible.end - ref);
      d = Math.min(d, dur - ss); var t = L.deb ? ref : at - (pk - ss);
      if (t < 0) { ss -= t; d += t; t = 0; }
      var f = Math.round(t * o.fps) / o.fps; ss += f - t; if (ss < 0) { f += Math.ceil(-ss * o.fps) / o.fps; ss += Math.ceil(-ss * o.fps) / o.fps; } t = f;   // Premiere pose a l'image pres : on decale la lecture d'autant
      d = Math.min(Math.round(d * o.fps) / o.fps, Math.floor((dur - ss) * o.fps) / o.fps); if (d < 0.05) { cb(null); return; }
      var m = niveau(b, ss, Math.min(d, 20), L.fi || 0, L.fo || 0), g = L.v + (o.vol || 0) - m.l; g = Math.min(12, g - Math.max(0, m.c + g + 7));   // crete limitee a -7 dB
      cb({ path: p, ss: +ss.toFixed(5), out: +(ss + d).toFixed(5), t: +t.toFixed(5), db: +g.toFixed(2), fi: L.fi || 0, fo: Math.min(L.fo || 0, d * 0.7), lp: L.lp || 0, hp: L.hp || 0, name: D.pools[L.p].l + " | " + base(p).replace(/"/g, ""), pk: +(t + pk - ss).toFixed(4), pool: L.p, b: b });
    });
  }
  function moment(id) { for (var i = 0; i < D.moments.length; i++) if (D.moments[i].id === id) return D.moments[i]; return null; }
  // [{ id, t, end }] -> clips
  function construire(evs, o, cb) {
    var J = [], out = [], vide = {}; evs.forEach(function (e) { moment(e.id).c.forEach(function (L) { J.push([L, e]); }); });
    (function suite(n) {
      if (!J.length) { store("usage", usage); cb(out, Object.keys(vide)); return; }
      var L = J[0][0], e = J[0][1], non = o.non || (o.non = {}), p = (L.idem && e.mem && !non[e.mem]) ? e.mem : choisir(L.p, o.varier, non); if (!p || n > 12) { vide[D.pools[L.p].l] = 1; J.shift(); suite(0); return; }
      couche(L, p, e.t, e.end > e.t ? e : null, o, function (c) { if (!c) { non[p] = 1; suite(n + 1); return; } usage[p] = (usage[p] || 0) + 1; c.ev = e; if (L.idem) e.mem = p; out.push(c); J.shift(); status("Je règle les sons… " + out.length); setTimeout(function () { suite(0); }, 0); });
    })(0);
  }

  // ---------------------------------------------------------------- choix automatique
  var STYLES = { discret: { gap: 4, fort: 20, vol: -3, l: "Discret" }, normal: { gap: 3.5, fort: 8, vol: 0, l: "Normal" }, energie: { gap: 1.5, fort: 4, vol: 2, l: "Énergique" } };
  function deMot(m) { var s = norm(m); if (!s.trim()) return null; for (var j = 0; j < D.moments.length; j++) if (s.trim() === D.moments[j].id || s.trim() === norm(D.moments[j].n)) return D.moments[j].id;
    for (var i = 0; i < D.mots.length; i++) if (D.mots[i][0].test(s)) return D.mots[i][1]; return null; }
  function plusProche(l, t, e) { var b = null; l.forEach(function (c) { var d = Math.abs(c.t - t); if (d <= e && (!b || d < Math.abs(b.t - t))) b = c; }); return b; }
  function fortTexte(c) { return c.end - c.t >= 1.5 || /fort|surtout|vie|titre/.test(norm(c.name)); }
  function deTexte(c) {   // le contenu du texte d'abord (date, prix, « mais »...), sinon sa duree
    var n = norm(c.name).replace(/\.\w+$/, "").replace(/^(txt|v?\d+|[a-z]+\d+)_/, ""); for (var i = 0; i < D.textes.length; i++) if (D.textes[i][0].test(n) && (D.textes[i][1] !== "surtout" || c.end - c.t < 2)) return D.textes[i][1];
    return fortTexte(c) ? "fort" : "texte";
  }
  function deCoupe(c) { var d = c.end - c.t; return d < 0.7 ? "coupevite" : (d > 2.5 ? "coupedouce" : "coupe"); }
  function adapter(m, E) {   // une marque : son nom, sinon ce qu'il y a dessous
    var id = deMot(m.name + " " + m.com), x = plusProche(E.vid.filter(function (c) { return c.txt; }), m.t, 0.3), v = plusProche(E.vid.filter(function (c) { return !c.txt; }), m.t, 0.3);
    var fin = m.end > m.t + 0.05 ? m.end : (x ? x.end : (v ? v.end : m.t));
    if (id) return { id: id, t: m.t, end: fin };
    if (x) return { id: deTexte(x), t: x.t, end: x.end };
    if (v) return { id: deCoupe(v), t: v.t, end: v.end };
    return { id: "fort", t: m.t, end: fin };
  }
  function auto(E, st) {   // toute la sequence, ou entre I et O
    var S = STYLES[st], a = E.io ? E.io[0] : 0, z = E.io ? E.io[1] : 1e9, out = [], fort = -99, der = -99;
    var dans = function (c) { return c.t >= a - 0.001 && c.t < z; }, unique = function (l) { var r = []; l.sort(function (x, y) { return x.t - y.t || y.end - x.end; }).forEach(function (c) { if (!r.length || c.t - r[r.length - 1].t > 0.12) r.push(c); }); return r; };
    var mk = E.marks.filter(function (m) { return !m.src && dans(m) && deMot(m.name + " " + m.com); }).map(function (m) { return adapter(m, E); });
    var pris = function (t, e) { return mk.concat(out).some(function (q) { return Math.abs(q.t - t) < e || (q.id === "surtout" && Math.abs(q.end - t) < e); }); };
    unique(E.vid.filter(function (c) { return c.txt && dans(c); })).forEach(function (c) { if (pris(c.t, 0.25)) return; var f = deTexte(c); if (f === "fort" || f === "surtout" || f === "noir") { if (c.t - fort < S.fort) f = "texte"; else fort = c.t; } out.push({ id: f, txt: 1, t: c.t, end: c.end }); });
    unique(E.vid.filter(function (c) { return !c.txt && c.t > 0.05 && dans(c); })).forEach(function (c) { if (c.t - der < S.gap || pris(c.t, 0.4)) return; der = c.t; out.push({ id: deCoupe(c), t: c.t, end: c.end }); });
    return mk.concat(out).sort(function (x, y) { return x.t - y.t; });
  }

  // ---------------------------------------------------------------- vue "Placer les SFX"
  var E = null, OU = load("ou", "marques"), DECOCHE = {}, occupe = false, DERNIERS = [];
  function tc(t) { var m = Math.floor(t / 60), s = t - m * 60; return m + ":" + (s < 10 ? "0" : "") + s.toFixed(2).replace(".", ","); }
  function reglages() { return { varier: $("#sVar").checked, vol: STYLES[$("#sStyle").value].vol + (parseFloat($("#sVol").value) || 0), rise: parseFloat($("#sRise").value) || 1.15, fps: E && E.fps || 30 }; }
  function etat(cb) { host("SFX_state", undefined, function (r) { E = r.ok ? r : null; cible(r.err); if (cb) cb(r); }); }
  function cible(err) {
    var b = $("#sCible"); b.innerHTML = "";
    ["marques", "clips", "tete", "tout"].forEach(function (k) { $("#o_" + k).setAttribute("aria-pressed", k === OU ? "true" : "false"); });
    if (!E) { b.appendChild(el("p", "hint", err || "Ouvre une séquence.")); return; }
    if (OU === "marques") {
      if (!E.marks.length) { b.appendChild(el("p", "hint", "Aucune marque. Place la tête de lecture et appuie sur M dans Premiere, puis reviens ici. Tu peux la nommer : texte, fort, riser, coupe…")); return; }
      var h = el("div", "mrow tete"), all = el("input"); all.type = "checkbox"; all.checked = E.marks.every(function (m) { return !DECOCHE[m.t.toFixed(3)]; }); all.addEventListener("change", function () { DECOCHE = {}; if (!all.checked) E.marks.forEach(function (m) { DECOCHE[m.t.toFixed(3)] = 1; }); cible(); });
      var lb = el("label", "", ""); lb.appendChild(all); lb.appendChild(document.createTextNode(" Toutes les marques (" + E.marks.length + ")")); h.appendChild(lb); b.appendChild(h);
      var l = el("div", "mlist"); E.marks.forEach(function (m) {
        var r = el("div", "mrow"), c = el("input"), k = m.t.toFixed(3), a = adapter(m, E); c.type = "checkbox"; c.checked = !DECOCHE[k]; c.setAttribute("aria-label", "Marque à " + tc(m.t));
        c.addEventListener("change", function () { if (c.checked) delete DECOCHE[k]; else DECOCHE[k] = 1; cible(); });
        var n = el("button", "lien", tc(m.t) + "  " + (m.name || m.com || "sans nom")); n.title = "Ne garder que cette marque et y aller"; n.addEventListener("click", function () { DECOCHE = {}; E.marks.forEach(function (q) { if (q !== m) DECOCHE[q.t.toFixed(3)] = 1; }); host("SFX_va", m.t, function () {}); cible(); });
        r.appendChild(c); r.appendChild(n); r.appendChild(el("small", "", "→ " + moment(a.id).n)); l.appendChild(r);
      }); b.appendChild(l);
    } else if (OU === "clips") {
      var s = E.sel.filter(function (c) { return !c.audio; }); b.appendChild(el("p", "hint", s.length ? s.length + " clip" + (s.length > 1 ? "s" : "") + " : " + s.slice(0, 3).map(function (c) { return c.name + (c.txt ? " (texte)" : ""); }).join(", ") + (s.length > 3 ? "…" : "") : "Sélectionne un ou plusieurs clips vidéo ou textes dans la timeline."));
    } else if (OU === "tete") b.appendChild(el("p", "hint", "Le son tombera pile à " + tc(E.ph) + "."));
    else { var ev = auto(E, $("#sStyle").value), nt = ev.filter(function (e) { return e.txt || /texte|fort|surtout/.test(e.id); }).length; b.appendChild(el("p", "hint", (E.io ? "Entre I et O" : "Toute la séquence") + " : " + ev.length + " moments trouvés, dont " + nt + " textes.")); }
  }
  function evenements(id) {
    var l;
    if (OU === "marques") l = E.marks.filter(function (m) { return !DECOCHE[m.t.toFixed(3)]; }).map(function (m) { return adapter(m, E); });
    else if (OU === "tete") l = [adapter({ t: E.ph, end: 0, name: "", com: "" }, E)].map(function (e) { return { id: e.id, t: E.ph, end: e.end }; });
    else if (OU === "clips") l = E.sel.filter(function (c) { return !c.audio; }).map(function (c) { return { id: c.txt ? deTexte(c) : deCoupe(c), t: c.t, end: c.end }; });
    else l = auto(E, $("#sStyle").value);
    if (id) l = l.map(function (e) { return { id: id, t: e.t, end: e.end }; });
    return l;
  }
  function libre(b) { occupe = b; document.body.classList.toggle("occupe", b); }
  function propre(c) { var o = {}; ["path", "ss", "out", "t", "db", "fi", "fo", "lp", "hp", "name", "old"].forEach(function (k) { if (c[k]) o[k] = c[k]; else if (k === "ss" || k === "t" || k === "db") o[k] = 0; }); return o; }
  function poser(id) {
    if (occupe) return; if (!FILES.length) { status("Ajoute d'abord ton dossier de sons dans l'onglet « Mes sons ».", true); return; }
    libre(true); etat(function (r) {
      if (!r.ok) { libre(false); status(r.err, true); return; }
      var ev = evenements(id); if (!ev.length) { libre(false); status({ marques: "Aucune marque cochée.", clips: "Sélectionne un clip vidéo ou un texte.", tout: "Je n'ai trouvé ni texte ni coupe ici.", tete: "" }[OU], true); return; }
      construire(ev, reglages(), function (l, vide) {
        if (!l.length) { libre(false); status("Aucun son trouvé pour : " + vide.join(", "), true); return; }
        host("SFX_pose", l.map(propre), function (q) { libre(false); if (q.ok) DERNIERS = q.ids; status(q.ok ? q.msg + (vide.length ? " (sans son : " + vide.join(", ") + ")" : "") : q.err, !q.ok || q.rate > 0); etat(); });
      });
    });
  }
  function changer() {   // autre son de la meme famille, meme instant
    if (occupe) return; libre(true); etat(function (r) {
      var s = r.ok ? r.sel.filter(function (c) { return c.sfx; }) : []; if (!s.length) { libre(false); status(r.ok ? "Sélectionne dans la timeline un son posé par Ultra Bleu." : r.err, true); return; }
      var o = reglages(), out = []; o.varier = true;
      (function suite() {
        if (!s.length) { store("usage", usage); if (!out.length) { libre(false); status("Pas d'autre son dans cette famille.", true); return; } host("SFX_pose", out.map(propre), function (q) { libre(false); if (q.ok) DERNIERS = q.ids; status(q.ok ? "Son changé : " + out.map(function (c) { return c.name.split(" | ")[1]; }).join(", ") : q.err, !q.ok); etat(); }); return; }
        var c = s.shift(), k = null, L = null, x; for (x in D.pools) if (D.pools[x].l === c.sfx) k = x; if (!k) { suite(); return; }
        D.moments.forEach(function (m) { m.c.forEach(function (y) { if (!L && y.p === k) L = y; }); });
        var me = c.path.replace(/\\/g, "/"), sauf = {}; pool(k).all.forEach(function (p) { if (norm(p) === norm(me)) sauf[p] = 1; });
        lire(me, function (b) {
          var ri = k === "riser", rr = regle(me), pk = b ? (L.att ? attaque(b) : rr && !ri ? maxi(b, Math.round(rr[0] * SR), Math.min(b.length, Math.round((rr[0] + rr[1]) * SR)))[0] / SR : pic(b, ri)) : c.ss, at = L.deb ? c.t : c.t + Math.min(c.end - c.t, Math.max(0, pk - c.ss)), M = JSON.parse(JSON.stringify(L)); M.dt = 0; delete M.fin;
          if (ri) { M.riser = 1; o.rise = c.end - c.t; } if (M.clip) M.d = c.end - c.t;
          (function essai(n) { var p = n < 6 && choisir(k, true, sauf); if (!p) { suite(); return; } couche(M, p, at, M.clip ? { end: c.end } : null, o, function (q) { if (!q) { sauf[p] = 1; essai(n + 1); return; } usage[p] = (usage[p] || 0) + 1; q.old = c.id; out.push(q); suite(); }); })(0);
        });
      })();
    });
  }
  function retirer(quoi) { if (occupe) return; if (quoi !== "tout" && !quoi.length) { status("Rien à enlever pour l'instant.", true); return; } host("SFX_retire", quoi, function (r) { if (r.ok) DERNIERS = []; status(r.ok ? r.msg : r.err, !r.ok); etat(); }); }

  // ---------------------------------------------------------------- ecoute
  var joue = [], AU = null;
  function ctx() { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === "suspended") AC.resume(); return AC; }
  function tl(t) { t = Math.floor(t); return Math.floor(t / 60) + ":" + (t % 60 < 10 ? "0" : "") + t % 60; }
  function lecteur() { var l = $("#lect"); l.hidden = !AU || !(AU.duration > 12); if (!l.hidden) { $("#lNom").textContent = base(AU.p).replace(/\.\w+$/, ""); $("#lPos").value = AU.currentTime / AU.duration * 1000; $("#lT").textContent = tl(AU.currentTime) + " / " + tl(AU.duration); } }
  function stop() { joue.forEach(function (s) { try { s.stop(); } catch (e) {} }); joue = []; if (AU) { AU.pause(); AU = null; lecteur(); } var on = document.querySelectorAll(".lit"); for (var i = 0; i < on.length; i++) { on[i].classList.remove("lit"); on[i].textContent = "▶"; } }
  function ecouter(id, bt) {   // la recette entiere, calee comme dans Premiere
    var deja = bt.classList.contains("lit"); stop(); if (deja) return; bt.classList.add("lit"); bt.textContent = "■"; var u0 = JSON.stringify(usage);
    construire([{ id: id, t: 3, end: 5 }], reglages(), function (l, vide) {
      usage = JSON.parse(u0); store("usage", usage); if (!bt.classList.contains("lit")) return; if (!l.length) { stop(); status("Aucun son trouvé pour : " + vide.join(", "), true); return; }
      var a = ctx(), t0 = Math.min.apply(null, l.map(function (c) { return c.t; })), fin = 0, n = a.currentTime + 0.05;
      l.forEach(function (c) { var s = a.createBufferSource(), g = a.createGain(), d = c.out - c.ss, w = n + c.t - t0, k = Math.pow(10, (c.db + 8) / 20); s.buffer = c.b; g.gain.setValueAtTime(c.fi ? 0 : k, w); if (c.fi) g.gain.linearRampToValueAtTime(k, w + c.fi); g.gain.setValueAtTime(k, w + d - Math.max(0.01, c.fo)); g.gain.linearRampToValueAtTime(0, w + d); s.connect(g); g.connect(a.destination); s.start(w, c.ss, d); joue.push(s); fin = Math.max(fin, c.t - t0 + d); });
      status(l.map(function (c) { return c.name.split(" | ")[1]; }).join(" + ")); setTimeout(function () { if (bt.classList.contains("lit")) stop(); }, fin * 1000 + 100);
    });
  }
  function url(p) { return T ? T.url(p) : "file:///" + encodeURI(p).replace(/#/g, "%23").replace(/\?/g, "%3F"); }
  function ecouterFichier(p, bt) { var deja = bt.classList.contains("lit"); stop(); if (deja) return; bt.classList.add("lit"); bt.textContent = "■"; AU = new Audio(url(p)); AU.p = p; AU.ontimeupdate = AU.onloadedmetadata = lecteur; AU.volume = 0.7; AU.onended = stop; AU.onerror = function () { stop(); status("Impossible de lire " + base(p), true); }; var q = AU.play(); if (q && q.catch) q.catch(function (e) { if (e && e.name === "AbortError") return; stop(); status("Lecture refusée : " + (e && e.name), true); }); }

  // ---------------------------------------------------------------- vue "Mes sons"
  var OUVERT = load("dossier", ""), MAX = 300;
  function dossiers(ch) {   // sous-dossiers et sons directs d'un chemin relatif
    var d = {}, f = [], pre = ch ? ch + "/" : ""; FILES.forEach(function (x) { if (x[1].indexOf(pre) !== 0) return; var r = x[1].slice(pre.length), i = r.indexOf("/"); if (i < 0) f.push(x); else { var k = r.slice(0, i); d[k] = (d[k] || 0) + 1; } }); return { d: d, f: f };
  }
  function ligne(x, chemin, musique) {
    var p = x[0], r = el("div", "son"), a = el("button", "jouer", "▶"), n = el("span", "sn", base(p).replace(/\.\w+$/, "").replace(/\s*Audio Extraction termin\S*e(_\d+)?/gi, "")), fav = load("favs", []), et = el("button", "et" + (fav.indexOf(p) >= 0 ? " on" : ""), "★"), pl = el("button", "plus", "＋");
    a.title = "Écouter"; a.setAttribute("aria-label", "Écouter " + base(p)); a.addEventListener("click", function () { ecouterFichier(p, a); }); n.title = x[1];
    if (chemin) n.appendChild(el("small", "", x[1].replace(/\/[^\/]*$/, "")));
    et.title = "Favori"; et.addEventListener("click", function () { var l = load("favs", []), i = l.indexOf(p); if (i >= 0) l.splice(i, 1); else l.unshift(p); store("favs", l); et.classList.toggle("on", i < 0); });
    pl.title = "Poser à la tête de lecture"; pl.setAttribute("aria-label", "Poser " + base(p)); pl.addEventListener("click", function () { poserFichier(p, musique); }); r.addEventListener("dblclick", function (e) { if (e.target === n) poserFichier(p, musique); });
    r.draggable = true; r.addEventListener("dragstart", function (e) { e.dataTransfer.setData("com.adobe.cep.dnd.file.0", p.replace(/\//g, "\\")); e.dataTransfer.effectAllowed = "copy"; });
    r.appendChild(a); r.appendChild(n); r.appendChild(et); r.appendChild(pl); return r;
  }
  function biblio() {
    var b = $("#bListe"), q = norm($("#bq").value.trim()), l, f = document.createDocumentFragment(); b.innerHTML = "";
    var fil = $("#bFil"); fil.innerHTML = ""; var parts = OUVERT && !q ? OUVERT.split("/") : [], h = el("button", "lien", "Mes dossiers"); h.addEventListener("click", function () { aller(""); }); fil.appendChild(h);
    parts.forEach(function (p, i) { fil.appendChild(document.createTextNode(" › ")); var x = el("button", "lien", p === "\u2605" ? "Favoris" : p); x.addEventListener("click", function () { aller(parts.slice(0, i + 1).join("/")); }); fil.appendChild(x); });
    if (q) { var w = q.split(/\s+/); l = FILES.filter(function (x) { var n = norm(x[1]); return w.every(function (m) { return n.indexOf(m) >= 0; }); }); l.slice(0, MAX).forEach(function (x) { f.appendChild(ligne(x, true)); }); }
    else if (OUVERT === "\u2605") { var fv = load("favs", []); l = FILES.filter(function (x) { return fv.indexOf(x[0]) >= 0; }); l.forEach(function (x) { f.appendChild(ligne(x, true)); }); }
    else {
      if (!OUVERT && load("favs", []).length) f.appendChild(dossier("★ Favoris", load("favs", []).length, "\u2605"));
      var o = dossiers(OUVERT); l = o.f; Object.keys(o.d).sort(function (x, y) { return x.localeCompare(y, "fr", { numeric: true }); }).forEach(function (k) { f.appendChild(dossier(k, o.d[k], (OUVERT ? OUVERT + "/" : "") + k)); }); l.slice(0, MAX).forEach(function (x) { f.appendChild(ligne(x)); });
    }
    b.appendChild(f); if (l.length > MAX) b.appendChild(el("p", "hint", (l.length - MAX) + " autres sons : précise la recherche."));
    if (!b.children.length) b.appendChild(el("p", "hint", scanning ? "Je lis tes dossiers…" : (FILES.length ? "Aucun son ici." : "Ajoute un dossier de sons avec le bouton ci-dessous.")));
  }
  function dossier(n, c, ch) { var r = el("button", "dos"); r.appendChild(el("span", "", n)); r.appendChild(el("small", "", c)); r.addEventListener("click", function () { aller(ch); }); return r; }
  function aller(ch) { OUVERT = ch; store("dossier", ch); $("#bq").value = ""; biblio(); window.scrollTo(0, 0); }
  function poserFichier(p, musique) {
    var ici = musique && $("#mIci").checked && AU && AU.p === p ? AU.currentTime : 0;
    if (occupe) return; libre(true); status("Je règle le son…"); etat(function (r) {
      if (!r.ok) { libre(false); status(r.err, true); return; }
      lire(p, function (b) {
        if (!b) { libre(false); status("Son illisible : " + base(p), true); return; }
        var io = musique && $("#mIO").checked, mus = musique || b.duration > 20, caler = $("#bPic").checked && !mus, pk = caler ? pic(b) : 0, ss = ici, t = (io && r.io ? r.io[0] : r.ph) - pk;
        if (io && !r.io) { libre(false); status("Place d'abord un point d'entrée (I) et de sortie (O) dans la séquence.", true); return; } if (t < 0) { ss -= t; t = 0; }
        var f = Math.round(t * r.fps) / r.fps; ss = Math.max(0, ss + f - t); var d = Math.floor((b.duration - ss) * r.fps) / r.fps, court = false, g = 0, fi = mus ? 0.5 : 0, fo = mus ? 0.8 : 0;
        if (io) { var v = Math.round((r.io[1] - f) * r.fps) / r.fps; court = d < v - 0.1; d = Math.min(d, v); }
        if (musique || $("#bVol").checked) { var m = niveau(b, ss, Math.min(d, 60), 0, 0); g = (musique ? +$("#mNiv").value : (mus ? -29 : -26)) + (parseFloat($("#sVol").value) || 0) - m.l; g -= Math.max(0, m.c + g + 7); }
        host("SFX_pose", [{ path: p, ss: ss, out: ss + d, t: f, db: g, fi: fi, fo: fo, name: (mus ? "Musique" : "Son") + " | " + base(p) }], function (q) { libre(false); if (q.ok) DERNIERS = q.ids; status(q.ok ? base(p) + " posé à " + tc(f + pk) + (court ? " (la musique finit avant O)" : "") : q.err, !q.ok); });
      });
    });
  }
  // ---------------------------------------------------------------- vue "Musique" : classee par ambiance, une seule fois chaque morceau
  var AMB = null, MOU = null;
  function titre(p) { return norm(base(p)).replace(/\.\w+$/, "").replace(/\s*audio extraction terminee(_\d+)?/g, "").replace(/^((?!videoplayback).*?)\s*\(\d\)$/, "$1").trim(); }
  function ambiances() {
    if (AMB) return AMB; var g = {}, vus = {}, ordre = [], fix = window.MUSIQUE_CLASSE || {}, M = (window.MUSIQUE_DOSSIERS || []).map(norm);
    D.ambiances.forEach(function (G) { G[1].forEach(function (a) { ordre.push({ g: G[0], n: a[0], l: [] }); g[a[0]] = ordre[ordre.length - 1]; }); });
    var perso = function (x) { var pn = norm(x[0]); return M.some(function (m) { return pn.indexOf(m + "/") === 0; }); };
    // la banque d'abord, les dossiers ajoutes ensuite : un morceau present aux deux endroits n'apparait qu'une fois
    FILES.filter(function (x) { return !perso(x); }).concat(FILES.filter(perso)).forEach(function (x) {
      var seg = x[1].split("/").slice(0, -1), i, k = null, n, t = titre(x[0]);
      if (!perso(x) && !seg.some(function (s) { return /musique|music|mood/.test(norm(s)); })) return;
      for (i in fix) if (t.indexOf(norm(i)) >= 0) k = fix[i];
      for (i = seg.length - 1; i >= 0 && !k; i--) { n = norm(seg[i]); if (/^_?ost\b/.test(n)) { k = "OST : " + (seg[i + 1] || "divers"); break; } if (/musique|music|mood/.test(n)) break; D.ambiances.forEach(function (G) { G[1].forEach(function (a) { if (!k && a[1].test(n)) k = a[0]; }); }); }
      if (!k) k = i < seg.length - 1 && seg[i + 1] ? seg[i + 1].replace(/^_/, "") : "À classer";
      if (!g[k]) { g[k] = { g: /^OST/.test(k) ? "Musiques par jeu" : "Autres", n: k, l: [] }; ordre.push(g[k]); }
      if (vus[k + "|" + t]) return; vus[k + "|" + t] = 1; g[k].l.push(x);
    });
    ordre.forEach(function (a) { a.l.sort(function (x, y) { return titre(x[0]) < titre(y[0]) ? -1 : 1; }); });
    return (AMB = ordre.filter(function (a) { return a.l.length; }));
  }
  function musique() {
    var b = $("#mListe"), q = norm($("#mq").value.trim()), fil = $("#mFil"), A = ambiances(), f = document.createDocumentFragment(), fv = load("favs", []); b.innerHTML = ""; fil.innerHTML = "";
    if (q || MOU) {
      var r = el("button", "lien", "‹ Toutes les ambiances"); r.addEventListener("click", function () { MOU = null; $("#mq").value = ""; musique(); }); fil.appendChild(r);
      var l = [], w = q.split(/\s+/); A.forEach(function (a) { a.l.forEach(function (x) { if (q ? w.every(function (m) { return norm(a.n + " " + x[1]).indexOf(m) >= 0; }) : (MOU === "\u2605" ? fv.indexOf(x[0]) >= 0 : a.n === MOU)) l.push([x, a.n]); }); });
      if (!q) { fil.appendChild(document.createTextNode("  " + (MOU === "\u2605" ? "Favoris" : MOU) + " (" + l.length + ")  ")); if (l.length > 1) { var h = el("button", "", "Au hasard"); h.addEventListener("click", function () { var R = b.querySelectorAll(".son"), e = R[Math.floor(Math.random() * R.length)], j = e.querySelector(".jouer"); e.scrollIntoView({ block: "center" }); if (!j.classList.contains("lit")) j.click(); }); fil.appendChild(h); } }
      l.slice(0, MAX).forEach(function (x) { var e = ligne(x[0], false, true); if (q) e.querySelector(".sn").appendChild(el("small", "", x[1])); f.appendChild(e); });
      if (!l.length) f.appendChild(el("p", "hint", "Aucune musique ici.")); if (l.length > MAX) f.appendChild(el("p", "hint", (l.length - MAX) + " autres musiques : précise la recherche."));
    } else {
      if (!A.length) f.appendChild(el("p", "hint", scanning ? "Je lis tes dossiers…" : "Aucune musique trouvée. Ajoute ton dossier dans « Mes sons » : un sous-dossier = une ambiance."));
      var nf = 0, G = null, d; A.forEach(function (a) { a.l.forEach(function (x) { if (fv.indexOf(x[0]) >= 0) nf++; }); });
      var carte = function (n, c, k) { var e = el("button", "amb"); e.appendChild(el("b", "", n)); e.appendChild(el("small", "", c + (c > 1 ? " musiques" : " musique"))); e.addEventListener("click", function () { MOU = k; musique(); window.scrollTo(0, 0); }); return e; };
      if (nf) { d = el("div", "ambs"); d.appendChild(carte("★ Favoris", nf, "\u2605")); f.appendChild(d); }
      var L = D.ambiances.map(function (x) { return x[0]; }).concat(["Musiques par jeu"]);
      L.forEach(function (n) { var m = A.filter(function (a) { return a.g === n; }); if (!m.length) return; f.appendChild(el("h2", "", n)); d = el("div", "ambs"); m.forEach(function (a) { d.appendChild(carte(a.n.replace(/^OST : /, ""), a.l.length, a.n)); }); f.appendChild(d); });
    }
    b.appendChild(f);
  }
  function racines() {
    var b = $("#bRac"); b.innerHTML = ""; roots().forEach(function (p) { var r = el("div", "mrow"), n = el("span", "sn", p), x = el("button", "plus", "✕"); n.title = p; x.title = "Retirer ce dossier de la liste (tes fichiers ne bougent pas)"; x.addEventListener("click", function () { store("roots", roots().filter(function (q) { return q !== p; })); racines(); relire(); }); r.appendChild(n); r.appendChild(x); b.appendChild(r); });
  }
  function relire() { status("Je lis tes dossiers…"); scan(function (miss) { biblio(); status(miss.length ? "Dossier introuvable : " + miss.join(", ") : FILES.length + " sons trouvés", !!miss.length); }); biblio(); }

  // ---------------------------------------------------------------- onglets et branchements
  function onglet(v) { store("vue", v); stop(); document.body.setAttribute("data-vue", v); ["sfx", "sons", "mus", "voix"].forEach(function (k) { $("#t_" + k).setAttribute("aria-pressed", k === v ? "true" : "false"); }); if (v === "sfx") etat(); if (v === "sons") biblio(); if (v === "mus") musique(); $("#status").className = "status"; $("#status").textContent = v === "voix" ? "Clique un effet pour l'appliquer. Survole pour l'aperçu." : (v === "sfx" ? "Choisis où, puis clique ce que tu veux poser." : (v === "mus" ? "Choisis une ambiance. ▶ écouter · ＋ poser" : "▶ écouter · ＋ poser à la tête de lecture")); }
  ["sfx", "sons", "mus", "voix"].forEach(function (k) { $("#t_" + k).addEventListener("click", function () { onglet(k); }); });
  ["marques", "clips", "tete", "tout"].forEach(function (k) { $("#o_" + k).addEventListener("click", function () { OU = k; store("ou", k); etat(); }); });
  D.groupes.forEach(function (g) {
    var d = el("details", "grp"), su = el("summary", "", g + " (" + D.moments.filter(function (m) { return m.g === g; }).length + ")"), bx = el("div", "moms"), ou = load("grp", { "Textes": 1, "Montées & chocs": 1 });
    d.open = !!ou[g]; d.addEventListener("toggle", function () { if ($("#sChe").value) return; var o = load("grp", { "Textes": 1, "Montées & chocs": 1 }); if (d.open) o[g] = 1; else delete o[g]; store("grp", o); });
    D.moments.forEach(function (m) {
    if (m.g !== g) return;
    var c = el("div", "mom"), bt = el("button", "mg"), j = el("button", "jouer", "▶"); bt.appendChild(el("b", "", m.n)); bt.appendChild(el("small", "", m.i)); bt.title = "Poser : " + m.n; j.title = "Écouter"; j.setAttribute("aria-label", "Écouter " + m.n);
    bt.dataset.id = m.id; bt.addEventListener("click", function () { poser(m.id); if (window.PRISM) PRISM.fait("SFX " + m.n, function () { poser(m.id); }); }); j.addEventListener("click", function () { ecouter(m.id, j); }); c.appendChild(bt); c.appendChild(j); bx.appendChild(c);
  });
    d.appendChild(su); d.appendChild(bx); $("#sMoments").appendChild(d);
  });
  $("#sChe").addEventListener("input", function () {   // recherche d'une situation
    var q = norm(this.value.trim()), G = document.querySelectorAll("#sMoments .grp"), ou = load("grp", { "Textes": 1, "Montées & chocs": 1 });
    for (var i = 0; i < G.length; i++) { var n = 0, M = G[i].querySelectorAll(".mom"); for (var k = 0; k < M.length; k++) { var ok = !q || norm(M[k].textContent + D.groupes[i]).indexOf(q) >= 0; M[k].style.display = ok ? "" : "none"; if (ok) n++; } G[i].style.display = n ? "" : "none"; if (q) G[i].setAttribute("open", ""); else if (!ou[D.groupes[i]]) G[i].removeAttribute("open"); }
  });
  [["mNiv", "-29"], ["sStyle", "normal"], ["sVol", "0"], ["sRise", "1.15"]].forEach(function (a) { var e = $("#" + a[0]); e.value = load(a[0], a[1]); e.addEventListener("change", function () { store(a[0], e.value); if (E) cible(); }); });
  [["sVar", true], ["bVol", true], ["bPic", true], ["mIO", false], ["mIci", false]].forEach(function (a) { var e = $("#" + a[0]); e.checked = load(a[0], a[1]); e.addEventListener("change", function () { store(a[0], e.checked); }); });
  $("#sGo").addEventListener("click", function () { poser(null); });
  $("#mSil").addEventListener("click", function () { if (!occupe) host("SFX_silence", 1, function (r) { status(r.ok ? r.msg : r.err, !r.ok); }); });
  $("#sChange").addEventListener("click", changer); $("#sUndo").addEventListener("click", function () { retirer(DERNIERS); });
  var sur = 0; $("#sTout").addEventListener("click", function () { var b = this; if (Date.now() - sur < 3000) { sur = 0; b.textContent = "Tout enlever"; retirer("tout"); return; } sur = Date.now(); b.textContent = "Sûr ? Reclique"; setTimeout(function () { b.textContent = "Tout enlever"; }, 3000); });
  $("#bq").addEventListener("input", biblio); $("#mq").addEventListener("input", musique); $("#lPos").addEventListener("input", function () { if (AU && AU.duration) AU.currentTime = this.value / 1000 * AU.duration; }); $("#bRe").addEventListener("click", relire);
  $("#bAdd").addEventListener("click", function () { var r = fsx && fsx.showOpenDialogEx ? fsx.showOpenDialogEx(false, true, "Choisis un dossier de sons", "") : null; if (r && r.data && r.data.length) { var p = decodeURI(String(r.data[0]).replace(/^file:\/\/\//, "")).replace(/\\/g, "/").replace(/\/$/, ""), l = roots(); if (l.indexOf(p) < 0) l.push(p); store("roots", l); racines(); relire(); } });
  document.documentElement.addEventListener("mouseenter", function () { if (!occupe && document.body.getAttribute("data-vue") === "sfx") etat(); });
  var IC = window.PRISM_ICI; if (IC) {   // barre Prism : les situations SFX se cherchent et se refont comme les effets de voix
    var O0 = IC.ouvrir; IC.q = ["#q", "#sChe"]; IC.cartes = ".card, .mg"; IC.apres = function (q) { return q.id === "sChe" ? $("#sMoments") : $("#list"); };
    IC.ouvrir = function (id) {
      if (id.indexOf("sfx:") !== 0) { onglet("voix"); O0(id); return; }
      onglet("sfx"); var b = document.querySelector('.mg[data-id="' + id.slice(4) + '"]'); if (!b) return; $("#sChe").value = ""; $("#sChe").dispatchEvent(new Event("input"));
      var g = b.closest("details"); if (g) g.open = true; PRISM.montre(b);
    };
  }
  window.SFX_API = { etat: etat, poser: poser, ou: function (k) { OU = k; }, E: function () { return E; }, pool: pool, lire: lire, niveau: niveau, pic: pic, auto: auto, construire: construire, reglages: reglages, files: function () { return FILES; }, changer: changer, retirer: retirer, scan: scan, occupe: function () { return occupe; } };
  racines();
  var ext = ""; try { ext = decodeURI(cep.getSystemPath("extension")).replace(/^file:\/\/\//, navigator.platform.indexOf("Win") === 0 ? "" : "/").replace(/^file:\/\//, ""); } catch (e) {}
  var go = function () { onglet(load("vue", "sfx")); scan(function (miss) { if (document.body.getAttribute("data-vue") === "sons") biblio(); if (document.body.getAttribute("data-vue") === "mus") musique(); if (miss.length) status("Dossier de sons introuvable : " + miss.join(", "), true); }); };
  if (T || !cep) go(); else cep.evalScript("try{$.evalFile(new File(" + JSON.stringify(ext + "/host/vcpr.jsx") + "));$.evalFile(new File(" + JSON.stringify(ext + "/host/vcsfx.jsx") + "));'OK'}catch(e){'ERR '+e}", function (r) { go(); if (r !== "OK") status("Impossible de charger le moteur SFX (" + r + ")", true); });
})();
