// Violet Cypher : "Nouveau rendu" (mode avance). Les animations d'origine restent dans VioletCypher.jsx.
// Effets natifs d'After Effects uniquement. Chaque rendu arrive dans une precompo "VC+ ..." : textes et couleurs restent modifiables dedans.
$.global.VCP = (function () {
    var DIR = File($.fileName).parent.parent.fsName.replace(/\\/g, "/") + "/img/ui/", V = {}, FPS = 24;
    function tr(L, p) { return L.property("ADBE Transform Group").property("ADBE " + p); }
    function uniq(c, b) { var n = b, k = 1, f = true; while (f) { f = false; for (var i = 1; i <= c.numLayers; i++) if (c.layer(i).name == n) { f = true; n = b + " " + (++k); break; } } return n; }
    function fx(L, m, v) {   // valeur, ou texte = expression ; valeurs limitees a la plage de l'effet
        var e = L.property("ADBE Effect Parade").addProperty(m);
        for (var k in v) {
            var p = e.property(m + "-" + k); if (!p) continue;
            if (typeof v[k] == "string") { p.expression = v[k]; continue; }
            var w = v[k];
            if (typeof w == "number") { if (p.hasMin && w < p.minValue) w = p.minValue; if (p.hasMax && w > p.maxValue) w = p.maxValue; }
            p.setValue(w);
        }
    }
    function uniqP(b) { var n = b, k = 1, f = true; while (f) { f = false; for (var i = 1; i <= app.project.numItems; i++) if (app.project.item(i).name == n) { f = true; n = b + " " + (++k); break; } } return n; }
    function mode(L, m) { L.blendingMode = BlendingMode[m]; return L; }
    function op(L, v) { if (typeof v == "string") tr(L, "Opacity").expression = v; else tr(L, "Opacity").setValue(v); return L; }
    function comp(n, w, h, d, r) { var c = app.project.items.addComp(n, Math.max(4, Math.round(w)), Math.max(4, Math.round(h)), 1, d, r || 30); c.motionBlur = true; c.parentFolder = dossier(); return c; }
    function dossier() { var N = "Violet Cypher - Nouveaux rendus", i; for (i = 1; i <= app.project.numItems; i++) { var q = app.project.item(i); if (q instanceof FolderItem && q.name == N) return q; } return app.project.items.addFolder(N); }
    function range(it) { it.parentFolder = dossier(); return it; }
    function sol(c, col, n, w, h) { var L = c.layers.addSolid(col, n, Math.max(4, Math.round(w || c.width)), Math.max(4, Math.round(h || c.height)), 1); return L; }
    function msk(L, pts, f, sub) { var m = L.property("ADBE Mask Parade").addProperty("ADBE Mask Atom"), s = new Shape(); s.vertices = pts; s.closed = true; if (sub) m.maskMode = MaskMode.SUBTRACT; m.property("ADBE Mask Feather").setValue([f, f]); m.property("ADBE Mask Shape").setValue(s); }
    function glow(L, s, r, i) { fx(L, "ADBE Glo2", { "0002": s, "0003": r, "0004": i }); }
    // calque d'effets sur ce qui est dessous
    function aj(S, n) { var L = S.c.layers.addSolid([1, 1, 1], uniq(S.c, n), S.W, S.H, 1); L.adjustmentLayer = true; cale(S, L); if (S.sous) L.moveAfter(S.sous); return L; }
    function cale(S, L, D) { L.startTime = S.t; L.outPoint = Math.min(S.c.duration, S.t + (D || S.D)); return L; }
    function pose(S, K, n, m) { var L = S.c.layers.add(K); L.name = uniq(S.c, n); cale(S, L); if (m) mode(L, m); return L; }
    function scene(c, p, extra) { return { c: c, p: p, o: p.opts || {}, W: c.width, H: c.height, u: Math.min(c.width / 960, c.height / 540), t: c.time, D: Math.max(1, (p.dur || 1.5) + (extra === undefined ? 2 : extra)), L: p.lines && p.lines.length ? p.lines : (p.text ? String(p.text).split(/\r\n|\r|\n/) : []), sel: c.selectedLayers.slice(0) }; }
    function K(S, n) { return comp(n, S.W, S.H, S.D, 1 / S.c.frameDuration); }
    function noir(k, n) { return mode(sol(k, [0, 0, 0], n), "ADD"); }
    var RS = "function rs(t){return t<=0?0:1-Math.exp(-t*9)*Math.cos(t*13)}";
    var FIN = "*linear(thisComp.duration-time,0,.2,0,1)";

    // ---------------------------------------------------------------- particules et lumiere
    V.v2_n8_braises = function (S) {
        fx(aj(S, "VC+ Ambiance braises"), "ADBE Easy Levels2", { "0005": 0.72, "0007": 0.78 });
        var k = K(S, "VC+ Braises"), q = [[1.5, 0.05, 0.02, 0, 55], [0.5, 0.12, 0.05, 3, 14], [0.18, 0.34, 0.2, 13, 71]];
        for (var i = 0; i < 3; i++) {
            var L = noir(k, "Braises " + (i + 1));
            fx(L, "CC Particle World", { "0004": q[i][0], "0005": 2.6, "0007": -0.05, "0008": 0.42, "0010": 0.75, "0011": 0.05, "0012": 0.6, "0015": 1, "0016": 0.22, "0018": -0.16 - 0.05 * i, "0041": 2, "0019": 0.6, "0023": 6, "0024": q[i][1], "0025": q[i][2], "0026": 90, "0027": 100, "0028": 2, "0029": [1, 0.78, 0.32], "0030": [1, 0.18, 0.02], "0039": 3, "0104": q[i][4] });
            fx(L, "ADBE Turbulent Displace", { "0002": 60, "0003": 120 * S.u, "0006": "time*80" });
            L.startTime = -2.4; L.outPoint = S.D; if (q[i][3]) fx(L, "ADBE Gaussian Blur 2", { "0001": q[i][3] * S.u }); glow(L, 60, 22 * S.u, 1.6);
        }
        return pose(S, k, "VC+ Braises", "ADD");
    };
    V.v2_b_paillettes = function (S) {
        var k = K(S, "VC+ Paillettes");
        for (var i = 0; i < 2; i++) {
            var L = noir(k, "Paillettes " + (i + 1));
            fx(L, "CC Particle World", { "0004": i ? 0.35 : 1.6, "0005": i ? 0.7 : 1.1, "0008": 0, "0010": 0.8, "0011": 0.42, "0012": 0.5, "0015": 1, "0016": 0.05, "0018": 0.02, "0023": i ? 2 : 6, "0024": i ? 0 : 0.03, "0025": i ? 0.16 : 0, "0026": 100, "0027": 100, "0028": 2, "0029": [1, 0.93, 0.66], "0030": [1, 0.72, 0.28], "0039": 3, "0104": i * 9 });
            L.startTime = -1; L.outPoint = S.D; glow(L, 55, (i ? 26 : 12) * S.u, 1.4); op(L, "70+30*Math.sin(time*7+" + i * 2 + ")");
        }
        return pose(S, k, "VC+ Paillettes", "ADD");
    };
    V.confettis = function (S) {
        var k = K(S, "VC+ Confettis"), p = S.p, q = [p.acc || [1, 0.82, 0.2], p.c2 || [0.48, 0.17, 1], [0.2, 0.72, 1], [1, 0.24, 0.35]];
        for (var i = 0; i < 4; i++) for (var g = -1; g < 2; g += 2) {
            var L = sol(k, [0, 0, 0], "Confettis " + (i + 1) + (g < 0 ? " gauche" : " droite")), a = q[i];
            fx(L, "CC Particle World", { "0004": "time>=.1&&time<.28?3.4:0", "0005": 2.6, "0007": g * 0.55, "0008": 0.32, "0010": 0.02, "0011": 0.02, "0012": 0.1, "0015": 3, "0016": 1.9, "0018": 0.30, "0041": 1.1, "0019": 0.9, "0095": -g * 0.42, "0096": -1, "0023": 12, "0043": 420, "0024": 0.075, "0025": 0.075, "0026": 60, "0027": 100, "0028": 2, "0029": a, "0030": [a[0] * 0.8, a[1] * 0.8, a[2] * 0.8], "0104": i * 13 + g + 2 });
            L.motionBlur = true;
        }
        return pose(S, k, "VC+ Confettis");
    };
    V.etincelles = function (S) {
        var s = S.sel[0], x = S.W / 2, y = S.H * 0.69; if (s) { var pv = tr(s, "Position").value; x = pv[0]; y = pv[1]; }
        var k = K(S, "VC+ Etincelles"), n = FPS;
        for (var i = 0; i < 2; i++) {
            var L = noir(k, "Etincelles " + (i + 1));
            fx(L, "CC Particle World", { "0004": "time>=.04&&time<.25?" + (i ? 1.2 : 2) + ":0", "0005": i ? 0.7 : 1.4, "0007": (x / S.W - 0.5), "0008": (y / S.H - 0.5) * S.H / S.W, "0010": 0.01, "0011": 0.01, "0012": 0.01, "0015": 1, "0016": i ? 2.4 : 1.5, "0018": 1.1, "0041": 1.2, "0003": 0.3, "0066": 4, "0067": 45, "0023": i ? 9 : 1, "0024": i ? 0.10 : 0.18, "0025": 0.02, "0027": 100, "0028": 2, "0029": [1, 0.95, 0.75], "0030": [1, 0.36, 0.05], "0039": 3, "0104": i });
            glow(L, 60, 24 * S.u, 0.9);
        }
        fx(noir(k, "Eclat"), "ADBE Lens Flare", { "0001": [x, y], "0002": "var f=(time-.04)*24;f<0?0:130*Math.exp(-f/3)", "0004": 2 });
        return pose(S, k, "VC+ Etincelles", "ADD");
    };
    V.v2_b_flare = function (S) {
        var k = K(S, "VC+ Reflet"), h = noir(k, "Reflet");
        fx(h, "ADBE Lens Flare", { "0001": "[linear(time,0,thisComp.duration,.125,.875)*thisComp.width,thisComp.height*.185+" + 18 * S.u + "*Math.sin(time*1.4)]", "0002": "(118+7*Math.sin(time*9)+5*Math.sin(time*23))*Math.min(linear(time,0,.4,0,1),linear(thisComp.duration-time,0,.4,0,1))", "0004": 1 });
        fx(h, "ADBE Gaussian Blur 2", { "0001": 1.5 * S.u });
        return pose(S, k, "VC+ Reflet de lumiere", "SCREEN");
    };
    V.v2_b_eclair = function (S) {
        fx(aj(S, "VC+ Ambiance orage"), "ADBE Easy Levels2", { "0005": 0.6, "0007": 0.67 });
        var k = K(S, "VC+ Eclair"), h = noir(k, "Eclair");
        fx(h, "ADBE Lightning", { "0001": [S.W * 0.18, -10], "0002": [S.W * 0.83, S.H + 20], "0003": 16, "0004": 15, "0005": 4, "0006": 0.35, "0007": 0.45, "0008": 0.3, "0009": 32, "0012": 0.45, "0013": 14, "0014": 0.2, "0016": 7 * S.u, "0017": 0.5, "0018": 0.45, "0019": [0.30, 0.52, 1], "0020": [1, 1, 1] });
        glow(h, 45, 45 * S.u, 1.1); op(h, "posterizeTime(12);70+30*random()");
        var g = mode(cale(S, S.c.layers.addSolid([0.55, 0.7, 1], uniq(S.c, "VC+ Lumiere de l'eclair"), S.W, S.H, 1)), "SOFT_LIGHT"); op(g, "posterizeTime(12);18+22*random()");
        return pose(S, k, "VC+ Eclair", "ADD");
    };
    V.v2_n8_projecteurs = function (S) {
        fx(aj(S, "VC+ Salle sombre"), "ADBE Easy Levels2", { "0005": 0.45, "0007": 0.55 });
        var k = K(S, "VC+ Projecteurs"), q = [[0.125, 14, 0, [1, 0.86, 0.62]], [0.5, -3, 1.7, [0.62, 0.80, 1]], [0.875, -15, 3.1, [1, 0.62, 0.70]]], h = S.H * 1.66, w = h;
        for (var i = 0; i < 3; i++) {
            var L = mode(sol(k, q[i][3], "Faisceau " + (i + 1), w, h), "SCREEN");
            msk(L, [[w * 0.492, h * 0.022], [w * 0.508, h * 0.022], [w * 0.655, h * 0.98], [w * 0.345, h * 0.98]], 46 * S.u);
            fx(L, "ADBE Linear Wipe", { "0001": 16, "0002": 0, "0003": 560 * S.u });
            tr(L, "Anchor Point").setValue([w / 2, h * 0.022]); tr(L, "Position").setValue([S.W * q[i][0], -30 * S.u]);
            tr(L, "Rotate Z").expression = q[i][1] + "+13*Math.sin(time*1.25+" + q[i][2] + ")"; op(L, 78);
        }
        var f = mode(sol(k, [0, 0, 0], "Fumee"), "SCREEN");
        fx(f, "ADBE Fractal Noise", { "0001": 6, "0004": 95, "0005": -34, "0010": 190 * S.u, "0013": "[thisComp.width/2+time*50,thisComp.height/2]", "0023": "time*45" }); fx(f, "ADBE Tint", { "0002": [0.55, 0.6, 0.72], "0003": 100 }); op(f, 45);
        return pose(S, k, "VC+ Projecteurs", "SCREEN");
    };
    V.v2_tr_eau = function (S) {
        var a = aj(S, "VC+ Ondulation de l'eau"), k = K(S, "VC+ Eau");
        fx(a, "ADBE Turbulent Displace", { "0002": 26, "0003": 110 * S.u, "0005": 2, "0006": "(time-inPoint)*95" }); fx(a, "ADBE Tint", { "0001": [0, 0.06, 0.16], "0002": [0.55, 0.95, 1], "0003": 48 }); fx(a, "ADBE Geometry2", { "0011": 1, "0003": 106 });
        var q = mode(sol(k, [0, 0, 0], "Caustiques"), "SCREEN"); fx(q, "ADBE Fractal Noise", { "0001": 4, "0002": 4, "0003": 1, "0004": 330, "0005": -125, "0010": 95 * S.u, "0015": 2, "0023": "time*160" }); fx(q, "ADBE Tint", { "0002": [0.6, 1, 1], "0003": 100 }); fx(q, "ADBE Gaussian Blur 2", { "0001": 3 * S.u }); op(q, 34);
        var r = mode(sol(k, [0, 0, 0], "Rayons"), "SCREEN"); fx(r, "ADBE Fractal Noise", { "0004": 260, "0005": -70, "0006": 1, "0009": 0, "0011": 70 * S.u, "0012": 4000, "0015": 2, "0023": "time*70" }); fx(r, "ADBE Geometry2", { "0003": 170, "0011": 1, "0007": 14 }); fx(r, "ADBE Linear Wipe", { "0001": 25, "0002": 0, "0003": 420 * S.u }); fx(r, "ADBE Gaussian Blur 2", { "0001": 8 * S.u }); op(r, 32);
        var b = mode(sol(k, [0, 0, 0], "Bulles"), "SCREEN"); fx(b, "CC Particle World", { "0004": 0.35, "0005": 2.6, "0007": 0.1, "0008": 0.4, "0010": 0.5, "0011": 0.03, "0012": 0.3, "0015": 1, "0016": 0.12, "0018": -0.22, "0041": 3, "0023": 7, "0024": 0.05, "0025": 0.17, "0026": 90, "0027": 70, "0028": 2, "0029": [0.8, 1, 1], "0030": [0.6, 0.9, 1] }); fx(b, "ADBE Turbulent Displace", { "0002": 18, "0003": 60 * S.u, "0006": "time*140" });
        return pose(S, k, "VC+ Eau", "SCREEN");
    };
    // vieil ecran, deuxieme version : lignes, neige, bande et verre bombe sur toute la compo
    V.v2_vieilecran2 = function (S) {
        var W = S.W, H = S.H, k, L;
        fx(aj(S, "VC+ Vieil ecran couleurs"), "ADBE Easy Levels2", { "0003": 0.04, "0004": 0.98, "0005": 0.92 });
        L = mode(cale(S, S.c.layers.addSolid([0.5, 0.5, 0.5], uniq(S.c, "VC+ Vieil ecran neige"), W, H, 1)), "OVERLAY"); fx(L, "ADBE Noise2", { "0001": 55 }); op(L, 20);
        L = mode(cale(S, S.c.layers.addSolid([0, 0, 0], uniq(S.c, "VC+ Vieil ecran lignes"), W, H, 1)), "MULTIPLY"); fx(L, "ADBE Venetian Blinds", { "0001": 42, "0002": 90, "0003": Math.max(3, Math.round(4 * S.u)), "0004": 1 }); op(L, 48);
        L = mode(cale(S, S.c.layers.addSolid([1, 1, 1], uniq(S.c, "VC+ Vieil ecran bande"), W, Math.round(H * 0.28), 1)), "SOFT_LIGHT"); fx(L, "ADBE Gaussian Blur 2", { "0001": 70 * S.u }); tr(L, "Position").expression = "var h=thisComp.height;[thisComp.width/2,h*1.18-(((time-inPoint)*h*.48)%(h*1.48))]"; op(L, 30);
        L = aj(S, "VC+ Vieil ecran verre bombe"); L.moveToBeginning(); fx(L, "ADBE Gaussian Blur 2", { "0001": 1.2 * S.u }); fx(L, "ADBE Optics Compensation", { "0001": 62, "0002": 1 }); fx(L, "ADBE Geometry2", { "0011": 1, "0003": 106 });
        L = mode(cale(S, S.c.layers.addSolid([0, 0, 0], uniq(S.c, "VC+ Vieil ecran bords"), W, H, 1)), "MULTIPLY"); msk(L, [[W * 0.06, H * 0.055], [W * 0.94, H * 0.055], [W * 0.97, H * 0.5], [W * 0.94, H * 0.945], [W * 0.06, H * 0.945], [W * 0.03, H * 0.5]], 150 * S.u, true);
        return L;
    };
    // la chute d'origine est gardee telle quelle : on ajoute la poussiere, le gravier et l'ombre a l'instant du choc
    V.v2_n8_logo = function (S, orig) {
        if (!S.sel.length) throw "Selectionne le logo.";
        orig(); var c = S.c, l = S.sel[0], tc = S.t + 8 / 30, r = l.sourceRectAtTime(S.t, false), a = tr(l, "Anchor Point").valueAtTime(S.t + 1, false), p = tr(l, "Position").valueAtTime(S.t + 1, false), s = tr(l, "Scale").valueAtTime(S.t + 1, false);
        var x = p[0] + (r.left + r.width / 2 - a[0]) * s[0] / 100, y = p[1] + (r.top + r.height - a[1]) * s[1] / 100, w = Math.abs(r.width * s[0] / 100), e = Math.max(0.5, w / (330 * S.u)), T = { c: c, W: S.W, H: S.H, t: tc, D: 2.2 };
        function pouss(n, z, o, seed, dir) {
            var k = comp("VC+ Poussiere " + n, S.W, S.H, 2.2, 1 / c.frameDuration), L = sol(k, [0, 0, 0], "Particules");
            fx(L, "CC Particle World", { "0004": "time<.12?" + (z ? 60 : 34) + ":0", "0005": 1.7, "0007": dir * 0.05, "0008": 0, "0009": 0, "0010": 0.17 * e, "0011": 0.012, "0012": 0.08, "0015": 1, "0016": z ? 1.1 : 0.8, "0018": -0.035, "0041": 7, "0019": 0.5, "0023": 6, "0024": 0.35 * e, "0025": (z ? 2.4 : 1.7) * e, "0026": 70, "0027": z ? 26 : 22, "0028": 2, "0029": [0.93, 0.79, 0.60], "0030": [0.80, 0.66, 0.50], "0039": 1, "0104": seed });
            fx(L, "ADBE Turbulent Displace", { "0002": 58, "0003": 42 * S.u, "0005": 4, "0006": "time*60" });
            var P = pose(T, k, "VC+ Poussiere " + n); tr(P, "Position").setValue([x, y]); fx(P, "ADBE Gaussian Blur 2", { "0001": (z ? 5 : 3) * S.u }); op(P, "var f=(time-inPoint)*24;linear(f,8,46," + o + ",0)"); return P;
        }
        pouss("arriere", 1, 95, 4, 1).moveAfter(l); var av = pouss("avant", 0, 80, 31, -1); av.moveBefore(l);
        var g = comp("VC+ Gravier", S.W, S.H, 2.2, 1 / c.frameDuration), gl = sol(g, [0, 0, 0], "Gravier");
        fx(gl, "CC Particle World", { "0004": "time<.08?2:0", "0005": 1.1, "0007": 0, "0008": 0, "0009": 0, "0010": 0.09 * e, "0011": 0.002, "0012": 0.1, "0015": 1, "0016": 1.9, "0018": 1.5, "0041": 0, "0003": 0.2, "0066": 4, "0067": 38, "0023": 15, "0024": 0.07, "0025": 0.05, "0026": 80, "0027": 100, "0028": 2, "0029": [0.55, 0.42, 0.30], "0030": [0.42, 0.31, 0.22] });
        var G = pose(T, g, "VC+ Gravier"); tr(G, "Position").setValue([x, y]); G.moveBefore(l);
        var o = l.duplicate(); o.name = uniq(c, "VC+ Ombre au sol"); o.moveAfter(l); for (var i = 0; i < 1; i++) { var ps = ["Position", "Scale", "Rotate Z", "Opacity"]; for (var j = 0; j < 4; j++) { var q = tr(o, ps[j]); while (q.numKeys) q.removeKey(1); q.expression = ""; } }
        tr(o, "Anchor Point").setValue([r.left + r.width / 2, r.top + r.height]); tr(o, "Position").setValue([x, y]); tr(o, "Rotate Z").setValue(0); tr(o, "Scale").setValue([s[0], s[1] * 0.12]);
        fx(o, "ADBE Fill", { "0002": [0.10, 0.06, 0.03] }); fx(o, "ADBE Gaussian Blur 2", { "0001": 60 * S.u / Math.max(0.05, Math.abs(s[0] / 100)) }); op(o, "70*linear(time," + S.t + "," + tc + ",0,1)");
        return av;
    };
    // tube en trois halos : les couches suivent le calque choisi
    V.v2_b_neon = function (S) {
        if (!S.sel.length) throw "Selectionne le texte ou le logo.";
        var col = S.o.col || S.p.acc && S.p.acc || [1, 0.10, 0.52], AL = "var f=(time-" + S.t + ")*24;var v=f<0?0:f<6?0:f<8?70:f<13?12:f<15?85:f<19?30:100-3*Math.abs(Math.sin(time*17));", out;
        for (var i = 0; i < S.sel.length; i++) {
            var l = S.sel[i], q = [[90, 1.6], [30, 1], [9, 1]];
            if (l instanceof TextLayer) { var tp = l.property("ADBE Text Properties").property("ADBE Text Document"), d = tp.value; d.applyFill = false; d.applyStroke = true; d.strokeColor = [1, 0.95, 0.98]; d.strokeWidth = Math.max(2, d.fontSize / 30); tp.setValue(d); }
            // les halos partagent une precompo a la taille de la compo : le flou n'est pas coupe au bord du texte, et le texte reste lie au calque d'origine
            var dup = l.duplicate(); dup.name = "Tube"; dup.moveAfter(l); var tub = S.c.layers.precompose([dup.index], uniqP("VC+ Neon tube"), true); tub.parentFolder = dossier();
            if (l instanceof TextLayer) tub.layer(1).property("ADBE Text Properties").property("ADBE Text Document").expression = "comp(" + guil(S.c.name) + ").layer(" + guil(l.name) + ").text.sourceText.toString()";
            var h0 = S.c.layer(l.index + 1);
            for (var j = 0; j < 3; j++) { var h = j ? S.c.layers.add(tub) : h0; h.name = uniq(S.c, "VC+ Halo " + (j + 1)); if (j) { h.startTime = h0.startTime; h.inPoint = h0.inPoint; h.outPoint = h0.outPoint; h.moveAfter(l); } mode(h, "ADD"); fx(h, "ADBE Fill", { "0002": col }); fx(h, "ADBE Gaussian Blur 2", { "0001": q[j][0] * S.u }); if (!j) fx(h, "ADBE Easy Levels2", { "0005": 1.6 }); op(h, AL + "v"); }
            op(l, AL + "Math.max(22,v)"); out = l;
        }
        return out;
    };

    // ---------------------------------------------------------------- texte et cartes
    function txt(c, s, x, y, z, col, o) {
        o = o || {}; var L = o.w ? c.layers.addBoxText([o.w, o.h || 2000], s) : c.layers.addText(s), p = L.property("ADBE Text Properties").property("ADBE Text Document"), d = p.value;
        d.resetCharStyle(); d.fontSize = z; d.fillColor = col; d.applyFill = true; d.applyStroke = false; d.font = o.f || "Roboto-Regular"; try { d.fauxBold = !!o.b; } catch (e) {} d.justification = o.j || ParagraphJustification.LEFT_JUSTIFY; if (o.il) { try { d.leading = o.il; } catch (e2) {} } p.setValue(d); L.name = o.n || s.substr(0, 24);
        var r = L.sourceRectAtTime(0, false); if (o.w) tr(L, "Position").setValue([x - r.left, y - r.top]); else tr(L, "Position").setValue([x, y]);
        return L;
    }
    function larg(L) { return L.sourceRectAtTime(0, false).width; }
    function haut(L) { return L.sourceRectAtTime(0, false).height; }
    function rr(c, x, y, w, h, r, col, n) {
        var L = c.layers.addShape(), g = L.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group").property("ADBE Vectors Group"), s = g.addProperty("ADBE Vector Shape - Rect");
        s.property("ADBE Vector Rect Size").setValue([w, h]); s.property("ADBE Vector Rect Roundness").setValue(r); g.addProperty("ADBE Vector Graphic - Fill").property("ADBE Vector Fill Color").setValue([col[0], col[1], col[2], 1]);
        tr(L, "Position").setValue([x + w / 2, y + h / 2]); L.name = n || "Fond"; return L;
    }
    var ICO = {};
    function ic(c, f, x, y, w) {
        var F = new File(DIR + f + ".png"); if (!F.exists) throw "Icone manquante : img/ui/" + f + ".png";
        var it = null; for (var i = 1; i <= app.project.numItems; i++) { var q = app.project.item(i); if (q instanceof FootageItem && q.file && q.file.fsName == F.fsName) { it = q; break; } }
        if (!it) it = range(app.project.importFile(new ImportOptions(F)));
        var L = c.layers.add(it), s = w / it.width; tr(L, "Scale").setValue([s * 100, s * 100]); tr(L, "Position").setValue([x + w / 2, y + it.height * s / 2]); L.name = f; return L;
    }
    var TEINTES = [[0.35, 0.45, 0.85], [0.80, 0.36, 0.36], [0.20, 0.58, 0.45], [0.60, 0.36, 0.75], [0.85, 0.52, 0.18]];
    function photo(c, x, y, d, nom, img) {   // ta photo si tu en as choisi une, sinon la pastille avec l'initiale
        var F = img ? new File(img) : null, h = 0, i; nom = String(nom || "?").replace(/^@/, "");
        if (F && F.exists) {
            var it = range(app.project.importFile(new ImportOptions(F))), L = c.layers.add(it), m = Math.min(it.width, it.height), s = d / m * 100, X = it.width / 2, Y = it.height / 2, R = m / 2, k = 0.5523 * R, sh = new Shape();
            sh.vertices = [[X, Y - R], [X + R, Y], [X, Y + R], [X - R, Y]]; sh.inTangents = [[-k, 0], [0, -k], [k, 0], [0, k]]; sh.outTangents = [[k, 0], [0, k], [-k, 0], [0, -k]]; sh.closed = true;
            L.property("ADBE Mask Parade").addProperty("ADBE Mask Atom").property("ADBE Mask Shape").setValue(sh); tr(L, "Scale").setValue([s, s]); tr(L, "Position").setValue([x + d / 2, y + d / 2]); L.name = "Photo"; return L;
        }
        for (i = 0; i < nom.length; i++) h += nom.charCodeAt(i);
        rr(c, x, y, d, d, d / 2, TEINTES[h % TEINTES.length], "Photo (pastille)"); return txt(c, nom.charAt(0).toUpperCase(), x + d / 2, y + d * 0.67, d * 0.5, [1, 1, 1], { j: ParagraphJustification.CENTER_JUSTIFY, n: "Initiale" });
    }
    function omb(L, S, o) { fx(L, "ADBE Drop Shadow", { "0002": o || 110, "0003": 180, "0004": 10 * S.u, "0005": 34 * S.u }); return L; }
    function flou(S) { var a = aj(S, "VC+ Flou du fond"); fx(a, "ADBE Gaussian Blur 2", { "0001": 14 * S.u, "0003": 1 }); fx(a, "ADBE Easy Levels2", { "0007": 0.82 }); op(a, "Math.min(linear(time-inPoint,0,.2,0,100),linear(outPoint-time,0,.2,0,100))"); }
    // pose la carte dans une scene transparente ; bas = entre par le bas
    function entree(k, C, S, x, y, t, dy) { var L = k.layers.add(C); L.name = "Carte"; tr(L, "Position").setValue([x, y]); tr(L, "Position").expression = RS + "value+[0," + (dy || 120) * S.u + "*(1-rs(time-" + t + "))]"; op(L, "linear(time," + t + "," + (t + 0.12) + ",0,100)" + FIN); L.motionBlur = true; return omb(L, S); }
    function clic(L, t) { tr(L, "Scale").expression = "var u=time-" + t + ";value*(u<0?1:u<.1?1-.07*u/.1:1-.07*Math.exp(-(u-.1)*16))"; return L; }
    function curseur(k, S, a, b, t0, t) { var L = ic(k, "curseur", 0, 0, 28 * S.u); tr(L, "Position").setValue([a[0], a[1]]); tr(L, "Position").expression = "var u=ease(time," + t0 + "," + (t - 0.1) + ",0,1);value+[" + (b[0] - a[0]) + "*u," + (b[1] - a[1]) + "*u-" + 26 * S.u + "*Math.sin(u*Math.PI)]"; clic(L, t); op(L, "100" + FIN); fx(L, "ADBE Drop Shadow", { "0002": 90, "0003": 180, "0004": 3, "0005": 8 }); L.motionBlur = true; return L; }
    function guil(s) { return '"' + String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\r\n|\r|\n/g, "\\r") + '"'; }
    function tape(L, s, t, v, barre) { L.property("ADBE Text Properties").property("ADBE Text Document").expression = 'var s=' + guil(s) + ',n=Math.max(0,Math.min(s.length,Math.floor((time-' + t + ')*' + v + '+((Math.floor(time*8)%4==0)?-1:0))));if(time>' + t + '+s.length/' + v + '+.2)n=s.length;s.substr(0,n)+(' + (barre || "true") + '&&(n<s.length&&n>0||Math.floor(time*2.2)%2==0)?"|":"")'; }
    var NOIR = [0.059, 0.059, 0.059], GRIS = [0.376, 0.376, 0.376], BLANC = [1, 1, 1];

    V.v2_craie = function (S) {
        var s = S.L.length ? S.L.join("\r") : "Leçon 1", k = K(S, "VC+ Craie"), u = S.u; sol(k, [0.11, 0.23, 0.19], "Tableau");
        var t = mode(sol(k, [0, 0, 0], "Traces d'effaceur"), "SCREEN"); fx(t, "ADBE Fractal Noise", { "0004": 70, "0005": -32, "0009": 0, "0011": 420 * u, "0012": 70 * u, "0008": -9 }); op(t, 20);
        var L = txt(k, s, S.W / 2, S.H / 2, 150 * u, [0.96, 0.96, 0.92], { f: "SegoeScript-Bold", j: ParagraphJustification.CENTER_JUSTIFY, n: "Texte" }), r = L.sourceRectAtTime(0, false), z = Math.min(1, S.W * 0.86 / r.width, S.H * 0.8 / r.height);
        tr(L, "Anchor Point").setValue([r.left + r.width / 2, r.top + r.height / 2]); tr(L, "Position").setValue([S.W / 2, S.H / 2]); tr(L, "Scale").setValue([z * 100, z * 100]);
        fx(L, "ADBE Roughen Edges", { "0001": 1, "0002": 7 * u, "0003": 1.4, "0004": 1, "0005": 26 }); fx(L, "ADBE Turbulent Displace", { "0002": 5, "0003": 9 }); fx(L, "ADBE Linear Wipe", { "0001": "linear(time,.2,1.7,100,0)", "0002": -78, "0003": 14 });
        var g = mode(sol(k, [0, 0, 0], "Grain de craie"), "MULTIPLY"); fx(g, "ADBE Fractal Noise", { "0002": 1, "0004": 260, "0005": 62, "0010": 5, "0015": 3, "0006": 1 }); op(g, 55);
        var d = mode(sol(k, [0, 0, 0], "Poussiere de craie"), "SCREEN"); fx(d, "CC Particle World", { "0004": "time<1.7&&time>.2?1.4:0", "0005": 1.2, "0007": "linear(time,.2,1.7,-.36,.36)", "0008": 0.1, "0010": 0.02, "0011": 0.08, "0012": 0.02, "0015": 1, "0016": 0.08, "0018": 0.18, "0023": 6, "0024": 0.03, "0025": 0.01, "0027": 60, "0028": 2, "0029": [1, 1, 0.95], "0030": [0.9, 0.9, 0.85] });
        return pose(S, k, "VC+ Craie");
    };
    // commentaire YouTube : ligne 1 = commentaire, ligne 2 = pseudo
    V.carte = function (S) {
        flou(S); var k = Math.min(S.W * 0.76 / 540, S.H * 0.6 / 170), a = String(S.L[1] || "exemple").replace(/^@?/, "@"), C = comp("VC+ Commentaire", 540 * k, 400 * k, S.D, 1 / S.c.frameDuration), fd = rr(C, 0, 0, 540 * k, 100 * k, 28 * k, BLANC);
        var t = txt(C, S.L[0] || "EXEMPLE", 72 * k, 42 * k, 14.5 * k, NOIR, { w: 410 * k, il: 20 * k, n: "Commentaire" }), y = Math.max(20, Math.ceil(haut(t) / k / 20) * 20) + 46, H = y + 80;
        photo(C, 20 * k, 18 * k, 40 * k, a); var n = txt(C, a, 72 * k, 32 * k, 13 * k, NOIR, { b: 1, n: "Pseudo" }); txt(C, "il y a 2 heures", 78 * k + larg(n), 32 * k, 12 * k, GRIS, { n: "Date" });
        ic(C, "like", 72 * k, (y + 6) * k, 18 * k); txt(C, "1,2 k", 97 * k, (y + 20) * k, 12 * k, GRIS, { n: "J'aime" }); ic(C, "dislike", 140 * k, (y + 6) * k, 18 * k); txt(C, "Répondre", 184 * k, (y + 20) * k, 12 * k, NOIR, { b: 1 }); ic(C, "chevron", 72 * k, (y + 37) * k, 24 * k); txt(C, "14 réponses", 104 * k, (y + 54) * k, 14 * k, [0.024, 0.373, 0.831], { b: 1 }); ic(C, "menu", 502 * k, 14 * k, 24 * k);
        taille(C, fd, 540 * k, H * k, 28 * k); var s = K(S, "VC+ Scene commentaire"); entree(s, C, S, S.W / 2, S.H / 2, 0.05); return pose(S, s, "VC+ Commentaire YouTube");
    };
    function taille(C, fd, w, h, r) { C.height = Math.round(h); var g = fd.property("ADBE Root Vectors Group").property(1).property("ADBE Vectors Group").property(1); g.property("ADBE Vector Rect Size").setValue([w, h]); tr(fd, "Position").setValue([w / 2, h / 2]); fd.moveToEnd(); }
    V.v2_doc_commentaire = function (S) {
        var s = S.L[0] || "EXEMPLE", v = 16, fin = 0.3 + s.length / v; S.D = Math.max(S.D, fin + 1.6); flou(S);
        var k = Math.min(S.W * 0.82 / 560, S.H * 0.5 / 120), C = comp("VC+ Saisie", 560 * k, 400 * k, S.D, 1 / S.c.frameDuration), fd = rr(C, 0, 0, 560 * k, 110 * k, 28 * k, BLANC), t = txt(C, s, 78 * k, 24 * k, 14.5 * k, NOIR, { w: 456 * k, il: 20 * k, n: "Commentaire" }), y = Math.max(1, Math.ceil(haut(t) / k / 20)) * 20 + 30;
        photo(C, 22 * k, 20 * k, 40 * k, S.L[1] || "Moi"); tape(t, s, 0.3, v, "time<" + (fin + 0.4)); rr(C, 78 * k, y * k, 460 * k, 2 * k, 0, NOIR, "Ligne"); ic(C, "emoji", 78 * k, (y + 17) * k, 24 * k);
        txt(C, "Annuler", 318 * k, (y + 34) * k, 14 * k, NOIR, { b: 1 }); rr(C, 382 * k, (y + 11) * k, 156 * k, 36 * k, 36 * k, [0.024, 0.373, 0.831], "Bouton"); txt(C, "Ajouter un commentaire", 460 * k, (y + 34) * k, 13 * k, BLANC, { b: 1, j: ParagraphJustification.CENTER_JUSTIFY });
        taille(C, fd, 560 * k, (y + 60) * k, 28 * k); var sc = K(S, "VC+ Scene saisie"), L = entree(sc, C, S, S.W / 2, S.H / 2, 0); clic(L, fin + 0.85);
        curseur(sc, S, [S.W * 0.76, S.H * 0.9], [S.W / 2 + 190 * k, S.H / 2 - (y + 60) * k / 2 + (y + 36) * k], fin + 0.1, fin + 0.8); return pose(S, sc, "VC+ Commentaire qui se tape");
    };
    V.v2_doc_tweet = function (S) {
        flou(S); var k = Math.min(S.W * 0.79 / 560, S.H * 0.72 / 220), nom = S.L[0] || "EXEMPLE", at = String(S.L[1] || "exemple").replace(/^@?/, "@"), C = comp("VC+ Post", 560 * k, 700 * k, S.D, 1 / S.c.frameDuration), fd = rr(C, 0, 0, 560 * k, 200 * k, 32 * k, [0, 0, 0]), CL = [0.906, 0.914, 0.918], GR = [0.443, 0.463, 0.482];
        photo(C, 16 * k, 16 * k, 44 * k, nom, S.o.img); var n = txt(C, nom, 70 * k, 34 * k, 15 * k, CL, { f: "SegoeUI-Bold", n: "Nom" }); ic(C, "verifie", 75 * k + larg(n), 20 * k, 18 * k); txt(C, at, 70 * k, 54 * k, 15 * k, GR, { f: "SegoeUI", n: "Compte" }); ic(C, "x", 520 * k, 26 * k, 22 * k);
        var t = txt(C, S.L.slice(2).join("\r") || "EXEMPLE", 16 * k, 76 * k, 20 * k, CL, { f: "SegoeUI", w: 526 * k, il: 27 * k, n: "Texte du post" }), y = 76 + Math.max(1, Math.ceil(haut(t) / k / 27)) * 27 + 24;
        var A = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."], dt = new Date(); txt(C, "18:02 · " + dt.getDate() + " " + A[dt.getMonth()] + " " + dt.getFullYear() + " · 48,3 k vues", 16 * k, y * k, 15 * k, GR, { f: "SegoeUI", n: "Date et vues" }); rr(C, 16 * k, (y + 15) * k, 528 * k, 1 * k, 0, [0.184, 0.2, 0.212], "Ligne");
        var q = [["reponse", "212", 20], ["repost", "1,1 k", 180], ["coeur", "9,8 k", 345], ["partage", "", 510]], T = [GR, GR, [0.976, 0.094, 0.502], GR];
        for (var i = 0; i < 4; i++) { ic(C, q[i][0], q[i][2] * k, (y + 29) * k, 19 * k); if (q[i][1]) { var z = txt(C, q[i][1], (q[i][2] + 25) * k, (y + 44) * k, 14 * k, T[i], { f: "SegoeUI", n: i == 2 ? "J'aime (compteur)" : q[i][1] }); if (i == 2) z.property("ADBE Text Properties").property("ADBE Text Document").expression = 'var n=Math.round(ease(time,.4,2.3,7400,9800));Math.floor(n/1000)+","+Math.floor(n%1000/100)+" k"'; } }
        taille(C, fd, 560 * k, (y + 62) * k, 32 * k); var s = K(S, "VC+ Scene post"); entree(s, C, S, S.W / 2, S.H / 2, 0.05); return pose(S, s, "VC+ Post");
    };
    function ligne(s) { var m = String(s).match(/^\s*([^:]{1,25}?)\s*:\s*(.+)$/); return m ? [m[1], m[2]] : ["viewer", String(s)]; }
    // panneau de chat Twitch a droite, messages en rafale
    V.chat = function (S) {
        var l = S.L.length ? S.L : ["exemple: exemple"], n = l.length, k = S.H / 540, w = Math.min(340, S.W / k * 0.8), T = [], i, j, h = [], c = 0, col = [[1, 0.5, 0.31], [0.29, 0.64, 1], [0, 1, 0.5], [1, 0.41, 0.71], [0.85, 0.65, 0.13], [0.71, 0.55, 1], [0.37, 0.62, 0.63]];
        for (i = 0; i < n; i++) { T.push(c); c += [0.35, 0.18, 0.15, 0.62, 0.2, 0.5][i % 6]; } S.D = Math.max(S.D, c + 1.5);
        var C = comp("VC+ Chat Twitch", w * k, 540 * k, S.D, 1 / S.c.frameDuration), FD = [0.094, 0.094, 0.106]; rr(C, 0, 0, w * k, 540 * k, 0, FD);
        var M = []; for (i = 0; i < n; i++) {
            var m = ligne(l[i]), H = 0; for (j = 0; j < m[0].length; j++) H += m[0].charCodeAt(j);
            var P = comp("VC+ Message " + (i + 1), (w - 40) * k, 400 * k, S.D, 1 / S.c.frameDuration), e = txt(P, m[0] + ": " + m[1], 0, 3 * k, 13 * k, [0.937, 0.937, 0.945], { f: "Inter-Regular", w: (w - 40) * k, il: 20 * k, n: "Message" });
            var a = e.property("ADBE Text Properties").property("ADBE Text Animators").addProperty("ADBE Text Animator"), se = a.property("ADBE Text Selectors").addProperty("ADBE Text Selector"); se.property("ADBE Text Range Advanced").property("ADBE Text Range Units").setValue(2); se.property("ADBE Text Index End").setValue(m[0].length); a.property("ADBE Text Animator Properties").addProperty("ADBE Text Fill Color").setValue(col[H % 7]);
            P.height = Math.max(8, Math.round(haut(e) + 8 * k)); h.push(P.height); M.push(P);
        }
        for (i = 0; i < n; i++) { var L = C.layers.add(M[i]), ex = "var y=0;"; for (j = i + 1; j < n; j++) ex += "y+=" + (h[j] + 6 * k) + "*ease(time," + T[j] + "," + (T[j] + 0.12) + ",0,1);"; tr(L, "Position").setValue([w * k / 2, 436 * k - h[i] / 2]); tr(L, "Position").expression = ex + "value-[0,y]"; if (T[i]) op(L, "linear(time," + (T[i] + 0.08) + "," + (T[i] + 0.13) + ",0,100)"); }
        rr(C, 0, 0, w * k, 50 * k, 0, FD, "Haut"); rr(C, 0, 49 * k, w * k, k, 0, [0.21, 0.21, 0.23], "Ligne"); txt(C, "Chat du stream", w * k / 2, 30 * k, 14 * k, [0.937, 0.937, 0.945], { f: "Inter-Regular", b: 1, j: ParagraphJustification.CENTER_JUSTIFY }); ic(C, "gens", (w - 34) * k, 15 * k, 20 * k);
        rr(C, 0, 440 * k, w * k, 100 * k, 0, FD, "Bas"); rr(C, 10 * k, 448 * k, (w - 20) * k, 40 * k, 8 * k, [0.34, 0.34, 0.36], "Champ bord"); rr(C, 11 * k, 449 * k, (w - 22) * k, 38 * k, 6 * k, FD, "Champ"); txt(C, "Envoyer un message", 20 * k, 473 * k, 14 * k, [0.72, 0.72, 0.74], { f: "Inter-Regular" }); ic(C, "emojiclair", (w - 39) * k, 458 * k, 20 * k); rr(C, (w - 62) * k, 498 * k, 52 * k, 32 * k, 32 * k, [0.569, 0.278, 1], "Bouton"); txt(C, "Chat", (w - 36) * k, 519 * k, 13 * k, BLANC, { f: "Inter-Regular", b: 1, j: ParagraphJustification.CENTER_JUSTIFY });
        var R = pose(S, C, "VC+ Chat Twitch"); tr(R, "Position").setValue([S.W - w * k / 2, S.H / 2]); return R;
    };
    // commentaires de direct Instagram : ils montent en bas a gauche, le temps de lecture suit la longueur
    V.chatsolo = function (S) {
        var l = S.L.length ? S.L : ["exemple: exemple"], n = l.length, k = Math.min(S.u * 1.25, S.W * 0.9 / 360), T = [], c = 0.15, i, j; for (i = 0; i < n; i++) { T.push(c); c += 0.45 + l[i].length * 0.022; } S.D = Math.max(S.D, c + 1);
        var s = K(S, "VC+ Direct"), g = mode(cale(S, S.c.layers.addSolid([0, 0, 0], uniq(S.c, "VC+ Degrade bas"), S.W, S.H, 1)), "MULTIPLY"); fx(g, "ADBE Ramp", { "0001": [S.W / 2, S.H * 0.37], "0002": [1, 1, 1], "0003": [S.W / 2, S.H], "0004": [0.25, 0.25, 0.28] });
        for (i = 0; i < n; i++) {
            var m = ligne(l[i]), P = comp("VC+ Direct " + (i + 1), 360 * k, 50 * k, S.D, 1 / S.c.frameDuration), f = rr(P, 0, 0, 360 * k, 50 * k, 48 * k, [0, 0, 0]); op(f, 50); photo(P, 14 * k, 8 * k, 34 * k, m[0]); txt(P, m[0], 58 * k, 22 * k, 14 * k, BLANC, { f: "SegoeUI-Bold", n: "Pseudo" }); var e = txt(P, m[1], 58 * k, 40 * k, 14 * k, BLANC, { f: "SegoeUI", n: "Message" }), lw = larg(e); if (lw > 288 * k) { var z = 288 * k / lw * 100; tr(e, "Scale").setValue([z, z]); }
            var L = s.layers.add(P), ex = "var y=0;"; for (j = i + 1; j < n; j++) ex += "y+=" + 62 * k + "*ease(time," + T[j] + "," + (T[j] + 0.22) + ",0,1);"; tr(L, "Position").setValue([40 * S.u + 180 * k, S.H - 40 * S.u - 25 * k]); tr(L, "Position").expression = RS + ex + "value+[" + (-60 * S.u) + "*(1-rs(time-" + T[i] + ")),-y]"; op(L, "linear(time," + T[i] + "," + (T[i] + 0.12) + ",0,100)*(" + (n - i > 4 ? "1-ease(time," + T[i + 4] + "," + (T[i + 4] + 0.22) + ",0,1)" : "1") + ")" + FIN); L.motionBlur = true;
        }
        return pose(S, s, "VC+ Commentaires du direct");
    };
    V.musique = function (S) {
        var q = String(S.L[0] || "exemple").split(/\s+-\s+/), k = Math.min(S.u * 1.15, S.W * 0.9 / 430), C = comp("VC+ Musique", 430 * k, 112 * k, S.D, 1 / S.c.frameDuration), a = q[1] || S.L[1] || ""; rr(C, 0, 0, 430 * k, 112 * k, 28 * k, [0.071, 0.071, 0.071]);
        var p = rr(C, 14 * k, 14 * k, 84 * k, 84 * k, 12 * k, S.p.c2 || [0.4, 0.2, 0.8], "Pochette (a remplacer)"); fx(p, "ADBE Ramp", { "0001": [430 * k * 0.02, 0], "0002": S.p.c2 || [0.4, 0.2, 0.8], "0003": [100 * k, 112 * k], "0004": S.p.c1 || [0.1, 0.05, 0.2] }); ic(C, "note", 38 * k, 38 * k, 36 * k);
        var t = txt(C, q[0], 112 * k, 38 * k, 18 * k, BLANC, { f: "SegoeUI-Bold", n: "Titre" }), w = larg(t); if (w > 258 * k) tr(t, "Scale").setValue([258 * k / w * 100, 258 * k / w * 100]); txt(C, a, 112 * k, 60 * k, 14 * k, [0.7, 0.7, 0.7], { f: "SegoeUI", n: "Artiste" });
        rr(C, 112 * k, 76 * k, 304 * k, 4 * k, 4 * k, [0.3, 0.3, 0.3], "Barre"); var g = sol(C, [0.118, 0.843, 0.376], "Progression", 304 * k, 4 * k); tr(g, "Anchor Point").setValue([0, 2 * k]); tr(g, "Position").setValue([112 * k, 78 * k]); tr(g, "Scale").expression = "[linear(time,0,thisComp.duration,22,46),100]"; ic(C, "spotify", 392 * k, 14 * k, 24 * k);
        var L = omb(pose(S, C, "VC+ Credit musique"), S); tr(L, "Position").setValue([36 * S.u + 215 * k, S.H - 36 * S.u - 56 * k]); tr(L, "Position").expression = RS + "value-[" + 560 * k + "*(1-rs(time-inPoint-.1)+ease(time,outPoint-.35,outPoint,0,1)),0]"; L.motionBlur = true; return L;
    };
    V.v2_vi_cta = function (S) {
        var o = S.o, nom = o.nom || "exemple", ab = o.abo || "12,4 k abonnés", D = S.D = Math.max(2.5, o.dur || 4), k = Math.min(S.u * 1.3, S.W * 0.9 / 520), C = comp("VC+ Abonnement", 520 * k, 84 * k, D, 1 / S.c.frameDuration), t = 1.4, X = 502, sc = K(S, "VC+ Scene abonnement"), y = S.H - 60 * S.u - 42 * k; rr(C, 0, 0, 520 * k, 84 * k, 32 * k, BLANC);
        photo(C, 18 * k, 16 * k, 52 * k, nom, o.img); txt(C, nom, 83 * k, 40 * k, 17 * k, NOIR, { b: 1, n: "Nom" }); txt(C, ab, 83 * k, 60 * k, 13 * k, GRIS, { n: "Abonnés" });
        var b0 = comp("VC+ Bouton S'abonner", 112 * k, 40 * k, D, 1 / S.c.frameDuration), b1 = comp("VC+ Bouton Abonne", 150 * k, 40 * k, D, 1 / S.c.frameDuration); rr(b0, 0, 0, 112 * k, 40 * k, 40 * k, NOIR); txt(b0, "S’abonner", 56 * k, 25.5 * k, 15 * k, BLANC, { b: 1, j: ParagraphJustification.CENTER_JUSTIFY }); rr(b1, 0, 0, 150 * k, 40 * k, 40 * k, [0.949, 0.949, 0.949]); ic(b1, "cloche", 16 * k, 8 * k, 24 * k); txt(b1, "Abonné", 48 * k, 25.5 * k, 15 * k, NOIR, { b: 1 });
        var A = C.layers.add(b0), B = C.layers.add(b1); tr(A, "Position").setValue([(X - 56) * k, 42 * k]); tr(B, "Position").setValue([(X - 75) * k, 42 * k]); clic(A, t); op(A, "time<" + (t + 0.1) + "?100:0"); op(B, "time<" + (t + 0.1) + "?0:100"); tr(B, "Scale").expression = "var u=time-" + (t + 0.1) + ";u<0?value:value*(1+.10*Math.exp(-u*7)*Math.cos(u*22))";
        entree(sc, C, S, S.W / 2, y, 0.05, 150); if (o.cloche !== false) curseur(sc, S, [S.W * 0.9, S.H * 0.95], [S.W / 2 + 195 * k, y + 6 * k], 0.25, t); return pose(S, sc, "VC+ Abonnement");
    };
    // ligne 1 = recherche ; lignes suivantes = suggestions
    V.v2_n8_recherche = function (S) {
        var s = S.L[0] || "exemple", g = S.L.slice(1), v = 18, i; if (!g.length) g = [s + " tuto", s + " facile", s + " gratuit", s + " explication"]; g = g.slice(0, 6); var fin = 0.2 + s.length / v; S.D = Math.max(S.D, fin + 1.8); flou(S);
        var k = Math.min(S.W * 0.81 / 620, S.H * 0.8 / (90 + 38 * g.length)), sc = K(S, "VC+ Recherche"), Hh = (20 + 38 * g.length), x = S.W / 2 - 310 * k, y = S.H / 2 - (62 + Hh) * k / 2, C = comp("VC+ Suggestions", 620 * k, Hh * k, S.D, 1 / S.c.frameDuration), h; rr(C, 0, 0, 620 * k, Hh * k, 36 * k, BLANC);
        h = rr(C, 10 * k, 10 * k, 600 * k, 38 * k, 12 * k, [0.91, 0.92, 0.93], "Survol"); op(h, "time>" + (fin + 1) + "?100:0"); for (i = 0; i < g.length; i++) txt(C, g[i], 52 * k, (10 + 38 * i + 25) * k, 16 * k, [0.13, 0.13, 0.14], { f: "ArialMT" });
        var L = omb(sc.layers.add(C), S); tr(L, "Position").setValue([S.W / 2, y + (62 + Hh / 2) * k]); op(L, "linear(time," + (fin - 0.2) + "," + (fin - 0.05) + ",0,100)" + FIN); tr(L, "Position").expression = "value-[0," + 14 * k + "*(1-ease(time," + (fin - 0.2) + "," + (fin + 0.05) + ",0,1))]";
        var B = comp("VC+ Barre", 620 * k, 52 * k, S.D, 1 / S.c.frameDuration); rr(B, 0, 0, 620 * k, 52 * k, 52 * k, BLANC); ic(B, "loupe", 18 * k, 16 * k, 20 * k); ic(B, "micro", 578 * k, 14 * k, 22 * k); tape(txt(B, s, 52 * k, 32 * k, 16 * k, [0.13, 0.13, 0.14], { f: "ArialMT", n: "Recherche" }), s, 0.2, v); entree(sc, B, S, S.W / 2, y + 26 * k, 0, 60);
        curseur(sc, S, [S.W * 0.88, S.H * 0.93], [S.W / 2 - 40 * k, y + 95 * k], fin + 0.3, fin + 1.2); return pose(S, sc, "VC+ Recherche");
    };
    V.v2_m9_sms = function (S) {
        var l = S.L.length ? S.L : ["T’es où ??", "> J’arrive dans 5 min", "T’as dit ça y a 1 h", "> Bon ok je pars maintenant"], n = l.length, o = S.o, k = Math.min(S.H > S.W ? 99 : S.u * 1.5, S.W * 0.94 / 400), T = [], c = 0.1, i, j, HT = [], C = [], tot = 0;
        for (i = 0; i < n; i++) { T.push(c); c += 0.45 + Math.min(1.4, String(l[i + 1] || "").length * 0.035); } S.D = Math.max(S.D, c + 1);
        for (i = 0; i < n; i++) { var me = /^\s*>/.test(l[i]), s = l[i].replace(/^\s*>\s*/, ""), P = comp("VC+ SMS " + (i + 1), 300 * k, 800 * k, S.D, 1 / S.c.frameDuration), t = txt(P, s, 14 * k, 8 * k, 17 * k, BLANC, { f: "SegoeUI", w: 262 * k, il: 22 * k, n: "Message" }), w = Math.min(292 * k, larg(t) + 30 * k), h = haut(t) + 18 * k, f = rr(P, 0, 0, w, h, Math.min(38 * k, h), me ? (o.cEnvoye || [0.043, 0.518, 0.996]) : [0.149, 0.145, 0.165]); P.width = Math.round(w); f.moveToEnd(); P.height = Math.round(h); C.push([P, me]); HT.push(h); tot += h + 8 * k; }
        var sc = K(S, "VC+ SMS"), y0 = 118 * k, y = y0, vue = S.H - 20 * S.u, gauche = S.W / 2 - 190 * k, droite = S.W / 2 + 190 * k; if (o.fond !== false) sol(sc, [0, 0, 0], "Fond");
        var N = sc.layers.addNull(); N.name = "Defilement"; tr(N, "Position").setValue([0, 0]); var ex = "var y=0;", cum = y0;
        for (i = 0; i < n; i++) { cum += HT[i] + 8 * k; if (cum > vue) { ex += "y=" + (cum - vue) + "*0+Math.max(y,0)+(" + Math.min(HT[i] + 8 * k, cum - vue) + ")*ease(time," + T[i] + "," + (T[i] + 0.2) + ",0,1);"; } } tr(N, "Position").expression = ex + "[0,-y]";
        for (i = 0; i < n; i++) {
            var L = sc.layers.add(C[i][0]), m = C[i][1], A = [m ? C[i][0].width : 0, C[i][0].height]; tr(L, "Anchor Point").setValue(A); tr(L, "Position").setValue([m ? droite : gauche, y + HT[i]]); L.parent = N; tr(L, "Scale").expression = RS + "value*rs(time-" + T[i] + ")"; L.motionBlur = true;
            if (!m && i) { var a = T[i] - 0.6; for (j = -1; j < 3; j++) { var D = j < 0 ? rr(sc, gauche, y, 66 * k, 36 * k, 36 * k, [0.149, 0.145, 0.165], "Ecrit (bulle)") : rr(sc, gauche + (16 + j * 13) * k, y + 13.5 * k, 9 * k, 9 * k, 9 * k, [0.66, 0.66, 0.69], "Ecrit (point)"); D.parent = N; op(D, "time>" + a + "&&time<" + T[i] + "?" + (j < 0 ? "100" : "45+55*Math.max(0,Math.sin((time-" + (a + j * 0.14) + ")*9))") + ":0"); } }
            y += HT[i] + 8 * k;
        }
        rr(sc, 0, 0, S.W, 108 * k, 0, [0, 0, 0], "Haut"); photo(sc, S.W / 2 - 28 * k, 18 * k, 56 * k, "Contact"); txt(sc, "Contact", S.W / 2, 94 * k, 13 * k, BLANC, { f: "SegoeUI", j: ParagraphJustification.CENTER_JUSTIFY, n: "Nom du contact" }); return pose(S, sc, "VC+ Conversation SMS");
    };
    V.v2_m9_insta = function (S) {
        var o = S.o, nom = o.pseudo || S.L[0] || "exemple", bio = o.bio || S.L[1] || "", lien = o.lien || S.L[2] || "", k = Math.min(S.H * 0.96 / 520, S.W * 0.9 / 400), t = 1.5, i; S.D = Math.max(S.D, 3); flou(S);
        var C = comp("VC+ Profil", 400 * k, 520 * k, S.D, 1 / S.c.frameDuration), f = sol(C, [0, 0, 0], "Fond"), BL = [0.96, 0.96, 0.96]; rr(C, 0, 0, 400 * k, 520 * k, 44 * k, [0, 0, 0]); f.remove();
        var n = txt(C, nom, 18 * k, 36 * k, 20 * k, BL, { f: "SegoeUI-Bold", n: "Pseudo" }); ic(C, "verifieig", 24 * k + larg(n), 21 * k, 16 * k); ic(C, "anneau", 18 * k, 56 * k, 88 * k); photo(C, 24 * k, 62 * k, 76 * k, nom, o.avatar);
        var q = [[o.pub || "0", "posts"], [o.abo || "921", "followers"], [o.abt || "83", "suivi(e)s"]]; for (i = 0; i < 3; i++) { txt(C, String(q[i][0]), (132 + 88 * i) * k, 98 * k, 17 * k, BL, { f: "SegoeUI-Bold" }); txt(C, q[i][1], (132 + 88 * i) * k, 117 * k, 14 * k, BL, { f: "SegoeUI" }); }
        txt(C, nom, 18 * k, 170 * k, 14 * k, BL, { f: "SegoeUI-Bold", n: "Nom" }); txt(C, bio, 18 * k, 189 * k, 14 * k, BL, { f: "SegoeUI", n: "Bio" }); if (lien) txt(C, lien, 18 * k, 208 * k, 14 * k, [0.88, 0.95, 1], { f: "SegoeUI", n: "Lien" });
        for (i = 0; i < 6; i++) rr(C, (i % 3) * 134 * k, (268 + Math.floor(i / 3) * 134) * k, 132 * k, 132 * k, 0, [0.13 + 0.02 * (i % 3), 0.13, 0.16], "SLOT_Publication " + (i + 1));
        function bt(s, col, a) { var B = comp("VC+ Bouton " + s, 364 * k, 34 * k, S.D, 1 / S.c.frameDuration); rr(B, 0, 0, 364 * k, 34 * k, 18 * k, col); txt(B, s, 182 * k, 22 * k, 14 * k, BLANC, { f: "SegoeUI-Bold", j: ParagraphJustification.CENTER_JUSTIFY }); var L = C.layers.add(B); tr(L, "Position").setValue([200 * k, 238 * k]); op(L, a); return L; }
        clic(bt("Suivre", [0, 0.584, 0.965], "time<" + (t + 0.1) + "?100:0"), t); bt("Suivi(e)", [0.21, 0.21, 0.21], "time<" + (t + 0.1) + "?0:100");
        var sc = K(S, "VC+ Scene profil"); entree(sc, C, S, S.W / 2, S.H / 2, 0.05, 160); if (o.clic !== false) curseur(sc, S, [S.W * 0.84, S.H * 0.93], [S.W / 2 + 40 * k, S.H / 2 - 260 * k + 242 * k], 0.25, t); return pose(S, sc, "VC+ Profil Instagram");
    };
    // tes images : cadre jaune et separation blanche
    function image(S, sub, n) { var F = new File($.global.VC_BIBLIO + "/Assets Numiss/" + sub + "/" + n + ".png"); if (!F.exists) throw "Image introuvable : 2 - Bibliotheque\\Assets Numiss\\" + sub + "\\" + n + ".png"; var L = S.c.layers.add(range(app.project.importFile(new ImportOptions(F)))); L.name = uniq(S.c, "VC+ " + n); cale(S, L); return L; }
    V.v2_plus_cadre = function (S) { var L = image(S, "03 Elements PNG", "cadre jaune"), s = Math.max(S.W / 1920, S.H / 1080) * 100; tr(L, "Scale").setValue([s, s]); tr(L, "Scale").expression = RS + "value*rs(time-inPoint)"; op(L, "linear(outPoint-time,0,.2,0,100)"); return L; };
    V.v2_plus_separation = function (S) { var L = image(S, "03 Elements PNG", "separation blanche"), s = S.H / 1080 * 104; tr(L, "Scale").setValue([s, s]); tr(L, "Position").expression = RS + "value-[0,thisComp.height*1.1*(1-rs(time-inPoint))]"; L.motionBlur = true; return L; };

    var SEUL = { v2_vieilecran2: 1, v2_plus_cadre: 1, v2_plus_separation: 1 };
    return {
        a: function (n) { return !!V[n]; }, seul: function (n) { return !!SEUL[n]; },
        go: function (n, p, orig) {
            var c = app.project ? app.project.activeItem : null; if ($.global._AC) c = $.global._AC; if (!(c && c instanceof CompItem)) throw "Ouvre une composition (clique dans sa timeline).";
            var S = scene(c, p), L = V[n](S, orig), i; for (i = 1; i <= c.numLayers; i++) c.layer(i).selected = false; if (L) L.selected = true; return null;
        }
    };
})();
