// Infra-Orange : outils After Effects pour animer des cases de manga (methode des tutos : parties separees, turbulence,
// clignements, tete sur un nul, ombre "soft light", coloration). Chaque outil = IO_run(id, options) ; un seul Ctrl+Z.
function IO_q(s) { return '"' + String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\r\n|\r|\n/g, "\\n") + '"'; }
function IO_ok(m) { return '{"ok":true,"msg":' + IO_q(m) + '}'; }
function IO_err(m) { return '{"ok":false,"err":' + IO_q(m) + '}'; }
function IO_comp() { var c = app.project ? app.project.activeItem : null; if (!(c && c instanceof CompItem)) throw "Ouvre une composition (clique dans sa timeline)."; return c; }
function IO_sel(c, msg) { var s = [], a = c.selectedLayers; for (var i = 0; i < a.length; i++) if (!(a[i] instanceof CameraLayer || a[i] instanceof LightLayer)) s.push(a[i]); if (!s.length) throw msg || "Selectionne d'abord le ou les calques."; return s; }
function IO_T(L) { return L.property("ADBE Transform Group"); }
function IO_fx(L, m) { return L.property("ADBE Effect Parade").addProperty(m); }
function IO_name(L, base) { var fp = L.property("ADBE Effect Parade"), n = base, k = 1; while (fp.property(n)) { k++; n = base + " " + k; } return n; }
function IO_uniq(c, base) { var n = base, k = 1, f = true; while (f) { f = false; for (var i = 1; i <= c.numLayers; i++) if (c.layer(i).name == n) { f = true; k++; n = base + " " + k; break; } } return n; }
function IO_slider(L, base, v) { var e = IO_fx(L, "ADBE Slider Control"); e.name = IO_name(L, base); e.property(1).setValue(v); return 'effect("' + e.name.replace(/"/g, '\\"') + '")(1)'; }
function IO_byName(fx, re, v) { for (var i = 1; i <= fx.numProperties; i++) { var p = fx.property(i); try { if (re.test(p.name)) { if (v !== undefined) p.setValue(v); return p; } } catch (e) {} } return null; }
function IO_u(c) { return $.global.UP ? $.global.UP.u(c) : Math.min(c.width, c.height) / 1080; }
function IO_box(L, t) {   // boite du contenu dans l'espace du calque
    var r = L.sourceRectAtTime(t, false); return { x: r.left, y: r.top, w: r.width, h: r.height, cx: r.left + r.width / 2, cy: r.top + r.height / 2 };
}
function IO_anchor(c, L, ax, ay) {   // deplace l'ancre (espace calque) sans bouger le calque
    var tr = IO_T(L), A = tr.property("ADBE Anchor Point"), P = tr.property("ADBE Position"), S = tr.property("ADBE Scale");
    if (A.numKeys || P.numKeys || P.dimensionsSeparated) return;
    var a = A.value, p = P.value, s = S.value, na = a.slice(0), np = p.slice(0);
    na[0] = ax; na[1] = ay; np[0] += (ax - a[0]) * s[0] / 100; np[1] += (ay - a[1]) * s[1] / 100;
    A.setValue(na); P.setValue(np);
}
function IO_seed(L) { return (L.index * 7 % 13) / 10; }
var IO_COLORS = { peau: [0.95, 0.78, 0.65], cheveux: [0.17, 0.17, 0.23], vetement: [0.23, 0.31, 0.55] };
var IO_PARTS = { cheveux: "Cheveux", oeil_haut: "Oeil (haut)", oeil_bas: "Oeil (bas)", sourcil: "Sourcil", bouche: "Bouche", main: "Main", vetement: "Vetement", tete: "Tete" };

function IO_do(id, o) {
    var c, s, i, L, u, k = (o.amp || 100) / 100, D = o.dur > 0 ? o.dur : 2;
    // ---------- preparer
    if (id == "comp916" || id == "comp169") {
        var v = id == "comp916", nc = app.project.items.addComp(v ? "IO Manga 9-16" : "IO Manga 16-9", v ? 1080 : 1920, v ? 1920 : 1080, 1, 10, 30);
        nc.bgColor = [0.96, 0.95, 0.92]; nc.openInViewer();
        return "Compo " + (v ? "9:16" : "16:9") + " creee. Importe tes parties avec « Importer ».";
    }
    if (id == "import") {
        c = IO_comp(); var fs = File.openDialog("Choisis la case ou les parties (PNG detoures)", "Images:*.png;*.jpg;*.jpeg;*.psd;*.webp", true);
        if (!fs) throw "Import annule."; if (!(fs instanceof Array)) fs = [fs];
        for (i = fs.length - 1; i >= 0; i--) {
            var it = app.project.importFile(new ImportOptions(fs[i])); L = c.layers.add(it);
            var r = L.sourceRectAtTime(0, false), sc = Math.min(c.width / r.width, c.height / r.height) * 100;
            IO_T(L).property("ADBE Scale").setValue([sc, sc]); IO_T(L).property("ADBE Position").setValue([c.width / 2, c.height / 2]);
        }
        return fs.length + " image(s) importee(s), centrees et ajustees.";
    }
    if (IO_PARTS[id.replace(/^part_/, "")] && /^part_/.test(id)) {
        c = IO_comp(); s = IO_sel(c, "Selectionne le calque de la case (ou du perso) a decouper.");
        var nm = IO_PARTS[id.replace(/^part_/, "")];
        L = s[0].duplicate(); L.name = IO_uniq(c, "IO " + nm); L.label = 11; L.moveBefore(s[0]);
        var b = IO_box(L, c.time), m = L.property("ADBE Mask Parade").addProperty("ADBE Mask Atom"), sh = new Shape();
        sh.vertices = [[b.cx - b.w * 0.15, b.cy - b.h * 0.15], [b.cx + b.w * 0.15, b.cy - b.h * 0.15], [b.cx + b.w * 0.15, b.cy + b.h * 0.15], [b.cx - b.w * 0.15, b.cy + b.h * 0.15]]; sh.closed = true;
        m.property("ADBE Mask Shape").setValue(sh); m.name = nm; m.property("ADBE Mask Feather").setValue([2, 2]);
        L.selected = true; s[0].selected = false;
        return "Partie « " + nm + " » creee au-dessus. Redessine son masque a la plume (double-clic sur le masque), puis anime-la.";
    }
    if (id == "precomp") {
        c = IO_comp(); s = IO_sel(c); var idx = []; for (i = 0; i < s.length; i++) idx.push(s[i].index);
        c.layers.precompose(idx, "IO Personnage", true);
        return "Precompo « IO Personnage » creee (double-clic pour colorier dedans).";
    }
    // ---------- animer (toutes les animations bouclent seules : expressions + reglages en effets)
    c = IO_comp(); u = IO_u(c);
    if (id == "cheveux" || id == "vetement" || id == "vent") {
        s = IO_sel(c);
        for (i = 0; i < s.length; i++) {
            L = s[i];
            if (id == "vent") {
                var ww = IO_fx(L, "ADBE Wave Warp"); ww.name = IO_name(L, "IO Vent");
                IO_byName(ww, /^(wave height|hauteur)/i, Math.round(3 * u * k)); IO_byName(ww, /^(wave width|largeur)/i, Math.round(120 * u)); IO_byName(ww, /^(wave speed|vitesse)/i, 0.6);
                continue;
            }
            var td = IO_fx(L, "ADBE Turbulent Displace"); td.name = IO_name(L, id == "cheveux" ? "IO Cheveux" : "IO Vetement");
            var sp = IO_slider(L, id == "cheveux" ? "IO Vitesse cheveux" : "IO Vitesse vetement", id == "cheveux" ? 90 : 70);
            td.property("ADBE Turbulent Displace-0002").setValue(4 * k); td.property("ADBE Turbulent Displace-0003").setValue(Math.round((id == "cheveux" ? 42 : 52) * u));
            td.property("ADBE Turbulent Displace-0005").expression = 'time*' + sp + '+' + (IO_seed(L) * 100).toFixed(0);
        }
        return (id == "cheveux" ? "Cheveux qui bougent" : (id == "vent" ? "Vent" : "Vetement qui flotte")) + " (turbulence 4, taille " + (id == "cheveux" ? 42 : 52) + ") sur " + s.length + " calque(s). Reglage : vitesse dans les effets.";
    }
    if (id == "clignement" || id == "sourcil") {
        s = IO_sel(c, id == "clignement" ? "Selectionne le ou les calques des yeux." : "Selectionne le ou les sourcils.");
        for (i = 0; i < s.length; i++) {
            L = s[i]; var bb = IO_box(L, c.time);
            var per = IO_slider(L, "IO Intervalle (s)", 3.4);
            var blink = 'var p=Math.max(0.6,' + per + '), t=(time+' + IO_seed(L).toFixed(2) + ')%p, d=0.24, b=t<d?Math.sin(t/d*Math.PI):0;';
            if (id == "clignement") { IO_anchor(c, L, bb.cx, bb.cy); IO_T(L).property("ADBE Scale").expression = blink + ' [value[0], value[1]*(1-0.92*b)]'; }
            else IO_T(L).property("ADBE Position").expression = blink + ' value+[0,' + (6 * u * k).toFixed(1) + '*b]';
        }
        return (id == "clignement" ? "Clignement" : "Sourcils qui suivent le clignement") + " toutes les 3,4 s (reglage IO Intervalle). Mets le meme intervalle aux yeux et aux sourcils.";
    }
    if (id == "respiration") {
        s = IO_sel(c, "Selectionne le corps (ou le perso entier).");
        for (i = 0; i < s.length; i++) { L = s[i]; var b2 = IO_box(L, c.time); IO_anchor(c, L, b2.cx, b2.y + b2.h); IO_T(L).property("ADBE Scale").expression = '[value[0], value[1]*(1+' + (0.012 * k).toFixed(4) + '*Math.sin((time+' + IO_seed(L).toFixed(2) + ')*2*Math.PI/3.2))]'; }
        return "Respiration (1,2 % toutes les 3,2 s, ancre en bas).";
    }
    if (id == "tete") {
        s = IO_sel(c, "Selectionne la tete ET ce qui bouge avec (yeux, sourcils, cheveux).");
        var L0 = s[0], b3 = IO_box(L0, c.time), tr0 = IO_T(L0), sc0 = tr0.property("ADBE Scale").value, a0 = tr0.property("ADBE Anchor Point").value, p0 = tr0.property("ADBE Position").value;
        var nx = p0[0] + (b3.cx - a0[0]) * sc0[0] / 100, ny = p0[1] + (b3.y + b3.h - a0[1]) * sc0[1] / 100;
        var nul = c.layers.addNull(); nul.name = IO_uniq(c, "IO Tete (cou)"); IO_T(nul).property("ADBE Position").setValue([nx, ny]); nul.label = 2;
        for (i = 0; i < s.length; i++) s[i].parent = nul;
        IO_T(nul).property("ADBE Rotate Z").expression = (2.5 * k).toFixed(2) + '*Math.sin(time*2*Math.PI/4)';
        IO_T(nul).property("ADBE Position").expression = 'value+[0,' + (2 * u * k).toFixed(1) + '*Math.sin(time*2*Math.PI/2)]';
        return "Nul « cou » cree et relie a " + s.length + " calque(s) : la tete tourne doucement. Deplace le nul pour changer le pivot. Si un trou apparait au cou, retouche le masque.";
    }
    if (id == "bouche") {
        s = IO_sel(c, "Selectionne le calque de la bouche.");
        var aud = null; for (i = 1; i <= c.numLayers; i++) if (/audio amplitude|amplitude audio/i.test(c.layer(i).name)) aud = c.layer(i);
        for (i = 0; i < s.length; i++) {
            L = s[i]; var b4 = IO_box(L, c.time); IO_anchor(c, L, b4.cx, b4.y);
            IO_T(L).property("ADBE Scale").expression = aud
                ? 'var a=thisComp.layer("' + aud.name + '").effect(1)(1); [value[0], value[1]*(0.55+Math.min(1,a/12)*' + (0.6 * k).toFixed(2) + ')]'
                : 'posterizeTime(8); seedRandom(' + L.index + ',false); [value[0], value[1]*(0.55+random()*' + (0.6 * k).toFixed(2) + ')]';
        }
        return aud ? "Bouche synchronisee sur « " + aud.name + " »." : "Bouche qui parle (automatique). Pour suivre ta voix : clic droit sur l'audio > Assistant d'images cles > Convertir l'audio en images cles, puis relance.";
    }
    if (id == "main") {
        s = IO_sel(c, "Selectionne la main (mets l'ancre au poignet avec l'outil Deplacement arriere-plan).");
        for (i = 0; i < s.length; i++) IO_T(s[i]).property("ADBE Rotate Z").expression = 'value+' + (3 * k).toFixed(1) + '*Math.sin((time+' + IO_seed(s[i]).toFixed(2) + ')*Math.PI*1.2)';
        return "Main qui bouge (rotation douce autour de l'ancre).";
    }
    // ---------- camera & profondeur
    if (id == "parallax") {
        s = IO_sel(c, "Selectionne les calques du decor et du perso (le plus haut = le plus proche).");
        var n = s.length; s.sort(function (a, b) { return a.index - b.index; });
        for (i = 0; i < n; i++) { L = s[i]; L.threeDLayer = true; var z = (i - (n - 1)) * -220 * u; var pp = IO_T(L).property("ADBE Position").value; IO_T(L).property("ADBE Position").setValue([pp[0], pp[1], -z]); var f = 1 + (-z) / (2666 * u); var ss = IO_T(L).property("ADBE Scale").value; IO_T(L).property("ADBE Scale").setValue([ss[0] * f, ss[1] * f, 100]); }
        var cam = c.layers.addCamera(IO_uniq(c, "IO Camera"), [c.width / 2, c.height / 2]);
        var cp = cam.property("ADBE Transform Group").property("ADBE Position"), cv = cp.value;
        cp.setValueAtTime(c.time, cv); cp.setValueAtTime(c.time + D, [cv[0] + 40 * u * k, cv[1], cv[2] + 160 * u * k]);
        try { var ez = [new KeyframeEase(0, 60)]; cp.setTemporalEaseAtKey(1, ez, ez); cp.setTemporalEaseAtKey(2, ez, ez); } catch (e) {}
        return "Profondeur : " + n + " plans en 3D + camera qui avance sur la Duree. Plus de profondeur : ecarte les Z.";
    }
    if (id == "pan_v" || id == "pan_h" || id == "zoom_lent") {
        s = IO_sel(c, "Selectionne la planche / la case.");
        for (i = 0; i < s.length; i++) {
            L = s[i]; var tr = IO_T(L), t0 = c.time;
            if (id == "zoom_lent") { var S = tr.property("ADBE Scale"), v0 = S.value; S.setValueAtTime(t0, v0); S.setValueAtTime(t0 + D, [v0[0] * (1 + 0.08 * k), v0[1] * (1 + 0.08 * k)]); }
            else { var P = tr.property("ADBE Position"), q0 = P.value, d = id == "pan_v" ? [0, -0.25 * c.height * k] : [-0.25 * c.width * k, 0]; P.setValueAtTime(t0, q0); P.setValueAtTime(t0 + D, [q0[0] + d[0], q0[1] + d[1]]); }
        }
        return (id == "zoom_lent" ? "Zoom lent +8 %" : "Balayage de la planche") + " sur la Duree.";
    }
    if (id == "impact") {
        var a2 = c.layers.addSolid([1, 1, 1], IO_uniq(c, "IO Impact"), c.width, c.height, 1); a2.adjustmentLayer = true; a2.inPoint = c.time; a2.outPoint = c.time + 4 * c.frameDuration;
        IO_fx(a2, "ADBE Invert"); try { var th = IO_fx(a2, "ADBE Threshold2"); th.property(1).setValue(128); } catch (e) {}
        IO_T(a2).property("ADBE Opacity").expression = 'Math.floor((time-inPoint)/thisComp.frameDuration)%2==0?100:0';
        return "Image d'impact (noir et blanc inverse, 4 images) a la tete de lecture.";
    }
    if (id == "lignes") {
        var sl = c.layers.addShape(); sl.name = IO_uniq(c, "IO Lignes de vitesse"); IO_T(sl).property("ADBE Position").setValue([c.width / 2, c.height / 2]);
        var g = sl.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group"); g.name = "lignes";
        var pth = g.property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Group"), shp = new Shape(), R = Math.max(c.width, c.height);
        shp.vertices = [[0, -0.42 * R], [3 * u, -R], [-3 * u, -R]]; shp.closed = true; pth.property("ADBE Vector Shape").setValue(shp);
        g.property("ADBE Vectors Group").addProperty("ADBE Vector Graphic - Fill").property("ADBE Vector Fill Color").setValue([0, 0, 0, 1]);
        var rp = g.property("ADBE Vectors Group").addProperty("ADBE Vector Filter - Repeater"); rp.property("ADBE Vector Repeater Copies").setValue(90);
        rp.property("ADBE Vector Repeater Transform").property("ADBE Vector Repeater Rotation").setValue(4);
        rp.property("ADBE Vector Repeater Transform").property("ADBE Vector Repeater Position").setValue([0, 0]);
        IO_T(sl).property("ADBE Rotate Z").expression = 'posterizeTime(12); random(0,4)';
        IO_T(sl).property("ADBE Scale").expression = 'posterizeTime(12); var s=100+random(-6,6); [s,s]';
        sl.inPoint = c.time; sl.outPoint = c.time + D;
        return "Lignes de concentration (manga), qui vibrent a 12 i/s. Change la couleur dans le contenu du calque.";
    }
    // ---------- style manga
    if (id == "ombre") {
        s = IO_sel(c, "Selectionne le perso (precompo).");
        for (i = 0; i < s.length; i++) {
            L = s[i]; var d2 = L.duplicate(); d2.name = IO_uniq(c, "IO Ombre " + L.name); d2.moveBefore(L);
            var ds = IO_fx(d2, "ADBE Drop Shadow"); ds.property("ADBE Drop Shadow-0001").setValue([0.85, 0.05, 0.08, 1]);
            ds.property("ADBE Drop Shadow-0004").setValue(Math.round(18 * u)); ds.property("ADBE Drop Shadow-0005").setValue(Math.round(28 * u)); IO_byName(ds, /shadow only|ombre seule/i, 1);
            var smt = IO_fx(d2, "ADBE Set Matte3"); try { smt.property(1).setValue(L.index); } catch (e) {}
            d2.blendingMode = BlendingMode.SOFT_LIGHT;
        }
        return "Ombre dramatique rouge en lumiere douce au-dessus du perso (couleur et distance dans l'effet Ombre portee).";
    }
    if (/^teinte_/.test(id)) {
        s = IO_sel(c, "Selectionne la partie a colorier."); var col = IO_COLORS[id.substr(7)];
        for (i = 0; i < s.length; i++) { var tn = IO_fx(s[i], "ADBE Tint"); tn.name = IO_name(s[i], "IO Couleur " + id.substr(7)); tn.property(1).setValue([0, 0, 0, 1]); tn.property(2).setValue([col[0], col[1], col[2], 1]); tn.property(3).setValue(100); }
        return "Teinte appliquee (le noir reste noir, le blanc prend la couleur). Change la couleur avec la pipette de l'effet Teinte.";
    }
    if (id == "contour") {
        s = IO_sel(c, "Selectionne le perso.");
        for (i = 0; i < s.length; i++) {
            L = s[i]; var d3 = L.duplicate(); d3.name = IO_uniq(c, "IO Contour " + L.name); d3.moveAfter(L);
            var fl = IO_fx(d3, "ADBE Fill"); fl.property("ADBE Fill-0002").setValue([1, 1, 1, 1]);
            var mm = IO_fx(d3, "ADBE Minimax"); mm.property("ADBE Minimax-0001").setValue(2); mm.property("ADBE Minimax-0002").setValue(Math.round(8 * u * k)); mm.property("ADBE Minimax-0003").setValue(1);
        }
        return "Contour blanc (autocollant) sous le perso.";
    }
    if (id == "lumiere") {
        var lr = c.layers.addSolid([1, 1, 1], IO_uniq(c, "IO Lumiere"), c.width, c.height, 1); lr.adjustmentLayer = true;
        var gl = IO_fx(lr, "ADBE Glo2"); gl.property("ADBE Glo2-0002").setValue(60); gl.property("ADBE Glo2-0003").setValue(Math.round(40 * u)); gl.property("ADBE Glo2-0004").setValue(0.8 * k);
        try { var ray = IO_fx(lr, "CC Light Rays"); IO_byName(ray, /^(intensity|intensit)/i, 60 * k); } catch (e) {}
        return "Lumiere (glow doux + rayons) sur un calque d'effets.";
    }
    throw "Outil inconnu : " + id;
}
function IO_run(id, optStr) {
    var o = {}; try { o = eval("(" + optStr + ")") || {}; } catch (e) {}
    app.beginUndoGroup("Infra-Orange - " + id);
    try { var m = IO_do(id, o); return IO_ok(m + " (Ctrl+Z pour annuler)"); }
    catch (e) { return IO_err(String(e.message || e) + (e.line ? " (ligne " + e.line + ")" : "")); }
    finally { app.endUndoGroup(); }
}
