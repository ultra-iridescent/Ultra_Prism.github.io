/* Infra-Vert : onglet Palette, d'apres « La couleur expliquee simplement ».
   Une couleur = 3 boutons (H teinte 0-360, S saturation, L luminosite) ; les recettes tournent sur l'horloge des teintes,
   4 roles (base, neutre, contraste, accent) + 60-30-10, ombres / lumieres avec glissement de teinte, degrade sans gris, test N&B. */
(function () {
  "use strict";
  var $ = function (s) { return document.querySelector(s); }, cep = window.__adobe_cep__;
  function store(k, v) { try { localStorage.setItem("ivp." + k, v); } catch (e) {} }
  function load(k, d) { try { var v = localStorage.getItem("ivp." + k); return v === null ? d : v; } catch (e) { return d; } }
  // ---------- conversions (HSL = web / Figma ; HSB = Photoshop, Illustrator, After Effects)
  function wrap(h) { h = h % 360; return h < 0 ? h + 360 : h; }   // la regle du tour complet
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function hsl2rgb(h, s, l) { h = wrap(h) / 360; s = clamp(s, 0, 100) / 100; l = clamp(l, 0, 100) / 100;
    var q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q, f = function (t) { t = t < 0 ? t + 1 : (t > 1 ? t - 1 : t); return t < 1 / 6 ? p + (q - p) * 6 * t : (t < 0.5 ? q : (t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p)); };
    return s === 0 ? [l, l, l] : [f(h + 1 / 3), f(h), f(h - 1 / 3)]; }
  function rgb2hsl(r, g, b) { var mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, h = 0, s = 0, d = mx - mn;
    if (d) { s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : (mx === g ? (b - r) / d + 2 : (r - g) / d + 4); h *= 60; }
    return [h, s * 100, l * 100]; }
  function hsb2rgb(h, s, v) { s = clamp(s, 0, 100) / 100; v = clamp(v, 0, 100) / 100; var l = v * (1 - s / 2), sl = (l === 0 || l === 1) ? 0 : (v - l) / Math.min(l, 1 - l); return hsl2rgb(h, sl * 100, l * 100); }
  function rgb2hsb(r, g, b) { var mx = Math.max(r, g, b), mn = Math.min(r, g, b), h = rgb2hsl(r, g, b)[0]; return [h, mx ? (mx - mn) / mx * 100 : 0, mx * 100]; }
  function hex(rgb) { return "#" + rgb.map(function (v) { var x = Math.round(clamp(v, 0, 1) * 255).toString(16); return x.length < 2 ? "0" + x : x; }).join("").toUpperCase(); }
  function unhex(h) { h = String(h).replace("#", ""); if (h.length === 3) h = h.replace(/./g, "$&$&"); if (!/^[0-9a-f]{6}$/i.test(h)) return null; return [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16) / 255; }); }
  function lum(rgb) { var f = function (c) { return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }; return 0.2126 * f(rgb[0]) + 0.7152 * f(rgb[1]) + 0.0722 * f(rgb[2]); }
  function ratio(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  function C(h, s, l, role, note) { return { h: wrap(h), s: clamp(s, 0, 100), l: clamp(l, 0, 100), rgb: hsl2rgb(h, s, l), role: role, note: note || "" }; }
  function CB(h, s, b, role, note) { var rgb = hsb2rgb(h, s, b), x = rgb2hsl(rgb[0], rgb[1], rgb[2]); var c = C(h, x[1], x[2], role, note); c.rgb = rgb; return c; }
  // neutre et fonce par defaut : base tres lavee et claire / base presque noire (jamais #000000 : il parait mort)
  function neutral(b) { return C(b.h, 15, 94, "Neutre", "le terrain : fond, espace vide"); }
  function dark(b) { return C(b.h, 35, 10, "Contraste", "l'arbitre : texte et ombres (pas de noir pur)"); }
  // ---------- les 10 recettes (A, B, D, E, F, I, J en HSL ; C et G en HSB / S qui baisse)
  var R = {
    A: ["Le pas du tournesol (+137,5°)", "Grands pas de 137,5° : les couleurs ne se ressemblent jamais trop. S et L identiques = même famille d'énergie. Idéal pour du contraste.",
      function (b) { return [C(b.h, b.s, b.l, "Base"), C(b.h + 137.5, b.s, b.l, "Accent", "+137,5°"), C(b.h + 275, b.s, b.l, "Remplaçant", "+275°"), neutral(b), dark(b)]; }],
    B: ["La palette de 4 couleurs", "Base · neutre = base « lavée » (peu saturée, claire) · accent à −137,5° très vif · quasi-noir chaud pour le texte.",
      function (b) { return [C(b.h, b.s, b.l, "Base"), C(b.h, Math.min(30, b.s), 73, "Neutre", "base lavée"), C(b.h - 137.5, 100, 53, "Accent", "−137,5°"), C(45, 60, 5, "Contraste", "quasi-noir chaud")]; }],
    C: ["Tout au nombre d'or (HSB)", "En HSB : accent = +137,5° · complémentaire = 61,8 % de vivacité en moins, luminosité 81 · contraste = 81 × 0,382 = 31.",
      function (b) { var x = rgb2hsb.apply(null, hsl2rgb(b.h, b.s, b.l)); return [CB(x[0], x[1], x[2], "Base"), CB(x[0] + 137.5, x[1], x[2], "Accent", "+137,5°"), CB(x[0], x[1] * 0.382, 81, "Neutre", "S × 0,382, B81"), CB(x[0], x[1] * 0.382, 31, "Contraste", "B 81 × 0,382")]; }],
    D: ["Trouver le buteur (× 1,618)", "Tu as la base : l'accent = teinte de la base × 1,618 (avec le tour complet). Trop flashy ? Baisse un peu la vivacité.",
      function (b) { return [C(b.h, b.s, b.l, "Base"), C(b.h * 1.618, b.s, b.l, "Accent", "H × 1,618"), C(b.h * 1.618, b.s - 20, b.l + 6, "Remplaçant", "accent adouci"), neutral(b), dark(b)]; }],
    E: ["Grand pas, petit pas", "Grand pas de +120° = le contraste de couleur. Petit pas de −45° = l'accent.",
      function (b) { return [C(b.h, b.s, b.l, "Base"), C(b.h + 120, b.s, b.l - 5, "Remplaçant", "+120°"), C(b.h - 45, b.s, b.l, "Accent", "−45°"), neutral(b), dark(b)]; }],
    F: ["L'escalier (b + m × x)", "Toutes les marches ont la même hauteur (55°) : un arc-en-ciel découpé proprement. Harmonie.",
      function (b) { return [C(b.h, b.s, b.l, "Base", "marche 0"), C(b.h + 55, b.s, b.l, "Remplaçant", "marche 1"), C(b.h + 110, b.s, b.l, "Accent", "marche 2"), C(b.h + 165, b.s, b.l, "Remplaçant", "marche 3"), neutral(b), dark(b)]; }],
    G: ["Fibonacci", "Pas de 60, 96, 156, 252° (5, 8, 13, 21 × 12). À chaque couleur, un peu moins de vivacité : elles restent de la même famille.",
      function (b) { return [C(b.h, b.s, b.l, "Base"), C(b.h + 60, b.s - 6, b.l, "Remplaçant", "+60°"), C(b.h + 96, b.s - 12, b.l, "Accent", "+96°"), C(b.h + 156, b.s - 18, b.l, "Remplaçant", "+156°"), C(b.h + 252, b.s - 24, b.l, "Remplaçant", "+252°"), dark(b)]; }],
    H: ["L'étoile à 5 branches", "5 pointes à 72° : la pointe sur ta couleur reste très vive, les 4 autres sont plus douces et l'accompagnent.",
      function (b) { var o = [C(b.h, b.s, b.l, "Base", "la star")]; for (var k = 1; k < 5; k++) o.push(C(b.h + 72 * k, Math.max(25, b.s - 35), clamp(b.l + 8, 0, 90), k === 2 ? "Accent" : "Remplaçant", "+" + 72 * k + "°")); o.push(dark(b)); return o; }],
    I: ["Le toboggan (boîte de 9 crayons)", "En montant : plus de lumière, moins de vivacité, la teinte glisse d'un côté. En descendant : moins de lumière, la teinte glisse de l'autre. Une famille de 9.",
      function (b) { var o = []; for (var k = 4; k >= -4; k--) o.push(k > 0 ? C(b.h + 6 * k, b.s - 7 * k, b.l + 9 * k, k === 4 ? "Neutre" : "Remplaçant", "+" + k) : (k === 0 ? C(b.h, b.s, b.l, "Base") : C(b.h - 5 * -k, b.s + 3 * -k, b.l - 9 * -k, k === -4 ? "Contraste" : "Remplaçant", String(k)))); return o; }],
    J: ["Le contraire parfait", "La couleur pile en face (+180°). Trop violent ? Prends ses deux voisines (à ±30°).",
      function (b) { return [C(b.h, b.s, b.l, "Base"), C(b.h + 180, b.s, b.l, "Accent", "+180°"), C(b.h + 150, b.s, b.l, "Remplaçant", "voisine −30°"), C(b.h + 210, b.s, b.l, "Remplaçant", "voisine +30°"), neutral(b), dark(b)]; }]
  };
  // ---------- ombres et lumieres : l'ombre glisse vers le bleu, le vert ou le rouge ; la lumiere vers le jaune, le cyan ou le magenta
  function nearest(h, list) { var best = list[0], d0 = 999; list.forEach(function (t) { var d = Math.abs(((t - h + 540) % 360) - 180); if (d < d0) { d0 = d; best = t; } }); return best; }
  function toward(h, t, k) { var d = ((t - h + 540) % 360) - 180; return wrap(h + d * k); }
  function ramp(b) { var dk = nearest(b.h, [240, 120, 0]), lt = nearest(b.h, [60, 180, 300]), o = [];
    for (var i = 3; i >= 1; i--) o.push(C(toward(b.h, lt, i * 0.15), b.s - i * 8, b.l + i * (90 - b.l) / 3.2, "Lumière " + i));
    o.push(C(b.h, b.s, b.l, "Base"));
    for (i = 1; i <= 3; i++) o.push(C(toward(b.h, dk, i * 0.15), Math.min(100, b.s + i * 5), b.l - i * (b.l - 8) / 3.2, "Ombre " + i));
    return o; }
  // ---------- etat
  var P = { h: parseFloat(load("h", 270)), s: parseFloat(load("s", 80)), l: parseFloat(load("l", 55)), r: load("r", "A") }, OUT = [], GRAY = false;
  function base() { return C(P.h, P.s, P.l, "Base"); }
  function sw(c, big) {
    var d = document.createElement("button"); d.type = "button"; d.className = "sw" + (big ? " big" : ""); d.style.background = hex(c.rgb);
    var hb = rgb2hsb.apply(null, c.rgb), x = hex(c.rgb);
    d.title = x + " · HSL " + Math.round(c.h) + " / " + Math.round(c.s) + " / " + Math.round(c.l) + " · HSB (AE, Photoshop) " + Math.round(hb[0]) + " / " + Math.round(hb[1]) + " / " + Math.round(hb[2]) + " — clic : copier";
    var t = document.createElement("span"); t.textContent = c.role; var h = document.createElement("small"); h.textContent = x + (c.note ? " · " + c.note : ""); t.appendChild(h); d.appendChild(t);
    d.style.color = lum(c.rgb) > 0.35 ? "#111" : "#fff";
    d.addEventListener("click", function () { copy(x); msg("Copié : " + x + " (HSB pour After Effects : " + Math.round(hb[0]) + " / " + Math.round(hb[1]) + " / " + Math.round(hb[2]) + ")"); });
    return d;
  }
  function copy(t) { var c = $("#clip"); c.value = t; c.select(); try { document.execCommand("copy"); } catch (e) {} }
  function msg(m, bad) { var s = $("#status"); s.textContent = m; s.className = "status " + (bad ? "bad" : "ok"); }
  function pick(role) { for (var i = 0; i < OUT.length; i++) if (OUT[i].role === role) return OUT[i]; return null; }
  function render() {
    var b = base(); $("#pBase").style.background = hex(b.rgb); $("#pHex").value = hex(b.rgb);
    ["h", "s", "l"].forEach(function (k) { $("#p" + k).value = P[k]; $("#p" + k + "n").value = Math.round(P[k] * 10) / 10; });
    var hb = rgb2hsb.apply(null, b.rgb); $("#pHsb").textContent = "HSB (After Effects, Photoshop) : " + Math.round(hb[0]) + " / " + Math.round(hb[1]) + " / " + Math.round(hb[2]);
    var rc = R[P.r]; $("#pDesc").textContent = rc[1];
    OUT = rc[2](b); var box = $("#pOut"); box.innerHTML = ""; OUT.forEach(function (c) { box.appendChild(sw(c)); });
    var rb = $("#pRamp"); rb.innerHTML = ""; ramp(b).forEach(function (c) { rb.appendChild(sw(c)); });
    // pizza 60-30-10 : 60 neutre (fond), 30 base (formes), 10 accent (le mot choc)
    var ne = pick("Neutre") || neutral(b), ac = pick("Accent") || pick("Remplaçant") || b, dk = pick("Contraste") || dark(b);
    var pz = $("#pPizza"); pz.style.background = hex(ne.rgb);
    $("#pzShape").style.background = hex(b.rgb); $("#pzWord").style.color = hex(ac.rgb); $("#pzTxt").style.color = hex(dk.rgb);
    pz.style.filter = GRAY ? "grayscale(1)" : "none";
    // verifications (les 6 pieges)
    var warn = [], vivid = OUT.filter(function (c) { return c.s >= 85 && c.l > 25 && c.l < 75; }).length;
    if (vivid > 2) warn.push("Trop de couleurs vives (" + vivid + ") : une seule star, baisse la vivacité des autres.");
    if (OUT.some(function (c) { return hex(c.rgb) === "#000000"; })) warn.push("Noir pur #000000 : remplace par un quasi-noir teinté.");
    var r1 = ratio(dk.rgb, ne.rgb), r2 = ratio(ac.rgb, ne.rgb), r3 = ratio(b.rgb, ne.rgb);
    if (r1 < 4.5) warn.push("Texte (contraste) sur fond (neutre) peu lisible : " + r1.toFixed(1) + ":1 (vise 4,5:1).");
    if (r2 < 2) warn.push("L'accent ressort mal sur le fond en noir et blanc (" + r2.toFixed(1) + ":1) : change son L, pas sa teinte.");
    var dh = Math.abs(((ac.h - b.h + 540) % 360) - 180);
    var grad = dh > 120 ? "Dégradé base → accent : couleurs presque opposées (" + Math.round(dh) + "°) → gris au milieu. Ajoute un arrêt à " + hex(hsl2rgb(toward(b.h, ac.h, 0.5) + (dh > 170 ? 60 : 0), Math.max(b.s, ac.s), (b.l + ac.l) / 2)) + " pour passer par le bord de la roue."
      : "Dégradé base → accent sûr (" + Math.round(dh) + "° d'écart) : pas de gris au milieu. Mets-le en diagonale, ajoute du grain.";
    $("#pWarn").innerHTML = ""; (warn.length ? warn : ["Rien à signaler : les rôles sont lisibles."]).concat([grad]).forEach(function (w, i) { var li = document.createElement("li"); li.textContent = w; if (i < warn.length) li.className = "bad"; $("#pWarn").appendChild(li); });
    $("#pGrad").style.background = "linear-gradient(135deg," + hex(b.rgb) + "," + (dh > 120 ? hex(hsl2rgb(toward(b.h, ac.h, 0.5) + (dh > 170 ? 60 : 0), Math.max(b.s, ac.s), (b.l + ac.l) / 2)) + "," : "") + hex(ac.rgb) + ")";
  }
  function setBase(h, s, l) { P.h = wrap(h); P.s = clamp(s, 0, 100); P.l = clamp(l, 0, 100); store("h", P.h); store("s", P.s); store("l", P.l); render(); }
  // ---------- interface
  var sel = $("#pRec"); Object.keys(R).forEach(function (k) { var o = document.createElement("option"); o.value = k; o.textContent = k + ". " + R[k][0]; sel.appendChild(o); });
  sel.value = P.r; sel.addEventListener("change", function () { P.r = sel.value; store("r", P.r); render(); });
  ["h", "s", "l"].forEach(function (k) {
    var r = $("#p" + k), n = $("#p" + k + "n");
    r.addEventListener("input", function () { P[k] = parseFloat(r.value); setBase(P.h, P.s, P.l); });
    n.addEventListener("change", function () { var v = parseFloat(n.value); if (isNaN(v)) return; if (k === "h") v = wrap(v); P[k] = v; setBase(P.h, P.s, P.l); });
  });
  $("#pHex").addEventListener("change", function () { var c = unhex($("#pHex").value); if (!c) { msg("Code hex invalide (ex. #8C30E8).", true); return; } var x = rgb2hsl(c[0], c[1], c[2]); setBase(x[0], x[1], x[2]); });
  $("#pGray").addEventListener("click", function () { GRAY = !GRAY; $("#pGray").setAttribute("aria-pressed", GRAY ? "true" : "false"); render(); });
  $("#pCopy").addEventListener("click", function () { copy(OUT.map(function (c) { return c.role + " " + hex(c.rgb); }).join("\n")); msg("Palette copiée."); });
  function send(fn, extra) {
    if (!cep) { msg("Ouvre le panneau dans After Effects.", true); return; }
    var data = OUT.map(function (c) { return { role: c.role, note: c.note, rgb: c.rgb }; });
    cep.evalScript(fn + "(" + JSON.stringify(JSON.stringify(data)) + (extra !== undefined ? "," + JSON.stringify(extra) : "") + ")", function (r) { var res; try { res = JSON.parse(r); } catch (e) { res = { ok: false, err: String(r) }; } msg(res.ok ? res.msg : res.err, !res.ok); });
  }
  $("#pMake").addEventListener("click", function () { send("IV_palette"); });
  $("#pApply").addEventListener("click", function () { send("IV_paletteApply", $("#pRole").value); });
  // onglets
  function tab(t) { store("tab", t); Array.prototype.forEach.call(document.querySelectorAll("[data-tab]"), function (b) { b.setAttribute("aria-pressed", b.dataset.tab === t ? "true" : "false"); });
    Array.prototype.forEach.call(document.querySelectorAll("[data-pane]"), function (p) { p.hidden = p.dataset.pane !== t; }); }
  Array.prototype.forEach.call(document.querySelectorAll("[data-tab]"), function (b) { b.addEventListener("click", function () { tab(b.dataset.tab); }); });
  tab(load("tab", "looks"));
  render();
})();
