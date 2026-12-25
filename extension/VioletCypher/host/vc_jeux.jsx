// Violet Cypher : effets "gaming" (carte de rang, roue, message de viewer, badge POV, avance rapide).
// Effets, formes et textes natifs d'After Effects uniquement. Charge apres vc_plus.jsx, dont il complete la liste (VCP).
(function () {
    if (!$.global.VCP) return;
    var J = {}, BL = [1, 1, 1], NO = [0.05, 0.04, 0.09], CC = ParagraphJustification.CENTER_JUSTIFY, GG = ParagraphJustification.LEFT_JUSTIFY;
    var RS = "function rs(t,f){return t<=0?0:1-Math.exp(-f*t)*Math.cos(17*t)}";
    var FIN = "*linear(outPoint-time,0,.18,0,1)";

    // ---------------------------------------------------------------- outils
    function tr(L, p) { return L.property("ADBE Transform Group").property("ADBE " + p); }
    function ex(L, p, e) { tr(L, p).expression = e; return L; }
    function pos(L, x, y) { tr(L, "Position").setValue([x, y]); return L; }
    function ech(L, s) { tr(L, "Scale").setValue([s, s]); return L; }
    function op(L, v) { if (typeof v == "string") tr(L, "Opacity").expression = v; else tr(L, "Opacity").setValue(v); return L; }
    function fx(L, m, v) {
        var e = L.property("ADBE Effect Parade").addProperty(m), n = e.propertyIndex, k, p, w;
        for (k in v) {
            p = L.property("ADBE Effect Parade").property(n).property(m + "-" + k); if (!p) continue; w = v[k];
            if (typeof w == "string") { p.expression = w; continue; }
            if (typeof w == "number") { if (p.hasMin && w < p.minValue) w = p.minValue; if (p.hasMax && w > p.maxValue) w = p.maxValue; }
            p.setValue(w);
        }
        return L;
    }
    function dossier() { var N = "Violet Cypher - Gaming", i, q; for (i = 1; i <= app.project.numItems; i++) { q = app.project.item(i); if (q instanceof FolderItem && q.name == N) return q; } return app.project.items.addFolder(N); }
    function comp(S, n, w, h) { var c = app.project.items.addComp("VC " + n, w, h, 1, S.D, S.fps); c.motionBlur = true; c.parentFolder = dossier(); return c; }
    function uniq(c, b) { var n = b, k = 1, f = true, i; while (f) { f = false; for (i = 1; i <= c.numLayers; i++) if (c.layer(i).name == n) { f = true; n = b + " " + (++k); break; } } return n; }
    function cale(S, L, n) { n = n || L.name; L.name = "~"; L.name = uniq(S.c, n); L.startTime = S.t; L.inPoint = S.t; L.outPoint = Math.min(S.c.duration, S.t + S.D); return L; }
    function pose(S, k, n, x, y) { var L = cale(S, S.c.layers.add(k), n); L.motionBlur = true; if (S.u > 1.02) L.collapseTransformation = true; return pos(L, x, y); }
    function aj(S, n) { var L = S.c.layers.addSolid(BL, n, S.W, S.H, 1); L.adjustmentLayer = true; return cale(S, L, n); }
    function plein(S, col, n) { return cale(S, S.c.layers.addSolid(col, n, S.W, S.H, 1), n); }
    function doux(v, d) { return "Math.min(ease(time,inPoint," + "inPoint+" + (d || 0.25) + ",0,1),ease(outPoint-time,0,.2,0,1))*" + v; }
    function ombre(S, L, d) { return fx(L, "ADBE Drop Shadow", { "0002": 150, "0003": 180, "0004": d * S.u, "0005": 0 }); }
    function sh(c, n) { var L = c.layers.addShape(); L.name = n; L.motionBlur = true; return L; }
    function gr(L) { return L.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group").property("ADBE Vectors Group"); }
    function peint(g, f, s, w) {
        if (s) { var k = g.addProperty("ADBE Vector Graphic - Stroke"); k.property("ADBE Vector Stroke Color").setValue(s); k.property("ADBE Vector Stroke Width").setValue(w); k.property("ADBE Vector Stroke Line Join").setValue(2); }
        if (f) g.addProperty("ADBE Vector Graphic - Fill").property("ADBE Vector Fill Color").setValue(f);
    }
    function rond(L, d, f, s, w, x, y) { var g = gr(L), e = g.addProperty("ADBE Vector Shape - Ellipse"); e.property("ADBE Vector Ellipse Size").setValue([d, d]); if (x !== undefined) e.property("ADBE Vector Ellipse Position").setValue([x, y]); peint(g, f, s, w); return g; }
    function rect(L, w, h, r, f, s, k, x, y) { var g = gr(L), q = g.addProperty("ADBE Vector Shape - Rect"); q.property("ADBE Vector Rect Size").setValue([w, h]); q.property("ADBE Vector Rect Roundness").setValue(r); q.property("ADBE Vector Rect Position").setValue([x || 0, y || 0]); peint(g, f, s, k); return g; }
    function trace(L, v, f, s, w, a, b) { var g = gr(L), S = new Shape(); S.vertices = v; if (a) { S.inTangents = a; S.outTangents = b; } S.closed = true; g.addProperty("ADBE Vector Shape - Group").property("ADBE Vector Shape").setValue(S); peint(g, f, s, w); return g; }
    function police(l) { if (app.fonts && app.fonts.getFontsByPostScriptName) for (var i = 0; i < l.length; i++) { var q = app.fonts.getFontsByPostScriptName(l[i]); if (q && q.length) return l[i]; } else return l[0]; return "Arial-BoldMT"; }
    var F_ROND, F_FORT;
    function polices() { F_ROND = police(["LilitaOne", "LilitaOne-Regular", "Montserrat-Black", "Arial-Black"]); F_FORT = police(["Montserrat-BlackItalic", "Montserrat-Black", "Arial-BoldItalicMT"]); }
    // texte a contours : un calque par contour, du plus large au plus fin, puis le texte ; centre sur (x, y)
    function texte(c, s, ft, z, col, con, x, y, max) {
        var l = [], i, r = null, k = 100; con = (con || []).concat([null]);
        for (i = 0; i < con.length; i++) {
            var L = c.layers.addText(s), p = L.property("ADBE Text Properties").property("ADBE Text Document"), t = p.value, o = con[i];
            t.resetCharStyle(); t.font = ft; t.fontSize = z; t.applyFill = true; t.fillColor = o ? o[1] : col; t.applyStroke = !!o;
            if (o) { t.strokeColor = o[1]; t.strokeWidth = o[0]; t.strokeOverFill = false; }
            t.justification = CC; p.setValue(t); L.name = (o ? "Contour " + (i + 1) + " : " : "") + s; L.motionBlur = true; l.push(L);
        }
        r = l[l.length - 1].sourceRectAtTime(0, false); if (max && r.width > max) k = max / r.width * 100;
        for (i = 0; i < l.length; i++) { tr(l[i], "Anchor Point").setValue([r.left + r.width / 2, -z * 0.35]); pos(l[i], x, y); ech(l[i], k); }
        l.w = r.width * k / 100; l.k = k; return l;
    }
    function pop(L, t, s, f) { if (L instanceof Array) { for (var i = 0; i < L.length; i++) pop(L[i], t, s, f); return L; } return ex(L, "Scale", RS + "var s=" + s + "*rs(time-" + t + "," + (f || 9) + ");[s,s]"); }
    function anneau(S, dt, x, y, col, d) {
        var L = sh(S.c, "VC Anneau"), g, T = S.t + dt; L.startTime = T; pos(L, x, y); g = rond(L, 100, null, col, 10);
        g.property(1).property("ADBE Vector Ellipse Size").expression = "var k=1-Math.pow(1-linear(time,inPoint,inPoint+.6,0,1),3);[k*" + d + ",k*" + d + "]";
        g.property(2).property("ADBE Vector Stroke Width").expression = "linear(time,inPoint,inPoint+.6," + 60 * S.u + ",0)";
        L.inPoint = T; L.outPoint = Math.min(S.c.duration, T + 0.65); return L;
    }
    function eclair(S, dt, col) { var L = S.c.layers.addSolid(col, "VC Flash", S.W, S.H, 1), T = S.t + dt; L.startTime = T; L.inPoint = T; L.outPoint = Math.min(S.c.duration, T + 0.3); return op(L, "linear(time,inPoint,inPoint+.27,85,0)"); }
    function clair(c, k) { return [c[0] + (1 - c[0]) * k, c[1] + (1 - c[1]) * k, c[2] + (1 - c[2]) * k]; }
    function sombre(c, k) { return [c[0] * k, c[1] * k, c[2] * k]; }
    function fichier(p) {
        if (!p) return null; var F = new File(p), i, q; if (!F.exists) throw "Image introuvable : " + decodeURI(F.name);
        for (i = 1; i <= app.project.numItems; i++) { q = app.project.item(i); if (q instanceof FootageItem && q.file && q.file.fsName == F.fsName) return q; }
        q = app.project.importFile(new ImportOptions(F)); q.parentFolder = dossier(); return q;
    }
    // image posee a l'interieur d'un cadre w x h (couvre = remplit le cadre)
    function image(c, p, x, y, w, h, n, couvre) { var f = fichier(p); if (!f) return null; var L = c.layers.add(f), a = w / f.width, b = h / f.height; pos(L, x, y); L.k = (couvre ? Math.max(a, b) : Math.min(a, b)) * 100; ech(L, L.k); L.name = n; L.motionBlur = true; return L; }
    function chibi(f) { var F = new File($.global.VC_BIBLIO + "/Assets trash/CHIBIS/" + f); return F.exists ? F.fsName : ""; }
    var TETE = "Pack T\u00eates Chibis/", CORPS = "Pack Chibi Neoxys/";
    function portrait(c, S, img, nom, x, y, d, col, t) {   // pastille : dessin detoure entier, photo recadree en rond, sinon l'initiale
        var q = sh(c, "Cadre photo"), L, m, i; pos(q, x, y); rond(q, d, clair(col, 0.6), NO, d * 0.05); pop(q, t, 100);
        if (!img) { L = texte(c, String(nom || "?").charAt(0).toUpperCase(), F_ROND, d * 0.6, BL, [[d * 0.08, NO]], x, y); pop(L, t + 0.06, 100); return; }
        var det = /\.(png|psd|gif|webp|tiff?)$/i.test(img); L = image(c, img, x, y, d * 0.93, d * 0.93, "Photo", !det); pop(L, t + 0.06, L.k);
        if (!det) { m = sh(c, "Decoupe photo"); pos(m, x, y); rond(m, d * 0.95, BL); pop(m, t, 100); L.trackMatteType = TrackMatteType.ALPHA; }
    }
    // personnage : dessin detoure tel quel ; une photo rectangulaire passe dans une pastille
    function perso(S, img, w, h, n, col) {
        if (/\.(png|psd|gif|webp|tiff?)$/i.test(img)) return image(S.c, img, 0, 0, w, h, n);
        var b = comp(S, "Photo", 640, 640), L; portrait(b, S, img, n, 320, 320, 560, col, 0); L = S.c.layers.add(b); L.name = n; L.motionBlur = true; L.k = Math.min(w, h) * 0.78 / 640 * 100; ech(L, L.k); return L;
    }
    function fond(S, b, nb, o, secousse) {
        var a = aj(S, "VC Fond"); if (nb) fx(a, "ADBE Tint", { "0003": doux(100) }); fx(a, "ADBE Gaussian Blur 2", { "0001": doux(b * S.u, 0.3), "0003": 1 });
        if (secousse) fx(a, "ADBE Geometry2", { "0011": 1, "0003": 104, "0002": "var t=time-inPoint-" + secousse + ";t<0?value:value+[Math.sin(t*70),Math.cos(t*58)]*" + 26 * S.u + "*Math.exp(-9*t)" });
        op(plein(S, NO, "VC Voile"), doux(o)); return a;
    }
    function ask(id, t, f) { return $.global.VC_ASK("j_" + id, t, f); }
    function n0(v, d, a, b) { v = parseFloat(v); if (isNaN(v)) v = d; return Math.max(a, Math.min(b, v)); }

    // ---------------------------------------------------------------- 1. carte de rang
    J.v2_j_rang = function (o) {
        var Q = ask("rang", "Carte de rang", [{ k: "nom", l: "Nom", t: "text", d: "MAX TURBO" }, { k: "place", l: "Place", t: "num", d: 8 }, { k: "img", l: "Photo ou personnage", t: "file", d: chibi(TETE + "4.png") },
            { k: "score", l: "Score final", t: "num", d: 9.55 }, { k: "dep", l: "Score de d\u00e9part", t: "num", d: 22.65 }, { k: "unite", l: "Unit\u00e9", t: "text", d: "pts" }, { k: "col", l: "Couleur", t: "color", d: [0.52, 0.2, 0.95] },
            { k: "dur", l: "Dur\u00e9e (s)", t: "num", d: 4 }, { k: "nb", l: "Fond en noir et blanc", t: "check", d: true }]);
        var S = o(n0(Q.dur, 4, 2.5, 60)), c = S.c, V = Q.col, F = sombre(V, 0.35), u = S.H > S.W ? S.W / 1500 : S.u, i, pl = Math.max(1, Math.round(n0(Q.place, 1, 1, 9999))), X = S.W / 2, Y = S.H / 2; S.u = u;
        var R = comp(S, "Rang", 1100, 620), con = [[74, F], [46, BL]], a = texte(R, String(pl), F_ROND, 430, V, con, 0, 330, 640), e = texte(R, pl == 1 ? "er" : "e", F_ROND, 210, V, con, 0, 235), tot = a.w + e.w + 30;
        for (i = 0; i < 3; i++) { pos(a[i], 550 - tot / 2 + a.w / 2, 330); pos(e[i], 550 + tot / 2 - e.w / 2, 235); }
        for (i = 2; i >= 0; i--) a[i].moveAfter(e[0]); a[1].moveBefore(a[0]); a[2].moveBefore(a[1]);
        var K = comp(S, "Carte de rang", 1300, 820), s = sh(K, "Carte"), v = [[-440, -330], [440, -330], [560, -220], [575, 210], [440, 330], [-440, 330], [-575, 210], [-560, -220]],
            ti = [[-150, 18], [-150, -18], [-10, -70], [10, -130], [150, -18], [150, 18], [10, 70], [-10, 130]], to = [[150, -18], [60, 8], [12, 130], [-8, 70], [-150, 18], [-60, -8], [-12, -130], [8, -70]];
        pos(s, 650, 410); trace(s, v, BL, NO, 34, ti, to);
        var d = sh(K, "Damier"), q = gr(d), x, y, z; pos(d, 650, 410);
        for (y = 0; y < 13; y++) for (x = 0; x < 11; x++) { z = q.addProperty("ADBE Vector Shape - Rect"); z.property("ADBE Vector Rect Size").setValue([58, 58]); z.property("ADBE Vector Rect Position").setValue([-580 + x * 116 + (y % 2) * 58, -340 + y * 58]); }
        peint(q, clair(sombre(V, 0.6), 0.84));
        var b = sh(K, "Bandeau"); pos(b, 650, 410); rect(b, 1300, 10, 0, NO, null, 0, 0, -168); rect(b, 1300, 190, 0, V, null, 0, 0, -265);
        var ma = [d, b], m; for (i = 0; i < 2; i++) { m = sh(K, "Decoupe " + (i + 1)); pos(m, 650, 410); trace(m, v, BL, null, 0, ti, to); m.moveBefore(ma[i]); ma[i].trackMatteType = TrackMatteType.ALPHA; }
        var bd = sh(K, "Bordure"); pos(bd, 650, 410); trace(bd, v, null, NO, 34, ti, to);
        texte(K, Q.nom || "?", F_FORT, 104, BL, [[26, NO]], 650, 145, 940);
        portrait(K, S, Q.img, Q.nom, 345, 495, 360, V, 0.28);
        var r = K.layers.add(R); r.name = "Rang"; r.motionBlur = true; pos(r, 860, 430); pop(r, 0.42, 72);
        var S1 = n0(Q.score, 0, -1e9, 1e9), S0 = n0(Q.dep, 0, -1e9, 1e9), dec = (String(S1).split(".")[1] || "").length, un = Q.unite ? " " + Q.unite : "", pt = texte(K, S1.toFixed(dec).replace(".", ",") + un, F_FORT, 98, BL, [[26, NO]], 860, 660, 560);
        for (i = 0; i < 2; i++) { pt[i].name = (i ? "" : "Contour ") + "Score"; pt[i].property("ADBE Text Properties").property("ADBE Text Document").expression = "var k=1-Math.pow(1-linear(time,.55,1.55,0,1),3);(" + S0 + "+(" + (S1 - S0) + ")*k).toFixed(" + dec + ").replace('.',',')+" + S.g(un); op(pt[i], "time<.5?0:100"); }
        // dans ta compo : le rang claque, puis la carte s'ouvre une seconde apres
        fond(S, 18, Q.nb, 45, 0.13);
        var h = pose(S, R, "VC Rang geant", X, Y); h.outPoint = Math.min(c.duration, S.t + 1); ombre(S, h, 22); ex(h, "Rotate Z", "-4+3*linear(time,inPoint,inPoint+1,0,1)");
        ex(h, "Scale", "var t=time-inPoint,s=" + u * 100 + "*(t<.13?linear(t,0,.13,4.2,.92):1-.08*Math.exp(-14*(t-.13))*Math.cos(30*(t-.13)));[s,s]");
        S.t += 1; S.D -= 1; var k = pose(S, K, "VC Carte de rang", X, Y); ombre(S, k, 20);
        ex(k, "Scale", "var t=time-inPoint,a=1-Math.exp(-10*t)*Math.cos(15*t),b=1-Math.exp(-7*t)*Math.cos(13*t);[" + 112 * u + "*a," + 112 * u + "*b]" + FIN); ex(k, "Rotate Z", "1.4*Math.sin((time-inPoint)*1.7)-1");
        anneau(S, 0, X, Y, clair(V, 0.4), 1900 * u); eclair(S, 0, clair(V, 0.75)); return k;
    };

    // ---------------------------------------------------------------- 2. roue de la chance
    J.v2_j_roue = function (o) {
        var Q = ask("roue", "Roue de la chance", [{ k: "choix", l: "Choix (s\u00e9par\u00e9s par /)", t: "text", d: "PI\u00c8CES x2 / GAGE / REJOUE / SANS OBJET / MODE MIROIR / SILENCE / + 1 VIE / TOUT DROIT" }, { k: "gagne", l: "Num\u00e9ro gagnant (0 = hasard)", t: "num", d: 3 }, { k: "tour", l: "Dur\u00e9e du tour (s)", t: "num", d: 2.9 },
            { k: "img", l: "Personnage qui attend", t: "file", d: chibi(CORPS + "47.png") }, { k: "img2", l: "Personnage \u00e0 l'arriv\u00e9e", t: "file", d: chibi(CORPS + "17.png") },
            { k: "c1", l: "Couleur 1", t: "color", d: [1, 0.23, 0.3] }, { k: "c2", l: "Couleur 2", t: "color", d: [1, 0.78, 0.1] }, { k: "c3", l: "Couleur 3", t: "color", d: [0.2, 0.5, 1] }, { k: "c4", l: "Couleur 4", t: "color", d: [0.52, 0.2, 0.95] }, { k: "dur", l: "Dur\u00e9e apr\u00e8s le r\u00e9sultat (s)", t: "num", d: 2 }]);
        var P = String(Q.choix).split("/"), LB = [], i, j, l, L, a, g; for (i = 0; i < P.length; i++) { a = P[i].replace(/^\s+|\s+$/g, ""); if (a) LB.push(a); }
        if (LB.length < 2) throw "Ecris au moins deux choix, separes par /."; LB = LB.slice(0, 16);
        var N = LB.length, T = n0(Q.tour, 2.9, 1, 20), TF = 0.45 + T * 0.9, S = o(TF + n0(Q.dur, 2, 0.8, 30)), c = S.c, seg = 360 / N, RY = 430, C4 = [Q.c1, Q.c2, Q.c3, Q.c4], CO = [];
        var gi = Math.round(n0(Q.gagne, 0, 0, N)); if (!gi) gi = 1 + Math.floor(Math.random() * N); gi = Math.min(N, gi) - 1;
        for (i = 0; i < N; i++) CO.push(C4[i == N - 1 && N % 4 == 1 ? 1 : i % 4]);
        var w = comp(S, "Roue", 1000, 1000), bo = sh(w, "Bord"); pos(bo, 500, 500); rond(bo, RY * 2 + 52, NO);
        var pa = sh(w, "Parts"); pos(pa, 500, 500);
        function part(R, off) { var v = [[0, 0]], q; for (var z = 0; z <= 30; z++) { q = (off - seg / 2 - 90 + z * seg / 30) * Math.PI / 180; v.push([Math.cos(q) * R, Math.sin(q) * R]); } if (N == 2) v.shift(); return v; }
        for (i = 0; i < N; i++) trace(pa, part(RY, i * seg), CO[i], NO, 7);
        var br = sh(w, "Lumiere"); pos(br, 500, 500); rond(br, RY * 2, BL); fx(br, "ADBE Ramp", { "0001": [500, 70], "0002": BL, "0003": [500, 930], "0004": [0, 0, 0], "0005": 1 }); br.blendingMode = BlendingMode.SOFT_LIGHT; op(br, 55);
        var zt = Math.min(54, seg * 1.25);
        for (i = 0; i < N; i++) { l = texte(w, LB[i], F_ROND, zt, BL, [[13, NO]], 500, 500, 265); for (j = 0; j < l.length; j++) { a = tr(l[j], "Anchor Point").value; tr(l[j], "Anchor Point").setValue([a[0] - 262 * 100 / l.k, a[1]]); tr(l[j], "Rotate Z").setValue(i * seg - 90); } }
        var pg = sh(w, "Picots"); pos(pg, 500, 500); for (i = 0; i < N; i++) { a = (i * seg - seg / 2 - 90) * Math.PI / 180; rond(pg, 22, BL, NO, 6, Math.cos(a) * RY, Math.sin(a) * RY); }

        var v9 = S.H > S.W, u = v9 ? S.W / 1130 : S.u, avec = !!(Q.img || Q.img2), SORT = "+" + S.W / 2 + "*ease(outPoint-time,0,.2,1,0)", x = v9 ? S.W / 2 : S.W / 2 - (avec ? 200 * u : 0), y = v9 ? S.H * 0.42 : S.H / 2 + 20 * u, off = seg * 0.16; S.u = u;
        var tot = 360 * Math.max(2, Math.round(T * 1.45)) + (360 - gi * seg) % 360 + off, ROT = "function an(t){var u=clamp((t-.45)/" + T + ",0,1);return (1-Math.pow(1-u,3.2))*" + tot + "}var h=time-inPoint;";
        fond(S, 14, false, 42);
        L = cale(S, sh(c, "VC Ombre roue"), "VC Ombre roue"); pos(L, x + 16 * u, y + 22 * u); rond(L, 960 * u, [0, 0, 0]); op(L, 45); ex(L, "Scale", RS + "var s=100*rs(time-inPoint,9)" + FIN + ";[s,s]");
        var q = pose(S, w, "VC Roue", x, y); ex(q, "Scale", RS + "var s=" + 98 * u + "*rs(time-inPoint,9)" + FIN + ";[s,s]"); ex(q, "Rotate Z", ROT + "an(h)");
        var FX2 = RS + "var s=" + 100 * u + "*rs(time-inPoint-.1,9)" + FIN + ";[s,s]";
        L = cale(S, sh(c, "VC Part gagnante"), "VC Part gagnante"); pos(L, x, y); trace(L, part(RY * 0.98, off), BL); ech(L, 98 * u); L.blendingMode = BlendingMode.ADD; op(L, "var t=time-inPoint-" + TF + ";t<0||t>.9||Math.floor(t*10)%2?0:60");
        L = cale(S, sh(c, "VC Centre"), "VC Centre"); pos(L, x, y); rond(L, 70, Q.c2); rond(L, 128, BL, NO, 14); ex(L, "Scale", FX2);
        L = cale(S, sh(c, "VC Fleche"), "VC Fleche"); pos(L, x, y - (RY + 46) * u); trace(L, [[-46, -34], [46, -34], [0, 72]], Q.c1, NO, 14); ex(L, "Scale", FX2);
        ex(L, "Rotate Z", ROT + "var r=an(h),sp=(r-an(h-.02))/.02,f=(r+" + seg / 2 + ")%" + seg + ";-Math.min(1,sp/50)*30*Math.max(0,1-f/" + seg * 0.45 + ")");
        var px = v9 ? S.W * 0.72 : x + 740 * u, py = S.H - 320 * u, A;
        if (Q.img) { A = pos(perso(S, Q.img, 900 * u, 1026 * u, "VC Personnage attend", Q.c4), px, py); cale(S, A); if (Q.img2) A.outPoint = Math.min(c.duration, S.t + TF); ex(A, "Position", "var t=time-inPoint-.1;value+[t<0?" + S.W / 2 + ":" + S.W / 2 + "*Math.exp(-9*t)*Math.cos(9*t)" + (Q.img2 ? "" : SORT) + ",12*Math.sin(time*2.4)]"); ombre(S, A, 14); }
        if (Q.img2) { A = pos(perso(S, Q.img2, 900 * u, 1026 * u, "VC Personnage gagne", Q.c4), px, py); A.name = uniq(c, A.name); A.startTime = S.t + TF; A.inPoint = S.t + TF; A.outPoint = Math.min(c.duration, S.t + S.D); ex(A, "Position", "var t=time-inPoint;value+[0" + SORT + "," + -90 * u + "*Math.abs(Math.sin(t*9))*Math.exp(-3*t)]"); ombre(S, A, 14); }
        var t0 = S.t, D0 = S.D; S.t += TF; S.D = D0 - TF;
        if (S.t < c.duration - 0.1) {
            var bb = comp(S, "Resultat", 1400, 300), z = sh(bb, "Bandeau"); pos(z, 700, 150); trace(z, [[-560, -82], [600, -100], [560, 92], [-600, 84]], CO[gi], NO, 18); texte(bb, LB[gi] + " !", F_ROND, 150, BL, [[30, NO]], 700, 150, 1000);
            A = pose(S, bb, "VC Resultat", x + (v9 ? 0 : 30 * u), y + 300 * u); tr(A, "Rotate Z").setValue(-3); ombre(S, A, 16); ex(A, "Scale", RS + "var s=" + 92 * u + "*rs(time-inPoint-.04,9)" + FIN + ";[s,s]");
            anneau(S, 0, x, y, Q.c2, 2100 * u); eclair(S, 0, clair(Q.c2, 0.75));
        }
        return q;
    };

    // ---------------------------------------------------------------- 3. message de viewer (*mot* = mot en couleur)
    J.v2_j_viewer = function (o) {
        var Q = ask("viewer", "Message de viewer", [{ k: "pseudo", l: "Pseudo", t: "text", d: "KEVIN_DU_74" }, { k: "msg", l: "Message (*mot* = en couleur)", t: "text", d: "T'AS OUBLI\u00c9 LE *FREIN* ?!" }, { k: "img", l: "Personnage", t: "file", d: chibi(CORPS + "50.png") },
            { k: "col", l: "Couleur", t: "color", d: [0.52, 0.2, 0.95] }, { k: "mot", l: "Couleur du mot", t: "color", d: [1, 0.78, 0.1] }, { k: "dur", l: "Dur\u00e9e (s)", t: "num", d: 4 }]);
        var S = o(n0(Q.dur, 4, 1.5, 60)), c = S.c, V = Q.col, mots = String(Q.msg || "...").replace(/^\s+|\s+$/g, "").split(/\s+/), i, j, l, W = [], z = mots.length > 14 ? 54 : 70, max = 990, li = [[]], x = 0, u;
        var b = comp(S, "Message", 1500, 1000), bx = sh(b, "Boite"), lu = sh(b, "Degrade"), en = false;
        for (i = 0; i < mots.length; i++) {
            var m = mots[i], hl = en || /^\*/.test(m); if (/^\*/.test(m)) en = true; if (/\*[^\w]*$/.test(m)) en = false; m = m.replace(/\*/g, ""); if (!m) continue;
            l = texte(b, m, F_FORT, z, hl ? Q.mot : BL, [[18, NO]], 0, 0, max); if (x && x + l.w > max) { li.push([]); x = 0; } li[li.length - 1].push([l, x]); x += l.w + z * 0.36; W.push(l);
        }
        var lh = z * 1.3, hb = li.length * lh + 120, y0 = 500 - hb / 2 + 74 + lh / 2, n = 0;
        pos(bx, 750, 500); rect(bx, 1080, hb, 46, [0.07, 0.05, 0.12], V, 10); pos(lu, 750, 500); rect(lu, 1070, hb - 10, 42, V); fx(lu, "ADBE Ramp", { "0001": [750, 500 - hb / 2], "0002": [0.03, 0.02, 0.06], "0003": [750, 500 + hb * 0.72], "0004": V, "0005": 1 }); op(lu, 70);
        ex(bx, "Scale", "var t=time-.12,k=t<0?0:1-Math.exp(-11*t)*Math.cos(14*t);[100*k,t<0?0:Math.min(100,100*k+10)]"); ex(lu, "Scale", 'thisComp.layer("Boite").transform.scale');
        var pas = Math.min(0.13, (S.D - 1) / Math.max(1, W.length));
        for (i = 0; i < li.length; i++) for (j = 0; j < li[i].length; j++) { l = li[i][j][0]; for (var q = 0; q < l.length; q++) pos(l[q], 262 + li[i][j][1] + l.w / 2, y0 + i * lh); pop(l, 0.45 + n * pas, l.k, 12); n++; }
        var ps = comp(S, "Pseudo", 1200, 240), t = texte(ps, Q.pseudo || "?", F_ROND, 140, V, [[48, NO], [26, BL]], 600, 120, 1000), p = b.layers.add(ps); p.name = "Pseudo"; p.motionBlur = true; tr(p, "Anchor Point").setValue([600 - t.w / 2, 120]); pos(p, 215, 500 - hb / 2 - 15); tr(p, "Rotate Z").setValue(-3); pop(p, 0.02, 88, 17);
        var v9 = S.H > S.W; u = v9 ? S.W / 1330 : S.u; S.u = u; var X = Q.img && !v9 ? S.W / 2 - 190 * u : S.W / 2, Y = S.H - (hb / 2 + (v9 ? 420 : 105)) * u;
        var g = plein(S, NO, "VC Ombre du bas"), mk = g.property("ADBE Mask Parade").addProperty("ADBE Mask Atom"), s = new Shape(), yy = Y - (hb / 2 + 60) * u; s.vertices = [[-S.W * 0.1, yy], [S.W * 1.1, yy], [S.W * 1.1, S.H * 1.3], [-S.W * 0.1, S.H * 1.3]]; s.closed = true;
        mk.property("ADBE Mask Shape").setValue(s); mk.property("ADBE Mask Feather").setValue([420 * u, 420 * u]); op(g, doux(75));
        if (Q.img) { var A = pos(perso(S, Q.img, 900 * u, (v9 ? 760 : 994) * u, "VC Personnage", V), v9 ? S.W * 0.74 : S.W - 340 * u, v9 ? Y - (hb / 2 + 400) * u : S.H - 320 * u); cale(S, A); ex(A, "Position", "var t=time-inPoint-.05,e=outPoint-time;value+[(t<0?1:Math.exp(-9*t)*Math.cos(9*t))*" + S.W / 2 + "+" + S.W / 2 + "*ease(e,0,.22,1,0),10*Math.sin(time*2.6)]"); ombre(S, A, 14); }
        anneau(S, 0.05, X, Y, clair(V, 0.4), 1500 * u);
        var k = pose(S, b, "VC Message", X, Y); ex(k, "Rotate Z", "1.2*Math.sin(time*2.1)-1"); ex(k, "Position", "value+[0," + 8 * u + "*Math.sin(time*2.6+1)]"); ex(k, "Scale", "var s=" + 105 * u + FIN + ";[s,s]"); ombre(S, k, 16); return k;
    };

    // ---------------------------------------------------------------- 6. badge POV
    J.v2_j_pov = function (o) {
        var Q = ask("pov", "Badge POV", [{ k: "nom", l: "Pseudo", t: "text", d: "MAX TURBO" }, { k: "img", l: "T\u00eate", t: "file", d: chibi(TETE + "4.png") }, { k: "mot", l: "Petit titre", t: "text", d: "POV" }, { k: "col", l: "Couleur", t: "color", d: [0.2, 0.5, 1] },
            { k: "coin", l: "Coin", t: "select", o: ["Haut droite", "Haut gauche", "Bas droite", "Bas gauche"], d: 0 }, { k: "taille", l: "Taille (%)", t: "num", d: 100 }, { k: "dur", l: "Dur\u00e9e (s, 0 = jusqu'\u00e0 la fin)", t: "num", d: 0 }]);
        var S = o(n0(Q.dur, 0, 0, 36000)), b = comp(S, "Badge POV", 700, 560), V = Q.col, L = null;
        if (Q.img) { L = image(b, Q.img, 350, 165, 362, 312, "Tete"); ex(L, "Rotate Z", "4*Math.sin(time*3)"); }
        texte(b, Q.mot || "POV", F_ROND, 190, V, [[62, NO], [34, BL]], 350, L ? 373 : 240, 600); texte(b, Q.nom || "?", F_ROND, 92, BL, [[36, NO], [20, V]], 350, L ? 498 : 365, 620);
        var u = (S.H > S.W ? S.W / 1300 : S.u) * n0(Q.taille, 100, 10, 400) / 100, g = Q.coin % 2, bas = Q.coin > 1; S.u = u;
        var k = pose(S, b, "VC Badge POV", g ? 230 * u : S.W - 230 * u, bas ? S.H - 205 * u : 205 * u), d = (g ? -1 : 1) * 700 * u;
        ech(k, 66 * u); ombre(S, k, 12); ex(k, "Position", "var t=time-inPoint,e=outPoint-time;value+[" + d + "*(Math.exp(-11*t)*Math.cos(12*t)+(outPoint<thisComp.duration-.01?ease(e,0,.2,1,0):0)),0]"); ex(k, "Rotate Z", "var t=time-inPoint;16*Math.exp(-6*t)*Math.cos(15*t)"); return k;
    };

    // ---------------------------------------------------------------- 9. avance rapide
    J.v2_j_avance = function (o) {
        var Q = ask("avance", "Avance rapide", [{ k: "vit", l: "Vitesse (x)", t: "num", d: 3 }, { k: "dur", l: "Dur\u00e9e \u00e0 l'\u00e9cran (s)", t: "num", d: 2 }, { k: "nb", l: "Noir et blanc", t: "check", d: true }, { k: "tv", l: "Lignes de vieille cassette", t: "check", d: true }, { k: "ic", l: "Ic\u00f4ne et vitesse", t: "check", d: true }, { k: "col", l: "Couleur de l'ic\u00f4ne", t: "color", d: BL }]);
        var v = n0(Q.vit, 3, 1.1, 50), d = n0(Q.dur, 2, 0.3, 120), S = o(d), c = S.c, L = S.sel[0], u = S.u, i, s;
        if (!L) throw "Selectionne la video a accelerer, puis place la tete de lecture au debut du passage.";
        if (!L.canSetTimeRemapEnabled) throw "Ce calque ne peut pas etre accelere : choisis une video ou une pre-composition.";
        if (L.timeRemapEnabled || L.stretch != 100) throw "Cette video a deja une vitesse modifiee : pre-compose-la d'abord (Ctrl+Maj+C).";
        if (S.t < L.inPoint || S.t >= L.outPoint) throw "Place la tete de lecture sur la video selectionnee.";
        var f = c.frameDuration, st = L.startTime, src = L.source.duration, v0 = S.t - st, fin = L.outPoint - st, D = Math.min(S.D, (fin - v0) / v);
        if (D < 0.2) throw "Il reste trop peu de video apres la tete de lecture pour cette vitesse.";
        S.D = D; var v1 = v0 + D * v, inp = L.inPoint, T = S.t + D;
        L.timeRemapEnabled = true; var R = L.property("ADBE Time Remapping"); R.setValueAtTime(S.t, v0); R.setValueAtTime(T, v1); while (R.numKeys > 1 && R.keyTime(R.numKeys) > T + f / 2) R.removeKey(R.numKeys);
        if (src - v1 > f * 2) R.setValueAtTime(T + src - f - v1, src - f); for (i = 1; i <= R.numKeys; i++) R.setInterpolationTypeAtKey(i, KeyframeInterpolationType.LINEAR);
        L.inPoint = inp; L.outPoint = Math.min(c.duration, T + Math.max(0, fin - v1)); if (L.outPoint < T) L.outPoint = T; try { L.frameBlendingType = FrameBlendingType.FRAME_MIX; } catch (e) {} c.frameBlending = true;
        var a = aj(S, "VC Avance rapide"); if (Q.nb) fx(a, "ADBE Tint", { "0003": 100 }); if (Q.nb) fx(a, "ADBE Brightness & Contrast 2", { "0001": -30, "0002": 45 }); a.moveBefore(L); var haut = a;
        if (Q.tv) {
            fx(a, "ADBE Noise", { "0001": 14, "0002": 0 }); fx(a, "ADBE Wave Warp", { "0001": 8, "0002": "(6+22*Math.max(0,noise(time*9)))*" + u, "0003": 260 * u, "0004": 0, "0005": 3, "0006": 2 });
            s = plein(S, [0, 0, 0], "VC Lignes TV"); fx(s, "ADBE Venetian Blinds", { "0001": 50, "0002": 90, "0003": Math.max(3, Math.round(6 * u)) }); op(s, 28); s.moveBefore(haut); haut = s;
            for (i = 0; i < 2; i++) { s = cale(S, sh(c, "VC Bande lecture"), "VC Bande lecture"); rect(s, S.W + 200, (i ? 10 : 46) * u, 0, BL); pos(s, S.W / 2, 0); fx(s, "ADBE Gaussian Blur 2", { "0001": (i ? 4 : 26) * u }); fx(s, "ADBE Turbulent Displace", { "0002": 22, "0003": 60 * u, "0006": "time*900" }); op(s, i ? 45 : 26); ex(s, "Position", "var p=(time*" + (i ? 1.7 : 1.15) + "+" + i * 0.4 + ")%1;[value[0]," + S.H + "*(1-p)*1.1-50]"); s.moveBefore(haut); haut = s; }
        }
        if (Q.ic) {
            var k = comp(S, "Icone avance rapide", 900, 300), t = sh(k, "Triangles"), g, G; pos(t, 130, 150);
            for (i = 0; i < 2; i++) { g = trace(t, [[-62, -88], [78, 0], [-62, 88]], Q.col, NO, 20); G = g.propertyGroup(1).property("ADBE Vector Transform Group"); G.property("ADBE Vector Position").setValue([i * 140, 0]); G.property("ADBE Vector Group Opacity").expression = "55+45*Math.cos((time*3-" + i * 0.28 + ")*2*Math.PI)"; }
            texte(k, "x" + String(Math.round(v * 10) / 10).replace(".", ","), F_FORT, 170, Q.col, [[34, NO]], 560, 150, 330);
            s = pose(S, k, "VC Icone avance rapide", S.W - 330 * u, 170 * u); tr(s, "Anchor Point").setValue([350, 150]); ex(s, "Scale", "var t=time-inPoint,s=" + 78 * u + "*(1-Math.exp(-10*t)*Math.cos(17*t));[s,s]");
        }
        eclair(S, 0, BL); if (T < c.duration - f) eclair(S, D, BL); return L;
    };

    // ---------------------------------------------------------------- scenes : fond a carreaux, fondu noir, coffre mystere
    var RACINE = ""; try { RACINE = new File($.fileName).parent.parent.fsName.replace(/\\/g, "/"); } catch (e0) {}
    // damier vectoriel : deux carres repetes en largeur puis en hauteur ; les "trous" laissent voir le fond
    function damier(c, n, col, t, W, H) {
        var L = sh(c, n), g = gr(L), i, r, k, q, nx = Math.ceil(W * 1.5 / (2 * t)) + 2, ny = Math.ceil(H * 1.9 / (2 * t)) + 2;
        for (i = 0; i < 2; i++) { q = g.addProperty("ADBE Vector Shape - Rect"); q.property("ADBE Vector Rect Size").setValue([t, t]); q.property("ADBE Vector Rect Position").setValue([i * t, i * t]); }
        peint(g, col);
        for (k = 0; k < 2; k++) {
            r = g.addProperty("ADBE Vector Filter - Repeater"); r.property("ADBE Vector Repeater Copies").setValue(k ? ny : nx); r.property("ADBE Vector Repeater Offset").setValue(-Math.floor((k ? ny : nx) / 2));
            r.property("ADBE Vector Repeater Transform").property("ADBE Vector Repeater Position").setValue(k ? [0, 2 * t] : [2 * t, 0]);
        }
        return pos(L, W / 2, H / 2);
    }
    // le damier glisse d'une periode puis reprend : la boucle ne se voit pas
    function glisse(L, t, v, incl) {
        tr(L, "Rotate Z").setValue(incl); var a = incl * Math.PI / 180;
        return ex(L, "Position", "var d=(time*" + v + ")%" + 2 * t + ";value+[" + Math.cos(a).toFixed(5) + "*d," + Math.sin(a).toFixed(5) + "*d]");
    }
    // lumiere ou ombre a bords doux : aplat de la taille de la compo, masque a contour progressif (fh, fv = largeur du degrade)
    function lueur(c, n, v, ti, to, col, fh, fv, o) {
        var L = c.layers.addSolid(col, n, c.width, c.height, 1), m = L.property("ADBE Mask Parade").addProperty("ADBE Mask Atom"), S = new Shape(); S.vertices = v; if (ti) { S.inTangents = ti; S.outTangents = to; } S.closed = true;
        m.property("ADBE Mask Shape").setValue(S); m.property("ADBE Mask Feather").setValue([fh, fv]); if (o !== undefined) op(L, o); return L;
    }
    function ovale(c, n, w, h, x, y, col, fh, fv, o) {
        var a = w / 2, b = h / 2, k = 0.5523; return lueur(c, n, [[x, y - b], [x + a, y], [x, y + b], [x - a, y]], [[-a * k, 0], [0, -b * k], [a * k, 0], [0, b * k]], [[a * k, 0], [0, b * k], [-a * k, 0], [0, -b * k]], col, fh, fv, o);
    }
    function cache(c, L, m) { m.name = "Decoupe " + L.name; m.moveBefore(L); L.trackMatteType = TrackMatteType.ALPHA; return L; }

    J.v2_j_damier = function (o) {
        var Q = ask("damier", "Fond \u00e0 carreaux", [{ k: "c1", l: "Fond", t: "color", d: [0.02, 0.025, 0.045] }, { k: "c2", l: "Carreaux", t: "color", d: [0.1, 0.12, 0.17] }, { k: "taille", l: "Taille des carreaux (px)", t: "num", d: 130 },
            { k: "incl", l: "Inclinaison (\u00b0)", t: "num", d: -7 }, { k: "vit", l: "Vitesse (px/s, 0 = fixe)", t: "num", d: 14 }, { k: "bords", l: "Fondu vers les bords", t: "check", d: true }, { k: "dur", l: "Dur\u00e9e (s, 0 = jusqu'\u00e0 la fin)", t: "num", d: 0 }]);
        var S = o(n0(Q.dur, 0, 0, 36000)), t = n0(Q.taille, 130, 10, 2000) * S.u, b = comp(S, "Fond a carreaux", S.W, S.H), L; b.layers.addSolid(Q.c1, "Fond", S.W, S.H, 1);
        L = damier(b, "Carreaux", Q.c2, t, S.W, S.H); glisse(L, t, n0(Q.vit, 14, -4000, 4000) * S.u, n0(Q.incl, -7, -90, 90));
        if (Q.bords) cache(b, L, ovale(b, "Fondu", S.W * 0.86, S.H * 0.8, S.W / 2, S.H / 2, BL, S.W * 0.42, S.H * 0.55));
        var k = pose(S, b, "VC Fond a carreaux", S.W / 2, S.H / 2); if (S.sel.length) k.moveAfter(S.sel[S.sel.length - 1]); else k.moveToEnd(); return k;
    };

    J.v2_j_noir = function (o) {
        var Q = ask("noir", "Fondu au noir", [{ k: "quoi", l: "Fondu", t: "select", o: ["Ouverture + fermeture", "Ouverture", "Fermeture"], d: 0 }, { k: "sur", l: "Sur", t: "select", o: ["Toute la composition", "Calque s\u00e9lectionn\u00e9"], d: 0 },
            { k: "a", l: "Ouverture (s)", t: "num", d: 0.6 }, { k: "b", l: "Fermeture (s)", t: "num", d: 0.8 }, { k: "col", l: "Couleur", t: "color", d: [0, 0, 0] }]);
        var S = o(0), c = S.c, f = c.frameDuration, X = Q.sur == 1 ? S.sel[0] : null; if (Q.sur == 1 && !X) throw "Selectionne le calque a fondre au noir.";
        var a = X ? Math.max(0, X.inPoint) : 0, b = X ? Math.min(c.duration, X.outPoint) : c.duration, D = b - a, x = Math.min(n0(Q.a, 0.6, f, 60), D / 2), y = Math.min(n0(Q.b, 0.8, f, 60), D / 2);
        var L = c.layers.addSolid(Q.col, uniq(c, "VC Fondu au noir"), S.W, S.H, 1), O = tr(L, "Opacity"), i, e = [new KeyframeEase(0, 40)]; L.startTime = a; L.inPoint = a; L.outPoint = b;
        if (Q.quoi != 2) { O.setValueAtTime(a, 100); O.setValueAtTime(a + x, 0); }
        if (Q.quoi != 1) { O.setValueAtTime(b - y, 0); O.setValueAtTime(b - f, 100); }   // la derniere image est deja noire
        for (i = 1; i <= O.numKeys; i++) O.setTemporalEaseAtKey(i, e, e);
        if (X) L.moveBefore(X); else L.moveToBeginning(); return L;
    };

    J.v2_j_coffre = function (o) {
        var perso1 = new File($.global.VC_BIBLIO + "/Assets effets/Coffre/coffre.png"), Q = ask("coffre", "Coffre myst\u00e8re", [{ k: "img", l: "Image du coffre (d\u00e9tour\u00e9e)", t: "file", d: perso1.exists ? perso1.fsName : RACINE + "/img/scenes/coffre.png" },
            { k: "mot", l: "Signe sur le coffre", t: "text", d: "?" }, { k: "quand", l: "Le signe appara\u00eet \u00e0 (s)", t: "num", d: 3 }, { k: "reste", l: "Il reste (s)", t: "num", d: 2 }, { k: "carreaux", l: "Fond \u00e0 carreaux", t: "check", d: true },
            { k: "lum", l: "Couleur de la lumi\u00e8re", t: "color", d: [0.62, 0.71, 0.83] }, { k: "zoom", l: "Zoom lent (%)", t: "num", d: 14 }, { k: "dur", l: "Dur\u00e9e (s)", t: "num", d: 8 }]);
        if (!Q.img) throw "Choisis l'image du coffre.";
        var S = o(n0(Q.dur, 8, 2, 120)), W = S.W, H = S.H, V9 = H > W, u = V9 ? W / 1080 : S.u, b = comp(S, "Coffre mystere", W, H), X = W / 2, cw = V9 ? W * 0.8 : W * 0.41, Y = H * 0.54, C = Q.lum, L, i, r;
        b.layers.addSolid(sombre(C, 0.012), "Mur", W, H, 1);
        var solY = Y + cw * 0.24;   // ligne du sol, provisoire tant que l'image n'est pas mesuree
        if (Q.carreaux) {
            L = damier(b, "Carreaux", sombre(C, 0.13), 105 * u, W, H); glisse(L, 105 * u, 7 * u, 7); r = ovale(b, "Mur eclaire", cw * 2.2, cw * 0.44, X, Y + cw * 0.03, BL, cw * 1.1, cw * 0.36, 85); cache(b, L, r);
            fx(r, "ADBE Linear Wipe", { "0001": (1 - (solY - 14 * u) / H) * 100, "0002": 0, "0003": 46 * u });
        }
        L = lueur(b, "Faisceau", [[X - cw * 0.09, -H * 0.3], [X + cw * 0.09, -H * 0.3], [X + cw * 0.27, Y], [X - cw * 0.27, Y]], null, null, C, cw * 0.3, 0); fx(L, "ADBE Linear Wipe", { "0001": 62, "0002": 0, "0003": H * 0.6 }); L.blendingMode = BlendingMode.ADD; op(L, "50+4*Math.sin(time*2.1)");
        L = image(b, Q.img, X, Y, cw, cw, "Coffre"); var ch = L.source.height * L.k / 100, bas = Y + ch / 2;
        var sol = ovale(b, "Lumiere au sol", cw * 1.15, cw * 0.1, X, bas + cw * 0.05, C, cw * 0.95, cw * 0.17, 82), om = ovale(b, "Ombre du coffre", cw * 1.0, cw * 0.035, X, bas, [0, 0, 0], cw * 0.09, cw * 0.05, 96); om.moveAfter(L); sol.moveAfter(om);
        for (i = 0; i < 26; i++) {   // poussiere dans le faisceau
            r = sh(b, "Poussiere " + (i + 1)); rond(r, (1.6 + (i % 3) * 0.9) * u, clair(C, 0.6)); r.motionBlur = false;
            ex(r, "Position", "seedRandom(" + (i + 7) + ",true);var h=" + (Y - ch / 2) + ",y=(random(h)+time*" + (9 + i % 7) * u + ")%h;[" + X + "+(random(-1,1)*(" + cw * 0.17 + "+y*" + (cw * 0.15 / Y).toFixed(4) + "))+" + 12 * u + "*Math.sin(time*.7+index),y]"); op(r, "seedRandom(index,true);random(15,70)*(.6+.4*Math.sin(time*1.7+index*2))");
        }
        var mot = String(Q.mot || "").replace(/^\s+|\s+$/g, ""), T0 = n0(Q.quand, 3, 0.8, S.D), T1 = T0 + n0(Q.reste, 2, 0.3, 60), VU = "Math.min(ease(time," + T0 + "," + (T0 + 0.35) + ",0,1),ease(time," + (T1 - 0.35) + "," + T1 + ",1,0))";
        if (mot) {   // la salle s'assombrit, une lueur nait sur le coffre, le signe se decoupe en noir
            r = b.layers.addSolid([0, 0, 0], "Penombre du decor", W, H, 1); op(r, "72*" + VU); r.moveBefore(sol); op(b.layers.addSolid([0, 0, 0], "Penombre", W, H, 1), "30*" + VU);
            L = ovale(b, "Lueur du signe", cw * 0.3, ch * 0.62, X, Y + ch * 0.2, [0.72, 0.64, 0.54], cw * 0.36, ch * 0.72); L.blendingMode = BlendingMode.ADD; op(L, "(68+5*Math.sin(time*3.1)+2*Math.sin(time*7.3))*" + VU);
            L = texte(b, mot, police(["Montserrat-Black", "Arial-Black"]), ch * 0.5, [0.01, 0.01, 0.012], null, X, Y + ch * 0.2, cw * 0.17)[0]; L.name = "Signe"; op(L, "100*" + VU); ex(L, "Scale", "value*(1+.05*ease(time," + T0 + "," + T1 + ",0,1))");
        }
        // la lampe s'allume en gresillant, puis fondu au noir a la fin
        op(b.layers.addSolid([0, 0, 0], "Noir : allumage et fondu", W, H, 1), "var t=time,l=t<.35?0:t<.42?.8:t<.52?.1:t<.58?.65:t<.66?.2:ease(t,.66,1,.4,1),f=ease(t," + (S.D - 0.8) + "," + (S.D - 1 / S.fps) + ",1,0);100*(1-l*f)");
        var k = pose(S, b, "VC Coffre mystere", X, H / 2); tr(k, "Anchor Point").setValue([X, Y]); pos(k, X, Y); ex(k, "Scale", "var s=100+" + n0(Q.zoom, 14, 0, 200) + "*linear(time,inPoint,outPoint,0,1);[s,s]"); return k;
    };

    // ---------------------------------------------------------------- branchement sur le moteur
    var A0 = VCP.a, S0 = VCP.seul, G0 = VCP.go;
    VCP.a = function (n) { return !!J[n] || A0(n); };
    VCP.seul = function (n) { return !!J[n] || S0(n); };
    VCP.fen = function (n) { return !!J[n]; };   // effet a fenetre : le panneau peut demander ses reglages
    VCP.go = function (n, p, orig) {
        if (!J[n]) return G0(n, p, orig);
        polices();
        var L = J[n](function (D) {   // appele apres la lecture des reglages : la compo n'est utile qu'a partir d'ici
            var c = $.global._AC || (app.project ? app.project.activeItem : null); if (!(c && c instanceof CompItem)) throw "Ouvre une composition (clique dans sa timeline).";
            if (c.time >= c.duration - 0.2) throw "Place la tete de lecture plus tot : il n'y a plus assez de place dans la composition.";
            var sel = c.selectedLayers.slice(0), i; for (i = 0; i < sel.length; i++) sel[i].selected = false; c.motionBlur = true;
            return { c: c, W: c.width, H: c.height, u: Math.min(c.width / 1920, c.height / 1080), t: c.time, D: D > 0 ? D : c.duration - c.time, fps: 1 / c.frameDuration, sel: sel, g: function (s) { return '"' + String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"'; } };
        });
        var c = $.global._AC || app.project.activeItem, i; for (i = 1; i <= c.numLayers; i++) c.layer(i).selected = false; if (L) L.selected = true; return null;
    };
})();
