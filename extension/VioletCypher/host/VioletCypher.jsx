// =====================================================================
//  Violet Cypher v5.8  -  kit de montage pour clips / videos YouTube
//  After Effects 2023+  (export .mogrt pour Premiere Pro)
//
//  Principe : chaque element cree porte des controles "MK ..." dans
//  Controles d'effets (couleurs, direction, vitesse, taille...).
//  Tout reste modifiable apres coup, et ces memes controles deviennent
//  les reglages du modele .mogrt dans Premiere (Objets graphiques essentiels).
//
//  Installation (panneau ancrable) :
//   %APPDATA%\Adobe\After Effects\<version>\Scripts\ScriptUI Panels\Violet Cypher.jsx
//   puis redemarrer AE > Fenetre > Violet Cypher.jsx
//  Ne renomme pas les effets "MK ..." (les expressions les utilisent).
// =====================================================================

(function (thisObj) {

    var VERSION = "V.1.1";
    var APPNAME = "Violet Cypher";
    var SET = "MotionKit3";   // garde l'ancien nom : tes reglages enregistres sont conserves
    // ligne de statut du panneau (remplace les alert() non bloquants) ; sans panneau -> alert
    var SAY = null, SAID = false;
    function say(msg, err) { SAID = true; if (SAY) SAY(String(msg), !!err); else alert(APPNAME + " : " + msg); }
    // charge par l'extension HTML ? (drapeau a usage unique : le panneau ScriptUI n'est pas affecte)
    var HEADLESS = !!$.global.MK_HEADLESS; $.global.MK_HEADLESS = false;

    // ================================================================ reglages persistants
    function loadCol(k, d) {
        try {
            if (app.settings.haveSetting(SET, k)) {
                var a = app.settings.getSetting(SET, k).split(",");
                return [parseFloat(a[0]), parseFloat(a[1]), parseFloat(a[2])];
            }
        } catch (e) {}
        return d;
    }
    function saveCol(k, c) { try { app.settings.saveSetting(SET, k, c.join(",")); } catch (e) {} }
    function loadStr(k, d) { try { if (app.settings.haveSetting(SET, k)) return app.settings.getSetting(SET, k); } catch (e) {} return d; }
    function saveStr(k, v) { try { app.settings.saveSetting(SET, k, String(v)); } catch (e) {} }

    var WH = [1, 1, 1], BK = [0, 0, 0];
    // v7.5 : couleurs reglables pour les effets qui avaient des couleurs figees (VC_COLMAP : couleur d'origine -> couleur choisie)
    var VC_COLMAP = null;
    function vcColKey(c) { return Math.round(c[0] * 100) + "," + Math.round(c[1] * 100) + "," + Math.round(c[2] * 100); }
    function vcCol(c) { if (!VC_COLMAP || !c || !(c instanceof Array)) return c; var r = VC_COLMAP[vcColKey(c)]; return r ? [r[0], r[1], r[2]] : c; }
    // v7.0 : dossier du projet sur le Bureau ("Violet Cypher 7.0", ancien nom "Violet Cypher" accepte)
    function VC_ROOT() {
        var d = Folder.desktop.fsName, n = ["Violet Cypher 7.0", "Violet Cypher"];
        for (var i = 0; i < n.length; i++) if (new Folder(d + "/" + n[i] + "/2 - Bibliotheque").exists) return d + "/" + n[i];
        return d + "/" + n[0];
    }

    // ================================================================ utilitaires
    function comp() {
        var c = app.project.activeItem;
        if (!(c && c instanceof CompItem)) { say("ouvre d'abord une composition (clique dans sa timeline).", true); return null; }
        return c;
    }
    function sel(c) {
        var s = c.selectedLayers;
        if (!s.length) { say("selectionne au moins un calque dans la timeline.", true); return null; }
        return s;
    }
    function T(l) { return l.property("ADBE Transform Group"); }
    function fx(l, m) { return l.property("ADBE Effect Parade").addProperty(m); }
    function setP(e, i, v) { try { e.property(i).setValue(v); return true; } catch (err) { return false; } }
    function c4(c) { return [c[0], c[1], c[2], 1]; }
    function E(name) { return 'effect("' + name + '")(1)'; }
    function PE(name) { return 'parent.effect("' + name + '")(1)'; }
    var CTRL = { slider: "ADBE Slider Control", color: "ADBE Color Control", angle: "ADBE Angle Control", check: "ADBE Checkbox Control" };
    function ctrl(l, type, name, val) {
        var e = fx(l, CTRL[type]);
        e.name = name;
        if (val !== undefined) {
            if (type == "color") setP(e, CTRL[type] + "-0001", c4(vcCol(val)));
            else if (type == "check") setP(e, CTRL[type] + "-0001", val ? 1 : 0);
            else setP(e, CTRL[type] + "-0001", val);
        }
        return e;
    }
    function uniq(c, base) {
        var n = base, k = 1;
        while (true) {
            var found = false;
            for (var i = 1; i <= c.numLayers; i++) if (c.layer(i).name == n) { found = true; break; }
            if (!found) return n;
            k++; n = base + " " + k;
        }
    }
    function trim(s) { return String(s).replace(/^\s+|\s+$/g, ""); }
    function lines(str) {
        var raw = String(str).split(/\r\n|\r|\n/), out = [];
        for (var i = 0; i < raw.length; i++) { var s = trim(raw[i]); if (s.length) out.push(s); }
        return out;
    }
    function num(edit, def) { var v = parseFloat(String(edit.text).replace(",", ".")); return (isNaN(v) || v <= 0) ? def : v; }
    function ease(prop, infl) {
        try {
            var t = prop.propertyValueType, n = 1;
            if (t == PropertyValueType.ThreeD) n = 3; else if (t == PropertyValueType.TwoD) n = 2;
            var e = [];
            for (var i = 0; i < n; i++) e.push(new KeyframeEase(0, infl));
            for (var k = 1; k <= prop.numKeys; k++) prop.setTemporalEaseAtKey(k, e, e);
        } catch (err) {}
    }
    function timeRange(l, c, start, dur) {
        l.startTime = 0;
        var s = Math.max(0, Math.min(start, c.duration - 0.1));
        l.inPoint = s;
        l.outPoint = Math.min(c.duration, s + dur);
    }
    function diag(c) { return Math.sqrt(c.width * c.width + c.height * c.height); }
    function confirmExpr(p, what) {
        if (p.expression && p.expressionEnabled) return confirm(APPNAME + " : " + what + " a deja une expression. La remplacer ?");
        return true;
    }

    // ---------------------------------------------------------------- formes
    function grp(parentLayerOrGroup, name) {
        var root = parentLayerOrGroup.property("ADBE Root Vectors Group");
        var cont = root ? root : parentLayerOrGroup.property("ADBE Vectors Group");
        var g = cont.addProperty("ADBE Vector Group"); g.name = name; return g;
    }
    function C(g) { return g.property("ADBE Vectors Group"); }
    function GT(g) { return g.property("ADBE Vector Transform Group"); }
    function rect(g, s, p, r) {
        var x = C(g).addProperty("ADBE Vector Shape - Rect");
        x.property("ADBE Vector Rect Size").setValue(s);
        x.property("ADBE Vector Rect Position").setValue(p);
        if (r) x.property("ADBE Vector Rect Roundness").setValue(r);
        return x;
    }
    function ellipse(g, s, p) {
        var x = C(g).addProperty("ADBE Vector Shape - Ellipse");
        x.property("ADBE Vector Ellipse Size").setValue(s);
        x.property("ADBE Vector Ellipse Position").setValue(p);
        return x;
    }
    function path(g, v, closed) {
        var p = C(g).addProperty("ADBE Vector Shape - Group");
        var s = new Shape(); s.vertices = v; s.closed = closed;
        p.property("ADBE Vector Shape").setValue(s); return p;
    }
    function fill(g, col, expr) {
        var f = C(g).addProperty("ADBE Vector Graphic - Fill");
        var p = f.property("ADBE Vector Fill Color");
        p.setValue(c4(vcCol(col || WH)));
        if (expr) p.expression = expr;
        return f;
    }
    function stroke(g, col, w, colExpr, wExpr) {
        var s = C(g).addProperty("ADBE Vector Graphic - Stroke");
        s.property("ADBE Vector Stroke Color").setValue(c4(vcCol(col || WH)));
        s.property("ADBE Vector Stroke Width").setValue(w);
        if (colExpr) s.property("ADBE Vector Stroke Color").expression = colExpr;
        if (wExpr) s.property("ADBE Vector Stroke Width").expression = wExpr;
        return s;
    }
    function repeater(g, copiesExpr, posExpr, rotExpr) {
        var r = C(g).addProperty("ADBE Vector Filter - Repeater");
        var tr = r.property("ADBE Vector Repeater Transform");
        r.property("ADBE Vector Repeater Copies").expression = copiesExpr;
        tr.property("ADBE Vector Repeater Position").expression = posExpr;
        if (rotExpr) tr.property("ADBE Vector Repeater Rotation").expression = rotExpr;
        return r;
    }
    function adjust(c, name, start, dur) {
        var l = c.layers.addSolid(WH, uniq(c, name), c.width, c.height, c.pixelAspect);
        l.adjustmentLayer = true;
        l.label = 5;
        timeRange(l, c, start, dur);
        return l;
    }

    // ---------------------------------------------------------------- texte
    var FONT_BOLD = ["Montserrat-Black", "Poppins-Black", "Poppins-ExtraBold", "Rubik-Black", "Rubik-Bold", "Arial-BoldMT"];
    var FONT_PIXEL = ["PressStart2P-Regular", "Minecraftia-Regular", "MinecraftRegular", "VT323-Regular", "Consolas-Bold", "Consolas"];
    var FONT_MONO = ["Consolas-Bold", "Consolas", "CourierNewPS-BoldMT", "Arial-BoldMT"];
    var FONT_OVERRIDE = "";
    // v6.2 : polices de Numiss (installees par 5 - Installer\3 - Polices) : nom PostScript a taper dans le champ Police
    var FONT_NUMISS = [["Montserrat-Black", "Titres (Montserrat Black)"], ["Montserrat-BlackItalic", "Titres penches"], ["Montserrat-ExtraBold", "Libelles"],
        ["LilitaOne", "Sous-titres (Lilita One)"], ["Fredoka-Bold", "Logo arrondi (Fredoka)"], ["PixelifySans-Bold", "Pixel (Pixelify Sans)"], ["PressStart2P-Regular", "Pixel arcade"],
        ["MPLUS1p-Black", "Japonais / cartes Smash (M PLUS 1p)"], ["CinzelRoman-Black", "Titre epique (Cinzel)"], ["Bevan-Regular", "Nom de perso (Bevan)"], ["FiraSans-Regular", "Narration BD (Fira Sans)"]];
    function pickFont(list) {
        if (FONT_OVERRIDE) return FONT_OVERRIDE;
        try {
            for (var i = 0; i < list.length; i++)
                if (app.fonts.getFontsByPostScriptName(list[i]).length) return list[i];
        } catch (err) {}
        return list[list.length - 1];
    }
    function mkText(c, str, o) {
        var t = c.layers.addText(String(str).replace(/\r\n|\n/g, "\r"));
        var sp = t.property("ADBE Text Properties").property("ADBE Text Document");
        var d = sp.value;
        d.resetCharStyle();
        d.fontSize = o.size;
        try { d.font = o.font; } catch (err) {}
        d.applyFill = true; d.fillColor = vcCol(o.fill || WH);
        if (o.stroke) { d.applyStroke = true; d.strokeColor = vcCol(o.stroke); d.strokeWidth = o.sw; d.strokeOverFill = false; }
        else d.applyStroke = false;
        if (o.tracking) d.tracking = o.tracking;
        d.justification = o.just || ParagraphJustification.CENTER_JUSTIFY;
        sp.setValue(d);
        var anc = o.anchor || "center";
        var ax = { center: "r.left+r.width/2", left: "r.left", right: "r.left+r.width" }[anc.split("-")[0]];
        var ay = (anc.indexOf("top") > 0) ? "r.top" : ((anc.indexOf("bottom") > 0) ? "r.top+r.height" : "r.top+r.height/2");
        T(t).property("ADBE Anchor Point").expression = "var r=sourceRectAtTime(time,false);[" + ax + "," + ay + "]";
        return t;
    }
    function textAnimator(t, name) {
        var an = t.property("ADBE Text Properties").property("ADBE Text Animators").addProperty("ADBE Text Animator");
        an.name = name;
        return an;
    }
    function animProp(an, match, val, expr) {
        var p = an.property("ADBE Text Animator Properties").addProperty(match);
        if (val !== undefined) try { p.setValue(val); } catch (e) {}
        if (expr) p.expression = expr;
        return p;
    }
    function wordSelector(an, start, end) {
        var s = an.property("ADBE Text Selectors").addProperty("ADBE Text Selector");
        try {
            var adv = s.property("ADBE Text Range Advanced");
            adv.property("ADBE Text Range Units").setValue(2);
            adv.property("ADBE Text Range Type2").setValue(3);
            s.property("ADBE Text Index Start").setValue(start);
            s.property("ADBE Text Index End").setValue(end);
        } catch (err) {}
        return s;
    }
    function fullSelector(an) { return an.property("ADBE Text Selectors").addProperty("ADBE Text Selector"); }
    // Drop Shadow : opacite 0-255 selon les versions, 0-100 % pour d'autres
    function shadow(l, opPct, dist, soft, col, colExpr) {
        var s = fx(l, "ADBE Drop Shadow");
        if (col) setP(s, "ADBE Drop Shadow-0001", c4(col));
        if (colExpr) try { s.property("ADBE Drop Shadow-0001").expression = colExpr; } catch (e) {}
        if (!setP(s, "ADBE Drop Shadow-0002", opPct * 2.55)) setP(s, "ADBE Drop Shadow-0002", opPct);
        setP(s, "ADBE Drop Shadow-0003", 135); setP(s, "ADBE Drop Shadow-0004", dist); setP(s, "ADBE Drop Shadow-0005", soft);
        return s;
    }
    // pop elastique (entree) + retrecissement rapide en sortie
    function POP(delayExpr, kExpr) {
        return "var t=time-inPoint-(" + (delayExpr || "0") + ");" +
            "var x=Math.min(1,t/0.18)-1; var f=t<0?0:1+2.3*x*x*x+1.3*x*x;" +
            "var o=outPoint-time; if(o<0.1){f*=Math.max(0,o/0.1);}" +
            "value*f*(" + (kExpr || "1") + ")";
    }

    // ================================================================ 1) FONDS ANIMES
    // types : Damier, Rayures, Pois, Grille, Rayons
    var NB = 'var s=Math.max(6,' + E("MK Taille") + '); var n=Math.min(70,Math.ceil(Math.sqrt(thisComp.width*thisComp.width+thisComp.height*thisComp.height)*2.4/(2*s))+2);';
    var MOVE = 'var s=Math.max(6,' + E("MK Taille") + '), sp=' + E("MK Vitesse") + ';' +
        'var a=degreesToRadians(' + E("MK Direction") + '-' + E("MK Rotation") + '); var p=2*s;' +
        'function m(v){return ((v%p)+p)%p;} [m(time*sp*Math.cos(a)), m(time*sp*Math.sin(a))]';
    var RATIO = 'Math.max(2,Math.min(98,' + E("MK Epaisseur %") + '))/100';

    function bgPattern(c, type, c1, c2) {
        var l = c.layers.addShape();
        l.name = uniq(c, "MK Fond " + type);
        l.label = 11;
        ctrl(l, "color", "MK Couleur 1", c1);
        ctrl(l, "color", "MK Couleur 2", c2);
        if (type == "Rayons") ctrl(l, "slider", "MK Nombre", 18);
        else ctrl(l, "slider", "MK Taille", type == "Grille" ? 120 : 90);
        if (type != "Rayons" && type != "Damier") ctrl(l, "slider", "MK Epaisseur %", 50);
        ctrl(l, "slider", "MK Vitesse", type == "Rayons" ? 20 : 60);
        if (type != "Rayons") ctrl(l, "angle", "MK Direction", 45);
        ctrl(l, "angle", "MK Rotation", type == "Rayures" ? -30 : 0);
        ctrl(l, "slider", "MK Inclinaison 3D", 0);
        ctrl(l, "slider", "MK Flou", 0);
        ctrl(l, "slider", "MK Vignette", 40);
        ctrl(l, "check", "MK Tunnel", false);

        var g = grp(l, "motif");
        var c2e = E("MK Couleur 2");
        if (type == "Damier") {
            var a = rect(g, [90, 90], [45, 45]);
            a.property("ADBE Vector Rect Size").expression = NB + '[s,s]';
            a.property("ADBE Vector Rect Position").expression = NB + '[s/2,s/2]';
            var b = rect(g, [90, 90], [135, 135]);
            b.property("ADBE Vector Rect Size").expression = NB + '[s,s]';
            b.property("ADBE Vector Rect Position").expression = NB + '[1.5*s,1.5*s]';
            fill(g, c2, c2e);
            repeater(g, NB + 'n', NB + '[2*s,0]');
            repeater(g, NB + 'n', NB + '[0,2*s]');
        } else if (type == "Rayures") {
            var r = rect(g, [100, 100], [0, 0]);
            r.property("ADBE Vector Rect Size").expression = NB + 'var k=' + RATIO + '; [2*s*n, 2*s*k]';
            r.property("ADBE Vector Rect Position").expression = NB + 'var k=' + RATIO + '; [s*n, s*k]';
            fill(g, c2, c2e);
            repeater(g, NB + 'n', NB + '[0,2*s]');
        } else if (type == "Pois") {
            var e1 = ellipse(g, [40, 40], [45, 45]);
            e1.property("ADBE Vector Ellipse Size").expression = NB + 'var d=s*' + RATIO + '*1.6; [d,d]';
            e1.property("ADBE Vector Ellipse Position").expression = NB + '[s/2,s/2]';
            var e2 = ellipse(g, [40, 40], [135, 135]);
            e2.property("ADBE Vector Ellipse Size").expression = NB + 'var d=s*' + RATIO + '*1.6; [d,d]';
            e2.property("ADBE Vector Ellipse Position").expression = NB + '[1.5*s,1.5*s]';
            fill(g, c2, c2e);
            repeater(g, NB + 'n', NB + '[2*s,0]');
            repeater(g, NB + 'n', NB + '[0,2*s]');
        } else if (type == "Grille") {
            var gh = grp(g, "lignes H");
            var rh = rect(gh, [100, 4], [0, 0]);
            rh.property("ADBE Vector Rect Size").expression = NB + 'var w=Math.max(1,s*' + RATIO + '*0.25); [2*s*n, w]';
            rh.property("ADBE Vector Rect Position").expression = NB + '[s*n, 0]';
            fill(gh, c2, c2e);
            repeater(gh, NB + '2*n', NB + '[0,s]');
            var gv = grp(g, "lignes V");
            var rv = rect(gv, [4, 100], [0, 0]);
            rv.property("ADBE Vector Rect Size").expression = NB + 'var w=Math.max(1,s*' + RATIO + '*0.25); [w, 2*s*n]';
            rv.property("ADBE Vector Rect Position").expression = NB + '[0, s*n]';
            fill(gv, c2, c2e);
            repeater(gv, NB + '2*n', NB + '[s,0]');
        } else if (type == "Rayons") {
            var pr = path(g, [[0, 0], [100, -10], [100, 10]], true);
            pr.property("ADBE Vector Shape").expression =
                'var n=Math.max(3,Math.round(' + E("MK Nombre") + ')); var a=Math.PI/n; var R=thisComp.width+thisComp.height;' +
                'createPath([[0,0],[R*Math.cos(-a/2),R*Math.sin(-a/2)],[R*Math.cos(a/2),R*Math.sin(a/2)]],[],[],true)';
            fill(g, c2, c2e);
            repeater(g, 'Math.max(3,Math.round(' + E("MK Nombre") + '))', '[0,0]', '360/Math.max(3,Math.round(' + E("MK Nombre") + '))');
        }
        if (type == "Rayons") {
            GT(g).property("ADBE Vector Rotation").expression = 'time*' + E("MK Vitesse");
        } else {
            GT(g).property("ADBE Vector Anchor").expression = NB + '[s*n,s*n]';
            GT(g).property("ADBE Vector Position").expression = MOVE;
        }

        var gf = grp(l, "fond");
        var rf = rect(gf, [100, 100], [0, 0]);
        rf.property("ADBE Vector Rect Size").expression = '[thisComp.width,thisComp.height]*6';
        fill(gf, c1, E("MK Couleur 1"));

        l.threeDLayer = true;
        T(l).property("ADBE Position").setValue([c.width / 2, c.height / 2, 0]);
        T(l).property("ADBE Rotate Z").expression = E("MK Rotation");
        T(l).property("ADBE Rotate X").expression = E("MK Inclinaison 3D");

        var pc = fx(l, "ADBE Polar Coordinates");
        setP(pc, "ADBE Polar Coordinates-0002", 1);
        try { pc.property("ADBE Polar Coordinates-0001").expression = E("MK Tunnel") + '*100'; } catch (e) {}
        var bl = fx(l, "ADBE Gaussian Blur 2");
        setP(bl, "ADBE Gaussian Blur 2-0003", 1);
        try { bl.property("ADBE Gaussian Blur 2-0001").expression = E("MK Flou"); } catch (e) {}
        var vg = fx(l, "CC Vignette");
        try { vg.property("CS Vignette-0001").expression = E("MK Vignette"); } catch (e) {}
        l.moveToEnd();
        return l;
    }

    // ================================================================ 2) SOUS-TITRES
    // styles : gras (contour colore), boite (fond colore), pixel, propre
    // anims  : pop, glisse, motamot, machine
    function subtitle(c, txt, o) {
        // v5.6 : tailles proportionnelles a la compo (u = 1 en 1080p, 2 en 4K) ; style "reaction" = ex-"Sous-titres de reaction"
        var style = o.style, H = c.height, t, u = Math.min(c.width, c.height) / 1080;
        if (style == "gras") t = mkText(c, txt, { size: Math.round(80 * u), font: pickFont(FONT_BOLD), fill: WH, stroke: o.col, sw: Math.round(14 * u) });
        else if (style == "boite") t = mkText(c, txt, { size: Math.round(62 * u), font: pickFont(FONT_BOLD), fill: WH });
        else if (style == "pixel") t = mkText(c, txt, { size: Math.round(54 * u), font: pickFont(FONT_PIXEL), fill: WH, tracking: 10 });
        else if (style == "reaction") t = mkText(c, txt, { size: Math.round(64 * u), font: pickFont(["Montserrat-BlackItalic", "Poppins-BlackItalic", "Poppins-BoldItalic", "Arial-BoldItalicMT"]), fill: WH, stroke: o.col, sw: Math.round(9 * u) });
        else t = mkText(c, txt, { size: Math.round(70 * u), font: pickFont(FONT_BOLD), fill: WH });
        t.name = uniq(c, "MK ST " + txt.substr(0, 20));
        t.label = 9;
        ctrl(t, "color", "MK Couleur", o.col);
        ctrl(t, "color", "MK Couleur mots", o.keyCol);
        ctrl(t, "slider", "MK Taille %", 100);

        var defY = { gras: 0.69, boite: 0.72, pixel: 0.745, propre: 0.8, reaction: 0.86 }[style] || 0.8;
        T(t).property("ADBE Position").setValue([c.width / 2, H * (o.ypct > 0 ? o.ypct / 100 : defY)]);

        if (style == "gras" || style == "reaction") {
            var ac = textAnimator(t, "Couleur contour");
            animProp(ac, "ADBE Text Stroke Color", c4(o.col), E("MK Couleur"));
            fullSelector(ac);
            if (style == "gras") shadow(t, 100, 9 * u, 0, null, 'var k=' + E("MK Couleur") + '; [k[0]*0.5,k[1]*0.5,k[2]*0.5,1]');
            else shadow(t, 60, 5 * u, 8 * u);
        } else if (style == "pixel") {
            shadow(t, 80, 5 * u, 6 * u);
        } else if (style == "propre") {
            shadow(t, 70, 4 * u, 18 * u);
        }

        // mots cles colores
        var idx = keyIndexes(txt, o.keys);
        if (idx.length) {
            var ak = textAnimator(t, "Mots cles");
            animProp(ak, "ADBE Text Fill Color", c4(o.keyCol), E("MK Couleur mots"));
            for (var i = 0; i < idx.length; i++) wordSelector(ak, idx[i], idx[i] + 1);
        }

        // animation
        var k = E("MK Taille %") + "/100";
        if (o.anim == "pop") {
            // reference (Numiss, 30 i/s) : entree en 3 images, depassement ~5 %, stable a l'image 5, flou de mouvement sur les 2 premieres
            T(t).property("ADBE Scale").expression = POP("0", k);
            var bz = fx(t, "ADBE Gaussian Blur 2"); setP(bz, "ADBE Gaussian Blur 2-0003", 0);
            try { bz.property("ADBE Gaussian Blur 2-0001").expression = 'var t=time-inPoint; t<0.07?' + (14 * u).toFixed(1) + '*(1-t/0.07):0'; } catch (e) {}
        } else {
            T(t).property("ADBE Scale").expression = "value*" + k;
            if (o.anim == "glisse") {
                // montee courte et amortie (une seule oscillation) au lieu du ressort qui rebondissait 2 fois
                T(t).property("ADBE Position").expression = 'var t=time-inPoint; var x=Math.min(1,Math.max(0,t/0.22)); var q=1-(1+2.2*Math.pow(x-1,3)+1.2*Math.pow(x-1,2)); value+[0,' + Math.round(90 * u) + '*q]';
                T(t).property("ADBE Opacity").expression = 'Math.min(linear(time-inPoint,0,0.08,0,100), linear(outPoint-time,0,0.07,0,100))';
            } else if (o.anim == "motamot") {
                // mot a mot par selecteur de mots : la phrase ne se recentre plus a chaque mot
                var nw = String(txt).split(/\s+/).length;
                var am = textAnimator(t, "Mot a mot"); animProp(am, "ADBE Text Opacity", 0);
                var sm = fullSelector(am);
                try { sm.property("ADBE Text Range Advanced").property("ADBE Text Range Type2").setValue(3); } catch (e) {}
                sm.property("ADBE Text Percent Start").expression = 'Math.min(100,100*(Math.floor(Math.max(0,time-inPoint)*' + o.wps + ')+1)/' + Math.max(1, nw) + ')';
            } else if (o.anim == "machine") {
                v2Reveal(t, 0, 30);
            }
        }

        if (style == "boite") {
            var b = c.layers.addShape(); b.name = uniq(c, "MK ST boite");
            var g = grp(b, "boite");
            var rr = rect(g, [100, 40], [0, 0], Math.round(18 * u));
            rr.property("ADBE Vector Rect Size").expression = 'var r=parent.sourceRectAtTime(time,false); [r.width+' + Math.round(56 * u) + ', r.height+' + Math.round(30 * u) + ']';
            rr.property("ADBE Vector Rect Position").expression = 'var r=parent.sourceRectAtTime(time,false); [r.left+r.width/2, r.top+r.height/2]';
            fill(g, o.col, PE("MK Couleur"));
            shadow(b, 45, 8 * u, 16 * u);
            b.moveAfter(t);
            b.parent = t;
            T(b).property("ADBE Anchor Point").setValue([0, 0]);
            T(b).property("ADBE Position").setValue([0, 0]);
            T(b).property("ADBE Scale").setValue([100, 100]);
            timeRange(b, c, o.start, o.dur);
        }
        timeRange(t, c, o.start, o.dur);
        return t;
    }
    function keyIndexes(txt, keys) {
        var words = String(txt).split(/\s+/), out = [];
        if (!keys || !keys.length) return out;
        for (var i = 0; i < words.length; i++) {
            var w = words[i].toLowerCase().replace(/[.,;:!?'"()\u2019\u00ab\u00bb]/g, "");
            for (var k = 0; k < keys.length; k++) if (keys[k] && w.indexOf(keys[k]) >= 0) { out.push(i); break; }
        }
        return out;
    }
    function parseKeys(str) {
        var out = [], raw = String(str).split(",");
        for (var i = 0; i < raw.length; i++) { var s = trim(raw[i]).toLowerCase(); if (s) out.push(s); }
        return out;
    }
    function parseSRT(str) {
        var blocks = String(str).replace(/\r/g, "").split(/\n\s*\n/), out = [];
        function sec(s) { var m = s.match(/(\d+):(\d+):(\d+)[,.](\d+)/); return m ? (+m[1]) * 3600 + (+m[2]) * 60 + (+m[3]) + (+m[4]) / 1000 : 0; }
        for (var i = 0; i < blocks.length; i++) {
            var ls = blocks[i].split("\n"), ti = -1;
            for (var j = 0; j < ls.length; j++) if (ls[j].indexOf("-->") >= 0) { ti = j; break; }
            if (ti < 0) continue;
            var parts = ls[ti].split("-->");
            var txt = []; for (var k = ti + 1; k < ls.length; k++) if (trim(ls[k])) txt.push(trim(ls[k].replace(/<[^>]+>/g, "")));
            if (txt.length) out.push({ a: sec(parts[0]), b: sec(parts[1]), t: txt.join(" ") });
        }
        return out;
    }

    // ================================================================ 3) TITRES & TEXTES
    function chapterLabel(c, l1, l2, acc, start, dur) {
        var t = mkText(c, l1, { size: Math.round(c.height * 0.065), font: pickFont(FONT_BOLD), fill: WH, just: ParagraphJustification.LEFT_JUSTIFY, anchor: "left-top" });
        t.name = uniq(c, "MK Chapitre"); t.label = 9;
        ctrl(t, "color", "MK Couleur", acc);
        ctrl(t, "slider", "MK Taille %", 100);
        T(t).property("ADBE Position").setValue([c.width * 0.025, c.height * 0.03]);
        var words = l1.split(/\s+/);
        if (words.length > 1) {
            var an = textAnimator(t, "Mot colore");
            animProp(an, "ADBE Text Fill Color", c4(acc), E("MK Couleur"));
            wordSelector(an, words.length - 1, words.length);
        }
        var u = Math.min(c.width, c.height) / 1080;
        shadow(t, 75, 4 * u, 10 * u);
        T(t).property("ADBE Scale").expression = POP("0", E("MK Taille %") + "/100");
        timeRange(t, c, start, dur);
        if (l2) {
            var s = mkText(c, l2, { size: Math.round(c.height * 0.042), font: pickFont(FONT_BOLD), fill: WH, just: ParagraphJustification.LEFT_JUSTIFY, anchor: "left-top" });
            s.name = uniq(c, "MK Chapitre sous-ligne");
            var w2 = l2.split(/\s+/);
            if (w2.length > 1) {
                var a2 = textAnimator(s, "Mots colores");
                animProp(a2, "ADBE Text Fill Color", c4(acc), PE("MK Couleur"));
                wordSelector(a2, 1, w2.length);
            }
            shadow(s, 75, 3 * u, 8 * u);
            s.parent = t;
            T(s).property("ADBE Scale").setValue([100, 100]);
            T(s).property("ADBE Position").expression = 'var r=parent.sourceRectAtTime(time,false); [r.left+' + Math.round(4 * u) + ', r.top+r.height+' + Math.round(12 * u) + ']';
            timeRange(s, c, start, dur);
        }
        return t;
    }

    function bigTitle(c, l1, l2, acc, start, dur) {
        var sz = Math.round(Math.min(c.width, c.height) * 0.16), u = Math.min(c.width, c.height) / 1080;
        var t1 = mkText(c, l1, { size: sz, font: pickFont(FONT_BOLD), fill: WH });
        t1.name = uniq(c, "MK Titre ligne 1"); t1.label = 9;
        ctrl(t1, "color", "MK Couleur", acc);
        ctrl(t1, "color", "MK Couleur bandes", acc);
        ctrl(t1, "slider", "MK Taille %", 100);
        T(t1).property("ADBE Position").setValue([c.width / 2, c.height * 0.46]);
        T(t1).property("ADBE Scale").expression = POP("0", E("MK Taille %") + "/100");
        shadow(t1, 85, 10 * u, 0);
        timeRange(t1, c, start, dur);
        if (l2) {
            var t2 = mkText(c, l2, { size: Math.round(sz * 0.55), font: pickFont(FONT_BOLD), fill: acc, anchor: "center-top" });
            t2.name = uniq(c, "MK Titre ligne 2");
            var an = textAnimator(t2, "Couleur + italique");
            animProp(an, "ADBE Text Fill Color", c4(acc), PE("MK Couleur"));
            animProp(an, "ADBE Text Skew", -12);
            fullSelector(an);
            shadow(t2, 85, 8 * u, 0);
            t2.parent = t1;
            T(t2).property("ADBE Scale").setValue([100, 100]);
            T(t2).property("ADBE Position").expression =
                'var r=parent.sourceRectAtTime(time,false); var t=time-inPoint-0.12; var q=t<0?1:Math.exp(-8*t)*Math.cos(t*14);' +
                '[r.left+r.width/2+' + Math.round(400 * u) + '*q, r.top+r.height+' + Math.round(10 * u) + ']';
            T(t2).property("ADBE Opacity").expression = 'linear(time-inPoint,0.1,0.2,0,100)';
            timeRange(t2, c, start, dur);
        }
        // bandes defilantes haut / bas
        var b = c.layers.addShape(); b.name = uniq(c, "MK Titre bandes");
        for (var i = 0; i < 2; i++) {
            var g = grp(b, i ? "bas" : "haut");
            var y = i ? c.height * 0.5 - 30 * u : -c.height * 0.5 + 30 * u;
            var rr = rect(g, [26 * u, 14 * u], [0, y]);
            fill(g, acc, 'thisComp.layer("' + t1.name + '").effect("MK Couleur bandes")(1)');
            var rep = C(g).addProperty("ADBE Vector Filter - Repeater");
            rep.property("ADBE Vector Repeater Copies").setValue(Math.ceil(c.width / (44 * u)) + 4);
            rep.property("ADBE Vector Repeater Transform").property("ADBE Vector Repeater Position").setValue([44 * u, 0]);
            GT(g).property("ADBE Vector Position").setValue([-c.width / 2 - 88 * u, 0]);
            var P88 = (88 * u).toFixed(1);
            GT(g).property("ADBE Vector Position").expression = 'value+[((time*' + (i ? -80 : 80) * u + ')%' + P88 + '+' + P88 + ')%' + P88 + ', 0]';
        }
        T(b).property("ADBE Position").setValue([c.width / 2, c.height / 2]);
        T(b).property("ADBE Scale").expression = 'var t=time-inPoint; [100, 100*ease(t,0,0.25,0,1)]';
        timeRange(b, c, start, dur);
    }


    function callout(c, header, body, acc, start, dur) {
        var t = mkText(c, body, { size: Math.round(c.height * 0.026 + 14), font: pickFont(FONT_BOLD), fill: WH }), u = Math.min(c.width, c.height) / 1080;
        t.name = uniq(c, "MK Carte texte"); t.label = 9;
        ctrl(t, "color", "MK Couleur", acc);
        ctrl(t, "color", "MK Couleur fond", [0.08, 0.06, 0.14]);
        ctrl(t, "slider", "MK Taille %", 100);
        T(t).property("ADBE Position").setValue([c.width / 2, c.height * 0.28]);
        T(t).property("ADBE Scale").expression = POP("0", E("MK Taille %") + "/100");
        timeRange(t, c, start, dur);
        // fond corps
        var b = c.layers.addShape(); b.name = uniq(c, "MK Carte fond");
        var g = grp(b, "fond");
        var rr = rect(g, [100, 40], [0, 0], Math.round(22 * u));
        rr.property("ADBE Vector Rect Size").expression = 'var r=parent.sourceRectAtTime(time,false); [r.width+' + Math.round(70 * u) + ', r.height+' + Math.round(50 * u) + ']';
        rr.property("ADBE Vector Rect Position").expression = 'var r=parent.sourceRectAtTime(time,false); [r.left+r.width/2, r.top+r.height/2]';
        stroke(g, acc, 6 * u, PE("MK Couleur"));
        fill(g, [0.08, 0.06, 0.14], PE("MK Couleur fond"));
        shadow(b, 50, 10 * u, 24 * u);
        b.moveAfter(t); b.parent = t;
        T(b).property("ADBE Anchor Point").setValue([0, 0]); T(b).property("ADBE Position").setValue([0, 0]); T(b).property("ADBE Scale").setValue([100, 100]);
        timeRange(b, c, start, dur);
        // en-tete
        var h = mkText(c, header, { size: Math.round(c.height * 0.022 + 12), font: pickFont(FONT_BOLD), fill: WH, just: ParagraphJustification.LEFT_JUSTIFY, anchor: "left-bottom" });
        h.name = uniq(c, "MK Carte en-tete");
        h.parent = t;
        T(h).property("ADBE Scale").setValue([100, 100]);
        T(h).property("ADBE Position").expression = 'var r=parent.sourceRectAtTime(time,false); [r.left-' + Math.round(20 * u) + ', r.top-' + Math.round(32 * u) + ']';
        timeRange(h, c, start, dur);
        var hb = c.layers.addShape(); hb.name = uniq(c, "MK Carte en-tete fond");
        var g2 = grp(hb, "fond");
        var r2 = rect(g2, [100, 40], [0, 0], Math.round(10 * u));
        r2.property("ADBE Vector Rect Size").expression = 'var r=parent.sourceRectAtTime(time,false); [r.width+' + Math.round(34 * u) + ', r.height+' + Math.round(18 * u) + ']';
        r2.property("ADBE Vector Rect Position").expression = 'var r=parent.sourceRectAtTime(time,false); [r.left+r.width/2, r.top+r.height/2]';
        fill(g2, acc, 'parent.parent.effect("MK Couleur")(1)');
        hb.moveAfter(h); hb.parent = h;
        T(hb).property("ADBE Anchor Point").setValue([0, 0]); T(hb).property("ADBE Position").setValue([0, 0]); T(hb).property("ADBE Scale").setValue([100, 100]);
        timeRange(hb, c, start, dur);
        return t;
    }

    function musicCredit(c, txt, acc, start, dur) {
        var t = mkText(c, "\u266b  " + txt, { size: Math.round(c.height * 0.034 + 6), font: pickFont(FONT_BOLD), fill: WH, just: ParagraphJustification.LEFT_JUSTIFY, anchor: "left-bottom" });
        t.name = uniq(c, "MK Credit musique"); t.label = 9;
        ctrl(t, "color", "MK Couleur", acc);
        var an = textAnimator(t, "Note coloree");
        animProp(an, "ADBE Text Fill Color", c4(acc), E("MK Couleur"));
        wordSelector(an, 0, 1);
        var u = Math.min(c.width, c.height) / 1080, OFF = Math.round(c.width * 0.6);
        shadow(t, 70, 3 * u, 8 * u);
        T(t).property("ADBE Position").setValue([c.width * 0.03, c.height * 0.95]);
        // entree : decelere fort (sortie quartique) au lieu de l'ease symetrique ; sortie : accelere
        T(t).property("ADBE Position").expression = 'var a=-' + OFF + '*Math.pow(1-Math.min(1,Math.max(0,(time-inPoint)/0.4)),4), b=-' + OFF + '*Math.pow(1-Math.min(1,Math.max(0,(outPoint-time)/0.3)),2); value+[Math.min(a,b),0]';
        T(t).property("ADBE Opacity").expression = 'Math.min(linear(time-inPoint,0,0.25,0,100), linear(outPoint-time,0,0.25,0,100))';
        timeRange(t, c, start, dur);
        return t;
    }

    function watermark(c, txt) {
        var t = mkText(c, txt, { size: Math.round(c.height * 0.026 + 6), font: pickFont(FONT_BOLD), fill: WH, tracking: 120 });
        t.name = uniq(c, "MK Filigrane");
        ctrl(t, "slider", "MK Opacite", 55); shadow(t, 45, 2, 6, BK);
        T(t).property("ADBE Position").setValue([c.width / 2, c.height * 0.025 + 10]);
        T(t).property("ADBE Opacity").expression = E("MK Opacite");
        return t;
    }

    // ================================================================ 4) CADRES



    // ================================================================ 5) ANIMATIONS (calques selectionnes)
    var DIRS = { "Bas": [0, 1], "Haut": [0, -1], "Gauche": [-1, 0], "Droite": [1, 0] };
    function vcPlayDelay(L) { try { return Math.max(0, Math.round((L.containingComp.time - L.inPoint) * 1000) / 1000); } catch (e) { return 0; } }
    function animPop(L) {
        ctrl(L, "slider", "MK Pop Delai", vcPlayDelay(L));
        if (confirmExpr(T(L).property("ADBE Scale"), "L'echelle de " + L.name))
            T(L).property("ADBE Scale").expression = POP(E("MK Pop Delai"));
    }
    function animFloat(L) {
        ctrl(L, "slider", "MK Flotte Amplitude", 14);
        ctrl(L, "slider", "MK Flotte Vitesse", 0.6);
        if (confirmExpr(T(L).property("ADBE Position"), "La position de " + L.name))
            T(L).property("ADBE Position").expression =
                'var a=' + E("MK Flotte Amplitude") + ', f=' + E("MK Flotte Vitesse") + '; var y=Math.sin(time*f*2*Math.PI+index)*a;' +
                'value+(value.length>2?[0,y,0]:[0,y])';
        if (!T(L).property("ADBE Rotate Z").expression)
            T(L).property("ADBE Rotate Z").expression = 'value+Math.sin(time*' + E("MK Flotte Vitesse") + '*Math.PI+index)*1.5';
    }
    function animKenBurns(L) {
        ctrl(L, "slider", "MK Zoom lent %", 6);
        if (confirmExpr(T(L).property("ADBE Scale"), "L'echelle de " + L.name))
            T(L).property("ADBE Scale").expression = 'value*(1+(time-inPoint)*' + E("MK Zoom lent %") + '/100)';
    }

    // ================================================================ 6) TRANSITIONS (tete de lecture)
    function trWhip(c, dir, dur) {
        var st = Math.max(0, c.time - dur / 2);
        var a = adjust(c, "MK Transition whip", st, dur);
        var v = DIRS[dir] || [1, 0];
        var o = fx(a, "ADBE Offset");
        var p = o.property("ADBE Offset-0001");
        p.setValueAtTime(st, [c.width / 2, c.height / 2]);
        p.setValueAtTime(st + dur, [c.width / 2 + v[0] * c.width, c.height / 2 + v[1] * c.height]);
        ease(p, 92);
        var b = fx(a, "ADBE Motion Blur");
        setP(b, "ADBE Motion Blur-0001", v[0] ? 90 : 0);
        var bl = b.property("ADBE Motion Blur-0002");
        bl.setValueAtTime(st, 0); bl.setValueAtTime(st + dur / 2, 180); bl.setValueAtTime(st + dur, 0);
    }
    function trPixel(c, dur) {
        var st = Math.max(0, c.time - dur / 2);
        var a = adjust(c, "MK Transition pixel", st, dur);
        var m = fx(a, "ADBE Mosaic");
        setP(m, "ADBE Mosaic-0003", 1);
        var h = m.property("ADBE Mosaic-0001"), v = m.property("ADBE Mosaic-0002");
        var fh = Math.round(c.width / 2), fv = Math.round(c.height / 2), lh = 12, lv = Math.max(6, Math.round(12 * c.height / c.width));
        h.setValueAtTime(st, fh); h.setValueAtTime(st + dur / 2, lh); h.setValueAtTime(st + dur, fh);
        v.setValueAtTime(st, fv); v.setValueAtTime(st + dur / 2, lv); v.setValueAtTime(st + dur, fv);
    }

    // ================================================================ 7) LOOKS (calque d'effets)

    // ================================================================ 10) EFFETS +
    // copie "collee" au calque (parentee, transformations remises a zero) : contour, neon...
    function gluedCopy(c, L, name) {
        var d = L.duplicate();
        d.name = uniq(c, name);
        d.moveAfter(L);
        var props = ["ADBE Anchor Point", "ADBE Position", "ADBE Scale", "ADBE Rotate Z", "ADBE Opacity"];
        for (var i = 0; i < props.length; i++) {
            var p = T(d).property(props[i]);
            if (!p) continue;
            try { while (p.numKeys) p.removeKey(1); p.expression = ""; } catch (e) {}
        }
        d.parent = L;
        var a = T(L).property("ADBE Anchor Point").valueAtTime(c.time, false);
        T(d).property("ADBE Anchor Point").setValue(a);
        T(d).property("ADBE Position").setValue(a);
        T(d).property("ADBE Scale").setValue([100, 100, 100]);
        T(d).property("ADBE Rotate Z").setValue(0);
        T(d).property("ADBE Opacity").setValue(100);
        return d;
    }
    // position du calque selectionne (sinon centre de la compo)
    var V2_FORCEPOS = null;   // (v5.4) position imposee par un effet (trajet sur carte) ; null = comportement normal
    function selPos(c) {
        if (V2_FORCEPOS) return [V2_FORCEPOS[0], V2_FORCEPOS[1]];
        var s = c.selectedLayers;
        if (s.length && !s[0].parent) {
            try { var p = T(s[0]).property("ADBE Position").valueAtTime(c.time, false); return [p[0], p[1]]; } catch (e) {}
        }
        return [c.width / 2, c.height / 2];
    }
    function pathT(g, v, inT, outT, closed) {
        var p = C(g).addProperty("ADBE Vector Shape - Group");
        var s = new Shape(); s.vertices = v; s.inTangents = inT; s.outTangents = outT; s.closed = closed;
        p.property("ADBE Vector Shape").setValue(s); return p;
    }
    function roundCap(s) {
        try { s.property("ADBE Vector Stroke Line Cap").setValue(2); s.property("ADBE Vector Stroke Line Join").setValue(2); } catch (e) {}
        return s;
    }
    var FADE_OUT = 'var o=outPoint-time; value*Math.max(0,Math.min(1,o/0.15))';

    // lignes de vitesse facon manga (focus au centre, scintillent)

    // cercle dessine a la main autour d'un element

    // fleche dessinee qui pointe vers un element

    // censure : petit calque d'effets (deplace / redimensionne-le comme un calque normal)

    // projecteur : assombrit tout sauf une zone (MK Centre se deplace dans la compo)
    function spotlight(c, start, dur) {
        var ctr = selPos(c);
        var l = c.layers.addSolid([0, 0, 0], uniq(c, "MK Projecteur"), c.width, c.height, c.pixelAspect);
        l.label = 1;
        timeRange(l, c, start, dur);
        var pc = fx(l, "ADBE Point Control"); pc.name = "MK Centre"; setP(pc, "ADBE Point Control-0001", ctr);
        ctrl(l, "slider", "MK Taille %", 100);
        ctrl(l, "slider", "MK Largeur %", 130);
        ctrl(l, "slider", "MK Obscurite %", 65);
        ctrl(l, "slider", "MK Adoucissement", Math.round(c.height * 0.1));
        var r = Math.round(Math.min(c.width, c.height) * 0.22), K = 0.5523 * r;
        var mk = l.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
        var s = new Shape();
        s.vertices = [[ctr[0], ctr[1] - r], [ctr[0] + r, ctr[1]], [ctr[0], ctr[1] + r], [ctr[0] - r, ctr[1]]];
        s.inTangents = [[-K, 0], [0, -K], [K, 0], [0, K]];
        s.outTangents = [[K, 0], [0, K], [-K, 0], [0, -K]];
        s.closed = true;
        mk.property("ADBE Mask Shape").setValue(s);
        mk.inverted = true;
        try {
            mk.property("ADBE Mask Shape").expression =
                'var c=' + E("MK Centre") + ', r=' + r + '*' + E("MK Taille %") + '/100, w=r*' + E("MK Largeur %") + '/100, k=0.5523;' +
                'createPath([[c[0],c[1]-r],[c[0]+w,c[1]],[c[0],c[1]+r],[c[0]-w,c[1]]],[[-w*k,0],[0,-r*k],[w*k,0],[0,r*k]],[[w*k,0],[0,r*k],[-w*k,0],[0,-r*k]],true)';
        } catch (e) {}
        mk.property("ADBE Mask Feather").expression = 'var f=' + E("MK Adoucissement") + ';[f,f]';
        T(l).property("ADBE Opacity").expression = 'var a=Math.min(1,(time-inPoint)/0.25,(outPoint-time)/0.25);' + E("MK Obscurite %") + '*Math.max(0,a)';
        return l;
    }

    // arret sur image : fige, zoome, desature + flash + nom du personnage
    function freezeFrame(c, L, name, acc, dur, shift) {
        var t = c.time;
        if (!L.canSetTimeRemapEnabled || t <= L.inPoint || t >= L.outPoint) {
            throw "Arret sur image : selectionne un calque VIDEO et place la tete de lecture dessus (" + L.name + ").";
        }
        var fz = L.duplicate();
        fz.name = uniq(c, "MK Arret " + L.name);
        if (shift) {
            var b = L.duplicate();
            b.startTime = b.startTime + dur;
            b.inPoint = t + dur;
            L.outPoint = t;
        }
        fz.timeRemapEnabled = true;
        var tr = fz.property("ADBE Time Remapping");
        tr.expression = String(tr.valueAtTime(t, false).toFixed(4));
        fz.inPoint = t;
        try { fz.outPoint = t + dur; } catch (e) {}
        try { fz.audioEnabled = false; } catch (e) {}
        ctrl(fz, "slider", "MK Zoom %", 8);
        ctrl(fz, "slider", "MK Desature %", 60);
        T(fz).property("ADBE Scale").expression = 'var p=Math.min(1,(time-inPoint)/0.35); p=1-Math.pow(1-p,3); value*(1+p*' + E("MK Zoom %") + '/100)';
        var tn = fx(fz, "ADBE Tint");
        try { tn.property("ADBE Tint-0003").expression = E("MK Desature %"); } catch (e) {}
        var v = fx(fz, "CC Vignette"); setP(v, "CS Vignette-0001", 50);
        trFlash(c, WH, 0.25);
        if (name) {
            var tx = mkText(c, name, { size: Math.round(c.height * 0.09), font: pickFont(FONT_BOLD), fill: WH, stroke: acc, sw: Math.round(c.height * 0.012), just: ParagraphJustification.LEFT_JUSTIFY, anchor: "left-center" });
            tx.name = uniq(c, "MK Nom arret");
            ctrl(tx, "color", "MK Couleur", acc);
            var an = textAnimator(tx, "Contour");
            animProp(an, "ADBE Text Stroke Color", c4(acc), E("MK Couleur"));
            fullSelector(an);
            T(tx).property("ADBE Position").setValue([c.width * 0.07, c.height * 0.8]);
            T(tx).property("ADBE Rotate Z").setValue(-4);
            T(tx).property("ADBE Scale").expression = POP("0.08");
            shadow(tx, 70, 8 * Math.min(c.width, c.height) / 1080, 0);
            timeRange(tx, c, t, dur);
        }
        return fz;
    }

    // barre de progression (toute la duree de la compo)
    function progressBar(c, col) {
        // v6.2 : suit la duree du media selectionne (sinon la compo) ; en Shorts (vertical) : en haut et plus epaisse par defaut
        var sl = c.selectedLayers, src = null, vert = c.height > c.width;
        for (var i = 0; i < sl.length; i++) if (!(sl[i] instanceof CameraLayer || sl[i] instanceof LightLayer)) { src = sl[i]; break; }
        var l = c.layers.addShape(); l.name = uniq(c, "MK Barre progression"); l.label = 11;
        ctrl(l, "color", "MK Couleur", col);
        ctrl(l, "slider", "MK Hauteur", Math.max(6, Math.round(c.height * (vert ? 0.006 : 0.012))));
        ctrl(l, "slider", "MK Opacite fond %", 35);
        ctrl(l, "check", "MK En haut", vert ? 1 : 0);
        ctrl(l, "slider", "MK Marge", 0);
        var P = 'var p=Math.min(1,Math.max(0,(time-inPoint)/Math.max(0.01,outPoint-inPoint)));';
        var g = grp(l, "barre");
        var r = rect(g, [10, 10], [0, 0]);
        r.property("ADBE Vector Rect Size").expression = P + '[thisComp.width*p,' + E("MK Hauteur") + ']';
        r.property("ADBE Vector Rect Position").expression = P + '[-thisComp.width*(1-p)/2,0]';
        fill(g, col, E("MK Couleur"));
        var bg = grp(l, "fond");
        var rb = rect(bg, [10, 10], [0, 0]);
        rb.property("ADBE Vector Rect Size").expression = '[thisComp.width,' + E("MK Hauteur") + ']';
        var fb = fill(bg, [0, 0, 0]);
        fb.property("ADBE Vector Fill Opacity").expression = E("MK Opacite fond %");
        T(l).property("ADBE Position").expression = 'var h=' + E("MK Hauteur") + ', m=' + E("MK Marge") + '; [thisComp.width/2,' + E("MK En haut") + '?h/2+m:thisComp.height-h/2-m]';
        if (src) { timeRange(l, c, Math.max(0, src.inPoint), Math.max(0.1, Math.min(c.duration, src.outPoint) - Math.max(0, src.inPoint))); l.moveBefore(src); }
        else timeRange(l, c, 0, c.duration);
        return l;
    }

    // explosion de confettis ou d'etincelles (physique : force, gravite, freinage)
    function burst(c, P, start, dur, kind) {
        var ctr = selPos(c), sparks = (kind == "etincelles");
        var l = c.layers.addShape(); l.name = uniq(c, sparks ? "MK Etincelles" : "MK Confettis"); l.label = 11;
        ctrl(l, "color", "MK Couleur 1", sparks ? P.acc : P.c2);
        ctrl(l, "color", "MK Couleur 2", sparks ? WH : P.acc);
        ctrl(l, "color", "MK Couleur 3", sparks ? P.c2 : WH);
        ctrl(l, "slider", "MK Force", Math.round(c.height * (sparks ? 1.6 : 1.3)));
        ctrl(l, "slider", "MK Gravite", Math.round(c.height * (sparks ? 1.3 : 0.8)));
        ctrl(l, "slider", "MK Dispersion", sparks ? 360 : 110);
        ctrl(l, "angle", "MK Direction", 0);
        ctrl(l, "slider", "MK Taille %", 100);
        var N = sparks ? 36 : 48, k = sparks ? 1.6 : 2.5;
        for (var i = 0; i < N; i++) {
            var g = grp(l, "p" + (i + 1));
            var sz = Math.round(c.height * (0.012 + Math.random() * 0.012));
            if (sparks) ellipse(g, [sz * 0.7, sz * 0.7], [0, 0]); else rect(g, [sz, Math.round(sz * 0.6)], [0, 0]);
            fill(g, WH, 'seedRandom(' + (i * 7 + 3) + ',true); var r=random(); r<0.34?' + E("MK Couleur 1") + ':(r<0.67?' + E("MK Couleur 2") + ':' + E("MK Couleur 3") + ')');
            var S = 'var t=Math.max(0,time-inPoint), k=' + k + ';';
            GT(g).property("ADBE Vector Position").expression = S + 'seedRandom(' + (i * 13 + 5) + ',true);' +
                'var a=degreesToRadians(-90+' + E("MK Direction") + '+random(-0.5,0.5)*' + E("MK Dispersion") + '); var v=' + E("MK Force") + '*random(0.35,1);' +
                'var d=(1-Math.exp(-k*t))/k; [Math.cos(a)*v*d, Math.sin(a)*v*d+' + E("MK Gravite") + '/k*(t-d)]';
            GT(g).property("ADBE Vector Rotation").expression = S + 'seedRandom(' + (i * 13 + 9) + ',true); random(360)+random(-1,1)*720*t';
            if (sparks)
                GT(g).property("ADBE Vector Scale").expression = S + 'seedRandom(' + (i * 13 + 2) + ',true); var life=random(0.4,1)*Math.max(0.1,outPoint-inPoint); var s=' + E("MK Taille %") + '*Math.max(0,1-t/life); [s,s]';
            else
                GT(g).property("ADBE Vector Scale").expression = S + 'seedRandom(' + (i * 13 + 2) + ',true); var s=' + E("MK Taille %") + '; [s*Math.cos(t*random(5,14)+random(6)), s]';
        }
        if (sparks) { l.blendingMode = BlendingMode.ADD; var gw = fx(l, "ADBE Glo2"); setP(gw, "ADBE Glo2-0002", 40); setP(gw, "ADBE Glo2-0003", 25); setP(gw, "ADBE Glo2-0004", 1.2); }
        T(l).property("ADBE Position").setValue(ctr);
        T(l).property("ADBE Opacity").expression = 'var o=outPoint-time; value*Math.max(0,Math.min(1,o/0.4))';
        if (!sparks) mb(c, l);
        timeRange(l, c, start, dur);
        return l;
    }

    // neon : halo colore colle au calque (texte, forme, PNG)
    function neonGlow(c, L, col) {
        var d = gluedCopy(c, L, "MK Neon " + L.name);
        ctrl(d, "color", "MK Couleur", col);
        ctrl(d, "slider", "MK Rayon", Math.round(c.height * 0.03));
        ctrl(d, "slider", "MK Intensite %", 100);
        ctrl(d, "check", "MK Scintillement", 0);
        var fl = fx(d, "ADBE Fill");
        try { fl.property("ADBE Fill-0002").expression = E("MK Couleur"); } catch (e) {}
        var b = fx(d, "ADBE Gaussian Blur 2");
        try { b.property("ADBE Gaussian Blur 2-0001").expression = E("MK Rayon"); } catch (e) {}
        d.blendingMode = BlendingMode.ADD;
        T(d).property("ADBE Opacity").expression = 'var i=' + E("MK Intensite %") + '; if(' + E("MK Scintillement") + '){seedRandom(Math.floor(time*18),true); if(random()<0.12) i*=0.25;} i';
        return d;
    }

    // ================================================================ 11) CHAT DE STREAM + JEU RETRO (RPG)
    var CHAT_COLS = [[1, 0.27, 0.27], [0.35, 0.65, 1], [0.3, 0.9, 0.45], [1, 0.6, 0.15], [0.75, 0.45, 1], [1, 0.4, 0.75], [0.2, 0.85, 0.85], [1, 0.85, 0.2]];
    var FONT_CHAT = ["Inter-Bold", "Roobert-Bold", "Poppins-SemiBold", "Montserrat-Bold", "Arial-BoldMT"];
    function nameColor(name) {
        var h = 0;
        for (var i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 9973;
        return CHAT_COLS[h % CHAT_COLS.length];
    }
    function wrapText(s, n) {
        var w = trim(s).split(/\s+/), out = [], cur = "";
        for (var i = 0; i < w.length; i++) {
            if (cur.length && (cur + " " + w[i]).length > n) { out.push(cur); cur = w[i]; }
            else cur = cur.length ? cur + " " + w[i] : w[i];
        }
        if (cur.length) out.push(cur);
        return out.join("\r");
    }
    function charSelector(an, start, end) {
        var s = an.property("ADBE Text Selectors").addProperty("ADBE Text Selector");
        try {
            s.property("ADBE Text Range Advanced").property("ADBE Text Range Units").setValue(2);
            s.property("ADBE Text Index Start").setValue(start);
            s.property("ADBE Text Index End").setValue(end);
        } catch (e) {}
        return s;
    }
    function flashAt(c, col, t, dur) {
        var l = c.layers.addSolid(col, uniq(c, "MK Flash"), c.width, c.height, c.pixelAspect);
        var st = Math.max(0, t - dur * 0.3);
        timeRange(l, c, st, dur);
        var op = T(l).property("ADBE Opacity");
        op.setValueAtTime(st, 0); op.setValueAtTime(st + dur * 0.3, 100); op.setValueAtTime(st + dur, 0);
        ease(op, 60);
        return l;
    }
    function nameTag(c, name, acc, t, dur) {
        var tx = mkText(c, name, { size: Math.round(c.height * 0.09), font: pickFont(FONT_BOLD), fill: WH, stroke: acc, sw: Math.round(c.height * 0.012), just: ParagraphJustification.LEFT_JUSTIFY, anchor: "left-center" });
        tx.name = uniq(c, "MK Nom");
        ctrl(tx, "color", "MK Couleur", acc);
        var an = textAnimator(tx, "Contour");
        animProp(an, "ADBE Text Stroke Color", c4(acc), E("MK Couleur"));
        fullSelector(an);
        T(tx).property("ADBE Position").setValue([c.width * 0.07, c.height * 0.8]);
        T(tx).property("ADBE Rotate Z").setValue(-4);
        T(tx).property("ADBE Scale").expression = POP("0.08");
        shadow(tx, 70, 8, 0);
        timeRange(tx, c, t, dur);
        return tx;
    }

    // chat facon stream : chaque message arrive en bas et pousse les anciens vers le haut
    // items : [{user, msg, col}]   o : {start, interval, hold, bg, badge, bubble, wrap, pos}
    function chatStack(c, items, o) {
        var fs = Math.round(Math.min(c.width, c.height) * 0.032), pad = Math.round(fs * 0.45), padX = Math.round(fs * 0.6);
        var bs = o.badge ? Math.round(fs * 0.8) : 0, bgap = o.badge ? Math.round(fs * 0.35) : 0, bw = bs + bgap;
        var nl = c.layers.addNull(); nl.name = uniq(c, "MK Chat"); nl.label = 12;
        var REF = 'thisComp.layer("' + nl.name + '")';
        ctrl(nl, "color", "MK Couleur fond", o.bg);
        ctrl(nl, "color", "MK Couleur texte", WH);
        ctrl(nl, "slider", "MK Opacite fond %", o.bubble ? 80 : 0);
        ctrl(nl, "slider", "MK Taille %", o.size || 100);
        ctrl(nl, "slider", "MK Espacement", Math.round(fs * 0.3));
        ctrl(nl, "slider", "MK Arrondi", Math.round(fs * 0.45));
        ctrl(nl, "slider", "MK Max visibles", 7);
        T(nl).property("ADBE Position").setValue(o.pos);
        T(nl).property("ADBE Scale").expression = o.pop ? POP("0", E("MK Taille %") + "/100") : 'var s=' + E("MK Taille %") + '; [s,s]';
        var n = items.length, names = [], i;
        for (i = 0; i < n; i++) names.push(uniq(c, nl.name + " msg " + (i + 1)));
        var end = o.start + (n - 1) * o.interval + o.hold;
        timeRange(nl, c, o.start, end - o.start);
        for (i = 0; i < n; i++) {
            var it = items[i], t0 = o.start + i * o.interval;
            var tx = mkText(c, wrapText(it.user + ": " + it.msg, o.wrap), { size: fs, font: pickFont(FONT_CHAT), fill: WH, just: ParagraphJustification.LEFT_JUSTIFY, anchor: "left-bottom" });
            tx.name = names[i]; tx.label = 12;
            ctrl(tx, "color", "MK Couleur pseudo", it.col);
            if (o.badge) ctrl(tx, "color", "MK Couleur badge", it.col);
            var a1 = textAnimator(tx, "Couleur texte");
            animProp(a1, "ADBE Text Fill Color", c4(WH), REF + '.effect("MK Couleur texte")(1)');
            fullSelector(a1);
            var a2 = textAnimator(tx, "Couleur pseudo");
            animProp(a2, "ADBE Text Fill Color", c4(it.col), E("MK Couleur pseudo"));
            charSelector(a2, 0, it.user.length + 1);
            shadow(tx, 70, 2, 6);
            mb(c, tx);
            tx.parent = nl;
            T(tx).property("ADBE Scale").setValue([100, 100]);
            var newer = [];
            for (var k = i + 1; k < n; k++) newer.push('"' + names[k] + '"');
            var NN = 'var N=[' + newer.join(",") + '];';
            T(tx).property("ADBE Position").expression =
                'var C=' + REF + ', g=C.effect("MK Espacement")(1), y=0;' + NN +
                'for(var k=0;k<N.length;k++){var L=thisComp.layer(N[k]); var d=time-L.inPoint; if(d>0){var r=L.sourceRectAtTime(time,false); y+=(r.height+' + (2 * pad) + '+g)*ease(d,0,0.2,0,1);}}' +
                'var t=time-inPoint; var x=t<0?0:-' + (fs * 2) + '*Math.exp(-14*t); [' + (bw + padX) + '+x, -y-' + pad + ']';
            T(tx).property("ADBE Opacity").expression =
                'var C=' + REF + ', m=Math.round(C.effect("MK Max visibles")(1));' + NN +
                'var o=Math.min(linear(time-inPoint,0,0.12,0,100), linear(outPoint-time,0,0.2,0,100));' +
                'if(m>=1&&N.length>=m){o*=linear(time-thisComp.layer(N[m-1]).inPoint,0,0.2,1,0);} o';
            timeRange(tx, c, t0, end - t0);
            // bulle + badge (calque de forme colle au message)
            var cd = c.layers.addShape(); cd.name = uniq(c, names[i] + " fond");
            var R = 'var r=parent.sourceRectAtTime(time,false);';
            if (o.badge) {
                var gb = grp(cd, "badge");
                var rb = rect(gb, [bs, bs], [0, 0], Math.round(bs * 0.25));
                rb.property("ADBE Vector Rect Position").expression = R + '[r.left-' + (bgap + bs / 2) + ', r.top+' + (bs / 2) + ']';
                fill(gb, it.col, PE("MK Couleur badge"));
            }
            var g = grp(cd, "bulle");
            var rr = rect(g, [100, 40], [0, 0]);
            rr.property("ADBE Vector Rect Size").expression = R + '[r.width+' + (2 * padX + bw) + ', r.height+' + (2 * pad) + ']';
            rr.property("ADBE Vector Rect Position").expression = R + '[r.left+r.width/2-' + (bw / 2) + ', r.top+r.height/2]';
            rr.property("ADBE Vector Rect Roundness").expression = REF + '.effect("MK Arrondi")(1)';
            var f = fill(g, o.bg, REF + '.effect("MK Couleur fond")(1)');
            f.property("ADBE Vector Fill Opacity").expression = REF + '.effect("MK Opacite fond %")(1)';
            cd.moveAfter(tx); cd.parent = tx;
            T(cd).property("ADBE Anchor Point").setValue([0, 0]); T(cd).property("ADBE Position").setValue([0, 0]); T(cd).property("ADBE Scale").setValue([100, 100]);
            T(cd).property("ADBE Opacity").expression = 'parent.transform.opacity';
            mb(c, cd);
            timeRange(cd, c, t0, end - t0);
        }
        return nl;
    }

    // transition "rencontre" : flashs puis bandes qui se referment / s'ouvrent sur la coupe
    function rpgEncounter(c, col, dur) {
        var D = Math.max(0.6, dur), W = c.width, H = c.height, N = 10, bh = H / N;
        var l = c.layers.addShape(); l.name = uniq(c, "MK Rencontre"); l.label = 14;
        timeRange(l, c, Math.max(0, c.time - D * 0.6), D);
        ctrl(l, "color", "MK Couleur", col);
        ctrl(l, "color", "MK Couleur flash", WH);
        ctrl(l, "slider", "MK Flashs", 3);
        var TM = 'var D=outPoint-inPoint, t=time-inPoint, f=0.28*D, cut=0.6*D;';
        var gf = grp(l, "flash");
        rect(gf, [W, H], [0, 0]);
        fill(gf, WH, E("MK Couleur flash"));
        GT(gf).property("ADBE Vector Group Opacity").expression = TM +
            'var n=Math.max(1,Math.round(' + E("MK Flashs") + ')); t<f?(Math.floor(t/(f/(2*n)))%2==0?90:0):0';
        for (var i = 0; i < N; i++) {
            var g = grp(l, "bande " + (i + 1));
            rect(g, [W + 4, bh + 2], [0, -H / 2 + (i + 0.5) * bh]);
            fill(g, col, E("MK Couleur"));
            GT(g).property("ADBE Vector Position").expression = TM + 'var s=' + (i * 0.012).toFixed(3) + '*D;' +
                'var p=t<cut?ease(t,f+s,cut,0,1):ease(t,cut,D-s*0.5,1,0); [' + ((i % 2) ? 1 : -1) + '*' + W + '*(1-p),0]';
        }
        T(l).property("ADBE Position").setValue([W / 2, H / 2]);
        mb(c, l);
        return l;
    }

    // silhouette sur rayons, puis revelation (flash + nom)
    function silhouetteReveal(c, L, acc, wait, name) {
        // v6.2 : sans rayons de soleil ; le nom arrive lettre par lettre, gros et lisible
        var t0 = c.time, tr = t0 + wait;
        var s = gluedCopy(c, L, "MK Silhouette " + L.name);
        s.moveBefore(L);
        ctrl(s, "color", "MK Couleur silhouette", [0.05, 0.04, 0.1]);
        ctrl(s, "slider", "MK Revelation (s)", wait);
        var fl = fx(s, "ADBE Fill");
        try { fl.property("ADBE Fill-0002").expression = E("MK Couleur silhouette"); } catch (e) {}
        T(s).property("ADBE Opacity").expression = 'var tr=' + t0.toFixed(3) + '+' + E("MK Revelation (s)") + '; linear(time,tr,tr+0.12,100,0)';
        flashAt(c, WH, tr, 0.3);
        if (name) { var b = c7Box(c, L, t0); vcRevealName(c, name, acc, tr, 2.2, b ? [b.cx, Math.min(c.height * 0.9, b.y + b.h * 0.92)] : [c.width / 2, c.height * 0.84]); }
        return s;
    }

    // boite de dialogue retro, texte machine a ecrire + fleche "suite"

    // barre de PV retro : glisse, chute avec secousse, couleur vert > jaune > rouge

    // ================================================================ 12) EVOLUTION & COMBAT (bibliotheque d'images de l'utilisateur)
    var IMG_RX = /\.(png|jpe?g|psd|tiff?|gif|bmp)$/i;
    function libRoot() {
        var p = loadStr("lib", ""), f = p ? new Folder(p) : null;
        if (!f || !f.exists) f = new Folder(VC_ROOT() + "/2 - Bibliotheque/Persos et decors");
        if (!f.exists) f = new Folder(VC_ROOT() + "/2 - Bibliotheque/MK_Bibliotheque");   // ancien nom
        if (!f.exists) f = new Folder(Folder.myDocuments.fsName + "/Violet Cypher 7.0/MK_Bibliotheque");
        if (!f.exists) f = new Folder(Folder.userData.parent.parent.fsName + "/Downloads/Violet_Signal/MK_Bibliotheque");   // userData = ...\AppData\Roaming -> dossier perso
        return f;
    }
    function ensureLib() {
        var r = libRoot();
        try { if (!r.exists) r.create(); new Folder(r.fsName + "/Persos").create(); new Folder(r.fsName + "/Terrains").create(); } catch (e) {}
    }
    // images posees directement dans le dossier (pas les sous-dossiers : une liste de milliers d'elements bloque le panneau)
    function libFiles(sub) {
        var d = new Folder(libRoot().fsName + "/" + sub);
        if (!d.exists) return [];
        var a = d.getFiles(function (f) { return (f instanceof File) && IMG_RX.test(f.name); });
        a.sort(function (x, y) { var p = x.name.toLowerCase(), q = y.name.toLowerCase(); return p < q ? -1 : (p > q ? 1 : 0); });
        return a;
    }
    function baseName(f) { return decodeURI(f.name).replace(/\.[^.]+$/, ""); }
    // nom affiche d'une image de la bibliotheque : "Face_fixe / 001_Bulbizarre" si elle est dans un sous-dossier
    function libLabel(f, sub) {
        var par = f.parent, root = new Folder(libRoot().fsName + "/" + sub);
        return (par && par.fsName.toLowerCase() != root.fsName.toLowerCase() ? decodeURI(par.name) + " / " : "") + baseName(f);
    }
    function importImg(file) {
        var i;
        for (i = 1; i <= app.project.numItems; i++) {
            var it = app.project.item(i);
            try { if (it instanceof FootageItem && it.file && it.file.fsName == file.fsName) return it; } catch (e) {}
        }
        var item = app.project.importFile(new ImportOptions(file));
        try {
            var fold = null;
            for (i = 1; i <= app.project.numItems; i++)
                if (app.project.item(i) instanceof FolderItem && app.project.item(i).name == "MK Bibliotheque") { fold = app.project.item(i); break; }
            if (!fold) fold = app.project.items.addFolder("MK Bibliotheque");
            item.parentFolder = fold;
        } catch (e) {}
        return item;
    }
    // perso pose "debout" : ancre en bas au centre, hauteur = hFrac de la compo
    function mb(c, L) { try { L.motionBlur = true; c.motionBlur = true; } catch (e) {} }
    function setFx(L, name, v) { try { var ef = L.property("ADBE Effect Parade").property(name); ef.property(ef.matchName + "-0001").setValue(v); } catch (e) {} }
    function mixC(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }

    // terrains originaux generes (tout est recolorable : MK Ciel haut / bas, Collines, Sol, Plateforme...)
    var TERRAINS = {
        "Prairie": { top: [0.50, 0.78, 1.00], bot: [0.86, 0.95, 1.00], hill: [0.38, 0.68, 0.36], ground: [0.47, 0.79, 0.37], plat: [0.37, 0.66, 0.29], rim: [0.27, 0.50, 0.21] },
        "Foret": { top: [0.30, 0.55, 0.48], bot: [0.66, 0.85, 0.66], hill: [0.14, 0.36, 0.22], ground: [0.28, 0.52, 0.28], plat: [0.22, 0.44, 0.22], rim: [0.14, 0.31, 0.15] },
        "Grotte": { top: [0.10, 0.08, 0.12], bot: [0.30, 0.25, 0.28], hill: [0.22, 0.19, 0.21], ground: [0.38, 0.33, 0.30], plat: [0.50, 0.44, 0.38], rim: [0.30, 0.26, 0.23] },
        "Plage": { top: [0.40, 0.74, 1.00], bot: [0.90, 0.97, 1.00], hill: [0.18, 0.55, 0.86], ground: [0.96, 0.88, 0.64], plat: [0.89, 0.78, 0.50], rim: [0.74, 0.62, 0.38], sea: true },
        "Nuit": { top: [0.04, 0.05, 0.18], bot: [0.22, 0.20, 0.42], hill: [0.08, 0.16, 0.18], ground: [0.14, 0.28, 0.25], plat: [0.20, 0.40, 0.33], rim: [0.10, 0.24, 0.20], stars: true },
        "Volcan": { top: [0.30, 0.06, 0.05], bot: [0.92, 0.42, 0.15], hill: [0.18, 0.09, 0.08], ground: [0.26, 0.15, 0.12], plat: [0.42, 0.23, 0.16], rim: [0.26, 0.12, 0.08] },
        "Neige": { top: [0.66, 0.80, 0.95], bot: [0.95, 0.97, 1.00], hill: [0.82, 0.88, 0.97], ground: [0.93, 0.96, 1.00], plat: [0.80, 0.87, 0.96], rim: [0.62, 0.71, 0.86] }
    };
    var TERRAIN_NAMES = ["Prairie", "Foret", "Grotte", "Plage", "Nuit", "Volcan", "Neige", "Palette", "Evolution"];
    function terrainCols(kind, P) {
        if (kind == "Palette") return { top: P.c1, bot: mixC(P.c1, P.c2, 0.7), hill: mixC(P.c1, P.c2, 0.35), ground: mixC(P.c1, P.c2, 0.55), plat: mixC(P.c2, WH, 0.25), rim: mixC(P.c1, P.c2, 0.25) };
        return TERRAINS[kind] || TERRAINS["Prairie"];
    }
    function makeTerrain(c, kind, P, plats, start, dur) {
        var W = c.width, H = c.height, k = terrainCols(kind, P), hz = Math.round(H * 0.56), i;
        var l = c.layers.addShape(); l.name = uniq(c, "MK Terrain " + kind); l.label = 2;
        var REF = 'thisComp.layer("' + l.name + '")';
        ctrl(l, "color", "MK Ciel haut", k.top);
        ctrl(l, "color", "MK Ciel bas", k.bot);
        ctrl(l, "color", "MK Collines", k.hill);
        ctrl(l, "color", "MK Sol", k.ground);
        ctrl(l, "color", "MK Plateforme", k.plat);
        ctrl(l, "color", "MK Bord plateforme", k.rim);
        for (i = 0; i < plats.length; i++) {
            var p = plats[i];
            var gp = grp(l, "plateforme " + (i + 1));
            ellipse(gp, [p.w, p.h], [p.x - W / 2, p.y - H / 2]);
            fill(gp, k.plat, E("MK Plateforme"));
            var gr = grp(l, "bord " + (i + 1));
            ellipse(gr, [p.w * 1.04, p.h * 1.18], [p.x - W / 2, p.y - H / 2 + p.h * 0.14]);
            fill(gr, k.rim, E("MK Bord plateforme"));
        }
        var gg = grp(l, "sol");
        rect(gg, [W + 4, H - hz + 2], [0, (hz + H) / 2 - H / 2]);
        fill(gg, k.ground, E("MK Sol"));
        var gh = grp(l, k.sea ? "mer" : "collines");
        if (k.sea) rect(gh, [W + 4, H * 0.07], [0, hz - H / 2 - H * 0.03]);
        else {
            var v = [], n = 48, ph = Math.random() * 6;
            for (i = 0; i <= n; i++) {
                var x = -W / 2 - 2 + (W + 4) * i / n;
                v.push([x, hz - H / 2 - H * (0.05 * (Math.sin(x * 0.0042 + ph) + 1) + 0.025 * (Math.sin(x * 0.013 + ph * 2) + 1))]);
            }
            var tin = [], tout = [];
            for (i = 0; i < v.length; i++) {
                var a0 = v[Math.max(0, i - 1)], a1 = v[Math.min(v.length - 1, i + 1)];
                var tx = (a1[0] - a0[0]) / 6, ty = (a1[1] - a0[1]) / 6;
                tin.push([-tx, -ty]); tout.push([tx, ty]);
            }
            v.push([W / 2 + 2, hz - H / 2 + 4]); v.push([-W / 2 - 2, hz - H / 2 + 4]);
            tin.push([0, 0], [0, 0]); tout.push([0, 0], [0, 0]);
            pathT(gh, v, tin, tout, true);
        }
        fill(gh, k.hill, E("MK Collines"));
        if (k.stars) {
            var gs = grp(l, "etoiles");
            for (i = 0; i < 45; i++) { var r = 2 + Math.random() * 4; ellipse(gs, [r, r], [(Math.random() - 0.5) * W, -H / 2 + Math.random() * hz * 0.85]); }
            fill(gs, WH);
            GT(gs).property("ADBE Vector Group Opacity").expression = '70+wiggle(2,25)-value';
        }
        T(l).property("ADBE Position").setValue([W / 2, H / 2]);
        timeRange(l, c, start, dur);
        var sky = c.layers.addSolid(WH, uniq(c, "MK Terrain ciel"), W, H, c.pixelAspect);
        var rp = fx(sky, "ADBE Ramp");
        setP(rp, "ADBE Ramp-0001", [W / 2, 0]); setP(rp, "ADBE Ramp-0003", [W / 2, hz]);
        try { rp.property("ADBE Ramp-0002").expression = REF + '.effect("MK Ciel haut")(1)'; rp.property("ADBE Ramp-0004").expression = REF + '.effect("MK Ciel bas")(1)'; } catch (e) {}
        sky.moveAfter(l);
        timeRange(sky, c, start, dur);
        return l;
    }
    function buildTerrain(c, o, P, plats, start, dur) {
        if (o.terrain == "Evolution" && !o.terrainFile) return makeEvoBg(c, start, dur);
        if (o.terrainFile) {
            var L = o.pixel ? pixLayer(c, o.terrainFile, false) : c.layers.add(importImg(o.terrainFile));
            L.name = uniq(c, "MK Terrain " + baseName(o.terrainFile));
            fitLayer(c, L, "fill");
            timeRange(L, c, start, dur);
            return L;
        }
        return makeTerrain(c, o.terrain, P, plats, start, dur);
    }
    function groupNew(c, n0, name) {
        var d = c.numLayers - n0;
        if (d < 2) return null;
        var idx = [];
        for (var i = 1; i <= d; i++) idx.push(i);
        return c.layers.precompose(idx, uniq(c, name), true);
    }
    // crisp = pixel art : lueur courte et legere, sinon le sprite agrandi devient flou
    function whiteFill(L, crisp) {
        var f = fx(L, "ADBE Fill"); setP(f, "ADBE Fill-0002", c4(WH));
        var g = fx(L, "ADBE Glo2"); setP(g, "ADBE Glo2-0002", crisp ? 70 : 50); setP(g, "ADBE Glo2-0003", crisp ? 10 : 45); setP(g, "ADBE Glo2-0004", crisp ? 0.6 : 1.3);
    }
    function raysBurst(c, pos, col, start, dur) {
        var r = c.layers.addShape(); r.name = uniq(c, "MK Rayons"); r.label = 11;
        ctrl(r, "color", "MK Couleur", col);
        ctrl(r, "slider", "MK Rayons", 18);
        ctrl(r, "slider", "MK Vitesse", 20);
        var R = diag(c) * 0.6, g = grp(r, "rayon");
        path(g, [[0, 0], [R, -R * 0.09], [R, R * 0.09]], true);
        fill(g, col, E("MK Couleur"));
        repeater(g, 'Math.round(' + E("MK Rayons") + ')', '[0,0]', '360/Math.max(1,Math.round(' + E("MK Rayons") + '))');
        T(r).property("ADBE Position").setValue(pos);
        T(r).property("ADBE Rotate Z").expression = 'time*' + E("MK Vitesse");
        T(r).property("ADBE Scale").expression = POP("0");
        T(r).property("ADBE Opacity").setValue(55);
        timeRange(r, c, start, dur);
        return r;
    }

    // EVOLUTION : A brille, se transforme en alternant avec B de plus en plus vite, flash, B apparait
    function evolution(c, P, o) {
        var n0 = c.numLayers, t0 = c.time, W = c.width, H = c.height, i;
        var T1 = 1.4, T3 = 4.6, D = 7.5, hF = 0.45;
        if (c.duration < t0 + D) c.duration = t0 + D;
        // avec une boite de dialogue (bas de l'ecran), la scene remonte pour que le Pokemon et sa plateforme restent visibles
        var hasDlg = !!o.dialog;
        if (hasDlg && o.dlgLines) { hasDlg = false; for (i = 0; i < 2; i++) if (trim(o.dlgLines[i] || "")) hasDlg = true; }
        var fy = H * (hasDlg ? 0.6 : 0.8);
        var sprH = o.absScale ? 96 * o.absScale / 100 : 0;   // hauteur reelle du sprite (echelle absolue) : effets centres dessus
        var foot = [W / 2, fy], ctr = [W / 2, sprH ? fy - Math.round(sprH * 0.4) : fy - H * (hF / 2 + 0.02)];
        var bobA = sprH ? Math.max(2, Math.round(sprH * 0.04)) : H * 0.012, bobB = sprH ? Math.max(2, Math.round(sprH * 0.05)) : H * 0.015;
        // noBg : aucun fond (ni terrain, ni degrade, ni voile sombre) -> l'evolution se pose sur ta video
        if (!o.noBg) {
            buildTerrain(c, o, P, [{ x: foot[0], y: foot[1], w: W * 0.5, h: H * 0.12 }], t0, D);
            var dim = c.layers.addSolid(BK, uniq(c, "MK Evolution assombrir"), W, H, c.pixelAspect);
            timeRange(dim, c, t0, D);
            T(dim).property("ADBE Opacity").expression = 'var t=time-inPoint; t<' + T3 + '?linear(t,' + (T1 - 0.5) + ',' + T1 + ',0,60):linear(t,' + T3 + ',' + (T3 + 1) + ',60,0)';
        }
        var rays0 = raysBurst(c, ctr, WH, t0 + T1 - 0.4, T3 - T1 + 0.4);
        T(rays0).property("ADBE Opacity").setValue(18);
        var A = addPerso(c, o.fileA, [foot[0], foot[1] - H * 0.02], hF, o.pixel, false, o.bbA, o.absScaleA || o.absScale, o.gifA);
        timeRange(A, c, t0, T3);
        var B = addPerso(c, o.fileB, [foot[0], foot[1] - H * 0.02], hF, o.pixel, false, o.bbB, o.absScaleB || o.absScale, o.gifB);
        timeRange(B, c, t0 + T1, D - T1);
        var Dm = T3 - T1;
        var K = 'var u=time-' + (t0 + T1).toFixed(3) + ', Dm=' + Dm + '; var ph=0.7*u+(7.5-0.7)/(2*Dm)*u*u; var k=(Math.cos(2*Math.PI*ph)+1)/2; k*=linear(u,Dm-0.3,Dm,1,0);';
        T(A).property("ADBE Scale").expression = K + 'u<0?value:value*k';
        T(A).property("ADBE Position").expression = 'var u=time-' + (t0 + T1).toFixed(3) + '; var p=u<0?value+[0,-Math.abs(Math.sin(time*3))*' + (bobA).toFixed(1) + ']:value; [Math.round(p[0]),Math.round(p[1])]';
        T(B).property("ADBE Scale").expression = K + 'u<Dm?value*(1-k):value';
        T(B).property("ADBE Position").expression = 'var u=time-' + (t0 + T3).toFixed(3) + '; var p=u>0.8?value+[0,-Math.abs(Math.sin((u-0.8)*5))*' + (bobB).toFixed(1) + ']:value; [Math.round(p[0]),Math.round(p[1])]';
        var Aw = gluedCopy(c, A, "MK Evolution blanc A"); Aw.moveBefore(A); whiteFill(Aw, o.pixel);
        T(Aw).property("ADBE Opacity").expression = 'linear(time,' + (t0 + T1 - 0.7).toFixed(3) + ',' + (t0 + T1).toFixed(3) + ',0,100)';
        var Bw = gluedCopy(c, B, "MK Evolution blanc B"); Bw.moveBefore(B); whiteFill(Bw, o.pixel);
        T(Bw).property("ADBE Opacity").expression = 'linear(time,' + (t0 + T3).toFixed(3) + ',' + (t0 + T3 + 0.4).toFixed(3) + ',100,0)';
        // lumieres qui convergent pendant la transformation
        var pt = c.layers.addShape(); pt.name = uniq(c, "MK Evolution lumieres"); pt.label = 11;
        for (i = 0; i < 26; i++) {
            var g = grp(pt, "lumiere " + (i + 1)), sz = Math.round(H * (0.008 + Math.random() * 0.01));
            ellipse(g, [sz, sz], [0, 0]); fill(g, WH);
            var a = Math.random() * 2 * Math.PI, R = (0.3 + Math.random() * 0.3) * Math.min(W, H), dl = (Math.random() * 0.9).toFixed(2);
            var TT = 'var t=time-inPoint-' + dl + '; t=t<0?-1:t%0.9;';
            GT(g).property("ADBE Vector Position").expression = TT + 'var q=t<0?1:ease(t,0,0.75,1,0); [' + (Math.cos(a) * R).toFixed(1) + '*q,' + (Math.sin(a) * R).toFixed(1) + '*q]';
            GT(g).property("ADBE Vector Group Opacity").expression = TT + 't<0?0:linear(t,0.6,0.75,100,0)';
        }
        pt.blendingMode = BlendingMode.ADD; var gw = fx(pt, "ADBE Glo2"); setP(gw, "ADBE Glo2-0002", 40); setP(gw, "ADBE Glo2-0003", 30); setP(gw, "ADBE Glo2-0004", 1.4);
        T(pt).property("ADBE Position").setValue(ctr);
        timeRange(pt, c, t0 + T1 - 0.6, Dm + 0.6);
        // revelation
        var ring = c.layers.addShape(); ring.name = uniq(c, "MK Evolution onde"); ring.label = 11;
        var gr = grp(ring, "onde"), el = ellipse(gr, [100, 100], [0, 0]);
        el.property("ADBE Vector Ellipse Size").expression = 'var s=easeOut(time-inPoint,0,0.8,40,' + Math.round(diag(c) * 1.1) + '); [s,s]';
        stroke(gr, WH, 10, null, 'linear(time-inPoint,0,0.8,' + Math.round(H * 0.03) + ',2)');
        T(ring).property("ADBE Position").setValue(ctr);
        T(ring).property("ADBE Opacity").expression = 'linear(time-inPoint,0,0.7,100,0)';
        timeRange(ring, c, t0 + T3, 0.8);
        // rayons de la revelation DERRIERE les Pokemon (sinon ils passent devant le sprite)
        var rays1 = raysBurst(c, ctr, P.acc, t0 + T3, D - T3);
        rays1.moveAfter(A);
        // plateforme (option) : sous le Pokemon, devant les rayons. Meme rapport plateforme / sprite qu'en combat
        if (o.platFile) {
            var kS = (o.absScale || 100), kP = o.pixel ? PXK : 1;
            var PLt = o.pixel ? pixLayer(c, o.platFile, false) : c.layers.add(importImg(o.platFile));
            PLt.name = uniq(c, "MK Plateforme");
            T(PLt).property("ADBE Anchor Point").setValue([PLt.source.width / 2, PLt.source.height / 2]);
            T(PLt).property("ADBE Position").setValue(pxPos([foot[0], foot[1] - H * 0.02 - 3 * kS / 100]));
            T(PLt).property("ADBE Scale").setValue([kS / 2 / kP, kS / 2 / kP]);
            timeRange(PLt, c, t0, D);
            PLt.moveAfter(A);
        }
        // scene Pokemon (sprites + copies blanches + plateforme) en pre-compo, agrandie autour des pieds ("MK Taille %")
        if (o.stageScale) {
            if (o.pp) pkPPNew(c, n0);   // pixels nets DANS la pre-compo ; la pre-compo elle-meme est agrandie avec lissage
            var stIdx = [A.index, Aw.index, B.index, Bw.index];
            if (o.platFile && PLt) stIdx.push(PLt.index);
            stIdx.sort(function (x, y) { return x - y; });
            var stC = c.layers.precompose(stIdx, uniq(c, "MK Scene " + o.nameA + " - " + o.nameB), true), ST = null;
            for (i = 1; i <= c.numLayers; i++) if (c.layer(i).source == stC) { ST = c.layer(i); break; }
            if (ST) {
                ST.comment = "MK scene";   // pixelPerfect ne touche pas a son echelle ni a sa qualite
                try { ST.quality = LayerQuality.BEST; ST.samplingQuality = LayerSamplingQuality.BICUBIC; } catch (e) {}
                ctrl(ST, "slider", "MK Taille %", o.stageScale);
                T(ST).property("ADBE Anchor Point").setValue(foot);
                T(ST).property("ADBE Position").setValue(foot);
                T(ST).property("ADBE Scale").expression = 'var k=effect("MK Taille %")(1); [k,k]';
            }
        }
        var sp = burst(c, P, t0 + T3, 1.8, "etincelles");
        T(sp).property("ADBE Position").setValue(ctr);
        if (o.dialog) {
            // dlgLines : ligne 1 = 1re boite, ligne 2 = 2e boite ; ligne vide = pas de boite
            var d1 = "Hein ? " + o.nameA + " se met a briller...", d2 = o.nameA + " est devenu " + o.nameB + " !";
            if (o.dlgLines) { d1 = trim(o.dlgLines[0] || ""); d2 = trim(o.dlgLines[1] || ""); }
            if (d1) rpgDialog(c, [d1], P, t0 + 0.2, T3 - 0.3, o.dlgStyle);
            if (d2) rpgDialog(c, [d2], P, t0 + T3 + 0.7, D - T3 - 0.7, o.dlgStyle);
        }
        flashAt(c, WH, t0 + T3, 0.7);
        if (o.pp) pkPPNew(c, n0);   // Pokemon : pixel perfect sur les sprites / plateformes crees
        if (o.group) { var gEv = groupNew(c, n0, "MK Evolution " + o.nameA + " - " + o.nameB); if (o.pp) pkPPGroup(c, gEv); }
    }

    // SCENE DE COMBAT : terrain 2 plateformes, A (pres) contre B (loin), barres de PV, dialogue, transition
    function battleScene(c, P, o) {
        var n0 = c.numLayers, W = c.width, H = c.height, D = Math.max(4, o.dur);
        var t0 = Math.max(c.time, 0.75);      // place pour les flashs de la transition avant la scene
        if (c.duration < t0 + D) c.duration = t0 + D;
        c.time = t0;
        var u = Math.min(W, H) / 1080;
        var far = { x: W * 0.72, y: H * 0.5, w: W * 0.34, h: H * 0.09 }, near = { x: W * 0.27, y: H * 0.86, w: W * 0.46, h: H * 0.12 };
        buildTerrain(c, o, P, [near, far], t0, D);
        var B = addPerso(c, o.fileB, [far.x, far.y - far.h * 0.1], 0.3, o.pixel, false);
        var A = addPerso(c, o.fileA, [near.x, near.y - near.h * 0.1], 0.42, o.pixel, o.flip);
        timeRange(B, c, t0, D); timeRange(A, c, t0, D);
        mb(c, A); mb(c, B);
        T(B).property("ADBE Position").expression = 'var t=time-inPoint; value+[-' + W + '*(1-ease(t,0.1,0.9,0,1)),0]';
        T(A).property("ADBE Position").expression = 'var t=time-inPoint; value+[' + W + '*(1-ease(t,0.1,0.9,0,1)),-Math.abs(Math.sin(time*2.5))*' + (H * 0.006).toFixed(1) + ']';
        hpBar(c, o.nameB, P, t0 + 1.0, D - 1.0, { side: "adversaire", from: 100, to: 30, at: 1.2 });
        hpBar(c, o.nameA, P, t0 + 1.3, D - 1.3, { side: "joueur", from: 100, to: 100 });
        if (o.dialog) rpgDialog(c, [o.nameB + " entre en scene !", "A toi de jouer, " + o.nameA + " !"], P, t0 + 0.9, (D - 0.9) / 2);
        if (o.encounter) rpgEncounter(c, P.c1, 1.2);
        if (o.group) groupNew(c, n0, "MK Combat " + o.nameA + " vs " + o.nameB);
    }

    // ================================================================ 8) LAYOUTS
    function fitLayer(c, L, mode) {
        var r = L.sourceRectAtTime(c.time, false);
        if (!r.width || !r.height) return;
        var k = (mode == "fill") ? Math.max(c.width / r.width, c.height / r.height) : c.width / r.width;
        var s = T(L).property("ADBE Scale");
        if (s.numKeys) { say(L.name + " a des images cles d'echelle : ignore.", true); return; }
        s.setValue([k * 100, k * 100, 100]);
        T(L).property("ADBE Anchor Point").setValue([r.left + r.width / 2, r.top + r.height / 2]);
        T(L).property("ADBE Position").setValue([c.width / 2, c.height / 2]);
    }
    function blurFill(c, L) {
        var r = L.sourceRectAtTime(c.time, false);
        var cover = Math.max(c.width / r.width, c.height / r.height) * 110;
        fitLayer(c, L, "width");
        var bg = L.duplicate();
        bg.name = L.name + " (fond flou)";
        bg.moveAfter(L);
        T(bg).property("ADBE Scale").setValue([cover, cover, 100]);
        ctrl(bg, "slider", "MK Flou", 70);
        ctrl(bg, "slider", "MK Luminosite", -35);
        var b = fx(bg, "ADBE Gaussian Blur 2"); setP(b, "ADBE Gaussian Blur 2-0003", 1);
        try { b.property("ADBE Gaussian Blur 2-0001").expression = E("MK Flou"); } catch (e) {}
        var bc = fx(bg, "ADBE Brightness & Contrast 2");
        try { bc.property("ADBE Brightness & Contrast 2-0001").expression = E("MK Luminosite"); } catch (e) {}
    }

    // ================================================================ 9) PREMIERE (.mogrt)
    function exportMogrt(c, file, silent) {
        var added = 0;
        for (var i = 1; i <= c.numLayers; i++) {
            var L = c.layer(i);
            var fxp = L.property("ADBE Effect Parade");
            if (fxp) for (var j = 1; j <= fxp.numProperties; j++) {
                var ef = fxp.property(j);
                if (ef.name.indexOf("MK ") === 0) {
                    try { ef.property(1).addToMotionGraphicsTemplateAs(c, ef.name.substr(3)); added++; } catch (e) {}
                }
            }
            if (L instanceof TextLayer) {
                try { L.property("ADBE Text Properties").property("ADBE Text Document").addToMotionGraphicsTemplateAs(c, "Texte " + (added + 1)); added++; } catch (e) {}
            }
        }
        // zones protegees : l'intro et la fin gardent leur vitesse quand on etire le clip dans Premiere
        try {
            var mi = new MarkerValue("Intro"); mi.duration = Math.min(0.8, c.duration / 3); mi.protectedRegion = true;
            c.markerProperty.setValueAtTime(0, mi);
            var mo = new MarkerValue("Fin"); mo.duration = Math.min(0.4, c.duration / 4); mo.protectedRegion = true;
            c.markerProperty.setValueAtTime(c.duration - mo.duration, mo);
        } catch (e) {}
        c.motionGraphicTemplateName = c.name;
        var ok = c.exportAsMotionGraphicsTemplate(true, file.fsName);
        if (!silent) say(ok ? ("Exporte : " + file.fsName + "\n" + added + " reglages dans Premiere.") : "Export .mogrt impossible (verifie les preferences Scripts).");
        return ok;
    }
    function packPremiere(P) {
        var dest = Folder.selectDialog("Dossier ou enregistrer les modeles .mogrt");
        if (!dest) return;
        var folder = app.project.items.addFolder("MK Pack Premiere");
        var n = 0, fails = 0;
        function job(name, w, h, dur, build) {
            var c = app.project.items.addComp(name, w, h, 1, dur, 30);
            c.parentFolder = folder;
            c.time = 0;
            build(c);
            if (exportMogrt(c, new File(dest.fsName + "/" + name + ".mogrt"), true)) n++; else fails++;
        }
        var fmts = [["16x9", 1920, 1080], ["9x16", 1080, 1920]];
        var types = ["Damier", "Rayures", "Pois", "Grille", "Rayons"];
        for (var f = 0; f < fmts.length; f++) {
            var tag = fmts[f][0], W = fmts[f][1], H = fmts[f][2];
            for (var t = 0; t < types.length; t++) (function (ty) {
                job("MK Fond " + ty + " " + tag, W, H, 10, function (c) { bgPattern(c, ty, P.c1, P.c2); });
            })(types[t]);
            job("MK Sous-titre gras " + tag, W, H, 3, function (c) { subtitle(c, "Ton sous-titre", { style: "gras", col: P.acc, keyCol: P.c2, keys: [], anim: "pop", start: 0, dur: c.duration, ypct: 0, wps: 5 }); });
            job("MK Sous-titre boite " + tag, W, H, 3, function (c) { subtitle(c, "Ton sous-titre", { style: "boite", col: P.acc, keyCol: P.c2, keys: [], anim: "pop", start: 0, dur: c.duration, ypct: 0, wps: 5 }); });
            job("MK Sous-titre mot-a-mot " + tag, W, H, 3, function (c) { subtitle(c, "Ton sous-titre mot a mot", { style: "pixel", col: P.acc, keyCol: P.acc, keys: [], anim: "motamot", start: 0, dur: c.duration, ypct: 0, wps: 5 }); });
            job("MK Chapitre " + tag, W, H, 4, function (c) { chapterLabel(c, "JOUR 1", "POV Pseudo", P.acc, 0, c.duration); });
            job("MK Grand titre " + tag, W, H, 4, function (c) { bigTitle(c, "TITRE", "sous-titre", P.acc, 0, c.duration); });
            job("MK Mot impact " + tag, W, H, 2, function (c) { impactWord(c, "QUOI", P.acc, 0, c.duration); });
            job("MK Carte commentaire " + tag, W, H, 4, function (c) { callout(c, "VIEWER :", "Ton commentaire ici", P.acc, 0, c.duration); });
            job("MK Credit musique " + tag, W, H, 5, function (c) { musicCredit(c, "Titre - Artiste", P.acc, 0, c.duration); });
            job("MK Lignes de vitesse " + tag, W, H, 3, function (c) { speedLines(c, WH, 0, c.duration); });
            job("MK Confettis " + tag, W, H, 3, function (c) { burst(c, P, 0, c.duration, "confettis"); });
            job("MK Barre progression " + tag, W, H, 10, function (c) { progressBar(c, P.acc); });
            job("MK Projecteur " + tag, W, H, 4, function (c) { spotlight(c, 0, c.duration); });
            job("MK Chat " + tag, W, H, 8, function (c) {
                chatStack(c, [{ user: "Viewer", msg: "Premier message", col: CHAT_COLS[1] }, { user: "Pseudo", msg: "Ton message ici", col: CHAT_COLS[2] }, { user: "Modo", msg: "GG !", col: CHAT_COLS[0] }],
                    { start: 0, interval: 0.9, hold: 5, bg: [0.09, 0.08, 0.12], badge: true, bubble: true, wrap: 32, pos: [c.width * 0.03, c.height * 0.9] });
            });
            job("MK Dialogue RPG " + tag, W, H, 4, function (c) { rpgDialog(c, ["Ton texte de dialogue ici !"], P, 0, 4); });
            job("MK Barre PV " + tag, W, H, 4, function (c) { hpBar(c, "PSEUDO", P, 0, 4); });
            job("MK Transition rencontre " + tag, W, H, 1.5, function (c) { c.time = 0.9; rpgEncounter(c, P.c1, 1.5); });
        }
        say("Pack Premiere : " + n + " modeles exportes" + (fails ? (", " + fails + " echecs") : "") + "\n" + dest.fsName +
            "\n\nDans Premiere : panneau Objets graphiques essentiels > Parcourir > installer, ou glisse les .mogrt dans la timeline.");
    }

    // ================================================================ v5 : OUTILS COMMUNS
    // limites du calque NAME en coordonnees compo (suit position, echelle, parent)
    function BOUNDS(name) {
        return 'var L=thisComp.layer("' + String(name).replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"); var r=L.sourceRectAtTime(time,false);' +
            'var a=L.toComp([r.left,r.top]), z=L.toComp([r.left+r.width,r.top+r.height]);' +
            'var x0=Math.min(a[0],z[0]), y0=Math.min(a[1],z[1]), x1=Math.max(a[0],z[0]), y1=Math.max(a[1],z[1]);';
    }
    function LREF(L) { return 'thisComp.layer("' + String(L.name).replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '")'; }
    function setMatte(L, m) {
        try {
            if (typeof L.setTrackMatte == "function") { m.moveBefore(L); L.setTrackMatte(m, TrackMatteType.ALPHA); m.enabled = false; return; }
        } catch (e) {}
        try { m.moveBefore(L); L.trackMatteType = TrackMatteType.ALPHA; } catch (e) {}
    }
    // effilage du trait (AE 2020+) : debut / fin en %
    function taper(s, a, b) {
        try {
            var tp = s.property("ADBE Vector Stroke Taper");
            tp.property("ADBE Vector Taper Start Length").setValue(a);
            tp.property("ADBE Vector Taper End Length").setValue(b);
        } catch (e) {}
        return s;
    }
    // trace progressif : delai et duree (expressions), courbe douce (quartique)
    function drawOn2(g, delayExpr, durExpr) {
        var tr = C(g).addProperty("ADBE Vector Filter - Trim");
        tr.property("ADBE Vector Trim End").expression =
            'var t=(time-inPoint-(' + delayExpr + '))/Math.max(0.03,' + durExpr + '); t=Math.min(1,Math.max(0,t)); 100*(1-Math.pow(1-t,4))';
        return tr;
    }
    // courbe "sortie avec rebond reglable" (k = 0 : aucun depassement)
    var EASE_BACK = 'function eb(x,k){x=Math.min(1,Math.max(0,x)); var c1=1.70158*k, c3=c1+1; return 1+c3*Math.pow(x-1,3)+c1*Math.pow(x-1,2);}';

    // ================================================================ v5 : TITRES
    // mot impact : arrive en "claque" (zoom qui s'ecrase), rebond, secousse, relief colore, eclat BD
    function impactWord(c, txt, acc, start, dur) {
        // v6.2 : plus de grosse etoile BD derriere le mot, seul le mouvement reste
        var sz = Math.round(Math.min(c.width, c.height) * 0.17);
        var t = mkText(c, String(txt).toUpperCase(), { size: sz, font: pickFont(FONT_BOLD), fill: WH, stroke: BK, sw: Math.round(sz * 0.09) });
        t.name = uniq(c, "MK Impact " + String(txt).substr(0, 12)); t.label = 9;
        ctrl(t, "color", "MK Couleur", WH);
        ctrl(t, "color", "MK Couleur contour", [0.07, 0.05, 0.09]);
        ctrl(t, "color", "MK Couleur relief", acc);
        ctrl(t, "slider", "MK Taille %", 100);
        ctrl(t, "slider", "MK Relief", Math.round(sz * 0.07));
        ctrl(t, "slider", "MK Secousse", Math.round(c.height * 0.026));
        var an = textAnimator(t, "Couleurs");
        animProp(an, "ADBE Text Fill Color", c4(WH), E("MK Couleur"));
        animProp(an, "ADBE Text Stroke Color", c4(BK), E("MK Couleur contour"));
        fullSelector(an);
        var rel = shadow(t, 100, Math.round(sz * 0.07), 0, acc, E("MK Couleur relief"));
        try { rel.property("ADBE Drop Shadow-0004").expression = E("MK Relief"); } catch (e) {}
        var u = Math.min(c.width, c.height) / 1080;
        shadow(t, 55, 6 * u, 22 * u);
        var ip = [c.width / 2, c.height * 0.55];
        if (c.selectedLayers.length) { var bp = selPos(c); ip = [Math.max(sz * 1.2, Math.min(c.width - sz * 1.2, bp[0])), Math.max(sz, Math.min(c.height - sz, bp[1] - c.height * 0.2))]; }
        T(t).property("ADBE Position").setValue(ip);
        T(t).property("ADBE Scale").expression =
            'var t=time-inPoint, k=' + E("MK Taille %") + '/100, s;' +
            'if(t<0){s=0;} else if(t<0.11){var x=t/0.11; s=2.6-1.72*x*x;} else {var u=t-0.11; s=1-0.12*Math.exp(-11*u)*Math.cos(26*u);}' +
            'var o=outPoint-time; if(o<0.12){s*=Math.max(0,o/0.12);} value*s*k';
        T(t).property("ADBE Opacity").expression = 'linear(time-inPoint,0,0.05,0,100)';
        T(t).property("ADBE Position").expression =
            'var u=time-inPoint-0.11, a=' + E("MK Secousse") + '*Math.max(0,1-u/0.35); if(u<0||a<=0){value}else{seedRandom(index,false); value+(wiggle(32,a)-value)}';
        T(t).property("ADBE Rotate Z").expression = 'seedRandom(index,true); value+random(-5,5)';
        t.motionBlur = true; c.motionBlur = true;
        timeRange(t, c, start, dur);
        return t;
    }

    // ================================================================ v5 : CADRES (reglages sur le calque cible)
    // fenetre OS : dessinee en coordonnees compo, toujours nette quelle que soit l'echelle de la video
    function frameWindow(c, L, title, barCol) {
        ctrl(L, "color", "MK Fenetre couleur", barCol);
        ctrl(L, "color", "MK Fenetre icones", WH);
        ctrl(L, "slider", "MK Fenetre bordure", Math.max(4, Math.round(c.height * 0.007)));
        ctrl(L, "slider", "MK Fenetre barre", Math.round(c.height * 0.05));
        ctrl(L, "slider", "MK Fenetre arrondi", Math.round(c.height * 0.01));
        var B = BOUNDS(L.name) + 'var e=function(n){return L.effect(n)(1);}; var b=e("MK Fenetre bordure"), h=e("MK Fenetre barre"), z=h/54;';
        var f = c.layers.addShape(); f.name = uniq(c, "MK Fenetre " + L.name); f.label = 13;
        T(f).property("ADBE Anchor Point").setValue([0, 0]); T(f).property("ADBE Position").setValue([0, 0]);
        var gb = grp(f, "boutons");
        path(gb, [[-9, -9], [9, 9]], false); path(gb, [[9, -9], [-9, 9]], false);
        rect(gb, [17, 17], [-44, 0], 2);
        path(gb, [[-96, 0], [-80, 0]], false);
        roundCap(stroke(gb, WH, 3.5, B + 'e("MK Fenetre icones")'));
        GT(gb).property("ADBE Vector Position").expression = B + '[x1+b-30*z, y0-h/2]';
        GT(gb).property("ADBE Vector Scale").expression = B + '[100*z,100*z]';
        var gw = grp(f, "fenetre");
        var rw = rect(gw, [100, 100], [0, 0]);
        rw.property("ADBE Vector Rect Size").expression = B + '[x1-x0+2*b, y1-y0+h+b]';
        rw.property("ADBE Vector Rect Position").expression = B + '[(x0+x1)/2, (y0-h+y1+b)/2]';
        rw.property("ADBE Vector Rect Roundness").expression = B + 'e("MK Fenetre arrondi")';
        fill(gw, barCol, B + 'e("MK Fenetre couleur")');
        shadow(f, 55, 16, 30);
        f.moveAfter(L);
        f.inPoint = L.inPoint; f.outPoint = L.outPoint;
        var t = mkText(c, title || "cam.exe", { size: 30, font: pickFont(FONT_MONO), fill: WH, just: ParagraphJustification.LEFT_JUSTIFY, anchor: "left-center" });
        t.name = uniq(c, "MK Fenetre titre");
        var ac = textAnimator(t, "Couleur");
        animProp(ac, "ADBE Text Fill Color", c4(WH), LREF(L) + '.effect("MK Fenetre icones")(1)');
        fullSelector(ac);
        T(t).property("ADBE Position").expression = B + '[x0-b+16*z, y0-h/2]';
        T(t).property("ADBE Scale").expression = B + '[100*z,100*z]';
        t.moveBefore(L);
        t.inPoint = L.inPoint; t.outPoint = L.outPoint;
        return f;
    }
    // carte arrondie : tous les reglages (couleur, bordure, arrondi, ombre, inclinaison) sont sur le calque video
    function frameCard(c, L, col) {
        ctrl(L, "color", "MK Carte couleur", col);
        ctrl(L, "slider", "MK Carte bordure", Math.max(4, Math.round(c.height * 0.011)));
        ctrl(L, "slider", "MK Carte arrondi", Math.round(c.height * 0.026));
        ctrl(L, "slider", "MK Carte ombre", 55);
        ctrl(L, "slider", "MK Inclinaison", 0);
        var f = c.layers.addShape(); f.name = uniq(c, "MK Carte " + L.name); f.label = 13;
        f.moveBefore(L); f.parent = L;
        T(f).property("ADBE Anchor Point").setValue([0, 0]); T(f).property("ADBE Position").setValue([0, 0]);
        T(f).property("ADBE Scale").setValue([100, 100]); T(f).property("ADBE Rotate Z").setValue(0);
        var RB = 'var L=parent; var r=L.sourceRectAtTime(time,false); var k=Math.abs(L.transform.scale[0])/100; if(k==0){k=1;} var e=function(n){return L.effect(n)(1);};';
        var g = grp(f, "bord");
        var rr = rect(g, [100, 100], [0, 0]);
        rr.property("ADBE Vector Rect Size").expression = RB + 'var b=e("MK Carte bordure")/k; [r.width+b, r.height+b]';
        rr.property("ADBE Vector Rect Position").expression = RB + '[r.left+r.width/2, r.top+r.height/2]';
        rr.property("ADBE Vector Rect Roundness").expression = RB + 'e("MK Carte arrondi")/k';
        stroke(g, col, 12, RB + 'e("MK Carte couleur")', RB + 'e("MK Carte bordure")/k');
        var RP = 'var L=parent.parent; var r=L.sourceRectAtTime(time,false); var k=Math.abs(L.transform.scale[0])/100; if(k==0){k=1;} var e=function(n){return L.effect(n)(1);};';
        var m = c.layers.addShape(); m.name = uniq(c, "MK Cache " + L.name);
        var gm = grp(m, "cache"), rm = rect(gm, [100, 100], [0, 0]);
        rm.property("ADBE Vector Rect Size").expression = RP + '[r.width, r.height]';
        rm.property("ADBE Vector Rect Position").expression = RP + '[r.left+r.width/2, r.top+r.height/2]';
        rm.property("ADBE Vector Rect Roundness").expression = RP + 'e("MK Carte arrondi")/k';
        fill(gm, WH);
        m.parent = f;
        T(m).property("ADBE Anchor Point").setValue([0, 0]); T(m).property("ADBE Position").setValue([0, 0]); T(m).property("ADBE Scale").setValue([100, 100]);
        setMatte(L, m);
        var s = c.layers.addShape(); s.name = uniq(c, "MK Ombre " + L.name);
        var gs = grp(s, "ombre"), rs = rect(gs, [100, 100], [0, 0]);
        rs.property("ADBE Vector Rect Size").expression = RP + '[r.width, r.height]';
        rs.property("ADBE Vector Rect Position").expression = RP + '[r.left+r.width/2, r.top+r.height/2+' + Math.round(18 * Math.min(c.width, c.height) / 1080) + '/k]';
        rs.property("ADBE Vector Rect Roundness").expression = RP + 'e("MK Carte arrondi")/k';
        fill(gs, BK);
        s.parent = f;
        T(s).property("ADBE Anchor Point").setValue([0, 0]); T(s).property("ADBE Position").setValue([0, 0]); T(s).property("ADBE Scale").setValue([100, 100]);
        T(s).property("ADBE Opacity").expression = 'parent.parent.effect("MK Carte ombre")(1)';
        var bl = fx(s, "ADBE Gaussian Blur 2"); setP(bl, "ADBE Gaussian Blur 2-0001", Math.round(40 * Math.min(c.width, c.height) / 1080));
        s.moveAfter(L);
        if (confirmExpr(T(L).property("ADBE Rotate Z"), "La rotation de " + L.name))
            T(L).property("ADBE Rotate Z").expression = 'value+effect("MK Inclinaison")(1)';
        f.inPoint = m.inPoint = s.inPoint = L.inPoint;
        f.outPoint = m.outPoint = s.outPoint = L.outPoint;
        return f;
    }
    // contour sticker : epaisseur et couleur reglables directement sur le calque (MK Contour ...)
    function frameSticker(c, L, col) {
        var d = gluedCopy(c, L, "MK Contour " + L.name);
        ctrl(L, "color", "MK Contour couleur", col);
        ctrl(L, "slider", "MK Contour epaisseur", Math.max(10, Math.round(c.height * 0.02)));
        ctrl(L, "slider", "MK Contour ombre", 45);
        var K = '/Math.max(0.01,Math.abs(parent.transform.scale[0])/100)';
        var fl = fx(d, "ADBE Fill");
        try { fl.property("ADBE Fill-0002").expression = 'parent.effect("MK Contour couleur")(1)'; } catch (e) {}
        var mm = fx(d, "ADBE Minimax");
        setP(mm, "ADBE Minimax-0001", 2); setP(mm, "ADBE Minimax-0003", 1); setP(mm, "ADBE Minimax-0004", 1);
        try { mm.property("ADBE Minimax-0002").expression = 'Math.round(parent.effect("MK Contour epaisseur")(1)' + K + ')'; } catch (e) {}
        var bl = fx(d, "ADBE Gaussian Blur 2"); setP(bl, "ADBE Gaussian Blur 2-0001", 1.5);
        var sh = shadow(d, 30, 6 * c.height / 1080, 14 * c.height / 1080);
        try { sh.property("ADBE Drop Shadow-0002").expression = 'parent.effect("MK Contour ombre")(1)*2.55'; } catch (e) {}
        return d;
    }

    // ================================================================ v5 : ANIMATIONS
    // glisser : part de HORS de l'ecran (calcule selon la taille du calque), arrive sans depasser (MK Rebond = 0)
    function animSlide(L, dir) {
        var v = DIRS[dir] || [0, 1];
        ctrl(L, "slider", "MK Glisse Duree", 0.6);
        ctrl(L, "slider", "MK Glisse Delai", vcPlayDelay(L));
        ctrl(L, "slider", "MK Glisse Rebond %", 0);
        if (!confirmExpr(T(L).property("ADBE Position"), "La position de " + L.name)) return;
        var off = { "Bas": 'thisComp.height-top+40', "Haut": '-(bot+40)', "Gauche": '-(rgt+40)', "Droite": 'thisComp.width-lft+40' }[dir] || 'thisComp.height-top+40';
        T(L).property("ADBE Position").expression = EASE_BACK +
            'var r=sourceRectAtTime(time,false), s=transform.scale/100, ap=transform.anchorPoint;' +
            'var top=value[1]+(r.top-ap[1])*s[1], bot=value[1]+(r.top+r.height-ap[1])*s[1], lft=value[0]+(r.left-ap[0])*s[0], rgt=value[0]+(r.left+r.width-ap[0])*s[0];' +
            'var d=' + off + ';' +
            'var t=time-inPoint-' + E("MK Glisse Delai") + ', p=eb(t/Math.max(0.05,' + E("MK Glisse Duree") + '),' + E("MK Glisse Rebond %") + '/100);' +
            'var o=[' + v[0] + ',' + v[1] + ']*d*(1-p); value+(value.length>2?[o[0],o[1],0]:o)';
        L.motionBlur = true; try { L.containingComp.motionBlur = true; } catch (e) {}
    }
    // secousse "impact" : petit pop d'echelle + tremblement qui s'amortit (a la tete de lecture)
    function animShake(c, L, dur) {
        var t0 = c.time.toFixed(3);
        ctrl(L, "slider", "MK Secousse", Math.round(c.height * 0.035));
        ctrl(L, "slider", "MK Secousse Duree", 0.55);
        ctrl(L, "slider", "MK Secousse Pop %", 10);
        var core = 'var d=time-' + t0 + ', D=' + E("MK Secousse Duree") + '; if(d<0||d>D){value}else{var q=Math.pow(1-d/D,2);';
        T(L).property("ADBE Position").expression = core + 'seedRandom(index,false); value+(wiggle(26,' + E("MK Secousse") + '*q)-value)}';
        T(L).property("ADBE Rotate Z").expression = core + 'seedRandom(index+7,false); value+(wiggle(22,' + E("MK Secousse") + '*0.07*q)-value)}';
        if (confirmExpr(T(L).property("ADBE Scale"), "L'echelle de " + L.name))
            T(L).property("ADBE Scale").expression = 'var d=time-' + t0 + '; d<0?value:value*(1+' + E("MK Secousse Pop %") + '/100*Math.exp(-9*d)*Math.cos(18*d))';
        L.motionBlur = true; c.motionBlur = true;
    }
    // zoom punch : zoom rapide avec leger rebond, maintien, puis retour doux (MK Punch Retour)
    function animPunch(c, L, amt) {
        var t0 = c.time.toFixed(3);
        ctrl(L, "slider", "MK Punch %", Math.round((amt - 1) * 100));
        ctrl(L, "slider", "MK Punch Entree", 0.12);
        ctrl(L, "slider", "MK Punch Maintien", 0.6);
        ctrl(L, "check", "MK Punch Retour", 1);
        if (!confirmExpr(T(L).property("ADBE Scale"), "L'echelle de " + L.name)) return;
        T(L).property("ADBE Scale").expression = EASE_BACK +
            'var d=time-' + t0 + ', A=' + E("MK Punch %") + '/100, I=Math.max(0.02,' + E("MK Punch Entree") + '), H=' + E("MK Punch Maintien") + ';' +
            'var p=d<0?0:eb(d/I,0.6); if(' + E("MK Punch Retour") + '&&d>I+H){p*=1-ease(d,I+H,I+H+0.35,0,1);} else if(d>I){p*=1+0.03*Math.min(1,(d-I)/Math.max(0.1,H));}' +
            'value*(1+A*p)';
        L.motionBlur = true; c.motionBlur = true;
    }

    // ================================================================ v5 : TRANSITIONS
    // flou de mouvement des transitions : assez d'echantillons pour un trajet de toute la largeur en une image (plus de copies en escalier)
    function vcBlurSamples(c) { try { if (c.motionBlurSamplesPerFrame < 64) c.motionBlurSamplesPerFrame = 64; if (c.motionBlurAdaptiveSampleLimit < 256) c.motionBlurAdaptiveSampleLimit = 256; } catch (e) {} }
    // vignette douce : ovale noir adouci (remplace l'image vignette.png a bords durs)
    function vcSoftVignette(c, name, t0, D, op) {
        var W = c.width, H = c.height, l = c.layers.addSolid([0, 0, 0], uniq(c, name), W, H, c.pixelAspect), m = l.property("ADBE Mask Parade").addProperty("ADBE Mask Atom"), sh = new Shape(), rx = W * 0.62, ry = H * 0.66, k = 0.5523;
        sh.vertices = [[W / 2, H / 2 - ry], [W / 2 + rx, H / 2], [W / 2, H / 2 + ry], [W / 2 - rx, H / 2]];
        sh.inTangents = [[-rx * k, 0], [0, -ry * k], [rx * k, 0], [0, ry * k]]; sh.outTangents = [[rx * k, 0], [0, ry * k], [-rx * k, 0], [0, -ry * k]]; sh.closed = true;
        m.property("ADBE Mask Shape").setValue(sh); m.inverted = true; m.property("ADBE Mask Feather").setValue([H * 0.45, H * 0.45]);
        ctrl(l, "slider", "MK Vignette %", op || 55); T(l).property("ADBE Opacity").expression = E("MK Vignette %");
        timeRange(l, c, t0, D); l.moveToBeginning(); return l;
    }
    // video de volet (noir -> blanc) : aller jusqu'au milieu, puis retour : l'ecran est couvert au milieu et redevient visible
    function vcVoletAR(v) { try { v.timeRemapEnabled = true; v.property("ADBE Time Remapping").expression = 'var D=outPoint-inPoint, h=D/2, t=time-inPoint, k=Math.min(0.55,source.duration-0.04)/h; t<h ? t*k : Math.max(0,(D-t))*k'; } catch (e) {} }
    function trWipe(c, dir, c1, c2, dur) {
        var ang = { "Droite": 20, "Gauche": 200, "Bas": 110, "Haut": 290 }[dir];
        if (ang === undefined) ang = 20;
        var D = diag(c);
        var l = c.layers.addShape(); l.name = uniq(c, "MK Volet"); l.label = 14;
        ctrl(l, "color", "MK Couleur 1", c1);
        ctrl(l, "color", "MK Couleur 2", c2);
        ctrl(l, "angle", "MK Angle", ang);
        var st = Math.max(0, c.time - dur / 2);
        timeRange(l, c, st, dur);
        var cols = [c2, c1], names = ["MK Couleur 2", "MK Couleur 1"];
        for (var i = 1; i >= 0; i--) {
            var g = grp(l, i ? "volet 1" : "volet 2");
            rect(g, [D, D * 3], [0, 0]);
            fill(g, cols[i], E(names[i]));
            var p = GT(g).property("ADBE Vector Position");
            var d0 = st + i * dur * 0.12, d1 = st + dur - (1 - i) * dur * 0.12;
            p.setValueAtTime(d0, [-D * 1.05, 0]);
            p.setValueAtTime(d1, [D * 1.05, 0]);
            ease(p, 80);
        }
        T(l).property("ADBE Position").setValue([c.width / 2, c.height / 2]);
        T(l).property("ADBE Rotate Z").expression = E("MK Angle");
        l.motionBlur = true; c.motionBlur = true;
        return l;
    }
    // flash : 5 styles. Couleur reglable (MK Couleur), duree = champ Duree transition
    var FLASHES = ["Blanc", "Couleur", "Double", "Noir (fondu)", "Bloom (lumiere)"];
    function trFlash(c, col, dur, kind) {
        kind = kind || "Blanc";
        if (kind == "Bloom (lumiere)") {
            var st = Math.max(0, c.time - dur * 0.4);
            var a = adjust(c, "MK Flash bloom", st, dur * 1.4);
            ctrl(a, "slider", "MK Intensite", 100);
            var g = fx(a, "ADBE Glo2"); setP(g, "ADBE Glo2-0002", 30); setP(g, "ADBE Glo2-0003", 120);
            var gi = g.property("ADBE Glo2-0004");
            gi.setValueAtTime(st, 0); gi.setValueAtTime(st + dur * 0.4, 3.5); gi.setValueAtTime(st + dur * 1.4, 0); ease(gi, 70);
            var bc = fx(a, "ADBE Brightness & Contrast 2"), bb = bc.property("ADBE Brightness & Contrast 2-0001");
            bb.setValueAtTime(st, 0); bb.setValueAtTime(st + dur * 0.4, 70); bb.setValueAtTime(st + dur * 1.4, 0); ease(bb, 70);
            T(a).property("ADBE Opacity").expression = E("MK Intensite");
            return a;
        }
        var colr = (kind == "Blanc") ? WH : ((kind == "Noir (fondu)") ? BK : col);
        var D = (kind == "Noir (fondu)") ? dur * 2.2 : dur;
        var l = c.layers.addSolid(WH, uniq(c, "MK Flash " + kind), c.width, c.height, c.pixelAspect);
        ctrl(l, "color", "MK Couleur", colr);
        var f = fx(l, "ADBE Fill"); try { f.property("ADBE Fill-0002").expression = E("MK Couleur"); } catch (e) {}
        var s = Math.max(0, c.time - D * (kind == "Noir (fondu)" ? 0.45 : 0.3));
        timeRange(l, c, s, D);
        var op = T(l).property("ADBE Opacity");
        if (kind == "Double") {
            op.setValueAtTime(s, 0); op.setValueAtTime(s + D * 0.15, 100); op.setValueAtTime(s + D * 0.35, 10);
            op.setValueAtTime(s + D * 0.5, 100); op.setValueAtTime(s + D, 0);
        } else if (kind == "Noir (fondu)") {
            op.setValueAtTime(s, 0); op.setValueAtTime(s + D * 0.45, 100); op.setValueAtTime(s + D * 0.55, 100); op.setValueAtTime(s + D, 0);
        } else {
            // simple : expression (independante du fps) - montee lineaire jusqu'a la coupe, decroissance quadratique (rapide puis douce)
            var P = Math.min(D * 0.3, 2 * c.frameDuration);
            l.inPoint = Math.max(0, c.time - P); l.outPoint = Math.min(c.duration, l.inPoint + D);
            op.expression = 'var t=time-inPoint, P=' + P.toFixed(4) + ', D=Math.max(P+0.01,outPoint-inPoint); t<P?100*t/P:100*Math.pow(1-Math.min(1,(t-P)/(D-P)),2)';
            return l;
        }
        ease(op, 60);
        return l;
    }
    // glitch : plus long et plus violent (decalages, blocs, dechirures, couleurs, barres)
    function trGlitch(c, dur) {
        dur = Math.max(0.2, dur);
        var st = Math.max(0, c.time - dur / 2), u = Math.min(c.width, c.height) / 1080;
        var a = adjust(c, "MK Glitch", st, dur);
        ctrl(a, "slider", "MK Intensite", 100);
        var I = E("MK Intensite") + '/100';
        var F = 'var f=Math.floor(time*24);';
        var o = fx(a, "ADBE Offset");
        try { o.property("ADBE Offset-0001").expression = F + 'seedRandom(f,true); random()<0.35?value:value+[random(-' + Math.round(420 * u) + ',' + Math.round(420 * u) + ')*' + I + ', random(-' + Math.round(60 * u) + ',' + Math.round(60 * u) + ')*' + I + ']'; } catch (e) {}
        var m = fx(a, "ADBE Mosaic"); setP(m, "ADBE Mosaic-0003", 1);
        try {
            m.property("ADBE Mosaic-0001").expression = F + 'seedRandom(f+7,true); random()<0.45?Math.round(random(16,60)):Math.round(thisComp.width/2)';
            m.property("ADBE Mosaic-0002").expression = F + 'seedRandom(f+7,true); random()<0.45?Math.round(random(40,160)):Math.round(thisComp.height/2)';
        } catch (e) {}
        var td = fx(a, "ADBE Turbulent Displace");
        try { c6P(td, /^(pinning|epinglage|épinglage)$/i, 2); } catch (e0) {}   // bords epingles : pas de noir qui entre par les bords
        try { setP(td, "ADBE Turbulent Displace-0001", 5); td.property("ADBE Turbulent Displace-0002").expression = F + 'seedRandom(f+11,true); random()<0.6?random(60,220)*' + I + ':0'; setP(td, "ADBE Turbulent Displace-0003", Math.round(18 * u)); } catch (e) {}
        var hl = fx(a, "ADBE Color Balance (HLS)");
        try { hl.property("ADBE Color Balance (HLS)-0001").expression = F + 'seedRandom(f+3,true); random()<0.5?random(-90,90)*' + I + ':0'; } catch (e) {}
        var bc = fx(a, "ADBE Brightness & Contrast 2");
        try { bc.property("ADBE Brightness & Contrast 2-0001").expression = F + 'seedRandom(f+5,true); random()<0.25?random(30,90)*' + I + ':0'; bc.property("ADBE Brightness & Contrast 2-0002").expression = '30*' + I; } catch (e) {}
        var n = fx(a, "ADBE Noise"); try { n.property("ADBE Noise-0001").expression = '18*' + I; } catch (e) {}
        var b = fx(a, "ADBE Motion Blur"); setP(b, "ADBE Motion Blur-0001", 90);
        try { b.property("ADBE Motion Blur-0002").expression = F + 'seedRandom(f+9,true); random()<0.4?random(60,200)*' + (I + '*' + u.toFixed(2)) + ':0'; } catch (e) {}
        // barres de couleur qui clignotent
        var l = c.layers.addShape(); l.name = uniq(c, "MK Glitch barres"); l.label = 14;
        timeRange(l, c, st, dur);
        var cols = [[1, 0.1, 0.6], [0.1, 0.95, 1], WH, BK, [1, 0.9, 0.1]];
        for (var i = 0; i < 10; i++) {
            var g = grp(l, "barre " + (i + 1));
            rect(g, [c.width * 1.2, Math.round(c.height * (0.008 + Math.random() * 0.05))], [0, 0]);
            fill(g, cols[i % cols.length]);
            GT(g).property("ADBE Vector Position").expression = 'var f=Math.floor(time*24); seedRandom(' + (i * 13 + 1) + '+f*7,true); [random(-thisComp.width*0.4,thisComp.width*0.4), random(-thisComp.height/2,thisComp.height/2)]';
            GT(g).property("ADBE Vector Group Opacity").expression = 'var f=Math.floor(time*24); seedRandom(' + (i * 17 + 3) + '+f*5,true); random()<0.3?100:0';
        }
        T(l).property("ADBE Position").setValue([c.width / 2, c.height / 2]);
        T(l).property("ADBE Opacity").expression = LREF(a) + '.effect("MK Intensite")(1)*0.7';
        try { l.blendingMode = BlendingMode.DIFFERENCE; } catch (e) {}
        return a;
    }

    // ================================================================ v5 : LOOKS (les essentiels)
    var LOOKS = ["N&B", "Flashback sepia", "Cine (teal & orange)", "Chaud", "Froid / nuit", "Reve (couleur)", "Dramatique (couleur)", "VHS", "Film vintage", "Seuil meme (N&B dur)", "Deep fried (meme)"];
    function look(c, kind, col, dur) {
        var a = adjust(c, "MK Look " + kind, c.time, dur);
        ctrl(a, "slider", "MK Intensite", 100);
        T(a).property("ADBE Opacity").expression = E("MK Intensite");
        var tri = function (hi, mid, lo, blend) {
            var t = fx(a, "ADBE Tritone"); setP(t, "ADBE Tritone-0001", c4(hi)); setP(t, "ADBE Tritone-0002", c4(mid)); setP(t, "ADBE Tritone-0003", c4(lo)); setP(t, "ADBE Tritone-0004", blend); return t;
        };
        if (kind == "N&B") {
            fx(a, "ADBE Black&White");
            var bc = fx(a, "ADBE Brightness & Contrast 2"); setP(bc, "ADBE Brightness & Contrast 2-0002", 35);
            var n = fx(a, "ADBE Noise"); setP(n, "ADBE Noise-0001", 5);
        } else if (kind == "Flashback sepia") {
            var t = fx(a, "ADBE Tint"); setP(t, "ADBE Tint-0001", c4([0.13, 0.07, 0.03])); setP(t, "ADBE Tint-0002", c4([1, 0.93, 0.78])); setP(t, "ADBE Tint-0003", 100);
            var n2 = fx(a, "ADBE Noise"); setP(n2, "ADBE Noise-0001", 14);
            var b2 = fx(a, "ADBE Brightness & Contrast 2"); try { b2.property("ADBE Brightness & Contrast 2-0001").expression = 'wiggle(12,5)'; } catch (e) {}
            var v = fx(a, "CC Vignette"); setP(v, "CS Vignette-0001", 60);
        } else if (kind == "Cine (teal & orange)") {
            tri([1, 0.82, 0.62], [0.55, 0.5, 0.45], [0.02, 0.18, 0.22], 55);
            var b3 = fx(a, "ADBE Brightness & Contrast 2"); setP(b3, "ADBE Brightness & Contrast 2-0002", 18);
            var v3 = fx(a, "CC Vignette"); setP(v3, "CS Vignette-0001", 45);
        } else if (kind == "Chaud") {
            tri([1, 0.92, 0.75], [0.62, 0.48, 0.34], [0.12, 0.06, 0.04], 70);
        } else if (kind == "Froid / nuit") {
            tri([0.8, 0.9, 1], [0.32, 0.42, 0.58], [0.02, 0.04, 0.12], 45);
            var b5 = fx(a, "ADBE Brightness & Contrast 2"); setP(b5, "ADBE Brightness & Contrast 2-0001", -15); setP(b5, "ADBE Brightness & Contrast 2-0002", 12);
            var v5 = fx(a, "CC Vignette"); setP(v5, "CS Vignette-0001", 55);
        } else if (kind == "Reve (couleur)") {
            ctrl(a, "color", "MK Couleur", col);
            var g = fx(a, "ADBE Glo2"); setP(g, "ADBE Glo2-0002", 55); setP(g, "ADBE Glo2-0003", 80); setP(g, "ADBE Glo2-0004", 0.7);
            var t4 = fx(a, "ADBE Tint"); setP(t4, "ADBE Tint-0003", 25);
            try { t4.property("ADBE Tint-0002").expression = E("MK Couleur"); } catch (e) {}
            var b4 = fx(a, "ADBE Brightness & Contrast 2"); setP(b4, "ADBE Brightness & Contrast 2-0001", 8);
        } else if (kind == "Dramatique (couleur)") {
            ctrl(a, "color", "MK Couleur", col);
            var t6 = fx(a, "ADBE Tint"); setP(t6, "ADBE Tint-0003", 75);
            try { t6.property("ADBE Tint-0002").expression = E("MK Couleur"); } catch (e) {}
            var b6 = fx(a, "ADBE Brightness & Contrast 2"); setP(b6, "ADBE Brightness & Contrast 2-0002", 30);
            var v6 = fx(a, "CC Vignette"); setP(v6, "CS Vignette-0001", 85);
        } else if (kind == "VHS") {
            var bl = fx(a, "ADBE Gaussian Blur 2"); setP(bl, "ADBE Gaussian Blur 2-0001", 2.5); setP(bl, "ADBE Gaussian Blur 2-0002", 2); setP(bl, "ADBE Gaussian Blur 2-0003", 1);
            var hs = fx(a, "ADBE Color Balance (HLS)"); setP(hs, "ADBE Color Balance (HLS)-0003", -25);
            var vb = fx(a, "ADBE Venetian Blinds"); setP(vb, "ADBE Venetian Blinds-0001", 18); setP(vb, "ADBE Venetian Blinds-0003", 4); setP(vb, "ADBE Venetian Blinds-0004", 1);
            var o = fx(a, "ADBE Offset"); try { o.property("ADBE Offset-0001").expression = 'seedRandom(Math.floor(time*12),true); value+[random()<0.08?random(-14,14):0,0]'; } catch (e) {}
            var n7 = fx(a, "ADBE Noise"); setP(n7, "ADBE Noise-0001", 12);
            var b7 = fx(a, "ADBE Brightness & Contrast 2"); try { b7.property("ADBE Brightness & Contrast 2-0001").expression = 'wiggle(10,4)'; } catch (e) {}
        } else if (kind == "Film vintage") {
            var t8 = fx(a, "ADBE Tint"); setP(t8, "ADBE Tint-0003", 40);
            var n8 = fx(a, "ADBE Noise"); setP(n8, "ADBE Noise-0001", 18);
            var b8 = fx(a, "ADBE Brightness & Contrast 2"); setP(b8, "ADBE Brightness & Contrast 2-0002", 18);
            try { b8.property("ADBE Brightness & Contrast 2-0001").expression = 'wiggle(14,6)'; } catch (e) {}
            var bl8 = fx(a, "ADBE Gaussian Blur 2"); setP(bl8, "ADBE Gaussian Blur 2-0001", 1.5);
            var v8 = fx(a, "CC Vignette"); setP(v8, "CS Vignette-0001", 70);
        } else if (kind == "Seuil meme (N&B dur)") {
            // N&B + contraste + posterisation a 2 niveaux : noir / blanc purs (fiable sur toutes les versions)
            fx(a, "ADBE Black&White");
            var b9 = fx(a, "ADBE Brightness & Contrast 2"); setP(b9, "ADBE Brightness & Contrast 2-0002", 60);
            var ps = fx(a, "ADBE Posterize"); setP(ps, "ADBE Posterize-0001", 2);
            var n9 = fx(a, "ADBE Noise"); setP(n9, "ADBE Noise-0001", 18);
        } else if (kind == "Deep fried (meme)") {
            var h10 = fx(a, "ADBE Color Balance (HLS)"); setP(h10, "ADBE Color Balance (HLS)-0003", 80);
            var b10 = fx(a, "ADBE Brightness & Contrast 2"); setP(b10, "ADBE Brightness & Contrast 2-0001", 10); setP(b10, "ADBE Brightness & Contrast 2-0002", 85);
            var sp = fx(a, "ADBE Sharpen"); setP(sp, "ADBE Sharpen-0001", 120);
            var n10 = fx(a, "ADBE Noise"); setP(n10, "ADBE Noise-0001", 25);
            var t10 = fx(a, "ADBE Tint"); setP(t10, "ADBE Tint-0001", c4([0.3, 0.05, 0])); setP(t10, "ADBE Tint-0002", c4([1, 0.85, 0.2])); setP(t10, "ADBE Tint-0003", 30);
        }
        return a;
    }

    // ================================================================ v5 : LAYOUTS GENERAUX (sur les calques selectionnes)
    function coverRect(c, L, x, y, w, h) {   // v7.1 : gere aussi les positions a dimensions separees et les calques parentes
        if ($.global.UP) { $.global.UP.fit(c, L, x, y, w, h, true); return; }   // v7.5 : noyau commun up_core.jsx
        try { if (L.parent) L.parent = null; } catch (e0) {}
        var r = L.sourceRectAtTime(c.time, false);
        if (!r.width || !r.height) return;
        var k = Math.max(w / r.width, h / r.height) * 100, tr = T(L);
        var s = tr.property("ADBE Scale");
        try { while (s.numKeys) s.removeKey(1); s.expression = ""; } catch (e) {}
        var sv = s.value; sv[0] = k; sv[1] = k; s.setValue(sv);
        var A = tr.property("ADBE Anchor Point"), av = A.value; av[0] = r.left + r.width / 2; av[1] = r.top + r.height / 2; A.setValue(av);
        var p = tr.property("ADBE Position");
        if (p.dimensionsSeparated) {
            var px = tr.property("ADBE Position_0"), py = tr.property("ADBE Position_1");
            try { while (px.numKeys) px.removeKey(1); px.expression = ""; while (py.numKeys) py.removeKey(1); py.expression = ""; } catch (e2) {}
            px.setValue(x + w / 2); py.setValue(y + h / 2);
        } else {
            try { while (p.numKeys) p.removeKey(1); p.expression = ""; } catch (e3) {}
            var pv = p.value; pv[0] = x + w / 2; pv[1] = y + h / 2; p.setValue(pv);
        }
    }
    function rectMatte(c, L, x, y, w, h, rnd) {
        var m = c.layers.addShape(); m.name = uniq(c, "MK Zone " + L.name);
        var g = grp(m, "zone"); rect(g, [w, h], [x + w / 2, y + h / 2], rnd || 0); fill(g, WH);
        T(m).property("ADBE Anchor Point").setValue([0, 0]); T(m).property("ADBE Position").setValue([0, 0]);
        m.inPoint = L.inPoint; m.outPoint = L.outPoint;
        setMatte(L, m);
        return m;
    }
    function dividers(c, acc, lines, start) {
        var l = c.layers.addShape(); l.name = uniq(c, "MK Separateurs"); l.label = 13;
        ctrl(l, "color", "MK Couleur", acc);
        ctrl(l, "slider", "MK Epaisseur", Math.max(4, Math.round(c.height * 0.008)));
        for (var i = 0; i < lines.length; i++) {
            var g = grp(l, "ligne " + (i + 1));
            path(g, lines[i], false);
            stroke(g, acc, 8, E("MK Couleur"), E("MK Epaisseur"));
            drawOn2(g, '0', '0.35');
        }
        T(l).property("ADBE Anchor Point").setValue([0, 0]); T(l).property("ADBE Position").setValue([0, 0]);
        timeRange(l, c, start, c.duration - start);
        shadow(l, 40, 4, 10);
        return l;
    }
    function layoutSplit(c, Ls, acc) {
        if (Ls.length < 2) throw "Ecran partage : selectionne 2 calques (videos, images...).";
        var W = c.width, H = c.height, vert = H > W;
        for (var i = 0; i < 2; i++) {
            var x = vert ? 0 : i * W / 2, y = vert ? i * H / 2 : 0, w = vert ? W : W / 2, h = vert ? H / 2 : H;
            coverRect(c, Ls[i], x, y, w, h); rectMatte(c, Ls[i], x, y, w, h);
        }
        dividers(c, acc, [vert ? [[0, H / 2], [W, H / 2]] : [[W / 2, 0], [W / 2, H]]], c.time);
    }
    function layoutGrid(c, Ls, acc) {
        // v6.2 : autant de calques que tu veux (avant : 4 maximum) ; la derniere rangee s'etale sur toute la largeur
        if (Ls.length < 2) throw "Grille : selectionne au moins 2 calques.";
        var W = c.width, H = c.height, n = Ls.length, cols = Math.ceil(Math.sqrt(n * (W >= H ? 1 : 0.5))), rows, i, lines = [];
        cols = Math.max(1, Math.min(n, cols)); rows = Math.ceil(n / cols);
        var h = H / rows;
        for (var r = 0; r < rows; r++) {
            var inRow = Math.min(cols, n - r * cols), w = W / inRow;
            for (var k = 0; k < inRow; k++) {
                i = r * cols + k;
                coverRect(c, Ls[i], k * w, r * h, w, h); rectMatte(c, Ls[i], k * w, r * h, w, h);
                if (k > 0) lines.push([[k * w, r * h], [k * w, (r + 1) * h]]);
            }
            if (r > 0) lines.push([[0, r * h], [W, r * h]]);
        }
        if (lines.length) dividers(c, acc, lines, c.time);
    }
    var CORNERS = ["Haut droite", "Haut gauche", "Bas droite", "Bas gauche"];
    function layoutPip(c, L, corner, acc) {
        var r = L.sourceRectAtTime(c.time, false);
        if (!r.width) return;
        var W = c.width, H = c.height, w = Math.round(Math.min(W, H) * (W > H ? 0.6 : 0.55)), h = w * r.height / r.width, m = Math.round(Math.min(W, H) * 0.04);
        var right = corner.indexOf("droite") > 0, bottom = corner.indexOf("Bas") === 0;
        coverRect(c, L, right ? W - m - w : m, bottom ? H - m - h : m, w, h);
        frameCard(c, L, acc);
    }
    function letterbox(c) {
        // v6.2 : vraies images cles sur MK Hauteur % (ouverture a la tete de lecture, fermeture a la fin de la compo) : deplace-les a la main
        var t0 = c.time, l = c.layers.addShape(); l.name = uniq(c, "MK Bandes cine"); l.label = 13;
        ctrl(l, "slider", "MK Hauteur %", 0);
        ctrl(l, "color", "MK Couleur", BK);
        for (var i = 0; i < 2; i++) {
            var g = grp(l, i ? "bas" : "haut");
            var rr = rect(g, [100, 100], [0, 0]);
            rr.property("ADBE Vector Rect Size").expression = '[thisComp.width+20, thisComp.height*Math.max(0,' + E("MK Hauteur %") + ')/100]';
            rr.property("ADBE Vector Rect Position").expression = 'var h=thisComp.height*Math.max(0,' + E("MK Hauteur %") + ')/100; [thisComp.width/2, ' + (i ? 'thisComp.height-h/2' : 'h/2') + ']';
            fill(g, BK, E("MK Couleur"));
        }
        T(l).property("ADBE Anchor Point").setValue([0, 0]); T(l).property("ADBE Position").setValue([0, 0]);
        timeRange(l, c, t0, c.duration - t0);
        var hp = l.property("ADBE Effect Parade").property("MK Hauteur %").property("ADBE Slider Control-0001");
        c7Keys(c, hp, t0, [[0, 0], [15, 11]], "doux");
        var fEnd = (c.duration - t0) * 30;
        if (fEnd > 45) c7Keys(c, hp, t0, [[fEnd - 15, 11], [fEnd - 1, 0]], "doux");
        return l;
    }

    // ================================================================ v5 : EFFETS +
    // lignes de vitesse manga : fines, pointues vers le centre, larges vers le bord, scintillent "en 2"
    function speedLines(c, col, start, dur) {
        var ctr = selPos(c);
        var l = c.layers.addShape(); l.name = uniq(c, "MK Lignes de vitesse"); l.label = 11;
        ctrl(l, "color", "MK Couleur", col);
        ctrl(l, "slider", "MK Zone libre %", 55);
        ctrl(l, "slider", "MK Epaisseur", Math.max(3, Math.round(c.height * 0.006)));
        ctrl(l, "slider", "MK Densite %", 75);
        ctrl(l, "slider", "MK Images/s", 12);
        var D = diag(c), N = 110;
        for (var i = 0; i < N; i++) {
            var g = grp(l, "ligne " + (i + 1));
            path(g, [[0, 0], [D, -1], [D, 1]], true);
            fill(g, col, E("MK Couleur"));
            var ang = (i + Math.random() * 0.9) * 360 / N;
            var seed = 'var f=Math.floor(time*Math.max(1,' + E("MK Images/s") + ')); seedRandom(' + (i * 37 + 11) + '+f*101,true);';
            GT(g).property("ADBE Vector Rotation").expression = seed + (ang.toFixed(2)) + '+random(-1.2,1.2)';
            GT(g).property("ADBE Vector Position").expression = 'seedRandom(' + (i * 53 + 7) + ',true); var r0=random(0.8,1.7), ph0=random(); var sp=Math.max(1,' + E("MK Images/s") + ')/12; var ph=(time*1.6*sp+ph0)%1; var a=degreesToRadians(' + ang.toFixed(2) + '); var r=' + E("MK Zone libre %") + '/100*Math.min(thisComp.width,thisComp.height)/2*r0*(1.35-0.45*ph); [Math.cos(a)*r, Math.sin(a)*r]';
            GT(g).property("ADBE Vector Scale").expression = seed + '[100,' + E("MK Epaisseur") + '*100*random(0.5,1.9)]';
            GT(g).property("ADBE Vector Group Opacity").expression = seed + 'var on=random()<' + E("MK Densite %") + '/100; seedRandom(' + (i * 53 + 7) + ',true); random(); var sp=Math.max(1,' + E("MK Images/s") + ')/12, ph=(time*1.6*sp+random())%1; on?100*Math.sin(Math.PI*ph):0';
        }
        T(l).property("ADBE Position").setValue(ctr);
        T(l).property("ADBE Opacity").expression = 'var a=Math.min(1,(time-inPoint)/0.1,(outPoint-time)/0.1); value*Math.max(0,a)';
        timeRange(l, c, start, dur);
        return l;
    }
    // cercle dessine : courbe lisse (28 points), trait effile facon marqueur, trace en douceur
    function circleMark(c, col, start, dur) {
        // v6.2 : cercle au marqueur qui entoure le calque selectionne (a sa taille), trace souple, bouts effiles, leger contour sombre
        var b = c.selectedLayers.length ? c7Box(c, c.selectedLayers[0], c.time) : null, u = Math.min(c.width, c.height) / 1080;
        var ctr = b ? [b.cx, b.cy] : selPos(c);
        var rx = b ? Math.max(70 * u, b.w * 0.62) : Math.round(Math.min(c.width, c.height) * 0.24), ry = b ? Math.max(60 * u, b.h * 0.6) : Math.round(rx * 0.64);
        var l = c.layers.addShape(); l.name = uniq(c, "MK Cercle"); l.label = 11;
        ctrl(l, "color", "MK Couleur", col);
        ctrl(l, "slider", "MK Epaisseur", Math.max(8, Math.round(15 * u)));
        ctrl(l, "slider", "MK Trace (s)", 0.45);
        var N = 26, turns = 1.12, v = [], it = [], ot = [], dt = turns * 2 * Math.PI / (N - 1), i;
        for (i = 0; i < N; i++) {
            var t = -Math.PI * 0.6 + i * dt, k = 1 - 0.025 + 0.06 * i / (N - 1) + 0.015 * Math.sin(i * 1.3);
            var dx = -Math.sin(t) * rx * k * dt / 3, dy = Math.cos(t) * ry * k * dt / 3;
            v.push([Math.cos(t) * rx * k, Math.sin(t) * ry * k]); it.push([-dx, -dy]); ot.push([dx, dy]);
        }
        var parts = [["cercle", col, 0, E("MK Couleur")], ["contour sombre", [0.05, 0.05, 0.07], 7 * u, null]];
        for (i = 0; i < 2; i++) {
            var g = grp(l, parts[i][0]);
            pathT(g, v, it, ot, false);
            try { var rg = C(g).addProperty("ADBE Vector Filter - Roughen"); rg.property("ADBE Vector Roughen Size").setValue(1.6 * u); rg.property("ADBE Vector Roughen Detail").setValue(3); } catch (e) {}
            drawOn2(g, '0', E("MK Trace (s)"));
            taper(roundCap(stroke(g, parts[i][1], 14 * u, parts[i][3], E("MK Epaisseur") + '+' + parts[i][2].toFixed(1))), 22, 45);
            GT(g).property("ADBE Vector Rotation").setValue(-6);
            if (i) GT(g).property("ADBE Vector Group Opacity").setValue(40);
        }
        T(l).property("ADBE Position").setValue(ctr);
        T(l).property("ADBE Scale").expression = 'var t=time-inPoint; value*ease(t,0,0.3,0.94,1)';
        T(l).property("ADBE Opacity").expression = FADE_OUT;
        timeRange(l, c, start, dur);
        return l;
    }
    // fleche dessinee : trait courbe effile, puis la pointe se trace a son tour
    function arrowMark(c, col, start, dur) {
        var ctr = selPos(c), S = Math.min(c.width, c.height) / 1080;
        var l = c.layers.addShape(); l.name = uniq(c, "MK Fleche"); l.label = 11;
        ctrl(l, "color", "MK Couleur", col);
        ctrl(l, "slider", "MK Epaisseur", Math.max(6, Math.round(c.height * 0.012)));
        ctrl(l, "slider", "MK Trace (s)", 0.4);
        var dx = 150, dy = -40, n = Math.sqrt(dx * dx + dy * dy); dx /= n; dy /= n;
        function arm(deg) { var r = deg * Math.PI / 180; return [(dx * Math.cos(r) - dy * Math.sin(r)) * 66 * S, (dx * Math.sin(r) + dy * Math.cos(r)) * 66 * S]; }
        for (var s = 0; s < 2; s++) {
            var gh = grp(l, "pointe " + (s + 1));
            path(gh, [[0, 0], arm(s ? -148 : 148)], false);
            drawOn2(gh, E("MK Trace (s)") + '*0.9', E("MK Trace (s)") + '*0.35');
            roundCap(stroke(gh, col, 12, E("MK Couleur"), E("MK Epaisseur")));
        }
        var g1 = grp(l, "trait");
        pathT(g1, [[-330 * S, 190 * S], [0, 0]], [[0, 0], [-160 * S, 30 * S]], [[50 * S, -170 * S], [0, 0]], false);
        drawOn2(g1, '0', E("MK Trace (s)"));
        taper(roundCap(stroke(g1, col, 12, E("MK Couleur"), E("MK Epaisseur"))), 35, 0);
        T(l).property("ADBE Position").setValue([ctr[0] - 0.2 * Math.min(c.width, c.height), ctr[1] + 0.14 * Math.min(c.width, c.height)]);
        T(l).property("ADBE Opacity").expression = FADE_OUT;
        shadow(l, 40, 4, 6);
        timeRange(l, c, start, dur);
        return l;
    }
    // censure sur une FORME : selectionne la forme (calque de forme / masque) qui definit la zone.
    // Sans selection, une forme "MK Zone censure" est creee : modifie-la, anime-la ou suis-la (tracking).
    function censorShape(c, kind, start, dur) {
        var s = c.selectedLayers, zones = [], i;
        for (i = 0; i < s.length; i++) {
            var okZ = (s[i] instanceof ShapeLayer); try { if (!okZ && s[i].property("ADBE Mask Parade").numProperties > 0) okZ = true; } catch (e) {}
            if (!okZ) throw "Censure : \"" + s[i].name + "\" n'est pas une forme. Selectionne la FORME (ou un calque avec masque) qui couvre la zone, ou rien pour en creer une.";
            zones.push(s[i]);
        }
        if (!zones.length) {
            var z = c.layers.addShape(); z.name = uniq(c, "MK Zone censure"); z.label = 1;
            var g = grp(z, "zone"); rect(g, [Math.round(c.width * 0.28), Math.round(c.height * 0.18)], [0, 0], Math.round(c.height * 0.02)); fill(g, WH);
            T(z).property("ADBE Position").setValue([c.width / 2, c.height / 2]);
            timeRange(z, c, start, dur);
            zones.push(z);
        }
        var out = [];
        for (i = 0; i < zones.length; i++) {
            var Z = zones[i], a;
            if (kind == "noir") {
                a = c.layers.addSolid([0, 0, 0], uniq(c, "MK Censure noir"), c.width, c.height, c.pixelAspect);
                ctrl(a, "color", "MK Couleur", BK);
                var fl = fx(a, "ADBE Fill"); try { fl.property("ADBE Fill-0002").expression = E("MK Couleur"); } catch (e) {}
            } else {
                a = c.layers.addSolid([0, 0, 0], uniq(c, "MK Censure " + kind), c.width, c.height, c.pixelAspect);
                a.adjustmentLayer = true;
                if (kind == "pixel") {
                    ctrl(a, "slider", "MK Taille pixel", Math.max(12, Math.round(c.height * 0.028)));
                    var m = fx(a, "ADBE Mosaic"); setP(m, "ADBE Mosaic-0003", 1);
                    try {
                        m.property("ADBE Mosaic-0001").expression = 'Math.max(1,Math.round(thisComp.width/Math.max(2,' + E("MK Taille pixel") + ')))';
                        m.property("ADBE Mosaic-0002").expression = 'Math.max(1,Math.round(thisComp.height/Math.max(2,' + E("MK Taille pixel") + ')))';
                    } catch (e) {}
                } else {
                    ctrl(a, "slider", "MK Flou", 45);
                    var b = fx(a, "ADBE Gaussian Blur 2"); setP(b, "ADBE Gaussian Blur 2-0003", 1);
                    try { b.property("ADBE Gaussian Blur 2-0001").expression = E("MK Flou"); } catch (e) {}
                }
            }
            a.label = 1;
            a.moveBefore(Z);
            a.inPoint = Z.inPoint; a.outPoint = Z.outPoint;
            setMatte(a, Z);
            out.push(a);
        }
        return out;
    }

    // ================================================================ v5 : RPG
    // barre de PV (DA console portable sombre, dessin vectoriel original)
    // MK PV % : 2 images cles posees (depart -> arrivee) ; ajoute-en d'autres pour plusieurs coups.
    // Couleur continue : chaque pourcent change la teinte (100 = vert ... 0 = rouge).
    // barre de PV (v5.1, fidele aux jeux) : bandeau sombre colle au bord de l'ecran avec un coin biseaute,
    // etiquette PV, barre ombree (reflet haut / ombre bas), couleur a chaque pourcent (ou paliers vert / jaune / rouge),
    // vidage a vitesse constante, compteur et barre d'EXP cote joueur, symbole male / femelle
    function hpBar(c, name, P, start, dur, o) {
        o = o || {};
        var pl = (o.side == "joueur"), W = c.width, H = c.height, u = Math.min(W, H) / 1080;
        var PW = Math.round(780 * u), PH = Math.round((pl ? (typeof o.exp == "number" ? 200 : 170) : 140) * u), SL = Math.round(56 * u), IN = pl ? SL : 0, OUT = Math.round(80 * u);
        var pn = c.layers.addShape(); pn.name = uniq(c, "MK Barre PV " + name); pn.label = 9;
        var REF = LREF(pn);
        ctrl(pn, "slider", "MK PV %", 100);
        ctrl(pn, "slider", "MK PV max", o.max || 100);
        ctrl(pn, "slider", "MK Niveau", o.lvl || 50);
        ctrl(pn, "slider", "MK Sexe (1 M, 2 F)", o.sex || 0);
        var showExp = pl && typeof o.exp == "number";   // barre d'EXP seulement si demandee (o.exp = %)
        if (showExp) ctrl(pn, "slider", "MK EXP %", o.exp);
        ctrl(pn, "check", "MK Paliers du jeu", !!o.tiers);
        ctrl(pn, "check", "MK Secousse", !!o.shake);
        ctrl(pn, "color", "MK Couleur panneau", [0.16, 0.17, 0.2]);
        ctrl(pn, "slider", "MK Opacite panneau %", 90);
        ctrl(pn, "color", "MK Couleur bord", [0.8, 0.82, 0.87]);
        ctrl(pn, "color", "MK Couleur texte", WH);
        ctrl(pn, "color", "MK Couleur etiquette", [0.98, 0.74, 0.18]);
        ctrl(pn, "color", "MK Couleur EXP", [0.27, 0.62, 1]);
        var hp = pn.property("ADBE Effect Parade").property("MK PV %").property("ADBE Slider Control-0001");
        var from = o.from === undefined ? 100 : o.from, to = o.to === undefined ? 30 : o.to;
        var tA = start + (o.at === undefined ? 0.9 : o.at);
        hp.setValueAtTime(tA, from);
        if (to != from) hp.setValueAtTime(tA + Math.max(0.3, Math.abs(from - to) / 100 * 1.6), to);   // lineaire, comme dans le jeu
        var PV = 'var p=Math.min(100,Math.max(0,effect("MK PV %")(1)));';
        var PVr = 'var p=Math.min(100,Math.max(0,' + REF + '.effect("MK PV %")(1)));';
        var COL = PV + 'var c=effect("MK Paliers du jeu")(1)>0?(p>50?[0.3,0.86,0.38,1]:(p>20?[0.98,0.8,0.14,1]:[0.95,0.26,0.22,1])):hslToRgb([p/100*0.3333,0.85,0.5,1]);';
        var BX = Math.round(190 * u) + IN, BW = Math.round(470 * u), BY = Math.round(98 * u), BH = Math.round(16 * u);
        var WX = PV + 'var w=Math.max(0.01,' + BW + '*p/100);';
        function strip(nm, h, dy, colExpr) {
            var g = grp(pn, nm), r = rect(g, [BW, h], [0, 0]);
            r.property("ADBE Vector Rect Size").expression = WX + '[w,' + h + ']';
            r.property("ADBE Vector Rect Position").expression = WX + '[' + BX + '+w/2,' + (BY + dy) + ']';
            fill(g, [0.3, 0.86, 0.38], colExpr);
            return g;
        }
        // symbole male / femelle (dessine, pas de police speciale)
        var gx = (pl ? PW - 150 * u : PW - SL - 150 * u), gy = 46 * u, gr = 11 * u;
        var gm = grp(pn, "male");
        path(gm, [[gx + gr * 0.7, gy - gr * 0.7], [gx + gr * 1.9, gy - gr * 1.9]], false);
        path(gm, [[gx + gr * 1.0, gy - gr * 1.9], [gx + gr * 1.9, gy - gr * 1.9], [gx + gr * 1.9, gy - gr * 1.0]], false);
        ellipse(gm, [gr * 2, gr * 2], [gx, gy]);
        stroke(gm, [0.35, 0.65, 1], 4 * u);
        GT(gm).property("ADBE Vector Group Opacity").expression = 'Math.round(effect("MK Sexe (1 M, 2 F)")(1))==1?100:0';
        var gf = grp(pn, "femelle");
        path(gf, [[gx, gy + gr], [gx, gy + gr * 2.3]], false);
        path(gf, [[gx - gr * 0.6, gy + gr * 1.7], [gx + gr * 0.6, gy + gr * 1.7]], false);
        ellipse(gf, [gr * 2, gr * 2], [gx, gy - gr * 0.3]);
        stroke(gf, [1, 0.42, 0.5], 4 * u);
        GT(gf).property("ADBE Vector Group Opacity").expression = 'Math.round(effect("MK Sexe (1 M, 2 F)")(1))==2?100:0';
        // barre : reflet, ombre, couleur
        var sr = strip("pv reflet", Math.round(BH * 0.3), -Math.round(BH * 0.28), COL + '[c[0]+(1-c[0])*0.45,c[1]+(1-c[1])*0.45,c[2]+(1-c[2])*0.45,1]');
        strip("pv ombre", Math.round(BH * 0.36), Math.round(BH * 0.32), COL + '[c[0]*0.7,c[1]*0.7,c[2]*0.7,1]');
        strip("pv", BH, 0, COL + 'c');
        var gt = grp(pn, "pv piste");
        rect(gt, [BW + 8 * u, BH + 8 * u], [BX + BW / 2, BY], 3 * u);
        stroke(gt, [0.8, 0.82, 0.87], 3 * u, E("MK Couleur bord")); fill(gt, [0.07, 0.07, 0.09]);
        var gl = grp(pn, "etiquette PV"); rect(gl, [62 * u, BH + 14 * u], [BX - 38 * u, BY], 6 * u); fill(gl, [0.98, 0.74, 0.18], E("MK Couleur etiquette"));
        if (showExp) {
            var EX0 = IN + Math.round(60 * u), EXW = PW - EX0 - Math.round(30 * u), EY = Math.round(178 * u);
            var ge = grp(pn, "exp"), re = rect(ge, [10, 10], [0, 0]);
            var EW = 'var e=Math.min(100,Math.max(0,effect("MK EXP %")(1))); var w=Math.max(0.01,' + EXW + '*e/100);';
            re.property("ADBE Vector Rect Size").expression = EW + '[w,' + Math.round(7 * u) + ']';
            re.property("ADBE Vector Rect Position").expression = EW + '[' + EX0 + '+w/2,' + EY + ']';
            fill(ge, [0.27, 0.62, 1], E("MK Couleur EXP"));
            var get = grp(pn, "exp piste"); rect(get, [EXW + 6 * u, 13 * u], [EX0 + EXW / 2, EY], 2 * u);
            fill(get, [0.07, 0.07, 0.09]); stroke(get, [0.8, 0.82, 0.87], 2 * u, E("MK Couleur bord"));
        }
        var gh = grp(pn, "reflet panneau");
        path(gh, pl ? [[SL + 4 * u, 5 * u], [PW + OUT, 5 * u]] : [[-OUT, 5 * u], [PW - 4 * u, 5 * u]], false);
        var sh = stroke(gh, WH, 3 * u); sh.property("ADBE Vector Stroke Opacity").setValue(22);
        var gp = grp(pn, "panneau");
        path(gp, pl ? [[SL, 0], [PW + OUT, 0], [PW + OUT, PH], [0, PH]] : [[-OUT, 0], [PW, 0], [PW - SL, PH], [-OUT, PH]], true);
        stroke(gp, [0.8, 0.82, 0.87], 4 * u, E("MK Couleur bord"));
        var fp = fill(gp, [0.16, 0.17, 0.2], E("MK Couleur panneau"));
        fp.property("ADBE Vector Fill Opacity").expression = E("MK Opacite panneau %");
        T(pn).property("ADBE Anchor Point").setValue([0, 0]);
        T(pn).property("ADBE Position").setValue(o.pos || (pl ? [W - PW, Math.round(H * 0.53)] : [0, Math.round(H * 0.06)]));
        T(pn).property("ADBE Position").expression =
            'var t=time-inPoint, o=outPoint-time; var q=Math.max(1-ease(t,0,0.3,0,1),1-ease(o,0,0.25,0,1)); var s=[0,0];' +
            'if(effect("MK Secousse")(1)>0){var sp=effect("MK PV %")(1).speed; if(sp<-5){seedRandom(Math.floor(time*30),true); var a=Math.min(1,-sp/60)*' + (10 * u).toFixed(2) + '; s=[random(-a,a),random(-a,a)];}}' +
            'value+[' + (pl ? '' : '-') + (PW + OUT) + '*q,0]+s';
        shadow(pn, 35, 6, 12);
        mb(c, pn);
        timeRange(pn, c, start, dur);
        var font = pickFont(FONT_PIXEL);
        if (!/PressStart|Minecraft|VT323/i.test(font)) font = pickFont(FONT_BOLD);
        var big = /PressStart/i.test(font) ? 0.72 : 1;
        function child(str, size, pos, just, anchor, colExpr, fnt) {
            var t = mkText(c, str, { size: size, font: fnt || font, fill: WH, just: just, anchor: anchor });
            t.name = uniq(c, "MK Barre PV texte");
            var an = textAnimator(t, "Couleur");
            animProp(an, "ADBE Text Fill Color", c4(WH), colExpr);
            fullSelector(an);
            t.parent = pn; mb(c, t);
            T(t).property("ADBE Scale").setValue([100, 100]);
            T(t).property("ADBE Position").setValue(pos);
            timeRange(t, c, start, dur);
            return t;
        }
        var TXT = REF + '.effect("MK Couleur texte")(1)';
        var nm = child(name, Math.round(44 * u * big), [34 * u + IN, 46 * u], ParagraphJustification.LEFT_JUSTIFY, "left-center", TXT);
        T(nm).property("ADBE Scale").expression = 'var r=sourceRectAtTime(time,false), m=' + Math.round(380 * u) + '; var k=r.width>m?m/r.width*100:100; [k,k]';
        var lvx = pl ? PW - 30 * u : PW - SL - 34 * u;
        var lv = child("N.50", Math.round(36 * u * big), [lvx, 46 * u], ParagraphJustification.RIGHT_JUSTIFY, "right-center", TXT);
        lv.property("ADBE Text Properties").property("ADBE Text Document").expression = '"N." + Math.round(' + REF + '.effect("MK Niveau")(1))';
        child("PV", Math.round(22 * u), [BX - 38 * u, BY], ParagraphJustification.CENTER_JUSTIFY, "center", '[0.1,0.1,0.12,1]', pickFont(FONT_BOLD));
        if (pl) {
            var nb = child("100/ 100", Math.round(36 * u * big), [PW - 30 * u, 142 * u], ParagraphJustification.RIGHT_JUSTIFY, "right-center", TXT);
            nb.property("ADBE Text Properties").property("ADBE Text Document").expression =
                PVr + 'var m=Math.round(' + REF + '.effect("MK PV max")(1)); Math.ceil(p/100*m)+"/ "+m';
        }
        return pn;
    }

    // barre de PV facon Noir / Blanc : bandeau clair en fleche colle au bord de l'ecran, nom + sexe + niveau au-dessus,
    // jauge PV dedans ; cote joueur, PV en chiffres dans un bandeau sombre dessous. Pas de barre d'EXP.
    // Modifiables : MK PV %, MK PV max, MK Niveau, MK Sexe, MK Paliers du jeu, MK Couleur ...
    function hpBarBW(c, name, P, start, dur, o) {
        o = o || {};
        var pl = (o.side == "joueur"), W = c.width, H = c.height, u = H / 1080;
        var SW = Math.round(W * (pl ? 0.47 : 0.48)), SH = Math.round(36 * u), TIP = Math.round(44 * u), OUT = Math.round(80 * u);
        var pn = c.layers.addShape(); pn.name = uniq(c, "MK Barre PV " + name); pn.label = 9;
        var REF = LREF(pn);
        ctrl(pn, "slider", "MK PV %", 100);
        ctrl(pn, "slider", "MK PV max", o.max || 100);
        ctrl(pn, "slider", "MK Niveau", o.lvl || 50);
        ctrl(pn, "slider", "MK Sexe (1 M, 2 F)", o.sex || 0);
        ctrl(pn, "check", "MK Paliers du jeu", o.tiers === undefined ? true : !!o.tiers);
        ctrl(pn, "check", "MK Secousse", !!o.shake);
        ctrl(pn, "color", "MK Couleur bandeau", [0.96, 0.96, 0.95]);
        ctrl(pn, "color", "MK Couleur ombre", [0.22, 0.22, 0.25]);
        ctrl(pn, "color", "MK Couleur texte", WH);
        var hp = pn.property("ADBE Effect Parade").property("MK PV %").property("ADBE Slider Control-0001");
        var from = o.from === undefined ? 100 : o.from, to = o.to === undefined ? 30 : o.to;
        var tA = start + (o.at === undefined ? 0.9 : o.at);
        hp.setValueAtTime(tA, from);
        if (to != from) hp.setValueAtTime(tA + Math.max(0.3, Math.abs(from - to) / 100 * 1.6), to);
        var PV = 'var p=Math.min(100,Math.max(0,effect("MK PV %")(1)));';
        var PVr = 'var p=Math.min(100,Math.max(0,' + REF + '.effect("MK PV %")(1)));';
        var COL = PV + 'var c=effect("MK Paliers du jeu")(1)>0?(p>50?[0.3,0.86,0.38,1]:(p>20?[0.98,0.8,0.14,1]:[0.95,0.26,0.22,1])):hslToRgb([p/100*0.3333,0.85,0.5,1]);';
        // jauge PV dans le bandeau
        var GW = Math.round(330 * u), GH = Math.round(14 * u), GY = Math.round(SH / 2);
        var GX = pl ? TIP + Math.round(120 * u) : SW - TIP - Math.round(40 * u) - GW;
        var WX = PV + 'var w=Math.max(0.01,' + GW + '*p/100);';
        var gr1 = grp(pn, "pv reflet"), r1 = rect(gr1, [GW, 4 * u], [0, 0]);
        r1.property("ADBE Vector Rect Size").expression = WX + '[w,' + Math.round(4 * u) + ']';
        r1.property("ADBE Vector Rect Position").expression = WX + '[' + GX + '+w/2,' + (GY - Math.round(GH * 0.25)) + ']';
        fill(gr1, WH, COL + '[c[0]+(1-c[0])*0.5,c[1]+(1-c[1])*0.5,c[2]+(1-c[2])*0.5,1]');
        var gr2 = grp(pn, "pv"), r2 = rect(gr2, [GW, GH], [0, 0]);
        r2.property("ADBE Vector Rect Size").expression = WX + '[w,' + GH + ']';
        r2.property("ADBE Vector Rect Position").expression = WX + '[' + GX + '+w/2,' + GY + ']';
        fill(gr2, [0.3, 0.86, 0.38], COL + 'c');
        var gt = grp(pn, "pv piste"); rect(gt, [GW + 8 * u, GH + 8 * u], [GX + GW / 2, GY], 2 * u);
        fill(gt, [0.2, 0.2, 0.22]); stroke(gt, [0.12, 0.12, 0.14], 2 * u);
        var gl = grp(pn, "etiquette PV"); rect(gl, [56 * u, GH + 10 * u], [GX - 38 * u, GY], 3 * u); fill(gl, [0.16, 0.16, 0.18]);
        // symbole male / femelle, a gauche du niveau
        var gx = pl ? SW - Math.round(250 * u) : SW - TIP - Math.round(250 * u), gy = -Math.round(38 * u), gr = 11 * u;
        var gm = grp(pn, "male");
        path(gm, [[gx + gr * 0.7, gy - gr * 0.7], [gx + gr * 1.9, gy - gr * 1.9]], false);
        path(gm, [[gx + gr * 1.0, gy - gr * 1.9], [gx + gr * 1.9, gy - gr * 1.9], [gx + gr * 1.9, gy - gr * 1.0]], false);
        ellipse(gm, [gr * 2, gr * 2], [gx, gy]);
        stroke(gm, [0.35, 0.65, 1], 5 * u);
        GT(gm).property("ADBE Vector Group Opacity").expression = 'Math.round(effect("MK Sexe (1 M, 2 F)")(1))==1?100:0';
        var gf = grp(pn, "femelle");
        path(gf, [[gx, gy + gr], [gx, gy + gr * 2.3]], false);
        path(gf, [[gx - gr * 0.6, gy + gr * 1.7], [gx + gr * 0.6, gy + gr * 1.7]], false);
        ellipse(gf, [gr * 2, gr * 2], [gx, gy - gr * 0.3]);
        stroke(gf, [1, 0.42, 0.5], 5 * u);
        GT(gf).property("ADBE Vector Group Opacity").expression = 'Math.round(effect("MK Sexe (1 M, 2 F)")(1))==2?100:0';
        // bandeaux : clair (fleche) + ombre / chiffres
        var NBH = Math.round(66 * u);
        var gs = grp(pn, pl ? "bandeau chiffres" : "ombre");
        if (pl) path(gs, [[Math.round(TIP * 1.5), SH], [SW + OUT, SH], [SW + OUT, SH + NBH], [Math.round(TIP * 1.5) + Math.round(26 * u), SH + NBH]], true);
        else path(gs, [[-OUT, SH], [SW - Math.round(TIP * 1.5), SH], [SW - Math.round(TIP * 1.5) - Math.round(12 * u), SH + Math.round(12 * u)], [-OUT, SH + Math.round(12 * u)]], true);
        fill(gs, [0.22, 0.22, 0.25], E("MK Couleur ombre"));
        var gp = grp(pn, "bandeau");
        path(gp, pl ? [[TIP, 0], [SW + OUT, 0], [SW + OUT, SH], [TIP, SH], [0, SH / 2]] : [[-OUT, 0], [SW - TIP, 0], [SW, SH / 2], [SW - TIP, SH], [-OUT, SH]], true);
        fill(gp, [0.96, 0.96, 0.95], E("MK Couleur bandeau"));
        stroke(gp, [0.35, 0.35, 0.38], 2 * u);
        T(pn).property("ADBE Anchor Point").setValue([0, 0]);
        T(pn).property("ADBE Position").setValue(o.pos || (pl ? [W - SW, Math.round(H * 0.6)] : [0, Math.round(H * 0.2)]));
        T(pn).property("ADBE Position").expression =
            'var t=time-inPoint, o=outPoint-time; var q=Math.max(1-ease(t,0,0.3,0,1),1-ease(o,0,0.25,0,1)); var s=[0,0];' +
            'if(effect("MK Secousse")(1)>0){var sp=effect("MK PV %")(1).speed; if(sp<-5){seedRandom(Math.floor(time*30),true); var a=Math.min(1,-sp/60)*' + (10 * u).toFixed(2) + '; s=[random(-a,a),random(-a,a)];}}' +
            'value+[' + (pl ? '' : '-') + (SW + OUT) + '*q,0]+s';
        shadow(pn, 30, 4, 8);
        timeRange(pn, c, start, dur);
        var font = pickFont(FONT_PIXEL);
        if (!/PressStart|Minecraft|VT323/i.test(font)) font = pickFont(FONT_BOLD);
        var big = /PressStart/i.test(font) ? 0.72 : 1;
        var TXT = REF + '.effect("MK Couleur texte")(1)';
        function child(str, size, pos, just, anchor, colExpr, outline) {
            var t = mkText(c, str, { size: size, font: font, fill: WH, just: just, anchor: anchor, stroke: outline ? [0.13, 0.13, 0.16] : null, sw: Math.round(7 * u) });
            t.name = uniq(c, "MK Barre PV texte");
            var an = textAnimator(t, "Couleur");
            animProp(an, "ADBE Text Fill Color", c4(WH), colExpr);
            fullSelector(an);
            t.parent = pn;
            T(t).property("ADBE Scale").setValue([100, 100]);
            T(t).property("ADBE Position").setValue(pos);
            timeRange(t, c, start, dur);
            return t;
        }
        var nx = pl ? TIP + Math.round(70 * u) : Math.round(90 * u), lvx = pl ? SW - Math.round(60 * u) : SW - TIP - Math.round(40 * u);
        var nm = child(name, Math.round(52 * u * big), [nx, -Math.round(38 * u)], ParagraphJustification.LEFT_JUSTIFY, "left-center", TXT, true);
        T(nm).property("ADBE Scale").expression = 'var r=sourceRectAtTime(time,false), m=' + Math.round(SW * 0.45) + '; var k=r.width>m?m/r.width*100:100; [k,k]';
        var lv = child("N.50", Math.round(44 * u * big), [lvx, -Math.round(38 * u)], ParagraphJustification.RIGHT_JUSTIFY, "right-center", TXT, true);
        lv.property("ADBE Text Properties").property("ADBE Text Document").expression = '"N." + Math.round(' + REF + '.effect("MK Niveau")(1))';
        child("PV", Math.round(22 * u), [GX - 38 * u, GY], ParagraphJustification.CENTER_JUSTIFY, "center", '[0.98,0.74,0.18,1]', false);
        if (pl) {
            var nb = child("100/100", Math.round(50 * u * big), [SW - Math.round(60 * u), SH + Math.round(NBH / 2)], ParagraphJustification.RIGHT_JUSTIFY, "right-center", TXT, true);
            nb.property("ADBE Text Properties").property("ADBE Text Document").expression =
                PVr + 'var m=Math.round(' + REF + '.effect("MK PV max")(1)); Math.ceil(p/100*m)+"/"+m';
        }
        return pn;
    }

    // texte de combat facon Noir / Blanc : bandeau sombre sur toute la largeur en bas, liseret rouge, texte blanc contoure
    function battleText(c, L, P, start, per) {
        var W = c.width, H = c.height, u = H / 1080, bh = Math.round(H * 0.225);
        var b = c.layers.addShape(); b.name = uniq(c, "MK Dialogue combat"); b.label = 9;
        var REF = LREF(b);
        ctrl(b, "color", "MK Couleur fond", [0.2, 0.2, 0.22]);
        ctrl(b, "slider", "MK Opacite fond %", 90);
        ctrl(b, "color", "MK Couleur liseret", [0.55, 0.12, 0.13]);
        ctrl(b, "color", "MK Couleur texte", WH);
        ctrl(b, "slider", "MK Vitesse (car/s)", 32);
        var gl = grp(b, "liseret"); rect(gl, [W + 40, Math.round(8 * u)], [0, -bh / 2]);
        fill(gl, [0.55, 0.12, 0.13], E("MK Couleur liseret"));
        var gb = grp(b, "bandeau"); rect(gb, [W + 40, bh], [0, 0]);
        var fb = fill(gb, [0.2, 0.2, 0.22], E("MK Couleur fond"));
        fb.property("ADBE Vector Fill Opacity").expression = E("MK Opacite fond %");
        T(b).property("ADBE Position").setValue([W / 2, H - bh / 2]);
        T(b).property("ADBE Opacity").expression = 'var t=time-inPoint, o=outPoint-time; 100*Math.max(0,Math.min(1,t/0.12,o/0.12))';
        timeRange(b, c, start, L.length * per);
        var font = pickFont(FONT_PIXEL), wide = /PressStart/i.test(font);
        if (!/PressStart|Minecraft|VT323/i.test(font)) font = pickFont(FONT_BOLD);
        var fs = Math.round((wide ? 40 : 60) * u);
        var chars = Math.max(12, Math.floor((W - 160 * u) / (fs * (wide ? 1.0 : 0.58))));
        var TXT = REF + '.effect("MK Couleur texte")(1)';
        for (var i = 0; i < L.length; i++) {
            var tx = mkText(c, wrapText(L[i], chars), { size: fs, font: font, fill: WH, stroke: [0.08, 0.08, 0.1], sw: Math.round(8 * u), just: ParagraphJustification.LEFT_JUSTIFY, anchor: "left-top" });
            tx.name = uniq(c, "MK Dialogue texte"); tx.label = 9;
            T(tx).property("ADBE Anchor Point").expression = "";
            T(tx).property("ADBE Anchor Point").setValue([0, 0]);
            T(tx).property("ADBE Position").setValue([Math.round(70 * u), H - bh + Math.round(40 * u) + fs]);
            var an = textAnimator(tx, "Couleur");
            animProp(an, "ADBE Text Fill Color", c4(WH), TXT);
            fullSelector(an);
            tx.property("ADBE Text Properties").property("ADBE Text Document").expression =
                'var s=value+""; s.substr(0,Math.floor(Math.max(0,time-inPoint-0.1)*' + REF + '.effect("MK Vitesse (car/s)")(1)))';
            timeRange(tx, c, start + i * per, per);
        }
        return b;
    }

    // boite de dialogue : 3 styles (Clair / Sombre / Palette), couleurs modifiables (MK Couleur ...) ; "Jeu (N/B)" = bandeau de combat
    var DIALOG_STYLES = ["Clair", "Sombre", "Palette"];
    function rpgDialog(c, L, P, start, per, style) {
        if (/^Jeu/.test(style || "")) return battleText(c, L, P, start, per);
        var W = c.width, H = c.height, u = Math.min(W, H) / 1080;
        var bw = Math.round(W * 0.92), bh = Math.round((W > H ? 250 : 300) * u);
        var cx = W / 2, cy = H - bh / 2 - Math.round(H * 0.04);
        var S = {
            "Clair": { fond: [0.97, 0.96, 0.92], bord: [0.16, 0.16, 0.22], deco: P.c2, txt: [0.16, 0.16, 0.22] },
            "Sombre": { fond: [0.13, 0.13, 0.16], bord: [0.85, 0.86, 0.9], deco: P.acc, txt: WH },
            "Palette": { fond: P.c1, bord: P.acc, deco: P.c2, txt: WH }
        }[style || "Clair"] || null;
        if (!S) S = { fond: [0.97, 0.96, 0.92], bord: [0.16, 0.16, 0.22], deco: P.c2, txt: [0.16, 0.16, 0.22] };
        var b = c.layers.addShape(); b.name = uniq(c, "MK Dialogue"); b.label = 9;
        var REF = LREF(b);
        ctrl(b, "color", "MK Couleur fond", S.fond);
        ctrl(b, "color", "MK Couleur bord", S.bord);
        ctrl(b, "color", "MK Couleur deco", S.deco);
        ctrl(b, "color", "MK Couleur texte", S.txt);
        ctrl(b, "slider", "MK Vitesse (car/s)", 32);
        var gi = grp(b, "liseret");
        rect(gi, [bw - 30 * u, bh - 30 * u], [0, 0], 10 * u);
        stroke(gi, S.deco, 5 * u, E("MK Couleur deco"));
        var go = grp(b, "boite");
        rect(go, [bw, bh], [0, 0], 18 * u);
        stroke(go, S.bord, 10 * u, E("MK Couleur bord"));
        fill(go, S.fond, E("MK Couleur fond"));
        T(b).property("ADBE Position").setValue([cx, cy]);
        T(b).property("ADBE Scale").expression = 'var t=time-inPoint, o=outPoint-time; var k=Math.max(0,Math.min(1,t/0.15,o/0.12)); [100,100*k]';
        shadow(b, 45, 8, 16);
        timeRange(b, c, start, L.length * per);
        var font = pickFont(FONT_PIXEL), wide = /PressStart/i.test(font);
        var fs = Math.round((wide ? 32 : 46) * u);
        var chars = Math.max(12, Math.floor((bw - 130 * u) / (fs * (wide ? 1.0 : 0.6))));
        var TXT = REF + '.effect("MK Couleur texte")(1)';
        for (var i = 0; i < L.length; i++) {
            var tx = mkText(c, wrapText(L[i], chars), { size: fs, font: font, fill: S.txt, just: ParagraphJustification.LEFT_JUSTIFY, anchor: "left-top" });
            tx.name = uniq(c, "MK Dialogue texte"); tx.label = 9;
            T(tx).property("ADBE Anchor Point").expression = "";
            T(tx).property("ADBE Anchor Point").setValue([0, 0]);
            T(tx).property("ADBE Position").setValue([cx - bw / 2 + 60 * u, cy - bh / 2 + 50 * u + fs]);
            var an = textAnimator(tx, "Couleur");
            animProp(an, "ADBE Text Fill Color", c4(S.txt), TXT);
            fullSelector(an);
            tx.property("ADBE Text Properties").property("ADBE Text Document").expression =
                'var s=value+""; s.substr(0,Math.floor(Math.max(0,time-inPoint-0.1)*' + REF + '.effect("MK Vitesse (car/s)")(1)))';
            timeRange(tx, c, start + i * per, per);
            var tg = c.layers.addShape(); tg.name = uniq(c, "MK Dialogue suite");
            var g = grp(tg, "fleche");
            path(g, [[-14 * u, -8 * u], [14 * u, -8 * u], [0, 10 * u]], true);
            fill(g, S.txt, TXT);
            T(tg).property("ADBE Position").setValue([cx + bw / 2 - 60 * u, cy + bh / 2 - 45 * u]);
            T(tg).property("ADBE Position").expression = 'value+[0,-Math.abs(Math.sin(time*6))*' + (8 * u).toFixed(2) + ']';
            T(tg).property("ADBE Opacity").expression = 'var v=' + REF + '.effect("MK Vitesse (car/s)")(1); (time-inPoint-0.1)*v>=' + L[i].length + '?100:0';
            timeRange(tg, c, start + i * per, per);
        }
        return b;
    }

    // messages de chat INDIVIDUELS : chaque ligne = une bulle seule qui apparait (pop), reste, disparait
    function chatSingle(c, items, o) {
        var out = [];
        for (var i = 0; i < items.length; i++) {
            out.push(chatStack(c, [items[i]], { start: o.start + i * o.dur, interval: 1, hold: o.dur, bg: o.bg, badge: o.badge, bubble: true,
                wrap: o.wrap, pos: [c.width * (c.width > c.height ? 0.3 : 0.08), c.height * 0.8], pop: true, size: 150 }));
        }
        return out;
    }

    // PIXEL ART NET : AE en apercu 1/2 ou 1/4 (ou "Auto") saute des pixels de la source AVANT de l'agrandir ;
    // sur un sprite de 40 px agrandi x7,5 ca donne une bouillie. On place donc chaque image dans une pre-compo x4
    // (rendu au plus proche voisin) : l'apercu reste net jusqu'en 1/4, et le rendu final est identique.
    // x8 (au lieu de x4) : apercu net meme en 1/2 et pendant les animations d'echelle ; rendu final identique (pixel parfait)
    // PXK = 1 : le fichier d'origine est pose TEL QUEL dans la compo et seulement agrandi a la fin, avec le lissage
    // normal d'After Effects (Qualite optimale, bicubique) -> pas de gros pixels. (Ancien rendu "pixel art" : PXK = 8.)
    var PXK = 1;
    // position au pixel pres : sans ca, la grille du sprite tombe entre deux pixels et les pixels deviennent inegaux
    // SPR_K : taille des sprites Pokemon (hors combat). 1 = resolution d'origine (le fichier pixel pour pixel, aucun agrandissement).
    // 0 = ancien comportement (agrandi pour remplir l'ecran).
    var SPR_K = 1;
    function pxPos(p) { return [Math.round(p[0]), Math.round(p[1])]; }
    // ---- PIXEL PERFECT : rendu au plus proche voisin des sprites pixel art (case "Pixel perfect" du panneau Pokemon)
    var PIXEL_PERFECT = loadStr("pixperf", "1") != "0";
    // echelle -> multiple entier de 100 % (200, 300...) ; sous 100 % : 100/n (50, 33.3, 25...) pour rester exact au plus proche voisin
    function ppRoundScale(v) {
        var a = Math.abs(v), s = v < 0 ? -1 : 1;
        if (a >= 100) return s * Math.round(a / 100) * 100;
        if (a <= 0) return v;
        return s * 100 / Math.max(1, Math.round(100 / a));
    }
    // pre-compo pixel "MK pxN ..." (image deja agrandie xN au plus proche voisin) : echelle effective = echelle * N -> entier
    function ppRoundScaleK(v, k) {
        if (!(k > 1)) return ppRoundScale(v);
        var a = Math.abs(v), s = v < 0 ? -1 : 1;
        if (a <= 0) return v;
        return s * Math.max(1, Math.round(a * k / 100)) * 100 / k;
    }
    // cadence GIF : 15 ou 20 i/s, la plus proche de la cadence d'origine (evite les saccades dans une compo a 60 i/s)
    function ppFps(f) { return (Math.abs(f - 15) <= Math.abs(f - 20)) ? 15 : 20; }
    // un calque "image" (metrage hors solide, ou pre-compo pixel "MK px...")
    function ppIsImage(L) {
        try {
            var s = L.source;
            if (s instanceof FootageItem) return !(s.mainSource instanceof SolidSource);
            if (s instanceof CompItem) return true;
        } catch (e) {}
        return false;
    }
    // qualite Brouillon (plus proche voisin), pas de flou de mouvement, echelle entiere (si pas d'images cles),
    // position arrondie (metrages seulement, sans ecraser une expression existante), et descente dans les pre-compos
    function pixelPerfect(layer, seen) {
        if (!layer) return;
        if (!seen) seen = {};
        var keep = false;   // pre-compo "scene" agrandie a la main (MK Taille %) : on garde son echelle et son lissage
        try { keep = layer.comment == "MK scene"; } catch (e) {}
        if (!keep) try { layer.quality = LayerQuality.DRAFT; } catch (e) {}
        try { layer.motionBlur = false; } catch (e) {}
        var tr = null;
        try { if (!keep) tr = layer.property("ADBE Transform Group"); } catch (e) {}
        if (tr) {
            try {
                var sc = tr.property("ADBE Scale");
                if (sc && sc.numKeys == 0) {
                    // valeur AVANT expression (sinon on figerait le resultat d'une animation, ex. 0 % au debut d'un pop)
                    var v = sc.valueAtTime(0, true), nv = [], kk = 1;
                    try { if (layer.source instanceof CompItem && /^MK px(\d+) /.test(layer.source.name)) kk = parseInt(RegExp.$1, 10); } catch (e0) {}
                    for (var i = 0; i < v.length; i++) nv.push(i < 2 ? ppRoundScaleK(v[i], kk) : v[i]);
                    sc.setValue(nv);
                }
            } catch (e) {}
            try {
                if (layer.source instanceof FootageItem) {
                    var p = tr.property("ADBE Position");
                    if (p && !p.dimensionsSeparated && p.canSetExpression && p.expression === "")
                        p.expression = 'var v=value; v.length>2?[Math.round(v[0]),Math.round(v[1]),v[2]]:[Math.round(v[0]),Math.round(v[1])]';
                }
            } catch (e) {}
        }
        try {
            if (layer.source instanceof CompItem) {
                var cp = layer.source, id = "c" + cp.id;
                if (!seen[id]) {
                    seen[id] = true;
                    // dans les pre-compos : seulement les calques image (le texte et les formes restent en qualite optimale)
                    for (var j = 1; j <= cp.numLayers; j++) { var L2 = cp.layer(j); if (ppIsImage(L2)) pixelPerfect(L2, seen); }
                }
            }
        } catch (e) {}
    }
    // section Pokemon : applique pixelPerfect aux calques image crees depuis n0 (si la case est cochee)
    function pkPPNew(c, n0) {
        if (!PIXEL_PERFECT) return;
        try { var seen = {}; for (var i = 1; i <= c.numLayers - n0; i++) { var L = c.layer(i); if (ppIsImage(L)) pixelPerfect(L, seen); } } catch (e) {}
    }
    // ... et au calque de la pre-compo creee par groupNew (Brouillon + descente)
    function pkPPGroup(c, comp) {
        if (!PIXEL_PERFECT || !comp) return;
        try { for (var i = 1; i <= c.numLayers; i++) if (c.layer(i).source == comp) { pixelPerfect(c.layer(i)); break; } } catch (e) {}
    }
    // GIF ANIME NET : le decodeur GIF d'AE ignore la "disposition" des images (chaque image laisse une trace de la
    // precedente) -> sprite flou / dedouble. On convertit donc le GIF une fois en sequence PNG (decodeur Windows, correct),
    // rangee dans <dossier du GIF>/_png/<nom>/ (f0000.png..., fps.txt), puis on importe la sequence a la place du GIF.
    var GIF2PNG_PS = [
        'param($argf)',
        '$a = [IO.File]::ReadAllLines($argf, [Text.Encoding]::UTF8); $gif = $a[0].Trim(); $out = $a[1].Trim()',
        '$up = 1; if ($a.Count -gt 2 -and $a[2].Trim()) { $up = [int]$a[2].Trim() }',
        'Add-Type -AssemblyName System.Drawing',
        // Scale3x (AdvMAME3x) : agrandissement x3 fait pour le pixel art (diagonales adoucies, aucune couleur inventee)
        '$S3 = @"',
        'using System; using System.Drawing; using System.Drawing.Imaging; using System.Runtime.InteropServices;',
        'public static class MKS3 {',
        '  static int P(int[] p, int w, int h, int x, int y) { if (x < 0) x = 0; if (x >= w) x = w - 1; if (y < 0) y = 0; if (y >= h) y = h - 1; return p[y * w + x]; }',
        '  public static Bitmap Run(Bitmap s) {',
        '    int w = s.Width, h = s.Height, W = w * 3, i;',
        '    Bitmap src = s.Clone(new Rectangle(0, 0, w, h), PixelFormat.Format32bppArgb);',
        '    BitmapData d = src.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);',
        '    int[] p = new int[w * h]; for (i = 0; i < h; i++) Marshal.Copy(IntPtr.Add(d.Scan0, i * d.Stride), p, i * w, w);',
        '    src.UnlockBits(d); src.Dispose();',
        '    for (i = 0; i < p.Length; i++) if (((p[i] >> 24) & 255) == 0) p[i] = 0;',
        '    int[] o = new int[W * h * 3];',
        '    for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) {',
        '      int A = P(p, w, h, x - 1, y - 1), B = P(p, w, h, x, y - 1), C = P(p, w, h, x + 1, y - 1), D = P(p, w, h, x - 1, y), E = p[y * w + x];',
        '      int F = P(p, w, h, x + 1, y), G = P(p, w, h, x - 1, y + 1), H = P(p, w, h, x, y + 1), I = P(p, w, h, x + 1, y + 1);',
        '      int e0 = E, e1 = E, e2 = E, e3 = E, e5 = E, e6 = E, e7 = E, e8 = E;',
        '      if (B != H && D != F) {',
        '        e0 = D == B ? D : E; e1 = ((D == B && E != C) || (B == F && E != A)) ? B : E; e2 = B == F ? F : E;',
        '        e3 = ((D == B && E != G) || (D == H && E != A)) ? D : E; e5 = ((B == F && E != I) || (H == F && E != C)) ? F : E;',
        '        e6 = D == H ? D : E; e7 = ((D == H && E != I) || (H == F && E != G)) ? H : E; e8 = H == F ? F : E;',
        '      }',
        '      int r = (y * 3) * W + x * 3;',
        '      o[r] = e0; o[r + 1] = e1; o[r + 2] = e2; o[r + W] = e3; o[r + W + 1] = E; o[r + W + 2] = e5; o[r + 2 * W] = e6; o[r + 2 * W + 1] = e7; o[r + 2 * W + 2] = e8;',
        '    }',
        '    Bitmap b = new Bitmap(W, h * 3, PixelFormat.Format32bppArgb);',
        '    BitmapData bd = b.LockBits(new Rectangle(0, 0, W, h * 3), ImageLockMode.WriteOnly, PixelFormat.Format32bppArgb);',
        '    for (i = 0; i < h * 3; i++) Marshal.Copy(o, i * W, IntPtr.Add(bd.Scan0, i * bd.Stride), W);',
        '    b.UnlockBits(bd); return b;',
        '  }',
        '}',
        '"@',
        'if ($up -gt 1) { Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition $S3 }',
        'New-Item -ItemType Directory -Force $out | Out-Null',
        '$img = [System.Drawing.Image]::FromFile($gif)',
        'try {',
        '  $dim = New-Object System.Drawing.Imaging.FrameDimension($img.FrameDimensionsList[0])',
        '  $n = $img.GetFrameCount($dim); $ds = @()',
        '  try { $v = $img.GetPropertyItem(0x5100).Value; for ($i = 0; $i -lt $n; $i++) { $d = [BitConverter]::ToInt32($v, $i * 4) * 10; if ($d -le 0) { $d = 100 }; $ds += $d } }',
        '  catch { for ($i = 0; $i -lt $n; $i++) { $ds += 100 } }',
        '  $g = $ds[0]; foreach ($d in $ds) { $a = $g; $b = $d; while ($b) { $t = $b; $b = $a % $b; $a = $t }; $g = $a }',
        '  if ($g -lt 20) { $g = 20 }',
        '  $k = 0',
        '  for ($i = 0; $i -lt $n; $i++) {',
        '    $img.SelectActiveFrame($dim, $i) | Out-Null',
        '    $bmp = New-Object System.Drawing.Bitmap($img)',
        '    if ($up -gt 1) { $b3 = [MKS3]::Run($bmp); $bmp.Dispose(); $bmp = $b3 }',
        '    $rep = [Math]::Max(1, [Math]::Round($ds[$i] / $g))',
        '    for ($r = 0; $r -lt $rep; $r++) { $bmp.Save((Join-Path $out ("f{0:D4}.png" -f $k)), [System.Drawing.Imaging.ImageFormat]::Png); $k++ }',
        '    $bmp.Dispose()',
        '  }',
        '  [IO.File]::WriteAllText((Join-Path $out "fps.txt"), (1000 / $g).ToString([Globalization.CultureInfo]::InvariantCulture))',
        '} finally { $img.Dispose() }'
    ].join("\r\n");
    // up = 3 : chaque image est agrandie x3 en Scale3x (cache separe _png_x3) ; marche aussi pour une image fixe (1 image)
    function gifToSeq(gf, up) {
        try {
            if ($.os.indexOf("Windows") < 0) return null;
            up = up > 1 ? up : 1;
            var dir = new Folder(gf.parent.fsName + (up > 1 ? "/_png_x" + up + "/" : "/_png/") + gf.name.replace(/\.(gif|png)$/i, ""));
            var first = new File(dir.fsName + "/f0000.png"), meta = new File(dir.fsName + "/fps.txt");
            if (!(first.exists && meta.exists)) {
                var ps = new File(Folder.temp.fsName + "/VioletCypher_gif2png.ps1");
                ps.encoding = "UTF-8"; ps.open("w"); ps.write(GIF2PNG_PS); ps.close();
                // chemins passes par un fichier UTF-8 (les accents, ex. "Evoli" avec E accent, sont abimes sur la ligne de commande)
                var af = new File(Folder.temp.fsName + "/VioletCypher_gif2png_args.txt");
                af.encoding = "UTF-8"; af.open("w"); af.write(gf.fsName + "\n" + dir.fsName + "\n" + up + "\n"); af.close();
                // chemin complet + cmd /c : "powershell" seul n'est pas trouve depuis After Effects
                var pse = Folder("C:/Windows/System32/WindowsPowerShell/v1.0").fsName + "\\powershell.exe";
                system.callSystem('cmd /c ""' + pse + '" -NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File "' + ps.fsName + '" "' + af.fsName + '" 2>&1"');
                first = new File(dir.fsName + "/f0000.png"); meta = new File(dir.fsName + "/fps.txt");
            }
            if (!(first.exists && meta.exists)) return null;
            meta.open("r"); var fps = parseFloat(meta.read()); meta.close();
            return { file: first, fps: (fps > 0 ? fps : 15), name: File.decode(gf.name).replace(/\.(gif|png)$/i, "") + (up > 1 ? " x" + up : "") };
        } catch (e) { return null; }
    }
    function importSeq(sq) {
        var i, it;
        for (i = 1; i <= app.project.numItems; i++) {
            it = app.project.item(i);
            try {
                if (it instanceof FootageItem && it.file && it.file.fsName == sq.file.fsName && !it.mainSource.isStill) {
                    try { it.mainSource.conformFrameRate = PIXEL_PERFECT ? ppFps(sq.fps) : sq.fps; } catch (e2) {}
                    return it;
                }
            } catch (e) {}
        }
        var io = new ImportOptions(sq.file); io.sequence = true;
        it = app.project.importFile(io);
        try { it.mainSource.conformFrameRate = PIXEL_PERFECT ? ppFps(sq.fps) : sq.fps; } catch (e) {}
        it.name = sq.name + " (anim)";   // nom unique : sert aussi au nom de la pre-compo pixel
        try { for (i = 1; i <= app.project.numItems; i++) if (app.project.item(i) instanceof FolderItem && app.project.item(i).name == "MK Bibliotheque") { it.parentFolder = app.project.item(i); break; } } catch (e) {}
        return it;
    }
    var PKUP = {};   // fichier sprite -> facteur Scale3x a appliquer a l'import (rempli par pkFile)
    function pixLayer(c, file, gif) {
        var it = null, up = PKUP[file.fsName] || 1;
        if (gif) { var sq = gifToSeq(file, up); if (sq) it = importSeq(sq); }
        else if (up > 1) { var sq1 = gifToSeq(file, up); if (sq1) it = importImg(sq1.file); }
        if (!it) it = importImg(file);
        if (gif) try { it.mainSource.loop = 999; } catch (e) {}
        // GIF importe tel quel (conversion impossible) : meme cadence 15 / 20 i/s
        if (gif && PIXEL_PERFECT && !sq) try { if (!it.mainSource.isStill) it.mainSource.conformFrameRate = ppFps(it.mainSource.nativeFrameRate || it.frameRate); } catch (e) {}
        if (PXK == 1) {   // pas de pre-compo : l'image d'origine directement, agrandie avec lissage
            var L0 = c.layers.add(it);
            try { L0.quality = LayerQuality.BEST; } catch (e) {}
            try { L0.samplingQuality = LayerSamplingQuality.BICUBIC; } catch (e) {}
            return L0;
        }
        var nm = "MK px" + PXK + " " + it.name, pc = null, need = Math.max(c.duration + 60, 300), i;
        for (i = 1; i <= app.project.numItems; i++) {
            var x = app.project.item(i);
            if (x instanceof CompItem && x.name == nm && x.width == it.width * PXK && x.height == it.height * PXK) { pc = x; break; }
        }
        if (!pc) {
            pc = app.project.items.addComp(nm, it.width * PXK, it.height * PXK, 1, need, c.frameRate);
            var il = pc.layers.add(it);
            try { il.quality = LayerQuality.DRAFT; } catch (e) {}
            T(il).property("ADBE Anchor Point").setValue([0, 0]);
            T(il).property("ADBE Position").setValue([0, 0]);
            T(il).property("ADBE Scale").setValue([100 * PXK, 100 * PXK]);
            try { il.outPoint = need; } catch (e) {}
            try { pc.parentFolder = it.parentFolder; } catch (e) {}
        } else if (pc.duration < need) {
            pc.duration = need; try { pc.layer(1).outPoint = need; } catch (e) {}
        }
        var L = c.layers.add(pc);
        try { L.quality = LayerQuality.DRAFT; } catch (e) {}
        return L;
    }
    // perso (image) : ancre aux pieds, echelle absolue possible (pixel art), GIF anime en boucle
    function addPerso(c, file, pos, hFrac, pixel, flip, bb, absScale, gif) {
        var k = pixel ? PXK : 1, L, it;
        if (pixel) { L = pixLayer(c, file, gif); it = L.source; }
        else { it = importImg(file); if (gif) try { it.mainSource.loop = 999; } catch (e) {} L = c.layers.add(it); }
        L.name = uniq(c, "MK " + baseName(file));
        var ax = Math.round(bb ? (bb[0] + bb[2]) / 2 * k : it.width / 2), ay = Math.round(bb ? bb[3] * k : it.height);   // ancre entiere : pas de demi-pixel
        var s = absScale ? absScale / k : 100 * c.height * hFrac / (bb ? Math.max(1, bb[3] - bb[1]) * k : it.height);
        T(L).property("ADBE Anchor Point").setValue([ax, ay]);
        T(L).property("ADBE Position").setValue(pxPos(pos));
        T(L).property("ADBE Scale").setValue([flip ? -s : s, s]);
        return L;
    }
    // fond "evolution" : degrade radial + rayons lents
    function makeEvoBg(c, start, dur) {
        var s = c.layers.addSolid(WH, uniq(c, "MK Fond evolution"), c.width, c.height, c.pixelAspect);
        ctrl(s, "color", "MK Couleur centre", [0.36, 0.42, 0.78]);
        ctrl(s, "color", "MK Couleur bord", [0.03, 0.03, 0.09]);
        var rp = fx(s, "ADBE Ramp");
        setP(rp, "ADBE Ramp-0001", [c.width / 2, c.height * 0.55]); setP(rp, "ADBE Ramp-0003", [c.width / 2 + Math.max(c.width, c.height) * 0.6, c.height * 0.55]); setP(rp, "ADBE Ramp-0005", 2);
        try { rp.property("ADBE Ramp-0002").expression = E("MK Couleur centre"); rp.property("ADBE Ramp-0004").expression = E("MK Couleur bord"); } catch (e) {}
        timeRange(s, c, start, dur);
        var r = raysBurst(c, [c.width / 2, c.height * 0.55], WH, start, dur);
        T(r).property("ADBE Opacity").setValue(8);
        return s;
    }

    // ================================================================ v5 : POKEMON (tes packs de sprites / terrains / plateformes)
    var PK = null;
    function pkRoot() {
        var p = loadStr("pklib", ""), f = p ? new Folder(p) : null;
        if (!f || !f.exists) f = new Folder(VC_ROOT() + "/2 - Bibliotheque/Pokemon 3D HD");
        if (!f.exists) f = new Folder(VC_ROOT() + "/2 - Bibliotheque/MK_Pokemon");   // ancien nom
        if (!f.exists) f = new Folder(Folder.myDocuments.fsName + "/Violet Cypher 7.0/MK_Pokemon");
        if (!f.exists) f = new Folder(Folder.userData.parent.parent.fsName + "/Downloads/Violet_Signal/MK_Pokemon");
        // style "Pixel art" : pack jumeau "Pokemon Pixel art" (ancien nom MK_Pokemon_PixelArt) a cote du pack choisi
        // style "Modeles 3D (jeux)" : "Pokemon Modeles 3D" a cote du pack choisi (SWSH + modeles 3DS du Drive), sinon Documents\Pokemon Models
        var st = loadStr("pkstyle", "hd");
        if (st == "pixel") {
            var px = new Folder(f.parent.fsName + "/Pokemon Pixel art");
            if (!px.exists) px = new Folder(f.parent.fsName + "/MK_Pokemon_PixelArt");
            if (px.exists) f = px;
        }
        if (st == "jeux") {
            var mj = new Folder(f.parent.fsName + "/Pokemon Modeles 3D");
            if (!new File(mj.fsName + "/catalogue.js").exists) mj = new Folder(Folder.myDocuments.fsName + "/Pokemon Models");
            if (mj.exists) f = mj;
        }
        return f;
    }
    // Style des sprites : "hd" (3D lisse PokeAPI), "pixel" (pixel art Noir/Blanc, Pixel perfect active), "jeux" (modeles 3D des jeux)
    function pkSetStyle(st) {
        st = (st == "pixel" || st == "jeux") ? st : "hd";
        saveStr("pkstyle", st); PIXEL_PERFECT = (st == "pixel"); saveStr("pixperf", PIXEL_PERFECT ? "1" : "0");
        try { cbPP.value = PIXEL_PERFECT; } catch (e) {}
        PK = null;
    }
    function pkLoad(force) {
        if (PK && !force) return PK;
        var cf = new File(pkRoot().fsName + "/catalogue.js");
        if (!cf.exists) throw "Catalogue introuvable : " + cf.fsName + "\nVerifie le dossier Bureau\\Violet Cypher 7.0\\2 - Bibliotheque (ou choisis-le avec le bouton Dossier...).";
        cf.encoding = "UTF-8"; cf.open("r"); var src = cf.read(); cf.close();
        $.global.MK_PK_META = undefined;
        eval(src.replace(/^var (MK_PK\w*) =/gm, "$.global.$1 ="));
        PK = { list: $.global.MK_PK, ter: $.global.MK_PK_TERRAINS, plat: $.global.MK_PK_PLATEFORMES };
        if (!PK.list) throw "Catalogue Pokemon illisible.";
        // pack HD (PokeAPI : sprites 3D lisses, pas du pixel art) -> a la 1re utilisation, Pixel perfect decoche par defaut
        PK.hd = !!($.global.MK_PK_META && $.global.MK_PK_META.hd);
        PK.pixel = !!($.global.MK_PK_META && $.global.MK_PK_META.pixel);
        PK.up = ($.global.MK_PK_META && $.global.MK_PK_META.up) || 0;
        if (!PK.pixel && loadStr("pkstyle", "hd") == "pixel" && persoDir()) { PK.pixel = true; PK.up = 0; }   // style Pixel art + dossier perso : meme sans pack pixel
        PXK = PK.pixel ? 8 : 1;   // pixel art : pre-compo x8 en plus proche voisin (net) ; HD / modeles 3D : lissage normal
        if (PK.hd && !PK.pixel && loadStr("pixperf_hd", "") == "") {
            saveStr("pixperf_hd", "1"); PIXEL_PERFECT = false; saveStr("pixperf", "0");
            try { cbPP.value = false; } catch (e) {}
        }
        return PK;
    }
    function pkLabel(e) { return e.n + " " + e.fr + (e.en && e.en != e.fr ? " (" + e.en + ")" : "") + (e.form ? " [" + e.form + "]" : ""); }
    function pkNorm(s) {
        return String(s).toLowerCase().replace(/[\u00e0\u00e2\u00e4]/g, "a").replace(/[\u00e9\u00e8\u00ea\u00eb]/g, "e").replace(/[\u00ee\u00ef]/g, "i")
            .replace(/[\u00f4\u00f6]/g, "o").replace(/[\u00f9\u00fb\u00fc]/g, "u").replace(/\u00e7/g, "c");
    }
    function pkSearch(q, max) {
        var K = pkLoad(), out = [], nq = pkNorm(trim(q || ""));
        for (var i = 0; i < K.list.length && out.length < (max || 400); i++) {
            var lab = pkLabel(K.list[i]);
            if (!nq || pkNorm(lab).indexOf(nq) >= 0) out.push({ i: i, label: lab });
        }
        return out;
    }
    function pkTerName(rel) { return String(rel).replace(/^.*\//, "").replace(/\.png$/i, ""); }
    function pkPlatNames() { var K = pkLoad(), a = [], k; for (k in K.plat) if (K.plat.hasOwnProperty(k)) a.push(k); a.sort(); return a; }
    // ---- sprites perso : dossier %APPDATA%\VioletCypher\perso (jonction vers ton dossier "perso") contenant
    //      Face_fixe, Face_anime, Dos_fixe, Dos_anime, Shiny_face_fixe, Shiny_face_anime, Shiny_dos_fixe, Shiny_dos_anime
    //      fichiers nommes par numero de Pokedex ("001_Bulbizarre.gif") ; remplace les sprites du pack pixel art (pas de Scale3x)
    function persoDir() {
        try { var d = new Folder(Folder.userData.fsName + "/VioletCypher/perso"); return d.exists ? d : null; } catch (e) { return null; }
    }
    var PERSO_IDX = {};
    function persoIndex(sub) {
        var d = persoDir(); if (!d) return null;
        var key = d.fsName + "|" + sub;
        if (PERSO_IDX[key]) return PERSO_IDX[key];
        var idx = {}, fd = new Folder(d.fsName + "/" + sub);
        if (fd.exists) {
            var a = fd.getFiles(function (f) { return (f instanceof File) && /\.(png|gif)$/i.test(f.name); }), i, m, n;
            for (i = 0; i < a.length; i++) {
                m = /^(\d{1,4})/.exec(decodeURI(a[i].name));
                if (m) { n = parseInt(m[1], 10); (idx[n] = idx[n] || []).push(a[i]); }
            }
        }
        PERSO_IDX[key] = idx;
        return idx;
    }
    function persoFile(e, k) {
        if (!persoDir() || k.length < 2) return null;
        var sh = (k.length == 3 && k.charAt(0) == "s"), sd = k.charAt(k.length - 2), an = k.charAt(k.length - 1);
        var idx = persoIndex((sh ? "Shiny_" : "") + (sd == "d" ? "Dos" : "Face") + "_" + (an == "a" ? "anime" : "fixe"));
        var list = idx ? idx[parseInt(e.n, 10)] : null;
        if (!list || !list.length) return null;
        var fm = e.form ? pkNorm(String(e.form)).replace(/[^a-z0-9]/g, "") : "", best = null, i, nm;
        for (i = 0; i < list.length; i++) {
            nm = pkNorm(decodeURI(list[i].name).replace(/\.[^.]+$/, "")).replace(/[^a-z0-9]/g, "");
            if (fm) { if (nm.indexOf(fm) >= 0) return list[i]; }
            else if (!best || nm.length < best.len) best = { f: list[i], len: nm.length };
        }
        return fm ? null : (best ? best.f : null);
    }
    function pkFile(e, side, anim, shiny) {
        var sd = (side == "dos") ? "d" : "f", sh = shiny ? "s" : "";
        var keys = [sh + sd + (anim ? "a" : "f"), sh + sd + (anim ? "f" : "a"), sd + (anim ? "a" : "f"), sd + (anim ? "f" : "a")];
        // pack sans vue de dos (modeles 3D des jeux) : on prend la vue de face
        if (sd == "d") keys = keys.concat([sh + "f" + (anim ? "a" : "f"), sh + "f" + (anim ? "f" : "a"), "f" + (anim ? "a" : "f"), "f" + (anim ? "f" : "a")]);
        if (PK && PK.pixel) for (var j = 0; j < keys.length; j++) {   // sprites perso en priorite (pack pixel art)
            var pf = persoFile(e, keys[j]);
            if (pf) { PKUP[pf.fsName] = 1; return { file: pf, bb: null, anim: /a$/.test(keys[j]), u: 1, k: 1 }; }
        }
        for (var i = 0; i < keys.length; i++)
            if (e.f[keys[i]]) {
                var k = keys[i], fl = new File(pkRoot().fsName + "/" + e.f[k]), bb = (e.bb && e.bb[k]) || null;
                // u = agrandissement Scale3x a l'import ; kk = taille de l'image par rapport a un sprite "normal" (~100 px)
                var isPx = !!(PK && PK.pixel);   // pack pixel art : fichier d'origine, jamais de Scale3x (il lisse les diagonales)
                var u = isPx ? 1 : ((e.u && e.u[k]) || (PK && PK.up) || 1), kk = isPx ? 1 : ((e.k && e.k[k]) || u);
                if (u > 1 && bb) bb = [bb[0] * u, bb[1] * u, bb[2] * u + u - 1, bb[3] * u + u - 1];
                PKUP[fl.fsName] = u;
                return { file: fl, bb: bb, anim: /a$/.test(k), u: u, k: kk };
            }
        throw "Pas de sprite (" + side + ") pour " + e.fr;
    }
    // pack HD : sprites Showdown animes (~100 px) affiches x3 en 1080p (x2 en 720p...)
    function pkHDK(c) { return Math.max(1, Math.round(c.height / 360)); }
    // pack HD : l'image fixe HOME (512 px) est ramenee a la taille du sprite anime du meme Pokemon (meme taille a l'ecran)
    function pkFit(e, s, scale) {
        var r = scale;
        try { if (PK && PK.hd && !PK.pixel && !PK.up && !s.anim && s.bb && e.bb && e.bb.fa) r = scale * (e.bb.fa[3] - e.bb.fa[1] + 1) / (s.bb[3] - s.bb[1] + 1); } catch (x) {}
        return r / (s.k || 1);   // image deja agrandie (Scale3x) ou modele haute resolution : on reduit d'autant
    }
    function pkSprite(c, e, side, anim, shiny, par, foot, scale) {
        var s = pkFile(e, side, anim, shiny);
        var L = pixLayer(c, s.file, s.anim);
        L.name = uniq(c, "MK " + e.fr + (side == "dos" ? " (dos)" : ""));
        var ax = Math.round(s.bb ? (s.bb[0] + s.bb[2]) / 2 : L.source.width / PXK / 2), ay = Math.round(s.bb ? s.bb[3] : L.source.height / PXK);
        T(L).property("ADBE Anchor Point").setValue([ax * PXK, ay * PXK]);
        if (par) L.parent = par;
        T(L).property("ADBE Position").setValue(pxPos(foot));
        var scF = pkFit(e, s, scale);
        T(L).property("ADBE Scale").setValue([scF / PXK, scF / PXK]);
        L.isAnimSprite = s.anim;
        return L;
    }
    // plateforme (image de tes packs) : centre en "pos", echelle en % de l'image d'origine
    function pkPlat(c, rel, name, par, pos, scale) {
        var L = pixLayer(c, new File(pkRoot().fsName + "/" + rel), false);
        L.name = uniq(c, "MK Plateforme " + name);
        T(L).property("ADBE Anchor Point").setValue([Math.round(L.source.width / 2), Math.round(L.source.height / 2)]);
        if (par) L.parent = par;
        T(L).property("ADBE Position").setValue(pxPos(pos));
        T(L).property("ADBE Scale").setValue([scale / PXK, scale / PXK]);
        return L;
    }
    // terrain plein ecran, net ; MK Cadrage vertical % (0 = haut, 50 = centre, 100 = bas), MK Zoom %, MK Decalage Y
    function pkTerrain(c, K, ti, start, dur) {
        var L = pixLayer(c, new File(pkRoot().fsName + "/" + K.ter[ti]), false), w = L.source.width, h = L.source.height;
        L.name = uniq(c, "MK Terrain " + pkTerName(K.ter[ti]));
        ctrl(L, "slider", "MK Zoom %", 100);
        ctrl(L, "slider", "MK Cadrage vertical %", 70);
        ctrl(L, "slider", "MK Decalage Y", 0);
        T(L).property("ADBE Anchor Point").setValue([w / 2, h / 2]);
        // zoom arrondi pour qu'un pixel du jeu = un nombre ENTIER de pixels a l'ecran (pixels tous de la meme taille ;
        // les sprites du combat sont parentes au terrain et en profitent aussi)
        var Z = 'var z=Math.max(thisComp.width/' + w + ', thisComp.height/' + h + ')*effect("MK Zoom %")(1); z=Math.max(1,Math.round(z*' + PXK + '/100))*100/' + PXK + ';';
        T(L).property("ADBE Scale").expression = Z + '[z,z]';
        T(L).property("ADBE Position").expression = Z + 'var hh=' + h + '*z/100;' +
            '[Math.round(thisComp.width/2), Math.round(thisComp.height/2+(hh-thisComp.height)*(0.5-effect("MK Cadrage vertical %")(1)/100)+effect("MK Decalage Y")(1))]';
        timeRange(L, c, start, dur);
        return L;
    }
    // le sprite clignote quand il prend un coup (comme dans le jeu)
    function pkHitBlink(L, tHit) {
        T(L).property("ADBE Opacity").expression = 'var u=time-' + (tHit - 0.45).toFixed(3) + '; (u>0&&u<0.45)?(Math.floor(u*13)%2?0:100):value';
    }
    // COMBAT : terrain + plateformes (option) + sprite adverse de face + ton sprite de dos (x2), barres de PV, dialogue, transition
    function pkBattle(c, P, o) {
        var K = pkLoad(), n0 = c.numLayers, D = Math.max(5, o.dur);
        var t0 = o.transition ? Math.max(c.time, 0.75) : c.time;
        if (c.duration < t0 + D) c.duration = t0 + D;
        c.time = t0;
        var eo = K.list[o.opp], ep = K.list[o.ply];
        if (!eo || !ep) throw "Choisis les deux Pokemon.";
        var T0 = pkTerrain(c, K, o.ter || 0, t0, D), sx = T0.source.width / 256;   // unite "pixel DS" dans le calque terrain
        if (o.plat && K.plat[o.plat]) {
            var pp = K.plat[o.plat], spots = { adversaire: [185, 94], joueur: [80, 178] }, k;
            for (k in spots) if (spots.hasOwnProperty(k) && pp[k])
                timeRange(pkPlat(c, pp[k], k, T0, [spots[k][0] * sx, spots[k][1] * sx], 50 * sx), c, t0, D);
        }
        // pack HD : taille a l'ecran fixe (x3 en 1080p, ton Pokemon x1.5 car plus proche), quel que soit le zoom du terrain
        var zR = Math.max(1, Math.round(Math.max(c.width / T0.source.width, c.height / T0.source.height) * PXK)) / PXK;
        var hdF = pkHDK(c) * 100 * PXK / zR;
        var B = pkSprite(c, eo, "face", o.anim, o.shinyOpp, T0, [185 * sx, 97 * sx], K.hd ? hdF : 100 * sx);
        // ton Pokemon : pieds un peu plus haut (sinon il disparait sous la boite de texte)
        var A = pkSprite(c, ep, "dos", o.anim, o.shinyPly, T0, [80 * sx, 188 * sx], K.hd ? hdF * 1.5 : 200 * sx);
        timeRange(B, c, t0, D); timeRange(A, c, t0, D);
        // tailles reglables comme pour l'evolution (160 % par defaut), agrandies avec lissage (pas de pixels inegaux)
        ctrl(T0, "slider", "MK Taille adversaire %", o.sizeOpp || 160);
        ctrl(T0, "slider", "MK Taille joueur %", o.sizePly || 160);
        var kSz = function (L, nm) {
            L.comment = "MK scene";   // pixelPerfect garde la qualite optimale (bicubique) de ce calque
            try { L.quality = LayerQuality.BEST; L.samplingQuality = LayerSamplingQuality.BICUBIC; } catch (e) {}
            T(L).property("ADBE Scale").expression = 'var k=parent.effect("' + nm + '")(1)/100; [value[0]*k,value[1]*k]';
        };
        kSz(B, "MK Taille adversaire %"); kSz(A, "MK Taille joueur %");
        var bob = function (on) { return on ? '' : '+[0,-Math.abs(Math.sin(time*2.5))*' + (1.5 * sx) + ']'; };
        T(B).property("ADBE Position").expression = 'var t=time-inPoint; value+[-' + Math.round(260 * sx) + '*(1-ease(t,0.15,1.0,0,1)),0]' + bob(B.isAnimSprite);
        T(A).property("ADBE Position").expression = 'var t=time-inPoint; value+[' + Math.round(260 * sx) + '*(1-ease(t,0.15,1.0,0,1)),0]' + bob(A.isAnimSprite);
        var nO = trim(o.nameOpp || "") || eo.fr.toUpperCase(), nP = trim(o.namePly || "") || ep.fr.toUpperCase();
        var hpTo = (o.hpOpp === undefined ? 30 : o.hpOpp);
        // style "Auto" (ou "Jeu (N/B)") : barres et texte facon Noir / Blanc ; Clair / Sombre / Palette : anciens styles
        var bwSt = !o.dlgStyle || /^Jeu/.test(o.dlgStyle), HPB = bwSt ? hpBarBW : hpBar;
        HPB(c, nO, P, t0 + 1.0, D - 1.0, { side: "adversaire", lvl: o.lvlOpp || 50, from: 100, to: hpTo, at: 1.6, tiers: o.tiers, sex: o.sexOpp });
        HPB(c, nP, P, t0 + 1.2, D - 1.2, { side: "joueur", lvl: o.lvlPly || 50, max: o.hpMaxPly || 100, from: 100, to: (o.hpPly === undefined ? 100 : o.hpPly), at: 1, tiers: o.tiers, sex: o.sexPly });
        if (hpTo < 100) pkHitBlink(B, t0 + 1.0 + 1.6);
        if (o.dialog) {
            var dl = [nO + " entre en scene !", "A toi de jouer, " + nP + " !"];
            if (o.dlgLines) { dl = []; for (var di = 0; di < o.dlgLines.length; di++) if (trim(o.dlgLines[di] || "")) dl.push(trim(o.dlgLines[di])); }
            if (dl.length) {
                if (bwSt) battleText(c, dl, P, t0 + 0.9, (D - 0.9) / dl.length);
                else rpgDialog(c, dl, P, t0 + 0.9, (D - 0.9) / dl.length, o.dlgStyle);
            }
        }
        if (o.transition) rpgEncounter(c, BK, 1.2);
        pkPPNew(c, n0);
        if (o.group) pkPPGroup(c, groupNew(c, n0, "MK Combat " + nO + " vs " + nP));
    }
    // EVOLUTION avec tes sprites (face, fixe ou anime, shiny en option)
    function pkEvolution(c, P, o) {
        var K = pkLoad(), ea = K.list[o.from], eb = K.list[o.to];
        if (!ea || !eb) throw "Choisis le Pokemon de depart et celui d'arrivee.";
        var sa = pkFile(ea, "face", o.anim, o.shiny), sb = pkFile(eb, "face", o.anim, o.shiny);
        var ter = o.ter === undefined ? -1 : o.ter;
        var pp = (o.plat && K.plat[o.plat]) ? K.plat[o.plat] : null, prel = pp ? (pp.adversaire || pp.joueur) : "";
        // pixels nets : facteur ENTIER et PAIR (sprite x6 en 1080p ; plateforme = moitie -> x3), tous les pixels ont la meme taille
        var kPx = K.hd ? pkHDK(c) : (SPR_K > 0 ? SPR_K : Math.max(2, 2 * Math.round(c.height * 0.62 / 96 / 2)));
        evolution(c, P, {
            fileA: sa.file, fileB: sb.file, bbA: sa.bb, bbB: sb.bb, gifA: sa.anim, gifB: sb.anim, absScale: kPx * 100, absScaleA: pkFit(ea, sa, kPx * 100), absScaleB: pkFit(eb, sb, kPx * 100),
            noBg: true,   // evolution Pokemon : jamais de fond
            stageScale: 160,   // Pokemon + plateforme en pre-compo, agrandis a 160 % (reglable : MK Taille %)
            terrain: ter < 0 ? "Evolution" : "", terrainFile: ter >= 0 ? new File(pkRoot().fsName + "/" + K.ter[ter]) : null,
            platFile: prel ? new File(pkRoot().fsName + "/" + prel) : null,
            nameA: trim(o.nameA || "") || ea.fr.toUpperCase(), nameB: trim(o.nameB || "") || eb.fr.toUpperCase(),
            pixel: true, pp: true, dialog: !!o.dialog, dlgLines: o.dlgLines || null, dlgStyle: o.dlgStyle, group: !!o.group
        });
    }
    // INDIVIDUEL : le Pokemon sur sa plateforme, rien autour (fond transparent). Tout est parente a un nul "MK Pokemon ..."
    // (MK Taille %), entree Pop / Glisser / Aucune. Face = plateforme adverse, dos = plateforme joueur (sprite x2 comme en combat)
    function pkSolo(c, o) {
        var K = pkLoad(), e = K.list[o.opp], dos = (o.side == "dos"), n0 = c.numLayers, D = Math.max(1, o.dur), t0 = c.time;
        if (!e) throw "Choisis un Pokemon.";
        var pn = o.plat;
        if (o.noPlat) pn = "";   // "(aucune)" choisi dans le panneau : pas de plateforme
        else if (!pn || !K.plat[pn]) { var all = pkPlatNames(); pn = ""; for (var i = 0; i < all.length; i++) if (/^FieldGrass/i.test(all[i])) { pn = all[i]; break; } if (!pn) pn = all[0]; }
        var pf = pn ? K.plat[pn][dos ? "joueur" : "adversaire"] : null;
        var U = c.height * 0.62 / (dos ? 240 : 115);
        // pixels nets : face = facteur entier pair (plateforme a 50 % -> entier aussi), dos = entier (sprite x2 -> pair)
        U = K.hd ? pkHDK(c) : (SPR_K > 0 ? SPR_K : (dos ? Math.max(1, Math.round(U)) : Math.max(2, 2 * Math.round(U / 2))));
        var N = c.layers.addNull(); N.name = uniq(c, "MK Pokemon " + e.fr); N.label = 9;
        ctrl(N, "slider", "MK Taille %", 100);
        T(N).property("ADBE Position").setValue(pxPos([c.width / 2, c.height * (dos ? 0.86 : 0.8)]));
        var ent = o.entree || "Pop";
        T(N).property("ADBE Scale").expression = 'var k=' + (U * 100).toFixed(3) + '*effect("MK Taille %")(1)/100;' +
            (ent == "Pop" ? 'var t=time-inPoint; var f=t<0?0:(1-Math.cos(2.2*t*2*Math.PI)*Math.exp(-7.5*t)); var o=outPoint-time; if(o<0.12) f*=Math.max(0,o/0.12); [k*f,k*f]' : '[k,k]');
        if (ent == "Glisser")
            T(N).property("ADBE Position").expression = 'var t=time-inPoint, o=outPoint-time; var q=Math.max(1-ease(t,0,0.45,0,1),1-ease(o,0,0.3,0,1)); value+[' + (dos ? '-' : '') + 'thisComp.width*0.75*q,0]';
        timeRange(N, c, t0, D);
        if (pf) timeRange(pkPlat(c, pf, pn, N, [0, dos ? -18 : -3], 50), c, t0, D);
        var S = pkSprite(c, e, dos ? "dos" : "face", o.anim, o.shinyOpp, N, [0, 0], (dos && !(SPR_K > 0)) ? 200 : 100);
        if (!S.isAnimSprite) T(S).property("ADBE Position").expression = 'var p=value+[0,-Math.abs(Math.sin(time*2.5))*1.5]; [Math.round(p[0]),Math.round(p[1])]';
        timeRange(S, c, t0, D);
        pkPPNew(c, n0);
        if (o.group) pkPPGroup(c, groupNew(c, n0, "MK Pokemon " + e.fr));
        return N;
    }
    // un sprite seul (face ou dos), pose au centre avec un pop
    function pkSpriteOnly(c, o) {
        var K = pkLoad(), e = K.list[o.opp];
        if (!e) throw "Choisis un Pokemon.";
        var L = pkSprite(c, e, o.side || "face", o.anim, o.shinyOpp, null, pxPos([c.width / 2, c.height * 0.75]), pkLoad().hd ? pkHDK(c) * 100 : SPR_K > 0 ? SPR_K * 100 : Math.max(1, Math.round(c.height * 0.55 / 96)) * 100);
        timeRange(L, c, c.time, Math.max(1, o.dur));
        T(L).property("ADBE Scale").expression = POP("0");
        if (PIXEL_PERFECT) pixelPerfect(L);
        return L;
    }
    // INTERFACE : une barre de PV seule, au nom du Pokemon choisi
    function pkHp(c, P, o, side) {
        var K = pkLoad(), e = K.list[side == "joueur" ? o.ply : o.opp];
        var nm = trim((side == "joueur" ? o.namePly : o.nameOpp) || "") || (e ? e.fr.toUpperCase() : "???");
        return hpBar(c, nm, P, c.time, Math.max(2, o.dur), { side: side, lvl: side == "joueur" ? o.lvlPly : o.lvlOpp, max: side == "joueur" ? (o.hpMaxPly || 100) : 100, from: 100,
            to: side == "joueur" ? (o.hpPly === undefined ? 100 : o.hpPly) : o.hpOpp, at: 0.8, tiers: o.tiers, sex: side == "joueur" ? o.sexPly : o.sexOpp });
    }

    // ================================================================ v5 : BONUS (analyse des showreels)
    // titre + ligne : le titre se resserre, une ligne se trace dessous, le sous-titre sort de la ligne
    function titleLine(c, l1, l2, acc, start, dur) {
        var sz = Math.round(Math.min(c.width, c.height) * 0.11);
        var t = mkText(c, String(l1).toUpperCase(), { size: sz, font: pickFont(FONT_BOLD), fill: WH });
        t.name = uniq(c, "MK Titre ligne"); t.label = 9;
        ctrl(t, "color", "MK Couleur texte", WH);
        ctrl(t, "color", "MK Couleur ligne", acc);
        ctrl(t, "slider", "MK Taille %", 100);
        var an = textAnimator(t, "Couleur"); animProp(an, "ADBE Text Fill Color", c4(WH), E("MK Couleur texte")); fullSelector(an);
        var at = textAnimator(t, "Espacement"); animProp(at, "ADBE Text Tracking Amount", 0, 'ease(time-inPoint,0,0.7,40,0)'); fullSelector(at);
        T(t).property("ADBE Position").setValue([c.width / 2, c.height * 0.45]);
        T(t).property("ADBE Scale").expression = 'var t=time-inPoint, o=outPoint-time; value*ease(t,0,0.5,0.88,1)*' + E("MK Taille %") + '/100*(o<0.25?ease(o,0,0.25,0.92,1):1)';
        T(t).property("ADBE Opacity").expression = 'Math.min(linear(time-inPoint,0,0.3,0,100), linear(outPoint-time,0,0.25,0,100))';
        shadow(t, 50, 6, 16);
        timeRange(t, c, start, dur);
        var R = LREF(t), LY = sz * 0.62;
        var l = c.layers.addShape(); l.name = uniq(c, "MK Titre ligne trait");
        var g = grp(l, "ligne"), rr = rect(g, [10, 10], [0, 0], 4);
        rr.property("ADBE Vector Rect Size").expression =
            'var L=' + R + '; var r=L.sourceRectAtTime(time,false); var w=(r.width*L.transform.scale[0]/100+' + Math.round(sz * 0.8) + ')*ease(time-inPoint,0.2,0.75,0,1)*ease(outPoint-time,0,0.3,0,1); [Math.max(0.01,w),' + Math.max(4, Math.round(sz * 0.06)) + ']';
        fill(g, acc, R + '.effect("MK Couleur ligne")(1)');
        T(l).property("ADBE Position").expression = R + '.transform.position+[0,' + LY + ']';
        timeRange(l, c, start, dur);
        if (l2) {
            var s2 = mkText(c, String(l2).toUpperCase(), { size: Math.round(sz * 0.42), font: pickFont(FONT_BOLD), fill: WH });
            s2.name = uniq(c, "MK Titre ligne sous-titre");
            var a2 = textAnimator(s2, "Couleur"); animProp(a2, "ADBE Text Fill Color", c4(WH), R + '.effect("MK Couleur texte")(1)'); fullSelector(a2);
            T(s2).property("ADBE Position").expression = R + '.transform.position+[0,' + Math.round(LY + sz * 0.5) + '-' + Math.round(sz * 0.7) + '*(1-ease(time-inPoint,0.45,0.95,0,1))]';
            timeRange(s2, c, start, dur);
            var m = c.layers.addShape(); m.name = uniq(c, "MK Titre ligne cache");
            var gm = grp(m, "cache"); rect(gm, [c.width * 2, sz * 1.4], [0, sz * 0.7], 0); fill(gm, WH);
            T(m).property("ADBE Position").expression = R + '.transform.position+[0,' + Math.round(LY + 4) + ']';
            m.inPoint = s2.inPoint; m.outPoint = s2.outPoint;
            setMatte(s2, m);
        }
        return t;
    }
    // titre 3D extrude : 14 couches de relief qui suivent le texte (modifie seulement le texte principal)
    function title3D(c, txt, acc, start, dur) {
        var sz = Math.round(Math.min(c.width, c.height) * 0.15), N = 14;
        var t = mkText(c, String(txt).toUpperCase(), { size: sz, font: pickFont(FONT_BOLD), fill: WH, stroke: BK, sw: Math.round(sz * 0.04) });
        t.name = uniq(c, "MK Titre 3D"); t.label = 9;
        ctrl(t, "color", "MK Couleur face", WH);
        ctrl(t, "color", "MK Couleur relief", acc);
        ctrl(t, "color", "MK Couleur contour", [0.06, 0.05, 0.08]);
        ctrl(t, "slider", "MK Profondeur", Math.round(sz * 0.14));
        ctrl(t, "angle", "MK Direction relief", 125);
        var an = textAnimator(t, "Couleurs");
        animProp(an, "ADBE Text Fill Color", c4(WH), E("MK Couleur face"));
        animProp(an, "ADBE Text Stroke Color", c4(BK), E("MK Couleur contour"));
        fullSelector(an);
        T(t).property("ADBE Position").setValue([c.width / 2, c.height * 0.45]);
        T(t).property("ADBE Scale").expression = POP("0");
        T(t).property("ADBE Rotate Z").setValue(-4);
        shadow(t, 45, 10, 26);
        timeRange(t, c, start, dur);
        var prev = t;
        for (var i = 1; i <= N; i++) {
            var d = t.duplicate();
            d.name = uniq(c, "MK Titre 3D relief " + i);
            try { while (d.property("ADBE Effect Parade").numProperties) d.property("ADBE Effect Parade").property(1).remove(); } catch (e) {}
            try { d.property("ADBE Text Properties").property("ADBE Text Animators").property(1).remove(); } catch (e) {}
            d.moveAfter(prev); prev = d;
            d.parent = t;
            var tr = T(d);
            tr.property("ADBE Scale").expression = ""; tr.property("ADBE Scale").setValue([100, 100]);
            tr.property("ADBE Rotate Z").setValue(0);
            tr.property("ADBE Position").expression =
                'var p=parent, a=degreesToRadians(p.effect("MK Direction relief")(1)), k=p.effect("MK Profondeur")(1)*' + (i / N).toFixed(3) + '; p.transform.anchorPoint+[Math.cos(a)*k, Math.sin(a)*k]';
            tr.property("ADBE Opacity").expression = 'parent.transform.opacity';
            d.property("ADBE Text Properties").property("ADBE Text Document").expression = 'parent.text.sourceText';
            var ar = textAnimator(d, "Relief");
            var sh = (1 - 0.45 * i / N).toFixed(3);
            animProp(ar, "ADBE Text Fill Color", c4(acc), 'var c=parent.effect("MK Couleur relief")(1); [c[0]*' + sh + ',c[1]*' + sh + ',c[2]*' + sh + ',1]');
            animProp(ar, "ADBE Text Stroke Color", c4(acc), 'var c=parent.effect("MK Couleur relief")(1); [c[0]*' + sh + ',c[1]*' + sh + ',c[2]*' + sh + ',1]');
            fullSelector(ar);
        }
        return t;
    }
    // ecran VS : 2 panneaux en diagonale + eclair + "VS" qui claque. Avec 2 calques selectionnes : ils remplissent chaque moitie.
    function vsScreen(c, P, l1, l2, start, dur, Ls) {
        // v6.2 : sans bulle ni eclair ; violet / bleu francs, VS rouge contour blanc
        var W = c.width, H = c.height, s = W * 0.07, LEFT = [0.46, 0.16, 0.86], RIGHT = [0.09, 0.42, 0.96];
        var polys = [[[0, 0], [W / 2 + s, 0], [W / 2 - s, H], [0, H]], [[W / 2 + s, 0], [W, 0], [W, H], [W / 2 - s, H]]], k;
        var l = c.layers.addShape(); l.name = uniq(c, "MK VS"); l.label = 9;
        ctrl(l, "color", "MK Couleur gauche", LEFT);
        ctrl(l, "color", "MK Couleur droite", RIGHT);
        T(l).property("ADBE Anchor Point").setValue([0, 0]); T(l).property("ADBE Position").setValue([0, 0]);
        for (k = 0; k < 2; k++) {
            var g = grp(l, k ? "droite" : "gauche");
            path(g, polys[k], true);
            fill(g, k ? RIGHT : LEFT, E(k ? "MK Couleur droite" : "MK Couleur gauche"));
            GT(g).property("ADBE Vector Position").expression = 'var t=time-inPoint; [' + (k ? '' : '-') + W + '*(1-ease(t,0,0.35,0,1)),0]';
        }
        timeRange(l, c, start, dur);
        if (Ls && Ls.length >= 2) {
            for (k = 0; k < 2; k++) {
                coverRect(c, Ls[k], k ? W / 2 : 0, 0, W / 2 + s, H);
                var m = c.layers.addShape(); m.name = uniq(c, "MK VS zone " + (k + 1));
                var gm = grp(m, "zone"); path(gm, polys[k], true); fill(gm, WH);
                GT(gm).property("ADBE Vector Position").expression = 'var t=time-inPoint; [' + (k ? '' : '-') + W + '*(1-ease(t,0,0.35,0,1)),0]';
                T(m).property("ADBE Anchor Point").setValue([0, 0]); T(m).property("ADBE Position").setValue([0, 0]);
                timeRange(m, c, start, dur);
                Ls[k].moveBefore(l);
                setMatte(Ls[k], m);
            }
        }
        var vs = impactWord(c, "VS", [0.42, 0.02, 0.05], start + 0.3, dur - 0.3), ep = vs.property("ADBE Effect Parade");
        try { ep.property("MK Couleur").property("ADBE Color Control-0001").setValue(c4([0.95, 0.12, 0.15])); ep.property("MK Couleur contour").property("ADBE Color Control-0001").setValue(c4(WH)); } catch (e) {}
        var names = [l1, l2];
        for (k = 0; k < 2; k++) if (names[k]) {
            var t = mkText(c, String(names[k]).toUpperCase(), { size: Math.round(H * 0.075), font: pickFont(FONT_BOLD), fill: WH, stroke: BK, sw: Math.round(H * 0.008),
                just: k ? ParagraphJustification.RIGHT_JUSTIFY : ParagraphJustification.LEFT_JUSTIFY, anchor: k ? "right-bottom" : "left-bottom" });
            t.name = uniq(c, "MK VS nom " + (k + 1));
            T(t).property("ADBE Position").setValue(k ? [W * 0.95, H * 0.92] : [W * 0.05, H * 0.92]);
            T(t).property("ADBE Position").expression = 'var t=time-inPoint; value+[' + (k ? '' : '-') + Math.round(W * 0.6) + '*(1-ease(t,0.35,0.7,0,1)),0]';
            shadow(t, 70, 8, 0);
            timeRange(t, c, start, dur);
            mb(c, t);
        }
        mb(c, l);
    }
    // vitre brisee : fissures qui partent d'un point (calque selectionne ou centre), tracees en 0,15 s
    function glassShatter(c, start, dur) {
        // v6.2 : meme forme (fissures depuis un point) + branches, anneaux casses, eclats qui accrochent la lumiere, point d'impact ecrase
        var ctr = selPos(c), D = diag(c), u = Math.min(c.width, c.height) / 1080;
        var l = c.layers.addShape(); l.name = uniq(c, "MK Vitre brisee"); l.label = 11;
        ctrl(l, "color", "MK Couleur", WH);
        ctrl(l, "slider", "MK Epaisseur", Math.max(2, Math.round(c.height * 0.004)));
        ctrl(l, "slider", "MK Eclats %", 100);
        var rays = 14, pts = [], i, j, R = 6;
        for (i = 0; i < rays; i++) {
            var a = (i + Math.random() * 0.6) * 2 * Math.PI / rays, v = [[0, 0]], r = 0;
            for (j = 0; j < R; j++) { r += D * (j ? 0.05 + Math.random() * 0.11 : 0.025 + Math.random() * 0.02); a += (Math.random() - 0.5) * 0.3; v.push([Math.cos(a) * r, Math.sin(a) * r]); }
            pts.push(v);
        }
        var cent = grp(l, "impact");   // dessus : petites fissures serrees + verre ecrase
        for (i = 0; i < 22; i++) { var aa = Math.random() * 2 * Math.PI, r1 = (4 + Math.random() * 10) * u, r2 = r1 + (12 + Math.random() * 28) * u; path(cent, [[Math.cos(aa) * r1, Math.sin(aa) * r1], [Math.cos(aa + 0.1) * r2, Math.sin(aa + 0.1) * r2]], false); }
        drawOn2(cent, '0', '0.06');
        stroke(cent, WH, 2, E("MK Couleur"), E("MK Epaisseur") + '*0.6');
        var gc = grp(l, "verre ecrase"); ellipse(gc, [26 * u, 22 * u], [0, 0]); fill(gc, WH, E("MK Couleur")); GT(gc).property("ADBE Vector Group Opacity").setValue(55);
        for (i = 0; i < rays; i++) {
            var g = grp(l, "fissure " + (i + 1)); path(g, pts[i], false);
            if (Math.random() < 0.7) {   // branche
                var jb = 2 + Math.floor(Math.random() * 3), pb = pts[i][jb], ab = Math.atan2(pb[1], pb[0]) + (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.4), lb = D * (0.04 + Math.random() * 0.08);
                path(g, [pb, [pb[0] + Math.cos(ab) * lb * 0.55, pb[1] + Math.sin(ab) * lb * 0.55], [pb[0] + Math.cos(ab + 0.2) * lb, pb[1] + Math.sin(ab + 0.2) * lb]], false);
            }
            drawOn2(g, '0', '0.15');
            taper(stroke(g, WH, 3, E("MK Couleur"), E("MK Epaisseur") + '*' + (0.8 + Math.random() * 0.9).toFixed(2)), 0, 60);
        }
        for (var ring = 1; ring <= 4; ring++) {
            var gr = grp(l, "anneau " + ring), q = Math.min(R, ring + 1);
            for (i = 0; i < rays; i++) if (Math.random() < 0.8) {
                var p1 = pts[i][q], p2 = pts[(i + 1) % rays][q], jit = 0.86 + Math.random() * 0.1;
                path(gr, [p1, [(p1[0] + p2[0]) / 2 * jit + (Math.random() - 0.5) * 8 * u, (p1[1] + p2[1]) / 2 * jit + (Math.random() - 0.5) * 8 * u], p2], false);
            }
            drawOn2(gr, (0.06 + ring * 0.03).toFixed(2), '0.12');
            stroke(gr, WH, 2, E("MK Couleur"), E("MK Epaisseur") + '*' + (0.75 - ring * 0.08).toFixed(2));
        }
        var gf = grp(l, "eclats");   // dessous : quelques facettes claires entre les fissures
        for (i = 0; i < rays; i++) for (j = 1; j < R; j++) if (Math.random() < 0.18) {
            var gq = grp(gf, "eclat " + i + "-" + j), A = pts[i][j], B = pts[(i + 1) % rays][j], Cc = pts[(i + 1) % rays][j + 1 > R ? R : j + 1], Dd = pts[i][j + 1 > R ? R : j + 1];
            path(gq, [A, B, Cc, Dd], true); fill(gq, WH, E("MK Couleur"));
            GT(gq).property("ADBE Vector Group Opacity").setValue(5 + Math.random() * 13);
        }
        GT(gf).property("ADBE Vector Group Opacity").expression = 'time-inPoint>0.14?' + E("MK Eclats %") + ':0';
        T(l).property("ADBE Position").setValue(ctr);
        T(l).property("ADBE Position").expression = 'var d=time-inPoint; d<0.35?value+[Math.sin(d*90)*' + Math.round(c.height * 0.01) + '*(1-d/0.35),0]:value';
        T(l).property("ADBE Opacity").expression = FADE_OUT;
        shadow(l, 75, 3, 4);
        timeRange(l, c, start, dur);
        flashAt(c, WH, start, 0.18);
        return l;
    }
    // transition zoom / tourbillon radial (calque d'effets centre sur la coupe)
    function trZoomRadial(c, dur, spin) {
        var st = Math.max(0, c.time - dur / 2);
        var a = adjust(c, spin ? "MK Transition tourbillon" : "MK Transition zoom radial", st, dur);
        ctrl(a, "slider", "MK Intensite", 100); vcBlurSamples(c);
        var mt0 = fx(a, "ADBE Tile"); setP(mt0, "ADBE Tile-0004", 300); setP(mt0, "ADBE Tile-0005", 300); setP(mt0, "ADBE Tile-0006", 1);
        var rb = fx(a, "ADBE Radial Blur");
        // AE 26+ : l'ordre des proprietes du Flou radial a change -> acces par matchName, jamais par index
        function rbP(mn, test) {
            try { var p = rb.property(mn); if (p && p.propertyValueType !== PropertyValueType.NO_VALUE) return p; } catch (x) {}
            for (var k = 1; k <= rb.numProperties; k++) {
                try { var q = rb.property(k); if (q.propertyValueType !== PropertyValueType.NO_VALUE && test(q)) return q; } catch (x2) {}
            }
            return null;
        }
        function rbSet(p, v) { try { if (p) p.setValue(v); } catch (x) {} }
        var am = rbP("ADBE Radial Blur-0001", function (q) { return q.propertyValueType === PropertyValueType.OneD && q.canVaryOverTime && (/amount|quantit|intensit/i).test(q.name); });
        rbSet(rbP("ADBE Radial Blur-0002", function (q) { return q.propertyValueType === PropertyValueType.TwoD_SPATIAL; }), [c.width / 2, c.height / 2]);
        rbSet(rbP("ADBE Radial Blur-0003", function (q) { return (/^type$/i).test(q.name); }), spin ? 1 : 2);
        rbSet(rbP("ADBE Radial Blur-0004", function (q) { return (/anti|crenel|lissage/i).test(q.name); }), 2);
        if (!am) throw new Error("Flou radial : propriete Quantite introuvable");
        am.setValueAtTime(st, 0); am.setValueAtTime(st + dur / 2, spin ? 45 : 90); am.setValueAtTime(st + dur, 0); ease(am, 70);
        try { am.expression = 'value*' + E("MK Intensite") + '/100'; } catch (e) {}
        var bc = fx(a, "ADBE Brightness & Contrast 2"), bb = bc.property("ADBE Brightness & Contrast 2-0001");
        bb.setValueAtTime(st, 0); bb.setValueAtTime(st + dur / 2, 35); bb.setValueAtTime(st + dur, 0); ease(bb, 70);
        // zoom traversant : le plan sortant grossit jusqu'a la coupe, le plan entrant arrive deja grossi et revient a 100 %
        // (accelere puis decelere, courbe continue a la coupe) ; tourbillon : rotation dans le meme sens, saut a la coupe
        try {
            var tf = fx(a, "ADBE Geometry2"), cut = st + dur / 2, f1 = c.frameDuration;
            setP(tf, "ADBE Geometry2-0011", 1);
            var sc = tf.property("ADBE Geometry2-0003");
            sc.setValueAtTime(st, 100); sc.setValueAtTime(cut, 165); sc.setValueAtTime(st + dur, 100);
            try {
                var ki = [new KeyframeEase(0, 75)], kh = [new KeyframeEase(0, 0.1)];
                sc.setTemporalEaseAtKey(1, ki, ki); sc.setTemporalEaseAtKey(2, kh, kh); sc.setTemporalEaseAtKey(3, ki, ki);
            } catch (e1) {}
            if (spin) {
                var ro = tf.property("ADBE Geometry2-0007");
                ro.setValueAtTime(st, 0); ro.setValueAtTime(cut - f1, 70); ro.setValueAtTime(cut, -70); ro.setValueAtTime(st + dur, 0);
                try { ro.setInterpolationTypeAtKey(2, KeyframeInterpolationType.LINEAR, KeyframeInterpolationType.HOLD); } catch (e2) {}
            }
            setP(tf, "ADBE Geometry2-0009", 0); setP(tf, "ADBE Geometry2-0010", 180);   // flou de mouvement propre a l'effet
        } catch (e) {}
        return a;
    }
    // reflet lumineux qui balaie un texte / logo / image (en boucle)
    function shineSweep(c, L) {
        // v6.2 : reflet nettement plus lumineux (intensite reglable + lueur sur le passage du reflet)
        ctrl(L, "slider", "MK Reflet intervalle (s)", 2);
        ctrl(L, "slider", "MK Reflet largeur", 45);
        ctrl(L, "slider", "MK Reflet intensite", 90);
        ctrl(L, "color", "MK Reflet couleur", WH);
        var e = fx(L, "CC Light Sweep");
        try {
            e.property("CC Light Sweep-0001").expression = 'var r=sourceRectAtTime(time,false), per=Math.max(0.4,effect("MK Reflet intervalle (s)")(1)); var t=(time-inPoint)%per; var p=ease(t,0,0.7,-0.3,1.3); [r.left+r.width*p, r.top+r.height/2]';
            setP(e, "CC Light Sweep-0002", 30);
            e.property("CC Light Sweep-0004").expression = 'effect("MK Reflet largeur")(1)';
            e.property("CC Light Sweep-0005").expression = 'effect("MK Reflet intensite")(1)';
            setP(e, "CC Light Sweep-0006", 1.2);
            e.property("CC Light Sweep-0008").expression = 'effect("MK Reflet couleur")(1)';
        } catch (er) {}
        try { var gw = fx(L, "ADBE Glo2"); gw.name = "MK Reflet lueur"; setP(gw, "ADBE Glo2-0002", 92); setP(gw, "ADBE Glo2-0003", Math.round(c.height * 0.015)); setP(gw, "ADBE Glo2-0004", 0.5); } catch (er2) {}
        return e;
    }
    // separation RVB (aberration chromatique) sur un calque : 3 couches R / V / B decalees, qui tremblent
    function rgbSplit(c, L) {
        var dG = gluedCopy(c, L, "MK RVB vert " + L.name), dB = gluedCopy(c, L, "MK RVB bleu " + L.name);
        ctrl(L, "slider", "MK RVB decalage", Math.max(4, Math.round(c.height * 0.007)));
        ctrl(L, "check", "MK RVB tremblement", 1);
        var keep = function (layer, r, g, b) {
            var s = fx(layer, "ADBE Shift Channels");
            setP(s, "ADBE Shift Channels-0002", r ? 2 : 10); setP(s, "ADBE Shift Channels-0003", g ? 3 : 10); setP(s, "ADBE Shift Channels-0004", b ? 4 : 10);
        };
        keep(L, 1, 0, 0); keep(dG, 0, 1, 0); keep(dB, 0, 0, 1);
        var off = function (sgn) {
            return 'var p=parent, k=p.effect("MK RVB decalage")(1)/Math.max(0.01,Math.abs(p.transform.scale[0])/100), j=1;' +
                'if(p.effect("MK RVB tremblement")(1)){seedRandom(Math.floor(time*12)+' + (sgn > 0 ? 3 : 9) + ',true); j=random(0.4,1.6);} value+[' + sgn + '*k*j, ' + (sgn * 0.3) + '*k*j]';
        };
        T(dG).property("ADBE Position").expression = off(1);
        T(dB).property("ADBE Position").expression = off(-1);
        dG.moveBefore(L); dB.moveBefore(L);
        dG.blendingMode = BlendingMode.ADD; dB.blendingMode = BlendingMode.ADD;
        return L;
    }
    // epingle de localisation : tombe, rebondit, onde au sol + etiquette (ligne 1 du Texte)
    function locationPin(c, label, acc, start, dur) {
        var ctr = selPos(c), u = Math.min(c.width, c.height) / 1080;
        var l = c.layers.addShape(); l.name = uniq(c, "MK Epingle"); l.label = 11;
        ctrl(l, "color", "MK Couleur", acc);
        ctrl(l, "slider", "MK Taille %", 100);
        var R = 34 * u, K = 0.5523 * R;
        var gi = grp(l, "centre"); ellipse(gi, [R * 0.9, R * 0.9], [0, -R * 2.05]); fill(gi, WH);
        var gp = grp(l, "goutte");
        pathT(gp, [[0, 0], [-R, -R * 2.0], [0, -R * 3.05], [R, -R * 2.0]],
            [[0, 0], [-R * 0.25, R * 0.55], [-K, 0], [0, -K]], [[0, 0], [0, -K], [K, 0], [R * 0.25, R * 0.55]], true);
        fill(gp, acc, E("MK Couleur"));
        T(l).property("ADBE Position").setValue(ctr);
        T(l).property("ADBE Position").expression = 'var t=time-inPoint; var y=t<0.35?-' + Math.round(c.height * 0.4) + '*Math.pow(1-t/0.35,2):-Math.abs(Math.sin((t-0.35)*9))*' + Math.round(18 * u) + '*Math.exp(-6*(t-0.35)); value+[0,y]';
        T(l).property("ADBE Scale").expression = 'var t=time-inPoint-0.35, s=' + E("MK Taille %") + '; var q=t>0?0.15*Math.exp(-8*t)*Math.cos(t*20):0; [s*(1+q), s*(1-q)]';
        T(l).property("ADBE Opacity").expression = FADE_OUT;
        shadow(l, 50, 6, 10);
        timeRange(l, c, start, dur);
        var w = c.layers.addShape(); w.name = uniq(c, "MK Epingle onde");
        var gw = grp(w, "onde"), ew = ellipse(gw, [10, 4], [0, 0]);
        ew.property("ADBE Vector Ellipse Size").expression = 'var t=time-inPoint; var s=easeOut(t,0,0.6,10,' + Math.round(220 * u) + '); [s,s*0.35]';
        stroke(gw, acc, 4 * u, LREF(l) + '.effect("MK Couleur")(1)');
        T(w).property("ADBE Position").setValue(ctr);
        T(w).property("ADBE Opacity").expression = 'linear(time-inPoint,0,0.6,100,0)';
        timeRange(w, c, start + 0.35, 0.7);
        w.moveAfter(l);
        if (label) {
            var t = mkText(c, label, { size: Math.round(40 * u), font: pickFont(FONT_BOLD), fill: WH, just: ParagraphJustification.LEFT_JUSTIFY, anchor: "left-center" });
            t.name = uniq(c, "MK Epingle texte");
            T(t).property("ADBE Position").setValue([ctr[0] + R * 1.6, ctr[1] - R * 2.0]);
            T(t).property("ADBE Scale").expression = POP("0.45");
            shadow(t, 75, 4, 8);
            timeRange(t, c, start, dur);
            var b = c.layers.addShape(); b.name = uniq(c, "MK Epingle etiquette");
            var gb = grp(b, "fond"), rb = rect(gb, [10, 10], [0, 0], 14 * u);
            rb.property("ADBE Vector Rect Size").expression = 'var r=parent.sourceRectAtTime(time,false); [r.width+' + Math.round(36 * u) + ', r.height+' + Math.round(22 * u) + ']';
            rb.property("ADBE Vector Rect Position").expression = 'var r=parent.sourceRectAtTime(time,false); [r.left+r.width/2, r.top+r.height/2]';
            fill(gb, [0.08, 0.08, 0.1]);
            b.moveAfter(t); b.parent = t;
            T(b).property("ADBE Anchor Point").setValue([0, 0]); T(b).property("ADBE Position").setValue([0, 0]); T(b).property("ADBE Scale").setValue([100, 100]);
            T(b).property("ADBE Opacity").expression = 'parent.transform.opacity';
            timeRange(b, c, start, dur);
        }
        return l;
    }
    // coche (valide) ou croix (rate) : rond qui pop + trait qui se dessine
    function checkMark(c, kind, start, dur) {
        var ctr = selPos(c), u = Math.min(c.width, c.height) / 1080, ok = (kind != "croix");
        var l = c.layers.addShape(); l.name = uniq(c, ok ? "MK Coche" : "MK Croix"); l.label = 11;
        ctrl(l, "color", "MK Couleur", ok ? [0.2, 0.8, 0.4] : [0.92, 0.22, 0.25]);
        ctrl(l, "color", "MK Couleur signe", WH);
        var R = 90 * u, gs = grp(l, "signe");
        if (ok) path(gs, [[-R * 0.42, R * 0.02], [-R * 0.1, R * 0.34], [R * 0.45, -R * 0.3]], false);
        else { path(gs, [[-R * 0.32, -R * 0.32], [R * 0.32, R * 0.32]], false); path(gs, [[R * 0.32, -R * 0.32], [-R * 0.32, R * 0.32]], false); }
        drawOn2(gs, '0.15', '0.25');
        roundCap(stroke(gs, WH, R * 0.16, E("MK Couleur signe")));
        var gc = grp(l, "rond"); ellipse(gc, [R * 2, R * 2], [0, 0]); fill(gc, WH, E("MK Couleur"));
        T(l).property("ADBE Position").setValue(ctr);
        T(l).property("ADBE Scale").expression = POP("0");
        T(l).property("ADBE Rotate Z").expression = 'var t=time-inPoint; ' + (ok ? '-' : '') + '12*Math.exp(-6*t)*Math.cos(t*14)';
        shadow(l, 50, 6, 12);
        timeRange(l, c, start, dur);
        return l;
    }

    // ================================================================ API EXTENSION (panneau HTML / CEP)
    // Charge par l'extension Violet Cypher (CEP) avec $.global.MK_HEADLESS = true : pas de ScriptUI,
    // chaque bouton du panneau HTML appelle MKX_run("action", "{parametres JSON}").
    // ================================================================ v5.4 : NOUVEAUX EFFETS (catalogue tire des showreels)
    // Chaque effet : fonction (c, P, o) ; o = { L: lignes du texte, sel: calques selectionnes, dur: duree, start: debut }
    function v2u(c) { return Math.min(c.width, c.height) / 1080; }
    function v2L(o, i, d) { return (o.L && o.L.length > i && trim(o.L[i])) ? trim(o.L[i]) : d; }
    function v2Arr(s) { var a = []; if (s) for (var i = 0; i < s.length; i++) a.push(s[i]); return a; }
    function v2Sel(o, n, msg) { if (!o.sel || o.sel.length < n) throw msg; return o.sel; }
    function v2Clamp(p, c, m) { return [Math.max(m, Math.min(c.width - m, p[0])), Math.max(m, Math.min(c.height - m, p[1]))]; }
    function v2Shape(c, name) { var l = c.layers.addShape(); l.name = uniq(c, name); l.label = 11; T(l).property("ADBE Position").setValue([0, 0]); return l; }
    function v2ShapeAt(c, name, pos) { var l = c.layers.addShape(); l.name = uniq(c, name); l.label = 11; T(l).property("ADBE Position").setValue(pos); return l; }
    function v2Text(c, str, o) {
        var t = mkText(c, str, { size: Math.max(6, Math.round(o.size)), font: o.font || pickFont(FONT_BOLD), fill: o.fill || WH, stroke: o.stroke || null, sw: Math.round(o.sw || 0), just: o.just, anchor: o.anchor });
        t.name = uniq(c, o.name || ("MK " + String(str).substr(0, 16))); t.label = 9;
        if (o.pos) T(t).property("ADBE Position").setValue(o.pos);
        return t;
    }
    function v2Solid(c, col, name, t0, D) { var l = c.layers.addSolid(col, uniq(c, name), c.width, c.height, c.pixelAspect); timeRange(l, c, t0, D); return l; }
    function v2Lowest(s) { var low = s[0]; for (var i = 1; i < s.length; i++) if (s[i].index > low.index) low = s[i]; return low; }
    function v2Star(cx, cy, R, r, n) { var v = []; for (var k = 0; k < n * 2; k++) { var a = -Math.PI / 2 + k * Math.PI / n, q = (k % 2) ? r : R; v.push([cx + Math.cos(a) * q, cy + Math.sin(a) * q]); } return v; }
    function v2Box(c, t, name, col, padX, padY, rnd) {   // fond arrondi qui suit la taille du texte (place sous le texte)
        var b = c.layers.addShape(); b.name = uniq(c, name); b.label = 11;
        var g = grp(b, "fond"), r = rect(g, [10, 10], [0, 0], rnd);
        r.property("ADBE Vector Rect Size").expression = 'var q=' + LREF(t) + '.sourceRectAtTime(time,false); [q.width+' + Math.round(padX * 2) + ', q.height+' + Math.round(padY * 2) + ']';
        r.property("ADBE Vector Rect Position").expression = 'var q=' + LREF(t) + '.sourceRectAtTime(time,false), a=' + LREF(t) + '.transform.anchorPoint; [q.left+q.width/2-a[0], q.top+q.height/2-a[1]]';
        fill(g, col);
        T(b).property("ADBE Position").setValue(T(t).property("ADBE Position").value);
        b.moveAfter(t);
        return b;
    }
    var V2_IO = 'Math.min(linear(time-inPoint,0,0.18,0,100), linear(outPoint-time,0,0.25,0,100))';
    // ecriture lettre par lettre SANS recalcul de la mise en page (le texte centre ne glisse pas pendant qu'il s'ecrit)
    function v2Reveal(t, delay, cps) {
        var n = String(t.property("ADBE Text Properties").property("ADBE Text Document").value.text).length;
        var an = textAnimator(t, "Apparition");
        animProp(an, "ADBE Text Opacity", 0);
        var s = fullSelector(an);
        s.property("ADBE Text Percent Start").expression = 'Math.min(100,100*Math.max(0,time-inPoint-(' + delay + '))*' + cps + '/' + Math.max(1, n) + ')';
        return an;
    }

    // PIPETTE (v5.6) : pipette NATIVE d'After Effects sur un calque d'aide.
    // Pourquoi : sampleImage() ne lit qu'UN calque (pas les calques d'effets / looks / calques au-dessus) ;
    // la pipette d'AE lit le pixel reellement affiche dans la compo. Le calque d'aide est supprime apres lecture.
    //   1er clic : cree "MK Pipette" (selectionne, Controles d'effets) -> clique l'icone pipette a cote de la couleur, puis l'image
    //   2e clic  : lit la couleur choisie et supprime le calque d'aide
    var PIP_NAME = "MK Pipette", PIP_CTRL = "MK Pipette : clique l'icone pipette ici puis l'image", PIP_SENT = [0.123, 0.456, 0.789];
    function rgbHex(col) {
        var s = "#";
        for (var i = 0; i < 3; i++) { var v = Math.max(0, Math.min(255, Math.round(col[i] * 255))).toString(16); s += (v.length < 2 ? "0" : "") + v; }
        return s.toUpperCase();
    }
    function hexRgb(h) {
        h = trim(String(h)).replace(/^#/, "");
        if (/^[0-9a-fA-F]{3}$/.test(h)) h = h.charAt(0) + h.charAt(0) + h.charAt(1) + h.charAt(1) + h.charAt(2) + h.charAt(2);
        if (!/^[0-9a-fA-F]{6}$/.test(h)) return null;
        return [parseInt(h.substr(0, 2), 16) / 255, parseInt(h.substr(2, 2), 16) / 255, parseInt(h.substr(4, 2), 16) / 255];
    }
    function pipetteSample(c) {
        var pip = null, i;
        for (i = 1; i <= c.numLayers; i++) if (c.layer(i).name == PIP_NAME) { pip = c.layer(i); break; }
        if (!pip) {
            pip = c.layers.addNull(); pip.name = PIP_NAME; pip.label = 2;
            T(pip).property("ADBE Position").setValue([c.width / 2, c.height / 2]);
            ctrl(pip, "color", PIP_CTRL, PIP_SENT);
            for (i = 1; i <= c.numLayers; i++) try { c.layer(i).selected = false; } catch (e) {}
            pip.selected = true;
            return { created: true };
        }
        var v = null;
        try { v = pip.property("ADBE Effect Parade").property(PIP_CTRL).property("ADBE Color Control-0001").value; } catch (e) {}
        if (!v) { try { pip.remove(); } catch (e) {} throw "Pipette : calque d'aide abime, il a ete supprime. Reclique sur Pipette pour recommencer."; }
        if (Math.abs(v[0] - PIP_SENT[0]) < 0.002 && Math.abs(v[1] - PIP_SENT[1]) < 0.002 && Math.abs(v[2] - PIP_SENT[2]) < 0.002)
            throw "Pipette : aucune couleur choisie. Dans Controles d'effets (calque MK Pipette), clique l'icone pipette puis l'image, puis reclique ici.";
        try { pip.remove(); } catch (e) {}
        return { col: [v[0], v[1], v[2]], layer: "image affichee" };
    }

    // ---- JEUX VIDEO
    function v2FightHud(c, P, o) {
        // v6.2 : fenetre de reglage (noms, image de chaque combattant, police) ; style Street Fighter
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, D = Math.max(4, o.dur + 3), i;
        var fonts = vcFonts(["Impact", "PressStart2P-Regular", "PixelifySans-Bold", "LilitaOne", "Fredoka-Bold", "Montserrat-Black", "Arial-Black", "Arial-BoldMT"]);
        var Q = vcAsk("hud", "Interface de combat retro", [
            { k: "n1", l: "Joueur 1", t: "text", d: v2L(o, 0, "EXEMPLE") }, { k: "img1", l: "Image J1", t: "file", d: "" },
            { k: "n2", l: "Joueur 2", t: "text", d: v2L(o, 1, "EXEMPLE") }, { k: "img2", l: "Image J2", t: "file", d: "" },
            { k: "go", l: "Texte de debut", t: "text", d: v2L(o, 2, "EXEMPLE") }, { k: "font", l: "Police", t: "font", o: fonts, d: fonts[0] },
            { k: "fighters", l: "Poser les combattants en bas (J2 retourne)", t: "check", d: true },
            { k: "cVie", l: "Couleur de la vie", t: "color", d: [1, 0.86, 0.1] }, { k: "cPerte", l: "Couleur de la perte", t: "color", d: [0.78, 0.08, 0.08] },
            { k: "cGo", l: "Couleur du texte de debut", t: "color", d: [0.98, 0.32, 0.1] }, { k: "ko", l: "Vie J2 a la fin (%)", t: "num", d: 0 }]);
        var eN1 = { text: Q.n1 }, eN2 = { text: Q.n2 }, eGo = { text: Q.go }, cbF = { value: Q.fighters }, F1 = Q.img1 ? new File(Q.img1) : null, F2 = Q.img2 ? new File(Q.img2) : null;
        if (F1 && !F1.exists) F1 = null; if (F2 && !F2.exists) F2 = null;
        var fp = Q.font;
        var l = v2Shape(c, "MK Combat retro");
        ctrl(l, "slider", "MK Vie J1 %", 100);
        ctrl(l, "slider", "MK Vie J2 %", 100);
        ctrl(l, "color", "MK Couleur vie", Q.cVie);
        ctrl(l, "color", "MK Couleur perte", Q.cPerte);
        var v2 = l.property("ADBE Effect Parade").property("MK Vie J2 %").property("ADBE Slider Control-0001");
        v2.setValueAtTime(t0 + 1.4, 100); v2.setValueAtTime(t0 + D - 1.5, Math.max(0, Math.min(100, Q.ko)));
        var BW = Math.round(W * 0.34), BH = Math.round(30 * u), Y = Math.round(92 * u), M = Math.round(46 * u), PS = Math.round(BH * 2.6);
        var gk = grp(l, "KO"); rect(gk, [M * 1.7, BH * 1.9], [W / 2, Y], 3 * u); stroke(gk, BK, 5 * u); fill(gk, [0.85, 0.1, 0.05]);
        for (var s = 0; s < 2; s++) {
            var x0 = s ? W / 2 + M : W / 2 - M - BW, nm = s ? "MK Vie J2 %" : "MK Vie J1 %";
            var WX = 'var p=Math.max(0,Math.min(100,' + E(nm) + '))/100; var w=Math.max(0.01,' + BW + '*p);';
            var gh = grp(l, "reflet " + (s + 1)), rh = rect(gh, [BW, BH * 0.3], [0, 0]);
            rh.property("ADBE Vector Rect Size").expression = WX + '[w,' + Math.round(BH * 0.3) + ']';
            rh.property("ADBE Vector Rect Position").expression = WX + (s ? '[' + x0 + '+w/2,' : '[' + (x0 + BW) + '-w/2,') + (Y - BH * 0.25) + ']';
            fill(gh, [1, 1, 0.75]); GT(gh).property("ADBE Vector Group Opacity").setValue(70);
            var gf = grp(l, "vie " + (s + 1)), rf = rect(gf, [BW, BH], [0, 0]);
            rf.property("ADBE Vector Rect Size").expression = WX + '[w,' + BH + ']';
            rf.property("ADBE Vector Rect Position").expression = WX + (s ? '[' + x0 + '+w/2,' + Y + ']' : '[' + (x0 + BW) + '-w/2,' + Y + ']');
            fill(gf, [1, 0.86, 0.1], E("MK Couleur vie"));
            var gt = grp(l, "piste " + (s + 1)); rect(gt, [BW, BH], [x0 + BW / 2, Y]); fill(gt, [0.78, 0.08, 0.08], E("MK Couleur perte"));
            var go2 = grp(l, "cadre " + (s + 1)); rect(go2, [BW + 10 * u, BH + 10 * u], [x0 + BW / 2, Y]); stroke(go2, WH, 3 * u); fill(go2, BK);
        }
        var DROP = 'value+[0,-' + (Y * 4) + '*(1-ease(time-inPoint,0,0.4,0,1))]';
        T(l).property("ADBE Position").expression = DROP;
        timeRange(l, c, t0, D);
        var tx = [];
        tx.push(v2Text(c, "1P    0        HI  67400        2P    0", { size: 30 * u, font: fp, stroke: BK, sw: 5 * u, name: "MK Combat retro score", pos: [W / 2, Y - BH - 26 * u] }));
        tx.push(v2Text(c, trim(eN1.text).toUpperCase() || "JOUEUR 1", { size: 34 * u, font: fp, stroke: BK, sw: 6 * u, just: ParagraphJustification.LEFT_JUSTIFY, anchor: "left-center", name: "MK Combat retro J1", pos: [W / 2 - M - BW, Y + BH + 32 * u] }));
        tx.push(v2Text(c, trim(eN2.text).toUpperCase() || "JOUEUR 2", { size: 34 * u, font: fp, stroke: BK, sw: 6 * u, just: ParagraphJustification.RIGHT_JUSTIFY, anchor: "right-center", name: "MK Combat retro J2", pos: [W / 2 + M + BW, Y + BH + 32 * u] }));
        tx.push(v2Text(c, "KO", { size: 38 * u, font: fp, fill: [1, 0.86, 0.1], stroke: BK, sw: 5 * u, name: "MK Combat retro KO", pos: [W / 2, Y] }));
        for (i = 0; i < tx.length; i++) { T(tx[i]).property("ADBE Position").expression = DROP; timeRange(tx[i], c, t0, D); }
        var FS = [F1, F2];
        for (s = 0; s < 2; s++) if (FS[s]) {
            var px = s ? W / 2 + M + BW + 18 * u + PS / 2 : W / 2 - M - BW - 18 * u - PS / 2, py = Y + PS * 0.18;
            var pl = c.layers.add(importImg(FS[s])); pl.name = uniq(c, "MK Combat retro portrait J" + (s + 1)); timeRange(pl, c, t0, D);
            vcFit(c, pl, px, py, PS, PS, true, s == 1);
            var pm = v2ShapeAt(c, "MK Combat retro cadre portrait J" + (s + 1), [px, py]), gpm = grp(pm, "cadre"); rect(gpm, [PS, PS], [0, 0]); fill(gpm, WH); timeRange(pm, c, t0, D);
            var pb = v2ShapeAt(c, "MK Combat retro bord portrait J" + (s + 1), [px, py]), gpb = grp(pb, "bord"); rect(gpb, [PS, PS], [0, 0]); stroke(gpb, WH, 4 * u); timeRange(pb, c, t0, D);
            setMatte(pl, pm); pb.moveBefore(pm);
            T(pb).property("ADBE Position").expression = DROP; T(pm).property("ADBE Position").expression = DROP;
            T(pl).property("ADBE Position").expression = DROP;
            if (cbF.value) {
                var fl = c.layers.add(importImg(FS[s])); fl.name = uniq(c, "MK Combat retro combattant J" + (s + 1)); timeRange(fl, c, t0, D);
                var fh = H * 0.62, fw = W * 0.4, fx0 = s ? W * 0.76 : W * 0.24;
                vcFit(c, fl, fx0, H - fh / 2, fw, fh, false, s == 1);
                c7Anim(c, fl, t0 + 0.2, { k: { x: [[0, s ? 45 : -45], [10, 0]] }, e: "sk" });
                fl.moveAfter(l); mb(c, fl);
            }
        }
        var go = v2Text(c, (trim(eGo.text) || "FIGHT!").toUpperCase(), { size: 190 * u, font: fp, fill: Q.cGo, stroke: [0.08, 0.14, 0.62], sw: 14 * u, name: "MK Combat retro debut", pos: [W / 2, H * 0.48] });
        T(go).property("ADBE Scale").expression = 'var t=time-inPoint, o=outPoint-time; var x=Math.min(1,t/0.18)-1; var f=t<0?0:1+2.3*x*x*x+1.3*x*x; value*f*(o<0.15?o/0.15:1)';
        try { var bv = fx(go, "ADBE Bevel Alpha"); setP(bv, "ADBE Bevel Alpha-0001", Math.max(1, 5 * u)); setP(bv, "ADBE Bevel Alpha-0004", 0.6); } catch (e) {}
        shadow(go, 90, 10 * u, 0, [0.04, 0.06, 0.3]);
        timeRange(go, c, t0 + 0.4, 1.3);
        var kk = v2Text(c, "K.O.", { size: 260 * u, font: fp, fill: [0.95, 0.12, 0.1], stroke: WH, sw: 14 * u, name: "MK Combat retro K.O.", pos: [W / 2, H * 0.5] });
        T(kk).property("ADBE Position").expression = 'var t=time-inPoint; var y=t<0.3?-' + Math.round(H * 0.7) + '*Math.pow(1-t/0.3,2):-Math.abs(Math.sin((t-0.3)*10))*' + Math.round(30 * u) + '*Math.exp(-5*(t-0.3)); value+[0,y]';
        shadow(kk, 90, 10 * u, 0, BK);
        timeRange(kk, c, t0 + D - 1.4, 1.4);
        return l;
    }
    function v2RetroTitle(c, P, o) {
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, D = o.dur + 3;
        var bg = v2Solid(c, [0.12, 0.55, 0.55], "MK Ecran titre fond", t0, D);
        var rp = fx(bg, "ADBE Ramp");
        setP(rp, "ADBE Ramp-0001", [W / 2, 0]); setP(rp, "ADBE Ramp-0002", c4([0.2, 0.7, 0.68])); setP(rp, "ADBE Ramp-0003", [W / 2, H]); setP(rp, "ADBE Ramp-0004", c4([0.03, 0.22, 0.28]));
        var f = pickFont(FONT_BOLD), fp = pickFont(FONT_PIXEL);
        var lg = v2Text(c, v2L(o, 0, "EXEMPLE").toUpperCase(), { size: 170 * u, fill: [1, 0.86, 0.12], stroke: [0.14, 0.26, 0.78], sw: 18 * u, font: f, name: "MK Ecran titre logo", pos: [W / 2, H * 0.34] });
        T(lg).property("ADBE Position").expression = 'var t=time-inPoint; var y=t<0.6?-' + Math.round(H * 0.5) + '*Math.pow(1-t/0.6,2):Math.sin((t-0.6)*2.2)*' + (6 * u).toFixed(1) + '; value+[0,y]';
        T(lg).property("ADBE Scale").expression = 'var t=time-inPoint-0.6; var q=t>0?0.12*Math.exp(-6*t)*Math.cos(t*18):0; [value[0]*(1+q),value[1]*(1-q)]';
        T(lg).property("ADBE Rotate Z").setValue(-3);
        try { var bv = fx(lg, "ADBE Bevel Alpha"); setP(bv, "ADBE Bevel Alpha-0001", Math.max(1, 4 * u)); setP(bv, "ADBE Bevel Alpha-0004", 0.55); } catch (e) {}
        shadow(lg, 85, 10 * u, 0, [0.04, 0.1, 0.4]);
        timeRange(lg, c, t0, D);
        var sb = v2Text(c, v2L(o, 1, "EXEMPLE").toUpperCase(), { size: 62 * u, fill: WH, stroke: [0.1, 0.12, 0.25], sw: 9 * u, font: f, name: "MK Ecran titre sous-titre", pos: [W / 2, H * 0.52] });
        T(sb).property("ADBE Scale").expression = POP("0.6");
        timeRange(sb, c, t0, D);
        var st = v2Text(c, v2L(o, 2, "EXEMPLE").toUpperCase(), { size: 40 * u, font: fp, fill: WH, stroke: [0.05, 0.15, 0.2], sw: 4 * u, name: "MK Ecran titre start", pos: [W / 2, H * 0.7] });
        T(st).property("ADBE Opacity").expression = 'var t=time-inPoint; t<1?0:(Math.floor((t-1)*2)%2?0:100)';
        timeRange(st, c, t0, D);
        var cp = v2Text(c, "©" + new Date().getFullYear() + " " + v2L(o, 3, "EXEMPLE").toUpperCase() + " inc.", { size: 26 * u, fill: [0.9, 0.95, 0.95], font: fp, name: "MK Ecran titre copyright", pos: [W / 2, H * 0.88] });
        T(cp).property("ADBE Opacity").expression = 'linear(time-inPoint,0.8,1.2,0,100)';
        timeRange(cp, c, t0, D);
        return lg;
    }
    function v2Challenger(c, P, o) {
        // v6.2 : facon reference (titre d'entree style jeu de combat) : NOM en blanc metal + phrase doree, en relief, qui claquent puis reflet
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, D = o.dur + 2.5;
        var f = pickFont(["FuturaPT-ExtraBoldCond", "Oswald-Bold", "BebasNeue-Regular", "Impact", "Arial-Black"]), cx = W * (W >= H ? 0.36 : 0.5);
        var band = v2ShapeAt(c, "MK Challenger bande", [W / 2, H * 0.46]), gb = grp(band, "bande"); rect(gb, [W * 1.2, H * 0.36], [0, 0]); fill(gb, BK);
        T(band).property("ADBE Opacity").expression = 'Math.min(linear(time-inPoint,0,0.2,0,55),linear(outPoint-time,0,0.3,0,55))';
        var bb = fx(band, "ADBE Gaussian Blur 2"); setP(bb, "ADBE Gaussian Blur 2-0001", Math.round(60 * u)); setP(bb, "ADBE Gaussian Blur 2-0003", 0);
        timeRange(band, c, t0, D);
        var l1 = v2Text(c, v2L(o, 0, "EXEMPLE"), { size: 165 * u, font: f, fill: [0.97, 0.97, 0.98], stroke: [0.12, 0.12, 0.14], sw: 4 * u, name: "MK Challenger nom", pos: [cx, H * 0.38] });
        var l2 = v2Text(c, v2L(o, 1, "exemple"), { size: 112 * u, font: f, fill: [1, 0.84, 0.08], stroke: [0.22, 0.1, 0], sw: 5 * u, name: "MK Challenger sous-titre", pos: [cx, H * 0.53] });
        var ls = [l1, l2], depth = [[0.42, 0.43, 0.48], [0.55, 0.32, 0.02]];
        for (var i = 0; i < 2; i++) {
            var dl = (i * 0.12).toFixed(2);
            try { var bv = fx(ls[i], "ADBE Bevel Alpha"); setP(bv, "ADBE Bevel Alpha-0001", Math.max(1, 6 * u)); setP(bv, "ADBE Bevel Alpha-0004", 0.75); } catch (e) {}
            shadow(ls[i], 100, Math.round(7 * u), 0, depth[i]);   // epaisseur 3D
            shadow(ls[i], 70, Math.round(12 * u), Math.round(22 * u), BK);
            T(ls[i]).property("ADBE Scale").expression = 'var t=time-inPoint-' + dl + '; value*(t<0?0:(t<0.12?linear(t,0,0.12,1.7,0.96):ease(t,0.12,0.26,0.96,1)))';
            T(ls[i]).property("ADBE Opacity").expression = 'var t=time-inPoint-' + dl + '; Math.min(linear(t,0,0.05,0,100),linear(outPoint-time,0,0.25,0,100))';
            mb(c, ls[i]);
            timeRange(ls[i], c, t0, D);
        }
        try { var gw = fx(l2, "ADBE Glo2"); setP(gw, "ADBE Glo2-0002", 60); setP(gw, "ADBE Glo2-0003", Math.round(20 * u)); setP(gw, "ADBE Glo2-0004", 0.6); } catch (e) {}
        try { shineSweep(c, l1); shineSweep(c, l2); } catch (e) {}
        flashAt(c, WH, t0 + 0.12, 0.3);
        return l1;
    }
    function v2Combo(c, P, o) {
        // v6.2 : petite fenetre (texte + nombre de 1 a 9), entree 3D simple, badge xN facon reference
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, i;
        var nums = []; for (i = 1; i <= 9; i++) nums.push(String(i));
        var Q = vcAsk("combo", "Compteur de combo", [
            { k: "txt", l: "Texte", t: "text", d: v2L(o, 0, "EXEMPLE") }, { k: "n", l: "Nombre (1 a 9)", t: "select", o: nums, d: 2 },
            { k: "d3", l: "Entree en 3D (le texte pivote)", t: "check", d: true }, { k: "pos", l: "Position", t: "pos", d: 7 },
            { k: "taille", l: "Taille (%)", t: "num", d: 100 }, { k: "cTxt", l: "Couleur du texte", t: "color", d: WH },
            { k: "cBadge", l: "Couleur du xN", t: "color", d: [1, 0.86, 0.12] }, { k: "cBord", l: "Contour du xN", t: "color", d: [0.82, 0.08, 0.08] }]);
        var eT = { text: Q.txt }, cb3 = { value: Q.d3 }, n = Q.n + 1, ks = Math.max(0.2, Q.taille / 100);
        var D = Math.max(o.dur + 2, n * 0.55 + 1.2), pos = vcPosXY(c, Q.pos, W * 0.3, H * 0.16);
        var lab = v2Text(c, (trim(eT.text) || "COMBO").toUpperCase(), { size: 92 * u * ks, fill: Q.cTxt, stroke: [0.06, 0.06, 0.08], sw: 11 * u, font: pickFont(["Montserrat-BlackItalic", "Poppins-BlackItalic", "Impact", "Arial-BoldItalicMT"]), name: "MK Combo texte", pos: pos });
        T(lab).property("ADBE Rotate Z").setValue(-5);
        shadow(lab, 75, 7 * u, 6);
        timeRange(lab, c, t0, D);
        if (cb3.value) { lab.threeDLayer = true; c7Anim(c, lab, t0, { k: { s: [[0, 45], [8, 106], [12, 100]], ry: [[0, -95], [8, 10], [12, 0]], o: [[0, 0], [3, 100]] } }); }
        else T(lab).property("ADBE Scale").expression = POP("0");
        mb(c, lab);
        var bp = [pos[0] + lab.sourceRectAtTime(c.time, false).width / 2 + 34 * u, pos[1] - 60 * u];
        var bt = v2Text(c, "×1", { size: 92 * u * ks, fill: Q.cBadge, stroke: Q.cBord, sw: 10 * u * ks, font: pickFont(["Montserrat-BlackItalic", "Impact", "Arial-Black"]), name: "MK Combo nombre", pos: bp });
        ctrl(bt, "slider", "MK Combo", 1);
        var cs = bt.property("ADBE Effect Parade").property("MK Combo").property("ADBE Slider Control-0001");
        var st0 = t0 + (cb3.value ? 0.35 : 0.15), stp = Math.max(0.4, (D - 1.2) / n);
        for (i = 1; i <= n; i++) cs.setValueAtTime(st0 + (i - 1) * stp, i);
        for (var k = 1; k <= cs.numKeys; k++) try { cs.setInterpolationTypeAtKey(k, KeyframeInterpolationType.HOLD); } catch (e) {}
        bt.property("ADBE Text Properties").property("ADBE Text Document").expression = '"×"+Math.round(effect("MK Combo")(1))';
        T(bt).property("ADBE Rotate Z").setValue(-14);
        T(bt).property("ADBE Scale").expression = 'var s=effect("MK Combo")(1), tk=-1; for(var i=1;i<=s.numKeys;i++){ if(s.key(i).time<=time) tk=s.key(i).time; } var t=time-tk; var f=tk<0?0:(1+0.6*Math.exp(-9*t)*Math.cos(t*22)); var o=outPoint-time; if(o<0.12)f*=Math.max(0,o/0.12); [100*f,100*f]';
        try { var bv = fx(bt, "ADBE Bevel Alpha"); setP(bv, "ADBE Bevel Alpha-0001", Math.max(1, 3 * u)); setP(bv, "ADBE Bevel Alpha-0004", 0.5); } catch (e) {}
        shadow(bt, 80, 6 * u, 4, BK);
        timeRange(bt, c, t0, D);
        var cn = c.layers.addNull(); cn.name = uniq(c, "MK Combo"); T(cn).property("ADBE Position").setValue(pos); timeRange(cn, c, t0, D);
        ctrl(cn, "slider", "MK Taille %", 100); T(cn).property("ADBE Scale").expression = 'var k=effect("MK Taille %")(1); [k,k]';
        lab.parent = cn; bt.parent = cn;
        return lab;
    }
    function v2Victoire(c, P, o) {
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, D = o.dur + 1.5, pos = [W / 2, H / 2];
        var r = v2ShapeAt(c, "MK Victoire anneau", pos);
        var gr = grp(r, "anneau"), el = ellipse(gr, [10, 10], [0, 0]);
        el.property("ADBE Vector Ellipse Size").expression = 'var s=easeOut(time-inPoint,0,0.9,60,' + Math.round(H * 0.55) + '); [s,s]';
        stroke(gr, [1, 0.85, 0.3], 16 * u);   // v6.2 : anneau plus epais (avant 5)

        T(r).property("ADBE Opacity").expression = 'linear(time-inPoint,0.3,1.0,100,0)';
        var rg = fx(r, "ADBE Glo2"); setP(rg, "ADBE Glo2-0002", 60); setP(rg, "ADBE Glo2-0003", 20); setP(rg, "ADBE Glo2-0004", 0.5);
        timeRange(r, c, t0 + 0.05, 1.1);
        var t = v2Text(c, v2L(o, 0, "EXEMPLE").toUpperCase(), { size: 170 * u, fill: [1, 0.88, 0.32], name: "MK Victoire", pos: pos });
        T(t).property("ADBE Scale").expression = 'var t=time-inPoint, o=outPoint-time; value*ease(t,0,0.35,1.25,1)*(o<0.3?ease(o,0,0.3,0.9,1):1)';
        T(t).property("ADBE Opacity").expression = 'Math.min(linear(time-inPoint,0,0.2,0,100),linear(outPoint-time,0,0.3,0,100))';
        var gw = fx(t, "ADBE Glo2"); setP(gw, "ADBE Glo2-0002", 70); setP(gw, "ADBE Glo2-0003", 22); setP(gw, "ADBE Glo2-0004", 0.4);
        shadow(t, 45, 4 * u, 10);
        timeRange(t, c, t0, D);
        var b = burst(c, P, t0 + 0.05, 1.8, "etincelles"); T(b).property("ADBE Position").setValue(pos);
        return t;
    }

    // ---- MANGA ET ANIME
    function v2Aura(c, P, o) {
        var s = v2Sel(o, 1, "Selectionne le calque du personnage (PNG detoure ou calque avec transparence)."), u = v2u(c), out = null;
        for (var i = 0; i < s.length; i++) {
            var L = s[i], d = gluedCopy(c, L, "MK Aura " + L.name);
            ctrl(d, "color", "MK Couleur", P.acc);
            ctrl(d, "slider", "MK Intensite %", 100);
            ctrl(d, "slider", "MK Flammes", 60);
            ctrl(d, "slider", "MK Vitesse", 300);
            var fl = fx(d, "ADBE Fill"); try { fl.property("ADBE Fill-0002").expression = E("MK Couleur"); } catch (e) {}
            var td = fx(d, "ADBE Turbulent Displace");
            try { td.property("ADBE Turbulent Displace-0002").expression = E("MK Flammes"); setP(td, "ADBE Turbulent Displace-0003", Math.round(40 * u)); } catch (e) {}
            try { td.property("ADBE Turbulent Displace-0006").expression = 'time*' + E("MK Vitesse"); } catch (e) {}
            var gb = fx(d, "ADBE Gaussian Blur 2"); setP(gb, "ADBE Gaussian Blur 2-0001", Math.round(14 * u)); setP(gb, "ADBE Gaussian Blur 2-0003", 0);   // bords non repetes : le flou deborde du calque (aura non coupee)
            var gw = fx(d, "ADBE Glo2"); setP(gw, "ADBE Glo2-0002", 50); setP(gw, "ADBE Glo2-0003", 60); setP(gw, "ADBE Glo2-0004", 1.5);
            T(d).property("ADBE Scale").expression = 'var k=1.1+0.025*Math.sin(time*11); [value[0]*k,value[1]*k]';
            T(d).property("ADBE Opacity").expression = E("MK Intensite %") + '*(0.82+0.18*Math.sin(time*23))';
            d.blendingMode = BlendingMode.ADD;
            out = d;
        }
        return out;
    }
    var V2_EMOTES = [["colere", "Colere"], ["sueur", "Sueur"], ["etoiles", "Yeux etoiles"], ["exclamation", "!"], ["question", "?"], ["rougir", "Rougir"], ["choc", "Choc"]];
    // v7.9 : style "Anime" = image de 2 - Bibliotheque\Assets Numiss\04 Emotes anime\<kind>.png (memes animations que le dessin)
    var V2_EMN = { colere: "Colere", sueur: "Sueur", etoiles: "Etoiles", rougir: "Rougir", exclamation: "!", question: "?", choc: "Choc", degoute: "Degoute", realise: "Je realise", agace: "Agace" };
    var V2_EM2 = { sueur: "gicle", etoiles: "lot 2", degoute: "rayures crayon" };   // emotes qui ont une 2e image (<kind> 2.png)
    var V2_EMONLY = { realise: 1, agace: 1 };   // emotes sans version dessinee
    function v2EmoteAnime(c, o, kind, pos, R, k, v) {
        var t0 = o.start, D = o.dur + 1, L = numLayer(c, "04 Emotes anime", kind + (v ? " 2" : ""), "MK Emote " + kind + " (anime)", t0, D, false);
        if (!L && v) L = numLayer(c, "04 Emotes anime", kind, "MK Emote " + kind + " (anime)", t0, D, false);
        if (!L) return null;
        vcFit(c, L, pos[0], pos[1], R * 2.8, R * 2.8, false, false);
        ctrl(L, "slider", "MK Taille %", k);
        if (kind == "degoute") {   // bandes de gene en violet (couleur reglable : MK Couleur)
            ctrl(L, "color", "MK Couleur", [0.54, 0.36, 0.84]);
            try { var fl = fx(L, "ADBE Fill"), fc = c6P(fl, /^(color|couleur)$/i); if (fc) fc.expression = E("MK Couleur"); } catch (e) {}
        }
        var sc = '/100' + (kind == "colere" ? '*(1+0.1*Math.abs(Math.sin((time-inPoint)*9)))' : '');
        T(L).property("ADBE Scale").expression = POP("0", E("MK Taille %") + sc);
        if (kind == "sueur") T(L).property("ADBE Position").expression = 'add(value,[0,(time-inPoint)*' + Math.round(45 * R / 60) + '])';
        else if (kind == "degoute") { try { var lw = fx(L, "ADBE Linear Wipe"); c6P(lw, /angle/i, 0, PropertyValueType.OneD); c6P(lw, /feather|contour progressif/i, Math.round(R * 0.4), PropertyValueType.OneD); var cp = c6P(lw, /completion|achèvement|achevement|progression/i); if (cp) cp.expression = 'linear(time-inPoint,0,0.35,100,0)'; } catch (e) {} }
        else if (kind != "rougir") T(L).property("ADBE Rotate Z").expression = 'var t=time-inPoint; ' + (kind == "exclamation" || kind == "question" ? '6*Math.sin(t*5)+' : '') + '14*Math.exp(-5*t)*Math.cos(t*16)';
        if (kind == "rougir") T(L).property("ADBE Opacity").expression = 'var o=outPoint-time; (80+20*Math.sin((time-inPoint)*5))*Math.max(0,Math.min(1,o/0.15))';
        else T(L).property("ADBE Opacity").expression = FADE_OUT;
        return L;
    }
    function v2Emote(c, P, o, kind) {
        var u = v2u(c), base = selPos(c), t0 = o.start, D = o.dur + 1;
        var pos = v2Clamp([base[0] + 120 * u, base[1] - 180 * u], c, 90 * u), R = 60 * u, RED = [0.95, 0.15, 0.15];
        var sty = V2_EMONLY[kind] ? ["Anime (image de la bibliotheque)"] : ["Dessine (net, recolorable)", "Anime (image de la bibliotheque)"];
        if (V2_EM2[kind]) sty.push("Anime 2 (" + V2_EM2[kind] + ")");
        var Q = vcAsk("emote_" + kind, "Emote " + (V2_EMN[kind] || kind), [{ k: "style", l: "Style", t: "select", o: sty, d: 0 }, { k: "taille", l: "Taille (%)", t: "num", d: 100 }],
            "Style Anime : l'image vient de 2 - Bibliotheque\\Assets Numiss\\04 Emotes anime (" + kind + ".png). Si elle manque, le dessin est utilise.");
        if (kind == "degoute") pos = [base[0], base[1] - 150 * u];
        if (kind == "realise") pos = [base[0], base[1] - 200 * u];
        var st = V2_EMONLY[kind] ? Q.style + 1 : Q.style;   // 0 dessine, 1 anime, 2 anime 2
        if (st >= 1) { var A = v2EmoteAnime(c, o, kind, pos, R, Math.max(5, Q.taille), st == 2); if (A) { timeRange(A, c, t0, D); return A; } }
        if (V2_EMONLY[kind]) throw "Emote " + V2_EMN[kind] + " : image introuvable (2 - Bibliotheque\\Assets Numiss\\04 Emotes anime\\" + kind + ".png).";
        if (kind == "exclamation" || kind == "question") {   // v6.2 : ! et ? dessines pareil (meme rouge, meme contour, meme animation)
            var ex = v2ShapeAt(c, "MK Emote " + kind, pos);
            ctrl(ex, "color", "MK Couleur", RED); ctrl(ex, "slider", "MK Taille %", Math.max(5, Q.taille));
            if (kind == "exclamation") {
                var hl = grp(ex, "reflet"); path(hl, [[-R * 0.16, -R * 1.32], [R * 0.02, -R * 1.3], [-R * 0.06, -R * 0.55]], true); fill(hl, WH); GT(hl).property("ADBE Vector Group Opacity").setValue(70);
                var gb = grp(ex, "barre"); path(gb, [[-R * 0.34, -R * 1.55], [R * 0.4, -R * 1.5], [R * 0.13, R * 0.38], [-R * 0.13, R * 0.38]], true);
                var sk2 = stroke(gb, BK, R * 0.17); try { sk2.property("ADBE Vector Stroke Line Join").setValue(2); } catch (e) {}
                fill(gb, RED, E("MK Couleur"));
            } else {
                var hook = [[-R * 0.5, -R * 0.82], [0, -R * 1.38], [R * 0.52, -R * 0.86], [R * 0.06, -R * 0.2], [0, R * 0.28]];
                var hin = [[0, 0], [-R * 0.3, 0], [0, -R * 0.32], [R * 0.2, -R * 0.2], [0, -R * 0.12]];
                var hout = [[0, -R * 0.32], [R * 0.3, 0], [0, R * 0.3], [-R * 0.06, R * 0.1], [0, 0]];
                var gq = grp(ex, "crochet"); pathT(gq, hook, hin, hout, false); roundCap(stroke(gq, RED, R * 0.4, E("MK Couleur")));
                var go = grp(ex, "crochet contour"); pathT(go, hook, hin, hout, false); roundCap(stroke(go, BK, R * 0.57));
            }
            var gd = grp(ex, "point"); ellipse(gd, [R * 0.62, R * 0.62], [0, R * 0.95]);
            var sk = stroke(gd, BK, R * 0.17); try { sk.property("ADBE Vector Stroke Line Join").setValue(2); } catch (e) {}
            fill(gd, RED, E("MK Couleur"));
            T(ex).property("ADBE Scale").expression = POP("0", E("MK Taille %") + '/100');
            T(ex).property("ADBE Rotate Z").expression = 'var t=time-inPoint; 8+14*Math.exp(-5*t)*Math.cos(t*16)';
            T(ex).property("ADBE Opacity").expression = FADE_OUT;
            timeRange(ex, c, t0, D);
            return ex;
        }
        if (kind == "rougir") pos = [base[0], base[1] - 60 * u];
        var l = v2ShapeAt(c, "MK Emote " + kind, pos);
        ctrl(l, "slider", "MK Taille %", Math.max(5, Q.taille));
        var extra = '';
        if (kind == "colere") {
            ctrl(l, "color", "MK Couleur", [0.92, 0.12, 0.15]);
            for (var i = 0; i < 4; i++) {
                var g = grp(l, "trait " + (i + 1));
                pathT(g, [[-R * 0.62, -R * 0.2], [-R * 0.2, -R * 0.62]], [[0, 0], [0, R * 0.3]], [[R * 0.3, 0], [0, 0]], false);
                roundCap(stroke(g, [0.92, 0.12, 0.15], R * 0.24, E("MK Couleur")));
                GT(g).property("ADBE Vector Rotation").setValue(i * 90);
            }
            extra = '*(1+0.12*Math.abs(Math.sin((time-inPoint)*9)))';
        } else if (kind == "sueur") {
            ctrl(l, "color", "MK Couleur", [0.45, 0.75, 1]);
            var gh = grp(l, "reflet"); ellipse(gh, [R * 0.18, R * 0.3], [-R * 0.16, R * 0.2]); fill(gh, WH);
            var gd2 = grp(l, "goutte");
            pathT(gd2, [[0, -R], [R * 0.55, R * 0.15], [0, R * 0.7], [-R * 0.55, R * 0.15]],
                [[0, 0], [0, -R * 0.35], [R * 0.32, 0], [0, R * 0.3]], [[0, 0], [0, R * 0.3], [-R * 0.32, 0], [0, -R * 0.35]], true);
            stroke(gd2, [0.15, 0.4, 0.75], 4 * u); fill(gd2, [0.45, 0.75, 1], E("MK Couleur"));
            T(l).property("ADBE Position").expression = 'value+[0,(time-inPoint)*' + Math.round(45 * u) + ']';
        } else if (kind == "etoiles") {
            ctrl(l, "color", "MK Couleur", [1, 0.85, 0.2]);
            var sts = [[0, 0, R], [R * 1.1, -R * 0.8, R * 0.5], [-R * 0.9, R * 0.7, R * 0.4]];
            for (var j = 0; j < sts.length; j++) {
                var gs = grp(l, "etoile " + (j + 1));
                path(gs, v2Star(0, 0, sts[j][2], sts[j][2] * 0.22, 4), true);
                fill(gs, [1, 0.85, 0.2], E("MK Couleur"));
                GT(gs).property("ADBE Vector Position").setValue([sts[j][0], sts[j][1]]);
                GT(gs).property("ADBE Vector Scale").expression = 'var s=100*(0.65+0.35*Math.abs(Math.sin(time*6+' + j + '))); [s,s]';
            }
            l.blendingMode = BlendingMode.ADD;
        } else if (kind == "rougir") {
            ctrl(l, "color", "MK Couleur", [1, 0.45, 0.6]);
            for (var s2 = -1; s2 <= 1; s2 += 2) {
                var gl = grp(l, s2 < 0 ? "trait gauche" : "trait droit");
                for (var h = 0; h < 3; h++) path(gl, [[s2 * R * 1.1 + (h - 1) * R * 0.32 - R * 0.1, R * 0.18], [s2 * R * 1.1 + (h - 1) * R * 0.32 + R * 0.1, -R * 0.18]], false);
                stroke(gl, [0.85, 0.25, 0.4], 4 * u);
                var gc = grp(l, s2 < 0 ? "joue gauche" : "joue droite"); ellipse(gc, [R * 1.4, R * 0.7], [s2 * R * 1.1, 0]); fill(gc, [1, 0.45, 0.6], E("MK Couleur"));
                GT(gc).property("ADBE Vector Group Opacity").setValue(70);
            }
        } else if (kind == "degoute") {   // v7.9 : rayures de malaise qui descendent + vagues de nausee + petite goutte (contour noir manga)
            ctrl(l, "color", "MK Couleur", [0.54, 0.36, 0.84]);
            var xs = [-1.5, -1, -0.5, 0, 0.5, 1, 1.5], ln = [1.0, 1.25, 1.4, 1.35, 1.2, 1.0, 0.8], q;
            for (var pass = 0; pass < 2; pass++) {   // 1er passage = couleur (au-dessus), 2e = contour noir (dessous)
                var gr = grp(l, pass ? "rayures contour" : "rayures");
                for (q = 0; q < xs.length; q++) path(gr, [[xs[q] * R, -R * 1.2], [xs[q] * R, -R * 1.2 + ln[q] * R * 1.6]], false);
                drawOn2(gr, '0', '0.35');
                roundCap(pass ? stroke(gr, BK, R * 0.2) : stroke(gr, [0.54, 0.36, 0.84], R * 0.1, E("MK Couleur")));
            }
            for (var pw = 0; pw < 2; pw++) {
                var gw = grp(l, pw ? "vagues contour" : "vagues");
                for (q = -1; q <= 1; q += 2) {
                    var y0 = R * (q < 0 ? 1.0 : 1.2), x0 = q < 0 ? -R * 1.5 : R * 0.2;
                    pathT(gw, [[x0, y0], [x0 + R * 0.4, y0], [x0 + R * 0.8, y0], [x0 + R * 1.2, y0]], [[0, 0], [-R * 0.1, -R * 0.25], [-R * 0.1, R * 0.25], [-R * 0.1, -R * 0.25]], [[R * 0.1, -R * 0.25], [R * 0.1, R * 0.25], [R * 0.1, -R * 0.25], [0, 0]], false);
                }
                roundCap(pw ? stroke(gw, BK, R * 0.2) : stroke(gw, [0.55, 0.89, 0.42], R * 0.1));
                GT(gw).property("ADBE Vector Position").expression = 'add(value,[0,' + Math.round(R * 0.08) + '*Math.sin((time-inPoint)*7)])';
            }
            var gdr = grp(l, "goutte");
            pathT(gdr, [[R * 1.9, -R * 0.2], [R * 2.15, R * 0.25], [R * 1.9, R * 0.45], [R * 1.65, R * 0.25]], [[0, 0], [0, -R * 0.15], [R * 0.14, 0], [0, R * 0.13]], [[0, 0], [0, R * 0.13], [-R * 0.14, 0], [0, -R * 0.15]], true);
            stroke(gdr, BK, R * 0.07); fill(gdr, [0.45, 0.75, 1]);
            GT(gdr).property("ADBE Vector Position").expression = 'posterizeTime(16); seedRandom(3,false); add(value,[random(-2,2),0])';
            extra = '';
        } else {   // choc
            ctrl(l, "color", "MK Couleur", BK);
            var gx = grp(l, "traits");
            for (var a = 0; a < 3; a++) { var an = (-150 + a * 30) * Math.PI / 180; path(gx, [[Math.cos(an) * R * 0.5, Math.sin(an) * R * 0.5], [Math.cos(an) * R * 1.3, Math.sin(an) * R * 1.3]], false); }
            drawOn2(gx, '0', '0.15');
            roundCap(stroke(gx, BK, R * 0.14, E("MK Couleur")));
        }
        T(l).property("ADBE Scale").expression = POP("0", E("MK Taille %") + '/100' + extra);
        if (kind != "rougir" && kind != "degoute") T(l).property("ADBE Rotate Z").expression = 'var t=time-inPoint; 14*Math.exp(-5*t)*Math.cos(t*16)';
        T(l).property("ADBE Opacity").expression = FADE_OUT;
        timeRange(l, c, t0, D);
        return l;
    }
    function v2Onomato(c, P, o, menace) {
        // v6.2 Menace : comme l'image d'origine : un gros ゴ violet de chaque cote (haut gauche / haut droite) + traits blancs depuis les bords
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, D = o.dur + 1, mn = Math.min(W, H);
        if (!menace) return null;
        var jf = pickFont(["MPLUS1p-Black", "YuGothic-Bold", "MS-Gothic", "MSGothic", "MeiryoUI-Bold", "Arial-BoldMT"]), first = null;
        var L0 = v2L(o, 0, "").replace(/\s+/g, ""), gg = /^[぀-ヿ!]+$/.test(L0) ? L0 : "ゴ";
        var spots = [[0.17, 0.3, -8], [0.86, 0.34, -8]];
        for (var s = 0; s < 2; s++) {
            var t = v2Text(c, gg, { size: mn * 0.27, font: jf, fill: [0.6, 0.27, 0.9], stroke: [0.17, 0.04, 0.3], sw: mn * 0.012, name: "MK Menace " + (s + 1), pos: [W * spots[s][0], H * spots[s][1]] });
            try { var bv = fx(t, "ADBE Bevel Alpha"); setP(bv, "ADBE Bevel Alpha-0001", Math.max(1, 5 * u)); setP(bv, "ADBE Bevel Alpha-0004", 0.55); } catch (e) {}
            shadow(t, 55, 4 * u, 8 * u, [0.1, 0, 0.2]);
            T(t).property("ADBE Rotate Z").setValue(spots[s][2]);
            T(t).property("ADBE Scale").expression = POP(String(s * 0.12), '(1+0.05*Math.sin(Math.floor(time*8)*1.7+' + s + '))');
            T(t).property("ADBE Position").expression = 'var f=Math.floor(time*12); value+[Math.sin(f*7.1+' + s + '),Math.cos(f*5.3)]*' + (3 * u).toFixed(1);
            T(t).property("ADBE Opacity").expression = FADE_OUT;
            timeRange(t, c, t0, D);
            if (!first) first = t;
        }
        var sl = v2Shape(c, "MK Menace traits");
        ctrl(sl, "slider", "MK Traits images/s", 12);
        for (var i = 0; i < 26; i++) {
            var side = i % 2, g = grp(sl, "trait " + (i + 1)), w = 5 * u;
            path(g, [[0, -w], [W * 0.2, 0], [0, w]], true);
            stroke(g, BK, 2.5 * u); fill(g, WH);
            var S = 'var f=Math.floor(time*Math.max(1,' + E("MK Traits images/s") + ')); seedRandom(' + (i * 41 + 7) + '+f*97,true); var x=' + (side ? 'thisComp.width' : '0') + ', y=random(0.04,0.92)*thisComp.height, len=random(0.45,1.25), ep=random(0.6,1.6), on=random()<0.75;';
            GT(g).property("ADBE Vector Position").expression = S + '[x,y]';
            GT(g).property("ADBE Vector Rotation").expression = S + 'radiansToDegrees(Math.atan2(thisComp.height*0.42-y,thisComp.width/2-x))';
            GT(g).property("ADBE Vector Scale").expression = S + '[100*len,100*ep]';
            GT(g).property("ADBE Vector Group Opacity").expression = S + 'on?100:0';
        }
        T(sl).property("ADBE Opacity").expression = 'Math.min(linear(time-inPoint,0,0.1,0,100),linear(outPoint-time,0,0.15,0,100))';
        timeRange(sl, c, t0, D);
        return first;
    }
    function v2Bubble(c, P, o, kind) {
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, D = o.dur + 2;
        var txt = v2L(o, 0, kind == "cri" ? "QUOI ?!" : "..."), b0 = selPos(c);
        // le texte d'abord : la bulle prend sa taille (texte long = bulle plus grande, jamais de debordement)
        var t = v2Text(c, wrapText(txt, 16), { size: (kind == "cri" ? 46 : 40) * u, fill: BK, font: pickFont(["ComicSansMS-Bold", "ComicSansMS", "Arial-BoldMT"]), name: "MK Bulle texte", pos: [W / 2, H / 2] });
        var tr = t.sourceRectAtTime(c.time, false), kk = kind == "cri" ? 1.25 : 1;
        var bw = Math.round(Math.max(420 * u, tr.width * 1.42 + 80 * u) * kk), bh = Math.round(Math.max(250 * u, tr.height * 1.5 + 80 * u) * kk);
        var pos = v2Clamp([b0[0] + bw * 0.55, b0[1] - bh * 0.95], c, Math.max(bw, bh) * 0.55);
        T(t).property("ADBE Position").setValue(pos);
        var l = v2ShapeAt(c, "MK Bulle " + kind, pos);
        ctrl(l, "color", "MK Couleur fond", WH); ctrl(l, "color", "MK Couleur trait", BK);
        var tail = kind == "pensee" ? null : [[-bw * 0.16, bh * 0.3], [-bw * 0.02, bh * 0.38], [-bw * 0.34, bh * 0.8]];
        var addBody = function (g) {
            if (kind == "cri") { var v = v2Star(0, 0, 1, 0.78, 18), k; for (k = 0; k < v.length; k++) v[k] = [v[k][0] * bw * 0.5, v[k][1] * bh * 0.5]; path(g, v, true); }
            else ellipse(g, [bw, bh], [0, 0]);
            if (tail) path(g, tail, true);
        };
        // contour fusionne : les fonds (dessus) cachent la moitie interieure des traits (dessous) -> la pointe se raccorde sans trait
        var gf = grp(l, "bulle fond"); addBody(gf); fill(gf, WH, E("MK Couleur fond"));
        var gs = grp(l, "bulle contour"); addBody(gs); stroke(gs, BK, 12 * u, E("MK Couleur trait"));
        try { gs.property("ADBE Vectors Group").property("ADBE Vector Graphic - Stroke").property("ADBE Vector Stroke Line Join").setValue(2); } catch (e) {}
        if (kind == "pensee") {
            var p1 = grp(l, "rond 1"); ellipse(p1, [bh * 0.2, bh * 0.2], [-bw * 0.32, bh * 0.62]); stroke(p1, BK, 5 * u, E("MK Couleur trait")); fill(p1, WH, E("MK Couleur fond"));
            var p2 = grp(l, "rond 2"); ellipse(p2, [bh * 0.11, bh * 0.11], [-bw * 0.42, bh * 0.85]); stroke(p2, BK, 4 * u, E("MK Couleur trait")); fill(p2, WH, E("MK Couleur fond"));
        }
        t.moveBefore(l);
        v2Reveal(t, 0.25, 30);
        t.parent = l;
        T(l).property("ADBE Scale").expression = POP("0");
        T(l).property("ADBE Opacity").expression = FADE_OUT;
        T(t).property("ADBE Opacity").expression = FADE_OUT;
        timeRange(l, c, t0, D); timeRange(t, c, t0, D);
        return l;
    }
    function v2Halftone(c, P, o) {
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, D = Math.max(o.dur + 3, c.duration - t0), s = Math.round(150 * u);
        var l = v2ShapeAt(c, "MK Fond damier etoiles", [W / 2, H / 2]);
        ctrl(l, "color", "MK Couleur 1", WH);
        ctrl(l, "color", "MK Couleur 2", [0.78, 0.88, 1]);
        ctrl(l, "color", "MK Couleur etoile", [0.18, 0.4, 0.95]);
        ctrl(l, "slider", "MK Vitesse", 40);
        var g = grp(l, "damier");
        for (var k = 0; k < 2; k++) {
            var cx = k ? s / 2 : -s / 2, cy = k ? s / 2 : -s / 2;
            var ge = grp(g, "etoile " + (k + 1)); path(ge, v2Star(cx, cy, s * 0.3, s * 0.13, 5), true); fill(ge, [0.18, 0.4, 0.95], E("MK Couleur etoile"));
            var gb = grp(g, "case bleue " + (k + 1)); rect(gb, [s, s], [cx, cy]); fill(gb, [0.78, 0.88, 1], E("MK Couleur 2"));
            var gw = grp(g, "case blanche " + (k + 1)); rect(gw, [s, s], [k ? -s / 2 : s / 2, k ? s / 2 : -s / 2]); fill(gw, WH, E("MK Couleur 1"));
        }
        var nx = Math.ceil(diag(c) / (2 * s)) + 3;
        repeater(g, String(nx), '[' + (2 * s) + ',0]');
        repeater(g, String(nx), '[0,' + (2 * s) + ']');
        GT(g).property("ADBE Vector Position").expression = 'var p=' + (2 * s) + ', h=p*' + nx + '/2; var m=(time*' + E("MK Vitesse") + ')%p; [-h+m,-h+m]';
        timeRange(l, c, t0, D);
        // c'est un FOND : sous les calques selectionnes, sinon tout en bas (avant : il recouvrait toute la video)
        if (o.sel && o.sel.length) l.moveAfter(v2Lowest(o.sel)); else l.moveToEnd();
        return l;
    }
    function v2MangaPanels(c, P, o) {
        // v8.1 : 1 calque selectionne = 1 bande (rien de selectionne : 3 cadres SLOT). Style JJK : bandes inclinees, chacune teintee + pluie de traits lumineux
        var Q = vcAsk("cases", "Bandes manga", [{ k: "style", l: "Style", t: "select", o: ["Couleurs + pluie de traits (facon JJK)", "Simple (bandes qui glissent)"], d: 0 },
            { k: "incl", l: "Inclinaison des separations (%)", t: "num", d: 6 }, { k: "sep", l: "Epaisseur des separations (px)", t: "num", d: 16 }, { k: "pluie", l: "Pluie de traits (%)", t: "num", d: 60 },
            { k: "c1", l: "Couleur bande 1", t: "color", d: [0.15, 0.55, 1] }, { k: "c2", l: "Couleur bande 2", t: "color", d: [0.9, 0.2, 0.85] }, { k: "c3", l: "Couleur bande 3", t: "color", d: [0.3, 0.95, 0.35] },
            { k: "cSep", l: "Couleur des separations", t: "color", d: [0.03, 0.03, 0.04] }]);
        var s0 = c6Lay(o), s = s0.length ? s0 : c6NeedSlot(c, o, 3, c.width / 3, c.height, "image ou video (1 bande)");
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, D = Math.max(o.dur + 3, 2), n = s.length, i, cols = [Q.c1, Q.c2, Q.c3], jjk = Q.style == 0;
        var sl = W * Math.max(0, Q.incl) / 100, cw = W / n, xs = []; for (i = 0; i <= n; i++) xs.push(i * cw);
        var bg = v2Solid(c, Q.cSep, "MK Bandes fond", t0, D); bg.moveAfter(v2Lowest(s));
        var out = [];
        for (i = 0; i < n; i++) {
            var L = s[i], xl = i ? xs[i] : -60, xr = i < n - 1 ? xs[i + 1] : W + 60, dir = (i % 2) ? 1 : -1, f0 = i * 3, col = cols[i % 3];
            var poly = [[xl + (i ? sl : 0), -10], [xr + (i < n - 1 ? sl : 0), -10], [xr - (i < n - 1 ? sl : 0), H + 10], [xl - (i ? sl : 0), H + 10]];
            coverRect(c, L, xl - sl, 0, xr - xl + 2 * sl, H);
            if (jjk) {   // la bande devient une pre-compo : teinte de la couleur + pluie de traits verticaux + lueur
                var idx = L.index, pc = c.layers.precompose([idx], uniq(c, "MK Bande " + (i + 1)), true), Lp = c.layer(idx);
                var tn = pc.layers.addSolid([1, 1, 1], "MK Teinte", pc.width, pc.height, pc.pixelAspect); tn.adjustmentLayer = true;
                var te = fx(tn, "ADBE Tint"); setP(te, "ADBE Tint-0001", c4([col[0] * 0.08, col[1] * 0.08, col[2] * 0.1])); setP(te, "ADBE Tint-0002", c4([Math.min(1, col[0] * 0.6 + 0.45), Math.min(1, col[1] * 0.6 + 0.45), Math.min(1, col[2] * 0.6 + 0.45)])); setP(te, "ADBE Tint-0003", 85);
                var bc = fx(tn, "ADBE Brightness & Contrast 2"); setP(bc, "ADBE Brightness & Contrast 2-0002", 25);
                var rn = pc.layers.addSolid([0, 0, 0], "MK Pluie de traits", pc.width, pc.height, pc.pixelAspect); rn.blendingMode = BlendingMode.ADD; rn.moveToBeginning();
                var fn = fx(rn, "ADBE Fractal Noise");
                try { numProp(fn, /^(contrast|contraste)$/i, PropertyValueType.OneD).setValue(420); } catch (e) {}
                try { numProp(fn, /^(brightness|luminosit)/i, PropertyValueType.OneD).setValue(-90); } catch (e) {}
                try { numProp(fn, /uniform|uniforme/i).setValue(0); numProp(fn, /scale width|largeur/i, PropertyValueType.OneD).setValue(6); numProp(fn, /scale height|hauteur/i, PropertyValueType.OneD).setValue(3000); } catch (e) {}
                try { numProp(fn, /offset turbulence|calage/i).expression = '[value[0], value[1]+time*' + Math.round(1600 * u) + ']'; numProp(fn, /^(evolution|.volution)$/i, PropertyValueType.OneD).expression = 'time*180'; } catch (e) {}
                var rt = fx(rn, "ADBE Tint"); setP(rt, "ADBE Tint-0001", c4([0, 0, 0])); setP(rt, "ADBE Tint-0002", c4(col)); setP(rt, "ADBE Tint-0003", 100);
                T(rn).property("ADBE Opacity").setValue(Math.max(0, Math.min(100, Q.pluie)));
                var gw = fx(tn, "ADBE Glo2"); setP(gw, "ADBE Glo2-0002", 55); setP(gw, "ADBE Glo2-0003", Math.round(30 * u)); setP(gw, "ADBE Glo2-0004", 0.7);
                L = Lp; timeRange(L, c, t0, D);
            }
            var m = v2Shape(c, "MK Bande cache " + (i + 1)), gm = grp(m, "cache"); path(gm, poly, true); fill(gm, WH);
            timeRange(m, c, t0, D); setMatte(L, m);
            var p0 = T(L).property("ADBE Position").value, q0 = p0.slice(0); q0[1] += dir * H * 1.1;
            c7Keys(c, T(L).property("ADBE Position"), t0, [[f0, q0], [f0 + 9, p0]], "sk");
            c7Keys(c, T(m).property("ADBE Position"), t0, [[f0, [0, dir * H * 1.05]], [f0 + 9, [0, 0]]], "sk");
            mb(c, L); out.push(L);
        }
        var ln = v2Shape(c, "MK Bandes separations"); ctrl(ln, "slider", "MK Epaisseur", Math.max(0, Q.sep));
        for (i = 1; i < n; i++) { var g = grp(ln, "separation " + i); path(g, [[xs[i] + sl, -20], [xs[i] - sl, H + 20]], false); stroke(g, Q.cSep, Q.sep, null, E("MK Epaisseur")); }
        timeRange(ln, c, t0, D); ln.moveToBeginning();
        return ln;
    }

    // ---- STREAM ET APPELS VIDEO
    function v2CallGrid(c, P, o) {
        // v6.2 : style Discord (d'apres ton PSD) : tu choisis le nombre de participants, leurs noms, webcams ou photos de profil, et qui parle
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, D = Math.max(o.dur + 3, c.duration - t0), s = o.sel || [], i, init = [];
        for (i = 0; i < s.length; i++) init.push({ name: String(s[i].name).replace(/\.[^.]+$/, ""), src: { kind: "layer", layer: s[i], label: "webcam : " + s[i].name } });
        if (!init.length) for (i = 0; i < 4; i++) init.push({ name: "Participant " + (i + 1), src: { kind: "none", label: "-" } });
        var r = vcItemsDialog("Appel video (style Discord)", init, { intro: "Une ligne = un participant. Webcam = calque selectionne ; Image = photo de profil (camera coupee). Selectionne une ligne pour la renommer.",
            empty: "Ajouter un participant", emptyName: "Participant", fields: [["parle", "Qui parle (n°) :", loadStr("v62gridT", "1")]],
            more: [{ k: "cFond", l: "Couleur du fond", t: "color", d: BK }, { k: "cCase", l: "Couleur des cases", t: "color", d: [0.153, 0.184, 0.267] }, { k: "cParle", l: "Couleur de la bordure (parle)", t: "color", d: [0.137, 0.647, 0.353] }, { k: "barre", l: "Barre de boutons en bas", t: "check", d: true }] });
        if (!r) throw "Appel video annule.";
        var rows = r.rows, n = rows.length; if (!n) throw "Appel video : ajoute au moins un participant.";
        saveStr("v62gridT", r.f.parle);
        var talk = parseInt(r.f.parle, 10) || 0, g8 = Math.round(8 * u), m = Math.round(16 * u), barH = Math.round(96 * u), AW = W - 2 * m, AH = H - m - barH, best = null, cc;
        for (cc = 1; cc <= n; cc++) {
            var rr = Math.ceil(n / cc), tw = (AW - (cc - 1) * g8) / cc, th = tw * 9 / 16;
            if (th * rr + (rr - 1) * g8 > AH) { th = (AH - (rr - 1) * g8) / rr; tw = th * 16 / 9; }
            if (!best || tw > best.tw) best = { cc: cc, rr: rr, tw: tw, th: th };
        }
        var tw2 = best.tw, th2 = best.th, k = tw2 / 428, Rr = Math.max(4, Math.round(8 * k)), y0 = m + (AH - (best.rr * th2 + (best.rr - 1) * g8)) / 2;
        var bg = v2Solid(c, r.f.cFond, "MK Appel fond", t0, D);
        var low = null; for (i = 0; i < n; i++) if (rows[i].src.kind == "layer" && (!low || rows[i].src.layer.index > low.index)) low = rows[i].src.layer;
        if (low) bg.moveAfter(low); else bg.moveToEnd();
        var tops = [];
        for (i = 0; i < n; i++) {
            var row = Math.floor(i / best.cc), inRow = Math.min(best.cc, n - row * best.cc), col = i - row * best.cc;
            var x = (W - (inRow * tw2 + (inRow - 1) * g8)) / 2 + col * (tw2 + g8), y = y0 + row * (th2 + g8), cx = x + tw2 / 2, cy = y + th2 / 2, R = rows[i];
            var tile = v2ShapeAt(c, "MK Appel case " + (i + 1) + " fond", [cx, cy]), gt = grp(tile, "case"); rect(gt, [tw2, th2], [0, 0], Rr); fill(gt, r.f.cCase);
            timeRange(tile, c, t0, D); tile.moveBefore(bg);
            if (R.src.kind == "layer") {
                var L = R.src.layer; vcFit(c, L, cx, cy, tw2, th2, true, false);
                var mt = v2ShapeAt(c, "MK Appel case " + (i + 1), [cx, cy]), gm = grp(mt, "case"); rect(gm, [tw2, th2], [0, 0], Rr); fill(gm, WH);
                timeRange(mt, c, t0, D); setMatte(L, mt);
            } else {
                var ad = th2 * 0.34, av = v2ShapeAt(c, "MK Appel avatar " + (i + 1), [cx, cy]), ga = grp(av, "avatar"); ellipse(ga, [ad, ad], [0, 0]);
                fill(ga, [[0.35, 0.4, 0.95], [0.93, 0.27, 0.55], [0.13, 0.65, 0.35], [0.98, 0.65, 0.12], [0.6, 0.35, 0.9]][i % 5]);
                timeRange(av, c, t0, D); av.moveBefore(tile);
                if (R.src.kind == "file") {
                    var pl = c.layers.add(importImg(R.src.file)); pl.name = uniq(c, "MK Appel photo " + (i + 1)); timeRange(pl, c, t0, D);
                    vcFit(c, pl, cx, cy, ad, ad, true, false);
                    var pm = v2ShapeAt(c, "MK Appel rond " + (i + 1), [cx, cy]), gpm = grp(pm, "rond"); ellipse(gpm, [ad, ad], [0, 0]); fill(gpm, WH); timeRange(pm, c, t0, D);
                    pl.moveBefore(av); setMatte(pl, pm);
                } else {
                    var ini = v2Text(c, (trim(R.name) || "?").charAt(0).toUpperCase(), { size: ad * 0.5, fill: WH, name: "MK Appel initiale " + (i + 1), pos: [cx, cy] }); timeRange(ini, c, t0, D); ini.moveBefore(av);
                }
            }
            if (trim(R.name)) {
                var tn = v2Text(c, trim(R.name), { size: Math.max(10, 17 * k), fill: WH, font: pickFont(["SegoeUI-Semibold", "SegoeUI-Bold", "Arial-BoldMT"]), just: ParagraphJustification.LEFT_JUSTIFY, anchor: "left-center", name: "MK Appel nom " + (i + 1), pos: [x + 14 * k, y + th2 - 22 * k] });
                timeRange(tn, c, t0, D);
                var pill = v2Box(c, tn, "MK Appel etiquette " + (i + 1), BK, 10 * k, 6 * k, 6 * k); T(pill).property("ADBE Opacity").setValue(85); timeRange(pill, c, t0, D);
                tops.push(tn);
            }
            var bd = v2ShapeAt(c, "MK Appel parle " + (i + 1), [cx, cy]);
            ctrl(bd, "check", "MK Parle", (i + 1) == talk ? 1 : 0);
            var gbd = grp(bd, "bord vert"); rect(gbd, [tw2 - 3 * k, th2 - 3 * k], [0, 0], Rr); stroke(gbd, r.f.cParle, Math.max(2, 3 * k));
            T(bd).property("ADBE Opacity").expression = E("MK Parle") + '>0?100:0';
            timeRange(bd, c, t0, D); bd.moveToBeginning(); tops.push(bd);
        }
        if (!r.f.barre) return bg;
        var bar = v2ShapeAt(c, "MK Appel boutons", [W / 2, H - barH / 2 - 6 * u]), bs = Math.round(54 * u), icons = ["camera", "micro", "partage", "activites"], gx;
        for (i = 0; i < icons.length; i++) {
            var bx = (i - 2) * (bs + 14 * u), gi = grp(bar, icons[i]);
            if (i == 0) { rect(gi, [bs * 0.36, bs * 0.26], [bx - bs * 0.04, 0], 3 * u); path(gi, [[bx + bs * 0.14, -bs * 0.08], [bx + bs * 0.24, -bs * 0.13], [bx + bs * 0.24, bs * 0.13], [bx + bs * 0.14, bs * 0.08]], true); }
            else if (i == 1) { rect(gi, [bs * 0.16, bs * 0.3], [bx, -bs * 0.05], bs * 0.08); rect(gi, [bs * 0.05, bs * 0.12], [bx, bs * 0.17]); }
            else if (i == 2) { rect(gi, [bs * 0.4, bs * 0.26], [bx, -bs * 0.02], 3 * u); }
            else { for (var dd = -1; dd <= 1; dd++) ellipse(gi, [bs * 0.09, bs * 0.09], [bx + dd * bs * 0.14, 0]); }
            fill(gi, WH);
            gx = grp(bar, "bouton " + (i + 1)); ellipse(gx, [bs, bs], [bx, 0]); fill(gx, [0.17, 0.18, 0.2]);
        }
        var gq = grp(bar, "raccrocher icone"), hx = 2 * (bs + 14 * u) + bs * 0.3; rect(gq, [bs * 0.46, bs * 0.13], [hx, 0], bs * 0.06); fill(gq, WH);
        var gh = grp(bar, "raccrocher"); rect(gh, [bs * 1.6, bs], [hx, 0], bs / 2); fill(gh, [0.93, 0.26, 0.27]);
        timeRange(bar, c, t0, D);
        return bg;
    }
    function v2Speaker(c, P, o) {
        // v6.2 : bordure verte Discord (PSD) collee a la case, sans clignotement ; MK Parle (case a cocher, animable) pour l'allumer
        var s = v2Sel(o, 1, "Selectionne la webcam de la personne qui parle."), u = v2u(c), out = null;
        for (var i = 0; i < s.length; i++) {
            var L = s[i], m = null, rnd = Math.round(8 * u);
            if (L.index > 1) { var up = c.layer(L.index - 1); if (/^MK Appel case/.test(up.name)) m = up; }
            if (m) try { rnd = m.property("ADBE Root Vectors Group").property(1).property("ADBE Vectors Group").property(1).property("ADBE Vector Rect Roundness").value; } catch (e) {}
            var b = c.layers.addShape(); b.name = uniq(c, "MK Parole " + L.name); b.label = 9;
            ctrl(b, "color", "MK Couleur", [0.137, 0.647, 0.353]);
            ctrl(b, "slider", "MK Epaisseur", Math.max(2, Math.round(4 * u)));
            ctrl(b, "check", "MK Parle", 1);
            var g = grp(b, "cadre"), wx = E("MK Epaisseur"), ins = Math.round(2 * u);
            if (m) {
                var rm = m.sourceRectAtTime(c.time, false);
                rect(g, [rm.width - ins * 2, rm.height - ins * 2], [rm.left + rm.width / 2, rm.top + rm.height / 2], rnd);
                T(b).property("ADBE Position").setValue(T(m).property("ADBE Position").value);
            } else {
                var r = L.sourceRectAtTime(c.time, false);
                rect(g, [r.width, r.height], [r.left + r.width / 2, r.top + r.height / 2], rnd);
                b.parent = L;
                T(b).property("ADBE Anchor Point").setValue([0, 0]); T(b).property("ADBE Position").setValue([0, 0]); T(b).property("ADBE Scale").setValue([100, 100]);
                wx += '/Math.max(0.01,parent.transform.scale[0]/100)';
            }
            stroke(g, [0.137, 0.647, 0.353], 4 * u, E("MK Couleur"), wx);
            T(b).property("ADBE Opacity").expression = E("MK Parle") + '>0?100:0';
            timeRange(b, c, o.start, Math.max(o.dur + 2, 3));
            b.moveBefore(m || L);
            out = b;
        }
        return out;
    }
    function v2GiftCard(c, P, o) {
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, D = o.dur + 2;
        var bg = v2Solid(c, [0.4, 0.04, 0.06], "MK Sequence fond", t0, D);
        var rp = fx(bg, "ADBE Ramp");
        setP(rp, "ADBE Ramp-0001", [W / 2, H / 2]); setP(rp, "ADBE Ramp-0002", c4([0.6, 0.08, 0.1])); setP(rp, "ADBE Ramp-0003", [W / 2 + W * 0.6, H / 2]); setP(rp, "ADBE Ramp-0004", c4([0.12, 0.01, 0.03])); setP(rp, "ADBE Ramp-0005", 2);
        var bk = v2ShapeAt(c, "MK Sequence lumieres", [W / 2, H / 2]);
        for (var i = 0; i < 16; i++) {
            var g = grp(bk, "lumiere " + (i + 1)), d = Math.round((40 + Math.random() * 120) * u);
            ellipse(g, [d, d], [(Math.random() - 0.5) * W, (Math.random() - 0.5) * H]);
            fill(g, Math.random() < 0.5 ? [1, 0.8, 0.35] : [1, 0.45, 0.35]);
            GT(g).property("ADBE Vector Group Opacity").setValue(25 + Math.random() * 35);
        }
        var gbz = fx(bk, "ADBE Gaussian Blur 2"); setP(gbz, "ADBE Gaussian Blur 2-0001", Math.round(18 * u));
        T(bk).property("ADBE Position").expression = 'value+[Math.sin(time*0.4)*' + Math.round(30 * u) + ',0]';
        timeRange(bk, c, t0, D);
        var ry = raysBurst(c, [W / 2, H * 0.58], WH, t0 + 0.5, D - 0.5); T(ry).property("ADBE Opacity").setValue(22);
        var gw = Math.round(230 * u), gh = Math.round(170 * u);
        var gift = v2ShapeAt(c, "MK Sequence cadeau", [W / 2, H * 0.62]);
        ctrl(gift, "color", "MK Couleur ruban", [0.85, 0.08, 0.12]);
        var lid = grp(gift, "couvercle");
        var lr = grp(lid, "ruban couvercle"); rect(lr, [gw * 0.16, gh * 0.36], [0, 0]); fill(lr, [0.85, 0.08, 0.12], E("MK Couleur ruban"));
        var lb = grp(lid, "dessus"); rect(lb, [gw * 1.12, gh * 0.36], [0, 0], 6 * u); fill(lb, WH);
        GT(lid).property("ADBE Vector Anchor").setValue([-gw * 0.56, gh * 0.18]);
        GT(lid).property("ADBE Vector Position").setValue([-gw * 0.56, -gh / 2]);
        GT(lid).property("ADBE Vector Rotation").expression = 'var t=time-inPoint-0.5; t<0?0:-35*ease(t,0,0.35,0,1)';
        GT(lid).property("ADBE Vector Position").expression = 'var t=time-inPoint-0.5; value+[0,t<0?0:-' + Math.round(gh * 0.35) + '*ease(t,0,0.35,0,1)]';
        var rb = grp(gift, "ruban boite"); rect(rb, [gw * 0.16, gh], [0, 0]); fill(rb, [0.85, 0.08, 0.12], E("MK Couleur ruban"));
        var bb = grp(gift, "boite"); rect(bb, [gw, gh], [0, 0], 4 * u); fill(bb, WH);
        T(gift).property("ADBE Scale").expression = POP("0");
        shadow(gift, 45, 10 * u, 18);
        timeRange(gift, c, t0, D);
        var tt = v2Text(c, v2L(o, 0, "EXEMPLE").toUpperCase(), { size: 110 * u, stroke: [0.62, 0.05, 0.08], sw: 10 * u, font: pickFont(["Montserrat-BlackItalic", "Poppins-BlackItalic", "Arial-BoldItalicMT", "Arial-BoldMT"]), name: "MK Sequence titre", pos: [W / 2, H * 0.48] });
        T(tt).property("ADBE Scale").expression = POP("0.45");
        shadow(tt, 55, 6 * u, 10);
        timeRange(tt, c, t0, D);
        return tt;
    }
    function v2WordCard(c, P, o) {
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, D = Math.max(1, o.dur);
        var bg = v2Solid(c, [0.12, 0.13, 0.17], "MK Mot fond", t0, D);
        T(bg).property("ADBE Opacity").expression = V2_IO;
        var t = v2Text(c, v2L(o, 0, "EXEMPLE").toUpperCase(), { size: 90 * u, fill: [0.12, 0.13, 0.17], font: pickFont(["BebasNeue-Regular", "Oswald-Bold", "Montserrat-Black", "Arial-BoldMT"]), name: "MK Mot", pos: [W / 2, H / 2] });
        var an = textAnimator(t, "Espacement"); animProp(an, "ADBE Text Tracking Amount", 0, 'ease(time-inPoint,0,0.6,60,0)'); fullSelector(an);
        T(t).property("ADBE Opacity").expression = 'Math.min(linear(time-inPoint,0.12,0.3,0,100),linear(outPoint-time,0,0.15,0,100))';
        timeRange(t, c, t0, D);
        var b = v2Box(c, t, "MK Mot etiquette", [0.96, 0.96, 0.96], 30 * u, 20 * u, 4 * u);
        T(b).property("ADBE Scale").expression = 'var t=time-inPoint, o=outPoint-time; var k=Math.min(ease(t,0,0.25,0,1),ease(o,0,0.2,0,1)); [100,100*k]';
        timeRange(b, c, t0, D);
        return t;
    }
    function v2SubAlert(c, P, o) {
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, D = o.dur + 2.5;
        var ch = Math.round(150 * u), pos = [W / 2, Math.round(140 * u)];
        // largeur de la carte calculee sur le texte (un long pseudo ne deborde plus)
        var t1 = v2Text(c, v2L(o, 0, "exemple") + " vient de s'abonner !", { size: 40 * u, just: ParagraphJustification.LEFT_JUSTIFY, anchor: "left-center", name: "MK Alerte texte", pos: [0, 0] });
        var t2 = v2Text(c, v2L(o, 1, "EXEMPLE"), { size: 34 * u, fill: P.acc, just: ParagraphJustification.LEFT_JUSTIFY, anchor: "left-center", name: "MK Alerte merci", pos: [0, 0] });
        var tw = Math.max(t1.sourceRectAtTime(c.time, false).width, t2.sourceRectAtTime(c.time, false).width);
        var cw = Math.round(Math.min(W - 40 * u, Math.max(720 * u, ch + 10 * u + tw + 56 * u)));
        var drop = 'var t=time-inPoint, o=outPoint-time; var y=-' + Math.round(H * 0.35) + '*(1-ease(t,0,0.35,0,1))-' + Math.round(H * 0.35) + '*(1-ease(o,0,0.3,0,1)); var b=t>0.35?-Math.abs(Math.sin((t-0.35)*9))*' + Math.round(12 * u) + '*Math.exp(-5*(t-0.35)):0; value+[0,y+b]';
        var card = v2ShapeAt(c, "MK Alerte", pos);
        ctrl(card, "color", "MK Couleur", P.acc);
        var ix = -cw / 2 + ch / 2;
        var gi = grp(card, "icone"); path(gi, v2Star(ix, 0, ch * 0.24, ch * 0.1, 5), true); fill(gi, WH);
        var gc = grp(card, "rond"); ellipse(gc, [ch * 0.72, ch * 0.72], [ix, 0]); fill(gc, P.acc, E("MK Couleur"));
        var gb = grp(card, "carte"); rect(gb, [cw, ch], [0, 0], 22 * u); stroke(gb, P.acc, 4 * u, E("MK Couleur")); fill(gb, [0.08, 0.08, 0.11]);
        T(card).property("ADBE Position").expression = drop;
        shadow(card, 50, 8 * u, 16);
        timeRange(card, c, t0, D);
        var tx = pos[0] - cw / 2 + ch + 10 * u;
        T(t1).property("ADBE Position").setValue([tx, pos[1] - 22 * u]); T(t2).property("ADBE Position").setValue([tx, pos[1] + 28 * u]);
        t1.moveBefore(card); t2.moveBefore(card);
        var ts = [t1, t2];
        for (var i = 0; i < 2; i++) { T(ts[i]).property("ADBE Position").expression = drop; timeRange(ts[i], c, t0, D); }
        return card;
    }
    function v2Recap(c, P, o) {
        // v6.2 : fenetre : autant d'objets que tu veux (image + nom), titre facon reference puis la rangee d'objets
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, s = o.sel || [], caps = o.L || [], i, init = [];
        for (i = 0; i < s.length; i++) init.push({ name: caps[i] ? trim(caps[i]) : String(s[i].name).replace(/\.[^.]+$/, ""), src: { kind: "layer", layer: s[i], label: "calque : " + s[i].name } });
        var r = vcItemsDialog("Recapitulatif", init, { intro: "Ajoute autant d'objets que tu veux : une image + un nom chacun. Selectionne une ligne pour la renommer ou changer son image.",
            empty: "Ajouter un nom sans image", fields: [["titre", "Titre :", loadStr("v62recT", "POUR RESUME :")], ["phrase", "Phrase :", loadStr("v62recP", "")]],
            more: [{ k: "cTitre", l: "Couleur du titre", t: "color", d: WH }, { k: "cLeg", l: "Couleur des legendes", t: "color", d: WH }, { k: "fond", l: "Fond", t: "select", o: ["Noir", "Transparent (ta video derriere)"], d: 0 }, { k: "per", l: "Objets par rangee (0 = auto)", t: "num", d: 0 }] });
        if (!r) throw "Recapitulatif annule.";
        var rows = r.rows, n = rows.length; if (!n) throw "Recapitulatif : ajoute au moins un objet.";
        saveStr("v62recT", r.f.titre); saveStr("v62recP", r.f.phrase);
        var fI = pickFont(["Montserrat-BlackItalic", "Poppins-BlackItalic", "Arial-BoldItalicMT", "Arial-BoldMT"]), hasT = trim(r.f.titre) || trim(r.f.phrase), ti = hasT ? 1.8 : 0.2;
        var D = Math.max(o.dur + 3, ti + 1.5 + n * 0.15);
        var bg = v2Solid(c, [0.02, 0.02, 0.03], "MK Recap fond", t0, D); if (r.f.fond == 1) bg.enabled = false;
        T(bg).property("ADBE Opacity").expression = V2_IO;
        var low = null; for (i = 0; i < n; i++) if (rows[i].src.kind == "layer" && (!low || rows[i].src.layer.index > low.index)) low = rows[i].src.layer;
        if (low) bg.moveAfter(low);
        if (hasT) {
            var tl = [];
            if (trim(r.f.titre)) tl.push(v2Text(c, trim(r.f.titre).toUpperCase(), { size: 46 * u, font: fI, fill: r.f.cTitre, name: "MK Recap titre", pos: [W / 2, H * 0.44] }));
            if (trim(r.f.phrase)) tl.push(v2Text(c, trim(r.f.phrase).toUpperCase(), { size: 78 * u, font: fI, fill: r.f.cTitre, name: "MK Recap phrase", pos: [W / 2, H * (trim(r.f.titre) ? 0.53 : 0.48)] }));
            for (i = 0; i < tl.length; i++) { T(tl[i]).property("ADBE Scale").expression = POP(String(0.1 + i * 0.12)); timeRange(tl[i], c, t0, ti); }
        }
        var per = W >= H ? Math.min(n, 6) : Math.min(n, 3); per = Math.ceil(n / Math.ceil(n / per)); if (r.f.per >= 1) per = Math.min(n, Math.round(r.f.per));
        var nr = Math.ceil(n / per), capS = Math.max(16, 22 * u), box = Math.min(W * 0.84 / per - 24 * u, (H * 0.7) / nr - capS * 2.6), stepY = box + capS * 2.6, yTop = H / 2 - (nr * stepY) / 2 + box / 2;
        for (i = 0; i < n; i++) {
            var rw = Math.floor(i / per), inRow = Math.min(per, n - rw * per), cl = i - rw * per, stepX = W * 0.84 / per;
            var cx = W / 2 + (cl - (inRow - 1) / 2) * stepX, cy = yTop + rw * stepY, R = rows[i], ts = t0 + ti + i * 0.15, L = null;
            if (R.src.kind == "file") { L = c.layers.add(importImg(R.src.file)); L.name = uniq(c, "MK Recap objet " + (i + 1)); }
            else if (R.src.kind == "layer") L = R.src.layer;
            if (L) {
                vcFit(c, L, cx, cy, box, box, false, false);
                try { T(L).property("ADBE Scale").expression = 'var t=time-' + ts.toFixed(3) + '; var x=Math.min(1,t/0.18)-1; var f=t<0?0:1+2.3*x*x*x+1.3*x*x; var o=' + (t0 + D).toFixed(3) + '-time; if(o<0.15)f*=Math.max(0,o/0.15); value*f'; } catch (e) {}
                if (R.src.kind == "file") { timeRange(L, c, t0, D); L.moveBefore(bg); }
            } else {
                var ini = v2Text(c, (trim(R.name) || "?").charAt(0).toUpperCase(), { size: box * 0.62, fill: P.acc, stroke: BK, sw: 6 * u, name: "MK Recap icone " + (i + 1), pos: [cx, cy] });
                T(ini).property("ADBE Scale").expression = POP(String(ti + i * 0.15)); timeRange(ini, c, t0, D);
            }
            if (trim(R.name)) {
                var tc = v2Text(c, trim(R.name).toUpperCase(), { size: capS, font: fI, fill: r.f.cLeg, name: "MK Recap legende " + (i + 1), pos: [cx, cy + box / 2 + capS * 1.2] });
                T(tc).property("ADBE Scale").expression = POP(String(ti + i * 0.15 + 0.05));
                timeRange(tc, c, t0, D);
            }
        }
        return bg;
    }
    function v2SideCredits(c, P, o) {
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, D = o.dur + 4;
        var L = (o.L && o.L.length) ? o.L : ["MONTAGE :", "@toi"];
        var pw = Math.round(W * 0.3), panel = v2ShapeAt(c, "MK Generique panneau", [W - pw / 2, H / 2]);
        var g = grp(panel, "fond"); rect(g, [pw, H + 4], [0, 0]); fill(g, BK); GT(g).property("ADBE Vector Group Opacity").setValue(55);
        T(panel).property("ADBE Position").expression = 'value+[' + pw + '*(1-ease(time-inPoint,0,0.4,0,1)),0]';
        timeRange(panel, c, t0, D);
        var y = H * 0.16, first = null;
        for (var i = 0; i < L.length && i < 16; i++) {
            var line = trim(L[i]), head = /:\s*$/.test(line);
            if (head && i > 0) y += 26 * u;
            var dl = (0.35 + i * 0.12).toFixed(2);
            var t = v2Text(c, head ? line.toUpperCase() : line, { size: (head ? 42 : 34) * u, fill: head ? WH : [0.85, 0.85, 0.9], just: ParagraphJustification.RIGHT_JUSTIFY, anchor: "right-center", name: "MK Generique " + (i + 1), pos: [W - 40 * u, y] });
            T(t).property("ADBE Opacity").expression = 'Math.min(linear(time-inPoint,' + dl + ',' + dl + '+0.25,0,100),linear(outPoint-time,0,0.3,0,100))';
            T(t).property("ADBE Position").expression = 'value+[' + Math.round(40 * u) + '*(1-ease(time-inPoint,' + dl + ',' + dl + '+0.3,0,1)),0]';
            timeRange(t, c, t0, D);
            y += (head ? 52 : 44) * u;
            if (!first) first = t;
        }
        return panel;
    }

    // ---- REACTIONS
    function v2Reaction(c, P, o) {
        var s = v2Sel(o, 1, "Selectionne ton personnage (PNG detoure)."), L = s[0], u = v2u(c), W = c.width, H = c.height, t0 = o.start, D = o.dur + 2;
        var p = T(L).property("ADBE Position"), pos = p.valueAtTime(t0, false);
        if (p.expression && p.expressionEnabled && !confirmExpr(p, "La position de " + L.name)) return null;
        p.expression = 'var t=time-' + t0.toFixed(3) + ', o=' + (t0 + D).toFixed(3) + '-time; var q=Math.max(1-ease(t,0,0.4,0,1),1-ease(o,0,0.35,0,1)); var b=(t>0.4&&o>0.35)?-Math.abs(Math.sin((t-0.4)*8))*' + Math.round(14 * u) + '*Math.exp(-4*(t-0.4)):0; value+[' + Math.round(W * 0.25) + '*q,' + Math.round(H * 0.6) + '*q+b]';
        var txt = v2L(o, 0, "");
        if (txt) {
            var bp = v2Clamp([pos[0] - W * 0.12, pos[1] - H * 0.3], c, W * 0.14);
            var t = v2Text(c, wrapText(txt, 20), { size: 36 * u, fill: BK, name: "MK Reaction bulle texte", pos: bp });
            var b = v2Box(c, t, "MK Reaction bulle", WH, 26 * u, 18 * u, 22 * u);
            var tq = grp(b, "pointe"); path(tq, [[-10 * u, 20 * u], [20 * u, 20 * u], [40 * u, 70 * u]], true); fill(tq, WH);
            var ls = [t, b];
            for (var i = 0; i < 2; i++) { T(ls[i]).property("ADBE Scale").expression = POP("0"); T(ls[i]).property("ADBE Opacity").expression = FADE_OUT; timeRange(ls[i], c, t0 + 0.45, Math.max(0.6, D - 0.8)); }
            shadow(b, 40, 6 * u, 12);
        }
        return L;
    }
    function v2Shades(c, P, o) {
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, D = o.dur + 2.5, pos = selPos(c), px = Math.round(14 * u);
        var l = v2ShapeAt(c, "MK Lunettes", pos);
        ctrl(l, "slider", "MK Taille %", 100);
        var G = ["1111111111111111", "0121111001211110", "0112111001121110", "0011110000111100"];
        var gw = grp(l, "reflets"), gk = grp(l, "verres");
        for (var y = 0; y < G.length; y++) {
            var row = G[y], x = 0;
            while (x < row.length) {
                var ch = row.charAt(x), x2 = x;
                while (x2 < row.length && row.charAt(x2) == ch) x2++;
                if (ch != "0") rect(ch == "2" ? gw : gk, [(x2 - x) * px, px], [((x + x2) / 2 - row.length / 2) * px, (y - G.length / 2 + 0.5) * px]);
                x = x2;
            }
        }
        fill(gw, WH); fill(gk, BK);
        T(l).property("ADBE Position").expression = 'var t=time-inPoint; value+[0,-' + Math.round(H * 0.8) + '*(1-ease(t,0,0.8,0,1))]';
        T(l).property("ADBE Scale").expression = 'var s=' + E("MK Taille %") + '; [s,s]';
        timeRange(l, c, t0, D);
        var bars = v2Shape(c, "MK Lunettes bandes");
        for (var b = 0; b < 2; b++) {
            var gb = grp(bars, b ? "bas" : "haut"); rect(gb, [W + 20, H * 0.12], [W / 2, b ? H + H * 0.06 : -H * 0.06]); fill(gb, BK);
            GT(gb).property("ADBE Vector Position").expression = 'var k=Math.min(ease(time-inPoint,0.8,1.1,0,1),ease(outPoint-time,0,0.3,0,1)); [0,' + (b ? '-' : '') + (H * 0.12).toFixed(0) + '*k]';
        }
        timeRange(bars, c, t0, D);
        return l;
    }

    // ---- RACONTER UNE HISTOIRE
    function v2MapRoute(c, P, o) {
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, D = o.dur + 4;
        var s = o.sel || [], labs = o.L || [], pts = [], i;
        for (i = 0; i < s.length && pts.length < 6; i++) if (!s[i].parent) { try { var p = T(s[i]).property("ADBE Position").valueAtTime(t0, false); pts.push([p[0], p[1]]); } catch (e) {} }
        if (pts.length < 2) {
            pts = []; var n0 = Math.max(2, Math.min(5, labs.length || 2));
            for (i = 0; i < n0; i++) pts.push([W * (0.25 + 0.5 * i / (n0 - 1)), H * (0.72 - 0.42 * i / (n0 - 1))]);
        }
        var n = pts.length, inT = [], outT = [];
        for (i = 0; i < n; i++) {
            var a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], tx = (b[0] - a[0]) * 0.22, ty = (b[1] - a[1]) * 0.22;
            inT.push([-tx, -ty]); outT.push([tx, ty]);
        }
        var l = v2Shape(c, "MK Trajet");
        ctrl(l, "color", "MK Couleur", [0.92, 0.15, 0.15]);
        ctrl(l, "slider", "MK Epaisseur", Math.round(8 * u));
        var g = grp(l, "trajet"), travel = Math.max(0.8, (n - 1) * 0.7);
        pathT(g, pts, inT, outT, false);
        drawOn2(g, '0.5', String(travel));
        var st = stroke(g, [0.92, 0.15, 0.15], 8 * u, E("MK Couleur"), E("MK Epaisseur"));
        try { var ds = st.property("ADBE Vector Stroke Dashes"); ds.addProperty("ADBE Vector Stroke Dash 1").setValue(Math.round(22 * u)); ds.addProperty("ADBE Vector Stroke Gap 1").setValue(Math.round(16 * u)); } catch (e) {}
        roundCap(st);
        timeRange(l, c, t0, D);
        for (i = 0; i < n; i++) {
            var ti = t0 + (i ? 0.5 + travel * i / (n - 1) : 0.1);
            V2_FORCEPOS = pts[i];
            try { locationPin(c, labs[i] ? trim(labs[i]) : "", P.acc, ti, Math.max(0.5, t0 + D - ti)); } finally { V2_FORCEPOS = null; }
        }
        return l;
    }
    function v2Chalk(c, P, o) {
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, D = o.dur + 2;
        var txt = (o.L && o.L.length) ? o.L.join("\r") : "U0 = ?", pos = selPos(c);
        var col = [0.95, 0.95, 0.92];
        var t = v2Text(c, txt, { size: 70 * u, fill: col, font: pickFont(["SegoePrint-Bold", "SegoePrint", "ComicSansMS-Bold", "Arial-BoldMT"]), name: "MK Craie", pos: pos });
        var r = t.sourceRectAtTime(c.time, false), nch = String(txt).length;
        v2Reveal(t, 0, 14);   // s'ecrit sans que le texte glisse
        T(t).property("ADBE Opacity").setValue(92);
        // grain de craie : bords irreguliers + matiere granuleuse
        var chalkTex = function (L) {
            try { var td = fx(L, "ADBE Turbulent Displace"); setP(td, "ADBE Turbulent Displace-0002", 35); setP(td, "ADBE Turbulent Displace-0003", Math.max(1, 2 * u)); } catch (e) {}
            try { var nz = fx(L, "ADBE Noise"); setP(nz, "ADBE Noise-0001", 35); setP(nz, "ADBE Noise-0002", 0); } catch (e) {}   // bruit gris (pas de couleurs)
        };
        chalkTex(t);
        timeRange(t, c, t0, D);
        var ul = v2Shape(c, "MK Craie trait"), g = grp(ul, "trait"), y = pos[1] + r.height / 2 + 24 * u;
        path(g, [[pos[0] - r.width / 2, y], [pos[0], y + 6 * u], [pos[0] + r.width / 2, y - 4 * u]], false);
        drawOn2(g, (nch / 14).toFixed(2), '0.5');
        roundCap(stroke(g, col, 7 * u));
        T(ul).property("ADBE Opacity").setValue(88);
        chalkTex(ul);
        timeRange(ul, c, t0, D);
        return t;
    }
    function v2SocialPost(c, P, o) {
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, D = o.dur + 3.5;
        var name = v2L(o, 0, "exemple").replace(/\s+/g, ""), body = v2L(o, 1, ""), likes = parseInt(v2L(o, 2, "4609").replace(/\D/g, ""), 10) || 4609;
        var cw = Math.round(640 * u), ch = Math.round(body ? 420 : 360) * u, pos = [W / 2, H / 2];
        var card = v2ShapeAt(c, "MK Profil", pos);
        ctrl(card, "slider", "MK Abonnes", 0); ctrl(card, "color", "MK Couleur", P.acc);
        var lk = card.property("ADBE Effect Parade").property("MK Abonnes").property("ADBE Slider Control-0001");
        lk.setValueAtTime(t0 + 0.9, 0); lk.setValueAtTime(t0 + Math.max(1.8, D - 0.8), likes); ease(lk, 70);
        var ay = -ch / 2 + 120 * u, R = 92 * u;
        var gr = grp(card, "halo"); ellipse(gr, [R * 2.5, R * 2.5], [0, ay]); fill(gr, P.acc, E("MK Couleur")); GT(gr).property("ADBE Vector Group Opacity").setValue(22);
        var ga = grp(card, "avatar"); ellipse(ga, [R * 2, R * 2], [0, ay]); fill(ga, P.acc, E("MK Couleur"));
        var gb = grp(card, "carte"); rect(gb, [cw, ch], [0, 0], 26 * u); stroke(gb, [0.22, 0.22, 0.26], 2 * u); fill(gb, [0.09, 0.1, 0.11]);
        var tn = v2Text(c, "u/" + name, { size: 44 * u, fill: WH, font: pickFont(["Consolas", "Arial-BoldMT"]), name: "MK Profil pseudo", pos: [pos[0], pos[1] + ay + R + 50 * u] });
        tn.property("ADBE Text Properties").property("ADBE Text Document").expression = 'var s=value+"", t=time-inPoint-0.4; var n=Math.max(0,Math.floor(t*12)); s.substr(0,n)+((Math.floor(time*2.5)%2&&n<=s.length+8)?"|":" ")';
        var tl = v2Text(c, "0 abonnes", { size: 30 * u, fill: [0.6, 0.62, 0.66], name: "MK Profil abonnes", pos: [pos[0], pos[1] + ay + R + 104 * u] });
        tl.property("ADBE Text Properties").property("ADBE Text Document").expression = 'var n=Math.round(' + LREF(card) + '.effect("MK Abonnes")(1)); (n>=1000?(Math.floor(n/100)/10+" k"):""+n)+" abonnes"';
        var ts = [tn, tl];
        if (body) ts.push(v2Text(c, wrapText(body, 30), { size: 32 * u, fill: [0.85, 0.86, 0.9], name: "MK Profil texte", pos: [pos[0], pos[1] + ch / 2 - 70 * u] }));
        for (var i = 0; i < ts.length; i++) { ts[i].parent = card; timeRange(ts[i], c, t0, D); }
        T(card).property("ADBE Scale").expression = POP("0");
        T(card).property("ADBE Opacity").expression = FADE_OUT;
        shadow(card, 50, 10 * u, 24);
        timeRange(card, c, t0, D);
        return card;
    }
    function v2Stats(c, P, o) {
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, D = o.dur + 3, rows = [], i;
        var L = o.L || [];
        for (i = 1; i < L.length && rows.length < 6; i++) { var m = String(L[i]).match(/^(.*?)[\s:]*(\d+(?:[.,]\d+)?)\s*%?\s*$/); if (m) rows.push([trim(m[1]) || ("Ligne " + i), parseFloat(m[2].replace(",", "."))]); }
        if (!rows.length) rows = [["Non abonnes", 72], ["Abonnes", 28]];
        var pw = Math.round(820 * u), ph = Math.round(130 * u + rows.length * 95 * u), pos = [W / 2, H / 2], x0 = pos[0] - pw / 2, y0 = pos[1] - ph / 2;
        var panel = v2ShapeAt(c, "MK Statistiques", pos);
        ctrl(panel, "color", "MK Couleur", P.acc);
        var bw = pw - 88 * u, bh = 18 * u, texts = [];
        for (i = 0; i < rows.length; i++) {
            var nm = "MK Barre " + (i + 1), by = -ph / 2 + 150 * u + i * 95 * u;
            ctrl(panel, "slider", nm, 0);
            var sl = panel.property("ADBE Effect Parade").property(nm).property("ADBE Slider Control-0001");
            sl.setValueAtTime(t0 + 0.4 + i * 0.2, 0); sl.setValueAtTime(t0 + 1.2 + i * 0.2, Math.max(0, Math.min(100, rows[i][1]))); ease(sl, 80);
            var WX = 'var p=Math.max(0,Math.min(100,' + E(nm) + '))/100; var w=Math.max(0.01,' + bw + '*p);';
            var gf = grp(panel, "barre " + (i + 1)), rf = rect(gf, [bw, bh], [0, 0], bh / 2);
            rf.property("ADBE Vector Rect Size").expression = WX + '[w,' + bh + ']';
            rf.property("ADBE Vector Rect Position").expression = WX + '[' + (-bw / 2) + '+w/2,' + by + ']';
            fill(gf, P.acc, E("MK Couleur"));
            var gt = grp(panel, "piste " + (i + 1)); rect(gt, [bw, bh], [0, by], bh / 2); fill(gt, [0.25, 0.25, 0.3]);
            texts.push(v2Text(c, rows[i][0], { size: 30 * u, fill: [0.88, 0.88, 0.92], just: ParagraphJustification.LEFT_JUSTIFY, anchor: "left-center", name: "MK Stat libelle " + (i + 1), pos: [x0 + 44 * u, pos[1] + by - 34 * u] }));
            var tp = v2Text(c, "0 %", { size: 30 * u, just: ParagraphJustification.RIGHT_JUSTIFY, anchor: "right-center", name: "MK Stat valeur " + (i + 1), pos: [x0 + pw - 44 * u, pos[1] + by - 34 * u] });
            tp.property("ADBE Text Properties").property("ADBE Text Document").expression = 'Math.round(' + LREF(panel) + '.effect("' + nm + '")(1))+" %"';
            texts.push(tp);
        }
        var gp = grp(panel, "panneau"); rect(gp, [pw, ph], [0, 0], 22 * u); fill(gp, [0.1, 0.1, 0.13]);
        texts.push(v2Text(c, v2L(o, 0, "EXEMPLE").toUpperCase(), { size: 40 * u, just: ParagraphJustification.LEFT_JUSTIFY, anchor: "left-center", name: "MK Stat titre", pos: [x0 + 44 * u, y0 + 60 * u] }));
        for (i = 0; i < texts.length; i++) { texts[i].parent = panel; timeRange(texts[i], c, t0, D); }
        T(panel).property("ADBE Scale").expression = POP("0");
        T(panel).property("ADBE Opacity").expression = FADE_OUT;
        shadow(panel, 45, 10 * u, 20);
        timeRange(panel, c, t0, D);
        return panel;
    }
    function v2SpoilBadge(c, P, o) {
        // v6.2 : triangle rouge a l'exterieur, blanc a l'interieur, ! rouge
        var u = v2u(c), t0 = o.start, D = o.dur + 2, R = 80 * u, RED = [0.9, 0.08, 0.1];
        var QA = vcAsk("spoil", "Badge d'avertissement", [{ k: "anim", l: "Animation", t: "select", o: ["Pop seulement", "Pop + balancement"], d: 1 }]);
        var b0 = selPos(c), pos = v2Clamp([b0[0], b0[1]], c, 220 * u);
        var l = v2ShapeAt(c, "MK Avertissement", pos);
        ctrl(l, "color", "MK Couleur", RED);
        var gx = grp(l, "point"); rect(gx, [R * 0.2, R * 0.62], [0, -R * 0.06], R * 0.08); ellipse(gx, [R * 0.23, R * 0.23], [0, R * 0.5]); fill(gx, RED, E("MK Couleur"));
        var gt = grp(l, "triangle"); path(gt, [[0, -R], [R * 1.12, R * 0.8], [-R * 1.12, R * 0.8]], true);
        var sk = stroke(gt, RED, 24 * u, E("MK Couleur")); try { sk.property("ADBE Vector Stroke Line Join").setValue(2); } catch (e) {}
        fill(gt, WH);
        var t = v2Text(c, v2L(o, 0, "EXEMPLE").toUpperCase().replace(" DE ", "\rDE "), { size: 58 * u, fill: RED, stroke: WH, sw: 9 * u, name: "MK Avertissement texte", pos: [pos[0], pos[1] + R * 1.8] });
        t.parent = l;
        T(l).property("ADBE Scale").expression = POP("0");
        if (QA.anim == 1) T(l).property("ADBE Rotate Z").expression = 'var t=time-inPoint; 10*Math.exp(-2*t)*Math.sin(t*9)+2*Math.sin(time*3)';
        T(l).property("ADBE Opacity").expression = FADE_OUT;
        T(t).property("ADBE Opacity").expression = FADE_OUT;
        shadow(l, 55, 6 * u, 10); shadow(t, 55, 6 * u, 10);
        timeRange(l, c, t0, D); timeRange(t, c, t0, D);
        return l;
    }
    function v2ArrowLabel(c, P, o) {
        // v6.2 : vraie fleche dessinee a la main (trait effile qui tremble un peu, pointe ouverte), blanche a lueur bleue comme la reference
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, D = o.dur + 2;
        var tg = selPos(c), side = tg[0] < W * 0.4 ? 1 : -1, blue = [0.15, 0.45, 1];
        var lp = v2Clamp([tg[0] + side * W * 0.24, tg[1] - H * 0.28], c, 230 * u);
        var txt = v2L(o, 0, "EXEMPLE").toUpperCase();
        if (txt.length > 8 && txt.indexOf(" ") > 0) txt = txt.replace(" ", "\r");
        var t = v2Text(c, txt, { size: 88 * u, fill: WH, font: pickFont(["Montserrat-Black", "Arial-Black", "Impact"]), name: "MK Etiquette fleche texte", pos: lp });
        var r = t.sourceRectAtTime(c.time, false);
        var sp = [lp[0] - side * 0.1 * r.width, lp[1] + r.height / 2 + 22 * u], dx = tg[0] - sp[0], dy = tg[1] - sp[1], dd = Math.max(1, Math.sqrt(dx * dx + dy * dy));
        var ep = [tg[0] - dx / dd * 70 * u, tg[1] - dy / dd * 70 * u], vx = ep[0] - sp[0], vy = ep[1] - sp[1], px = -vy * side, py = vx * side;
        if (py > 0) { px = -px; py = -py; }   // la courbe se bombe vers le haut
        var b1 = [sp[0] + vx * 0.15 + px * 0.35, sp[1] + vy * 0.15 + py * 0.35], b2 = [ep[0] - vx * 0.25 + px * 0.25, ep[1] - vy * 0.25 + py * 0.25];
        var hx = ep[0] - b2[0], hy = ep[1] - b2[1], hl = Math.max(1, Math.sqrt(hx * hx + hy * hy)); hx /= hl; hy /= hl;
        var k = 50 * u, arm = function (a) { return [ep[0] - (hx * Math.cos(a) - hy * Math.sin(a)) * k, ep[1] - (hx * Math.sin(a) + hy * Math.cos(a)) * k]; };
        var a = v2Shape(c, "MK Etiquette fleche");
        ctrl(a, "color", "MK Couleur", WH);
        var gh = grp(a, "pointe"); path(gh, [arm(0.5), ep, arm(-0.5)], false);
        drawOn2(gh, '0.62', '0.12');
        var sh = stroke(gh, WH, 13 * u, E("MK Couleur")); roundCap(sh); try { sh.property("ADBE Vector Stroke Line Join").setValue(2); } catch (e) {}
        var g = grp(a, "trait"); pathT(g, [sp, ep], [[0, 0], [b2[0] - ep[0], b2[1] - ep[1]]], [[b1[0] - sp[0], b1[1] - sp[1]], [0, 0]], false);
        try { var rg = C(g).addProperty("ADBE Vector Filter - Roughen"); rg.property("ADBE Vector Roughen Size").setValue(1.5 * u); rg.property("ADBE Vector Roughen Detail").setValue(3); } catch (e) {}
        drawOn2(g, '0.25', '0.37');
        taper(roundCap(stroke(g, WH, 14 * u, E("MK Couleur"))), 55, 0);
        var ls = [t, a];
        for (var i = 0; i < 2; i++) {
            shadow(ls[i], 100, 0, Math.round(24 * u), blue); shadow(ls[i], 90, 0, Math.round(8 * u), blue);
            T(ls[i]).property("ADBE Opacity").expression = FADE_OUT; timeRange(ls[i], c, t0, D);
        }
        T(t).property("ADBE Scale").expression = POP("0");
        return t;
    }

    // ---- FINITIONS
    function v2TitleBehind(c, P, o) {
        var s = v2Sel(o, 1, "Selectionne le calque du personnage : le titre se place juste en dessous."), u = v2u(c), W = c.width, H = c.height;
        var t = v2Text(c, v2L(o, 0, "EXEMPLE").toUpperCase(), { size: 300 * u, fill: P.acc, name: "MK Titre derriere", pos: [W / 2, H * 0.45] });
        var an = textAnimator(t, "Espacement"); animProp(an, "ADBE Text Tracking Amount", 0, 'ease(time-inPoint,0,0.8,200,40)'); fullSelector(an);
        T(t).property("ADBE Opacity").expression = 'Math.min(linear(time-inPoint,0,0.4,0,90),linear(outPoint-time,0,0.3,0,90))';
        T(t).property("ADBE Scale").expression = 'var t=time-inPoint, r=sourceRectAtTime(time,false), k=Math.min(1,' + Math.round(W * 0.9) + '/Math.max(1,r.width)); value*k*(1+0.06*t/Math.max(1,outPoint-inPoint))';
        t.moveAfter(s[0]);
        timeRange(t, c, o.start, o.dur + 2.5);
        return t;
    }
    function v2Glint(c, P, o) {
        // v6.2 : vraie etoile a 4 branches (bords creuses), bien plus lumineuse
        var u = v2u(c), R = 95 * u, k = 0.82, l = v2ShapeAt(c, "MK Eclat", selPos(c));
        ctrl(l, "color", "MK Couleur", WH); ctrl(l, "slider", "MK Taille %", 100);
        var dirs = [[0, -1], [1, 0], [0, 1], [-1, 0]], v = [], tg = [], i;
        for (i = 0; i < 4; i++) { v.push([dirs[i][0] * R, dirs[i][1] * R]); tg.push([-dirs[i][0] * R * k, -dirs[i][1] * R * k]); }
        var g1 = grp(l, "etoile"); pathT(g1, v, tg, tg, true); fill(g1, WH, E("MK Couleur"));
        var g2 = grp(l, "coeur"); ellipse(g2, [R * 0.34, R * 0.34], [0, 0]); fill(g2, WH, E("MK Couleur")); GT(g2).property("ADBE Vector Group Opacity").setValue(85);
        T(l).property("ADBE Scale").expression = 'var t=(time-inPoint)/Math.max(0.1,outPoint-inPoint), s=' + E("MK Taille %") + '*Math.pow(Math.sin(Math.min(1,Math.max(0,t))*Math.PI),0.6); [s,s]';
        T(l).property("ADBE Rotate Z").expression = '(time-inPoint)*35';
        l.blendingMode = BlendingMode.ADD;
        var gw = fx(l, "ADBE Glo2"); setP(gw, "ADBE Glo2-0002", 10); setP(gw, "ADBE Glo2-0003", Math.round(30 * u)); setP(gw, "ADBE Glo2-0004", 2.5);
        var gw2 = fx(l, "ADBE Glo2"); setP(gw2, "ADBE Glo2-0002", 10); setP(gw2, "ADBE Glo2-0003", Math.round(110 * u)); setP(gw2, "ADBE Glo2-0004", 1.3);
        timeRange(l, c, o.start, Math.max(0.8, o.dur * 0.5));
        return l;
    }
    function v2Smoke(c, P, o) {
        // v6.2 : pouf facon Minecraft : blocs de pixels gris qui s'ecartent, montent et retrecissent par paliers (12 i/s)
        var u = v2u(c), l = v2ShapeAt(c, "MK Fumee", selPos(c)), px = Math.max(3, Math.round(9 * u)), i;
        ctrl(l, "color", "MK Couleur", WH); ctrl(l, "slider", "MK Taille %", 100);
        for (i = 0; i < 18; i++) {
            var g = grp(l, "bloc " + (i + 1)), sz = px * (3 + Math.floor(Math.random() * 4)), sh = [1, 0.86, 0.74, 0.92][i % 4];
            var gl = grp(g, "clair"); rect(gl, [sz / 2, sz / 2], [-sz / 4, -sz / 4]); fill(gl, WH, E("MK Couleur"));
            GT(gl).property("ADBE Vector Group Opacity").setValue(60);
            var gm = grp(g, "bloc"); rect(gm, [sz, sz], [0, 0]); fill(gm, [sh, sh, sh], 'var c=' + E("MK Couleur") + '; [c[0]*' + sh.toFixed(2) + ',c[1]*' + sh.toFixed(2) + ',c[2]*' + sh.toFixed(2) + ',1]');
            var a = Math.random() * 2 * Math.PI, rr = (50 + Math.random() * 110) * u, dl = (Math.random() * 0.1).toFixed(2), life = (0.45 + Math.random() * 0.45).toFixed(2), rise = Math.round((40 + Math.random() * 60) * u);
            GT(g).property("ADBE Vector Position").expression = 'posterizeTime(12); var t=Math.max(0,time-inPoint-' + dl + '); var k=1-Math.exp(-6*t); var p=[' + (Math.cos(a) * rr).toFixed(1) + '*k,' + (Math.sin(a) * rr * 0.7).toFixed(1) + '*k-' + rise + '*t]; [Math.round(p[0]/' + px + ')*' + px + ',Math.round(p[1]/' + px + ')*' + px + ']';
            GT(g).property("ADBE Vector Scale").expression = 'posterizeTime(12); var t=time-inPoint-' + dl + '; var s=t<0?0:' + E("MK Taille %") + '*Math.max(0,1-Math.floor(t/' + life + '*4)/4); [s,s]';
        }
        timeRange(l, c, o.start, 1.1);
        return l;
    }
    function v2CodeRain(c, P, o) {
        var Q = vcAsk("code", "Pluie de code", [
            { k: "src", l: "Rendu", t: "select", o: ["Video 1 : code classique", "Video 2 : code dense", "Generee (caracteres japonais)"], d: 0 },
            { k: "op", l: "Opacite (%)", t: "num", d: 100 }, { k: "sp", l: "Vitesse (%)", t: "num", d: 100 },
            { k: "tint", l: "Changer la couleur", t: "check", d: false }, { k: "col", l: "Couleur", t: "color", d: [0.25, 1, 0.45] }]);
        if (Q.src < 2) { var V = vcVfx(c, ["pluie de code", "pluie de code 2"], Q.src, "MK Pluie de code", o.start, Math.max(o.dur + 3, 4), Q); if (V) { if (o.sel && o.sel.length) try { V.moveAfter(v2Lowest(o.sel)); } catch (e) {} return V; } }
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, D = Math.max(o.dur + 3, 4), N = 22;
        var chars = "ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄ0123456789";
        var f = pickFont(["MS-Gothic", "MSGothic", "YuGothic-Regular", "Consolas"]), sz = Math.round(H / 26);
        for (var i = 0; i < N; i++) {
            var len = 10 + Math.floor(Math.random() * 14), str = [];
            for (var k = 0; k < len; k++) str.push(chars.charAt(Math.floor(Math.random() * chars.length)));
            var t = mkText(c, str.join("\r"), { size: sz, font: f, fill: [0.3, 1, 0.45], anchor: "center-bottom" });
            t.name = uniq(c, "MK Code " + (i + 1));
            var x = Math.round((i + 0.5) * W / N), sp = Math.round((150 + Math.random() * 250) * u), off = Math.round(Math.random() * H);
            T(t).property("ADBE Position").setValue([x, 0]);
            T(t).property("ADBE Position").expression = 'var h=sourceRectAtTime(time,false).height; [value[0], (' + off + '+time*' + sp + ')%(thisComp.height+h)]';
            T(t).property("ADBE Opacity").setValue(Math.round(45 + Math.random() * 55));
            // tete de colonne blanche (dernier caractere, en bas) + traine qui s'efface vers le haut
            try {
                var ah = textAnimator(t, "Tete"); animProp(ah, "ADBE Text Fill Color", [0.85, 1, 0.9]);
                var sh = ah.property("ADBE Text Selectors").addProperty("ADBE Text Selector"), adv = sh.property("ADBE Text Range Advanced");
                adv.property("ADBE Text Range Units").setValue(2); adv.property("ADBE Text Range Type2").setValue(2);
                sh.property("ADBE Text Index Start").setValue(len - 1); sh.property("ADBE Text Index End").setValue(len);
                var at = textAnimator(t, "Traine"); animProp(at, "ADBE Text Opacity", 0);
                fullSelector(at).property("ADBE Text Range Advanced").property("ADBE Text Range Shape").setValue(3);
            } catch (e) {}
            timeRange(t, c, t0, D);
        }
        var idx = []; for (var j = 1; j <= N; j++) idx.push(j);
        var pc = c.layers.precompose(idx, uniq(c, "MK Pluie de code"), true), L = null;
        for (var q = 1; q <= c.numLayers; q++) if (c.layer(q).source == pc) { L = c.layer(q); break; }
        if (L) {
            var gw = fx(L, "ADBE Glo2"); setP(gw, "ADBE Glo2-0002", 20); setP(gw, "ADBE Glo2-0003", 50); setP(gw, "ADBE Glo2-0004", 1.4);
            try { L.inPoint = t0; L.outPoint = Math.min(c.duration, t0 + D); } catch (e) {}
            if (o.sel && o.sel.length) try { L.moveAfter(v2Lowest(o.sel)); } catch (e) {}   // derriere le perso selectionne (comme dans la reference)
        }
        return L;
    }
    function v2TornPaper(c, P, o) {
        // v6.2 : seulement les bords dechires. Calque selectionne : SES bords sont dechires (cache) ; sinon fine bordure dechiree sur l'image entiere
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, D = o.dur + 3, s = c6Lay(o), b = s.length ? c7Box(c, s[0], t0) : null;
        var a = Math.round(Math.min(W, H) * (b ? 0.022 : 0.03));
        if (b) {
            var L = s[0], v = tornPoly(b.x, b.y, b.w, b.h, a, 160);
            var m = v2Shape(c, "MK Dechirure cache " + L.name), gm = grp(m, "forme"); path(gm, v, true); fill(gm, WH);
            m.inPoint = L.inPoint; m.outPoint = L.outPoint;
            var e = v2Shape(c, "MK Dechirure bord " + L.name); ctrl(e, "color", "MK Couleur", [0.97, 0.96, 0.92]);
            var ge = grp(e, "fibres"); path(ge, v, true); stroke(ge, WH, Math.max(2, 5 * u), E("MK Couleur"));
            try { var td = fx(e, "ADBE Turbulent Displace"); setP(td, "ADBE Turbulent Displace-0002", 30); setP(td, "ADBE Turbulent Displace-0003", Math.max(2, Math.round(4 * u))); } catch (er) {}
            shadow(e, 75, 4 * u, 12 * u);
            e.inPoint = L.inPoint; e.outPoint = L.outPoint;
            setMatte(L, m); e.moveBefore(m);
            return e;
        }
        var l = v2Shape(c, "MK Papier dechire");
        ctrl(l, "color", "MK Couleur", [0.95, 0.94, 0.9]);
        ctrl(l, "check", "MK Archive N&B", 0);
        var vi = tornPoly(0, 0, W, H, a, 200);
        var gf = grp(l, "fibres"); path(gf, vi, true); stroke(gf, WH, Math.max(2, 6 * u));
        var gp = grp(l, "bord"); path(gp, [[-40, -40], [W + 40, -40], [W + 40, H + 40], [-40, H + 40]], true); path(gp, vi, true);
        var fp = fill(gp, [0.95, 0.94, 0.9], E("MK Couleur")); try { fp.property("ADBE Vector Fill Rule").setValue(2); } catch (er2) {}
        T(l).property("ADBE Anchor Point").setValue([W / 2, H / 2]); T(l).property("ADBE Position").setValue([W / 2, H / 2]);
        T(l).property("ADBE Scale").expression = 'var k=Math.min(ease(time-inPoint,0,0.4,0,1),ease(outPoint-time,0,0.35,0,1)); value*(1+0.25*(1-k))';
        shadow(l, 55, 3 * u, 12);
        timeRange(l, c, t0, D);
        var ad = adjust(c, "MK Papier archive", t0, D);
        fx(ad, "ADBE Black&White");
        var nz = fx(ad, "ADBE Noise"); setP(nz, "ADBE Noise-0001", 8);
        var bc = fx(ad, "ADBE Brightness & Contrast 2"); setP(bc, "ADBE Brightness & Contrast 2-0002", 20);
        T(ad).property("ADBE Opacity").expression = LREF(l) + '.effect("MK Archive N&B")(1)>0?100:0';
        ad.moveAfter(l);
        return l;
    }
    function v2OldScreen(c, P, o) {
        // v6.2 : ecran NOIR qui s'allume (ligne -> image + flash), et s'eteint a la fin du calque MK Vieil ecran (deplace sa fin pour choisir le moment)
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, D = Math.max(2.5, o.dur + 4), gapL = Math.max(4, Math.round(6 * u)), rest = c.duration - t0;
        var fond = v2Solid(c, BK, "MK Vieil ecran fond noir", t0, rest); fond.moveToEnd();
        var sc = v2Shape(c, "MK Vieil ecran lignes"), g = grp(sc, "lignes");
        rect(g, [W + 20, Math.max(2, Math.round(gapL * 0.5))], [W / 2, 0]); fill(g, BK);
        repeater(g, String(Math.ceil(H / gapL) + 2), '[0,' + gapL + ']');
        GT(g).property("ADBE Vector Position").expression = '[0,(time*' + Math.round(12 * u) + ')%' + gapL + ']';
        timeRange(sc, c, t0, rest);
        var a = adjust(c, "MK Vieil ecran", t0, D);
        ctrl(a, "slider", "MK Allumage (s)", 0.45);
        ctrl(a, "slider", "MK Extinction (s)", 0.4);
        var REF = 'var L=' + LREF(a) + ', tin=time-L.inPoint, tout=L.outPoint-time, ai=Math.max(0.1,L.effect("MK Allumage (s)")(1)), ao=Math.max(0.1,L.effect("MK Extinction (s)")(1));';
        T(sc).property("ADBE Opacity").expression = REF + '(tin>=0&&tout>0)?35:0';
        var tf = fx(a, "ADBE Geometry2"); setP(tf, "ADBE Geometry2-0011", 0);
        var SH = 'Math.min(tin<ai*0.35?1.2:ease(tin,ai*0.35,ai*0.8,1.2,100), tout<ao*0.45?1.2:ease(tout,ao*0.45,ao,1.2,100))';
        var SW = 'Math.min(ease(tin,0,ai*0.35,0,100), ease(tout,0,ao*0.45,0,100))';
        try { tf.property("ADBE Geometry2-0003").expression = REF + SH; tf.property("ADBE Geometry2-0004").expression = REF + SW; } catch (e) {}
        var ex = fx(a, "ADBE Exposure2"), ep = c6P(ex, /^(exposure|exposition)$/i, undefined, PropertyValueType.OneD) || c6P(ex, /expo/i, undefined, PropertyValueType.OneD);
        if (ep) ep.expression = REF + 'Math.max(tin<ai*1.8?linear(tin,ai*0.35,ai*1.8,1.2,0):0, linear(tout,0,ao,3,0))';
        ctrl(a, "slider", "MK Fondu apres flash (s)", 1.4);
        var fw8 = v2Solid(c, WH, "MK Vieil ecran flash blanc", t0, D);   // flash blanc complet, puis fondu lent vers l'image
        T(fw8).property("ADBE Opacity").expression = REF + 'var fd=Math.max(0.1,L.effect("MK Fondu apres flash (s)")(1)); tin<ai*0.35?0:(tin<ai*0.6?linear(tin,ai*0.35,ai*0.6,0,100):(tin<ai*0.9?100:linear(tin,ai*0.9,ai*0.9+fd,100,0)))';
        fw8.moveToBeginning();
        var gw = fx(a, "ADBE Glo2"); setP(gw, "ADBE Glo2-0002", 50); setP(gw, "ADBE Glo2-0003", 30); setP(gw, "ADBE Glo2-0004", 0.8);
        try { var vg = fx(a, "CC Vignette"); setP(vg, "CS Vignette-0001", 80); } catch (e) {}
        var nz = fx(a, "ADBE Noise"); setP(nz, "ADBE Noise-0001", 4);
        var on = v2ShapeAt(c, "MK Vieil ecran trait", [W / 2, H / 2]), go = grp(on, "trait"), ro = rect(go, [W, 6], [0, 0], 3); fill(go, WH);
        ro = C(go).property("ADBE Vector Shape - Rect");
        ro.property("ADBE Vector Rect Size").expression = REF + '[thisComp.width*' + SW + '/100, Math.max(' + Math.round(6 * u) + ',thisComp.height*' + SH + '/100)]';
        T(on).property("ADBE Opacity").expression = REF + '(tin>=0&&tin<ai*0.8)||(tout>0&&tout<ao*0.6)?100:0';
        on.blendingMode = BlendingMode.ADD;
        var og = fx(on, "ADBE Glo2"); setP(og, "ADBE Glo2-0002", 20); setP(og, "ADBE Glo2-0003", Math.round(60 * u)); setP(og, "ADBE Glo2-0004", 2);
        timeRange(on, c, t0, rest);
        var off = v2Solid(c, BK, "MK Vieil ecran eteint", t0, rest);
        T(off).property("ADBE Opacity").expression = 'time>=' + LREF(a) + '.outPoint?100:0';
        on.moveToBeginning(); off.moveToBeginning();
        return a;
    }
    function v2BlockTransition(c, P, o) {
        var u = v2u(c), W = c.width, H = c.height, d = 1.0, st = Math.max(0, c.time - d / 2);
        var cols = 16, rows = Math.max(1, Math.round(cols * H / W)), cw = W / cols, chh = H / rows;
        var l = v2Shape(c, "MK Transition carres");
        ctrl(l, "color", "MK Couleur", [0.55, 0.93, 0.78]);
        ctrl(l, "color", "MK Couleur bord", [0.32, 0.74, 0.62]);
        for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) {
            var g = grp(l, "carre " + (y * cols + x + 1));
            rect(g, [cw + 1, chh + 1], [0, 0], 2 * u);   // carres jointifs : au milieu de la transition l'ecran est 100 % couvert (avant : la coupe se voyait entre les carres)
            stroke(g, [0.32, 0.74, 0.62], 3 * u, E("MK Couleur bord")); fill(g, [0.55, 0.93, 0.78], E("MK Couleur"));
            GT(g).property("ADBE Vector Position").setValue([(x + 0.5) * cw, (y + 0.5) * chh]);
            var a = (Math.random() * 0.33).toFixed(3), b = (0.55 + Math.random() * 0.3).toFixed(3);   // tous pleins entre 0.43 s et 0.55 s : la coupe (tete de lecture, 0.5 s) est cachee
            GT(g).property("ADBE Vector Scale").expression = 'var t=time-inPoint; var s=t<' + b + '?100*ease(t,' + a + ',' + a + '+0.1,0,1):100*(1-ease(t,' + b + ',' + b + '+0.1,0,1)); [s,s]';
        }
        timeRange(l, c, st, d);
        return l;
    }
    function v2LightStreak(c, P, o) {
        var u = v2u(c), W = c.width, H = c.height, d = 0.55, st = Math.max(0, c.time - d / 2);
        var l = v2ShapeAt(c, "MK Trainee lumiere", [W / 2, H / 2]);
        for (var i = 0; i < 7; i++) {
            var g = grp(l, "trainee " + (i + 1)), len = W * (0.25 + Math.random() * 0.55), th = Math.round((2 + Math.random() * (i == 0 ? 12 : 6)) * u);
            rect(g, [len, th], [0, 0], th / 2); fill(g, WH);
            GT(g).property("ADBE Vector Group Opacity").setValue(i == 0 ? 100 : 45 + Math.random() * 45);
            var y = i == 0 ? 0 : (Math.random() - 0.5) * H * 0.5, sp = (1.6 + Math.random() * 1.2).toFixed(2), dl = (Math.random() * 0.15).toFixed(2);
            GT(g).property("ADBE Vector Position").expression = 'var t=(time-inPoint-' + dl + ')/' + d + '; [(-1+' + sp + '*t)*thisComp.width,' + y.toFixed(1) + ']';
        }
        var gb = fx(l, "ADBE Gaussian Blur 2"); setP(gb, "ADBE Gaussian Blur 2-0001", Math.round(14 * u)); setP(gb, "ADBE Gaussian Blur 2-0002", 2);
        var gw = fx(l, "ADBE Glo2"); setP(gw, "ADBE Glo2-0002", 15); setP(gw, "ADBE Glo2-0003", 50); setP(gw, "ADBE Glo2-0004", 2);
        l.blendingMode = BlendingMode.ADD;
        timeRange(l, c, st, d);
        return l;
    }
    function v2EndCard(c, P, o) {
        // v8.1 : d'apres la reference : fond sombre (ou ton image) avec vignette, credit en haut, GRAND nom bleu avec une vraie lueur en 3 couches,
        // en bas autant de "logo + nom" que de lignes ajoutees, legere turbulence (Omori) sur les textes
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, D = o.dur + 4, i;
        var r = vcItemsDialog("Carte de fin", [], { intro: "Une ligne = un reseau en bas : son logo (image) + ton nom dessus. Autant de lignes que tu veux.", empty: "Ajouter un nom sans logo",
            fields: [["nom", "Nom (au centre) :", v2L(o, 0, "EXEMPLE")], ["haut", "Texte du haut (musique, credits) :", v2L(o, 1, "exemple")]],
            more: [{ k: "fond", l: "Image de fond (optionnel)", t: "file", d: "" }, { k: "col", l: "Couleur du nom", t: "color", d: [0.25, 0.55, 1] }, { k: "glow", l: "Lueur (%)", t: "num", d: 100 },
                { k: "turb", l: "Turbulence sur les textes (Omori)", t: "check", d: true }, { k: "cTxt", l: "Couleur des petits textes", t: "color", d: [0.85, 0.88, 0.95] }] });
        if (!r) throw "Carte de fin annulee.";
        var F = r.f, col = F.col, gk = Math.max(0, F.glow) / 100;
        var bg = v2Solid(c, [0.03, 0.04, 0.08], "MK Fin fond", t0, D), im = m9Img(c, F.fond, "MK Fin image", t0, D);
        var rp = fx(bg, "ADBE Ramp"); setP(rp, "ADBE Ramp-0001", [W / 2, H * 0.45]); setP(rp, "ADBE Ramp-0002", c4([0.07, 0.1, 0.2])); setP(rp, "ADBE Ramp-0003", [W, H]); setP(rp, "ADBE Ramp-0004", c4([0.01, 0.01, 0.03])); setP(rp, "ADBE Ramp-0005", 2);
        if (im) { vcFit(c, im, W / 2, H / 2, W, H, true, false); var ib = fx(im, "ADBE Brightness & Contrast 2"); setP(ib, "ADBE Brightness & Contrast 2-0001", -45); var ig = fx(im, "ADBE Gaussian Blur 2"); setP(ig, "ADBE Gaussian Blur 2-0001", 6); im.moveBefore(bg); }
        vcSoftVignette(c, "MK Fin vignette", t0, D, 70);
        var all = [], turb = function (L) { if (!F.turb) return; try { var td = fx(L, "ADBE Turbulent Displace"); setP(td, "ADBE Turbulent Displace-0002", 8); setP(td, "ADBE Turbulent Displace-0003", Math.round(60 * u)); numProp(td, /^(evolution|.volution)$/i, PropertyValueType.OneD).expression = 'time*120'; c6P(td, /^(pinning|epinglage|.pinglage)$/i, 3); } catch (e) {} };
        var nm = v2Text(c, trim(F.nom).toUpperCase(), { size: 230 * u, font: pickFont(["Montserrat-Black", "Arial-Black"]), fill: [Math.min(1, col[0] * 0.5 + 0.55), Math.min(1, col[1] * 0.5 + 0.55), Math.min(1, col[2] * 0.4 + 0.6)], name: "MK Fin nom", pos: [W / 2, H * 0.47] });
        T(nm).property("ADBE Scale").expression = 'var r=sourceRectAtTime(time,false), k=Math.min(1,' + Math.round(W * 0.82) + '/Math.max(1,r.width)); value*k*(1+0.03*(time-inPoint)/Math.max(1,outPoint-inPoint))';
        T(nm).property("ADBE Opacity").expression = 'Math.min(linear(time-inPoint,0.2,1,0,100),linear(outPoint-time,0,0.8,0,100))';
        timeRange(nm, c, t0, D); turb(nm);
        var lay = [[10, 1.0, 100], [32, 0.85, 80], [90, 0.6, 60]];   // lueur en 3 couches (serree, moyenne, large) : nette au coeur, douce autour
        for (i = 0; i < 3; i++) {
            var gl = nm.duplicate(); gl.name = uniq(c, "MK Fin nom lueur " + (i + 1)); gl.moveAfter(nm); gl.blendingMode = BlendingMode.ADD;
            var gf = fx(gl, "ADBE Fill"); setP(gf, "ADBE Fill-0002", c4(col));
            var gb = fx(gl, "ADBE Gaussian Blur 2"); setP(gb, "ADBE Gaussian Blur 2-0001", Math.round(lay[i][0] * u)); setP(gb, "ADBE Gaussian Blur 2-0003", 1);
            T(gl).property("ADBE Opacity").expression = 'Math.min(linear(time-inPoint,0.2,1,0,' + Math.round(lay[i][2] * gk) + '),linear(outPoint-time,0,0.8,0,' + Math.round(lay[i][2] * gk) + '))';
        }
        var top = v2Text(c, trim(F.haut).toUpperCase(), { size: 32 * u, font: pickFont(["Montserrat-SemiBold", "ArialMT"]), fill: F.cTxt, name: "MK Fin haut", pos: [W / 2, H * 0.08] });
        T(top).property("ADBE Opacity").expression = 'Math.min(linear(time-inPoint,0.6,1.2,0,100),linear(outPoint-time,0,0.8,0,100))'; timeRange(top, c, t0, D); turb(top);
        var rows = r.rows, n = rows.length, span = W * 0.62, y = H * 0.9, ic = Math.round(34 * u);
        for (i = 0; i < n; i++) {
            var x = n > 1 ? W / 2 - span / 2 + span * i / (n - 1) : W / 2, R = rows[i], hasLogo = R.src && R.src.kind == "file";
            var tx = v2Text(c, trim(R.name), { size: 28 * u, font: pickFont(["Montserrat-SemiBold", "ArialMT"]), fill: F.cTxt, just: ParagraphJustification.LEFT_JUSTIFY, anchor: "left-center", name: "MK Fin reseau " + (i + 1), pos: [x - (hasLogo ? 0 : 60 * u) + 12 * u, y] });
            var op = 'Math.min(linear(time-inPoint,' + (1 + i * 0.12).toFixed(2) + ',' + (1.4 + i * 0.12).toFixed(2) + ',0,100),linear(outPoint-time,0,0.8,0,100))';
            T(tx).property("ADBE Opacity").expression = op; timeRange(tx, c, t0, D); turb(tx);
            if (hasLogo) { var lg = c.layers.add(importImg(R.src.file)); lg.name = uniq(c, "MK Fin logo " + (i + 1)); timeRange(lg, c, t0, D); vcFit(c, lg, x - ic / 2 - 2 * u, y, ic, ic, false, false); T(lg).property("ADBE Opacity").expression = op; }
        }
        return nm;
    }

    // grille des tiers en calque guide (jamais rendue), sons essentiels importes (Assets trash). Rien n'est supprime ni deplace.
    function planTravailAE(fps) {
        fps = fps > 0 ? fps : 30;
        var root = app.project.rootFolder, i, k;
        var getF = function (parent, name) {
            for (var j = 1; j <= app.project.numItems; j++) { var it = app.project.item(j); if (it instanceof FolderItem && it.name == name && it.parentFolder === parent) return it; }
            var f = app.project.items.addFolder(name); f.parentFolder = parent; return f;
        };
        var F = {}, tree = [["01 RUSHS"], ["02 AUDIO", "MUSIQUES", "SFX"], ["03 ASSETS", "IMAGES", "CHIBIS", "TRANSITIONS"], ["04 PRECOMPS"], ["05 MONTAGE"], ["06 EXPORT"]];
        for (i = 0; i < tree.length; i++) { F[tree[i][0]] = getF(root, tree[i][0]); for (k = 1; k < tree[i].length; k++) F[tree[i][0] + "/" + tree[i][k]] = getF(F[tree[i][0]], tree[i][k]); }
        var getC = function (name, w, h, dur) {
            for (var j = 1; j <= app.project.numItems; j++) { var it = app.project.item(j); if (it instanceof CompItem && it.name == name) return it; }
            var cc = app.project.items.addComp(name, w, h, 1, dur, fps); cc.parentFolder = F["05 MONTAGE"]; cc.bgColor = [0.07, 0.07, 0.09]; return cc;
        };
        var cm = getC("MONTAGE 16x9", 1920, 1080, 600), cs = getC("SHORTS 9x16", 1080, 1920, 60), ct = getC("MINIATURE", 1280, 720, 1 / fps * 2);
        var lib = VC_ROOT() + "/2 - Bibliotheque/Assets trash", n = 0;
        var imp = function (folder, re, dest) {
            var d = new Folder(folder); if (!d.exists) return [];
            var fs = d.getFiles(), got = [];
            for (var j = 0; j < fs.length; j++) if (fs[j] instanceof File && re.test(fs[j].name)) {
                var it = null;   // deja importe (2e lancement) : on le reutilise au lieu de le dupliquer
                for (var q = 1; q <= app.project.numItems && !it; q++) { var pi = app.project.item(q); try { if (pi instanceof FootageItem && pi.file && pi.file.fsName == fs[j].fsName) it = pi; } catch (e) {} }
                if (!it) { try { it = app.project.importFile(new ImportOptions(fs[j])); it.parentFolder = dest; n++; } catch (e) { it = null; } }
                if (it) got.push(it);
            }
            return got;
        };
        imp(lib + "/SOUNDS/Sounds Effects", /\.(wav|mp3)$/i, F["02 AUDIO/SFX"]);
        var imgs = imp(lib + "/IMAGES", /\.(png|jpg)$/i, F["03 ASSETS/IMAGES"]);
        // grille des tiers : calque guide (visible dans la compo, jamais dans le rendu)
        for (i = 0; i < imgs.length; i++) if (/regles-des-trois/i.test(imgs[i].name)) {
            var comps = [cm, ct];
            for (k = 0; k < comps.length; k++) {
                var has = false; for (var j = 1; j <= comps[k].numLayers; j++) if (comps[k].layer(j).source === imgs[i]) has = true;
                if (has) continue;
                var g = comps[k].layers.add(imgs[i]); g.guideLayer = true; g.name = "GUIDE regle des tiers"; g.locked = false;
                var r = g.sourceRectAtTime(0, false); if (r.width) T(g).property("ADBE Scale").setValue([comps[k].width / r.width * 100, comps[k].height / r.height * 100]);
                T(g).property("ADBE Opacity").setValue(40); g.locked = true;
            }
        }
        try { cm.openInViewer(); } catch (e) {}
        return "Plan de travail cree : 6 dossiers, compos MONTAGE 16x9 / SHORTS 9x16 / MINIATURE (" + fps + " i/s), " + n + " nouveaux assets importes" + (new Folder(lib).exists ? "" : " (Assets trash introuvables : Bureau\\Violet Cypher 7.0\\2 - Bibliotheque\\Assets trash)") + ".";
    }

    // ---- v5.7 : EFFETS SK (recrees d'apres le projet PROJET SK DISCORD PRESET, valeurs relevees image par image a 29,97 i/s)
    // Images cles reelles (pas d'expression) sur le calque selectionne, a la tete de lecture, relatives a sa valeur actuelle :
    // on peut les retoucher a la main. Temps convertis en secondes puis cales sur les images de la compo (25 / 30 / 50 / 60 i/s).
    function skT(c, t0, frames29) {   // temps de reference (images a 29,97) -> temps cale sur la grille de la compo
        var fd = c.frameDuration, t = t0 + frames29 / 29.97;
        return Math.round(t / fd) * fd;
    }
    function skMul(v, k) { var r = []; for (var i = 0; i < v.length; i++) r.push(i < 2 ? v[i] * k : v[i]); return r; }   // echelle x/y (z inchange)
    // Pose une suite de cles avec les poignees de Bezier EXACTES du projet SK.
    // keys : [image29, valeur, vitesseEntree, influenceEntree %, vitesseSortie, influenceSortie %, sortieLineaire]
    // spd : vitesse de reference -> vitesse AE par dimension (ex. echelle : x et y suivent, z a 0)
    function skKeys(c, prop, t0, keys, spd) {
        var ty = prop.propertyValueType, n = (ty == PropertyValueType.ThreeD) ? 3 : ((ty == PropertyValueType.TwoD) ? 2 : 1);
        var last = -1, ts = [], i, k;
        for (i = 0; i < keys.length; i++) {
            var t = skT(c, t0, keys[i][0]); if (t <= last) t = last + c.frameDuration;
            prop.setValueAtTime(t, keys[i][1]); ts.push(t); last = t;
        }
        for (i = 0; i < keys.length; i++) {
            var K = keys[i], idx = prop.nearestKeyIndex(ts[i]);
            var mk = function (s, inf) { var a = []; for (var d = 0; d < n; d++) a.push(new KeyframeEase(spd ? spd(s, d) : s, Math.max(0.1, Math.min(100, inf)))); return a; };
            try { prop.setTemporalEaseAtKey(idx, mk(K[2], K[3]), mk(K[4], K[5])); } catch (e) {}
            if (K[6]) try { prop.setInterpolationTypeAtKey(idx, prop.keyInInterpolationType(idx), KeyframeInterpolationType.LINEAR); } catch (e) {}
        }
        return ts;
    }
    var SK_KINDS = {
        boom: "Boom (punch)", pop: "Pop SK", zoomsmooth: "Zoom smooth", dezoomsmooth: "Dezoom smooth", paliers: "Zoom par paliers",
        zoomcontinu: "Zoom continu", dezoomcontinu: "Dezoom continu", secousse: "Secousse amortie", balance: "Balancement",
        flashexpo: "Flash d'exposition", floue: "Apparition floue", echo: "Echo d'impact"
    };
    // secousse SK complete : 13 cles toutes les 1,56 image (rotation en degres, decalage X en fraction de la largeur)
    var SK_ROT = [2.2, -1.45, 0.95, -0.6, 0.35, -0.25, 0.15, -0.1, 0.1, -0.1, 0.05, -0.05, 0];
    var SK_ROTS = [-297, 193.44, -126.36, 82.68, -53.82, 35.1, -23.4, 0, 0, 0, 0, 0, 0];
    var SK_X = [-0.00875, 0.00416, 0.00397, -0.00343, 0.00324, -0.00102, -0.00051, -0.0019, 0.00062, 0.00033, 0.00022, -0.00015, 0];
    var SK_XS = [0.7304, 0.6858, 0.5176, 0.2712, 0.2294, 0.2357, 0.1117, 0.1085, 0.0859, 0.0949, 0.0479, 0.0322, 0];
    function v2SK(c, P, o, kind) {
        var s = v2Sel(o, 1, SK_KINDS[kind] + " : selectionne le ou les calques (video, image, precompo...) puis place la tete de lecture."), t0 = o.start, out = null, skipped = 0;
        for (var li = 0; li < s.length; li++) {
            var L = s[li];
            if (L instanceof CameraLayer || L instanceof LightLayer) { skipped++; continue; }
            var tr = T(L), S = tr.property("ADBE Scale"), R = tr.property("ADBE Rotate Z"), Po = tr.property("ADBE Position");
            var v = S.valueAtTime(t0, false), k;
            var sp = function (s0, d) { return d < 2 ? s0 * v[d] / 100 : 0; };   // vitesses d'echelle relatives (z : 0)
            if (kind == "boom") {          // 80 -> 103 (6 img) -> 100 (16 img) ; simulation : ecart max 0,01 point avec l'original
                skKeys(c, S, t0, [[0, skMul(v, 0.8), 0, 33.3, 114.885, 16.67], [6, skMul(v, 1.03), -7.025, 100, -87.09, 0.1], [16, v, 0, 82.1, 0, 16.67]], sp);
            } else if (kind == "pop") {    // 30 -> 101 (3 img) -> 100 (6 img)
                skKeys(c, S, t0, [[0, skMul(v, 0.3), 281.25, 33.3, 281.25, 33.3], [3, skMul(v, 1.01), 262.5, 100, 262.5, 33.3], [6, v, -18.75, 33.3, -18.75, 33.3]], sp);
            } else if (kind == "zoomsmooth" || kind == "dezoomsmooth") {   // depart lineaire (20 %/s), arrivee tres freinee (influence 100 %)
                var z = kind == "zoomsmooth";
                skKeys(c, S, t0, [[0, skMul(v, z ? 1 : 1.1), 0, 16.67, z ? 19.98 : -19.98, 16.67, 1], [15, skMul(v, z ? 1.1 : 1), 0.68, 100, 0, 16.67]], sp);
            } else if (kind == "paliers") {   // 100 -> 105 -> 110 -> 115, meme forme a chaque palier (repart lineaire, freine a fond)
                skKeys(c, S, t0, [[0, v, 0, 16.67, 9.99, 16.67, 1], [15, skMul(v, 1.05), 0.68, 100, 9.99, 16.67, 1], [30, skMul(v, 1.1), 0.68, 100, 9.99, 16.67, 1], [45, skMul(v, 1.15), 0.68, 100, 0, 16.67]], sp);
            } else if (kind == "zoomcontinu" || kind == "dezoomcontinu") {   // +/-3 % lineaire sur la Duree (min 2 s)
                var fr = Math.max(60, (o.dur + 1) * 29.97), zc = kind == "zoomcontinu", vs = 3 / (fr / 29.97);
                skKeys(c, S, t0, [[0, skMul(v, zc ? 1 : 1.03), 0, 16.67, zc ? vs : -vs, 16.67, 1], [fr, skMul(v, zc ? 1.03 : 1), zc ? vs : -vs, 16.67, 0, 16.67]], sp);
            } else if (kind == "secousse") {
                var r0 = R.valueAtTime(t0, false), W = c.width, rk = [], pk = [];
                for (k = 0; k < SK_ROT.length; k++) rk.push([k * 1.56, r0 + SK_ROT[k], 0, 33.3, SK_ROTS[k], 16.67]);
                skKeys(c, R, t0, rk);
                var PX = Po;   // position en dimensions separees : on anime X seul
                try { if (Po.dimensionsSeparated) PX = tr.property("ADBE Position_0"); } catch (e) {}
                var p0 = PX.valueAtTime(t0, false);
                for (k = 0; k < SK_X.length; k++) {
                    var pv; if (p0 instanceof Array) { pv = p0.slice(0); pv[0] = p0[0] + SK_X[k] * W; } else pv = p0 + SK_X[k] * W;
                    pk.push([k * 1.56, pv, 0, 33.3, SK_XS[k] * W, 16.67]);
                }
                skKeys(c, PX, t0, pk);
            } else if (kind == "balance") {   // 0 / +1 / -1 / +1 deg (0, 18, 39,5, 56 img) puis retour a 0
                var rb = R.valueAtTime(t0, false);
                skKeys(c, R, t0, [[0, rb, 2.31, 33.3, 2.31, 33.3], [18, rb + 1, -2.4, 33.3, -2.4, 33.3], [39.5, rb - 1, 0, 33.3, 0, 33.3], [56, rb + 1, 0, 33.3, 0, 33.3], [72, rb, 0, 33.3, 0, 33.3]]);
            } else if (kind == "flashexpo") {   // exposition +3 -> 0 en 20 img : depart lineaire, arrivee freinee
                var ex = fx(L, "ADBE Exposure2"); ex.name = uniq(c, "MK Flash expo");
                var ep = null, q;
                for (k = 1; k <= ex.numProperties; k++) { q = ex.property(k); if (q.propertyValueType == PropertyValueType.OneD && /^(exposure|exposition)$/i.test(q.name)) { ep = q; break; } }
                if (!ep) for (k = 1; k <= ex.numProperties; k++) { q = ex.property(k); if (q.propertyValueType == PropertyValueType.OneD && /expo/i.test(q.name)) { ep = q; break; } }
                if (ep) skKeys(c, ep, t0, [[0, 3, 0, 16.67, -4.5, 16.67, 1], [20, 0, 0, 100, 0, 16.67]]);
            } else if (kind == "floue") {   // flou 10 -> 0 en 20 img (valeur 1080p, proportionnelle a la compo)
                var gb = fx(L, "ADBE Gaussian Blur 2"); gb.name = uniq(c, "MK Apparition floue"); setP(gb, "ADBE Gaussian Blur 2-0003", 0);
                var u = v2u(c);
                skKeys(c, gb.property("ADBE Gaussian Blur 2-0001"), t0, [[0, 10 * u, 0, 33.3, -79.07 * u, 3.24], [20, 0, -1.2 * u, 70.5, 0, 33.3]]);
            } else if (kind == "echo") {   // copie 50 % -> 0 en 22 img (lineaire) ; elle grossit aussi de 15 % (ajout pour l'impact)
                var d2 = L.duplicate(); d2.name = uniq(c, "MK Echo " + L.name); d2.moveBefore(L);
                try { d2.inPoint = Math.max(d2.inPoint, t0); d2.outPoint = Math.min(L.outPoint, skT(c, t0, 23)); } catch (e) {}
                var op = T(d2).property("ADBE Opacity"), s2 = T(d2).property("ADBE Scale");
                try { while (op.numKeys) op.removeKey(1); op.expression = ""; } catch (e) {}
                try { while (s2.numKeys) s2.removeKey(1); s2.expression = ""; } catch (e) {}
                skKeys(c, op, t0, [[0, 50, 0, 16.67, -68.18, 16.67, 1], [22, 0, -68.18, 16.67, 0, 16.67]]);
                skKeys(c, s2, t0, [[0, v, 0, 16.67, 0, 16.67, 1], [22, skMul(v, 1.15), 0, 16.67, 0, 16.67]], sp);
                d2.blendingMode = BlendingMode.ADD;
            }
            if (kind != "flashexpo" && kind != "floue" && kind != "balance") { L.motionBlur = true; c.motionBlur = true; }
            out = L;
        }
        if (!out) throw SK_KINDS[kind] + " : les cameras et lumieres n'ont pas d'echelle. Selectionne un calque video, image ou precompo.";
        return out;
    }

    // ================================================================ v5.8 : CATALOGUE 6
    // A = pack trash (valeurs relevees dans tes presets TrashEssentiel / CHIBIE / Petite secousse)
    // B = transitions (familles Hadwin, reecrites avec les effets natifs d'AE) ; C = documentaire (videos Mario)
    // D = bruitage auto (Assets trash)
    var VC_LIB = function () { return VC_ROOT() + "/2 - Bibliotheque"; };
    function c6Sel(o, msg) { return v2Sel(o, 1, msg); }
    function c6Lay(o) { var s = o.sel || [], r = []; for (var i = 0; i < s.length; i++) if (!(s[i] instanceof CameraLayer || s[i] instanceof LightLayer)) r.push(s[i]); return r; }
    function c6Need(o, msg) { var r = c6Lay(o); if (!r.length) throw msg; return r; }
    // v7.7 : cadre vide "SLOT_n" (pre-compo de la taille de la boite) a remplir avec "Remplacer le slot" ou en glissant une image dedans
    function vcSlotFolder() {
        for (var i = 1; i <= app.project.numItems; i++) { var it = app.project.item(i); if (it instanceof FolderItem && it.name == "Ultra Prism - SLOTS") return it; }
        return app.project.items.addFolder("Ultra Prism - SLOTS");
    }
    function vcSlot(c, w, h, t0, D, hint) {
        var k = 1, i; for (i = 1; i <= app.project.numItems; i++) { var m = /^SLOT_(\d+)$/.exec(app.project.item(i).name); if (m) k = Math.max(k, parseInt(m[1], 10) + 1); }
        w = Math.max(16, Math.round(w)); h = Math.max(16, Math.round(h));
        var sc = app.project.items.addComp("SLOT_" + k, w, h, c.pixelAspect, Math.max(1, D, c.duration), c.frameRate); sc.parentFolder = vcSlotFolder();
        var bg = sc.layers.addSolid([0.16, 0.15, 0.21], "SLOT fond", w, h, c.pixelAspect);
        var u = Math.min(w, h) / 600, t = mkText(sc, "SLOT_" + k + "\r" + (hint || "image ou video"), { size: Math.max(10, Math.round(46 * u)), font: pickFont(["Montserrat-Bold", "Arial-BoldMT"]), fill: [0.75, 0.72, 0.85] });
        t.name = "SLOT texte"; T(t).property("ADBE Position").setValue([w / 2, h / 2]);
        var L = c.layers.add(sc); L.name = "SLOT_" + k; L.comment = "UP_SLOT"; L.label = 14; timeRange(L, c, t0, D);
        return L;
    }
    // calques selectionnes, completes par des SLOT si il en manque (n = nombre voulu ; w, h = taille de chaque cadre)
    function c6NeedSlot(c, o, n, w, h, hint) {
        var r = c6Lay(o).slice(0), D = Math.max(1, (o.dur || 1.5) + 3);
        while (r.length < n) r.push(vcSlot(c, w || c.width, h || c.height, o.start, D, hint));
        return r;
    }
    // reglage d'un effet par NOM (anglais ou francais) : jamais un mauvais parametre vise par son numero
    function c6P(ef, re, val, ty) {
        for (var k = 1; k <= ef.numProperties; k++) { var q = ef.property(k); try { if ((!ty || q.propertyValueType == ty) && re.test(q.name)) { if (val !== undefined) q.setValue(val); return q; } } catch (e) {} }
        return null;
    }
    function c6sp(v) { return function (s0, d) { return d < 2 ? s0 * v[d] / 100 : 0; }; }
    // ---- A : PACK TRASH
    function c6Trash(c, P, o, kind) {
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, i, k, out = null;
        if (kind == "papier") {   // A12 papier noir : fond sombre texture (bruit fractal fin) sous la selection
            var pn = v2Solid(c, [0.06, 0.06, 0.07], "MK Papier noir", t0, Math.max(o.dur + 3, c.duration - t0));
            var fr = fx(pn, "ADBE Fractal Noise");
            c6P(fr, /^(contrast|contraste)$/i, 160, PropertyValueType.OneD); c6P(fr, /^(brightness|luminosit)/i, -20, PropertyValueType.OneD);
            pn.blendingMode = BlendingMode.NORMAL; T(pn).property("ADBE Opacity").setValue(100);
            var tn = fx(pn, "ADBE Tint"); setP(tn, "ADBE Tint-0001", c4([0.03, 0.03, 0.035])); setP(tn, "ADBE Tint-0002", c4([0.16, 0.15, 0.15])); setP(tn, "ADBE Tint-0003", 100);
            var ad = fx(pn, "ADBE Noise"); setP(ad, "ADBE Noise-0001", 6); setP(ad, "ADBE Noise-0002", 0);
            if (o.sel && o.sel.length) pn.moveAfter(v2Lowest(o.sel)); else pn.moveToEnd();
            return pn;
        }
        if (kind == "fondtrash") {   // A17 : une image de tes assets trash en motif qui defile
            var f = new File(VC_LIB() + "/Assets trash/IMAGES/" + (o.arg || "rayures.png"));
            if (!f.exists) throw "Fond trash : image introuvable (" + f.fsName + "). Installe les Assets trash.";
            var it = app.project.importFile(new ImportOptions(f)), L = c.layers.add(it);
            L.name = uniq(c, "MK Fond trash"); timeRange(L, c, t0, Math.max(o.dur + 3, c.duration - t0));
            var r = L.sourceRectAtTime(L.inPoint, false), rw = Math.max(1, r.width), rh = Math.max(1, r.height);
            var full = rw >= W * 0.9 && rh >= H * 0.9 && rw / rh > 1.2;   // motif plein ecran (rayures...) : couvre ; sinon motif en cellules (~1/3 de la hauteur)
            var sc = full ? Math.max(W / rw, H / rh) * 100 : Math.min(100, H * 0.34 / rh * 100), lw = rw * sc / 100, lh = rh * sc / 100;
            T(L).property("ADBE Scale").setValue([sc, sc]); T(L).property("ADBE Position").setValue([W / 2, H / 2]);
            ctrl(L, "slider", "MK Vitesse", 60); ctrl(L, "angle", "MK Direction", 30);
            var mt = fx(L, "ADBE Tile"); setP(mt, "ADBE Tile-0004", Math.min(2400, Math.ceil(W * 3 / lw * 100))); setP(mt, "ADBE Tile-0005", Math.min(2400, Math.ceil(H * 3 / lh * 100))); setP(mt, "ADBE Tile-0006", 1);
            var of = fx(L, "ADBE Offset");
            try { of.property("ADBE Offset-0001").expression = 'var a=degreesToRadians(effect("MK Direction")(1)), s=effect("MK Vitesse")(1)*time; value+[Math.cos(a)*s, Math.sin(a)*s]'; } catch (e) {}
            if (o.sel && o.sel.length) L.moveAfter(v2Lowest(o.sel)); else L.moveToEnd();
            return L;
        }
        var s = c6Need(o, "Selectionne le calque (chibi, image, video) puis place la tete de lecture.");
        for (i = 0; i < s.length; i++) {
            var Ly = s[i], tr = T(Ly), S = tr.property("ADBE Scale"), R = tr.property("ADBE Rotate Z"), Po = tr.property("ADBE Position");
            var v = S.valueAtTime(t0, false), r0 = R.valueAtTime(t0, false), p0 = Po.valueAtTime(t0, false), sp = c6sp(v);
            if (/^(chibicote|chibicoteinv|chibidiag|petitesecousse)$/.test(kind) && Po.dimensionsSeparated) { say(Ly.name + " : position en dimensions separees, effet ignore (clic droit > Separer les dimensions pour la reunir).", true); continue; }
            var pAt = function (dx, dy) { var q = p0.slice(0); q[0] += dx; q[1] += dy; return q; };
            if (kind == "zoomcote" || kind == "zoomcoteinv") {   // A2 : 147 -> 156 % (x1,061) et -7 -> -8,9 deg sur 2,65 s (inverse : +7 -> +9 deg, 5,77 s)
                var inv = kind == "zoomcoteinv", d = inv ? 172.9 : 79.4;
                skKeys(c, S, t0, [[0, v, 0, 16.67, 0, 16.67, 1], [d, skMul(v, 156 / 147), 0, 16.67, 0, 16.67]], sp);
                skKeys(c, R, t0, [[0, r0 + (inv ? 7 : -7), 0, 16.67, 0, 16.67, 1], [d, r0 + (inv ? 9 : -8.9), 0, 16.67, 0, 16.67]]);
            } else if (kind == "zoomfond") {   // A3 : 100 -> 123 %, 0 -> +5,1 deg sur 5,5 s
                skKeys(c, S, t0, [[0, v, 0, 16.67, 0, 16.67, 1], [164.8, skMul(v, 1.23), 0, 16.67, 0, 16.67]], sp);
                skKeys(c, R, t0, [[0, r0, 0, 16.67, 0, 16.67, 1], [164.8, r0 + 5.1, 0, 16.67, 0, 16.67]]);
            } else if (kind == "chibicote" || kind == "chibicoteinv") {   // A4 : glisse depuis le bord, 4,6 img (inverse : 6,6 img), arrivee freinee
                var dx = kind == "chibicote" ? -0.449 * W : 0.304 * W, dd = kind == "chibicote" ? 4.6 : 6.6;
                skKeys(c, Po, t0, [[0, pAt(dx, 0), 0, 16.67, 0, 16.67, 1], [dd, p0, 0, 100, 0, 16.67]]);
            } else if (kind == "chibipop") {   // A5 : 1 % -> 100 % en 3,9 images
                skKeys(c, S, t0, [[0, skMul(v, 0.01), 0, 16.67, 0, 16.67, 1], [3.9, v, 0, 100, 0, 16.67]], sp);
            } else if (kind == "chibicentre") {   // A6 : 40 % -> 100 % en 14,5 images
                skKeys(c, S, t0, [[0, skMul(v, 0.4), 0, 16.67, 0, 16.67, 1], [14.5, v, 0, 100, 0, 16.67]], sp);
            } else if (kind == "chibidiag") {   // A6 bis : arrive du coin haut droit en 7,5 img, puis derive 100 -> 104 % et -4 -> -6 deg sur 3,5 s
                skKeys(c, Po, t0, [[0, pAt(0.276 * W, -0.5 * H), 0, 16.67, 0, 16.67, 1], [7.5, p0, 0, 100, 0, 16.67]]);
                skKeys(c, S, t0, [[0, v, 0, 16.67, 0, 16.67, 1], [104, skMul(v, 1.04), 0, 16.67, 0, 16.67]], sp);
                skKeys(c, R, t0, [[0, r0 - 4, 0, 16.67, 0, 16.67, 1], [104, r0 - 6, 0, 16.67, 0, 16.67]]);
            } else if (kind == "zoomclean") {   // A7 : 1 % -> 110 % (5,5 img) -> 100 % (10 img), rotation -7 -> 0 deg
                skKeys(c, S, t0, [[0, skMul(v, 0.01), 0, 16.67, 0, 16.67, 1], [5.5, skMul(v, 1.1), 0, 70, 0, 33], [10, v, 0, 80, 0, 16.67]], sp);
                skKeys(c, R, t0, [[0, r0 - 7, 0, 16.67, 0, 16.67, 1], [10, r0, 0, 90, 0, 16.67]]);
            } else if (kind == "fonduzoom") {   // A8 : 140 % -> 100 % et opacite 0 -> 100 en 10 img
                skKeys(c, S, t0, [[0, skMul(v, 1.4), 0, 16.67, 0, 16.67, 1], [10, v, 0, 90, 0, 16.67]], sp);
                var Op = tr.property("ADBE Opacity"), o0 = Op.valueAtTime(t0, false);
                skKeys(c, Op, t0, [[0, 0, 0, 16.67, 0, 16.67, 1], [10, o0, 0, 60, 0, 16.67]]);
            } else if (kind == "petitesecousse") {   // A9 : +1 % de hauteur -> 0 en 7,5 img
                skKeys(c, Po, t0, [[0, pAt(0, 0.0093 * H), 0, 33.3, 0, 16.67], [7.5, p0, 0, 33.3, 0, 16.67]]);
            } else if (kind == "glowtexte") {   // A10 : halo epais colore derriere le texte (natif, sans Holomatrix)
                var gd = gluedCopy(c, Ly, "MK Glow trash " + Ly.name);
                ctrl(gd, "color", "MK Couleur", P.acc); ctrl(gd, "slider", "MK Epaisseur", Math.round(8 * u)); ctrl(gd, "slider", "MK Flou", Math.round(16 * u));
                var fl = fx(gd, "ADBE Fill"); try { fl.property("ADBE Fill-0002").expression = E("MK Couleur"); } catch (e) {}
                var mm = fx(gd, "ADBE Minimax"); setP(mm, "ADBE Minimax-0001", 2); setP(mm, "ADBE Minimax-0003", 1);
                try { mm.property("ADBE Minimax-0002").expression = 'Math.round(effect("MK Epaisseur")(1))'; } catch (e) {}
                var gb = fx(gd, "ADBE Gaussian Blur 2"); setP(gb, "ADBE Gaussian Blur 2-0003", 0); try { gb.property("ADBE Gaussian Blur 2-0001").expression = E("MK Flou"); } catch (e) {}
                var gw = fx(gd, "ADBE Glo2"); setP(gw, "ADBE Glo2-0002", 40); setP(gw, "ADBE Glo2-0003", Math.round(20 * u)); setP(gw, "ADBE Glo2-0004", 1);
            } else if (kind == "ombretexte") {   // A11 : ombre dure, sans flou
                var sh = shadow(Ly, 100, Math.round(9 * u), 0, BK); try { sh.name = "MK Ombre trash"; } catch (e) {}
            } else if (kind == "fondvert") {   // A13 : Keylight regle sur le vert + nettoyage des bords
                var kl = null; try { kl = fx(Ly, "Keylight 906"); } catch (e) {}
                if (kl) { for (k = 1; k <= kl.numProperties; k++) { var q = kl.property(k); if (q.propertyValueType == PropertyValueType.COLOR && /screen|ecran|écran/i.test(q.name)) { q.setValue([0.1, 0.85, 0.2, 1]); break; } } }
                else { var lk = fx(Ly, "ADBE Linear Color Key2"); }
                var ch = fx(Ly, "ADBE Simple Choker"); setP(ch, "ADBE Simple Choker-0002", 1);
                try { fx(Ly, "ADBE Spill2"); } catch (e) {}
            } else if (kind == "cadrecentre" || kind == "cadrebas") {   // A14 : remplit la compo, garde le centre ou le bas
                var rr = Ly.sourceRectAtTime(t0, false); if (!rr.width) continue;
                var kk = Math.max(W / rr.width, H / rr.height) * 100;
                if (S.numKeys) { say(Ly.name + " a des images cles d'echelle : ignore.", true); continue; }
                S.setValue([kk, kk, 100]);
                tr.property("ADBE Anchor Point").setValue([rr.left + rr.width / 2, kind == "cadrebas" ? rr.top + rr.height : rr.top + rr.height / 2]);
                Po.setValue(kind == "cadrebas" ? [W / 2, H] : [W / 2, H / 2]);
            } else if (kind == "coinpin") {   // A15 : coins deformables, leger effet de carte posee
                var cp = fx(Ly, "ADBE Corner Pin"), rc = Ly.sourceRectAtTime(t0, false), m = rc.width * 0.04;
                setP(cp, "ADBE Corner Pin-0001", [rc.left + m, rc.top]); setP(cp, "ADBE Corner Pin-0002", [rc.left + rc.width - m * 0.3, rc.top + m]);
                setP(cp, "ADBE Corner Pin-0003", [rc.left, rc.top + rc.height]); setP(cp, "ADBE Corner Pin-0004", [rc.left + rc.width, rc.top + rc.height - m * 0.6]);
            } else if (kind == "eau") {   // A16 : ondulation lente de toute l'image
                var ww = fx(Ly, "ADBE Wave Warp");
                c6P(ww, /wave height|hauteur/i, Math.round(6 * u), PropertyValueType.OneD); c6P(ww, /wave width|largeur/i, Math.round(140 * u), PropertyValueType.OneD); c6P(ww, /wave speed|vitesse/i, 0.4, PropertyValueType.OneD);
            } else if (kind == "devantderriere") {   // A1 : media devant (ombre portee) + meme media floute et assombri derriere
                var bg = Ly.duplicate(); bg.name = uniq(c, Ly.name + " (derriere)"); bg.moveAfter(Ly);
                var rb = Ly.sourceRectAtTime(t0, false), kb = Math.max(W / rb.width, H / rb.height) * 110;
                try { var sb = T(bg).property("ADBE Scale"); while (sb.numKeys) sb.removeKey(1); sb.expression = ""; sb.setValue([kb, kb, 100]); T(bg).property("ADBE Position").setValue([W / 2, H / 2]); T(bg).property("ADBE Anchor Point").setValue([rb.left + rb.width / 2, rb.top + rb.height / 2]); } catch (e) {}
                var bb = fx(bg, "ADBE Gaussian Blur 2"); setP(bb, "ADBE Gaussian Blur 2-0001", Math.round(60 * u)); setP(bb, "ADBE Gaussian Blur 2-0003", 1);
                var bc = fx(bg, "ADBE Brightness & Contrast 2"); setP(bc, "ADBE Brightness & Contrast 2-0001", -35);
                shadow(Ly, 60, Math.round(14 * u), Math.round(30 * u), BK);
            }
            if (/^(zoom|chibi|fonduzoom|petitesecousse)/.test(kind)) { Ly.motionBlur = true; c.motionBlur = true; }
            out = Ly;
        }
        return out;
    }

    // ---- B : TRANSITIONS (calque d'effets centre sur la tete de lecture ; duree = champ Transition)
    function c6Trans(c, P, o, kind) {
        var u = v2u(c), W = c.width, H = c.height, d = Math.max(0.15, o.tdur || 0.25), cut = c.time, st = Math.max(0, cut - d / 2), en = st + d, i;
        var a = adjust(c, "MK Transition " + kind, st, d);
        ctrl(a, "slider", "MK Intensite", 100);
        var bell = function (prop, peak, base) {   // base -> pic sur la coupe -> base (accelere puis decelere)
            prop.setValueAtTime(st, base); prop.setValueAtTime(cut, peak); prop.setValueAtTime(en, base);
            try { var e1 = [new KeyframeEase(0, 75)]; prop.setTemporalEaseAtKey(1, e1, e1); prop.setTemporalEaseAtKey(3, e1, e1); var e2 = [new KeyframeEase(0, 5)]; prop.setTemporalEaseAtKey(2, e2, e2); } catch (e) {}
            try { prop.expression = 'value*' + E("MK Intensite") + '/100'; } catch (e) {}
        };
        var findP = function (ef, re, ty) { for (var k = 1; k <= ef.numProperties; k++) { var q = ef.property(k); if ((!ty || q.propertyValueType == ty) && re.test(q.name)) return q; } return null; };
        if (kind == "flashdist") {   // B2 : flash + deformation
            var td = fx(a, "ADBE Turbulent Displace"); setP(td, "ADBE Turbulent Displace-0003", Math.round(60 * u)); bell(td.property("ADBE Turbulent Displace-0002"), 140, 0);
            var ex = fx(a, "ADBE Exposure2"), ep = findP(ex, /^(exposure|exposition)$/i, PropertyValueType.OneD) || findP(ex, /expo/i, PropertyValueType.OneD);
            if (ep) bell(ep, 3.5, 0);
        } else if (kind == "bruit") {   // B3 : l'image se dissout dans du grain
            var nz = fx(a, "ADBE Noise"); setP(nz, "ADBE Noise-0002", 0); bell(nz.property("ADBE Noise-0001"), 100, 0);
            var t2 = fx(a, "ADBE Turbulent Displace"); setP(t2, "ADBE Turbulent Displace-0003", Math.round(8 * u)); bell(t2.property("ADBE Turbulent Displace-0002"), 60, 0);
        } else if (kind == "pellicule") {   // B4 : les images defilent verticalement comme une bobine
            var mt = fx(a, "ADBE Tile"); setP(mt, "ADBE Tile-0003", 100); setP(mt, "ADBE Tile-0005", 300); setP(mt, "ADBE Tile-0006", 1);
            var of = fx(a, "ADBE Offset"), op = of.property("ADBE Offset-0001");
            op.setValueAtTime(st, [W / 2, H / 2]); op.setValueAtTime(en, [W / 2, H / 2 + H]); try { op.setTemporalEaseAtKey(1, [new KeyframeEase(0, 80)], [new KeyframeEase(0, 80)]); op.setTemporalEaseAtKey(2, [new KeyframeEase(0, 80)], [new KeyframeEase(0, 80)]); } catch (e) {}
            var db = fx(a, "ADBE Motion Blur"); setP(db, "ADBE Motion Blur-0001", 0); bell(db.property("ADBE Motion Blur-0002"), Math.round(160 * u), 0);
        } else if (kind == "verre") {   // B5 : refraction a travers un verre bombe
            var bu = fx(a, "ADBE Bulge"); var bh = findP(bu, /horizontal radius|rayon horizontal/i), bv = findP(bu, /vertical radius|rayon vertical/i), bhh = findP(bu, /height|hauteur/i, PropertyValueType.OneD);
            try { if (bh) bh.setValue(W * 0.45); if (bv) bv.setValue(H * 0.45); } catch (e) {}
            if (bhh) bell(bhh, 3.5, 0);
            var gbv = fx(a, "ADBE Gaussian Blur 2"); setP(gbv, "ADBE Gaussian Blur 2-0003", 1); bell(gbv.property("ADBE Gaussian Blur 2-0001"), Math.round(14 * u), 0);
        } else if (kind == "oblique" || kind == "etirement") {   // B6 / B8 : Transformer (inclinaison ou etirement) + flou de mouvement propre
            var tf = fx(a, "ADBE Geometry2");
            if (kind == "oblique") { bell(tf.property("ADBE Geometry2-0005"), 45, 0); var tp = tf.property("ADBE Geometry2-0002"); tp.setValueAtTime(st, [W / 2, H / 2]); tp.setValueAtTime(cut - c.frameDuration, [W * 1.2, H / 2]); tp.setValueAtTime(cut, [-W * 0.2, H / 2]); tp.setValueAtTime(en, [W / 2, H / 2]); }
            else { setP(tf, "ADBE Geometry2-0011", 0); bell(tf.property("ADBE Geometry2-0004"), 320, 100); }
            setP(tf, "ADBE Geometry2-0009", 0); setP(tf, "ADBE Geometry2-0010", 270);
        } else if (kind == "decoupe") {   // B7 : moitie haute vers la gauche, moitie basse vers la droite (2 calques d'effets masques)
            var mk = function (L, y0, dir) {
                var m = L.property("ADBE Mask Parade").addProperty("ADBE Mask Atom"), sh = new Shape();
                sh.vertices = [[-10, y0], [W + 10, y0], [W + 10, y0 + H / 2], [-10, y0 + H / 2]]; sh.closed = true; m.property("ADBE Mask Shape").setValue(sh);
                var off = fx(L, "ADBE Offset").property("ADBE Offset-0001");
                off.setValueAtTime(st, [W / 2, H / 2]); off.setValueAtTime(en, [W / 2 + dir * W, H / 2]);
                try { off.setTemporalEaseAtKey(1, [new KeyframeEase(0, 85)], [new KeyframeEase(0, 85)]); off.setTemporalEaseAtKey(2, [new KeyframeEase(0, 85)], [new KeyframeEase(0, 85)]); } catch (e) {}
                var db2 = fx(L, "ADBE Motion Blur"); setP(db2, "ADBE Motion Blur-0001", 90); setP(db2, "ADBE Motion Blur-0002", Math.round(90 * u));
            };
            mk(a, 0, -1); var a2 = adjust(c, "MK Transition decoupe (bas)", st, d); mk(a2, H / 2, 1); a2.moveAfter(a);
        } else if (kind == "trippy") {   // B9 : miroir qui tourne + tourbillon
            var mi = fx(a, "ADBE Mirror"); setP(mi, "ADBE Mirror-0001", [W / 2, H / 2]);
            var ma = mi.property("ADBE Mirror-0002"); ma.setValueAtTime(st, 0); ma.setValueAtTime(en, 180);
            var tw = fx(a, "ADBE Twirl"); var ta = findP(tw, /angle/i); if (ta) bell(ta, 220, 0);
        } else if (kind == "chromatique") {   // B1 : aberration chromatique sur les calques selectionnes (Separation RVB animee autour de la coupe)
            a.remove();
            var s = c6Need(o, "Distorsion chromatique : selectionne les 2 plans de part et d'autre de la coupe.");
            for (i = 0; i < s.length; i++) {
                var L2 = s[i], had = false; try { had = !!L2.property("ADBE Effect Parade").property("MK RVB decalage"); } catch (e) {}
                if (!had) rgbSplit(c, L2);
                var dk = L2.property("ADBE Effect Parade").property("MK RVB decalage").property("ADBE Slider Control-0001");
                dk.setValueAtTime(st, 0); dk.setValueAtTime(cut, Math.round(60 * u)); dk.setValueAtTime(en, 0);
            }
            return s[0];
        } else if (kind == "glitchvideo" || kind == "encre") {   // B10 / B11 : tes transitions video (Assets trash) posees sur la coupe
            a.remove();
            var dir = new Folder(VC_LIB() + "/Assets trash/EFFETS/Transitions (autres)");
            if (!dir.exists) throw "Transitions video introuvables : " + dir.fsName + " (elles sont sur ton Google Drive, pas dans GitHub).";
            var all = dir.getFiles(kind == "encre" ? "INK*" : "Glitch*"); if (!all.length) throw "Aucun fichier de transition dans " + dir.fsName;
            var pick = all[Math.floor(Math.random() * all.length)], it = app.project.importFile(new ImportOptions(pick)), L3 = c.layers.add(it);
            L3.name = uniq(c, "MK " + (kind == "encre" ? "Encre " : "Glitch ") + pick.displayName);
            var r = L3.sourceRectAtTime(0, false), k3 = Math.max(W / r.width, H / r.height) * 100; T(L3).property("ADBE Scale").setValue([k3, k3]); T(L3).property("ADBE Position").setValue([W / 2, H / 2]);
            L3.startTime = Math.max(0, cut - it.duration / 2);
            if (kind == "glitchvideo") L3.blendingMode = BlendingMode.SCREEN;
            return L3;
        }
        return a;
    }

    // ---- C : DOCUMENTAIRE
    function c6Doc(c, P, o, kind) {
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, D = o.dur + 2.5, i, k, out = null;
        var acc = P.acc;
        if (kind == "frise") {   // v8.1 : une ligne du Texte = une date. Duree imposee repartie entre les dates (glissement puis attente), puis 5 s figees a la fin
            var labs = (o.L && o.L.length > 1) ? o.L : ["2010", "2015", "2020", "2025"], n = Math.min(12, labs.length), gap = Math.round(W * 0.28), y = H * 0.55;
            var QF = vcAsk("frise", "Frise chronologique", [{ k: "tot", l: "Duree de l'animation (s, sans la fin)", t: "num", d: Math.max(4, n * 2) }, { k: "fin", l: "Temps fige a la fin (s)", t: "num", d: 5 },
                { k: "cLigne", l: "Couleur de la ligne", t: "color", d: WH }, { k: "cPoint", l: "Couleur des points", t: "color", d: acc }, { k: "cTexte", l: "Couleur des dates", t: "color", d: WH }]);
            var tot = Math.max(1, QF.tot), seg = tot / n, mv = Math.min(0.8, seg * 0.5);   // par date : glissement (mv) puis attente (seg - mv)
            D = tot + Math.max(0, QF.fin);
            var nl = c.layers.addNull(); nl.name = uniq(c, "MK Frise"); T(nl).property("ADBE Position").setValue([W / 2, y]); timeRange(nl, c, t0, D);
            var bar = v2Shape(c, "MK Frise barre");
            var dots = grp(bar, "points"); for (k = 0; k < n; k++) { ellipse(dots, [30 * u, 30 * u], [k * gap, 0]); } stroke(dots, QF.cLigne, 5 * u); fill(dots, QF.cPoint);   // points au-dessus de la ligne
            var gb = grp(bar, "ligne"); rect(gb, [gap * (n - 1) + W * 2, Math.round(6 * u)], [gap * (n - 1) / 2, 0]); fill(gb, QF.cLigne);
            bar.parent = nl; T(bar).property("ADBE Position").setValue([0, 0]); timeRange(bar, c, t0, D); bar.moveAfter(nl);
            for (k = 0; k < n; k++) {
                var tx = v2Text(c, labs[k], { size: 54 * u, fill: QF.cTexte, stroke: BK, sw: 6 * u, name: "MK Frise " + (k + 1), pos: [W / 2 + k * gap, y + 70 * u] });
                tx.parent = nl; T(tx).property("ADBE Scale").expression = POP(String((k * seg + 0.1).toFixed(2))); timeRange(tx, c, t0, D);
            }
            var pp = T(nl).property("ADBE Position");
            pp.setValueAtTime(t0, [W / 2, y]);
            for (k = 1; k < n; k++) { var ts = t0 + k * seg; pp.setValueAtTime(ts - mv, [W / 2 - (k - 1) * gap, y]); pp.setValueAtTime(ts, [W / 2 - k * gap, y]); }
            for (k = 1; k <= pp.numKeys; k++) try { pp.setTemporalEaseAtKey(k, [new KeyframeEase(0, 80)], [new KeyframeEase(0, 80)]); } catch (e) {}
            T(nl).property("ADBE Opacity").expression = V2_IO;
            return nl;
        }
        if (kind == "ordi") {   // C2 : la video joue dans un ecran de bureau
            var s = c6NeedSlot(c, o, 1, c.width, c.height, "video dans l'ecran");
            var sw = Math.round(W * 0.62), shh = Math.round(sw * 9 / 16), cx = W / 2, cy = H * 0.44, bz = Math.round(18 * u);
            var mon = v2ShapeAt(c, "MK Ecran", [cx, cy]);
            var gs = grp(mon, "pied"); path(gs, [[-sw * 0.12, shh / 2 + bz + sw * 0.13], [sw * 0.12, shh / 2 + bz + sw * 0.13], [sw * 0.05, shh / 2 + bz], [-sw * 0.05, shh / 2 + bz]], true); fill(gs, [0.75, 0.76, 0.8]);
            var gbz = grp(mon, "cadre"); rect(gbz, [sw + bz * 2, shh + bz * 2 + 40 * u], [0, 20 * u], 14 * u); fill(gbz, [0.86, 0.87, 0.9]);
            var gsc = grp(mon, "ecran"); rect(gsc, [sw + bz * 2, shh + bz * 2], [0, 0], 14 * u); fill(gsc, [0.05, 0.05, 0.06]);
            T(mon).property("ADBE Scale").expression = POP("0"); shadow(mon, 50, 14 * u, 30 * u);
            timeRange(mon, c, t0, D);
            var L = s[0]; coverRect(c, L, cx - sw / 2, cy - shh / 2, sw, shh);
            var mm = c.layers.addShape(); mm.name = uniq(c, "MK Ecran zone"); var gm = grp(mm, "zone"); rect(gm, [sw, shh], [cx, cy], 4 * u); fill(gm, WH);
            T(mm).property("ADBE Anchor Point").setValue([0, 0]); T(mm).property("ADBE Position").setValue([0, 0]);
            mm.parent = mon; timeRange(mm, c, t0, D); L.moveBefore(mon); setMatte(L, mm);
            try { T(L).property("ADBE Scale").expression = 'var t=time-' + t0.toFixed(3) + '; var x=Math.min(1,Math.max(0,t/0.18))-1; var f=t<0?0:1+2.3*x*x*x+1.3*x*x; value*f'; } catch (e) {}
            return mon;
        }
        if (kind == "encadre") {   // C3 : image couleur encadree, fond noir et blanc floute derriere
            var s3 = c6NeedSlot(c, o, 1, c.width, c.height, "capture ou video");
            for (i = 0; i < s3.length; i++) {
                var L3 = s3[i], bg = L3.duplicate(); bg.name = uniq(c, L3.name + " (fond N&B)"); bg.moveAfter(L3);
                var rb = L3.sourceRectAtTime(t0, false), kb = Math.max(W / rb.width, H / rb.height) * 108;
                try { var sb = T(bg).property("ADBE Scale"); while (sb.numKeys) sb.removeKey(1); sb.expression = ""; sb.setValue([kb, kb, 100]); T(bg).property("ADBE Anchor Point").setValue([rb.left + rb.width / 2, rb.top + rb.height / 2]); T(bg).property("ADBE Position").setValue([W / 2, H / 2]); } catch (e) {}
                fx(bg, "ADBE Black&White"); var bl = fx(bg, "ADBE Gaussian Blur 2"); setP(bl, "ADBE Gaussian Blur 2-0001", Math.round(30 * u)); setP(bl, "ADBE Gaussian Blur 2-0003", 1);
                var bc = fx(bg, "ADBE Brightness & Contrast 2"); setP(bc, "ADBE Brightness & Contrast 2-0001", -30);
                var kf = Math.min(W * 0.72 / rb.width, H * 0.72 / rb.height) * 100;
                try { var sf = T(L3).property("ADBE Scale"); while (sf.numKeys) sf.removeKey(1); sf.expression = ""; sf.setValue([kf, kf, 100]); T(L3).property("ADBE Anchor Point").setValue([rb.left + rb.width / 2, rb.top + rb.height / 2]); T(L3).property("ADBE Position").setValue([W / 2, H / 2]); } catch (e) {}
                frameCard(c, L3, WH);
                out = L3;
            }
            return out;
        }
        if (kind == "tweet") {   // C4 : carte de post (pseudo / @compte / texte)
            var nm = v2L(o, 0, "exemple"), hd = v2L(o, 1, "exemple"), body = v2L(o, 2, "exemple");
            var cw = Math.round(Math.min(W * 0.8, 900 * u)), pos = [W / 2, H / 2];
            var bt = v2Text(c, wrapText(body, 42), { size: 36 * u, fill: [0.08, 0.08, 0.1], just: ParagraphJustification.LEFT_JUSTIFY, anchor: "left-top", name: "MK Post texte", pos: [pos[0] - cw / 2 + 40 * u, pos[1] - 10 * u] });
            var bh = bt.sourceRectAtTime(t0, false).height, ch = Math.round(bh + 190 * u);
            var card = v2ShapeAt(c, "MK Post", [pos[0], pos[1] + bh / 2 - 30 * u]);
            var ga = grp(card, "avatar"); ellipse(ga, [80 * u, 80 * u], [-cw / 2 + 80 * u, -ch / 2 + 70 * u]); fill(ga, acc);
            var gc = grp(card, "carte"); rect(gc, [cw, ch], [0, 0], 24 * u); fill(gc, WH);
            shadow(card, 40, 10 * u, 30 * u); bt.moveBefore(card);
            var tn = v2Text(c, nm, { size: 38 * u, fill: [0.08, 0.08, 0.1], just: ParagraphJustification.LEFT_JUSTIFY, anchor: "left-center", name: "MK Post pseudo", pos: [pos[0] - cw / 2 + 140 * u, pos[1] + bh / 2 - 30 * u - ch / 2 + 52 * u] });
            var th = v2Text(c, hd, { size: 28 * u, fill: [0.42, 0.45, 0.5], just: ParagraphJustification.LEFT_JUSTIFY, anchor: "left-center", name: "MK Post compte", pos: [pos[0] - cw / 2 + 140 * u, pos[1] + bh / 2 - 30 * u - ch / 2 + 92 * u] });
            var ls = [bt, tn, th];
            for (k = 0; k < ls.length; k++) { ls[k].parent = card; timeRange(ls[k], c, t0, D); }
            T(card).property("ADBE Scale").expression = POP("0"); T(card).property("ADBE Opacity").expression = FADE_OUT; timeRange(card, c, t0, D);
            return card;
        }
        if (kind == "citation") {   // C5 : citation plein ecran, mot a mot, sur fond sombre
            var bgq = v2Solid(c, [0.05, 0.05, 0.06], "MK Citation fond", t0, D); T(bgq).property("ADBE Opacity").expression = V2_IO;
            var q = v2Text(c, "« " + wrapText(v2L(o, 0, "exemple"), 26) + " »", { size: 74 * u, fill: WH, name: "MK Citation", pos: [W / 2, H / 2] });
            var nw = String(v2L(o, 0, "exemple")).split(/\s+/).length + 2;
            var am = textAnimator(q, "Mot a mot"); animProp(am, "ADBE Text Opacity", 0); var sm = fullSelector(am);
            try { sm.property("ADBE Text Range Advanced").property("ADBE Text Range Type2").setValue(3); } catch (e) {}
            sm.property("ADBE Text Percent Start").expression = 'Math.min(100,100*(Math.floor(Math.max(0,time-inPoint-0.2)*4)+1)/' + nw + ')';
            T(q).property("ADBE Opacity").expression = 'linear(outPoint-time,0,0.2,0,100)';
            var au = v2L(o, 1, ""); if (au) { var ta = v2Text(c, "— " + au, { size: 40 * u, fill: acc, name: "MK Citation auteur", pos: [W / 2, H / 2 + q.sourceRectAtTime(t0, false).height / 2 + 70 * u] }); T(ta).property("ADBE Opacity").expression = 'Math.min(linear(time-inPoint,1,1.3,0,100),linear(outPoint-time,0,0.2,0,100))'; timeRange(ta, c, t0, D); }
            timeRange(q, c, t0, D);
            return q;
        }
        if (kind == "comparaison") {   // C6 : 2 plans coupes en diagonale par un bord dechire, chiffres 1 et 2
            var s6 = c6NeedSlot(c, o, 2, c.width, c.height, "plan a comparer");
            if (s6.length < 2) throw "Comparaison : selectionne 2 calques (le 1er a gauche, le 2e a droite).";
            var pts = [], nseg = 40, jag = W * 0.012;
            for (k = 0; k <= nseg; k++) { var yy = H * k / nseg, xx = W * 0.56 - (W * 0.12) * k / nseg + (Math.random() - 0.5) * jag * 2; pts.push([xx, yy]); }
            for (i = 0; i < 2; i++) {
                var Lc = s6[i], zone = c.layers.addShape(); zone.name = uniq(c, "MK Comparaison zone " + (i + 1));
                var v = []; if (i == 0) { v.push([-20, -20]); for (k = 0; k <= nseg; k++) v.push(pts[k]); v.push([-20, H + 20]); } else { v.push([W + 20, -20]); for (k = 0; k <= nseg; k++) v.push(pts[k]); v.push([W + 20, H + 20]); }
                var gz = grp(zone, "zone"); path(gz, v, true); fill(gz, WH);
                T(zone).property("ADBE Anchor Point").setValue([0, 0]); T(zone).property("ADBE Position").setValue([0, 0]);
                zone.inPoint = Lc.inPoint; zone.outPoint = Lc.outPoint; setMatte(Lc, zone);
            }
            var edge = v2Shape(c, "MK Comparaison bord"), ge = grp(edge, "bord"); path(ge, pts, false); stroke(ge, WH, Math.round(10 * u)); drawOn2(ge, '0', '0.3');
            timeRange(edge, c, t0, D);
            for (i = 0; i < 2; i++) { var nb = v2Text(c, String(i + 1), { size: 150 * u, fill: WH, stroke: BK, sw: 10 * u, name: "MK Comparaison " + (i + 1), pos: [i ? W * 0.8 : W * 0.2, H * 0.2] }); T(nb).property("ADBE Scale").expression = POP(String(0.25 + i * 0.12)); timeRange(nb, c, t0, D); }
            return edge;
        }
        if (kind == "speedrun") {   // C7 : chrono, WR / PB, compteur d'etoiles
            var fp = pickFont(FONT_MONO), x0 = 40 * u, y0 = 60 * u;
            var tm = v2Text(c, "0:00:00.00", { size: 64 * u, font: fp, fill: [0.4, 1, 0.5], stroke: BK, sw: 6 * u, just: ParagraphJustification.LEFT_JUSTIFY, anchor: "left-top", name: "MK Speedrun chrono", pos: [x0, y0] });
            ctrl(tm, "slider", "MK Depart (s)", 0); ctrl(tm, "slider", "MK Vitesse", 1);
            tm.property("ADBE Text Properties").property("ADBE Text Document").expression = 'var s=Math.max(0,(time-inPoint)*effect("MK Vitesse")(1)+effect("MK Depart (s)")(1)); var h=Math.floor(s/3600), m=Math.floor(s/60)%60, x=s%60; function z(n){return (n<10?"0":"")+n;} h+":"+z(m)+":"+z(Math.floor(x))+"."+z(Math.floor((x%1)*100))';
            var wr = v2Text(c, "WR = " + v2L(o, 0, "38:58") + "\rPB = " + v2L(o, 1, "39:06"), { size: 34 * u, font: fp, fill: WH, stroke: BK, sw: 4 * u, just: ParagraphJustification.LEFT_JUSTIFY, anchor: "left-top", name: "MK Speedrun WR", pos: [x0, y0 + 90 * u] });
            var st = v2Text(c, "★ × 0", { size: 52 * u, fill: [1, 0.85, 0.15], stroke: BK, sw: 6 * u, just: ParagraphJustification.LEFT_JUSTIFY, anchor: "left-top", name: "MK Speedrun etoiles", pos: [x0, y0 + 190 * u] });
            ctrl(st, "slider", "MK Etoiles", 0);
            st.property("ADBE Text Properties").property("ADBE Text Document").expression = '"★ × "+Math.round(effect("MK Etoiles")(1))';
            var ls7 = [tm, wr, st]; for (k = 0; k < 3; k++) { T(ls7[k]).property("ADBE Opacity").expression = V2_IO; timeRange(ls7[k], c, t0, Math.max(D, c.duration - t0)); }
            return tm;
        }
        if (kind == "silhouette") {   // C8 : perso en silhouette noire + "?" puis revelation avec flash (apres la Duree)
            // v5.9 : chaque objet selectionne devient noir, avec un "?" a sa taille et a sa place (au-dessus de lui)
            var s8 = c6Need(o, "Silhouette : selectionne d'abord le ou les objets (PNG detoures)."), tr8 = t0 + Math.max(0.6, o.dur);
            var QS = vcAsk("silhouette", "Silhouette ?", [{ k: "style", l: "Symbole", t: "select", o: ["? ecrit (texte)", "Image 1 : ? plein", "Image 2 : ? arrondi", "Image 3 : oeil barre", "Ton image (PNG)", "Aucun symbole"], d: 1 },
                { k: "png", l: "Ton image (si \"Ton image\")", t: "file", d: "" }, { k: "taille", l: "Taille du symbole (%)", t: "num", d: 100 }], "Images 1 a 3 : 2 - Bibliotheque\\Assets Numiss\\03 Elements PNG\\silhouette 1/2/3.png");
            for (var i8 = 0; i8 < s8.length; i8++) {
                var L8 = s8[i8], ck = c7Ctrl(L8, "check", "MK Silhouette", 1);
                var f8 = fx(L8, "ADBE Fill"), f8n = c7Name(L8, "MK Silhouette noire"); f8.name = f8n; f8 = L8.property("ADBE Effect Parade").property(f8n); setP(f8, "ADBE Fill-0002", c4([0.02, 0.02, 0.03]));
                var ckn = ck.name, fo = c6P(f8, /opacit/i, undefined, PropertyValueType.OneD);
                if (fo) fo.expression = '(time<' + tr8.toFixed(3) + '&&effect(' + c7Q(ckn) + ')(1))?' + (fo.hasMax ? fo.maxValue : 100) + ':0';
                var bx8 = c7Box(c, L8, t0), qs = bx8 ? Math.max(60 * u, Math.min(bx8.h * 0.62, bx8.w * 0.9)) : 260 * u;
                qs *= Math.max(10, QS.taille) / 100; var qp = bx8 ? [bx8.cx, bx8.cy] : selPos(c), qm = null;
                if (QS.style >= 1 && QS.style <= 4) { qm = QS.style == 4 ? m9Img(c, QS.png, "MK Silhouette ? " + L8.name, t0, tr8 - t0) : numLayer(c, "03 Elements PNG", "silhouette " + QS.style, "MK Silhouette ? " + L8.name, t0, tr8 - t0, false); if (qm) vcFit(c, qm, qp[0], qp[1], qs, qs, false, false); }
                if (!qm && QS.style != 5) qm = v2Text(c, "?", { size: qs, fill: WH, stroke: BK, sw: Math.max(4, qs * 0.045), name: "MK Silhouette ? " + L8.name, pos: qp });
                if (qm) {
                T(qm).property("ADBE Scale").expression = POP("0.1"); timeRange(qm, c, t0, tr8 - t0); qm.moveBefore(L8);
                if (L8.parent) { qm.parent = L8; } }
            }
            flashAt(c, WH, tr8, 0.3);
            return s8[0];
        }
        if (kind == "commentaire") {   // C9 : champ de commentaire qui se remplit lettre par lettre
            var cw9 = Math.round(Math.min(W * 0.86, 1000 * u)), p9 = [W / 2, H * 0.5];
            var box = v2ShapeAt(c, "MK Commentaire", p9);
            var gav = grp(box, "avatar"); ellipse(gav, [64 * u, 64 * u], [-cw9 / 2 + 50 * u, -30 * u]); fill(gav, acc);
            var gl = grp(box, "ligne"); rect(gl, [cw9 - 120 * u, 3 * u], [30 * u, 0]); fill(gl, [0.6, 0.6, 0.65]);
            var gb1 = grp(box, "bouton"); rect(gb1, [300 * u, 56 * u], [cw9 / 2 - 170 * u, 70 * u], 28 * u); fill(gb1, [0.2, 0.45, 0.95]);
            var gbg = grp(box, "fond"); rect(gbg, [cw9, 230 * u], [0, 15 * u], 20 * u); fill(gbg, [0.07, 0.07, 0.08]);
            timeRange(box, c, t0, D); T(box).property("ADBE Opacity").expression = V2_IO;
            var t9 = v2Text(c, v2L(o, 0, "exemple"), { size: 36 * u, fill: WH, just: ParagraphJustification.LEFT_JUSTIFY, anchor: "left-bottom", name: "MK Commentaire texte", pos: [p9[0] - cw9 / 2 + 110 * u, p9[1] - 12 * u] });
            v2Reveal(t9, 0.3, 18);
            var b9 = v2Text(c, "Ajouter un commentaire", { size: 26 * u, fill: WH, name: "MK Commentaire bouton", pos: [p9[0] + cw9 / 2 - 170 * u, p9[1] + 70 * u] });
            var a9 = v2Text(c, "Annuler", { size: 26 * u, fill: [0.8, 0.8, 0.85], name: "MK Commentaire annuler", pos: [p9[0] + cw9 / 2 - 400 * u, p9[1] + 70 * u] });
            var ls9 = [t9, b9, a9]; for (k = 0; k < 3; k++) { ls9[k].parent = box; T(ls9[k]).property("ADBE Opacity").expression = V2_IO; timeRange(ls9[k], c, t0, D); }
            return box;
        }
        if (kind == "cartontitre") {   // C10 : image passee en noir et blanc assombri + gros titre
            var ad = adjust(c, "MK Carton N&B", t0, D); fx(ad, "ADBE Black&White"); var bc2 = fx(ad, "ADBE Brightness & Contrast 2"); setP(bc2, "ADBE Brightness & Contrast 2-0001", -40); setP(bc2, "ADBE Brightness & Contrast 2-0002", 15);
            T(ad).property("ADBE Opacity").expression = V2_IO;
            var QC = vcAsk("cartontitre", "Carton titre N&B", [{ k: "c1", l: "Couleur du texte", t: "color", d: [1, 0.6, 0.12] }, { k: "c2", l: "Couleur du degrade (bas du texte)", t: "color", d: [1, 0.85, 0.3] }]);
            var tt = v2Text(c, wrapText(v2L(o, 0, "EXEMPLE").toUpperCase(), 14), { size: 150 * u, fill: QC.c1, stroke: WH, sw: 0, name: "MK Carton titre", pos: [W / 2, H / 2] });
            var ag = textAnimator(tt, "Degrade"); animProp(ag, "ADBE Text Fill Color", c4(QC.c2)); var sg = fullSelector(ag); try { sg.property("ADBE Text Range Advanced").property("ADBE Text Range Shape").setValue(3); } catch (e) {}
            T(tt).property("ADBE Scale").expression = POP("0.05"); shadow(tt, 60, 8 * u, 20 * u); timeRange(tt, c, t0, D);
            return tt;
        }
        if (kind == "metronome") {   // C11 : pendule qui bat la mesure (MK BPM) + petit flash a chaque temps
            var pv = [W / 2, H * 0.22], len = H * 0.5;
            var pe = v2ShapeAt(c, "MK Metronome", pv); ctrl(pe, "slider", "MK BPM", 100); ctrl(pe, "slider", "MK Angle max", 28);
            var gwh = grp(pe, "reflet poids"); rect(gwh, [60 * u, 10 * u], [0, len * 0.55 - 12 * u], 5 * u); fill(gwh, [1, 0.93, 0.7]);
            var gw = grp(pe, "poids"); rect(gw, [74 * u, 50 * u], [0, len * 0.55], 8 * u); stroke(gw, [0.45, 0.32, 0.08], 3 * u); fill(gw, [0.93, 0.74, 0.3]);
            var gp = grp(pe, "pivot"); ellipse(gp, [26 * u, 26 * u], [0, 0]); stroke(gp, [0.3, 0.3, 0.33], 3 * u); fill(gp, [0.9, 0.9, 0.93]);
            var gr = grp(pe, "tige"); path(gr, [[0, 0], [0, len]], false); roundCap(stroke(gr, [0.82, 0.84, 0.88], 9 * u)); var gr2 = grp(pe, "tige ombre"); path(gr2, [[3 * u, 0], [3 * u, len]], false); stroke(gr2, [0.35, 0.37, 0.42], 4 * u);
            T(pe).property("ADBE Rotate Z").expression = 'var b=effect("MK BPM")(1)/60; effect("MK Angle max")(1)*Math.sin((time-inPoint)*b*Math.PI)';
            var bs = v2Shape(c, "MK Metronome socle"), base = [[pv[0] - 160 * u, pv[1] + len + 40 * u], [pv[0] + 160 * u, pv[1] + len + 40 * u], [pv[0] + 70 * u, pv[1] - 40 * u], [pv[0] - 70 * u, pv[1] - 40 * u]];
            var gtk = grp(bs, "graduations"); for (var q = -4; q <= 4; q++) { var an = q * 7 * Math.PI / 180, rr = len * 0.92; path(gtk, [[pv[0] + Math.sin(an) * rr, pv[1] + Math.cos(an) * rr], [pv[0] + Math.sin(an) * (rr - (q % 2 ? 14 : 26) * u), pv[1] + Math.cos(an) * (rr - (q % 2 ? 14 : 26) * u)]], false); }
            stroke(gtk, [0.95, 0.88, 0.7], 3 * u);
            var gin = grp(bs, "panneau"); path(gin, [[pv[0] - 120 * u, pv[1] + len + 20 * u], [pv[0] + 120 * u, pv[1] + len + 20 * u], [pv[0] + 52 * u, pv[1] - 10 * u], [pv[0] - 52 * u, pv[1] - 10 * u]], true); fill(gin, [0.25, 0.14, 0.08]);
            var ghl = grp(bs, "reflet bois"); path(ghl, [[pv[0] - 150 * u, pv[1] + len + 34 * u], [pv[0] - 130 * u, pv[1] + len + 34 * u], [pv[0] - 58 * u, pv[1] - 32 * u], [pv[0] - 64 * u, pv[1] - 32 * u]], true); fill(ghl, [0.68, 0.45, 0.26]);
            var gs2 = grp(bs, "socle"); path(gs2, base, true); stroke(gs2, [0.16, 0.09, 0.05], 4 * u); fill(gs2, [0.5, 0.3, 0.16]);
            shadow(bs, 45, 10 * u, 22 * u); shadow(pe, 35, 6 * u, 10 * u);
            bs.moveAfter(pe); timeRange(pe, c, t0, D); timeRange(bs, c, t0, D);
            return pe;
        }
        return null;
    }

    function sfxKey(name) {   // nom d'action -> famille de son ("" : pas de son)
        if (/^v2_tx_(glitchvideo|encre)/.test(name)) return "";
        if (/^v2_tx_/.test(name)) return "whoosh";
        if (/^censure/.test(name)) return "bip";
        var k = String(name).replace(/^v2_(sk|tr|doc|ap|se|te|tf|vi)_/, "");
        return SFX_KIND[k] || "";
    }
    var SFX_KIND = {
        boom: "pop", pop: "pop", chibipop: "pop", chibicentre: "pop", zoomclean: "pop", impact: "titre", titre: "titre", chapitre: "titre",
        cartontitre: "titre", question: "titre", whip: "whoosh", zoomradial: "whoosh", tourbillon: "whoosh", volet: "whoosh", flash: "whoosh",
        glitch: "glitch", pixel: "whoosh", transition: "whoosh", censure: "bip",
        shakeblur: "pop", loann: "pop", auto_d: "whoosh", auto_d_rapide: "whoosh", auto_zoom: "whoosh", auto_loupe: "whoosh", auto_pelld: "whoosh", auto_pellh: "whoosh", slide_g: "whoosh", slide_d: "whoosh", slide_h: "whoosh", slide_b: "whoosh", slide_hg: "whoosh", slide_hd: "whoosh", slide_bg: "whoosh", slide_bd: "whoosh", spin_g: "whoosh", spin_d: "whoosh", zoom_in: "whoosh", zoom_out: "whoosh", whip_g: "whoosh", whip_d: "whoosh", whip_h: "whoosh", whip_b: "whoosh", wipe1: "whoosh", wipe2: "whoosh", wipe3: "whoosh", wipe4: "whoosh", wipe5: "whoosh", good1: "pop", good2: "pop", good3: "pop", good4: "pop", good5: "pop", bad1: "pop", bad2: "pop", bad3: "pop", bad4: "pop", bad5: "pop", cta: "pop"
    };
    function sfxAuto(c, cat, t) {
        var dir = new Folder(VC_LIB() + "/Assets trash/SOUNDS/Sounds Effects");
        if (!dir.exists) return "";
        var pat = { pop: /^Pop/i, titre: /^Titre \(mini\)/i, whoosh: /^W(h)?oosh/i, glitch: /^Glitch/i, bip: /^Bip censure/i }[cat];
        if (!pat) return "";
        var fs = dir.getFiles(), cand = []; for (var i = 0; i < fs.length; i++) if (fs[i] instanceof File && pat.test(fs[i].name)) cand.push(fs[i]);
        if (!cand.length) return "";
        var f = cand[Math.floor(Math.random() * cand.length)], it = null;
        for (var j = 1; j <= app.project.numItems && !it; j++) { var pi = app.project.item(j); try { if (pi instanceof FootageItem && pi.file && pi.file.fsName == f.fsName) it = pi; } catch (e) {} }
        if (!it) it = app.project.importFile(new ImportOptions(f));
        var L = c.layers.add(it); L.name = uniq(c, "MK Son " + f.displayName);
        L.startTime = Math.max(0, cat == "whoosh" ? t - Math.min(0.35, it.duration * 0.45) : t);
        L.label = 6; L.moveToEnd();
        return f.displayName;
    }

    // ================================================================ v5.9 : CATALOGUE 7 (tes presets perso P24-P53 + C8 + A2)
    // Temps en images a 30 i/s (calees sur la grille de la compo). x / y = decalage en % de la largeur / hauteur de la compo.
    // s, sx, sy = % de l'echelle ACTUELLE du calque ; r, rx, ry = degres ajoutes ; o = % de l'opacite actuelle.
    function c7T(c, t0, f) { var fd = c.frameDuration, t = t0 + f / 30; return Math.round(t / fd) * fd; }
    function c7Lerp(ch, f) {
        if (f <= ch[0][0]) return ch[0][1];
        for (var i = 1; i < ch.length; i++) if (f <= ch[i][0]) { var a = ch[i - 1], b = ch[i], t = (f - a[0]) / Math.max(1e-4, b[0] - a[0]); return a[1] + (b[1] - a[1]) * t; }
        return ch[ch.length - 1][1];
    }
    function c7Union(k, names) {
        var m = {}, r = [], i, j;
        for (i = 0; i < names.length; i++) if (k[names[i]]) for (j = 0; j < k[names[i]].length; j++) m[k[names[i]][j][0]] = 1;
        for (i in m) if (m.hasOwnProperty(i)) r.push(parseFloat(i));
        r.sort(function (a, b) { return a - b; });
        return r;
    }
    function c7Q(s) { return '"' + String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\r\n|\r|\n/g, "\\r") + '"'; }
    // nom d'effet unique sur le calque (les expressions visent l'effet par son nom)
    function c7Name(L, base) {
        var fp = L.property("ADBE Effect Parade"), n = base, k = 1;
        while (fp.property(n)) { k++; n = base + " " + k; }
        return n;
    }
    function c7Ctrl(L, type, base, val) { var n = c7Name(L, base), e = ctrl(L, type, n, val); e.name = n; return e; }
    // cles avec aisance : "doux" (aisance 33 %), "sk" (depart franc, arrivee tres freinee), "skout" (depart freine, sortie franche), "lin", "hold"
    function c7Keys(c, prop, t0, list, ease) {
        try { prop.expression = ""; } catch (e) {}
        var ty = prop.propertyValueType, n = (ty == PropertyValueType.ThreeD) ? 3 : ((ty == PropertyValueType.TwoD) ? 2 : 1), ts = [], last = -1, i;
        for (i = 0; i < list.length; i++) { var t = c7T(c, t0, list[i][0]); if (t <= last) t = last + c.frameDuration; prop.setValueAtTime(t, list[i][1]); ts.push(t); last = t; }
        var mk = function (inf) { var a = []; for (var d = 0; d < n; d++) a.push(new KeyframeEase(0, inf)); return a; };
        for (i = 0; i < ts.length; i++) {
            var idx = prop.nearestKeyIndex(ts[i]), first = (i == 0), lastK = (i == ts.length - 1);
            try {
                if (ease == "lin") prop.setInterpolationTypeAtKey(idx, KeyframeInterpolationType.LINEAR, KeyframeInterpolationType.LINEAR);
                else if (ease == "hold") prop.setInterpolationTypeAtKey(idx, KeyframeInterpolationType.HOLD, KeyframeInterpolationType.HOLD);
                else {
                    prop.setInterpolationTypeAtKey(idx, KeyframeInterpolationType.BEZIER, KeyframeInterpolationType.BEZIER);
                    var inI = 33.33, outI = 33.33;
                    if (ease == "sk") { inI = lastK ? 90 : 45; outI = 45; }
                    else if (ease == "skout") { outI = first ? 90 : 45; inI = 45; }
                    prop.setTemporalEaseAtKey(idx, mk(inI), mk(outI));
                    if (ease == "sk" && first) prop.setInterpolationTypeAtKey(idx, prop.keyInInterpolationType(idx), KeyframeInterpolationType.LINEAR);
                    if (ease == "skout" && lastK) prop.setInterpolationTypeAtKey(idx, KeyframeInterpolationType.LINEAR, prop.keyOutInterpolationType(idx));
                }
            } catch (e) {}
        }
        return ts;
    }
    // anime un calque d'apres une fiche { k: {s, sx, sy, r, rx, ry, x, y, o}, e: aisance, loop: boucle }
    function c7Anim(c, L, t0, spec) {
        var k = spec.k, e = spec.e || "doux", tr = T(L), W = c.width, H = c.height, i, f, list, P;
        var loop = function (p) { if (spec.loop) try { p.expression = 'loopOut("cycle")'; } catch (er) {} };
        if (k.s || k.sx || k.sy) {
            P = tr.property("ADBE Scale"); var v = P.valueAtTime(t0, false), fr = c7Union(k, ["s", "sx", "sy"]); list = [];
            for (i = 0; i < fr.length; i++) {
                f = fr[i]; var s = (k.s ? c7Lerp(k.s, f) : 100) / 100, sx = (k.sx ? c7Lerp(k.sx, f) : 100) / 100, sy = (k.sy ? c7Lerp(k.sy, f) : 100) / 100;
                var nv = v.slice(0); nv[0] = v[0] * s * sx; nv[1] = v[1] * s * sy; list.push([f, nv]);
            }
            c7Keys(c, P, t0, list, e); loop(P);
        }
        var addR = function (ch, mn) {
            if (!k[ch]) return; P = tr.property(mn); var r0 = P.valueAtTime(t0, false); list = [];
            for (i = 0; i < k[ch].length; i++) list.push([k[ch][i][0], r0 + k[ch][i][1]]);
            c7Keys(c, P, t0, list, e); loop(P);
        };
        addR("r", "ADBE Rotate Z"); addR("rx", "ADBE Rotate X"); addR("ry", "ADBE Rotate Y");
        if (k.x || k.y) {
            P = tr.property("ADBE Position");
            if (P.dimensionsSeparated) {
                var sep = [["x", "ADBE Position_0", W], ["y", "ADBE Position_1", H]];
                for (var d = 0; d < 2; d++) {
                    var ch = k[sep[d][0]]; if (!ch) continue;
                    var PD = tr.property(sep[d][1]), b0 = PD.valueAtTime(t0, false); list = [];
                    for (i = 0; i < ch.length; i++) list.push([ch[i][0], b0 + ch[i][1] * sep[d][2] / 100]);
                    c7Keys(c, PD, t0, list, e); loop(PD);
                }
            } else {
                var p0 = P.valueAtTime(t0, false), fr2 = c7Union(k, ["x", "y"]); list = [];
                for (i = 0; i < fr2.length; i++) { f = fr2[i]; var q = p0.slice(0); q[0] += (k.x ? c7Lerp(k.x, f) : 0) * W / 100; q[1] += (k.y ? c7Lerp(k.y, f) : 0) * H / 100; list.push([f, q]); }
                c7Keys(c, P, t0, list, e); loop(P);
            }
        }
        if (k.o) {
            P = tr.property("ADBE Opacity"); var o0 = P.valueAtTime(t0, false); if (o0 < 1) o0 = 100; list = [];
            for (i = 0; i < k.o.length; i++) list.push([k.o[i][0], o0 * k.o[i][1] / 100]);
            c7Keys(c, P, t0, list, e === "skout" ? "lin" : e);
        }
    }
    // ancre en bas au centre sans deplacer le calque (pour les arrivees qui poussent du sol)
    function c7AnchorBottom(c, L, t0) {
        var tr = T(L), A = tr.property("ADBE Anchor Point"), Po = tr.property("ADBE Position"), S = tr.property("ADBE Scale"), R = tr.property("ADBE Rotate Z");
        if (A.numKeys || A.expression || Po.numKeys || Po.dimensionsSeparated || R.valueAtTime(t0, false) != 0) return false;
        var r = L.sourceRectAtTime(t0, false); if (!r.height) return false;
        var a = A.value, p = Po.value, s = S.value, na = a.slice(0), np = p.slice(0);
        na[0] = r.left + r.width / 2; na[1] = r.top + r.height;
        np[0] += (na[0] - a[0]) * s[0] / 100; np[1] += (na[1] - a[1]) * s[1] / 100;
        A.setValue(na); Po.setValue(np);
        return true;
    }
    // boite du calque dans la compo (sans parent ni rotation : sinon null)
    function c7Box(c, L, t) {
        try {
            if (L.parent) return null;
            var tr = T(L); if (tr.property("ADBE Rotate Z").valueAtTime(t, false) != 0) return null;
            var r = L.sourceRectAtTime(t, false), a = tr.property("ADBE Anchor Point").valueAtTime(t, false), p = tr.property("ADBE Position").valueAtTime(t, false), s = tr.property("ADBE Scale").valueAtTime(t, false);
            if (!r.width || !r.height) return null;
            var x0 = p[0] + (r.left - a[0]) * s[0] / 100, y0 = p[1] + (r.top - a[1]) * s[1] / 100, w = r.width * s[0] / 100, h = r.height * s[1] / 100;
            if (w < 0) { x0 += w; w = -w; } if (h < 0) { y0 += h; h = -h; }
            return { x: x0, y: y0, w: w, h: h, cx: x0 + w / 2, cy: y0 + h / 2 };
        } catch (e) { return null; }
    }

    // ---- fiches d'animation (valeurs de tes presets Woggle, basic, Pop, Tahaa, Finzar, kdo, MMVA ; images a 30 i/s)
    var C7 = {
        // P24 Apparitions Woggle
        woggle_pop: { n: "Woggle pop", k: { s: [[0, 1], [6, 110], [11, 90], [16, 100]], sy: [[0, 100], [6, 108], [11, 95], [16, 100]] }, mb: 1, sfx: "pop" },
        woggle_gring: { n: "Woggle gring", k: { s: [[0, 1], [6, 105], [14, 100]], r: [[0, -5], [5, 5], [10, -3], [14, 0]] }, mb: 1, sfx: "pop" },
        woggle_compression: { n: "Woggle compression", k: { sx: [[0, 120], [4, 85], [9, 108], [13, 97], [16, 100]], sy: [[0, 70], [4, 118], [9, 92], [13, 103], [16, 100]] } },
        woggle_etirement: { n: "Woggle etirement", k: { sx: [[0, 85], [4, 108], [9, 96], [13, 101], [16, 100]], sy: [[0, 130], [4, 90], [9, 105], [13, 99], [16, 100]] } },
        woggle_rotate: { n: "Woggle rotate", k: { s: [[0, 1], [8, 105], [16, 100]], r: [[0, -90], [8, 8], [12, -3], [16, 0]] }, mb: 1, sfx: "pop" },
        woggle_zoom: { n: "Woggle zoom", k: { s: [[0, 100], [5, 115], [10, 95], [14, 102], [18, 100]] } },
        woggle_haut: { n: "Woggle haut", k: { y: [[0, -8], [6, 1.5], [11, -0.5], [16, 0]], o: [[0, 0], [4, 100]] }, mb: 1 },
        woggle_bas: { n: "Woggle bas", k: { y: [[0, 8], [6, -1.5], [11, 0.5], [16, 0]], o: [[0, 0], [4, 100]] }, mb: 1 },
        // P25 Apparitions basic
        choc: { n: "Choc", k: { s: [[0, 110], [3, 95], [6, 100]] } },
        chocopop: { n: "ChocoPop", k: { s: [[0, 200], [6, 97], [11, 100]] }, mb: 1, sfx: "pop" },
        b_gring: { n: "Gring", k: { r: [[0, 6], [3, -4], [6, 2], [9, 0]] } },
        b_pop: { n: "Pop", k: { s: [[0, 0], [4, 108], [7, 100]] }, sfx: "pop" },
        b_rotation: { n: "Rotation", k: { s: [[0, 0], [10, 100]], r: [[0, -180], [10, 0]] }, e: "sk", mb: 1, sfx: "whoosh" },
        b_stretch: { n: "Stretch", k: { sx: [[0, 160], [5, 90], [9, 100]], sy: [[0, 60], [5, 108], [9, 100]] } },
        b_tremble: { n: "Tremblement", k: { x: [[0, 1], [1, -1], [2, 0.8], [3, -0.8], [4, 0.5], [5, -0.3], [6, 0]] }, e: "lin" },
        // P26 Pop in / out
        popin110: { n: "Pop in 110", k: { s: [[0, 110], [2, 100]] } },
        popin0: { n: "Pop in 0", k: { s: [[0, 0], [5, 100]] }, e: "sk", sfx: "pop" },
        popin80: { n: "Pop in 80", k: { s: [[0, 80], [2, 100]] } },
        popout10: { n: "Pop out 10", k: { s: [[0, 100], [6, 10]], o: [[4, 100], [6, 0]] }, e: "skout" },
        popout80: { n: "Pop out 80", k: { s: [[0, 100], [4, 80]], o: [[0, 100], [4, 0]] }, e: "skout" },
        // P27 Squish Tahaa
        squish_h: { n: "Squish hauteur", k: { sx: [[0, 150], [6, 50], [12, 110], [18, 75], [24, 100]], sy: [[0, 40], [6, 184], [12, 50], [18, 115], [24, 100]] } },
        squish_hr: { n: "Squish hauteur rapide", k: { sx: [[0, 150], [3, 50], [6, 110], [9, 75], [12, 100]], sy: [[0, 40], [3, 184], [6, 50], [9, 115], [12, 100]] } },
        squish_l: { n: "Squish largeur", k: { sy: [[0, 150], [6, 50], [12, 110], [18, 75], [24, 100]], sx: [[0, 40], [6, 184], [12, 50], [18, 115], [24, 100]] } },
        squish_lr: { n: "Squish largeur rapide", k: { sy: [[0, 150], [3, 50], [6, 110], [9, 75], [12, 100]], sx: [[0, 40], [3, 184], [6, 50], [9, 115], [12, 100]] } },
        // P28 Arrivee Tahaa
        arrivee: { n: "Arrivee Tahaa", k: { sy: [[0, 0], [23, 100]] }, e: "sk", ab: 1 },
        // P29 Rotation gauche / droite (boucle)
        rot_g_lent: { n: "Rotation gauche lente", k: { r: [[0, 0], [80, -3], [160, 0]] }, loop: 1 },
        rot_g: { n: "Rotation gauche", k: { r: [[0, 0], [53, -3], [106, 0]] }, loop: 1 },
        rot_g_rapide: { n: "Rotation gauche rapide", k: { r: [[0, 0], [30, -3], [60, 0]] }, loop: 1 },
        rot_d_lent: { n: "Rotation droite lente", k: { r: [[0, 0], [80, 3], [160, 0]] }, loop: 1 },
        rot_d: { n: "Rotation droite", k: { r: [[0, 0], [53, 3], [106, 0]] }, loop: 1 },
        rot_d_rapide: { n: "Rotation droite rapide", k: { r: [[0, 0], [30, 3], [60, 0]] }, loop: 1 },
        // P30 Slides Finzar
        sl_in_b: { n: "Slide in bas", k: { y: [[0, 100], [10, 0]] }, e: "sk", mb: 1, sfx: "whoosh" },
        sl_in_h: { n: "Slide in haut", k: { y: [[0, -100], [10, 0]] }, e: "sk", mb: 1, sfx: "whoosh" },
        sl_in_g: { n: "Slide in gauche", k: { x: [[0, -100], [10, 0]] }, e: "sk", mb: 1, sfx: "whoosh" },
        sl_in_d: { n: "Slide in droite", k: { x: [[0, 100], [10, 0]] }, e: "sk", mb: 1, sfx: "whoosh" },
        sl_in_z: { n: "Slide in zoom", k: { s: [[0, 250], [10, 100]], o: [[0, 0], [5, 100]] }, e: "sk", mb: 1, sfx: "whoosh" },
        sl_out_b: { n: "Slide out bas", k: { y: [[0, 0], [10, 100]] }, e: "skout", mb: 1, sfx: "whoosh" },
        sl_out_h: { n: "Slide out haut", k: { y: [[0, 0], [10, -100]] }, e: "skout", mb: 1, sfx: "whoosh" },
        sl_out_g: { n: "Slide out gauche", k: { x: [[0, 0], [10, -100]] }, e: "skout", mb: 1, sfx: "whoosh" },
        sl_out_d: { n: "Slide out droite", k: { x: [[0, 0], [10, 100]] }, e: "skout", mb: 1, sfx: "whoosh" },
        sl_out_z: { n: "Slide out zoom", k: { s: [[0, 100], [10, 250]], o: [[5, 100], [10, 0]] }, e: "skout", mb: 1, sfx: "whoosh" },
        // P31 In / Out kdo (13 images)
        io_in_d: { n: "In droite", k: { x: [[0, 30], [13, 0]], o: [[0, 0], [7, 100]] }, e: "sk", mb: 1 },
        io_in_g: { n: "In gauche", k: { x: [[0, -30], [13, 0]], o: [[0, 0], [7, 100]] }, e: "sk", mb: 1 },
        io_in_h: { n: "In haut", k: { y: [[0, -30], [13, 0]], o: [[0, 0], [7, 100]] }, e: "sk", mb: 1 },
        io_out_d: { n: "Out droite", k: { x: [[0, 0], [13, 30]], o: [[6, 100], [13, 0]] }, e: "skout", mb: 1 },
        io_out_g: { n: "Out gauche", k: { x: [[0, 0], [13, -30]], o: [[6, 100], [13, 0]] }, e: "skout", mb: 1 },
        io_out_h: { n: "Out haut", k: { y: [[0, 0], [13, -30]], o: [[6, 100], [13, 0]] }, e: "skout", mb: 1 },
        // P32 3D in / out
        d3_in_g: { n: "3D in gauche", k: { ry: [[0, -90], [15, 0]], o: [[0, 0], [6, 100]] }, e: "sk" },
        d3_in_d: { n: "3D in droite", k: { ry: [[0, 90], [15, 0]], o: [[0, 0], [6, 100]] }, e: "sk" },
        d3_in_h: { n: "3D in haut", k: { rx: [[0, -90], [15, 0]], o: [[0, 0], [6, 100]] }, e: "sk" },
        d3_in_b: { n: "3D in bas", k: { rx: [[0, 90], [15, 0]], o: [[0, 0], [6, 100]] }, e: "sk" },
        d3_out_g: { n: "3D out gauche", k: { ry: [[0, 0], [15, -90]], o: [[9, 100], [15, 0]] }, e: "skout" },
        d3_out_d: { n: "3D out droite", k: { ry: [[0, 0], [15, 90]], o: [[9, 100], [15, 0]] }, e: "skout" },
        d3_out_h: { n: "3D out haut", k: { rx: [[0, 0], [15, -90]], o: [[9, 100], [15, 0]] }, e: "skout" },
        d3_out_b: { n: "3D out bas", k: { rx: [[0, 0], [15, 90]], o: [[9, 100], [15, 0]] }, e: "skout" },
        // P33 Debut d'element (MMVA)
        deb_dezoom: { n: "Dezoom debut", k: { s: [[0, 115], [12, 100]] }, e: "sk" },
        deb_dezoomshake: { n: "Dezoom debut shake", k: { s: [[0, 115], [12, 100]], r: [[0, 2], [2, -2], [4, 1.5], [6, -1], [8, 0.5], [10, 0]] }, e: "sk", mb: 1 },
        deb_zoomshake: { n: "Zoom debut 110 shake", k: { s: [[0, 100], [8, 110]], x: [[0, 0], [2, 0.6], [4, -0.6], [6, 0.4], [8, 0]] }, e: "sk", mb: 1 },
        deb_goofy: { n: "Zoom goofy", k: { s: [[0, 100], [4, 130], [8, 90], [14, 120], [20, 100]], r: [[0, 0], [4, -6], [8, 5], [14, -3], [20, 0]] }, mb: 1, sfx: "pop" },
        deb_rotation: { n: "Zoom rotation", k: { s: [[0, 130], [14, 100]], r: [[0, -10], [14, 0]] }, e: "sk", mb: 1 },
        // P34 Divers MMVA
        mm_etire: { n: "Etirement goofy", k: { sx: [[0, 100], [67, 200]] }, e: "lin" },
        mm_fadeup: { n: "Fade up", k: { y: [[0, 3], [12, 0]], o: [[0, 0], [12, 100]] }, e: "sk" },
        mm_rebond: { n: "Rebond", k: { y: [[0, -20], [8, 0], [12, -4], [16, 0], [19, -1], [22, 0]] } },
        mm_tourniquet: { n: "3D tourniquet", k: { ry: [[0, 0], [30, 360]] }, e: "lin" },
        // P40 Swish 01-05 (allers-retours rapides, 15 images)
        swish1: { n: "Swish 01", k: { x: [[0, 0], [3, 4], [6, -3], [9, 2], [12, -1], [15, 0]] }, mb: 1, sfx: "whoosh" },
        swish2: { n: "Swish 02", k: { y: [[0, 0], [3, 4], [6, -3], [9, 2], [12, -1], [15, 0]] }, mb: 1, sfx: "whoosh" },
        swish3: { n: "Swish 03", k: { x: [[0, 0], [3, 3], [6, -2.5], [9, 1.5], [12, -0.6], [15, 0]], y: [[0, 0], [3, 3], [6, -2.5], [9, 1.5], [12, -0.6], [15, 0]] }, mb: 1, sfx: "whoosh" },
        swish4: { n: "Swish 04", k: { x: [[0, 0], [3, 8], [6, -6], [9, 3], [12, -1], [15, 0]], r: [[0, 0], [3, 3], [6, -2], [9, 1], [15, 0]] }, mb: 1, sfx: "whoosh" },
        swish5: { n: "Swish 05", k: { x: [[0, 0], [3, 4], [6, -3], [9, 2], [12, -1], [15, 0]], s: [[0, 100], [3, 108], [6, 96], [9, 102], [15, 100]] }, mb: 1, sfx: "whoosh" },
        // P41 Sous-titres MMVA (calque de texte uniquement)
        st_compression: { n: "Sous-titre compression", k: { sx: [[0, 130], [4, 95], [7, 100]], sy: [[0, 40], [4, 110], [7, 100]] }, text: 1 },
        st_pop: { n: "Sous-titre pop", k: { s: [[0, 70], [3, 110], [5, 100]] }, text: 1 },
        st_pop2: { n: "Sous-titre pop 2", k: { s: [[0, 0], [3, 115], [6, 100]] }, text: 1 },
        st_rotate: { n: "Sous-titre rotate", k: { r: [[0, -55], [6, 0]], s: [[0, 60], [6, 100]] }, e: "sk", text: 1 },
        st_slide: { n: "Sous-titre slide", k: { x: [[0, -5], [6, 0]], o: [[0, 0], [4, 100]] }, e: "sk", text: 1 },
        st_stretch: { n: "Sous-titre stretch", k: { sx: [[0, 150], [3, 90], [6, 100]] }, text: 1 }
    };
    for (var c7k in C7) if (C7.hasOwnProperty(c7k) && C7[c7k].sfx) SFX_KIND[c7k] = C7[c7k].sfx;
    function c7Apply(c, o, key) {
        var sp = C7[key], s = c6Need(o, sp.n + " : selectionne le ou les calques, tete de lecture au debut du mouvement."), out = null, n = 0;
        for (var i = 0; i < s.length; i++) {
            var L = s[i];
            if (sp.text && !(L instanceof TextLayer)) continue;
            if ((sp.k.rx || sp.k.ry) && !L.threeDLayer) { try { L.threeDLayer = true; } catch (e) { continue; } }
            if (sp.ab) c7AnchorBottom(c, L, o.start);
            c7Anim(c, L, o.start, sp);
            if (sp.mb) mb(c, L);
            out = L; n++;
        }
        if (!n) throw sp.text ? sp.n + " : selectionne un calque de TEXTE (l'animation s'applique au texte selectionne)." : sp.n + " : aucun calque compatible dans la selection.";
        return out;
    }

    // ---- P35 Right / Wrong : flash vert ou rouge qui clignote 3 fois sur l'element (22 images)
    function c7RightWrong(c, o, good) {
        var s = c6Need(o, (good ? "Right" : "Wrong") + " : selectionne l'element."), t0 = o.start, out = null;
        for (var i = 0; i < s.length; i++) {
            var L = s[i], f = fx(L, "ADBE Fill"); f.name = c7Name(L, good ? "MK Right" : "MK Wrong");
            setP(f, "ADBE Fill-0002", c4(good ? [0.15, 0.85, 0.35] : [0.95, 0.15, 0.18]));
            var op = c6P(f, /opacit/i, undefined, PropertyValueType.OneD);
            if (op) { var mx = op.hasMax ? op.maxValue : 100, a = mx * 0.7; c7Keys(c, op, t0, [[0, 0], [2, a], [5, 0], [9, a], [12, 0], [16, a], [22, 0]], "lin"); }
            if (good) c7Anim(c, L, t0, { k: { s: [[0, 100], [4, 108], [10, 100]] } });
            else { c7Anim(c, L, t0, { k: { x: [[0, 0], [2, 1.2], [4, -1.2], [6, 0.9], [8, -0.6], [10, 0.3], [12, 0]] }, e: "lin" }); mb(c, L); }
            out = L;
        }
        return out;
    }

    // ---- moteur de secousse par expression (aucune cle de position) : effet Transformer sur les calques selectionnes,
    // sinon calque d'effets au-dessus de tout. cfg : { n, a: amplitude px en 1080p, r: rotation deg, f: frequence, dec: amortissement (0 = continu),
    // z: [zoom debut, zoom fin] ou null, sw: oscillation d'echelle %, mb: flou de mouvement, flash: flash d'exposition }
    function c7Shake(c, o, cfg, k, D) {
        var u = v2u(c), t0 = o.start, s = c6Lay(o), tg = [], i, last = null;
        if (s.length) tg = s; else { var aj = adjust(c, "MK " + cfg.n, t0, D); aj.moveToBeginning(); tg = [aj]; }
        var over = 2 * cfg.a * u / Math.min(c.width, c.height) * 100 + cfg.r * 1.5;   // agrandissement (%) pour cacher les bords pendant la secousse
        for (i = 0; i < tg.length; i++) {
            var L = tg[i], ki = c7Ctrl(L, "slider", "MK Intensite " + cfg.n, k), tf = fx(L, "ADBE Geometry2");
            tf.name = c7Name(L, "MK " + cfg.n);
            var hdr = 'var t=time-' + t0.toFixed(4) + ', D=' + D.toFixed(3) + ', k=effect(' + c7Q(ki.name) + ')(1)/100;' +
                'var e=(t<0||t>D)?0:' + (cfg.dec > 0 ? 'Math.exp(-' + cfg.dec + '*t)*Math.min(1,(D-t)/0.1)' : 'Math.min(1,t/0.15,(D-t)/0.3)') + ';';
            try {
                setP(tf, "ADBE Geometry2-0011", 1);
                tf.property("ADBE Geometry2-0002").expression = hdr + 'value+(wiggle(' + cfg.f + ',' + (cfg.a * u).toFixed(2) + '*k*e)-value)';
                if (cfg.r) tf.property("ADBE Geometry2-0007").expression = hdr + 'value+(wiggle(' + (cfg.f * 0.8).toFixed(2) + ',' + cfg.r + '*k*e)-value)';
                var SC = tf.property("ADBE Geometry2-0003");
                if (cfg.z) c7Keys(c, SC, t0, cfg.zk || [[0, cfg.z[0]], [D * 30, cfg.z[1]]], cfg.zk ? "sk" : "doux");
                SC.expression = hdr + 'value+' + over.toFixed(3) + '*k*e' + (cfg.sw ? '+' + cfg.sw + '*k*e*Math.sin(t*Math.PI*14)' : '');
                setP(tf, "ADBE Geometry2-0009", 0); setP(tf, "ADBE Geometry2-0010", cfg.mb ? 180 : 0);
            } catch (er) {}
            if (cfg.flash) {
                var ex = fx(L, "ADBE Exposure2"); ex.name = c7Name(L, "MK Flash meme");
                var ep = c6P(ex, /^(exposure|exposition)$/i, undefined, PropertyValueType.OneD) || c6P(ex, /expo/i, undefined, PropertyValueType.OneD);
                if (ep) c7Keys(c, ep, t0, [[0, 2.5], [8, 0]], "sk");
            }
            last = L;
        }
        return last;
    }
    // P36 : 20 secousses camera recreees (sans les fichiers ActionVFX)
    var C7_SHK = [
        ["Impact 1", 10, 0.4, 14, 7, 0.6], ["Impact 2", 18, 0.8, 14, 6, 0.7], ["Impact 3", 28, 1.2, 16, 5, 0.8], ["Impact 4", 40, 1.8, 16, 4.5, 1], ["Impact 5", 60, 2.5, 18, 4, 1.2],
        ["Normal leger", 4, 0.15, 2.5, 0, 2], ["Normal moyen", 9, 0.35, 3.5, 0, 2], ["Normal fort", 16, 0.7, 5, 0, 2],
        ["Tele leger", 6, 0.05, 4, 0, 2], ["Tele moyen", 12, 0.1, 6, 0, 2], ["Tele fort", 22, 0.2, 8, 0, 2],
        ["Grand-angle leger", 3, 0.4, 1.5, 0, 2], ["Grand-angle moyen", 6, 0.8, 2.5, 0, 2], ["Grand-angle fort", 11, 1.4, 3.5, 0, 2],
        ["Vehicule 1", 5, 0.2, 10, 0, 2], ["Vehicule 2", 8, 0.3, 14, 0, 2], ["Vehicule 3", 12, 0.5, 18, 0, 2],
        ["Seisme", 30, 1.2, 9, 0, 3], ["Zoom in + secousse", 8, 0.3, 6, 0, 2, [100, 110]], ["Zoom out + secousse", 8, 0.3, 6, 0, 2, [110, 100]]
    ];
    function c7Dialog(title) {
        var d = new Window("dialog", title); d.orientation = "column"; d.alignChildren = ["fill", "top"]; d.margins = 14; d.spacing = 8;
        return d;
    }
    function c7Row(d, label) { var g = d.add("group"); g.alignChildren = ["left", "center"]; var l = g.add("statictext", undefined, label); l.preferredSize = [96, 20]; return g; }
    function c7Intensity(d, def) {
        var g = c7Row(d, "Intensite :"), sl = g.add("slider", undefined, def, 10, 300), tv = g.add("statictext", undefined, Math.round(def) + " %");
        sl.preferredSize = [190, 20]; tv.characters = 6;
        sl.onChanging = function () { tv.text = Math.round(sl.value) + " %"; };
        return sl;
    }
    function c7Buttons(d, okTxt) {
        var g = d.add("group"); g.alignment = ["right", "bottom"];
        g.add("button", undefined, "Annuler", { name: "cancel" }); g.add("button", undefined, okTxt || "Appliquer", { name: "ok" });
    }
    function c7Num(t, d) { var v = parseFloat(String(t).replace(",", ".")); return isNaN(v) ? d : v; }
    function c7Shake36(c, P, o) {
        var names = [], i; for (i = 0; i < C7_SHK.length; i++) names.push(C7_SHK[i][0]);
        var Q = vcAsk("secousse", "Secousse camera", [{ k: "type", l: "Type", t: "select", o: names, d: 2 }, { k: "k", l: "Intensite (%)", t: "num", d: 100 },
            { k: "dur", l: "Duree (s, 0 = celle du type)", t: "num", d: 0 }, { k: "mb", l: "Flou de mouvement", t: "check", d: true }],
            "Calques selectionnes : la secousse va sur eux. Rien de selectionne : calque d'effets au-dessus de tout.");
        var S = C7_SHK[Q.type], k = Math.round(Math.max(1, Q.k)), D = Q.dur > 0 ? Q.dur : S[5], cb = { value: Q.mb };
        return c7Shake(c, o, { n: "Secousse " + S[0], a: S[1], r: S[2], f: S[3], dec: S[4], z: S[6] || null, mb: cb.value }, k, D);
    }
    // P37 : coin Finzar (shakes 4 types x 3 forces x 5 zooms + slides + effets video), tout dans une seule fenetre
    var C7_FZ = [["Shake standard", "sh", 22, 0.3, 14, 4], ["Shake rotation", "sh", 6, 3, 12, 4], ["Shake wobble", "sh", 8, 1, 8, 3, 6], ["Shake flash meme", "sh", 26, 0.8, 16, 4, 0, 1],
        ["Slide in bas", "sl_in_b"], ["Slide in haut", "sl_in_h"], ["Slide in gauche", "sl_in_g"], ["Slide in droite", "sl_in_d"], ["Slide in zoom", "sl_in_z"],
        ["Slide out bas", "sl_out_b"], ["Slide out haut", "sl_out_h"], ["Slide out gauche", "sl_out_g"], ["Slide out droite", "sl_out_d"], ["Slide out zoom", "sl_out_z"],
        ["Rainbow", "vx_rainbow"], ["Cadre blanc", "vx_cadre"], ["Recadrage rond", "vx_rond"], ["Pixelise", "vx_pixel"], ["Deformation animee", "vx_deform"]];
    function c7Finzar(c, P, o) {
        var names = [], i; for (i = 0; i < C7_FZ.length; i++) names.push(C7_FZ[i][0]);
        var Q = vcAsk("finzar", "Coin Finzar", [{ k: "fx", l: "Effet", t: "select", o: names, d: 0 }, { k: "force", l: "Force (shakes)", t: "select", o: ["Petit", "Moyen", "Grand"], d: 1 },
            { k: "zoom", l: "Zoom (shakes)", t: "select", o: ["110 %", "120 %", "130 %", "140 %", "150 %"], d: 0 }], "Selectionne le calque, tete de lecture au debut.");
        var F = C7_FZ[Q.fx], df = { selection: { index: Q.force } }, dz = { selection: { index: Q.zoom } };
        if (F[1] == "sh") {
            var k = [60, 100, 160][df.selection.index], Z = 110 + dz.selection.index * 10, D = 0.5;
            return c7Shake(c, o, { n: F[0], a: F[2], r: F[3], f: F[4], dec: F[5], sw: F[6] || 0, flash: F[7] || 0, mb: true, z: [100, Z], zk: [[0, 100], [2, Z], [D * 30 - 4, Z], [D * 30, 100]] }, k, D);
        }
        if (/^vx_/.test(F[1])) return c7Visuel(c, P, o, F[1].substr(3));
        return c7Apply(c, o, F[1]);
    }
    // P38 : shakes de texte (expressions, toute la duree du calque ; reglage MK Force)
    function c7TextShake(c, o, kind) {
        var s = c6Need(o, "Shake de texte : selectionne le calque de texte."), u = v2u(c), out = null;
        for (var i = 0; i < s.length; i++) {
            var L = s[i], tr = T(L), kc = c7Ctrl(L, "slider", "MK Force shake", 100), K = 'effect(' + c7Q(kc.name) + ')(1)/100';
            try {
                if (kind == "doux") tr.property("ADBE Position").expression = 'wiggle(3,' + (4 * u).toFixed(2) + '*' + K + ')';
                else if (kind == "heavy") { tr.property("ADBE Position").expression = 'wiggle(12,' + (14 * u).toFixed(2) + '*' + K + ')'; tr.property("ADBE Rotate Z").expression = 'wiggle(10,2*' + K + ')'; }
                else if (kind == "pulse") tr.property("ADBE Scale").expression = 'value*(1+0.06*' + K + '*Math.pow(Math.abs(Math.sin(time*Math.PI*2)),4))';
                else if (kind == "epi") {
                    var bc = fx(L, "ADBE Brightness & Contrast 2"); bc.name = c7Name(L, "MK Epileptique");
                    bc.property("ADBE Brightness & Contrast 2-0001").expression = '(Math.floor(time*15)%2)*60*' + K;
                    tr.property("ADBE Position").expression = 'posterizeTime(15); wiggle(15,' + (6 * u).toFixed(2) + '*' + K + ')';
                }
                else if (kind == "rot") tr.property("ADBE Rotate Z").expression = 'value+6*' + K + '*Math.sin(time*Math.PI*4)';
                else if (kind == "zoom") tr.property("ADBE Scale").expression = 'posterizeTime(12); value*(1+(wiggle(8,6*' + K + ')[0]-value[0])/100)';
            } catch (e) { throw "Shake de texte : " + L.name + " a deja une expression sur ce parametre (" + e + ")."; }
            out = L;
        }
        return out;
    }
    // P39 : shake blur (flou directionnel 25 -> 0, zoom 103 -> 100 %, flash d'exposition, 20 images)
    function c7ShakeBlur(c, o) {
        var s = c6Need(o, "Shake blur : selectionne le calque."), u = v2u(c), t0 = o.start, out = null;
        for (var i = 0; i < s.length; i++) {
            var L = s[i], db = fx(L, "ADBE Motion Blur"); db.name = c7Name(L, "MK Shake blur");
            setP(db, "ADBE Motion Blur-0001", 90);
            c7Keys(c, db.property("ADBE Motion Blur-0002"), t0, [[0, 25 * u], [20, 0]], "sk");
            var ex = fx(L, "ADBE Exposure2"); ex.name = c7Name(L, "MK Shake blur expo");
            var ep = c6P(ex, /^(exposure|exposition)$/i, undefined, PropertyValueType.OneD) || c6P(ex, /expo/i, undefined, PropertyValueType.OneD);
            if (ep) c7Keys(c, ep, t0, [[0, 1.5], [20, 0]], "sk");
            c7Anim(c, L, t0, { k: { s: [[0, 103], [20, 100]], x: [[0, 0.8], [3, -0.6], [6, 0.4], [9, -0.2], [12, 0]] }, e: "sk" });
            mb(c, L); out = L;
        }
        return out;
    }
    // P42 : texte pop Loann (les lettres poppent une par une)
    function c7LoannPop(c, o) {
        var s = c6Need(o, "Texte pop : selectionne le calque de texte."), t0 = o.start, out = null, n = 0;
        for (var i = 0; i < s.length; i++) {
            var L = s[i]; if (!(L instanceof TextLayer)) continue;
            var len = String(L.property("ADBE Text Properties").property("ADBE Text Document").valueAtTime(t0, false).text).length;
            var an = textAnimator(L, "MK Pop Loann"); animProp(an, "ADBE Text Scale 3D", [0, 0, 100]); animProp(an, "ADBE Text Opacity", 0);
            var sl = fullSelector(an);   // les lettres avant "Debut" sont visibles : Debut 0 -> 100 = apparition de gauche a droite
            c7Keys(c, sl.property("ADBE Text Percent Start"), t0, [[0, 0], [Math.max(6, Math.min(30, len * 1.2)), 100]], "doux");
            var ann = an.name, an2 = textAnimator(L, "MK Pop Loann rebond"); animProp(an2, "ADBE Text Scale 3D", [135, 135, 100]);
            var s2 = fullSelector(an2), ref = 'text.animator(' + c7Q(ann) + ').selector(1).start';
            try { s2.property("ADBE Text Range Advanced").property("ADBE Text Range Shape").setValue(4); } catch (e) {}   // triangle : la lettre qui vient d'apparaitre grossit puis revient
            s2.property("ADBE Text Percent Start").expression = 'Math.max(0,' + ref + '-' + (250 / Math.max(1, len)).toFixed(2) + ')';
            s2.property("ADBE Text Percent End").expression = ref;
            c7Anim(c, L, t0, { k: { s: [[0, 95], [6, 106], [12, 100]] } });
            out = L; n++;
        }
        if (!n) throw "Texte pop : selectionne un calque de TEXTE.";
        return out;
    }
    // P43 : glow + ombre (natif, sans Universe ni BCC)
    function c7GlowShadow(c, P, o) {
        var s = c6Need(o, "Glow + ombre : selectionne le texte."), u = v2u(c), out = null;
        for (var i = 0; i < s.length; i++) {
            var L = s[i], g = fx(L, "ADBE Glo2"); g.name = c7Name(L, "MK Glow");
            setP(g, "ADBE Glo2-0002", 45); setP(g, "ADBE Glo2-0003", Math.round(24 * u)); setP(g, "ADBE Glo2-0004", 1.2);
            var gc = c6P(g, /glow colors|couleurs/i); if (gc) try { gc.setValue(2); } catch (e) {}
            var ca = c6P(g, /^(color a|couleur a)$/i, undefined, PropertyValueType.COLOR); if (ca) try { ca.setValue(c4(P.acc)); } catch (e) {}
            var cb = c6P(g, /^(color b|couleur b)$/i, undefined, PropertyValueType.COLOR); if (cb) try { cb.setValue(c4(WH)); } catch (e) {}
            shadow(L, 65, Math.round(8 * u), Math.round(18 * u), BK);
            out = L;
        }
        return out;
    }
    // P44 : chiffres qui defilent (chaque chiffre tourne au hasard puis se fige, de gauche a droite) ; reglage MK Duree defilement
    function c7Digits(c, o) {
        var s = c6Need(o, "Chiffres qui defilent : selectionne le calque de texte (avec des chiffres)."), out = null, n = 0;
        for (var i = 0; i < s.length; i++) {
            var L = s[i]; if (!(L instanceof TextLayer)) continue;
            var dc = c7Ctrl(L, "slider", "MK Duree defilement", Math.max(0.3, o.dur));
            L.property("ADBE Text Properties").property("ADBE Text Document").expression =
                'var s=""+value, d=Math.max(0.01,effect(' + c7Q(dc.name) + ')(1)), t=time-' + o.start.toFixed(4) + ', n=s.length, r="";' +
                'for(var i=0;i<n;i++){var ch=s.charAt(i); if(t>=0&&t<d*(i+1)/n&&ch>="0"&&ch<="9"){seedRandom(i*997+Math.floor(t*25),true); r+=Math.floor(random(10));} else r+=ch;} r';
            out = L; n++;
        }
        if (!n) throw "Chiffres qui defilent : selectionne un calque de TEXTE.";
        return out;
    }
    // P44 bis : compte a rebours (fenetre : duree, format, fin)
    var C7_FMT = ["10", "0:10", "00:10", "00:00:10", "10,00 (centiemes)"], C7_END = ["Rien (reste a 0)", "Flash + pop", "Texte de fin", "Disparait", "Secousse"];
    function c7Countdown(c, P, o) {
        var Q = vcAsk("rebours", "Compte a rebours", [{ k: "dur", l: "Duree (s)", t: "num", d: 10 }, { k: "fmt", l: "Format", t: "select", o: C7_FMT, d: 2 },
            { k: "fin", l: "A la fin", t: "select", o: C7_END, d: 1 }, { k: "txt", l: "Texte de fin", t: "text", d: "GO !" }, { k: "col", l: "Couleur", t: "color", d: WH }, { k: "taille", l: "Taille (%)", t: "num", d: 100 }, { k: "pos", l: "Position", t: "pos", d: 0 }]);
        var D = Math.max(1, Q.dur), F = Q.fmt, EN = Q.fin, ETX = Q.txt;
        var u = v2u(c), t0 = o.start, te = t0 + D;
        var L = v2Text(c, "00:10", { size: 170 * u * Math.max(0.2, Q.taille / 100), fill: Q.col, stroke: BK, sw: 8 * u, font: pickFont(FONT_MONO.concat(FONT_BOLD)), name: "MK Compte a rebours", pos: vcPosXY(c, Q.pos) });
        timeRange(L, c, t0, D + 2);
        var fmt = ['String(Math.ceil(t-1e-6))', 'Math.floor(T/60)+":"+p2(T%60)', 'p2(Math.floor(T/60))+":"+p2(T%60)', 'p2(Math.floor(T/3600))+":"+p2(Math.floor(T/60)%60)+":"+p2(T%60)', 'Math.floor(t)+","+p2(Math.floor((t-Math.floor(t))*100))'][F];
        L.property("ADBE Text Properties").property("ADBE Text Document").expression =
            'function p2(n){return (n<10?"0":"")+n;} var t=Math.max(0,' + D.toFixed(3) + '-(time-inPoint)), T=Math.ceil(t-1e-6);' +
            (EN == 2 ? 'if(t<=0) ' + c7Q(ETX) + '; else ' : '') + fmt;
        T(L).property("ADBE Scale").expression = 'var x=time-inPoint, f=x-Math.floor(x); value*(1+0.04*Math.exp(-f*10))';
        var fr = function (f) { return (te - t0) * 30 + f; };
        if (EN == 1 || EN == 2) { flashAt(c, WH, te, 0.3); c7Keys(c, T(L).property("ADBE Rotate Z"), t0, [[fr(0), 0], [fr(3), -6], [fr(8), 3], [fr(12), 0]], "doux"); }
        else if (EN == 3) c7Keys(c, T(L).property("ADBE Opacity"), t0, [[fr(0), 100], [fr(8), 0]], "skout");
        else if (EN == 4) c7Keys(c, T(L).property("ADBE Rotate Z"), t0, [[fr(0), 0], [fr(2), 5], [fr(4), -4], [fr(6), 3], [fr(8), -2], [fr(10), 1], [fr(12), 0]], "lin");
        return L;
    }
    // P45 : wipe lines 01-05 (traits qui balaient l'ecran, ecriture puis effacement)
    function c7Wipe(c, P, o, v) {
        var W = c.width, H = c.height, u = v2u(c), t0 = o.start, L = v2Shape(c, "MK Wipe lines 0" + v), i, lines = [];
        if (v == 1) lines.push([[-0.05 * W, H / 2], [1.05 * W, H / 2], 40 * u, P.acc, 0]);
        else if (v == 2) for (i = 0; i < 3; i++) lines.push([[-0.1 * W, H * (0.2 + i * 0.4) + H * 0.3], [1.1 * W, H * (0.2 + i * 0.4) - H * 0.5], 30 * u, i == 1 ? WH : P.acc, i * 2]);
        else if (v == 3) for (i = 0; i < 5; i++) lines.push([[W * (0.1 + i * 0.2), -0.05 * H], [W * (0.1 + i * 0.2), 1.05 * H], 26 * u, i % 2 ? WH : P.acc, i * 1.5]);
        else if (v == 4) { lines.push([[0, 0], [W, H], 36 * u, P.acc, 0]); lines.push([[W, 0], [0, H], 36 * u, WH, 2]); }
        else for (i = 0; i < 7; i++) lines.push([[i % 2 ? 1.02 * W : -0.02 * W, H * (i + 0.5) / 7], [i % 2 ? -0.02 * W : 1.02 * W, H * (i + 0.5) / 7], H / 7 + 2, i % 2 ? P.c2 : P.acc, i]);
        for (i = 0; i < lines.length; i++) {
            var ln = lines[i], g = grp(L, "trait " + (i + 1));
            path(g, [ln[0], ln[1]], false);
            var tm = C(g).addProperty("ADBE Vector Filter - Trim"), sk = stroke(g, ln[3], ln[2]);
            if (v != 5) roundCap(sk);
            tm = C(g).property("ADBE Vector Filter - Trim");
            c7Keys(c, tm.property("ADBE Vector Trim End"), t0, [[ln[4], 0], [ln[4] + 10, 100]], "sk");
            c7Keys(c, tm.property("ADBE Vector Trim Start"), t0, [[ln[4] + 9, 0], [ln[4] + 19, 100]], "skout");
        }
        timeRange(L, c, t0, (lines[lines.length - 1][4] + 21) / 30);
        mb(c, L);
        return L;
    }
    // P46 : good / bad 01-05
    function c7GoodBad(c, P, o, good, v) {
        var t0 = o.start, D = Math.max(1, o.dur), u = v2u(c), col = good ? [0.18, 0.8, 0.4] : [0.93, 0.2, 0.24], pos = selPos(c), R = 90 * u;
        if (v == 1) return checkMark(c, good ? "coche" : "croix", t0, D);
        var L = v2ShapeAt(c, (good ? "MK Good 0" : "MK Bad 0") + v, pos);
        var sign = function (g, r) {
            if (good) path(g, [[-r * 0.42, r * 0.02], [-r * 0.1, r * 0.34], [r * 0.45, -r * 0.3]], false);
            else { path(g, [[-r * 0.32, -r * 0.32], [r * 0.32, r * 0.32]], false); path(g, [[r * 0.32, -r * 0.32], [-r * 0.32, r * 0.32]], false); }
        };
        if (v == 2) {   // badge carre plein + onde qui s'agrandit
            var gs = grp(L, "signe"); sign(gs, R); drawOn2(gs, "0.1", "0.2"); roundCap(stroke(gs, WH, R * 0.18));
            var gb = grp(L, "badge"); rect(gb, [R * 2, R * 2], [0, 0], R * 0.4); fill(gb, col);
            var gr = grp(L, "onde"); ellipse(gr, [R * 2.2, R * 2.2], [0, 0]); stroke(gr, col, 8 * u);
            GT(gr).property("ADBE Vector Scale").expression = 'var t=time-inPoint; var s=100+linear(t,0,0.5,0,90); [s,s]';
            GT(gr).property("ADBE Vector Group Opacity").expression = 'linear(time-inPoint,0,0.5,100,0)';
            T(L).property("ADBE Scale").expression = POP("0");
        } else if (v == 3) {   // tampon
            var tx = v2Text(c, good ? "VALIDE" : "FAUX", { size: 120 * u, fill: col, name: (good ? "MK Good" : "MK Bad") + " tampon texte", pos: pos });
            var gt = grp(L, "cadre"); rect(gt, [good ? 520 * u : 400 * u, 170 * u], [0, 0], 14 * u); stroke(gt, col, 12 * u);
            tx.parent = L; T(tx).property("ADBE Position").setValue([0, 0]);
            T(L).property("ADBE Rotate Z").setValue(-12);
            c7Anim(c, L, t0, { k: { s: [[0, 300], [3, 92], [6, 100]], o: [[0, 0], [2, 100]] }, e: "sk" });
            timeRange(tx, c, t0, D);
        } else if (v == 4) {   // signe seul, trait epais + glow
            var g4 = grp(L, "signe"); sign(g4, R * 1.4); drawOn2(g4, "0", "0.22"); roundCap(stroke(g4, col, R * 0.3));
            var gw = fx(L, "ADBE Glo2"); setP(gw, "ADBE Glo2-0003", Math.round(30 * u)); setP(gw, "ADBE Glo2-0004", 1.5);
        } else {   // signe + bord d'ecran colore qui flashe
            var g5 = grp(L, "signe"); sign(g5, R); drawOn2(g5, "0.05", "0.2"); roundCap(stroke(g5, WH, R * 0.18));
            var g5c = grp(L, "rond"); ellipse(g5c, [R * 2, R * 2], [0, 0]); fill(g5c, col);
            T(L).property("ADBE Scale").expression = POP("0");
            var fr = v2Shape(c, (good ? "MK Good" : "MK Bad") + " bord"), gf = grp(fr, "bord");
            rect(gf, [c.width, c.height], [c.width / 2, c.height / 2]); stroke(gf, col, 50 * u);
            var bl = fx(fr, "ADBE Gaussian Blur 2"); setP(bl, "ADBE Gaussian Blur 2-0001", 40 * u);
            c7Keys(c, T(fr).property("ADBE Opacity"), t0, [[0, 0], [3, 100], [12, 30], [20, 0]], "doux");
            timeRange(fr, c, t0, 0.8);
        }
        timeRange(L, c, t0, D);
        shadow(L, 45, 6 * u, 12 * u);
        return L;
    }
    // P47 : carte CTA abonne-toi (fenetre : image, nom, abonnes, bouton)
    function c7CTA(c, P, o) {
        var Q = vcAsk("cta", "Carte CTA (abonne-toi)", [{ k: "img", l: "Image (pfp)", t: "file", d: "" }, { k: "nom", l: "Nom", t: "text", d: "exemple" },
            { k: "abo", l: "Abonnes", t: "text", d: "12,4 k abonnes" }, { k: "btn", l: "Bouton", t: "text", d: "S'ABONNER" }, { k: "dur", l: "Duree (s)", t: "num", d: 4 },
            { k: "cloche", l: "Cloche + curseur qui clique", t: "check", d: true }, { k: "cBtn", l: "Couleur du bouton", t: "color", d: [0.9, 0.1, 0.12] }, { k: "cCarte", l: "Couleur de la carte", t: "color", d: [0.09, 0.09, 0.11] }, { k: "pos", l: "Position", t: "pos", d: 2 }]);
        var img = Q.img ? new File(Q.img) : null; if (img && !img.exists) img = null;
        var en = { text: Q.nom }, es = { text: Q.abo }, eb = { text: Q.btn }, ed = { text: String(Q.dur) }, cbB = { value: Q.cloche };
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, D = Math.max(2, c7Num(ed.text, 4)), tc = 1.0, all = [];
        var cw = Math.min(W * 0.86, 820 * u), ch = 170 * u, base = vcPosXY(c, Q.pos, cw / 2 + 30 * u, ch / 2 + 60 * u);
        var nul = c.layers.addNull(); nul.name = uniq(c, "MK CTA"); T(nul).property("ADBE Position").setValue(base); all.push(nul);
        var card = v2ShapeAt(c, "MK CTA carte", [0, 0]), gc = grp(card, "carte"); rect(gc, [cw, ch], [0, 0], 28 * u); fill(gc, Q.cCarte);
        card.parent = nul; T(card).property("ADBE Position").setValue([0, 0]); shadow(card, 50, 10 * u, 30 * u); all.push(card);
        var ax = -cw / 2 + 95 * u, AV = 110 * u;
        if (img) {
            var it = importImg(img), av = c.layers.add(it); av.name = uniq(c, "MK CTA image");
            var r = av.sourceRectAtTime(0, false), k = AV / Math.max(1, Math.min(r.width, r.height)) * 100;
            T(av).property("ADBE Scale").setValue([k, k]); av.parent = nul; T(av).property("ADBE Position").setValue([ax, 0]);
            var m = v2ShapeAt(c, "MK CTA rond", [0, 0]), gm = grp(m, "rond"); ellipse(gm, [AV, AV], [0, 0]); fill(gm, WH);
            m.parent = nul; T(m).property("ADBE Position").setValue([ax, 0]); setMatte(av, m); all.push(av); all.push(m);
        } else {
            var ac = v2ShapeAt(c, "MK CTA avatar", [0, 0]), ga = grp(ac, "rond"); ellipse(ga, [AV, AV], [0, 0]); fill(ga, P.acc);
            ac.parent = nul; T(ac).property("ADBE Position").setValue([ax, 0]); all.push(ac);
            var ini = v2Text(c, String(en.text || "?").charAt(0).toUpperCase(), { size: 60 * u, fill: WH, name: "MK CTA initiale" }); ini.parent = nul; T(ini).property("ADBE Position").setValue([ax, 0]); all.push(ini);
        }
        var tn = v2Text(c, en.text, { size: 46 * u, fill: WH, just: ParagraphJustification.LEFT_JUSTIFY, anchor: "left-bottom", name: "MK CTA nom" });
        tn.parent = nul; T(tn).property("ADBE Position").setValue([ax + 80 * u, -4 * u]); all.push(tn);
        var ts = v2Text(c, es.text, { size: 28 * u, fill: [0.68, 0.68, 0.72], just: ParagraphJustification.LEFT_JUSTIFY, anchor: "left-top", name: "MK CTA abonnes" });
        ts.parent = nul; T(ts).property("ADBE Position").setValue([ax + 80 * u, 8 * u]); all.push(ts);
        var bx = cw / 2 - 170 * u, Tc = (t0 + tc).toFixed(3);
        var bt = v2ShapeAt(c, "MK CTA bouton", [0, 0]), gbt = grp(bt, "bouton"); rect(gbt, [250 * u, 72 * u], [0, 0], 36 * u);
        var bf = fill(gbt, Q.cBtn); bf.property("ADBE Vector Fill Color").expression = 'time<' + Tc + '?value:[0.32,0.32,0.35,1]';
        bt.parent = nul; T(bt).property("ADBE Position").setValue([bx, 0]); all.push(bt);
        T(bt).property("ADBE Scale").expression = 'var t=time-' + Tc + '; t<0||t>0.3?value:value*(1-0.12*Math.sin(t/0.3*Math.PI))';
        var tb = v2Text(c, eb.text, { size: 30 * u, fill: WH, name: "MK CTA bouton texte" }); tb.parent = nul; T(tb).property("ADBE Position").setValue([bx, 0]); all.push(tb);
        tb.property("ADBE Text Properties").property("ADBE Text Document").expression = 'time<' + Tc + '?value:"ABONNE"';
        if (cbB.value) {
            var bell = v2ShapeAt(c, "MK CTA cloche", [0, 0]), gbl = grp(bell, "cloche"), b = 22 * u;
            path(gbl, [[-b * 0.8, b * 0.5], [-b * 0.6, -b * 0.4], [-b * 0.3, -b * 0.8], [0, -b * 0.9], [b * 0.3, -b * 0.8], [b * 0.6, -b * 0.4], [b * 0.8, b * 0.5], [b, b * 0.7], [-b, b * 0.7]], true);
            ellipse(gbl, [b * 0.5, b * 0.5], [0, b * 0.95]); fill(gbl, WH);
            bell.parent = nul; T(bell).property("ADBE Position").setValue([bx + 165 * u, 0]); all.push(bell);
            T(bell).property("ADBE Rotate Z").expression = 'var t=time-' + Tc + '-0.15; t<0?0:25*Math.exp(-4*t)*Math.sin(t*25)';
            T(bell).property("ADBE Opacity").expression = 'time<' + Tc + '?0:100';
            var cur = v2ShapeAt(c, "MK CTA curseur", [0, 0]), gcu = grp(cur, "fleche"), z = u * 1.4;
            path(gcu, [[0, 0], [0, 34 * z], [9 * z, 26 * z], [15 * z, 40 * z], [21 * z, 37 * z], [15 * z, 24 * z], [27 * z, 24 * z]], true); fill(gcu, WH); stroke(gcu, BK, 3 * u);
            cur.parent = nul; all.push(cur);
            c7Keys(c, T(cur).property("ADBE Position"), t0, [[0, [cw * 0.7, ch * 1.6]], [tc * 30 - 5, [bx + 20 * u, 10 * u]]], "doux");
            T(cur).property("ADBE Scale").expression = 'var t=time-' + Tc + '; t<0||t>0.25?value:value*(1-0.18*Math.sin(t/0.25*Math.PI))';
        }
        for (var i = 0; i < all.length; i++) timeRange(all[i], c, t0, D);
        c7Keys(c, T(nul).property("ADBE Position"), t0, [[0, [base[0], H + ch]], [12, base], [D * 30 - 10, base], [D * 30, [base[0], H + ch]]], "doux");
        return nul;
    }
    // P48 / P49 : transitions par calque d'effets centre sur la coupe (Mosaique pour remplir + effet Transformer)
    function c7Trans(c, P, o, kind) {
        var W = c.width, H = c.height, fd = c.frameDuration, d = Math.max(0.2, o.tdur || 0.4), cut = c.time, st = Math.max(0, cut - d / 2), en = st + d;
        if (/rapide$/.test(kind)) { d *= 0.6; st = Math.max(0, cut - d / 2); en = st + d; }
        var a = adjust(c, "MK Transition " + kind, st, en - st); vcBlurSamples(c);
        var mt = fx(a, "ADBE Tile"); setP(mt, "ADBE Tile-0004", 300); setP(mt, "ADBE Tile-0005", 300); setP(mt, "ADBE Tile-0006", 1);
        var tf = fx(a, "ADBE Geometry2"); setP(tf, "ADBE Geometry2-0011", 1); setP(tf, "ADBE Geometry2-0009", 0); setP(tf, "ADBE Geometry2-0010", /^whip/.test(kind) ? 360 : 200);
        var half = function (prop, v0, v1, v2, v3) {   // A accelere jusqu'a la coupe, B repart et freine
            prop.setValueAtTime(st, v0); prop.setValueAtTime(cut - fd, v1); prop.setValueAtTime(cut, v2); prop.setValueAtTime(en, v3);
            var dim = (prop.propertyValueType == PropertyValueType.TwoD) ? 2 : 1, mk = function (inf) { var r = []; for (var q = 0; q < dim; q++) r.push(new KeyframeEase(0, inf)); return r; };
            var B = KeyframeInterpolationType.BEZIER, Li = KeyframeInterpolationType.LINEAR;
            try {
                prop.setInterpolationTypeAtKey(1, B, B); prop.setTemporalEaseAtKey(1, mk(33), mk(85));
                prop.setInterpolationTypeAtKey(2, Li, KeyframeInterpolationType.HOLD);   // saut net sur la coupe (pas de trainee de flou a travers l'image)
                prop.setInterpolationTypeAtKey(3, Li, Li);
                prop.setInterpolationTypeAtKey(4, B, B); prop.setTemporalEaseAtKey(4, mk(85), mk(33));
            } catch (e) {}
        };
        var C0 = [W / 2, H / 2], POS = tf.property("ADBE Geometry2-0002"), SC = tf.property("ADBE Geometry2-0003"), RO = tf.property("ADBE Geometry2-0007");
        var dir = { d: [1, 0], g: [-1, 0], h: [0, -1], b: [0, 1], hd: [1, -1], hg: [-1, -1], bd: [1, 1], bg: [-1, 1] };
        var m = kind.match(/^(slide|whip)_(\w+?)(_rapide)?$/) || kind.match(/^(auto)_(d)(_rapide)?$/);
        if (m) { var v = dir[m[2]]; half(POS, C0, [C0[0] + v[0] * W, C0[1] + v[1] * H], [C0[0] - v[0] * W, C0[1] - v[1] * H], C0); }
        else if (kind == "spin_g" || kind == "spin_d") { var sg = kind == "spin_d" ? 1 : -1; half(RO, 0, 180 * sg, -180 * sg, 0); half(SC, 100, 125, 125, 100); }
        else if (kind == "zoom_in" || kind == "auto_zoom") half(SC, 100, 300, 35, 100);
        else if (kind == "zoom_out") half(SC, 100, 35, 300, 100);
        else if (kind == "auto_loupe") {
            half(SC, 100, 260, 40, 100);
            var bu = fx(a, "ADBE Bulge");
            var bh = c6P(bu, /bulge height|hauteur/i, undefined, PropertyValueType.OneD); c6P(bu, /horizontal radius|rayon horizontal/i, W * 0.35, PropertyValueType.OneD); c6P(bu, /vertical radius|rayon vertical/i, W * 0.35, PropertyValueType.OneD);
            if (bh) { bh.setValueAtTime(st, 0); bh.setValueAtTime(cut, 3.5); bh.setValueAtTime(en, 0); ease(bh, 70); }
            a.moveToBeginning();
        }
        else if (kind == "auto_pelld" || kind == "auto_pellh") {
            try { tf.remove(); } catch (e) {}
            var of = fx(a, "ADBE Offset"), op = of.property("ADBE Offset-0001"), hz = kind == "auto_pelld";
            op.setValueAtTime(st, C0); op.setValueAtTime(en, hz ? [C0[0] + W, C0[1]] : [C0[0], C0[1] - H]);
            try { op.setTemporalEaseAtKey(1, [new KeyframeEase(0, 80)], [new KeyframeEase(0, 80)]); op.setTemporalEaseAtKey(2, [new KeyframeEase(0, 80)], [new KeyframeEase(0, 80)]); } catch (e) {}
            var dbl = fx(a, "ADBE Motion Blur"); setP(dbl, "ADBE Motion Blur-0001", hz ? 90 : 0); var bl = dbl.property("ADBE Motion Blur-0002");
            bl.setValueAtTime(st, 0); bl.setValueAtTime(cut, 120 * v2u(c)); bl.setValueAtTime(en, 0); ease(bl, 70);
        }
        c.motionBlur = true;
        return a;
    }
    // P50 : cadres 90 % (formats Shorts) : media a 90 % de la largeur sur un fond flou du meme media
    function c7Cadre(c, P, o, kind) {
        var s = c6Need(o, "Cadre 90 % : selectionne la video."), L = s[0], W = c.width, H = c.height, u = v2u(c), r = L.sourceRectAtTime(c.time, false);
        if (!r.width) throw "Cadre 90 % : calque vide.";
        var bg = L.duplicate(); bg.name = uniq(c, L.name + " (fond flou)"); bg.moveAfter(L);
        coverRect(c, bg, 0, 0, W, H);
        var gb = fx(bg, "ADBE Gaussian Blur 2"); setP(gb, "ADBE Gaussian Blur 2-0001", Math.round(60 * u)); setP(gb, "ADBE Gaussian Blur 2-0003", 1);
        var bc = fx(bg, "ADBE Brightness & Contrast 2"); setP(bc, "ADBE Brightness & Contrast 2-0001", -35);
        var w = W * 0.9, ar = (kind == "haut43") ? 4 / 3 : r.width / r.height, h = w / ar, x = (W - w) / 2, y = (kind == "basflou") ? H * 0.35 - h / 2 : H * 0.06;
        coverRect(c, L, x, y, w, h);
        if (kind != "basflou") rectMatte(c, L, x, y, w, h, 28 * u);
        shadow(L, 55, Math.round(10 * u), Math.round(30 * u), BK);
        return L;
    }
    // P52 / P53 : effets video Finzar et visuels perso (boutons rapides)
    function c7Visuel(c, P, o, kind) {
        var s = c6Need(o, "Selectionne le calque (video, image, texte)."), u = v2u(c), t0 = o.start, out = null;
        for (var i = 0; i < s.length; i++) {
            var L = s[i], e;
            if (kind == "rainbow") { e = fx(L, "ADBE Color Balance (HLS)"); e.name = c7Name(L, "MK Rainbow"); try { e.property("ADBE Color Balance (HLS)-0001").expression = 'time*360'; } catch (er) {} }
            else if (kind == "cadre" || kind == "rond") {
                var r = L.sourceRectAtTime(t0, false), sh = c.layers.addShape(); sh.name = uniq(c, "MK " + (kind == "cadre" ? "Cadre blanc " : "Rond ") + L.name);
                var g = grp(sh, kind);
                if (kind == "cadre") { rect(g, [r.width, r.height], [r.left + r.width / 2, r.top + r.height / 2]); stroke(g, WH, Math.round(Math.max(r.width, r.height) * 0.02)); }
                else { var dm = Math.min(r.width, r.height); ellipse(g, [dm, dm], [r.left + r.width / 2, r.top + r.height / 2]); fill(g, WH); }
                sh.parent = L;   // memes coordonnees que le calque : ancre et position a 0, echelle 100
                T(sh).property("ADBE Anchor Point").setValue([0, 0]); T(sh).property("ADBE Position").setValue([0, 0]);
                T(sh).property("ADBE Scale").setValue([100, 100]); T(sh).property("ADBE Rotate Z").setValue(0);
                sh.inPoint = L.inPoint; sh.outPoint = L.outPoint;
                if (kind == "cadre") sh.moveBefore(L); else setMatte(L, sh);
            }
            else if (kind == "pixel") { e = fx(L, "ADBE Mosaic"); e.name = c7Name(L, "MK Pixelise"); setP(e, "ADBE Mosaic-0001", 64); setP(e, "ADBE Mosaic-0002", 36); }
            else if (kind == "deform") { e = fx(L, "ADBE Turbulent Displace"); e.name = c7Name(L, "MK Deformation"); setP(e, "ADBE Turbulent Displace-0002", 40); setP(e, "ADBE Turbulent Displace-0003", Math.round(120 * u)); try { e.property("ADBE Turbulent Displace-0005").expression = 'time*200'; } catch (er) {} }
            else if (kind == "rouge") { e = fx(L, "ADBE Tint"); e.name = c7Name(L, "MK Effet rouge"); setP(e, "ADBE Tint-0001", c4([0.12, 0, 0.02])); setP(e, "ADBE Tint-0002", c4([1, 0.25, 0.25])); setP(e, "ADBE Tint-0003", 100); var bc = fx(L, "ADBE Brightness & Contrast 2"); setP(bc, "ADBE Brightness & Contrast 2-0002", 25); }
            else if (kind == "lumiere") { e = fx(L, "ADBE Brightness & Contrast 2"); e.name = c7Name(L, "MK Lumiere 100"); c7Keys(c, e.property("ADBE Brightness & Contrast 2-0001"), t0, [[0, 100], [12, 0]], "sk"); }
            else if (kind == "ombre") shadow(L, 75, Math.round(18 * u), Math.round(40 * u), BK);
            else if (kind == "omori") { e = fx(L, "ADBE Turbulent Displace"); e.name = c7Name(L, "MK Turbulence Omori"); setP(e, "ADBE Turbulent Displace-0002", 6); setP(e, "ADBE Turbulent Displace-0003", Math.round(70 * u)); try { e.property("ADBE Turbulent Displace-0005").expression = 'posterizeTime(6); time*360'; } catch (er) {} }
            else if (kind == "shine") shineSweep(c, L);
            out = L;
        }
        return out;
    }
    // A2 (AE) : zoom sur une zone (point MK Zone a placer dans la compo ; le point reste fixe pendant le zoom)
    function c7ZoneZoom(c, P, o) {
        var s = c6Need(o, "Zoom sur zone : selectionne le calque."), t0 = o.start, out = null;
        for (var i = 0; i < s.length; i++) {
            var L = s[i], r = L.sourceRectAtTime(t0, false), pc = fx(L, "ADBE Point Control"), pcn = c7Name(L, "MK Zone"); pc.name = pcn;
            setP(pc, "ADBE Point Control-0001", [r.left + r.width / 2, r.top + r.height / 2]);
            var zc = c7Ctrl(L, "slider", "MK Zoom zone %", 160); pc = { name: pcn };
            var tf = fx(L, "ADBE Geometry2"); tf.name = c7Name(L, "MK Zoom zone"); setP(tf, "ADBE Geometry2-0011", 1);
            tf.property("ADBE Geometry2-0001").expression = 'effect(' + c7Q(pc.name) + ')(1)';
            tf.property("ADBE Geometry2-0002").expression = 'effect(' + c7Q(pc.name) + ')(1)';
            var SC = tf.property("ADBE Geometry2-0003");
            c7Keys(c, SC, t0, [[0, 0], [Math.max(6, o.dur * 30), 1]], "doux");
            SC.expression = '100+value*(effect(' + c7Q(zc.name) + ')(1)-100)';
            out = L;
        }
        return out;
    }

    // ================================================================ v6.1 : EFFETS CREATORS HOME (valeurs relevees dans leurs tutos)
    function c8Text(o, msg) { var s = c6Lay(o), r = []; for (var i = 0; i < s.length; i++) if (s[i] instanceof TextLayer) r.push(s[i]); if (!r.length) throw msg; return r; }
    // flicker : copie en contour (6 px) dessous + opacite par lettre en ordre aleatoire, graine = time*20
    function c8Flicker(c, P, o) {
        var s = c8Text(o, "Flicker : selectionne un calque de texte."), u = v2u(c), out = null;
        for (var i = 0; i < s.length; i++) {
            var L = s[i], d = L.duplicate(); d.name = uniq(c, L.name + " (contour)"); d.moveAfter(L);
            var tp = d.property("ADBE Text Properties").property("ADBE Text Document"), doc = tp.value;
            try { doc.applyStroke = true; doc.strokeColor = doc.fillColor; doc.strokeWidth = Math.max(2, Math.round(6 * u)); doc.applyFill = false; tp.setValue(doc); } catch (e) {}
            try { while (d.property("ADBE Text Properties").property("ADBE Text Animators").numProperties) d.property("ADBE Text Properties").property("ADBE Text Animators").property(1).remove(); } catch (e) {}
            var an = textAnimator(L, "MK Flicker"); animProp(an, "ADBE Text Opacity", 0);
            var sl = fullSelector(an);
            c7Keys(c, sl.property("ADBE Text Percent Start"), o.start, [[0, 0], [Math.max(6, o.dur * 30), 80]], "lin");
            try { var adv = sl.property("ADBE Text Range Advanced"); adv.property("ADBE Text Randomize Order").setValue(1); adv.property("ADBE Text Random Seed").expression = 'Math.round(time*20)'; } catch (e) {}
            out = L;
        }
        return out;
    }
    // compteur : curseur 0 -> nombre (ligne 1 du Texte, sinon 1000) sur la Duree, arrondi + espaces des milliers, arrivee tres freinee
    function c8Counter(c, P, o) {
        var u = v2u(c), target = parseFloat(String(v2L(o, 0, "1000")).replace(/[^\d.,-]/g, "").replace(",", ".")) || 1000;
        var s = c6Lay(o), L = null; for (var i = 0; i < s.length; i++) if (s[i] instanceof TextLayer) { L = s[i]; break; }
        if (!L) { L = v2Text(c, "0", { size: 150 * u, fill: WH, stroke: BK, sw: 6 * u, name: "MK Compteur", pos: [c.width / 2, c.height / 2] }); timeRange(L, c, o.start, Math.max(o.dur + 2, 3)); }
        var sc = c7Ctrl(L, "slider", "MK Compteur", 0), sp = sc.property(1);
        c7Keys(c, sp, o.start, [[0, 0], [Math.max(6, o.dur * 30), target]], "sk");
        L.property("ADBE Text Properties").property("ADBE Text Document").expression =
            'var n=Math.round(effect(' + c7Q(sc.name) + ')(1)), s=String(Math.abs(n)), r=""; while(s.length>3){r=" "+s.slice(-3)+r; s=s.slice(0,-3);} (n<0?"-":"")+s+r';
        return L;
    }
    // texte qui monte dans un cadre : animateur position +250 px et opacite 0 -> 0 (depart franc, arrivee tres freinee) + masque autour du texte
    function c8Rise(c, P, o) {
        var s = c8Text(o, "Texte qui monte : selectionne un calque de texte."), u = v2u(c), out = null;
        for (var i = 0; i < s.length; i++) {
            var L = s[i], r = L.sourceRectAtTime(o.start, false), pad = 12 * u;
            var an = textAnimator(L, "MK Monte"), pp = animProp(an, "ADBE Text Position 3D", [0, 250 * u, 0]), op = animProp(an, "ADBE Text Opacity", 0);
            fullSelector(an);
            c7Keys(c, pp, o.start, [[0, [0, 250 * u, 0]], [12, [0, 0, 0]]], "sk");
            c7Keys(c, op, o.start, [[0, 0], [12, 100]], "sk");
            var m = L.property("ADBE Mask Parade").addProperty("ADBE Mask Atom"), sh = new Shape();
            sh.vertices = [[r.left - pad, r.top - pad], [r.left + r.width + pad, r.top - pad], [r.left + r.width + pad, r.top + r.height + pad], [r.left - pad, r.top + r.height + pad]]; sh.closed = true;
            m.property("ADBE Mask Shape").setValue(sh); m.name = "MK Cadre";
            out = L;
        }
        return out;
    }
    // texte glisse lettre par lettre : position 150 + opacite 0, decalage -100 -> 100, forme rampe montante, lissage bas 100 %
    function c8Slide(c, P, o) {
        var s = c8Text(o, "Texte glisse : selectionne un calque de texte."), u = v2u(c), out = null;
        for (var i = 0; i < s.length; i++) {
            var L = s[i], an = textAnimator(L, "MK Glisse");
            animProp(an, "ADBE Text Position 3D", [150 * u, 0, 0]); animProp(an, "ADBE Text Opacity", 0);
            var sl = fullSelector(an);
            c7Keys(c, sl.property("ADBE Text Percent Offset"), o.start, [[0, -100], [Math.max(10, o.dur * 30), 100]], "doux");
            try { var adv = sl.property("ADBE Text Range Advanced"); adv.property("ADBE Text Range Shape").setValue(2); adv.property("ADBE Text Levels Min Ease").setValue(100); } catch (e) {}
            out = L;
        }
        return out;
    }
    // surligneur : rectangle jaune 50 % sous le texte, qui se deroule de gauche a droite en 10 images
    function c8Highlight(c, P, o) {
        var s = c8Text(o, "Surligneur : selectionne le calque de texte."), u = v2u(c), out = null;
        for (var i = 0; i < s.length; i++) {
            var L = s[i], b = c7Box(c, L, o.start); if (!b) throw "Surligneur : le texte ne doit pas avoir de parent ni de rotation.";
            var h = v2Shape(c, "MK Surligneur " + L.name), g = grp(h, "surligneur");
            rect(g, [b.w + 16 * u, b.h * 0.62], [(b.w + 16 * u) / 2, 0], 6 * u); fill(g, [1, 0.86, 0.1]);
            T(h).property("ADBE Anchor Point").setValue([0, 0]); T(h).property("ADBE Position").setValue([b.x - 8 * u, b.cy + b.h * 0.12]);
            T(h).property("ADBE Opacity").setValue(55); h.moveAfter(L); timeRange(h, c, o.start, Math.max(o.dur + 1, 2));
            c7Keys(c, T(h).property("ADBE Scale"), o.start, [[0, [0, 100]], [10, [100, 100]]], "sk");
            out = h;
        }
        return out;
    }
    // fantome : effet Echo (3 echos, attenuation 0,3, intervalle -0,02 s)
    function c8Echo(c, P, o) {
        var s = c6Need(o, "Fantome : selectionne l'element qui bouge."), out = null;
        for (var i = 0; i < s.length; i++) {
            var e = fx(s[i], "ADBE Echo"); e.name = c7Name(s[i], "MK Fantome");
            setP(e, "ADBE Echo-0001", -0.02); setP(e, "ADBE Echo-0002", 3); setP(e, "ADBE Echo-0003", 1); setP(e, "ADBE Echo-0004", 0.3);
            out = s[i];
        }
        return out;
    }
    // mettre en valeur : calque d'effets au-dessus, masque elliptique inverse autour de l'element (contour 60), exposition 0 -> -2,5
    function c8Focus(c, P, o) {
        var s = c6Need(o, "Mettre en valeur : selectionne l'element a garder lumineux."), u = v2u(c), b = c7Box(c, s[0], o.start);
        if (!b) b = { cx: c.width / 2, cy: c.height / 2, w: c.width * 0.4, h: c.height * 0.4 };
        var a = adjust(c, "MK Focus", o.start, Math.max(o.dur + 1, c.duration - o.start)); a.moveToBeginning();
        var m = a.property("ADBE Mask Parade").addProperty("ADBE Mask Atom"), sh = new Shape(), rx = b.w * 0.62, ry = b.h * 0.62, kk = 0.5523;
        sh.vertices = [[b.cx, b.cy - ry], [b.cx + rx, b.cy], [b.cx, b.cy + ry], [b.cx - rx, b.cy]];
        sh.inTangents = [[-rx * kk, 0], [0, -ry * kk], [rx * kk, 0], [0, ry * kk]]; sh.outTangents = [[rx * kk, 0], [0, ry * kk], [-rx * kk, 0], [0, -ry * kk]]; sh.closed = true;
        m.property("ADBE Mask Shape").setValue(sh); m.inverted = true; m.property("ADBE Mask Feather").setValue([60 * u, 60 * u]); m.name = "MK Zone gardee";
        var ex = fx(a, "ADBE Exposure2"), ep = c6P(ex, /^(exposure|exposition)$/i, undefined, PropertyValueType.OneD) || c6P(ex, /expo/i, undefined, PropertyValueType.OneD);
        if (ep) c7Keys(c, ep, o.start, [[0, 0], [12, -2.5]], "doux");
        return a;
    }

    // ================================================================ v6.2 : outils communs (fenetres, images, lueur, trajet en points)
    var VC_IMG_FILTER = "Images:*.png;*.jpg;*.jpeg;*.psd;*.gif;*.tif;*.tiff;*.bmp";
    function vcPickImage(title, multi) {
        var r = null, d = loadStr("v62imgDir", "");
        try { if (d && new Folder(d).exists) r = new File(d + "/_").openDlg(title, VC_IMG_FILTER, !!multi); else r = File.openDialog(title, VC_IMG_FILTER, !!multi); }
        catch (e) { try { r = File.openDialog(title, VC_IMG_FILTER, !!multi); } catch (e2) { r = null; } }
        if (!r) return multi ? [] : null;
        var a = (r instanceof Array) ? r : [r];
        try { saveStr("v62imgDir", a[0].parent.fsName); } catch (e) {}
        return multi ? a : a[0];
    }
    function vcFonts(list) {
        var out = [];
        for (var i = 0; i < list.length; i++) { try { if (app.fonts.getFontsByPostScriptName(list[i]).length) out.push(list[i]); } catch (e) {} }
        if (!out.length) out.push(list[list.length - 1]);
        return out;
    }
    // place un calque dans une boite (cover = remplit, sinon tient dedans) ; flip = retourne horizontalement
    function vcFit(c, L, cx, cy, w, h, cover, flip) {
        var r = L.sourceRectAtTime(c.time, false); if (!r.width || !r.height) return;
        var k = (cover ? Math.max(w / r.width, h / r.height) : Math.min(w / r.width, h / r.height)) * 100, tr = T(L);
        var S = tr.property("ADBE Scale"), Po = tr.property("ADBE Position"), A = tr.property("ADBE Anchor Point");
        try { while (S.numKeys) S.removeKey(1); S.expression = ""; } catch (e) {}
        try { while (Po.numKeys) Po.removeKey(1); Po.expression = ""; } catch (e) {}
        try { var av = A.value; av[0] = r.left + r.width / 2; av[1] = r.top + r.height / 2; A.setValue(av); } catch (e) {}
        var sv = S.value; sv[0] = flip ? -k : k; sv[1] = k; S.setValue(sv);
        if (Po.dimensionsSeparated) { tr.property("ADBE Position_0").setValue(cx); tr.property("ADBE Position_1").setValue(cy); }
        else { var pv = Po.value; pv[0] = cx; pv[1] = cy; Po.setValue(pv); }
    }
    // fenetre "liste d'objets" : une ligne = un nom + une image (fichier) ou un calque ; ajout illimite, renommer, reordonner
    // (vcItemsDialog : voir v6.5 plus bas)
    // lueur forte : Deep Glow s'il est installe, sinon 3 lueurs natives empilees
    function vcDeepGlow(L, u, k) {
        var e = null, names = ["PEDG", "Deep Glow", "PEDG2", "Deep Glow 2"], i;
        for (i = 0; i < names.length && !e; i++) { try { e = fx(L, names[i]); } catch (er) { e = null; } }
        if (e) { c6P(e, /^(radius|rayon)/i, Math.round(140 * u * k), PropertyValueType.OneD); c6P(e, /^(exposure|exposition)/i, 0.5 * k, PropertyValueType.OneD); return e; }
        var R = [[25, 1.6], [90, 1.2], [260, 0.9]];
        for (i = 0; i < 3; i++) { var g = fx(L, "ADBE Glo2"); setP(g, "ADBE Glo2-0002", 15); setP(g, "ADBE Glo2-0003", Math.round(R[i][0] * u * Math.max(0.5, k))); setP(g, "ADBE Glo2-0004", R[i][1] * Math.min(1.5, k)); }
        return null;
    }
    // contour dechire d'une boite (dents vers l'interieur, amplitude a)
    function tornPoly(x, y, w, h, a, n) {
        var v = [], k, ph = Math.random() * 6, kj = 0;
        var jag = function () { kj++; return a * Math.max(0.05, 0.55 + 0.3 * Math.sin(kj * 0.23 + ph) + 0.15 * Math.sin(kj * 0.61 + ph * 2) + (Math.random() - 0.5) * 0.4); };
        var nx = Math.max(8, Math.round(n * w / (w + h))), ny = Math.max(6, Math.round(n * h / (w + h)));
        for (k = 0; k < nx; k++) v.push([x + w * k / nx, y + jag()]);
        for (k = 0; k < ny; k++) v.push([x + w - jag(), y + h * k / ny]);
        for (k = 0; k < nx; k++) v.push([x + w - w * k / nx, y + h - jag()]);
        for (k = 0; k < ny; k++) v.push([x + jag(), y + h - h * k / ny]);
        return v;
    }
    // nom de revelation : gros, contour noir, ombre dure couleur Accent, lettres qui poppent une par une
    function vcRevealName(c, name, acc, t, dur, pos) {
        var u = Math.min(c.width, c.height) / 1080;
        var tx = mkText(c, String(name).toUpperCase(), { size: Math.round(120 * u), font: pickFont(["Montserrat-Black", "Arial-Black", "Impact"]), fill: WH, stroke: BK, sw: Math.round(12 * u) });
        tx.name = uniq(c, "MK Nom"); tx.label = 9;
        ctrl(tx, "color", "MK Couleur", acc);
        T(tx).property("ADBE Position").setValue([pos[0], Math.min(c.height * 0.9, pos[1])]);
        T(tx).property("ADBE Rotate Z").setValue(-3);
        var an = textAnimator(tx, "Lettres"); animProp(an, "ADBE Text Scale 3D", [0, 0, 100]); animProp(an, "ADBE Text Opacity", 0);
        fullSelector(an).property("ADBE Text Percent Start").expression = 'linear(time-inPoint,0,' + Math.max(0.25, Math.min(0.8, String(name).length * 0.05)).toFixed(2) + ',0,100)';
        shadow(tx, 100, Math.round(10 * u), 0, acc, E("MK Couleur"));
        shadow(tx, 60, Math.round(6 * u), Math.round(20 * u), BK);
        T(tx).property("ADBE Scale").expression = 'value*(1+0.04*(time-inPoint)/Math.max(1,outPoint-inPoint))';
        T(tx).property("ADBE Opacity").expression = FADE_OUT;
        timeRange(tx, c, t, dur);
        return tx;
    }
    // TRAJET en 2 temps : "Ajouter un point" pose un repere (null) que tu deplaces sur la carte ; "Fini" trace le chemin par les points, dans l'ordre
    var VC_PT = /^MK Trajet point (\d+)$/;
    function v2RoutePoint(c, P, o) {
        var u = v2u(c), n = 0, prev = null, i, m;
        for (i = 1; i <= c.numLayers; i++) { m = VC_PT.exec(c.layer(i).name); if (m && parseInt(m[1], 10) > n) { n = parseInt(m[1], 10); prev = c.layer(i); } }
        n++;
        var nm = vcAsk("trajet", "Point " + n + " du trajet", [{ k: "nom", l: "Nom du lieu (vide = sans nom)", t: "text", d: n == 1 ? "Depart" : "" }]).nom;
        var pos = [c.width / 2, c.height / 2];
        if (prev) { try { var pp = T(prev).property("ADBE Position").valueAtTime(c.time, false); pos = v2Clamp([pp[0] + c.width * 0.14, pp[1] - c.height * 0.1], c, 80 * u); } catch (e) {} }
        var L = c.layers.addNull(); L.name = "MK Trajet point " + n; L.label = 1;
        try { L.comment = trim(nm); } catch (e) {}
        T(L).property("ADBE Position").setValue(pos);
        for (i = 1; i <= c.numLayers; i++) try { c.layer(i).selected = false; } catch (e) {}
        L.selected = true;
        return L;
    }
    function vcRoutePin(c, N, label, start, dur, u) {
        var R = 34 * u, K = 0.5523 * R, RED = [0.92, 0.15, 0.15];
        var l = c.layers.addShape(); l.name = uniq(c, "MK Epingle"); l.label = 11;
        ctrl(l, "color", "MK Couleur", RED); ctrl(l, "slider", "MK Taille %", 100);
        var gi = grp(l, "centre"); ellipse(gi, [R * 0.9, R * 0.9], [0, -R * 2.05]); fill(gi, WH);
        var gp = grp(l, "goutte");
        pathT(gp, [[0, 0], [-R, -R * 2.0], [0, -R * 3.05], [R, -R * 2.0]], [[0, 0], [-R * 0.25, R * 0.55], [-K, 0], [0, -K]], [[0, 0], [0, -K], [K, 0], [R * 0.25, R * 0.55]], true);
        fill(gp, RED, E("MK Couleur")); stroke(gp, WH, 4 * u);
        T(l).property("ADBE Position").expression = 'var N=' + LREF(N) + ', P=N.toComp(N.anchorPoint), t=time-inPoint; var y=t<0.35?-' + Math.round(c.height * 0.4) + '*Math.pow(1-t/0.35,2):-Math.abs(Math.sin((t-0.35)*9))*' + Math.round(18 * u) + '*Math.exp(-6*(t-0.35)); [P[0],P[1]+y]';
        T(l).property("ADBE Scale").expression = 'var t=time-inPoint-0.35, s=' + E("MK Taille %") + '; var q=t>0?0.15*Math.exp(-8*t)*Math.cos(t*20):0; [s*(1+q), s*(1-q)]';
        T(l).property("ADBE Opacity").expression = FADE_OUT;
        shadow(l, 50, 6, 10);
        timeRange(l, c, start, dur);
        if (label) {
            var t = v2Text(c, label, { size: 40 * u, stroke: BK, sw: 6 * u, just: ParagraphJustification.LEFT_JUSTIFY, anchor: "left-center", name: "MK Epingle texte", pos: [0, 0] });
            t.parent = l; T(t).property("ADBE Position").setValue([R * 1.4, -R * 2.0]);
            T(t).property("ADBE Opacity").expression = FADE_OUT;
            timeRange(t, c, start, dur);
        }
        return l;
    }
    function v2RouteDone(c, P, o) {
        var u = v2u(c), pts = [], i, m;
        for (i = 1; i <= c.numLayers; i++) { m = VC_PT.exec(c.layer(i).name); if (m) pts.push({ n: parseInt(m[1], 10), L: c.layer(i) }); }
        if (pts.length < 2) throw "Trajet : pose au moins 2 points avec \"Ajouter un point\", deplace-les sur la carte, puis clique Fini.";
        pts.sort(function (a, b) { return a.n - b.n; });
        var base = uniq(c, "MK Trajet trace"), t0 = c.time, n = pts.length, travel = Math.max(0.8, (n - 1) * 0.7), D = Math.max(o.dur + 4, travel + 2.5), refs = [], labs = [];
        for (i = 0; i < n; i++) {
            var lab = ""; try { lab = trim(pts[i].L.comment || ""); } catch (e) {}
            labs.push(lab); pts[i].L.name = base + " / point " + (i + 1); refs.push(LREF(pts[i].L));
        }
        var l = v2Shape(c, base);
        ctrl(l, "color", "MK Couleur", [0.92, 0.15, 0.15]);
        ctrl(l, "slider", "MK Epaisseur", Math.round(8 * u));
        var g = grp(l, "trajet"), pth = path(g, [[0, 0], [10, 10]], false);
        pth.property("ADBE Vector Shape").expression = 'var L=[' + refs.join(',') + '], p=[], it=[], ot=[], i; for(i=0;i<L.length;i++) p.push(fromComp(L[i].toComp(L[i].anchorPoint))); for(i=0;i<p.length;i++){ var a=p[Math.max(0,i-1)], b=p[Math.min(p.length-1,i+1)], d=mul(sub(b,a),0.22); it.push(mul(d,-1)); ot.push(d); } createPath(p,it,ot,false)';
        drawOn2(g, '0.5', String(travel));
        var st = stroke(g, [0.92, 0.15, 0.15], 8 * u, E("MK Couleur"), E("MK Epaisseur"));
        try { var ds = st.property("ADBE Vector Stroke Dashes"); ds.addProperty("ADBE Vector Stroke Dash 1").setValue(Math.round(22 * u)); ds.addProperty("ADBE Vector Stroke Gap 1").setValue(Math.round(16 * u)); } catch (e) {}
        roundCap(st);
        shadow(l, 45, 4 * u, 8 * u);
        timeRange(l, c, t0, D);
        for (i = 0; i < n; i++) { var ti = t0 + (i ? 0.5 + travel * i / (n - 1) : 0.1); vcRoutePin(c, pts[i].L, labs[i], ti, Math.max(0.5, t0 + D - ti), u); }
        for (i = 0; i < n; i++) try { pts[i].L.selected = false; } catch (e) {}
        return l;
    }
    // emote a partir de TON image (PNG trouve sur internet, detoure) : meme pop et balancement que les emotes dessinees
    function v2EmotePng(c, P, o) {
        var fs0 = vcPickImage("Choisis ton emote (PNG detoure)", true), fs = [], u = v2u(c), base = selPos(c), out = null;
        for (var q0 = 0; q0 < fs0.length; q0++) if (fs0[q0] && fs0[q0].exists) fs.push(fs0[q0]);
        if (!fs.length) { var sl = vcSlot(c, 220 * u, 220 * u, o.start, o.dur + 1, "emote (PNG)"); T(sl).property("ADBE Position").setValue(v2Clamp([base[0] + 120 * u, base[1] - 180 * u], c, 110 * u)); T(sl).property("ADBE Scale").expression = POP("0"); return sl; }
        for (var i = 0; i < fs.length; i++) {
            var L = c.layers.add(importImg(fs[i])); L.name = uniq(c, "MK Emote " + decodeURI(fs[i].name).replace(/\.[^.]+$/, ""));
            var pos = v2Clamp([base[0] + (120 + i * 150) * u, base[1] - 180 * u], c, 90 * u);
            vcFit(c, L, pos[0], pos[1], 200 * u, 200 * u, false, false);
            ctrl(L, "slider", "MK Taille %", 100);
            T(L).property("ADBE Scale").expression = POP(String(i * 0.12), E("MK Taille %") + '/100');
            T(L).property("ADBE Rotate Z").expression = 'var t=time-inPoint; 8+14*Math.exp(-5*t)*Math.cos(t*16)';
            T(L).property("ADBE Opacity").expression = FADE_OUT;
            timeRange(L, c, o.start, o.dur + 1);
            out = L;
        }
        return out;
    }

    // ================================================================ v6.3 : CATALOGUE 8 (effets Numiss, d'apres ses showreels et timelapses)
    // Regle : les visuels viennent de "2 - Bibliotheque\Assets Numiss" (tes fichiers) ; le reste = texte, aplats, masques et effets AE.
    function numDir() { return VC_LIB() + "/Assets Numiss"; }
    function numFile(sub, base) {
        var ex = ["png", "jpg", "jpeg", "mp4", "mov", "tif", "psd"], i;
        for (i = 0; i < ex.length; i++) { var f = new File(numDir() + "/" + sub + "/" + base + "." + ex[i]); if (f.exists) return f; }
        return null;
    }
    // importe un fichier de la bibliotheque Numiss comme calque (null si le fichier n'est pas la)
    function numLayer(c, sub, base, name, t0, D, cover) {
        var f = numFile(sub, base); if (!f) return null;
        var L = c.layers.add(importImg(f)); L.name = uniq(c, name); timeRange(L, c, t0, D);
        if (cover !== false) vcFit(c, L, c.width / 2, c.height / 2, c.width, c.height, true, false);
        return L;
    }
    // propriete d'effet par nom (cherche aussi dans les groupes)
    function numProp(g, re, ty) {
        for (var k = 1; k <= g.numProperties; k++) {
            var q = g.property(k);
            try {
                if (q.propertyType == PropertyType.PROPERTY) { if ((!ty || q.propertyValueType == ty) && re.test(q.name)) return q; }
                else { var r = numProp(q, re, ty); if (r) return r; }
            } catch (e) {}
        }
        return null;
    }
    // masque arrondi sur le calque lui-meme (autour de son contenu)
    function numRoundMask(c, L, rad) {
        var r = L.sourceRectAtTime(c.time, false), x0 = r.left, y0 = r.top, x1 = r.left + r.width, y1 = r.top + r.height, k = 0.5523 * rad;
        var v = [[x0 + rad, y0], [x1 - rad, y0], [x1, y0 + rad], [x1, y1 - rad], [x1 - rad, y1], [x0 + rad, y1], [x0, y1 - rad], [x0, y0 + rad]];
        var it = [[0, 0], [0, 0], [0, -k], [0, 0], [k, 0], [0, 0], [0, k], [0, 0]], ot = [[0, 0], [k, 0], [0, 0], [0, k], [0, 0], [-k, 0], [0, 0], [0, -k]];
        var m = L.property("ADBE Mask Parade").addProperty("ADBE Mask Atom"), sh = new Shape();
        sh.vertices = v; sh.inTangents = it; sh.outTangents = ot; sh.closed = true; m.property("ADBE Mask Shape").setValue(sh); m.name = "MK Coins arrondis";
        return m;
    }
    // champ de particules (braises qui montent, ou paillettes qui scintillent), en expressions : rien a installer
    function numParticles(c, name, t0, D, kind, cols, n) {
        var u = v2u(c), W = c.width, H = c.height, l = v2ShapeAt(c, name, [0, 0]);
        ctrl(l, "slider", "MK Vitesse %", 100); ctrl(l, "slider", "MK Taille %", 100);
        for (var i = 0; i < n; i++) {
            var g = grp(l, "p" + (i + 1)), d = Math.round((kind == "braises" ? 3 + Math.random() * 5 : 2 + Math.random() * 6) * u);
            ellipse(g, [d, d], [0, 0]); fill(g, cols[i % cols.length]);
            var S = 'seedRandom(' + (i * 17 + 3) + ',true); var W=thisComp.width, H=thisComp.height, k=' + E("MK Vitesse %") + '/100;';
            if (kind == "braises") {
                GT(g).property("ADBE Vector Position").expression = S + 'var x0=random(0,W), sp=random(' + Math.round(60 * u) + ',' + Math.round(200 * u) + ')*k, per=(H+80)/Math.max(1,sp), t=(time+random(0,per))%per; [x0+Math.sin(time*random(1,3)+' + i + ')*random(10,50), H+40-t*sp]';
                GT(g).property("ADBE Vector Group Opacity").expression = S + 'var sp=random(' + Math.round(60 * u) + ',' + Math.round(200 * u) + ')*k, per=(H+80)/Math.max(1,sp), t=(time+random(0,per))%per; 100*Math.sin(Math.PI*t/per)*random(0.4,1)*(0.7+0.3*Math.sin(time*random(8,20)))';
            } else {
                GT(g).property("ADBE Vector Position").expression = S + '[random(0,W), random(0,H)+Math.sin(time*random(0.5,1.5))*20]';
                GT(g).property("ADBE Vector Group Opacity").expression = S + 'var f=random(2,6)*k, ph=random(0,6.28); 100*Math.max(0,Math.sin(time*f+ph))';
            }
            GT(g).property("ADBE Vector Scale").expression = 'var s=' + E("MK Taille %") + '; [s,s]';
        }
        l.blendingMode = BlendingMode.ADD;
        var gw = fx(l, "ADBE Glo2"); setP(gw, "ADBE Glo2-0002", 20); setP(gw, "ADBE Glo2-0003", Math.round(18 * u)); setP(gw, "ADBE Glo2-0004", 1.6);
        timeRange(l, c, t0, D);
        return l;
    }
    function numText(c, str, o) { var t = v2Text(c, str, o); return t; }
    function numStrokeOnly(t, col, w) {
        var sp = t.property("ADBE Text Properties").property("ADBE Text Document"), d = sp.value;
        d.applyFill = false; d.applyStroke = true; d.strokeColor = col; d.strokeWidth = w; sp.setValue(d);
    }
    var NUM_RED = [0.93, 0.12, 0.15], NUM_NAVY = [0.07, 0.11, 0.33];

    // 01 intro : ecran noir qui s'ouvre sur un flash
    function n8Intro(c, P, o) {
        var t0 = o.start, D = Math.max(0.4, o.dur), u = v2u(c), tf = t0 + D;
        var bk = v2Solid(c, BK, "MK Intro noir", t0, D + c.frameDuration); bk.moveToBeginning();
        var fl = v2Solid(c, WH, "MK Intro flash", tf - 0.1, 0.7); fl.moveToBeginning();
        c7Keys(c, T(fl).property("ADBE Opacity"), tf - 0.1, [[0, 0], [3, 100], [18, 0]], "doux");
        var a = adjust(c, "MK Intro lueur", tf - 0.1, 0.9); a.moveAfter(fl);
        var ex = fx(a, "ADBE Exposure2"), ep = c6P(ex, /^(exposure|exposition)$/i, undefined, PropertyValueType.OneD) || c6P(ex, /expo/i, undefined, PropertyValueType.OneD);
        if (ep) c7Keys(c, ep, tf - 0.1, [[0, 0], [3, 2.5], [24, 0]], "doux");
        var gw = fx(a, "ADBE Glo2"); setP(gw, "ADBE Glo2-0002", 40); setP(gw, "ADBE Glo2-0003", Math.round(80 * u)); setP(gw, "ADBE Glo2-0004", 1.5);
        var v = numLayer(c, "02 VFX (videos)", "flash", "MK Intro flash video", tf - 0.2, 1.5); if (v) { v.blendingMode = BlendingMode.SCREEN; v.moveToBeginning(); }
        return bk;
    }
    // 02 barre de recherche qui se tape (curseur souris = 03 Elements PNG/curseur souris.png)
    function n8Search(c, P, o) {
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, txt = v2L(o, 0, "exemple"), D = Math.max(o.dur + 2, 2.2 + txt.length * 0.07);
        var bw = Math.round(Math.min(W * 0.62, 900 * u)), bh = Math.round(76 * u), pos = [W / 2, H / 2];
        var bar = v2ShapeAt(c, "MK Recherche", pos); bar.threeDLayer = true;
        var K = 'var k=ease(time-inPoint,0.35,0.7,0,1);';
        var gl = grp(bar, "loupe"); ellipse(gl, [bh * 0.32, bh * 0.32], [-bh * 0.03, -bh * 0.03]); path(gl, [[bh * 0.09, bh * 0.09], [bh * 0.2, bh * 0.2]], false); roundCap(stroke(gl, WH, 3.5 * u));
        GT(gl).property("ADBE Vector Position").expression = K + '[(' + (-bw / 2 + bh * 0.62) + ')*k,0]';
        var gb = grp(bar, "barre"), rb = rect(gb, [bh, bh], [0, 0], bh / 2);
        rb.property("ADBE Vector Rect Size").expression = K + '[' + bh + '+' + (bw - bh) + '*k,' + bh + ']';
        stroke(gb, WH, 2.5 * u); var fb = fill(gb, WH); fb.property("ADBE Vector Fill Opacity").setValue(10);
        T(bar).property("ADBE Scale").expression = POP("0");
        T(bar).property("ADBE Rotate X").expression = 'var o=outPoint-time; o<0.5?ease(o,0,0.5,-65,0):0';
        T(bar).property("ADBE Opacity").expression = 'var o=outPoint-time; o<0.5?linear(o,0,0.5,0,100):100';
        timeRange(bar, c, t0, D);
        var t = v2Text(c, txt, { size: 40 * u, font: pickFont(["SegoeUI", "Roboto-Regular", "ArialMT"]), just: ParagraphJustification.LEFT_JUSTIFY, anchor: "left-center", name: "MK Recherche texte", pos: [W / 2 - bw / 2 + bh * 1.05, H / 2] });
        t.property("ADBE Text Properties").property("ADBE Text Document").expression = 'var s=value+"", n=Math.max(0,Math.floor((time-inPoint-0.8)*14)); s.substr(0,n)+((Math.floor(time*2.5)%2)?"|":" ")';
        t.threeDLayer = true; t.parent = bar; timeRange(t, c, t0, D);
        var cur = numLayer(c, "03 Elements PNG", "curseur souris", "MK Recherche curseur", t0, D, false);
        if (cur) {
            vcFit(c, cur, 0, 0, 60 * u, 60 * u, false, false);
            var ar = cur.sourceRectAtTime(t0, false); T(cur).property("ADBE Anchor Point").setValue([ar.left + ar.width * 0.2, ar.top + ar.height * 0.08]);
            c7Keys(c, T(cur).property("ADBE Position"), t0, [[0, [W * 0.66, H * 0.8]], [8, [W / 2 + 6 * u, H / 2 + 6 * u]], [24, [W / 2 + bw * 0.15, H / 2 + bh * 0.9]]], "doux");
            c7Keys(c, T(cur).property("ADBE Scale"), t0, [[8, T(cur).property("ADBE Scale").value], [10, [T(cur).property("ADBE Scale").value[0] * 0.85, T(cur).property("ADBE Scale").value[1] * 0.85, 100]], [13, T(cur).property("ADBE Scale").value]], "doux");
            cur.moveToBeginning();
        }
        return bar;
    }
    // 04 titre neon (contour lumineux) + barre de chargement, entree en 3D
    function n8NeonTitle(c, P, o) {
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, D = o.dur + 2.5, out = [];
        var nl = c.layers.addNull(); nl.name = uniq(c, "MK Titre neon"); nl.threeDLayer = true; T(nl).property("ADBE Position").setValue([W / 2, H / 2, 0]); timeRange(nl, c, t0, D);
        c7Keys(c, T(nl).property("ADBE Rotate Y"), t0, [[0, -35], [20, 0]], "sk"); c7Keys(c, T(nl).property("ADBE Rotate X"), t0, [[0, 18], [20, 0]], "sk");
        var t = v2Text(c, v2L(o, 0, "EXEMPLE").toUpperCase(), { size: 190 * u, font: pickFont(["Fredoka-Bold", "Montserrat-Black", "Arial-Black"]), name: "MK Titre neon texte", pos: [W / 2, H * 0.47] });
        try { var td0 = t.property("ADBE Text Properties").property("ADBE Text Document"), dv0 = td0.value; dv0.applyFill = true; dv0.fillColor = [1, 1, 1]; dv0.applyStroke = true; dv0.strokeColor = [0.92, 0.9, 1]; dv0.strokeWidth = Math.round(10 * u); dv0.strokeOverFill = false; td0.setValue(dv0); } catch (e) {}
        vcDeepGlow(t, u, 0.9);
        T(t).property("ADBE Opacity").expression = 'var t=time-inPoint; t<0.6?((Math.floor(t*24)%3==1)?25:100):100';
        out.push(t);
        var s = v2Text(c, v2L(o, 1, "exemple"), { size: 46 * u, font: pickFont(["PixelifySans-Bold", "PressStart2P-Regular", "Consolas-Bold"]), fill: [1, 0.84, 0.25], name: "MK Titre neon sur-titre", pos: [W / 2, H * 0.47 - 150 * u] });
        T(s).property("ADBE Scale").expression = POP("0.3"); out.push(s);
        var bw = Math.round(420 * u), bh = Math.round(22 * u), by = H * 0.47 + 150 * u;
        var b = v2ShapeAt(c, "MK Titre neon chargement", [W / 2, by]); ctrl(b, "slider", "MK Chargement %", 0);
        var gf = grp(b, "remplissage"), rf = rect(gf, [10, bh - 8 * u], [0, 0], (bh - 8 * u) / 2);
        rf.property("ADBE Vector Rect Size").expression = 'var p=Math.max(0.02,Math.min(1,' + E("MK Chargement %") + '/100)); [' + (bw - 8 * u) + '*p,' + (bh - 8 * u) + ']';
        rf.property("ADBE Vector Rect Position").expression = 'var p=Math.max(0.02,Math.min(1,' + E("MK Chargement %") + '/100)); [-' + (bw - 8 * u) / 2 + '+' + (bw - 8 * u) / 2 + '*p,0]';
        fill(gf, WH);
        var gt = grp(b, "piste"); rect(gt, [bw, bh], [0, 0], bh / 2); stroke(gt, WH, 2.5 * u);
        c7Keys(c, b.property("ADBE Effect Parade").property("MK Chargement %").property("ADBE Slider Control-0001"), t0, [[10, 0], [30, 62], [Math.max(45, (D - 0.4) * 30), 100]], "doux");
        var gw = fx(b, "ADBE Glo2"); setP(gw, "ADBE Glo2-0003", Math.round(14 * u)); out.push(b);
        for (var i = 0; i < out.length; i++) { out[i].threeDLayer = true; out[i].parent = nl; out[i].moveAfter(nl); if (i) T(out[i]).property("ADBE Opacity").expression = FADE_OUT; timeRange(out[i], c, t0, D); }
        T(t).property("ADBE Opacity").expression = 'var t=time-inPoint, o=outPoint-time; (t<0.6?((Math.floor(t*24)%3==1)?25:100):100)*Math.max(0,Math.min(1,o/0.15))';
        return t;
    }
    // 05 titre qui claque : zoom 160 -> 100 %, flou radial qui retombe, volet blanc en sortie
    function n8Slam(c, P, o) {
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, D = o.dur + 1.5;
        var t = v2Text(c, v2L(o, 0, "exemple").replace(/\\r/g, "\r").toUpperCase(), { size: 150 * u, font: pickFont(["Montserrat-Black", "Arial-Black"]), fill: NUM_RED, stroke: [0.12, 0.02, 0.03], sw: 8 * u, name: "MK Titre claque", pos: [W / 2, H / 2] });
        c7Keys(c, T(t).property("ADBE Scale"), t0, [[0, [160, 160]], [4, [96, 96]], [8, [100, 100]]], "sk");
        var rb = null; try { rb = fx(t, "CC Radial Fast Blur"); } catch (e) { rb = null; } var am = rb ? c6P(rb, /amount|quantit/i, undefined, PropertyValueType.OneD) : null;
        try { var ce = c6P(rb, /center|centre/i); if (ce) ce.expression = 'var r=sourceRectAtTime(time,false); [r.left+r.width/2, r.top+r.height/2]'; } catch (e) {}
        try { var zm = c6P(rb, /zoom/i); if (zm) zm.setValue(2); } catch (e) {}
        if (am) c7Keys(c, am, t0, [[0, 90], [6, 0]], "sk");
        shadow(t, 70, 8 * u, 0, BK); mb(c, t); timeRange(t, c, t0, D);
        var w = v2Solid(c, WH, "MK Volet blanc", t0 + D - 0.3, 0.45); w.moveToBeginning();
        c7Keys(c, T(w).property("ADBE Position"), t0 + D - 0.3, [[0, [-W * 0.6, H / 2]], [7, [W / 2, H / 2]], [13, [W * 1.6, H / 2]]], "doux");
        var gb = fx(w, "ADBE Gaussian Blur 2"); setP(gb, "ADBE Gaussian Blur 2-0001", Math.round(60 * u)); setP(gb, "ADBE Gaussian Blur 2-0002", 2);
        mb(c, w);
        var v = numLayer(c, "02 VFX (videos)", "volet blanc", "MK Volet blanc video", t0 + D - 0.3, 1.2); if (v) { w.remove(); v.blendingMode = BlendingMode.SCREEN; vcVoletAR(v); v.moveToBeginning(); }
        return t;
    }
    // 06 braises (VFX braises.mp4 si present, sinon particules) / 45 ambiance karaoke
    // v7.9 : video VFX de la bibliotheque (02 VFX) en mode Ecran : boucle, MK Vitesse %, MK Opacite %, couleur au choix
    // list = noms de fichiers sans extension ; k = celui choisi (sinon le premier trouve) ; null si aucune video
    function vcVfx(c, list, k, name, t0, D, Q) {
        var v = list[k] ? numLayer(c, "02 VFX (videos)", list[k], name, t0, D) : null, i;
        for (i = 0; !v && i < list.length; i++) v = numLayer(c, "02 VFX (videos)", list[i], name, t0, D);
        if (!v) return null;
        v.blendingMode = BlendingMode.SCREEN; v.moveToBeginning();
        ctrl(v, "slider", "MK Vitesse %", Math.max(1, Q.sp)); ctrl(v, "slider", "MK Opacite %", Math.max(0, Math.min(100, Q.op)));
        try { v.timeRemapEnabled = true; v.property("ADBE Time Remapping").expression = 'var d=source.duration, k=Math.max(0.01,' + E("MK Vitesse %") + '/100); var t=(time-inPoint)*k; ' + (Q.once ? 'Math.min(t,d-0.04)' : 't-Math.floor(t/d)*d'); v.outPoint = t0 + D; } catch (e) {}
        T(v).property("ADBE Opacity").expression = 'var f=Math.min(1,(time-inPoint)/0.4,(outPoint-time)/0.4); Math.max(0,f)*' + E("MK Opacite %");
        if (Q.tint) { var tn = fx(v, "ADBE Tint"); setP(tn, "ADBE Tint-0001", c4([0, 0, 0])); setP(tn, "ADBE Tint-0002", c4(Q.col)); setP(tn, "ADBE Tint-0003", 100); }
        return v;
    }
    var N8_BR = ["braises", "braises 2", "braises 3", "braises 4", "braises 5", "braises 6"];
    function n8Embers(c, P, o) {
        var t0 = o.start, D = Math.max(o.dur + 2, 3), Q = { src: 0, op: 100, sp: 100, tint: false, col: [1, 0.55, 0.15] };
        if (!o.noAsk) Q = vcAsk("braises", "Braises", [
            { k: "src", l: "Rendu", t: "select", o: ["Video 1 : etincelles nettes", "Video 2 : fines etincelles + fumee", "Video 3 : bokeh flou", "Video 4 : braises + lueur orange", "Video 5 : etincelles qui filent", "Video 6 : braises discretes", "Particules (generees)"], d: 0 },
            { k: "op", l: "Opacite (%)", t: "num", d: 100 }, { k: "sp", l: "Vitesse (%)", t: "num", d: 100 },
            { k: "tint", l: "Changer la couleur", t: "check", d: false }, { k: "col", l: "Couleur", t: "color", d: [1, 0.55, 0.15] }],
            "Videos : 2 - Bibliotheque\\Assets Numiss\\02 VFX (videos). Si la video choisie manque, la premiere trouvee est prise, sinon les particules.");
        if (Q.src < N8_BR.length) { var v = vcVfx(c, N8_BR, Q.src, "MK Braises", t0, D, Q); if (v) return v; }
        var l = numParticles(c, "MK Braises", t0, D, "braises", [[1, 0.55, 0.1], [1, 0.75, 0.25], [1, 0.35, 0.05]], 70); l.moveToBeginning(); return l;
    }
    function n8Karaoke(c, P, o) {
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, D = Math.max(o.dur + 3, 4);
        var a = adjust(c, "MK Ambiance karaoke", t0, D); a.moveToBeginning();
        var tn = fx(a, "ADBE Tint"); setP(tn, "ADBE Tint-0001", c4([0.2, 0.05, 0.02])); setP(tn, "ADBE Tint-0002", c4([1, 0.72, 0.35])); setP(tn, "ADBE Tint-0003", 22);
        var bc = fx(a, "ADBE Brightness & Contrast 2"); setP(bc, "ADBE Brightness & Contrast 2-0001", -6); setP(bc, "ADBE Brightness & Contrast 2-0002", 8);
        var gw = fx(a, "ADBE Glo2"); setP(gw, "ADBE Glo2-0002", 88); setP(gw, "ADBE Glo2-0003", Math.round(30 * u)); setP(gw, "ADBE Glo2-0004", 0.25);
        var tf = fx(a, "ADBE Geometry2"); try { tf.property("ADBE Geometry2-0003").expression = 'linear(time,inPoint,outPoint,100,105)'; } catch (e) {}
        var em = n8Embers(c, P, { start: t0, dur: D - 2, noAsk: true }); timeRange(em, c, t0, D);
        var lf = v2Solid(c, BK, "MK Ambiance flare", t0, D); lf.moveToBeginning(); lf.blendingMode = BlendingMode.ADD;
        var fl = fx(lf, "ADBE Lens Flare");
        try { fl.property("ADBE Lens Flare-0001").expression = '[thisComp.width*(0.15+0.7*(time-inPoint)/Math.max(1,outPoint-inPoint)), thisComp.height*0.18]'; setP(fl, "ADBE Lens Flare-0002", 55); } catch (e) {}
        var vg = vcSoftVignette(c, "MK Ambiance vignette", t0, D, 45);
        return a;
    }
    // 07 revelation de nom : rayons dores (01 Fonds/rayons dores.png) + paillettes + nom en gros
    function n8NameReveal(c, P, o) {
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, D = o.dur + 2.5, s = c6Lay(o), low = s.length ? v2Lowest(s) : null;
        var r = numLayer(c, "01 Fonds", "rayons dores", "MK Revelation rayons", t0, D, false);
        if (r) {
            vcFit(c, r, W / 2, H * 0.48, W * 0.9, W * 0.9, true, false); T(r).property("ADBE Rotate Z").expression = 'time*12'; T(r).property("ADBE Scale").expression = POP("0");
            var rr = r.sourceRectAtTime(t0, false), cx = rr.left + rr.width / 2, cy = rr.top + rr.height / 2, R = Math.min(rr.width, rr.height) * 0.4, K = 0.5523 * R;
            var mk = r.property("ADBE Mask Parade").addProperty("ADBE Mask Atom"), sh = new Shape();   // bords qui s'estompent (comme la reference)
            sh.vertices = [[cx, cy - R], [cx + R, cy], [cx, cy + R], [cx - R, cy]]; sh.inTangents = [[-K, 0], [0, -K], [K, 0], [0, K]]; sh.outTangents = [[K, 0], [0, K], [-K, 0], [0, -K]]; sh.closed = true;
            mk.property("ADBE Mask Shape").setValue(sh); mk.property("ADBE Mask Feather").setValue([R * 0.75, R * 0.75]);
            if (low) r.moveAfter(low);
        }
        var sp = vcVfx(c, ["confettis", "confettis 2"], 0, "MK Revelation paillettes", t0, D, { sp: 100, op: 90, tint: false, col: WH });
        if (!sp) sp = numParticles(c, "MK Revelation paillettes", t0, D, "paillettes", [[1, 0.9, 0.4], [1, 1, 0.8]], 45);
        if (low) sp.moveBefore(low);
        var t = v2Text(c, v2L(o, 0, "EXEMPLE").toUpperCase(), { size: 140 * u, font: pickFont(["Montserrat-Black", "Arial-Black"]), fill: [0.15, 0.35, 0.95], stroke: WH, sw: 12 * u, name: "MK Revelation nom", pos: [W / 2, H * 0.86] });
        T(t).property("ADBE Scale").expression = POP("0.25"); shadow(t, 80, 6 * u, 10 * u, BK); timeRange(t, c, t0, D); t.moveToBeginning();
        return t;
    }

    // 08 image en noir et blanc + fond blanc qui pop derriere
    function n8ThoughtBW(c, P, o) {
        var s = c6NeedSlot(c, o, 1, c.width * 0.6, c.height * 0.8, "image (passe en N&B)"), u = v2u(c), t0 = o.start, D = o.dur + 2, out = null;
        for (var i = 0; i < s.length; i++) {
            var L = s[i], bw = fx(L, "ADBE Black&White"); bw.name = c7Name(L, "MK Noir et blanc");
            var lv = fx(L, "ADBE Brightness & Contrast 2"); lv.name = c7Name(L, "MK Contraste"); setP(lv, "ADBE Brightness & Contrast 2-0002", 25);
            var b = c7Box(c, L, t0) || { cx: c.width / 2, cy: c.height / 2, w: c.width * 0.5, h: c.height * 0.6 };
            var card = v2ShapeAt(c, "MK Fond blanc " + L.name, [b.cx, b.cy]), g = grp(card, "fond"); rect(g, [b.w + 60 * u, b.h + 60 * u], [0, 0], 18 * u); fill(g, WH);
            T(card).property("ADBE Scale").expression = POP("0"); shadow(card, 45, 8 * u, 20 * u, BK);
            timeRange(card, c, t0, D); card.moveAfter(L);
            c7Anim(c, L, t0, { k: { s: [[2, 0], [8, 106], [12, 100]] } });
            out = card;
        }
        return out;
    }
    // 10 triple ecran incline : les lignes coupent l'ecran, puis les plans glissent (2 a 4 calques)
    function n8Triple(c, P, o) {
        var s = c6NeedSlot(c, o, 3, c.width, c.height, "plan"), u = v2u(c), W = c.width, H = c.height, t0 = o.start, D = Math.max(o.dur + 3, 3), n = Math.min(4, s.length), i;
        if (n < 2) throw "Triple ecran : selectionne au moins 2 calques.";
        var Q = vcAsk("triple", "Triple ecran incline", [{ k: "col", l: "Couleur des traits", t: "color", d: WH }, { k: "ep", l: "Epaisseur (px)", t: "num", d: Math.round(10 * u) },
            { k: "glow", l: "Lueur (%)", t: "num", d: 60 }, { k: "ct", l: "Contour sombre (px, 0 = aucun)", t: "num", d: 0 }, { k: "incl", l: "Inclinaison (%)", t: "num", d: 5 },
            { k: "amp", l: "Ondulation (px, 0 = aucune)", t: "num", d: 0 }, { k: "vit", l: "Vitesse de l'ondulation", t: "num", d: 1 }, { k: "vag", l: "Nombre de vagues", t: "num", d: 2 }]);
        var sl = W * Math.max(0, Q.incl) / 100, cw = W / n, xs = [], wav = Q.amp > 0;
        for (i = 0; i <= n; i++) xs.push(i * cw);
        var ln = v2Shape(c, "MK Triple lignes");
        ctrl(ln, "color", "MK Couleur", Q.col); ctrl(ln, "slider", "MK Epaisseur", Math.max(1, Q.ep)); ctrl(ln, "slider", "MK Lueur %", Math.max(0, Q.glow)); ctrl(ln, "slider", "MK Contour", Math.max(0, Q.ct));
        if (wav) { ctrl(ln, "slider", "MK Ondulation", Q.amp); ctrl(ln, "slider", "MK Ondulation vitesse", Q.vit); ctrl(ln, "slider", "MK Ondulation vagues", Math.max(0.5, Q.vag)); }
        var WV = function () { return 'var Lw=' + LREF(ln) + ', A=Lw.effect("MK Ondulation")(1), S=Lw.effect("MK Ondulation vitesse")(1), V=Lw.effect("MK Ondulation vagues")(1), H=' + H + ', N=28;' +
            'function wx(x0,x1,y,k){var t=(y+20)/(H+40); return x0+(x1-x0)*t+A*Math.sin(2*Math.PI*t*V+time*S*2*Math.PI+k);}'; };
        var bg = v2Solid(c, BK, "MK Triple fond", t0, D); bg.moveAfter(v2Lowest(s));
        for (i = 0; i < n; i++) {
            var L = s[i], xl = i ? xs[i] : -40, xr = i < n - 1 ? xs[i + 1] : W + 40;
            var poly = [[xl + (i ? sl : 0), -10], [xr + (i < n - 1 ? sl : 0), -10], [xr - (i < n - 1 ? sl : 0), H + 10], [xl - (i ? sl : 0), H + 10]];
            coverRect(c, L, xl - sl - Math.max(0, Q.amp), 0, xr - xl + 2 * sl + 2 * Math.max(0, Q.amp), H);
            var m = v2Shape(c, "MK Triple cache " + (i + 1)), gm = grp(m, "cache"), pg = path(gm, poly, true); fill(gm, WH);
            if (wav) {   // les bords du cache suivent la meme vague que les traits (1 px de recouvrement)
                var lft = i ? 'for(var k=0;k<=N;k++){var y=-20+(H+40)*k/N; p.push([wx(' + (xs[i] + sl) + ',' + (xs[i] - sl) + ',y,' + i + ')-1,y]);}' : 'p.push([-80,-20]); p.push([-80,H+20]);';
                var rgt = i < n - 1 ? 'for(var k=N;k>=0;k--){var y=-20+(H+40)*k/N; p.push([wx(' + (xs[i + 1] + sl) + ',' + (xs[i + 1] - sl) + ',y,' + (i + 1) + ')+1,y]);}' : 'p.push([' + (W + 80) + ',H+20]); p.push([' + (W + 80) + ',-20]);';
                pg.property("ADBE Vector Shape").expression = WV() + 'var p=[];' + lft + rgt + 'createPath(p,[],[],true)';
            }
            timeRange(m, c, t0, D); setMatte(L, m);
            var dir = (i % 2) ? 1 : -1, p0 = T(L).property("ADBE Position").value, q0 = p0.slice(0); q0[1] += dir * H * 1.1;
            c7Keys(c, T(L).property("ADBE Position"), t0, [[8 + i * 3, q0], [17 + i * 3, p0]], "sk");
            c7Keys(c, T(m).property("ADBE Position"), t0, [[8 + i * 3, [0, dir * H * 1.05]], [17 + i * 3, [0, 0]]], "sk");
            mb(c, L);
        }
        for (i = 1; i < n; i++) {
            var mkLine = function (nmg, w, colE, opE) {
                var g = grp(ln, nmg), pg2 = path(g, [[xs[i] + sl, -20], [xs[i] - sl, H + 20]], false);
                if (wav) pg2.property("ADBE Vector Shape").expression = WV() + 'var p=[]; for(var k=0;k<=N;k++){var y=-20+(H+40)*k/N; p.push([wx(' + (xs[i] + sl) + ',' + (xs[i] - sl) + ',y,' + i + '),y]);} createPath(p,[],[],false)';
                var tr = C(g).addProperty("ADBE Vector Filter - Trim"); c7Keys(c, tr.property("ADBE Vector Trim End"), t0, [[(i - 1) * 2, 0], [(i - 1) * 2 + 7, 100]], "sk");
                var sk = stroke(g, WH, 10 * u, colE, w); if (opE) sk.property("ADBE Vector Stroke Opacity").expression = opE; roundCap(sk);
            };
            mkLine("trait " + i, E("MK Epaisseur"), E("MK Couleur"), null);
            mkLine("contour " + i, E("MK Epaisseur") + '+2*' + E("MK Contour"), '[0.03,0.03,0.05,1]', E("MK Contour") + '>0?100:0');
        }
        var gw = fx(ln, "ADBE Glo2"); setP(gw, "ADBE Glo2-0003", Math.round(16 * u)); try { gw.property("ADBE Glo2-0004").expression = E("MK Lueur %") + '/100*1.2'; } catch (e) {}
        timeRange(ln, c, t0, D); ln.moveToBeginning();
        return ln;
    }
    // 11 jour / nuit : fond de jour, fond de nuit, ou passage de l'un a l'autre (01 Fonds : jour/nuit, chambre jour/nuit, salon jour/nuit)
    var NUM_PAIRS = [["Ciel", "jour", "nuit"], ["Ciel dessine", "jour dessine", "nuit"], ["Chambre", "chambre jour", "chambre nuit"], ["Salon", "salon jour", "salon nuit"]];
    function n8DayNight(c, P, o, mode) {
        // v6.5 : decor de la bibliotheque OU tes 2 images, force et couleur de la nuit, duree du passage
        var t0 = o.start, D = Math.max(o.dur + 3, 3), s = c6Lay(o), i, names = [];
        for (i = 0; i < NUM_PAIRS.length; i++) names.push(NUM_PAIRS[i][0]);
        names.push("Mes images (choisies ci-dessous)");
        var Q = vcAsk("journuit", mode == "trans" ? "Passage jour -> nuit" : (mode == "jour" ? "Fond de jour" : "Fond de nuit"), [
            { k: "decor", l: "Decor", t: "select", o: names, d: 0 }, { k: "imgJ", l: "Mon image de jour", t: "file", d: "" }, { k: "imgN", l: "Mon image de nuit", t: "file", d: "" },
            { k: "lum", l: "Lumiere de nuit sur l'image (bleue, plus sombre)", t: "check", d: mode != "jour" }, { k: "cNuit", l: "Couleur de la nuit", t: "color", d: [0.55, 0.65, 1] },
            { k: "force", l: "Force de la nuit (%)", t: "num", d: 100 }, { k: "tr", l: "Duree du passage (s)", t: "num", d: 1.5 }],
            "Les decors sont dans Assets Numiss\\01 Fonds (paires \"nom jour\" / \"nom nuit\").");
        var custom = Q.decor >= NUM_PAIRS.length, pr = custom ? null : NUM_PAIRS[Q.decor], k = Math.max(0, Q.force) / 100;
        var low = s.length ? v2Lowest(s) : null;
        var place = function (L) { if (!L) return; if (low) L.moveAfter(low); else L.moveToEnd(); };
        var imp = function (path, base, name) {
            if (custom) { var f = path ? new File(path) : null; if (!f || !f.exists) return null; var L = c.layers.add(importImg(f)); L.name = uniq(c, name); timeRange(L, c, t0, D); vcFit(c, L, c.width / 2, c.height / 2, c.width, c.height, true, false); return L; }
            return numLayer(c, "01 Fonds", base, name, t0, D);
        };
        var day = mode != "nuit" ? imp(Q.imgJ, pr && pr[1], "MK Fond jour") : null;
        var night = mode != "jour" ? imp(Q.imgN, pr && pr[2], "MK Fond nuit") : null;
        if (mode != "nuit" && !day) throw "Fond de jour introuvable" + (custom ? " : choisis ton image de jour." : " : 01 Fonds\\" + pr[1] + ".png/.jpg");
        if (mode != "jour" && !night) throw "Fond de nuit introuvable" + (custom ? " : choisis ton image de nuit." : " : 01 Fonds\\" + pr[2] + ".png/.jpg");
        place(day); place(night); if (night && day) night.moveBefore(day);
        var tr = Math.max(0.1, Q.tr);
        if (mode == "trans") c7Keys(c, T(night).property("ADBE Opacity"), t0, [[0, 0], [tr * 30, 100]], "doux");
        if (Q.lum && mode != "jour") {
            var a = adjust(c, "MK Lumiere de nuit", t0, D); if (s.length) { var hi = s[0]; for (i = 1; i < s.length; i++) if (s[i].index < hi.index) hi = s[i]; a.moveBefore(hi); } else a.moveToBeginning();
            var ex = fx(a, "ADBE Exposure2"), ep = c6P(ex, /^(exposure|exposition)$/i, undefined, PropertyValueType.OneD) || c6P(ex, /expo/i, undefined, PropertyValueType.OneD); if (ep) ep.setValue(-0.9 * k);
            var tn = fx(a, "ADBE Tint"); setP(tn, "ADBE Tint-0001", c4([Q.cNuit[0] * 0.05, Q.cNuit[1] * 0.05, Q.cNuit[2] * 0.12])); setP(tn, "ADBE Tint-0002", c4(Q.cNuit)); setP(tn, "ADBE Tint-0003", 40 * k);
            if (mode == "trans") c7Keys(c, T(a).property("ADBE Opacity"), t0, [[0, 0], [tr * 30, 100]], "doux");
        }
        return night || day;
    }
    // 12 sticker papier decoupe : contour blanc irregulier, ombre dure, image qui saute en 8 images/s
    function n8Sticker(c, P, o) {
        var s = c6Need(o, "Selectionne le PNG detoure."), u = v2u(c), out = null;
        for (var i = 0; i < s.length; i++) {
            var L = s[i], d = gluedCopy(c, L, "MK Sticker contour " + L.name);
            var fl = fx(d, "ADBE Fill"); setP(fl, "ADBE Fill-0002", c4(WH));
            var mm = fx(d, "ADBE Minimax"); setP(mm, "ADBE Minimax-0001", 2); setP(mm, "ADBE Minimax-0002", Math.round(12 * u)); setP(mm, "ADBE Minimax-0003", 1);
            var td = fx(d, "ADBE Turbulent Displace"); setP(td, "ADBE Turbulent Displace-0002", 40); setP(td, "ADBE Turbulent Displace-0003", Math.round(16 * u));
            try { td.property("ADBE Turbulent Displace-0006").expression = 'Math.floor(time*8)*40'; } catch (e) {}
            shadow(d, 75, 8 * u, 0, BK);
            T(L).property("ADBE Rotate Z").expression = 'posterizeTime(8); value+random(-1.5,1.5)';
            out = d;
        }
        return out;
    }
    // 13 onde audio rouge + citation (selectionne le calque son, ou le premier calque avec du son)
    function n8AudioQuote(c, P, o) {
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, D = o.dur + 2, A = null, i, s = o.sel || [];
        for (i = 0; i < s.length && !A; i++) if (s[i].hasAudio) A = s[i];
        for (i = 1; i <= c.numLayers && !A; i++) if (c.layer(i).hasAudio && c.layer(i).audioEnabled) A = c.layer(i);
        if (!A) throw "Onde audio : il faut un calque avec du son dans la compo.";
        var l = v2Solid(c, BK, "MK Onde audio", t0, D); l.moveToBeginning();
        var wv = fx(l, "ADBE Audio Waveform");
        try { wv.property(1).setValue(A.index); } catch (e) {}
        var pa = c6P(wv, /start|depart|début/i, undefined, PropertyValueType.TwoD_SPATIAL) || c6P(wv, /start|depart|début/i), pb = c6P(wv, /end|fin/i, undefined, PropertyValueType.TwoD_SPATIAL) || c6P(wv, /end|fin/i);
        try { if (pa) pa.setValue([0, H * 0.45]); if (pb) pb.setValue([W, H * 0.45]); } catch (e) {}
        c6P(wv, /height|hauteur/i, Math.round(260 * u), PropertyValueType.OneD); c6P(wv, /thickness|epaisseur|épaisseur/i, Math.round(5 * u), PropertyValueType.OneD);
        c6P(wv, /sample|echantillon|échantillon/i, 220, PropertyValueType.OneD);
        for (var k = 1; k <= wv.numProperties; k++) { try { var q = wv.property(k); if (q.propertyValueType == PropertyValueType.COLOR) q.setValue(c4(NUM_RED)); } catch (e) {} }
        var gw = fx(l, "ADBE Glo2"); setP(gw, "ADBE Glo2-0003", Math.round(20 * u)); setP(gw, "ADBE Glo2-0004", 1.4);
        var q2 = v2L(o, 0, "");
        if (q2) {
            var t = v2Text(c, "“" + q2 + "”", { size: 38 * u, font: pickFont(["Montserrat-ExtraBoldItalic", "Montserrat-BlackItalic", "Arial-BoldItalicMT"]), name: "MK Onde citation", pos: [W / 2, H * 0.68] });
            shadow(t, 80, 4 * u, 6 * u, BK); T(t).property("ADBE Opacity").expression = 'Math.min(linear(time-inPoint,0.2,0.5,0,100),linear(outPoint-time,0,0.25,0,100))'; timeRange(t, c, t0, D);
        }
        return l;
    }
    // 14 flash chaud sur la coupe (tete de lecture = coupe)
    function n8WarmFlash(c, P, o) {
        var u = v2u(c), t = c.time, a = adjust(c, "MK Flash chaud", Math.max(0, t - 0.15), 0.6); a.moveToBeginning();
        var ex = fx(a, "ADBE Exposure2"), ep = c6P(ex, /^(exposure|exposition)$/i, undefined, PropertyValueType.OneD) || c6P(ex, /expo/i, undefined, PropertyValueType.OneD);
        if (ep) c7Keys(c, ep, t, [[-3, 0], [0, 2.6], [8, 0]], "doux");
        var tn = fx(a, "ADBE Tint"); setP(tn, "ADBE Tint-0001", c4([0.4, 0.1, 0.02])); setP(tn, "ADBE Tint-0002", c4([1, 0.85, 0.55]));
        c7Keys(c, tn.property("ADBE Tint-0003"), t, [[-3, 0], [0, 60], [8, 0]], "doux");
        var gw = fx(a, "ADBE Glo2"); setP(gw, "ADBE Glo2-0003", Math.round(90 * u)); c7Keys(c, gw.property("ADBE Glo2-0004"), t, [[-3, 0], [0, 2.5], [8, 0]], "doux");
        var v = numLayer(c, "02 VFX (videos)", "flash chaud", "MK Flash chaud video", Math.max(0, t - 0.2), 1) || numLayer(c, "02 VFX (videos)", "flash", "MK Flash chaud video", Math.max(0, t - 0.2), 1); if (v) { v.blendingMode = BlendingMode.SCREEN; v.moveToBeginning(); }
        return a;
    }
    // 16 yeux rouges (Deep Glow si installe) : 2 yeux colles au perso, a placer sur ses yeux ; le perso s'assombrit
    function n8RedEyes(c, P, o) {
        var s = c6Need(o, "Selectionne le perso."), u = v2u(c), t0 = o.start, D = o.dur + 2, L = s[0], b = c7Box(c, L, t0) || { cx: c.width / 2, cy: c.height / 2, w: 300 * u, h: 300 * u };
        var bc = fx(L, "ADBE Brightness & Contrast 2"); bc.name = c7Name(L, "MK Ombre yeux rouges");
        c7Keys(c, bc.property("ADBE Brightness & Contrast 2-0001"), t0, [[0, 0], [9, -45]], "doux");
        var out = null;
        for (var k = 0; k < 2; k++) {
            var e = v2ShapeAt(c, "MK Oeil rouge " + (k ? "droit" : "gauche"), [b.cx + (k ? 1 : -1) * b.w * 0.14, b.y + b.h * 0.3]), g = grp(e, "oeil");
            ellipse(g, [26 * u, 18 * u], [0, 0]); fill(g, [1, 0.1, 0.08]);
            T(e).property("ADBE Scale").expression = 'var t=time-inPoint-0.25; t<0?[0,0]:[100,100*Math.min(1,t/0.12)]*(0.92+0.08*Math.sin(time*25))';
            vcDeepGlow(e, u, 1.2); e.blendingMode = BlendingMode.ADD; e.parent = L; timeRange(e, c, t0, D); e.moveBefore(L); out = e;
        }
        return out;
    }
    // 17 projecteurs (seulement les faisceaux) : derriere les calques selectionnes
    function n8Spotlights(c, P, o) {
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, D = Math.max(o.dur + 3, 3), s = c6Lay(o), out = null, n = 3;
        for (var i = 0; i < n; i++) {
            var x = W * (0.2 + 0.3 * i), l = v2ShapeAt(c, "MK Projecteur " + (i + 1), [x, -20 * u]); ctrl(l, "color", "MK Couleur", [0.55, 0.8, 1]);
            var g = grp(l, "faisceau"); path(g, [[-18 * u, 0], [18 * u, 0], [W * 0.16, H * 1.1], [-W * 0.16, H * 1.1]], true); fill(g, WH, E("MK Couleur")); GT(g).property("ADBE Vector Group Opacity").setValue(32);
            var gh = grp(l, "source"); ellipse(gh, [90 * u, 90 * u], [0, 0]); fill(gh, WH, E("MK Couleur"));
            T(l).property("ADBE Rotate Z").expression = 'value+' + (i - 1) * 14 + '+Math.sin(time*0.9+' + i * 2 + ')*14';
            var gb = fx(l, "ADBE Gaussian Blur 2"); setP(gb, "ADBE Gaussian Blur 2-0001", Math.round(26 * u)); setP(gb, "ADBE Gaussian Blur 2-0003", 0);
            var gw = fx(l, "ADBE Glo2"); setP(gw, "ADBE Glo2-0003", Math.round(60 * u)); setP(gw, "ADBE Glo2-0004", 1.2);
            l.blendingMode = BlendingMode.ADD; T(l).property("ADBE Opacity").expression = 'Math.min(linear(time-inPoint,' + (i * 0.12) + ',' + (i * 0.12 + 0.3) + ',0,100),linear(outPoint-time,0,0.3,0,100))';
            timeRange(l, c, t0, D); if (s.length) l.moveAfter(v2Lowest(s)); out = l;
        }
        // v7.11 : plugins optionnels. Absents : l'effet reste complet, un message le signale.
        var lf = vcLensFx(), wr = vcWrapFx();
        if (lf) {
            var fl = c.layers.addSolid([0, 0, 0], uniq(c, "MK Projecteurs flares"), W, H, c.pixelAspect); fl.blendingMode = BlendingMode.ADD; timeRange(fl, c, t0, D); fl.moveToBeginning();
            for (var f = 0; f < n; f++) { try { var e = fl.property("ADBE Effect Parade").addProperty(lf); vcSetFxPos(e, [W * (0.2 + 0.3 * f), 30 * u]); } catch (er) {} }
            T(fl).property("ADBE Opacity").expression = 'Math.min(linear(time-inPoint,0,0.4,0,85),linear(outPoint-time,0,0.3,0,85))';
        } else VC_WARN.push("Plugin lens flare absent : les faisceaux sont la, sans reflet optique (installe ton plugin de lens flare pour l'ajouter).");
        if (s.length) {
            if (wr) { for (var w = 0; w < s.length; w++) { try { var ew = s[w].property("ADBE Effect Parade").addProperty(wr); ew.name = "MK Light wrap"; vcSetFxLayer(ew, out); } catch (er2) {} } }
            else VC_WARN.push("Plugin light wrap absent : pas de lumiere sur les bords du perso (installe ton plugin de light wrap pour l'ajouter).");
        }
        return out;
    }
    // 20 "Choose your opponent" : titre, 2 boutons (lignes 2 et 3), la main (03 Elements PNG/main wii.png) hesite puis clique
    function n8Choose(c, P, o) {
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, D = Math.max(o.dur + 2.5, 3.5);
        var Q = vcAsk("choisis", "Choose your opponent", [{ k: "t", l: "Titre", t: "text", d: v2L(o, 0, "EXEMPLE") }, { k: "b1", l: "Bouton 1", t: "text", d: v2L(o, 1, "EXEMPLE") }, { k: "b2", l: "Bouton 2", t: "text", d: v2L(o, 2, "EXEMPLE") },
            { k: "choix", l: "La main choisit", t: "select", o: ["Bouton 1", "Bouton 2"], d: 1 },
            { k: "cT", l: "Couleur du titre", t: "color", d: WH }, { k: "cTo", l: "Contour du titre", t: "color", d: [0.25, 0.12, 0.05] }, { k: "cTl", l: "Lueur du titre", t: "color", d: [0.95, 0.5, 0.1] },
            { k: "cB", l: "Fond des boutons", t: "color", d: [0.88, 0.95, 0.97] }, { k: "cBo", l: "Bord des boutons", t: "color", d: [0.35, 0.5, 0.58] }, { k: "cBt", l: "Texte des boutons", t: "color", d: [0.15, 0.2, 0.25] }],
            "La main = 2 - Bibliotheque\\Assets Numiss\\03 Elements PNG\\main wii.png (une seule main qui pointe).");
        var tt = v2Text(c, trim(Q.t), { size: 82 * u, font: pickFont(["LilitaOne", "Fredoka-Bold", "Montserrat-Black"]), fill: Q.cT, stroke: Q.cTo, sw: 10 * u, name: "MK Choisis titre", pos: [W / 2, H * 0.1] });
        shadow(tt, 100, 5 * u, 0, Q.cTl); T(tt).property("ADBE Scale").expression = POP("0"); timeRange(tt, c, t0, D);
        var bx = [W * 0.3, W * 0.7], by = H * 0.86, bw = Math.round(330 * u), bh = Math.round(92 * u), btn = [], lab = [Q.b1, Q.b2];
        for (var k = 0; k < 2; k++) {
            var b = v2ShapeAt(c, "MK Choisis bouton " + (k + 1), [bx[k], by]); ctrl(b, "check", "MK Survol", 0);
            var g = grp(b, "bouton"); rect(g, [bw, bh], [0, 0], 14 * u); stroke(g, Q.cBo, 4 * u); fill(g, Q.cB);
            var t = v2Text(c, trim(lab[k]), { size: 46 * u, font: pickFont(["SegoeUI", "ArialMT"]), fill: Q.cBt, name: "MK Choisis bouton texte " + (k + 1), pos: [bx[k], by] });
            t.parent = b; timeRange(t, c, t0, D); timeRange(b, c, t0, D); t.moveBefore(b);
            T(b).property("ADBE Scale").expression = 'var s=' + E("MK Survol") + '?108:100; var t=time-inPoint-0.2-' + k * 0.08 + '; var x=Math.min(1,t/0.18)-1; var f=t<0?0:1+2.3*x*x*x+1.3*x*x; [s*f,s*f]';
            var gw = fx(b, "ADBE Glo2"); setP(gw, "ADBE Glo2-0003", Math.round(18 * u)); try { gw.property("ADBE Glo2-0004").expression = E("MK Survol") + '?1.2:0'; } catch (e) {}
            btn.push(b);
        }
        var A = Q.choix ? 1 : 0, Bo = 1 - A;   // la main hesite sur l'autre bouton puis choisit
        var svA = btn[A].property("ADBE Effect Parade").property("MK Survol").property("ADBE Checkbox Control-0001"), svB = btn[Bo].property("ADBE Effect Parade").property("MK Survol").property("ADBE Checkbox Control-0001");
        c7Keys(c, svB, t0, [[0, 0], [22, 1], [46, 0]], "hold"); c7Keys(c, svA, t0, [[0, 0], [46, 1]], "hold");
        var hand = numLayer(c, "03 Elements PNG", "main wii", "MK Choisis main", t0, D, false);
        if (hand) {
            var hr = hand.sourceRectAtTime(t0, false); T(hand).property("ADBE Anchor Point").setValue([hr.left + hr.width * 0.337, hr.top + hr.height * 0.03]);   // pointe du doigt
            var hs = 150 * u / Math.max(1, hr.height) * 100; T(hand).property("ADBE Scale").setValue([hs, hs]);
            c7Keys(c, T(hand).property("ADBE Position"), t0, [[6, [W * 0.5, H * 1.15]], [22, [bx[Bo], by]], [36, [bx[Bo] + (A - Bo) * 30 * u, by - 4 * u]], [46, [bx[A], by]]], "doux");
            c7Keys(c, T(hand).property("ADBE Scale"), t0, [[52, [hs, hs]], [55, [hs * 0.85, hs * 0.85]], [59, [hs, hs]]], "doux");
            hand.moveToBeginning(); mb(c, hand);
        } else VC_WARN.push("Main Wii introuvable (03 Elements PNG\\main wii.png).");
        return tt;
    }

    // 22 fenetre de jeu : la video dans un cadre blanc arrondi, sans texte
    function n8GameWindow(c, P, o) {
        var s = c6NeedSlot(c, o, 1, c.width, c.height, "video de jeu"), u = v2u(c), W = c.width, H = c.height, t0 = o.start, D = o.dur + 2, L = s[0];
        var w = W * 0.7, h = w * 9 / 16, cx = W * 0.42, cy = H * 0.47;
        vcFit(c, L, cx, cy, w, h, true, false);
        var m = v2ShapeAt(c, "MK Fenetre cache", [cx, cy]), gm = grp(m, "cache"); rect(gm, [w, h], [0, 0], 24 * u); fill(gm, WH); timeRange(m, c, t0, D); setMatte(L, m);
        var f = v2ShapeAt(c, "MK Fenetre cadre", [cx, cy]), gf = grp(f, "cadre"); rect(gf, [w, h], [0, 0], 24 * u); stroke(gf, WH, 9 * u);
        shadow(f, 70, 10 * u, 30 * u, BK); timeRange(f, c, t0, D); f.moveBefore(m);
        var ls = [m, f]; for (var i = 0; i < 2; i++) c7Anim(c, ls[i], t0, { k: { s: [[0, 60], [7, 104], [11, 100]], o: [[0, 0], [3, 100]] } });
        c7Anim(c, L, t0, { k: { o: [[0, 0], [3, 100]] } });
        return f;
    }
    // 23 fiche perso facon Smash : image qui glisse avec contour blanc, titre qui se revele, ligne blanche, puces qui s'ecrivent
    function n8CharSheet(c, P, o) {
        // v6.9 : fenetre (nom, puces, police, couleurs) + bande de couleur sous le perso
        var s = c6NeedSlot(c, o, 1, c.height * 0.75, c.height, "perso detoure (PNG)"), u = v2u(c), W = c.width, H = c.height, t0 = o.start, D = o.dur + 3, L = s[0], L0 = o.L || [], i;
        var fonts = vcFonts(["Montserrat-Black", "Montserrat-BlackItalic", "BebasNeue-Regular", "Bangers-Regular", "Impact", "Arial-BoldMT"]);
        var pz = []; for (i = 1; i < L0.length; i++) if (trim(L0[i])) pz.push(trim(L0[i]));
        var Q = vcAsk("fiche", "Fiche perso", [{ k: "nom", l: "Nom", t: "text", d: v2L(o, 0, "EXEMPLE") },
            { k: "puces", l: "Points sous la ligne (separes par ;)", t: "text", d: pz.length ? pz.join(" ; ") : "Rapide ; Agile ; Drole" },
            { k: "font", l: "Police du nom", t: "font", o: fonts, d: fonts[0] }, { k: "cTitre", l: "Couleur du nom", t: "color", d: WH },
            { k: "cLigne", l: "Couleur de la ligne et des points", t: "color", d: WH }, { k: "cPuce", l: "Couleur du texte des points", t: "color", d: WH },
            { k: "bande", l: "Bande sous le perso", t: "check", d: true }, { k: "cBande", l: "Couleur de la bande", t: "color", d: [0.98, 0.62, 0.15] },
            { k: "hBande", l: "Hauteur de la bande (% de l'ecran)", t: "num", d: 22 }, { k: "incl", l: "Inclinaison de la bande (degres)", t: "num", d: -8 },
            { k: "fond", l: "Fond", t: "select", o: ["Grille (01 Fonds)", "Couleur unie", "Aucun (ta video)"], d: 0 }, { k: "cFond", l: "Couleur du fond", t: "color", d: [0.12, 0.1, 0.09] },
            { k: "rond", l: "Rond clair derriere le texte", t: "check", d: true }, { k: "contour", l: "Contour blanc autour du perso", t: "check", d: true }]);
        var bottom = L;
        if (Q.fond == 0) { var g = numLayer(c, "01 Fonds", "grille", "MK Fiche fond", t0, D); if (g) { g.moveAfter(L); var bcg = fx(g, "ADBE Brightness & Contrast 2"); setP(bcg, "ADBE Brightness & Contrast 2-0001", -55); bottom = g; } else Q.fond = 1; }
        if (Q.fond == 1) { var sb = v2Solid(c, Q.cFond, "MK Fiche fond", t0, D); sb.moveAfter(L); bottom = sb; }
        if (Q.rond) { var ci = v2ShapeAt(c, "MK Fiche rond", [W * 0.3, H * 0.55]), gc = grp(ci, "rond"); ellipse(gc, [H * 0.8, H * 0.8], [0, 0]); fill(gc, WH); GT(gc).property("ADBE Vector Group Opacity").setValue(7); timeRange(ci, c, t0, D); ci.moveAfter(L); }
        vcFit(c, L, W * 0.72, H * 0.55, W * 0.45, H * 0.85, false, false);
        if (Q.bande) {
            var bh = H * Math.max(2, Q.hBande) / 100, by = H * 0.78, bd = v2ShapeAt(c, "MK Fiche bande", [W * 0.72, by]), gb = grp(bd, "bande");
            rect(gb, [W * 1.4, bh], [0, 0]); fill(gb, Q.cBande); T(bd).property("ADBE Rotate Z").setValue(Q.incl); timeRange(bd, c, t0, D); bd.moveAfter(L);
            c7Keys(c, T(bd).property("ADBE Position"), t0, [[0, [W * 2.2, by]], [8, [W * 0.72, by]]], "sk"); mb(c, bd);
        }
        if (Q.contour) { var d = gluedCopy(c, L, "MK Fiche contour " + L.name), fl = fx(d, "ADBE Fill"); setP(fl, "ADBE Fill-0002", c4(WH));
            var mm = fx(d, "ADBE Minimax"); setP(mm, "ADBE Minimax-0001", 2); setP(mm, "ADBE Minimax-0002", Math.round(14 * u)); setP(mm, "ADBE Minimax-0003", 1); shadow(d, 60, 10 * u, 20 * u, BK); }
        c7Anim(c, L, t0, { k: { x: [[2, 40], [12, 0]] }, e: "sk" }); mb(c, L);
        var title = trim(Q.nom).toUpperCase();
        var t = v2Text(c, title, { size: 110 * u, font: Q.font, fill: Q.cTitre, just: ParagraphJustification.LEFT_JUSTIFY, anchor: "left-center", name: "MK Fiche titre", pos: [W * 0.07, H * 0.26] });
        T(t).property("ADBE Scale").expression = 'var r=sourceRectAtTime(time,false); var k=Math.min(1,' + Math.round(W * 0.5) + '/Math.max(1,r.width)); value*k';
        var an = textAnimator(t, "Lettres"); animProp(an, "ADBE Text Position 3D", [0, -120 * u, 0]); animProp(an, "ADBE Text Opacity", 0);
        var sl = fullSelector(an);
        c7Keys(c, sl.property("ADBE Text Percent Start"), t0, [[4, 0], [4 + Math.max(8, title.length * 2), 100]], "doux");
        shadow(t, 70, 6 * u, 0, BK); timeRange(t, c, t0, D);
        var ln = v2Shape(c, "MK Fiche ligne"), gl = grp(ln, "ligne"); path(gl, [[W * 0.07, H * 0.37], [W * 0.46, H * 0.37]], false); drawOn2(gl, '0.45', '0.4'); stroke(gl, Q.cLigne, 5 * u); timeRange(ln, c, t0, D);
        var items = String(Q.puces).split(/\s*;\s*/), k2 = 0;
        for (i = 0; i < items.length && k2 < 7; i++) {
            if (!trim(items[i])) continue;
            var y = H * 0.44 + k2 * 56 * u, dot = v2ShapeAt(c, "MK Fiche point " + (k2 + 1), [W * 0.08, y]), gd = grp(dot, "point"); ellipse(gd, [14 * u, 14 * u], [0, 0]); fill(gd, Q.cLigne);
            timeRange(dot, c, t0, D); T(dot).property("ADBE Scale").expression = POP(String(0.8 + k2 * 0.5));
            var bt = v2Text(c, trim(items[i]), { size: 34 * u, fill: Q.cPuce, font: pickFont(["Montserrat-SemiBold", "Montserrat-Bold", "ArialMT"]), just: ParagraphJustification.LEFT_JUSTIFY, anchor: "left-center", name: "MK Fiche puce " + (k2 + 1), pos: [W * 0.08 + 24 * u, y] });
            v2Reveal(bt, 0.8 + k2 * 0.5, 22); timeRange(bt, c, t0, D); k2++;
        }
        return t;
    }
    // 25 mur de miniatures : tu choisis les images et leurs titres dans la fenetre
    function n8ThumbWall(c, P, o) {
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, D = o.dur + 3, s = o.sel || [], init = [], i;
        for (i = 0; i < s.length; i++) init.push({ name: String(s[i].name).replace(/\.[^.]+$/, ""), src: { kind: "layer", layer: s[i], label: "calque : " + s[i].name } });
        var r = vcItemsDialog("Mur de miniatures", init, { intro: "Une ligne = une miniature et son titre (le titre peut rester vide).", empty: "Ajouter un titre sans image",
            more: [{ k: "cols", l: "Colonnes (0 = auto)", t: "num", d: 0 }, { k: "titres", l: "Afficher les titres", t: "check", d: true }, { k: "zoom", l: "Zoom arriere + flou qui se nettoie", t: "check", d: true }, { k: "cTitre", l: "Couleur des titres", t: "color", d: WH }] });
        if (!r) throw "Mur de miniatures annule."; var rows = r.rows, n = rows.length; if (!n) throw "Mur de miniatures : ajoute au moins une image.";
        var cols = r.f.cols >= 1 ? Math.round(r.f.cols) : Math.max(2, Math.ceil(Math.sqrt(n * 1.6))), rr = Math.ceil(n / cols), gap = 26 * u, tw = (W * 0.92 - (cols - 1) * gap) / cols, th = tw * 9 / 16, capH = 40 * u;
        var y0 = (H - (rr * (th + capH) + (rr - 1) * gap)) / 2 + th / 2, x0 = (W - (cols * tw + (cols - 1) * gap)) / 2 + tw / 2;
        var nl = c.layers.addNull(); nl.name = uniq(c, "MK Mur miniatures"); T(nl).property("ADBE Position").setValue([W / 2, H / 2]); timeRange(nl, c, t0, D);
        if (r.f.zoom) c7Keys(c, T(nl).property("ADBE Scale"), t0, [[0, [118, 118]], [Math.round(D * 30), [100, 100]]], "doux");
        var bg = v2Solid(c, [0.04, 0.04, 0.05], "MK Mur fond", t0, D);
        for (i = 0; i < n; i++) {
            var cx = x0 + (i % cols) * (tw + gap), cy = y0 + Math.floor(i / cols) * (th + capH + gap), R = rows[i], L = null;
            if (R.src.kind == "file") { L = c.layers.add(importImg(R.src.file)); L.name = uniq(c, "MK Miniature " + (i + 1)); timeRange(L, c, t0, D); }
            else if (R.src.kind == "layer") L = R.src.layer;
            if (L) { vcFit(c, L, cx, cy, tw, th, true, false); numRoundMask(c, L, 10 * u); L.parent = nl; }
            if (r.f.titres && trim(R.name)) { var t = v2Text(c, trim(R.name), { size: 22 * u, fill: r.f.cTitre, font: pickFont(["Montserrat-SemiBold", "Montserrat-Bold", "ArialMT"]), just: ParagraphJustification.LEFT_JUSTIFY, anchor: "left-top", name: "MK Miniature titre " + (i + 1), pos: [cx - tw / 2, cy + th / 2 + 8 * u] }); t.parent = nl; timeRange(t, c, t0, D); }
        }
        bg.moveToEnd();
        if (!r.f.zoom) return nl;
        var a = adjust(c, "MK Mur net", t0, D); a.moveToBeginning(); var gb = fx(a, "ADBE Gaussian Blur 2"); setP(gb, "ADBE Gaussian Blur 2-0003", 1);
        c7Keys(c, gb.property("ADBE Gaussian Blur 2-0001"), t0, [[0, 30 * u], [18, 0]], "doux");
        return nl;
    }
    // 32 logo qui tombe et rebondit (calque selectionne)
    function n8LogoDrop(c, P, o) {
        var s = c6Need(o, "Selectionne le logo."), out = null;
        for (var i = 0; i < s.length; i++) { c7Anim(c, s[i], o.start, { k: { y: [[0, -70], [8, 3], [12, -1.5], [16, 0]], r: [[0, -10], [8, 4], [16, 0]], sy: [[7, 100], [9, 88], [13, 100]] } }); mb(c, s[i]); out = s[i]; }
        return out;
    }
    // 34 carte du monde : tu choisis le pays, sa couleur, le zoom et le fond (04 Carte du monde/monde.json, Natural Earth)
    var NUM_WORLD = null;
    function n8WorldLoad() {
        if (NUM_WORLD) return NUM_WORLD;
        var f = new File(numDir() + "/04 Carte du monde/monde.json"); if (!f.exists) throw "Carte du monde introuvable : " + f.fsName;
        f.encoding = "UTF-8"; f.open("r"); var txt = f.read(); f.close();
        NUM_WORLD = eval("(" + txt + ")"); return NUM_WORLD;
    }
    function n8World(c, P, o) {
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, D = Math.max(o.dur + 3, 4), M = n8WorldLoad(), i, j, names = [];
        for (i = 0; i < M.pays.length; i++) names.push(M.pays[i].n);
        var def = 0; for (i = 0; i < names.length; i++) if (names[i] == "France") def = i;
        var Q = vcAsk("carte", "Carte du monde", [
            { k: "pays", l: "Pays", t: "select", o: names, d: def }, { k: "col", l: "Couleur du pays", t: "color", d: NUM_RED },
            { k: "autres", l: "Couleur des autres pays", t: "color", d: [0.22, 0.38, 0.85] }, { k: "bords", l: "Couleur des frontieres", t: "color", d: [0.85, 0.9, 1] },
            { k: "zoom", l: "Zoomer sur le pays", t: "check", d: true }, { k: "zd", l: "Duree du zoom (s)", t: "num", d: 1.1 }]);
        var P0 = M.pays[Q.pays], col = Q.col, cbZ = { value: Q.zoom }, cbF = { value: false };
        var k = W / M.w * 100, mapH = M.h * k / 100;
        var nl = c.layers.addNull(); nl.name = uniq(c, "MK Carte camera"); T(nl).property("ADBE Position").setValue([W / 2, H / 2]); timeRange(nl, c, t0, D);
        var SW = '1.5*' + (u.toFixed(3)) + '/Math.max(0.01,thisLayer.parent.transform.scale[0]/100*transform.scale[0]/100)';
        var mk = function (name, list, fc, sc) {
            var l = c.layers.addShape(); l.name = uniq(c, name); l.label = 11;
            for (var a = 0; a < list.length; a++) {
                var g = grp(l, list[a].n);
                for (var b = 0; b < list[a].r.length; b++) path(g, list[a].r[b], true);
                fill(g, fc); stroke(g, sc, 1.5, null, SW);
            }
            T(l).property("ADBE Anchor Point").setValue([M.w / 2, M.h / 2]); T(l).property("ADBE Scale").setValue([k, k]); T(l).property("ADBE Position").setValue([W / 2, H / 2]);
            l.parent = nl; timeRange(l, c, t0, D); return l;
        };
        var others = []; for (i = 0; i < M.pays.length; i++) if (i != Q.pays) others.push(M.pays[i]);
        var base = mk("MK Carte du monde", others, Q.autres, Q.bords);
        var hl = mk("MK Pays " + P0.n, [P0], col, WH); hl.moveBefore(base); vcDeepGlow(hl, u, 0.5);
        c7Keys(c, T(hl).property("ADBE Opacity"), t0, [[14, 0], [24, 100]], "doux");
        if (cbF.value) {
            var bg = numLayer(c, "01 Fonds", "grille", "MK Carte fond", t0, D);
            if (!bg) bg = v2Solid(c, [0.04, 0.07, 0.2], "MK Carte fond", t0, D);
            else { var tn = fx(bg, "ADBE Tint"); setP(tn, "ADBE Tint-0001", c4([0.02, 0.04, 0.15])); setP(tn, "ADBE Tint-0002", c4([0.3, 0.45, 1])); }
            bg.moveAfter(base);
        }
        if (cbZ.value) {
            var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
            for (i = 0; i < P0.r.length; i++) for (j = 0; j < P0.r[i].length; j++) { var p = P0.r[i][j]; if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; }
            if (x1 - x0 > M.w * 0.5) { x0 = M.w * 0.4; x1 = M.w * 0.6; }   // pays a cheval sur la ligne de changement de date
            var bw = (x1 - x0) * k / 100, bh = (y1 - y0) * k / 100, z = Math.max(1, Math.min(14, Math.min(W * 0.55 / Math.max(1, bw), H * 0.55 / Math.max(1, bh))));
            var cx = W / 2 + ((x0 + x1) / 2 - M.w / 2) * k / 100, cy = H / 2 + ((y0 + y1) / 2 - M.h / 2) * k / 100;
            var tp = [W / 2 - (cx - W / 2) * z, H / 2 - (cy - H / 2) * z];
            var zf = 8 + Math.max(4, Math.round(Q.zd * 30)); c7Keys(c, T(nl).property("ADBE Scale"), t0, [[8, [100, 100]], [zf, [100 * z, 100 * z]]], "doux");
            c7Keys(c, T(nl).property("ADBE Position"), t0, [[8, [W / 2, H / 2]], [zf, tp]], "doux");
        }
        return hl;
    }
    // 36 carrousel "Select game" : images choisies dans la fenetre, la selection avance (MK Selection, images cles)
    function n8Carousel(c, P, o) {
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, i;
        var r = vcItemsDialog("Carrousel Select game", [], { intro: "1) Choisis l'image sur laquelle le carrousel s'arrete. 2) Ajoute les images autour : elles defilent avant d'arriver. Plus il y en a, plus le defilement est long.",
            fields: [["titre", "Titre :", loadStr("n8carT", "EXEMPLE")]],
            more: [{ k: "cible", l: "Image d'arrivee (celle qui est choisie)", t: "file", d: "" }, { k: "pas", l: "Vitesse (s par image au debut)", t: "num", d: 0.18 },
                { k: "cBande", l: "Couleur de la bande", t: "color", d: [0.62, 0.08, 0.1] }, { k: "cFond", l: "Couleur du fond", t: "color", d: [0.93, 0.88, 0.8] }, { k: "cCadre", l: "Couleur des cadres", t: "color", d: [0.15, 0.12, 0.12] }] });
        if (!r) throw "Carrousel annule.";
        saveStr("n8carT", r.f.titre);
        var srcs = [], tgt = null;
        if (r.f.cible && new File(r.f.cible).exists) tgt = { kind: "file", file: new File(r.f.cible) };
        for (i = 0; i < r.rows.length; i++) if (r.rows[i].src && r.rows[i].src.kind != "none") srcs.push(r.rows[i].src);
        if (!tgt && srcs.length) tgt = srcs.shift();
        if (!tgt) throw "Carrousel : choisis au moins l'image d'arrivee.";
        var after = Math.min(2, Math.floor(srcs.length / 2)), seq = srcs.slice(0, srcs.length - after).concat([tgt]).concat(srcs.slice(srcs.length - after)), n = seq.length, ti = n - after;   // 1..n
        var spin = Math.max(1.2, Math.min(10, 0.6 + (ti - 1) * Math.max(0.08, r.f.pas) * 1.6)), D = Math.max(o.dur + 2, spin + 2.5);
        var bg = v2Solid(c, r.f.cFond, "MK Carrousel fond", t0, D); bg.moveToBeginning();
        var band = v2ShapeAt(c, "MK Carrousel bande", [W / 2, H * 0.55]), gbd = grp(band, "bande"); rect(gbd, [W + 40, H * 0.46], [0, 0]); fill(gbd, r.f.cBande); timeRange(band, c, t0, D); band.moveToBeginning();
        var ctl = c.layers.addNull(); ctl.name = uniq(c, "MK Carrousel"); ctrl(ctl, "slider", "MK Selection", 1); timeRange(ctl, c, t0, D);
        var sel = ctl.property("ADBE Effect Parade").property("MK Selection").property("ADBE Slider Control-0001");
        sel.setValueAtTime(t0 + 0.3, 1); sel.setValueAtTime(t0 + 0.3 + spin, ti);   // depart rapide, arrivee tres freinee
        try { sel.setTemporalEaseAtKey(1, [new KeyframeEase(0, 12)], [new KeyframeEase(0, 12)]); sel.setTemporalEaseAtKey(2, [new KeyframeEase(0, 92)], [new KeyframeEase(0, 92)]); } catch (e) {}
        var fw = Math.round(W * 0.24), fh = Math.round(fw * 0.75), sp = fw * 1.12, REF = LREF(ctl) + '.effect("MK Selection")(1)', fld = vcSlotFolder();
        for (i = 0; i < n; i++) {
            var S0 = seq[i], it = null;
            if (S0.kind == "file") it = importImg(S0.file); else if (S0.kind == "layer") { try { it = S0.layer.source; S0.layer.enabled = false; } catch (e) { it = null; } }
            var fr = v2ShapeAt(c, "MK Carrousel cadre " + (i + 1), [W / 2, H * 0.55]), gf = grp(fr, "cadre"); rect(gf, [fw, fh], [0, 0], 12 * u); stroke(gf, r.f.cCadre, 10 * u);
            T(fr).property("ADBE Position").expression = 'var d=' + (i + 1) + '-' + REF + '; [thisComp.width/2+d*' + Math.round(sp) + ', value[1]]';
            T(fr).property("ADBE Scale").expression = 'var d=Math.abs(' + (i + 1) + '-' + REF + '); var s=100+28*Math.max(0,1-d); [s,s]';
            T(fr).property("ADBE Opacity").expression = 'var d=Math.abs(' + (i + 1) + '-' + REF + '); 100-45*Math.min(1,d)';
            timeRange(fr, c, t0, D); fr.moveBefore(band);
            if (it) {   // l'image est recadree dans une pre-compo a la taille du cadre (elle ne deborde plus)
                var pc = app.project.items.addComp("MK Carrousel image " + (i + 1), fw - 16, fh - 16, c.pixelAspect, D, c.frameRate); pc.parentFolder = fld;
                pc.layers.addSolid([0, 0, 0], "fond", pc.width, pc.height, pc.pixelAspect);
                var Li = pc.layers.add(it); vcFit(pc, Li, pc.width / 2, pc.height / 2, pc.width, pc.height, true, false);
                var Lp = c.layers.add(pc); Lp.name = uniq(c, "MK Carrousel ecran " + (i + 1)); timeRange(Lp, c, t0, D); Lp.moveBefore(fr);
                Lp.parent = fr; T(Lp).property("ADBE Position").setValue([0, 0]);
                fr.moveBefore(Lp);   // le cadre passe au-dessus de l'image
            }
            var gw = fx(fr, "ADBE Glo2"); setP(gw, "ADBE Glo2-0003", Math.round(30 * u)); try { gw.property("ADBE Glo2-0004").expression = 'var d=Math.abs(' + (i + 1) + '-' + REF + '); 1.4*Math.max(0,1-d*2)'; } catch (e) {}
        }
        var t = v2Text(c, trim(r.f.titre) || "EXEMPLE", { size: 60 * u, font: pickFont(["LilitaOne", "Montserrat-Black"]), fill: [0.95, 0.85, 0.75], stroke: [0.5, 0.05, 0.08], sw: 8 * u, name: "MK Carrousel titre", pos: [W / 2, H * 0.2] });
        T(t).property("ADBE Scale").expression = POP("0"); timeRange(t, c, t0, D); t.moveToBeginning();
        return ctl;
    }

    // 37 VICTORY : flash, rayons dores qui tournent, paillettes, titre jaune et points
    function n8Victory(c, P, o) {
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, D = o.dur + 2.5, s = c6Lay(o), low = s.length ? v2Lowest(s) : null;
        var r = numLayer(c, "01 Fonds", "rayons dores", "MK Victoire rayons", t0, D, false);
        if (r) { vcFit(c, r, W / 2, H * 0.45, W * 1.7, W * 1.7, true, false); T(r).property("ADBE Rotate Z").expression = 'time*10'; if (low) r.moveAfter(low); }
        var sp = numParticles(c, "MK Victoire paillettes", t0, D, "paillettes", [[1, 0.85, 0.3], [1, 1, 0.75]], 55); if (low) sp.moveBefore(low);
        var t = v2Text(c, v2L(o, 0, "EXEMPLE").toUpperCase(), { size: 180 * u, font: pickFont(["LilitaOne", "Fredoka-Bold", "Montserrat-Black"]), fill: [1, 0.86, 0.1], stroke: [0.95, 0.42, 0.05], sw: 12 * u, name: "MK Victoire titre", pos: [W / 2, H * 0.78] });
        try { var bv = fx(t, "ADBE Bevel Alpha"); setP(bv, "ADBE Bevel Alpha-0001", Math.max(1, 5 * u)); setP(bv, "ADBE Bevel Alpha-0004", 0.6); } catch (e) {}
        shadow(t, 100, 8 * u, 0, [0.35, 0.12, 0.02]); T(t).property("ADBE Scale").expression = POP("0.1"); timeRange(t, c, t0, D); t.moveToBeginning();
        var p = v2L(o, 1, "188 pts"); if (p) { var tp = v2Text(c, p, { size: 54 * u, font: pickFont(["LilitaOne", "Montserrat-Black"]), fill: WH, stroke: [0.2, 0.1, 0.05], sw: 7 * u, name: "MK Victoire points", pos: [W / 2, H * 0.91] }); T(tp).property("ADBE Scale").expression = POP("0.3"); timeRange(tp, c, t0, D); }
        flashAt(c, WH, t0, 0.35);
        return t;
    }
    // 38 carton "ROUND 2" : cadre qui se trace, petit sur-titre, gros titre cyan lumineux, sous-titre en contour
    function n8Round(c, P, o) {
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, D = o.dur + 2.5, CY = [0.15, 0.85, 1];
        var bg = numLayer(c, "01 Fonds", "grille", "MK Round fond", t0, D);
        if (bg) { var tn = fx(bg, "ADBE Tint"); setP(tn, "ADBE Tint-0001", c4([0.02, 0.04, 0.15])); setP(tn, "ADBE Tint-0002", c4([0.3, 0.45, 1])); bg.moveToEnd(); }
        var fr = v2ShapeAt(c, "MK Round cadre", [W / 2, H / 2]), g = grp(fr, "cadre"); rect(g, [W * 0.6, H * 0.5], [0, 0], 22 * u); drawOn2(g, '0', '0.45'); stroke(g, [0.6, 0.85, 1], 5 * u); var fb = fill(g, [0.02, 0.05, 0.15]); fb.property("ADBE Vector Fill Opacity").setValue(70);
        vcDeepGlow(fr, u, 0.4); timeRange(fr, c, t0, D);
        var a = v2Text(c, v2L(o, 0, "EXEMPLE").toUpperCase(), { size: 46 * u, font: pickFont(["Montserrat-ExtraBoldItalic", "Montserrat-BlackItalic"]), name: "MK Round sur-titre", pos: [W / 2, H * 0.33] });
        var b = v2Text(c, v2L(o, 1, "EXEMPLE").toUpperCase(), { size: 170 * u, font: pickFont(["Montserrat-Black", "Arial-Black"]), fill: CY, name: "MK Round titre", pos: [W / 2, H * 0.48] }); vcDeepGlow(b, u, 0.6);
        var cc = v2Text(c, v2L(o, 2, "EXEMPLE").toUpperCase(), { size: 80 * u, font: pickFont(["Montserrat-Black", "Arial-Black"]), name: "MK Round sous-titre", pos: [W / 2, H * 0.63] }); numStrokeOnly(cc, CY, Math.round(4 * u));
        var ls = [a, b, cc]; for (var i = 0; i < 3; i++) { T(ls[i]).property("ADBE Scale").expression = POP(String(0.25 + i * 0.1)); timeRange(ls[i], c, t0, D); }
        return b;
    }
    // 39 bandeau info TV (chaine d'info) : la vignette a droite = image selectionnee ; lignes : titre / texte qui defile / heure / nom de la chaine
    function n8NewsTicker(c, P, o) {
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, D = Math.max(o.dur + 3, 4), s = c6Lay(o), out = [];
        var y1 = H * 0.815, h1 = Math.round(74 * u), y2 = y1 + h1 / 2 + 30 * u, h2 = Math.round(54 * u), x0 = 40 * u, wbar = W * 0.74;
        var tb = v2ShapeAt(c, "MK Info bandeau titre", [x0 + wbar / 2, y1]), g1 = grp(tb, "titre"); rect(g1, [wbar, h1], [0, 0]); fill(g1, NUM_NAVY); out.push(tb);
        var t1 = v2Text(c, v2L(o, 0, "EXEMPLE").toUpperCase(), { size: 36 * u, font: pickFont(["Montserrat-ExtraBold", "Arial-BoldMT"]), just: ParagraphJustification.LEFT_JUSTIFY, anchor: "left-center", name: "MK Info titre", pos: [x0 + 18 * u, y1] });
        var tk = v2ShapeAt(c, "MK Info bandeau texte", [x0 + wbar / 2, y2]), g2 = grp(tk, "texte"); rect(g2, [wbar, h2], [0, 0]); fill(g2, WH); out.push(tk);
        var al = v2ShapeAt(c, "MK Info alerte", [x0 + 110 * u, y2]), g3 = grp(al, "alerte"); rect(g3, [200 * u, h2], [0, 0]); fill(g3, [0.85, 0.05, 0.1]); out.push(al);
        var ta = v2Text(c, "ALERTE INFO", { size: 26 * u, font: pickFont(["Montserrat-ExtraBold", "Arial-BoldMT"]), name: "MK Info alerte texte", pos: [x0 + 110 * u, y2] });
        var t2 = v2Text(c, v2L(o, 1, "exemple"), { size: 28 * u, font: pickFont(["Montserrat-SemiBold", "ArialMT"]), fill: [0.1, 0.1, 0.12], just: ParagraphJustification.LEFT_JUSTIFY, anchor: "left-center", name: "MK Info defilant", pos: [x0 + 230 * u, y2] });
        T(t2).property("ADBE Position").expression = 'var t=Math.max(0,time-inPoint-1.2); value-[t*' + Math.round(140 * u) + ',0]';
        var mk = v2ShapeAt(c, "MK Info masque defilant", [x0 + 230 * u + (wbar - 230 * u) / 2 - 10 * u, y2]), gm = grp(mk, "zone"); rect(gm, [wbar - 230 * u, h2], [0, 0]); fill(gm, WH); timeRange(mk, c, t0, D); setMatte(t2, mk);
        var lg = v2ShapeAt(c, "MK Info logo", [80 * u, 70 * u]), g4 = grp(lg, "logo"); rect(g4, [110 * u, 92 * u], [0, 0], 6 * u); fill(g4, NUM_NAVY); out.push(lg);
        var tl = v2Text(c, v2L(o, 3, "EXEMPLE").toUpperCase(), { size: 30 * u, font: pickFont(["Montserrat-Black", "Arial-Black"]), name: "MK Info logo texte", pos: [80 * u, 70 * u] }); tl.parent = lg;
        var hr = v2ShapeAt(c, "MK Info direct", [215 * u, 50 * u]), g5 = grp(hr, "direct"); rect(g5, [130 * u, 40 * u], [0, 0], 4 * u); fill(g5, BK); out.push(hr);
        var now = new Date(), hh = ("0" + now.getHours()).slice(-2) + ":" + ("0" + now.getMinutes()).slice(-2);
        var th = v2Text(c, v2L(o, 2, hh) + "  DIRECT", { size: 20 * u, font: pickFont(["Montserrat-ExtraBold", "Arial-BoldMT"]), name: "MK Info heure", pos: [215 * u, 50 * u] }); th.parent = hr;
        try { var an = textAnimator(th, "Rouge"); animProp(an, "ADBE Text Fill Color", c4([1, 0.15, 0.15])); var ws = an.property("ADBE Text Selectors").addProperty("ADBE Text Selector"); var adv = ws.property("ADBE Text Range Advanced"); adv.property("ADBE Text Range Units").setValue(2); ws.property("ADBE Text Index Start").setValue(String(v2L(o, 2, hh)).length + 2); ws.property("ADBE Text Index End").setValue(String(v2L(o, 2, hh)).length + 8); } catch (e) {}
        if (s.length) { var V = s[0], vb = [W - 40 * u - 170 * u, y1 + 10 * u]; vcFit(c, V, vb[0], vb[1], 340 * u, 200 * u, true, false); var vm = v2ShapeAt(c, "MK Info vignette", vb), gv = grp(vm, "vignette"); rect(gv, [340 * u, 200 * u], [0, 0]); fill(gv, WH); timeRange(vm, c, t0, D); setMatte(V, vm); }
        var all = [tb, t1, tk, al, ta, t2, lg, tl, hr, th];
        for (var i = 0; i < all.length; i++) timeRange(all[i], c, t0, D);
        t1.parent = tb; ta.parent = al;
        for (i = 0; i < out.length; i++) c7Anim(c, out[i], t0, { k: { x: [[i * 2, -60], [i * 2 + 8, 0]] }, e: "sk" });
        return tb;
    }
    // 41 fausse pub : etoile a pointes + cercle qui poppent (tu mets ton objet devant), "PUBLICITE" en haut a gauche
    function n8AdBurst(c, P, o) {
        var u = v2u(c), t0 = o.start, D = o.dur + 2, pos = selPos(c), R = 210 * u, v = [], k;
        var l = v2ShapeAt(c, "MK Pub explosion", pos); ctrl(l, "color", "MK Couleur", [0.98, 0.65, 0.1]);
        for (k = 0; k < 28; k++) { var a = -Math.PI / 2 + k * Math.PI / 14, rr = (k % 2) ? R * 0.62 : R * (0.95 + Math.random() * 0.12); v.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
        var g = grp(l, "etoile"); path(g, v, true); var st = stroke(g, [0.1, 0.1, 0.15], 8 * u); try { st.property("ADBE Vector Stroke Line Join").setValue(2); } catch (e) {} fill(g, [0.98, 0.65, 0.1], E("MK Couleur"));
        var gc = grp(l, "cercle"); ellipse(gc, [R * 2.4, R * 2.4], [0, 0]); stroke(gc, [0.98, 0.65, 0.1], 6 * u, E("MK Couleur")); GT(gc).property("ADBE Vector Group Opacity").setValue(70);
        T(l).property("ADBE Scale").expression = POP("0"); T(l).property("ADBE Rotate Z").expression = 'var t=time-inPoint; 12*Math.exp(-4*t)*Math.cos(t*14)+time*6';
        vcDeepGlow(l, u, 0.4); timeRange(l, c, t0, D);
        var s = c6Lay(o); if (s.length) l.moveAfter(s[0]);
        var tp = v2Text(c, "PUBLICITÉ", { size: 22 * u, font: pickFont(["Montserrat-Bold", "ArialMT"]), just: ParagraphJustification.LEFT_JUSTIFY, anchor: "left-top", name: "MK Pub mention", pos: [30 * u, 26 * u] }); timeRange(tp, c, t0, D);
        return l;
    }
    // 43 carte de fin : nom en gros (bleu biseaute), trait de lumiere, roles avec logos Pr / Ae (Assets effets\Logos), reseaux, credit musique
    function n8EndCard(c, P, o) {
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, D = o.dur + 4;
        var nm = v2Text(c, v2L(o, 0, "EXEMPLE").toUpperCase(), { size: 200 * u, font: pickFont(["Montserrat-Black", "Arial-Black"]), fill: [0.18, 0.32, 0.95], stroke: [0.05, 0.08, 0.3], sw: 8 * u, name: "MK Fin nom", pos: [W / 2, H * 0.43] });
        try { var bv = fx(nm, "ADBE Bevel Alpha"); setP(bv, "ADBE Bevel Alpha-0001", Math.max(1, 6 * u)); setP(bv, "ADBE Bevel Alpha-0004", 0.7); } catch (e) {}
        shadow(nm, 100, 9 * u, 0, [0.03, 0.05, 0.2]); T(nm).property("ADBE Scale").expression = POP("0"); timeRange(nm, c, t0, D);
        var sw = v2Shape(c, "MK Fin trait lumineux"), g = grp(sw, "trait"), r = nm.sourceRectAtTime(t0, false);
        pathT(g, [[W * 0.22, H * 0.55], [W * 0.78, H * 0.33]], [[0, 0], [-W * 0.2, 0]], [[W * 0.2, 0], [0, 0]], false);
        var tr = C(g).addProperty("ADBE Vector Filter - Trim");
        tr.property("ADBE Vector Trim End").expression = 'var t=(time-inPoint-0.6)%3; Math.min(100,Math.max(0,t*160))'; tr.property("ADBE Vector Trim Start").expression = 'var t=(time-inPoint-0.6)%3; Math.min(100,Math.max(0,(t-0.25)*160))';
        taper(roundCap(stroke(g, WH, 6 * u)), 50, 50); vcDeepGlow(sw, u, 0.6); sw.blendingMode = BlendingMode.ADD; timeRange(sw, c, t0, D);
        var ADB = [["Aucun", ""], ["Premiere Pro", "premiere"], ["After Effects", "after-effects"], ["Photoshop", "photoshop"], ["Illustrator", "illustrator"], ["Media Encoder", "media-encoder"]], an = [];
        for (var q = 0; q < ADB.length; q++) an.push(ADB[q][0]);
        var QL = vcAsk("n8fin", "Carte de fin logo", [{ k: "r1", l: "Texte 1 (ex. Monteur)", t: "text", d: v2L(o, 1, "exemple") }, { k: "l1", l: "Logo du texte 1", t: "select", o: an, d: 1 },
            { k: "r2", l: "Texte 2 (ex. Motion designer)", t: "text", d: v2L(o, 2, "exemple") }, { k: "l2", l: "Logo du texte 2", t: "select", o: an, d: 2 },
            { k: "r3", l: "Texte 3 (vide = aucun)", t: "text", d: "" }, { k: "l3", l: "Logo du texte 3", t: "select", o: an, d: 0 }], "Logos de la suite Adobe : 2 - Bibliotheque\\Assets effets\\Logos.");
        var roles = [], i; if (trim(QL.r1)) roles.push([QL.r1, ADB[QL.l1][1]]); if (trim(QL.r2)) roles.push([QL.r2, ADB[QL.l2][1]]); if (trim(QL.r3)) roles.push([QL.r3, ADB[QL.l3][1]]);
        for (i = 0; i < roles.length; i++) {
            var x = W / 2 + (i - (roles.length - 1) / 2) * 360 * u, tt = v2Text(c, roles[i][0], { size: 38 * u, font: pickFont(["Montserrat-Bold", "Arial-BoldMT"]), just: ParagraphJustification.LEFT_JUSTIFY, anchor: "left-center", name: "MK Fin role " + (i + 1), pos: [x - 90 * u, H * 0.6] });
            shadow(tt, 80, 4 * u, 0, BK); T(tt).property("ADBE Opacity").expression = 'linear(time-inPoint,' + (0.5 + i * 0.15) + ',' + (0.8 + i * 0.15) + ',0,100)'; timeRange(tt, c, t0, D);
            var lf = roles[i][1] ? new File(VC_LIB() + "/Assets effets/Logos/" + roles[i][1] + ".png") : null;
            if (lf && lf.exists) { var ic = c.layers.add(importImg(lf)); ic.name = uniq(c, "MK Fin logo " + roles[i][1]); timeRange(ic, c, t0, D); vcFit(c, ic, x - 120 * u, H * 0.6, 44 * u, 44 * u, false, false); T(ic).property("ADBE Opacity").expression = T(tt).property("ADBE Opacity").expression; }
        }
        var socials = [v2L(o, 3, "exemple"), v2L(o, 4, "")]; var txt = trim(socials[0] + (socials[1] ? "     " + socials[1] : ""));
        if (txt) { var so = v2Text(c, txt, { size: 26 * u, font: pickFont(["Montserrat-SemiBold", "ArialMT"]), name: "MK Fin reseaux", pos: [W / 2, H * 0.9] }); T(so).property("ADBE Opacity").expression = 'linear(time-inPoint,1,1.4,0,100)'; timeRange(so, c, t0, D); }
        var mu = v2L(o, 5, ""); if (mu) { var tm = v2Text(c, "♫ " + mu, { size: 24 * u, font: pickFont(["Montserrat-Light", "ArialMT"]), name: "MK Fin musique", pos: [W / 2, H * 0.06] }); timeRange(tm, c, t0, D); }
        return nm;
    }
    // 44 bandeau nom (Kelyan Delfuego) : hachures puis 2 barres en biais qui glissent ; ligne 1 = nom, ligne 2 = sous-titre
    function n8NameBars(c, P, o) {
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, D = o.dur + 3, x0 = 0, ys = [H * 0.84, H * 0.84 + 54 * u], bw = [560 * u, 470 * u], bh = [56 * u, 50 * u], cols = [WH, BK], tcol = [BK, WH], lines = [v2L(o, 0, "EXEMPLE").toUpperCase(), v2L(o, 1, "EXEMPLE").toUpperCase()], i, out = null;
        var ha = v2ShapeAt(c, "MK Bandeau hachures", [bw[0] / 2, ys[0] + 27 * u]), gh = grp(ha, "hachures");
        for (i = 0; i < 26; i++) path(gh, [[-bw[0] / 2 + i * 22 * u, 52 * u], [-bw[0] / 2 + i * 22 * u + 30 * u, -52 * u]], false);
        stroke(gh, WH, 6 * u); GT(gh).property("ADBE Vector Group Opacity").setValue(55);
        c7Keys(c, T(ha).property("ADBE Position"), t0, [[0, [-bw[0], ys[0] + 27 * u]], [8, [bw[0] / 2 + 20 * u, ys[0] + 27 * u]], [14, [bw[0] * 1.6, ys[0] + 27 * u]]], "doux");
        timeRange(ha, c, t0, 0.6); mb(c, ha);
        for (i = 0; i < 2; i++) {
            var w = bw[i], h = bh[i], b = v2ShapeAt(c, "MK Bandeau barre " + (i + 1), [x0, ys[i]]), g = grp(b, "barre");
            path(g, [[-20, -h / 2], [w, -h / 2], [w - h * 0.55, h / 2], [-20, h / 2]], true); fill(g, cols[i]); shadow(b, 60, 4 * u, 8 * u, BK);
            var t = v2Text(c, lines[i], { size: (i ? 28 : 34) * u, font: pickFont(["Montserrat-ExtraBold", "Montserrat-Black", "Arial-BoldMT"]), fill: tcol[i], just: ParagraphJustification.LEFT_JUSTIFY, anchor: "left-center", name: "MK Bandeau texte " + (i + 1), pos: [x0 + 46 * u + i * 30 * u, ys[i]] });
            t.parent = b; timeRange(b, c, t0, D); timeRange(t, c, t0, D); t.moveBefore(b);
            c7Keys(c, T(b).property("ADBE Position"), t0, [[6 + i * 4, [x0 - w - 40, ys[i]]], [14 + i * 4, [x0, ys[i]]]], "sk");
            T(b).property("ADBE Position").expression = 'var o=outPoint-time; o<0.35?value-[' + Math.round(w + 60) + '*(1-ease(o,0,0.35,0,1)),0]:value';
            mb(c, b); out = b;
        }
        return out;
    }
    // 46 chibi sur le gameplay : ancre en bas a droite, grand, se balance
    function n8ChibiCorner(c, P, o) {
        var s = c6NeedSlot(c, o, 1, c.height * 0.75, c.height, "chibi detoure (PNG)"), u = v2u(c), W = c.width, H = c.height, L = s[0];
        vcFit(c, L, W * 0.8, H * 0.6, W * 0.42, H * 0.8, false, false);
        c7AnchorBottom(c, L, c.time); var p = T(L).property("ADBE Position").value; p[1] = H + 10 * u; T(L).property("ADBE Position").setValue(p);
        c7Anim(c, L, o.start, { k: { y: [[0, 40], [8, -2], [12, 0]] }, e: "sk" });
        T(L).property("ADBE Rotate Z").expression = 'value+2.5*Math.sin(time*3)';
        shadow(L, 45, 0, 30 * u, BK);
        return L;
    }
    // 49 bibliotheque d'expressions : precompo des visages (vide si tu veux), MK Expression choisit le visage (images cles maintenues)
    function n8Faces(c, P, o) {
        var u = v2u(c), t0 = o.start, s = o.sel || [], host = null, i;
        for (i = 0; i < s.length; i++) if (s[i].source instanceof CompItem && /^MK Expressions/.test(s[i].source.name)) host = s[i];
        var r = vcItemsDialog(host ? "Ajouter des expressions" : "Bibliotheque d'expressions", [], { intro: "Ajoute les visages du perso (un PNG par expression). Tu peux laisser vide et en ajouter plus tard : selectionne le calque MK Expressions et relance.", empty: "Ajouter une ligne vide" });
        if (!r) throw "Bibliotheque d'expressions annulee.";
        var pc = host ? host.source : app.project.items.addComp(uniq(c, "MK Expressions"), c.width, c.height, c.pixelAspect, 600, c.frameRate);
        var start = pc.numLayers;
        for (i = 0; i < r.rows.length; i++) {
            if (r.rows[i].src.kind != "file") continue;
            var L = pc.layers.add(importImg(r.rows[i].src.file)); L.name = (start + i + 1) + " " + r.rows[i].name;
            L.startTime = (start + i) * pc.frameDuration; L.inPoint = (start + i) * pc.frameDuration; L.outPoint = (start + i + 1) * pc.frameDuration;
            vcFit(pc, L, pc.width / 2, pc.height / 2, pc.width, pc.height, false, false);
        }
        if (!host) {
            host = c.layers.add(pc); host.name = uniq(c, "MK Expressions"); timeRange(host, c, t0, Math.max(o.dur + 3, c.duration - t0));
            ctrl(host, "slider", "MK Expression", 1);
            host.timeRemapEnabled = true;
            host.property("ADBE Time Remapping").expression = 'var k=Math.max(1,Math.round(effect("MK Expression")(1))); framesToTime(k-1)+0.001';
        }
        say("Expressions : " + pc.numLayers + " visage(s) dans " + pc.name + ". Change MK Expression (1, 2, 3...) avec des images cles maintenues.");
        return host;
    }
    // 50 objet lance : arrive en arc en tournant, se plante, petit tremblement
    function n8Throw(c, P, o) {
        var s = c6Need(o, "Selectionne l'objet (PNG detoure), place-le la ou il doit finir."), out = null;
        for (var i = 0; i < s.length; i++) {
            c7Anim(c, s[i], o.start, { k: { x: [[0, -60], [9, 0], [10, 0.6], [11, -0.4], [12, 0.2], [13, 0]], y: [[0, -25], [5, -32], [9, 0]], r: [[0, -540], [9, -12], [11, -8], [13, -12]] }, e: "lin" });
            mb(c, s[i]); out = s[i];
        }
        return out;
    }
    // 53 panneau qui prend vie : 1er calque = panneau (sinon 03 Elements PNG/panneau sortie gauche.png), 2e = bonhomme (tu fais la marionnette)
    function n8ExitSign(c, P, o) {
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, D = o.dur + 2.5, s = c6Lay(o), sign = s.length ? s[0] : numLayer(c, "03 Elements PNG", "panneau sortie gauche", "MK Panneau", t0, D, false);
        if (!sign) throw "Panneau introuvable : selectionne ton panneau ou ajoute 03 Elements PNG\\panneau sortie gauche.png";
        if (!s.length) vcFit(c, sign, W / 2, H * 0.45, W * 0.5, H * 0.4, false, false);
        c7Anim(c, sign, t0, { k: { s: [[0, 0], [7, 108], [11, 100]], r: [[0, -6], [11, 0]] } });
        var man = s.length > 1 ? s[1] : null;
        if (man) { man.parent = sign; c7Anim(c, man, t0 + 0.5, { k: { y: [[0, 0], [8, -14], [16, 6]], x: [[0, 0], [16, 22]], s: [[0, 60], [8, 115], [16, 100]] } }); mb(c, man); }
        var st = v2L(o, 0, ""); if (st) { var t = v2Text(c, st, { size: 48 * u, font: pickFont(["LilitaOne", "Montserrat-Black"]), fill: [0.55, 1, 0.6], stroke: [0.05, 0.25, 0.1], sw: 7 * u, name: "MK Panneau sous-titre", pos: [W / 2, H * 0.9] }); T(t).property("ADBE Scale").expression = POP("0.3"); timeRange(t, c, t0, D); }
        return sign;
    }
    // 54 gros titre chiffre : ligne 1 jaune, ligne 2 rouge, sur le ciel (01 Fonds/jour)
    function n8BigTitle(c, P, o) {
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, D = o.dur + 2;
        var bg = numLayer(c, "01 Fonds", "jour", "MK Titre fond ciel", t0, D); if (bg) bg.moveToEnd();
        var a = v2Text(c, v2L(o, 0, "EXEMPLE").toUpperCase(), { size: 110 * u, font: pickFont(["Montserrat-Black", "Arial-Black"]), fill: [1, 0.88, 0.05], stroke: WH, sw: 10 * u, name: "MK Titre ligne 1", pos: [W / 2, H * 0.4] });
        var b = v2Text(c, v2L(o, 1, "EXEMPLE").toUpperCase(), { size: 170 * u, font: pickFont(["Montserrat-Black", "Arial-Black"]), fill: [0.92, 0.05, 0.1], stroke: WH, sw: 12 * u, name: "MK Titre ligne 2", pos: [W / 2, H * 0.58] });
        var ls = [a, b]; for (var i = 0; i < 2; i++) { shadow(ls[i], 70, 8 * u, 6 * u, BK); T(ls[i]).property("ADBE Scale").expression = POP(String(i * 0.15)); timeRange(ls[i], c, t0, D); }
        return b;
    }
    // 56 titre lettre par lettre (une lettre en couleur, n° = ligne 2), derriere le perso selectionne
    function n8LetterPop(c, P, o) {
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, D = o.dur + 2, txt = v2L(o, 0, "EXEMPLE").toUpperCase(), s = c6Lay(o);
        var t = v2Text(c, txt, { size: 230 * u, font: pickFont(["Montserrat-Black", "Arial-Black"]), fill: WH, name: "MK Titre lettres", pos: [W / 2, H * 0.6] });
        var an = textAnimator(t, "Pop lettres"); animProp(an, "ADBE Text Scale 3D", [0, 0, 100]); animProp(an, "ADBE Text Opacity", 0);
        var sl = fullSelector(an); c7Keys(c, sl.property("ADBE Text Percent Start"), t0, [[0, 0], [Math.max(6, txt.length * 3), 100]], "doux");
        var idx = parseInt(v2L(o, 1, String(Math.ceil(txt.length / 2))), 10) || Math.ceil(txt.length / 2);
        var ac = textAnimator(t, "Lettre couleur"); animProp(ac, "ADBE Text Fill Color", c4(NUM_RED)); var ws = ac.property("ADBE Text Selectors").addProperty("ADBE Text Selector");
        try { ws.property("ADBE Text Range Advanced").property("ADBE Text Range Units").setValue(2); ws.property("ADBE Text Index Start").setValue(idx - 1); ws.property("ADBE Text Index End").setValue(idx); } catch (e) {}
        shadow(t, 60, 8 * u, 16 * u, BK); timeRange(t, c, t0, D);
        if (s.length) t.moveAfter(v2Lowest(s));
        return t;
    }
    // 57 carte gacha : etoiles, nom en grand derriere le perso, fond colore au bord dechire ; le perso glisse (tu fais la marionnette)
    function n8Gacha(c, P, o) {
        var s = c6NeedSlot(c, o, 1, c.height * 0.75, c.height, "perso detoure (PNG)"), u = v2u(c), W = c.width, H = c.height, t0 = o.start, D = o.dur + 3, L = s[0], i;
        var bg = v2Solid(c, [0.72, 0.18, 0.16], "MK Gacha fond", t0, D); ctrl(bg, "color", "MK Couleur", [0.72, 0.18, 0.16]);
        var fl = fx(bg, "ADBE Fill"); try { fl.property("ADBE Fill-0002").expression = E("MK Couleur"); } catch (e) {}
        var rp = fx(bg, "ADBE Ramp"); setP(rp, "ADBE Ramp-0001", [W / 2, H / 2]); setP(rp, "ADBE Ramp-0002", c4(WH)); setP(rp, "ADBE Ramp-0003", [W, H]); setP(rp, "ADBE Ramp-0004", c4(BK)); setP(rp, "ADBE Ramp-0005", 2); setP(rp, "ADBE Ramp-0007", 75);
        bg.moveAfter(L);
        var tp = v2Shape(c, "MK Gacha bord dechire"), gt = grp(tp, "papier"); path(gt, tornPoly(-40, -60, W + 80, 130 * u, 26 * u, 90).slice(0), true); fill(gt, [0.96, 0.95, 0.9]); timeRange(tp, c, t0, D);
        var nm = v2Text(c, v2L(o, 0, "EXEMPLE"), { size: 210 * u, font: pickFont(["Montserrat-Black", "Arial-Black"]), fill: [0.35, 0.95, 0.85], name: "MK Gacha nom", pos: [W / 2, H * 0.22] });
        shadow(nm, 50, 6 * u, 12 * u, BK); T(nm).property("ADBE Scale").expression = POP("0.15"); timeRange(nm, c, t0, D); nm.moveAfter(L);
        var ns = Math.max(1, Math.min(6, parseInt(v2L(o, 1, "4"), 10) || 4));
        for (i = 0; i < ns; i++) { var st = v2Text(c, "★", { size: 70 * u, font: pickFont(["SegoeUISymbol", "ArialMT"]), fill: BK, name: "MK Gacha etoile " + (i + 1), pos: [50 * u + i * 66 * u, 50 * u] }); T(st).property("ADBE Scale").expression = POP(String(0.4 + i * 0.1)); timeRange(st, c, t0, D); }
        c7Anim(c, L, t0, { k: { x: [[2, 30], [12, 0]], o: [[2, 0], [6, 100]] }, e: "sk" }); mb(c, L);
        return nm;
    }
    // 61 sous-titre simple (v6.3.1 : sans le fond papier) : police Numiss (Lilita One, M PLUS 1p si japonais), MK Couleur / MK Contour reglables
    function n8JapSub(c, P, o) {
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, D = o.dur + 1.5, txt = v2L(o, 0, "exemple"), jp = /[\u3040-\u30ff\u4e00-\u9fff]/.test(txt);
        var t = v2Text(c, txt, { size: 64 * u, font: pickFont(jp ? ["MPLUS1p-Black", "YuGothic-Bold", "MS-Gothic"] : ["LilitaOne", "Montserrat-ExtraBold", "Arial-BoldMT"]), fill: WH, stroke: BK, sw: 10 * u, name: "MK Sous-titre", pos: [W / 2, H * 0.86] });
        ctrl(t, "color", "MK Couleur", WH); ctrl(t, "color", "MK Contour", BK);
        var an = textAnimator(t, "Couleurs"); animProp(an, "ADBE Text Fill Color", c4(WH), E("MK Couleur")); animProp(an, "ADBE Text Stroke Color", c4(BK), E("MK Contour")); fullSelector(an);
        T(t).property("ADBE Scale").expression = POP("0"); T(t).property("ADBE Opacity").expression = FADE_OUT; timeRange(t, c, t0, D);
        return t;
    }
    // 63 schema neon : mot du haut (ligne 1), mots en bas a gauche / a droite (lignes 2 et 3), fleches courbes qui se tracent
    function n8NeonDiagram(c, P, o) {
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, D = o.dur + 3, Y = [1, 0.85, 0.2], i;
        var pos = [[W * 0.5, H * 0.25], [W * 0.27, H * 0.68], [W * 0.73, H * 0.68]], words = [v2L(o, 0, "EXEMPLE"), v2L(o, 1, "EXEMPLE"), v2L(o, 2, "EXEMPLE")];
        for (i = 0; i < 3; i++) {
            var t = v2Text(c, words[i].toUpperCase(), { size: 130 * u, font: pickFont(["Montserrat-Black", "Arial-Black"]), name: "MK Neon mot " + (i + 1), pos: pos[i] });
            numStrokeOnly(t, Y, Math.round(5 * u)); vcDeepGlow(t, u, 0.5);
            T(t).property("ADBE Opacity").expression = 'var t=time-inPoint-' + (i ? 0.6 + i * 0.4 : 0) + '; t<0?0:(t<0.4?((Math.floor(t*24)%3==1)?20:100):100)';
            timeRange(t, c, t0, D);
        }
        var ar = v2Shape(c, "MK Neon fleches");
        for (i = 1; i < 3; i++) {
            var sx = pos[0][0] + (i == 1 ? -170 : 170) * u, sy = pos[0][1], ex = pos[i][0], ey = pos[i][1] - 90 * u, side = i == 1 ? -1 : 1;
            var g = grp(ar, "fleche " + i); pathT(g, [[sx, sy], [ex, ey]], [[0, 0], [side * 0, -120 * u]], [[side * 160 * u, 0], [0, 0]], false);
            drawOn2(g, String(0.3 + i * 0.4), '0.35'); roundCap(stroke(g, Y, 7 * u));
            var gh = grp(ar, "pointe " + i); path(gh, [[ex - 26 * u, ey - 30 * u], [ex, ey], [ex + 26 * u, ey - 30 * u]], false); drawOn2(gh, String(0.6 + i * 0.4), '0.15'); roundCap(stroke(gh, Y, 7 * u));
        }
        vcDeepGlow(ar, u, 0.5); timeRange(ar, c, t0, D);
        return ar;
    }
    // 65 titre glitch : tranches qui se recalent, separation RVB, fond bleu TV
    function n8GlitchTitle(c, P, o) {
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, D = o.dur + 2, txt = v2L(o, 0, "EXEMPLE").toUpperCase(), n = 5, i;
        var bg = v2Solid(c, [0.08, 0.35, 0.8], "MK Glitch fond", t0, D); var rp = fx(bg, "ADBE Ramp"); setP(rp, "ADBE Ramp-0001", [W / 2, 0]); setP(rp, "ADBE Ramp-0002", c4([0.25, 0.6, 1])); setP(rp, "ADBE Ramp-0003", [W / 2, H]); setP(rp, "ADBE Ramp-0004", c4([0.03, 0.15, 0.5])); bg.moveToEnd();
        var first = null;
        for (i = 0; i < n; i++) {
            var t = v2Text(c, txt, { size: 200 * u, font: pickFont(["Montserrat-BlackItalic", "Montserrat-Black", "Arial-Black"]), name: "MK Glitch tranche " + (i + 1), pos: [W / 2, H / 2] });
            var r = t.sourceRectAtTime(t0, false), h = r.height / n, m = t.property("ADBE Mask Parade").addProperty("ADBE Mask Atom"), sh = new Shape();
            sh.vertices = [[r.left - 40, r.top + i * h], [r.left + r.width + 40, r.top + i * h], [r.left + r.width + 40, r.top + (i + 1) * h], [r.left - 40, r.top + (i + 1) * h]]; sh.closed = true; m.property("ADBE Mask Shape").setValue(sh);
            var off = Math.round((Math.random() - 0.5) * 300 * u);
            T(t).property("ADBE Position").expression = 'posterizeTime(12); var t=time-inPoint; value+[t<0.5?' + off + '*(1-t/0.5)*(Math.random()<0.7?1:-0.5):0,0]';
            timeRange(t, c, t0, D); if (!first) first = t;
        }
        try { rgbSplit(c, first); } catch (e) {}
        return first;
    }

    // ================================================================ v6.4 : BRIQUES (les effets Numiss coches, decomposes en morceaux simples)
    function bSel(o, msg) { return c6Need(o, msg); }
    function bAdj(c, name, t0, D) { var a = adjust(c, name, t0, D); a.moveToBeginning(); return a; }
    function bExpo(ef) { return c6P(ef, /^(exposure|exposition)$/i, undefined, PropertyValueType.OneD) || c6P(ef, /expo/i, undefined, PropertyValueType.OneD); }
    // ecran noir (Duree) a la tete de lecture
    function bNoir(c, P, o) { var l = v2Solid(c, BK, "MK Ecran noir", o.start, Math.max(0.2, o.dur)); l.moveToBeginning(); return l; }
    // flash blanc + exposition (a la tete de lecture)
    function bFlash(c, P, o) {
        var u = v2u(c), t = c.time, fl = v2Solid(c, WH, "MK Flash blanc", Math.max(0, t - 0.1), 0.7); fl.moveToBeginning();
        c7Keys(c, T(fl).property("ADBE Opacity"), Math.max(0, t - 0.1), [[0, 0], [3, 100], [8, 0]], "doux");
        var a = bAdj(c, "MK Flash expo", Math.max(0, t - 0.1), 0.9); a.moveAfter(fl); var ep = bExpo(fx(a, "ADBE Exposure2")); if (ep) c7Keys(c, ep, Math.max(0, t - 0.1), [[0, 0], [3, 2.5], [8, 0]], "doux");
        return fl;
    }
    // texte qui se tape (calques de texte selectionnes), curseur | qui clignote
    function bTape(c, P, o) {
        var s = bSel(o, "Selectionne le calque de texte."), out = null;
        for (var i = 0; i < s.length; i++) if (s[i] instanceof TextLayer) { s[i].property("ADBE Text Properties").property("ADBE Text Document").expression = 'var s=value+"", n=Math.max(0,Math.floor((time-inPoint-0.2)*14)); s.substr(0,n)+((Math.floor(time*2.5)%2)?"|":" ")'; out = s[i]; }
        if (!out) throw "Texte qui se tape : selectionne un calque de TEXTE."; return out;
    }
    // curseur souris qui arrive et clique (sur le calque selectionne ou au centre)
    function bCurseur(c, P, o) {
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, p = selPos(c), cur = numLayer(c, "03 Elements PNG", "curseur souris", "MK Curseur", t0, o.dur + 1.5, false);
        if (!cur) throw "Curseur introuvable : 03 Elements PNG\\curseur souris.png";
        vcFit(c, cur, 0, 0, 60 * u, 60 * u, false, false); var ar = cur.sourceRectAtTime(t0, false); T(cur).property("ADBE Anchor Point").setValue([ar.left + ar.width * 0.2, ar.top + ar.height * 0.08]);
        var sc = T(cur).property("ADBE Scale").value;
        c7Keys(c, T(cur).property("ADBE Position"), t0, [[0, [W * 0.7, H * 0.95]], [10, p]], "doux");
        c7Keys(c, T(cur).property("ADBE Scale"), t0, [[11, sc], [13, [sc[0] * 0.82, sc[1] * 0.82, 100]], [16, sc]], "doux");
        cur.moveToBeginning(); mb(c, cur); return cur;
    }
    // sortie qui bascule en 3D (fin du calque selectionne)
    function bBascule(c, P, o) { var s = bSel(o, "Selectionne le calque."); for (var i = 0; i < s.length; i++) { s[i].threeDLayer = true; T(s[i]).property("ADBE Rotate X").expression = 'var o=outPoint-time; o<0.5?ease(o,0,0.5,-65,0):value'; T(s[i]).property("ADBE Opacity").expression = 'var o=outPoint-time; o<0.5?linear(o,0,0.5,0,value):value'; } return s[0]; }
    // contour neon sur un texte selectionne (sans remplissage, double lueur)
    function bNeon(c, P, o) { var s = bSel(o, "Selectionne le calque de texte."), u = v2u(c), out = null; for (var i = 0; i < s.length; i++) if (s[i] instanceof TextLayer) { numStrokeOnly(s[i], WH, Math.round(8 * u)); vcDeepGlow(s[i], u, 0.8); out = s[i]; } if (!out) throw "Contour neon : selectionne un calque de TEXTE."; return out; }
    // clignotement de neon qui s'allume (debut du calque)
    function bClignote(c, P, o) { var s = bSel(o, "Selectionne le calque."); for (var i = 0; i < s.length; i++) T(s[i]).property("ADBE Opacity").expression = 'var t=time-' + o.start.toFixed(3) + '; (t<0||t>=0.6)?value:(((Math.floor(t*24)%3==1)?25:100)*value/100); //' + '(t<0.6?((Math.floor(t*24)%3==1)?25:100):100)*value/100'; return s[0]; }
    // barre de chargement seule (MK Chargement %)
    function bChargement(c, P, o) {
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, D = o.dur + 1.5, bw = Math.round(420 * u), bh = Math.round(22 * u), p = selPos(c);
        var b = v2ShapeAt(c, "MK Barre de chargement", [p[0], p[1]]); ctrl(b, "slider", "MK Chargement %", 0);
        var gf = grp(b, "remplissage"), rf = rect(gf, [10, bh - 8 * u], [0, 0], (bh - 8 * u) / 2);
        rf.property("ADBE Vector Rect Size").expression = 'var p=Math.max(0.02,Math.min(1,' + E("MK Chargement %") + '/100)); [' + (bw - 8 * u) + '*p,' + (bh - 8 * u) + ']';
        rf.property("ADBE Vector Rect Position").expression = 'var p=Math.max(0.02,Math.min(1,' + E("MK Chargement %") + '/100)); [-' + (bw - 8 * u) / 2 + '+' + (bw - 8 * u) / 2 + '*p,0]';
        fill(gf, WH); var gt = grp(b, "piste"); rect(gt, [bw, bh], [0, 0], bh / 2); stroke(gt, WH, 2.5 * u);
        c7Keys(c, b.property("ADBE Effect Parade").property("MK Chargement %").property("ADBE Slider Control-0001"), t0, [[0, 0], [Math.round(D * 15), 62], [Math.round(D * 30) - 6, 100]], "doux");
        timeRange(b, c, t0, D); return b;
    }
    // entree 3D inclinee (images cles sur les calques selectionnes)
    function bEntree3D(c, P, o) { var s = bSel(o, "Selectionne le calque."); for (var i = 0; i < s.length; i++) { s[i].threeDLayer = true; c7Anim(c, s[i], o.start, { k: { ry: [[0, -35], [20, 0]], rx: [[0, 18], [20, 0]] }, e: "sk" }); } return s[0]; }
    // zoom qui claque (160 -> 96 -> 100 %)
    function bClaque(c, P, o) { var s = bSel(o, "Selectionne le calque."); for (var i = 0; i < s.length; i++) { c7Anim(c, s[i], o.start, { k: { s: [[0, 160], [4, 96], [8, 100]] }, e: "sk" }); mb(c, s[i]); } return s[0]; }
    // flou radial qui retombe (90 -> 0 en 6 images)
    function bFlouRadial(c, P, o) {
        var s = bSel(o, "Selectionne le calque."), out = null;
        for (var i = 0; i < s.length; i++) {
            var rb = null; try { rb = fx(s[i], "CC Radial Fast Blur"); } catch (e) { rb = null; } if (!rb) continue; rb.name = c7Name(s[i], "MK Flou radial");
            try { var ce = c6P(rb, /center|centre/i); if (ce) ce.expression = 'var r=sourceRectAtTime(time,false); [r.left+r.width/2, r.top+r.height/2]'; var zm = c6P(rb, /zoom/i); if (zm) zm.setValue(2); } catch (e) {}
            var am = c6P(rb, /amount|quantit/i, undefined, PropertyValueType.OneD); if (am) c7Keys(c, am, o.start, [[0, 90], [6, 0]], "sk"); out = s[i];
        }
        if (!out) throw "Flou radial : effet CC Radial Fast Blur introuvable."; return out;
    }
    // volet blanc qui traverse l'ecran (centre sur la tete de lecture)
    function bVolet(c, P, o) {
        var u = v2u(c), W = c.width, H = c.height, t = Math.max(0, c.time - 0.23), w = numLayer(c, "02 VFX (videos)", "volet blanc", "MK Volet blanc", t, 1.2);
        if (w) { w.blendingMode = BlendingMode.SCREEN; vcVoletAR(w); w.moveToBeginning(); return w; }
        w = v2Solid(c, WH, "MK Volet blanc", t, 0.45); w.moveToBeginning();
        c7Keys(c, T(w).property("ADBE Position"), t, [[0, [-W * 0.6, H / 2]], [7, [W / 2, H / 2]], [13, [W * 1.6, H / 2]]], "doux");
        var gb = fx(w, "ADBE Gaussian Blur 2"); setP(gb, "ADBE Gaussian Blur 2-0001", Math.round(60 * u)); setP(gb, "ADBE Gaussian Blur 2-0002", 2); mb(c, w); return w;
    }
    // etalonnage chaud (calque d'effets)
    function bChaud(c, P, o) {
        var u = v2u(c), a = bAdj(c, "MK Etalonnage chaud", o.start, Math.max(o.dur + 3, 3));
        var tn = fx(a, "ADBE Tint"); setP(tn, "ADBE Tint-0001", c4([0.2, 0.05, 0.02])); setP(tn, "ADBE Tint-0002", c4([1, 0.72, 0.35])); setP(tn, "ADBE Tint-0003", 22);
        var bc = fx(a, "ADBE Brightness & Contrast 2"); setP(bc, "ADBE Brightness & Contrast 2-0001", -6); setP(bc, "ADBE Brightness & Contrast 2-0002", 8);
        var gw = fx(a, "ADBE Glo2"); setP(gw, "ADBE Glo2-0002", 88); setP(gw, "ADBE Glo2-0003", Math.round(30 * u)); setP(gw, "ADBE Glo2-0004", 0.25); return a;
    }
    // reflet de lumiere optique qui traverse le haut de l'image
    function bFlare(c, P, o) { var l = v2Solid(c, BK, "MK Reflet de lumiere", o.start, Math.max(o.dur + 3, 3)); l.moveToBeginning(); l.blendingMode = BlendingMode.ADD; var fl = fx(l, "ADBE Lens Flare"); try { fl.property("ADBE Lens Flare-0001").expression = '[thisComp.width*(0.15+0.7*(time-inPoint)/Math.max(1,outPoint-inPoint)), thisComp.height*0.18]'; setP(fl, "ADBE Lens Flare-0002", 60); } catch (e) {} T(l).property("ADBE Opacity").setValue(80); return l; }
    // vignette (03 Elements PNG/vignette.png, sinon CC Vignette)
    function bVignette(c, P, o) {
        var D = Math.max(o.dur + 3, 3); return vcSoftVignette(c, "MK Vignette", o.start, D, 60);
    }
    // zoom lent (100 -> 105 % sur la duree, calque d'effets)
    function bZoomLent(c, P, o) { var a = bAdj(c, "MK Zoom lent", o.start, Math.max(o.dur + 3, 3)), tf = fx(a, "ADBE Geometry2"); try { tf.property("ADBE Geometry2-0003").expression = 'linear(time,inPoint,outPoint,100,105)'; } catch (e) {} return a; }
    // rayons dores qui tournent (01 Fonds/rayons dores.png), derriere la selection
    function bRayons(c, P, o) {
        var W = c.width, H = c.height, s = c6Lay(o), im = ["rayons dores", "rayons blancs", "rayons blancs 2", "rayons ronds"];
        var Q = vcAsk("rayons", "Rayons qui tournent", [{ k: "img", l: "Image", t: "select", o: ["Dores", "Blancs", "Blancs avec ombre", "Ronds"], d: 0 }, { k: "vit", l: "Vitesse (degres par seconde)", t: "num", d: 12 }]);
        var r = numLayer(c, "01 Fonds", im[Q.img] || im[0], "MK Rayons dores", o.start, o.dur + 2.5, false);
        if (!r) throw "Rayons introuvables : 01 Fonds\\" + (im[Q.img] || im[0]) + ".png";
        vcFit(c, r, W / 2, H / 2, W * 1.6, W * 1.6, true, false);
        var ce = [null, [51.6, 48.3], [52.2, 52.8], [49.7, 50.6]][Q.img];   // centre reel des rayons (mesure sur l'image, en %) : sinon ils tournent de travers
        if (ce) { var rz = r.sourceRectAtTime(o.start, false), aa = T(r).property("ADBE Anchor Point").value; aa[0] = rz.left + rz.width * ce[0] / 100; aa[1] = rz.top + rz.height * ce[1] / 100; T(r).property("ADBE Anchor Point").setValue(aa); }
        T(r).property("ADBE Rotate Z").expression = 'time*' + Q.vit; T(r).property("ADBE Scale").expression = POP("0"); if (s.length) r.moveAfter(v2Lowest(s)); return r;
    }
    function bPaillettes(c, P, o) {
        var Q = vcAsk("paillettes", "Paillettes", [{ k: "src", l: "Rendu", t: "select", o: ["Video : paillettes qui scintillent (plein ecran)", "Generees (dorees)"], d: 0 },
            { k: "op", l: "Opacite (%)", t: "num", d: 100 }, { k: "sp", l: "Vitesse (%)", t: "num", d: 100 },
                    { k: "tint", l: "Changer la couleur", t: "check", d: false }, { k: "col", l: "Couleur", t: "color", d: [1, 0.85, 0.35] }],
            "Video : 2 - Bibliotheque\\Assets Numiss\\02 VFX (videos)\\paillettes.mp4.");
        if (Q.src == 0) { var v = vcVfx(c, ["paillettes"], 0, "MK Paillettes", o.start, o.dur + 2.5, Q); if (v) return v; }
        var l = numParticles(c, "MK Paillettes", o.start, o.dur + 2.5, "paillettes", [[1, 0.9, 0.4], [1, 1, 0.8]], 45); l.moveToBeginning(); return l;
    }
    function bNB(c, P, o) { var s = bSel(o, "Selectionne l'image."); for (var i = 0; i < s.length; i++) { var bw = fx(s[i], "ADBE Black&White"); bw.name = c7Name(s[i], "MK Noir et blanc"); } return s[0]; }
    // fond blanc arrondi qui pop derriere le calque selectionne
    function bFondPop(c, P, o) {
        var s = bSel(o, "Selectionne l'image."), u = v2u(c), out = null;
        for (var i = 0; i < s.length; i++) { var b = c7Box(c, s[i], o.start) || { cx: c.width / 2, cy: c.height / 2, w: c.width * 0.5, h: c.height * 0.6 };
            var card = v2ShapeAt(c, "MK Fond blanc " + s[i].name, [b.cx, b.cy]), g = grp(card, "fond"); rect(g, [b.w + 60 * u, b.h + 60 * u], [0, 0], 18 * u); fill(g, WH);
            T(card).property("ADBE Scale").expression = POP("0"); shadow(card, 45, 8 * u, 20 * u, BK); timeRange(card, c, o.start, o.dur + 2); card.moveAfter(s[i]); out = card;
            c7Anim(c, s[i], o.start, { k: { s: [[1, 0], [7, 106], [11, 100]] } }); mb(c, s[i]); }
        return out;
    }
    // contour blanc facon sticker (PNG detoure selectionne)
    function bContour(c, P, o) {
        var s = bSel(o, "Selectionne le PNG detoure."), u = v2u(c), out = null;
        for (var i = 0; i < s.length; i++) { var d = gluedCopy(c, s[i], "MK Contour blanc " + s[i].name), fl = fx(d, "ADBE Fill"); setP(fl, "ADBE Fill-0002", c4(WH));
            var mm = fx(d, "ADBE Minimax"); setP(mm, "ADBE Minimax-0001", 2); setP(mm, "ADBE Minimax-0002", Math.round(12 * u)); setP(mm, "ADBE Minimax-0003", 1); shadow(d, 70, 8 * u, 0, BK); out = d; }
        return out;
    }
    // image saccadee (8 images/s, petite rotation)
    function bSaccade(c, P, o) { var s = bSel(o, "Selectionne le calque."); for (var i = 0; i < s.length; i++) T(s[i]).property("ADBE Rotate Z").expression = 'posterizeTime(8); value+random(-1.5,1.5)'; return s[0]; }
    // onde audio seule (calque son selectionne ou le 1er)
    function bOnde(c, P, o) { var o2 = { L: [], sel: o.sel, dur: o.dur, start: o.start }; return n8AudioQuote(c, P, o2); }
    // assombrir le calque selectionne (luminosite 0 -> -45)
    function bAssombrir(c, P, o) { var s = bSel(o, "Selectionne le calque."); for (var i = 0; i < s.length; i++) { var bc = fx(s[i], "ADBE Brightness & Contrast 2"); bc.name = c7Name(s[i], "MK Assombrir"); c7Keys(c, bc.property("ADBE Brightness & Contrast 2-0001"), o.start, [[0, 0], [9, -45]], "doux"); } return s[0]; }
    // 2 points lumineux rouges (yeux) colles au calque selectionne
    function bYeux(c, P, o) {
        var s = bSel(o, "Selectionne le perso."), u = v2u(c), L = s[0], b = c7Box(c, L, o.start) || { cx: c.width / 2, y: c.height * 0.3, w: 300 * u, h: 300 * u }, out = null;
        for (var k = 0; k < 2; k++) { var e = v2ShapeAt(c, "MK Oeil lumineux " + (k + 1), [b.cx + (k ? 1 : -1) * b.w * 0.14, b.y + b.h * 0.3]), g = grp(e, "oeil"); ellipse(g, [26 * u, 18 * u], [0, 0]); fill(g, [1, 0.1, 0.08]);
            vcDeepGlow(e, u, 1.2); e.blendingMode = BlendingMode.ADD; e.parent = L; timeRange(e, c, o.start, o.dur + 2); e.moveBefore(L); out = e; }
        return out;
    }
    // lettres qui tombent une a une (texte selectionne)
    function bLettres(c, P, o) {
        var s = bSel(o, "Selectionne le calque de texte."), u = v2u(c), out = null;
        for (var i = 0; i < s.length; i++) if (s[i] instanceof TextLayer) { var n = String(s[i].property("ADBE Text Properties").property("ADBE Text Document").value.text).length;
            var an = textAnimator(s[i], "MK Lettres qui tombent"); animProp(an, "ADBE Text Position 3D", [0, -120 * u, 0]); animProp(an, "ADBE Text Opacity", 0);
            c7Keys(c, fullSelector(an).property("ADBE Text Percent Start"), o.start, [[0, 0], [Math.max(8, n * 2), 100]], "doux"); out = s[i]; }
        if (!out) throw "Lettres qui tombent : selectionne un calque de TEXTE."; return out;
    }
    // ligne blanche qui se trace sous le calque selectionne (ou au milieu)
    function bLigne(c, P, o) {
        var u = v2u(c), s = c6Lay(o), b = s.length ? c7Box(c, s[0], o.start) : null, y = b ? b.y + b.h + 16 * u : c.height / 2, x0 = b ? b.x : c.width * 0.3, x1 = b ? b.x + b.w : c.width * 0.7;
        var l = v2Shape(c, "MK Ligne"), g = grp(l, "ligne"); path(g, [[x0, y], [x1, y]], false); drawOn2(g, '0', '0.4'); roundCap(stroke(g, WH, 5 * u)); timeRange(l, c, o.start, o.dur + 2); return l;
    }
    // trait electrique lumineux en diagonale (sur la coupe)
    function bEclair(c, P, o) {
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, sl = W * 0.08, ln = v2Shape(c, "MK Trait electrique"), gl = grp(ln, "trait"); path(gl, [[W / 2 + sl, -20], [W / 2 - sl, H + 20]], false);
        var tr = C(gl).addProperty("ADBE Vector Filter - Trim"); c7Keys(c, tr.property("ADBE Vector Trim End"), t0, [[0, 0], [5, 100]], "sk");
        stroke(gl, WH, 7 * u); var td = fx(ln, "ADBE Turbulent Displace"); setP(td, "ADBE Turbulent Displace-0002", 25); setP(td, "ADBE Turbulent Displace-0003", Math.round(30 * u)); try { td.property("ADBE Turbulent Displace-0006").expression = 'time*400'; } catch (e) {}
        vcDeepGlow(ln, u, 1); timeRange(ln, c, t0, o.dur + 2); ln.moveToBeginning(); return ln;
    }
    // bulle de discussion "..." (au-dessus du calque selectionne)
    function bBulle(c, P, o) {
        // v8.1 : bulle facon "en train d'ecrire" : les 3 points s'allument a tour de role (comme la reference)
        var u = v2u(c), p = selPos(c), b = v2ShapeAt(c, "MK Bulle points", v2Clamp([p[0], p[1] - 220 * u], c, 110 * u)), i;
        ctrl(b, "slider", "MK Vitesse points", 100);
        for (i = 0; i < 3; i++) {
            var gd = grp(b, "point " + (i + 1)); ellipse(gd, [30 * u, 30 * u], [(i - 1) * 46 * u, -6 * u]); fill(gd, [0.45, 0.45, 0.48]);
            var ph = 'var k=Math.max(0.2,' + E("MK Vitesse points") + '/100), T=1.05/k, t=(time-inPoint)%T, a=' + i + '*T/3; var d=t-a; if(d<0)d+=T; var x=Math.max(0,1-d/(T/3));';
            GT(gd).property("ADBE Vector Group Opacity").expression = ph + '35+65*x';
            GT(gd).property("ADBE Vector Scale").expression = ph + 'var s=100+14*x; [s,s]';
        }
        var gq = grp(b, "bulle"); rect(gq, [190 * u, 96 * u], [0, -6 * u], 48 * u); path(gq, [[-18 * u, 36 * u], [18 * u, 36 * u], [0, 66 * u]], true); stroke(gq, BK, 5 * u); fill(gq, WH);
        T(b).property("ADBE Scale").expression = POP("0"); T(b).property("ADBE Opacity").expression = FADE_OUT;
        shadow(b, 35, 4 * u, 10 * u, BK); timeRange(b, c, o.start, o.dur + 2); b.moveToBeginning(); return b;
    }
    // trait de lumiere qui passe (en boucle, toutes les 3 s)
    function bTraitLum(c, P, o) {
        var u = v2u(c), W = c.width, H = c.height, sw = v2Shape(c, "MK Trait de lumiere"), g = grp(sw, "trait");
        pathT(g, [[W * 0.22, H * 0.55], [W * 0.78, H * 0.33]], [[0, 0], [-W * 0.2, 0]], [[W * 0.2, 0], [0, 0]], false);
        var tr = C(g).addProperty("ADBE Vector Filter - Trim"); tr.property("ADBE Vector Trim End").expression = 'var t=(time-inPoint)%3; Math.min(100,Math.max(0,t*160))'; tr.property("ADBE Vector Trim Start").expression = 'var t=(time-inPoint)%3; Math.min(100,Math.max(0,(t-0.25)*160))';
        taper(roundCap(stroke(g, WH, 6 * u)), 50, 50); vcDeepGlow(sw, u, 0.6); sw.blendingMode = BlendingMode.ADD; timeRange(sw, c, o.start, o.dur + 3); sw.moveToBeginning(); return sw;
    }
    // etoiles qui poppent une a une (ligne 1 = nombre, defaut 4) en haut a gauche
    function bEtoiles(c, P, o) {
        var u = v2u(c), n = Math.max(1, Math.min(8, parseInt(v2L(o, 0, "4"), 10) || 4)), out = null;
        for (var i = 0; i < n; i++) { var st = v2Text(c, "★", { size: 70 * u, font: pickFont(["SegoeUISymbol", "ArialMT"]), fill: [1, 0.85, 0.2], stroke: BK, sw: 4 * u, name: "MK Etoile " + (i + 1), pos: [50 * u + i * 66 * u, 50 * u] }); T(st).property("ADBE Scale").expression = POP(String(i * 0.1)); timeRange(st, c, o.start, o.dur + 2); out = st; }
        return out;
    }
    // hachures qui balaient (avant un bandeau)
    function bHachures(c, P, o) {
        // v8.1 : bande de hachures sur toute la hauteur (ou largeur) qui balaie l'ecran ; sens et couleur au choix
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start;
        var Q = vcAsk("hachures", "Hachures qui balaient", [{ k: "dir", l: "Sens", t: "select", o: ["Gauche vers droite", "Droite vers gauche", "Haut vers bas", "Bas vers haut"], d: 0 },
            { k: "col", l: "Couleur", t: "color", d: WH }, { k: "op", l: "Opacite (%)", t: "num", d: 70 }, { k: "dur", l: "Duree du balayage (s)", t: "num", d: 0.6 }]);
        var vert = Q.dir >= 2, L = vert ? W : H, bw = (vert ? H : W) * 0.55, step = 30 * u, sl = L * 0.35, n = Math.max(2, Math.ceil(bw / step));
        var ha = v2ShapeAt(c, "MK Hachures", [W / 2, H / 2]), gh = grp(ha, "hachures");
        for (var i = 0; i < n; i++) { var x = -bw / 2 + i * step; path(gh, [[x - sl / 2, L / 2 + 20], [x + sl / 2, -L / 2 - 20]], false); }   // bande de hachures sur toute la hauteur
        stroke(gh, Q.col, 9 * u);
        if (vert) GT(gh).property("ADBE Vector Rotation").setValue(90);
        T(ha).property("ADBE Opacity").setValue(Math.max(5, Math.min(100, Q.op)));
        var d = Math.max(0.2, Q.dur), sg = (Q.dir == 1 || Q.dir == 3) ? -1 : 1, far = (vert ? H : W) / 2 + bw;
        var A0 = vert ? [W / 2, H / 2 - sg * far] : [W / 2 - sg * far, H / 2], A1 = vert ? [W / 2, H / 2 + sg * far] : [W / 2 + sg * far, H / 2];
        var P0 = T(ha).property("ADBE Position"); P0.setValueAtTime(t0, A0); P0.setValueAtTime(t0 + d, A1); ease(P0, 55);
        timeRange(ha, c, t0, d + 0.05); mb(c, ha); ha.moveToBeginning(); return ha;
    }

    // ================================================================ v6.5 : FENETRES DE REGLAGES (un seul systeme pour le panneau AE et l'extension)
    // Champs : {k, l (libelle), t : text | num | color | select | check | file | list | font | pos, d (defaut), o (options), h (aide)}
    // Panneau AE : fenetre ScriptUI construite d'apres les champs. Extension : pas de fenetre AE (elles figeaient After Effects) :
    // vcAsk renvoie la description des champs, l'extension affiche un formulaire dans son panneau puis relance l'effet avec VC_OPTS.
    var VC_OPTS = null;
    var VC_WARN = [];   // v7.11 : avertissements non bloquants (plugin absent...) ajoutes au message de fin
    var VC_PLUG = {};
    function vcFindFx(key, rx, notRx) {
        if (VC_PLUG[key] !== undefined) return VC_PLUG[key];
        var found = null;
        try { for (var i = 0; i < app.effects.length; i++) { var e = app.effects[i]; if (rx.test(e.displayName) && !(notRx && notRx.test(e.matchName))) { found = e.matchName; break; } } } catch (er) {}
        VC_PLUG[key] = found; return found;
    }
    // lens flare tiers (Optical Flares, etc.) : l'effet Lens Flare natif d'AE est exclu
    function vcLensFx() { return vcFindFx("lens", /optical flare|lens ?flare|flare/i, /^ADBE Lens Flare$/); }
    function vcWrapFx() { return vcFindFx("wrap", /light ?wrap/i, null); }
    // regle la premiere propriete 2D de position/centre d'un effet tiers (sans connaitre son nom exact)
    function vcSetFxPos(e, xy) {
        for (var k = 1; k <= e.numProperties; k++) { try { var q = e.property(k); if (q.propertyValueType == PropertyValueType.TwoD_SPATIAL || (q.propertyValueType == PropertyValueType.TwoD && /pos|cent|source/i.test(q.name))) { q.setValue(xy); return q; } } catch (x) {} }
        return null;
    }
    // regle la premiere propriete "calque" d'un effet tiers (calque de fond d'un light wrap)
    function vcSetFxLayer(e, L) {
        for (var k = 1; k <= e.numProperties; k++) { try { var q = e.property(k); if (q.propertyValueType == PropertyValueType.LAYER_INDEX) { q.setValue(L.index); return q; } } catch (x) {} }
        return null;
    }
    var VC_POS = ["Centre", "Haut", "Bas", "Gauche", "Droite", "Haut gauche", "Haut droite", "Bas gauche", "Bas droite"];
    function vcPosXY(c, i, mx, my) {
        var W = c.width, H = c.height; mx = mx || W * 0.18; my = my || H * 0.16;
        var P = [[W / 2, H / 2], [W / 2, my], [W / 2, H - my], [mx, H / 2], [W - mx, H / 2], [mx, my], [W - mx, my], [mx, H - my], [W - mx, H - my]];
        return P[Math.max(0, Math.min(8, i || 0))];
    }
    function vcHex(col) { return rgbHex(col); }
    $.global.VC_ASK = vcAsk;   // partage avec vc_jeux.jsx
    function vcAsk(id, title, fields, intro) {
        var i, f, out = {}, key = function (k) { return "ask_" + id + "_" + k; };
        // valeurs memorisees (dernier reglage utilise)
        var cur = [];
        for (i = 0; i < fields.length; i++) {
            f = fields[i]; var v = f.d, s = f.t == "list" ? null : loadStr(key(f.k), null);
            if (s !== null && s !== "") {
                if (f.t == "num") v = c7Num(s, f.d); else if (f.t == "check") v = s == "1"; else if (f.t == "color") v = hexRgb(s) || f.d;
                else if (f.t == "select" || f.t == "pos") v = Math.max(0, Math.min((f.t == "pos" ? VC_POS : f.o).length - 1, parseInt(s, 10) || 0)); else v = s;
            }
            if (f.t == "font" && f.o && f.o.length) { var ok = false; for (var q = 0; q < f.o.length; q++) if (f.o[q] == v) ok = true; if (!ok) v = f.o[0]; }
            cur.push(v);
        }
        if (HEADLESS) {
            if (!VC_OPTS) {   // 1er clic dans l'extension : on renvoie le formulaire a afficher
                var desc = [];
                for (i = 0; i < fields.length; i++) {
                    f = fields[i]; var dv = cur[i];
                    if (f.t == "color") dv = vcHex(dv); else if (f.t == "file") dv = dv ? String(dv) : ""; else if (f.t == "list") dv = [];
                    desc.push({ k: f.k, l: f.l, t: f.t, d: dv, o: f.t == "pos" ? VC_POS : (f.o || null), h: f.h || "", empty: f.empty || "", sel: f.t == "list" ? (f.selCount || 0) : 0 });
                }
                throw { ask: { id: id, title: title, intro: intro || "", fields: desc } };
            }
            for (i = 0; i < fields.length; i++) {
                f = fields[i]; var x = VC_OPTS[f.k];
                if (x === undefined || x === null) { out[f.k] = cur[i]; continue; }
                if (f.t == "num") out[f.k] = c7Num(x, f.d); else if (f.t == "check") out[f.k] = !!x;
                else if (f.t == "color") out[f.k] = (x instanceof Array) ? [x[0], x[1], x[2]] : (hexRgb(x) || f.d);
                else if (f.t == "select" || f.t == "pos") out[f.k] = parseInt(x, 10) || 0;
                else if (f.t == "file") out[f.k] = x ? String(x) : "";
                else if (f.t == "list") {
                    var rows = [], j;
                    if (VC_OPTS[f.k + "_sel"] && f.init) for (j = 0; j < f.init.length; j++) rows.push(f.init[j]);
                    for (j = 0; j < x.length; j++) { var fi = x[j].path ? new File(x[j].path) : null; rows.push({ name: String(x[j].name || ""), src: fi && fi.exists ? { kind: "file", file: fi, label: decodeURI(fi.name) } : { kind: "none", label: "-" } }); }
                    out[f.k] = rows;
                } else out[f.k] = String(x);
            }
        } else {
            var d = c7Dialog(title), ctl = [], lists = {};
            if (intro) { var it = d.add("statictext", undefined, intro, { multiline: true }); it.preferredSize = [430, 34]; }
            for (i = 0; i < fields.length; i++) {
                f = fields[i];
                if (f.t == "list") { lists[f.k] = vcListUI(d, f.init || [], f); ctl.push(null); continue; }
                if (f.t == "check") { var cb = d.add("checkbox", undefined, f.l); cb.value = !!cur[i]; ctl.push(cb); continue; }
                var g = c7Row(d, f.l + " :"), e;
                if (f.t == "select" || f.t == "font" || f.t == "pos") { var opts = f.t == "pos" ? VC_POS : f.o; e = g.add("dropdownlist", undefined, opts); var si = 0; if (f.t == "font") { for (var q2 = 0; q2 < opts.length; q2++) if (opts[q2] == cur[i]) si = q2; } else si = cur[i] || 0; e.selection = si; }
                else if (f.t == "color") { (function (gg, v0) { var b = gg.add("button", undefined, "Couleur..."), lb = gg.add("statictext", undefined, vcHex(v0)); lb.characters = 8; b.col = v0; b.onClick = function () { var vv = $.colorPicker((Math.round(b.col[0] * 255) << 16) + (Math.round(b.col[1] * 255) << 8) + Math.round(b.col[2] * 255)); if (vv >= 0) { b.col = [((vv >> 16) & 255) / 255, ((vv >> 8) & 255) / 255, (vv & 255) / 255]; lb.text = vcHex(b.col); } }; e = b; })(g, cur[i]); }
                else if (f.t == "file") { (function (gg, v0) { var lb = gg.add("statictext", undefined, v0 ? decodeURI(new File(v0).name) : "(aucune)"), b = gg.add("button", undefined, "Choisir..."), clr = gg.add("button", undefined, "x"); lb.characters = 18; clr.preferredSize = [24, 22]; b.path = v0 || ""; b.onClick = function () { var ff = vcPickImage(f.l, false); if (ff) { b.path = ff.fsName; lb.text = decodeURI(ff.name); } }; clr.onClick = function () { b.path = ""; lb.text = "(aucune)"; }; e = b; })(g, cur[i]); }
                else { e = g.add("edittext", undefined, String(cur[i] === undefined ? "" : cur[i])); e.characters = f.t == "num" ? 6 : 28; }
                if (f.h) e.helpTip = f.h;
                ctl.push(e);
            }
            c7Buttons(d, "Creer");
            if (d.show() != 1) throw title + " : annule.";
            for (i = 0; i < fields.length; i++) {
                f = fields[i]; var cc = ctl[i];
                if (f.t == "list") out[f.k] = lists[f.k]();
                else if (f.t == "check") out[f.k] = cc.value;
                else if (f.t == "select" || f.t == "pos") out[f.k] = cc.selection ? cc.selection.index : 0;
                else if (f.t == "font") out[f.k] = cc.selection ? cc.selection.text : f.d;
                else if (f.t == "color") out[f.k] = cc.col;
                else if (f.t == "file") out[f.k] = cc.path;
                else if (f.t == "num") out[f.k] = c7Num(cc.text, f.d);
                else out[f.k] = cc.text;
            }
        }
        for (i = 0; i < fields.length; i++) {   // memorise pour la prochaine fois
            f = fields[i]; if (f.t == "list") continue; var w = out[f.k];
            saveStr(key(f.k), f.t == "color" ? vcHex(w) : (f.t == "check" ? (w ? "1" : "0") : String(w)));
        }
        return out;
    }
    // liste "nom + image ou calque" dans une fenetre ScriptUI (ajout illimite, renommer, reordonner) ; renvoie une fonction qui lit la liste
    function vcListUI(d, items, o) {
        var rows = [], i;
        for (i = 0; i < items.length; i++) rows.push({ name: items[i].name, src: items[i].src });
        var lb = d.add("listbox", undefined, [], { numberOfColumns: 2, showHeaders: true, columnTitles: ["Nom", "Image / calque"], columnWidths: [190, 220] });
        lb.preferredSize = [430, 190];
        var eN = c7Row(d, "Nom :").add("edittext", undefined, ""); eN.characters = 30; eN.enabled = false;
        var gB = d.add("group"), bAdd = gB.add("button", undefined, "Ajouter des images..."), bEmp = gB.add("button", undefined, o.empty || "Ajouter sans image");
        var gB2 = d.add("group"), bImg = gB2.add("button", undefined, "Changer l'image..."), bDel = gB2.add("button", undefined, "Retirer"), bUp = gB2.add("button", undefined, "Monter"), bDn = gB2.add("button", undefined, "Descendre");
        var sel = function () { return lb.selection ? lb.selection.index : -1; };
        var refresh = function (s) { lb.removeAll(); for (var k = 0; k < rows.length; k++) { var r = lb.add("item", rows[k].name || "(sans nom)"); r.subItems[0].text = rows[k].src.label; } if (s >= 0 && s < rows.length) lb.selection = s; else { eN.text = ""; eN.enabled = false; } };
        lb.onChange = function () { var k = sel(); eN.enabled = k >= 0; eN.text = k >= 0 ? rows[k].name : ""; };
        eN.onChanging = function () { var k = sel(); if (k < 0) return; rows[k].name = eN.text; lb.selection.text = eN.text || "(sans nom)"; };
        bAdd.onClick = function () { var fs = vcPickImage("Choisis une ou plusieurs images", true); for (var k = 0; k < fs.length; k++) rows.push({ name: decodeURI(fs[k].name).replace(/\.[^.]+$/, ""), src: { kind: "file", file: fs[k], label: decodeURI(fs[k].name) } }); if (fs.length) refresh(rows.length - 1); };
        bEmp.onClick = function () { rows.push({ name: (o.emptyName || "Objet") + " " + (rows.length + 1), src: { kind: "none", label: "-" } }); refresh(rows.length - 1); };
        bImg.onClick = function () { var k = sel(); if (k < 0) return; var f = vcPickImage("Image pour " + rows[k].name, false); if (f) { rows[k].src = { kind: "file", file: f, label: decodeURI(f.name) }; refresh(k); } };
        bDel.onClick = function () { var k = sel(); if (k < 0) return; rows.splice(k, 1); refresh(Math.min(k, rows.length - 1)); };
        var mv = function (dd) { var k = sel(), j = k + dd; if (k < 0 || j < 0 || j >= rows.length) return; var t = rows[k]; rows[k] = rows[j]; rows[j] = t; refresh(j); };
        bUp.onClick = function () { mv(-1); }; bDn.onClick = function () { mv(1); };
        refresh(rows.length ? 0 : -1);
        return function () { return rows; };
    }
    // compatibilite : ancienne fenetre "liste + champs texte"
    function vcItemsDialog(title, items, o) {
        o = o || {};
        var fields = [];
        if (o.fields) for (var i = 0; i < o.fields.length; i++) fields.push({ k: o.fields[i][0], l: o.fields[i][1].replace(/\s*:\s*$/, ""), t: "text", d: o.fields[i][2] });
        fields.push({ k: "rows", l: "Objets", t: "list", init: items, empty: o.empty, emptyName: o.emptyName, selCount: items.length });
        var r; try { r = vcAsk("liste_" + title.replace(/[^A-Za-z0-9]/g, ""), title, fields.concat(o.more || []), o.intro); } catch (e) { if (typeof e == "string" && /annule/.test(e)) return null; throw e; }
        var F = {}; for (var k in r) if (k != "rows") F[k] = r[k];
        return { rows: r.rows || [], f: F };
    }

    // ================================================================ v6.8 : catalogue 9 (effets motion coches : vlogs ZS, Zeon Awards, S73)
    function m9Img(c, p, name, t0, D) { if (!p) return null; var f = new File(p); if (!f.exists) return null; var L = c.layers.add(importImg(f)); L.name = uniq(c, name); timeRange(L, c, t0, D); return L; }
    function m9Circle(L) {   // masque rond centre sur l'image
        var r = L.sourceRectAtTime(L.inPoint, false), cx = r.left + r.width / 2, cy = r.top + r.height / 2, q = Math.min(r.width, r.height) / 2, k = 0.5523 * q;
        var m = L.property("ADBE Mask Parade").addProperty("ADBE Mask Atom"), sh = new Shape();
        sh.vertices = [[cx, cy - q], [cx + q, cy], [cx, cy + q], [cx - q, cy]]; sh.inTangents = [[-k, 0], [0, -k], [k, 0], [0, k]]; sh.outTangents = [[k, 0], [0, k], [-k, 0], [0, -k]]; sh.closed = true;
        m.property("ADBE Mask Shape").setValue(sh); m.name = "MK Rond"; return m;
    }
    function m9Wrap(s, n) {   // coupe en lignes de n caracteres max (mots entiers)
        var w = String(s).split(/\s+/), out = [], cur = "";
        for (var i = 0; i < w.length; i++) { if (cur && (cur + " " + w[i]).length > n) { out.push(cur); cur = w[i]; } else cur = cur ? cur + " " + w[i] : w[i]; }
        if (cur) out.push(cur); return out.join("\r");
    }
    function m9Src(c, o, path, name, t0, D) {   // calque selectionne, sinon image choisie
        var s = c6Lay(o); if (s.length) return s[0];
        var L = m9Img(c, path, name, t0, D); if (!L) L = vcSlot(c, c.width, c.height, t0, D, "image"); return L;
    }
    function m9Blink(L) { T(L).property("ADBE Opacity").expression = 'var o=outPoint-time; o<0.27 ? (Math.floor(o*30)%2 ? 100 : 15) : value'; }

    // m02 trombinoscope dessine : une image + un nom par membre, les dessins "tremblent" (boiling)
    function m9Trombi(c, P, o) {
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, D = o.dur + 3, s = c6Lay(o), init = [], i;
        for (i = 0; i < s.length; i++) init.push({ name: String(s[i].name).replace(/\.[^.]+$/, ""), src: { kind: "layer", layer: s[i], label: "calque : " + s[i].name } });
        var r = vcItemsDialog("Trombinoscope", init, { intro: "Une ligne = un membre : son dessin (PNG) et son pseudo.", empty: "Ajouter un pseudo sans image",
            more: [{ k: "cols", l: "Colonnes (0 = auto)", t: "num", d: 0 }, { k: "fond", l: "Fond blanc", t: "check", d: true }, { k: "cNom", l: "Couleur des pseudos", t: "color", d: BK },
                { k: "boil", l: "Dessins qui tremblent (boiling)", t: "check", d: true }, { k: "force", l: "Force du tremblement (%)", t: "num", d: 100 }, { k: "pop", l: "Apparition un par un", t: "check", d: true }] });
        if (!r) throw "Trombinoscope annule."; var rows = r.rows, n = rows.length; if (!n) throw "Trombinoscope : ajoute au moins un membre.";
        var cols = r.f.cols >= 1 ? Math.round(r.f.cols) : Math.max(2, Math.ceil(Math.sqrt(n * 1.6))), rr = Math.ceil(n / cols), gap = 18 * u;
        var cw = (W * 0.92 - (cols - 1) * gap) / cols, ch = (H * 0.9 - (rr - 1) * gap) / rr, av = Math.min(cw, ch - 44 * u) * 0.92, nameH = 40 * u;
        var x0 = (W - (cols * cw + (cols - 1) * gap)) / 2 + cw / 2, y0 = (H - (rr * ch + (rr - 1) * gap)) / 2, top = null, used = [];
        var bg = r.f.fond ? v2Solid(c, WH, "MK Trombi fond", t0, D) : null;
        for (i = 0; i < n; i++) {
            var cx = x0 + (i % cols) * (cw + gap), cy = y0 + Math.floor(i / cols) * (ch + gap) + (ch - nameH) / 2, R = rows[i], L = null, dl = r.f.pop ? i * 2 : 0;
            if (R.src.kind == "file") { L = c.layers.add(importImg(R.src.file)); L.name = uniq(c, "MK Trombi " + (i + 1)); timeRange(L, c, t0, D); }
            else if (R.src.kind == "layer") L = R.src.layer;
            if (L) { used.push(L); vcFit(c, L, cx, cy, av, av, false, false); var v = T(L).property("ADBE Scale").value; c7Keys(c, T(L).property("ADBE Scale"), t0, [[dl, [0, 0]], [dl + 3, [v[0] * 1.05, v[1] * 1.05]], [dl + 5, v]], "doux"); if (!top) top = L; }
            if (trim(R.name)) {
                var t = v2Text(c, trim(R.name).toUpperCase(), { size: 26 * u, fill: r.f.cNom, font: pickFont(["Bangers-Regular", "Montserrat-Black", "Arial-BoldMT"]), name: "MK Trombi nom " + (i + 1), pos: [cx, cy + av / 2 + nameH / 2] });
                timeRange(t, c, t0, D); var ts = T(t).property("ADBE Scale").value; c7Keys(c, T(t).property("ADBE Scale"), t0, [[dl + 2, [0, 0]], [dl + 5, [ts[0] * 1.05, ts[1] * 1.05]], [dl + 7, ts]], "doux"); top = t;
            }
        }
        if (bg && used.length) bg.moveAfter(v2Lowest(used));
        if (r.f.boil) {
            var a = adjust(c, "MK Trombi boiling", t0, D); a.moveToBeginning(); var k = Math.max(0, r.f.force) / 100, td = fx(a, "ADBE Turbulent Displace");
            var am = c6P(td, /amount|quantit/i, 4 * k, PropertyValueType.OneD), sz = c6P(td, /^(size|taille)$/i, 40 * u, PropertyValueType.OneD), ev = c6P(td, /evolution|volution/i, undefined, PropertyValueType.OneD);
            if (ev) ev.expression = "posterizeTime(8); seedRandom(index,true); random(0,360)";
        }
        return top;
    }
    // m09 capture qui pop par-dessus la video, petite note a cote
    function m9ScreenPop(c, P, o) {
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, D = o.dur + 1.5;
        var Q = vcAsk("m9capture", "Capture qui pop", [{ k: "img", l: "Image (si aucun calque selectionne)", t: "file", d: "" }, { k: "taille", l: "Taille (% de l'ecran)", t: "num", d: 55 },
            { k: "pos", l: "Position", t: "pos", d: 0 }, { k: "note", l: "Note a cote (vide = aucune)", t: "text", d: v2L(o, 0, "") }, { k: "rond", l: "Coins arrondis", t: "check", d: true }, { k: "ombre", l: "Ombre", t: "check", d: true }]);
        var L = m9Src(c, o, Q.img, "MK Capture", t0, D), k = Math.max(5, Q.taille) / 100, xy = vcPosXY(c, Q.pos, W * 0.3, H * 0.3);
        vcFit(c, L, xy[0], xy[1], W * k, H * k, false, false); if (Q.rond) numRoundMask(c, L, 18 * u); if (Q.ombre) shadow(L, 55, 0, 30 * u, BK);
        var v = T(L).property("ADBE Scale").value; c7Keys(c, T(L).property("ADBE Scale"), t0, [[0, [0, 0]], [3, [v[0] * 1.05, v[1] * 1.05]], [5, v]], "doux");
        if (trim(Q.note)) {
            var nt = trim(Q.note); if (!/^\(/.test(nt)) nt = "(" + nt + ")";
            var rc = L.sourceRectAtTime(t0, false), wd = rc.width * v[0] / 100, right = xy[0] + wd / 2 + 24 * u < W * 0.8;
            var t = v2Text(c, m9Wrap(nt, 26), { size: 26 * u, font: pickFont(["Montserrat-SemiBold", "Montserrat-Bold", "ArialMT"]), just: right ? ParagraphJustification.LEFT_JUSTIFY : ParagraphJustification.CENTER_JUSTIFY, anchor: right ? "left-center" : "center-top", name: "MK Capture note",
                pos: right ? [xy[0] + wd / 2 + 24 * u, xy[1]] : [xy[0], xy[1] + rc.height * v[1] / 200 + 16 * u] });
            shadow(t, 70, 2 * u, 6 * u, BK); timeRange(t, c, t0 + 0.2, D - 0.2);
        }
        return L;
    }
    // m11 image flash encadree de noir (entre deux plans)
    function m9FlashImage(c, P, o) {
        var W = c.width, H = c.height, t0 = o.start;
        var Q = vcAsk("m9flash", "Image flash sur noir", [{ k: "img", l: "Image (si aucun calque selectionne)", t: "file", d: "" }, { k: "taille", l: "Taille (%)", t: "num", d: 70 },
            { k: "img30", l: "Duree (images a 30 i/s)", t: "num", d: 14 }, { k: "fond", l: "Couleur du fond", t: "color", d: BK }]);
        var D = Math.max(2, Q.img30) / 30, L = m9Src(c, o, Q.img, "MK Image flash", t0, D), k = Math.max(5, Q.taille) / 100;
        timeRange(L, c, t0, D); vcFit(c, L, W / 2, H / 2, W * k, H * k, false, false);
        var bg = v2Solid(c, Q.fond, "MK Image flash fond", t0, D); bg.moveAfter(L);
        return L;
    }
    // m25 etiquette nom facon Persona : le cartouche s'agrandit tout seul avec le texte (pave possible)
    function m9Tag(c, P, o) {
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, D = o.dur + 2;
        var fonts = vcFonts(["Montserrat-BlackItalic", "Montserrat-Black", "Bangers-Regular", "Impact", "Arial-BoldMT"]);
        var Q = vcAsk("m9tag", "Etiquette nom (Persona)", [{ k: "nom", l: "Nom", t: "text", d: v2L(o, 0, "EXEMPLE") }, { k: "role", l: "Role / texte dessous (un pave marche aussi)", t: "text", d: v2L(o, 1, "exemple") },
            { k: "pos", l: "Position", t: "pos", d: 8 }, { k: "taille", l: "Taille (%)", t: "num", d: 100 }, { k: "font", l: "Police", t: "font", o: fonts, d: fonts[0] },
            { k: "cFond", l: "Couleur du cartouche", t: "color", d: BK }, { k: "cTexte", l: "Couleur du texte", t: "color", d: WH }, { k: "cContour", l: "Couleur du contour", t: "color", d: WH },
            { k: "cAccent", l: "Couleur de l'ombre decalee", t: "color", d: [0.9, 0.05, 0.15] }, { k: "accent", l: "Ombre decalee", t: "check", d: false }, { k: "eclairs", l: "Fanion blanc a droite", t: "check", d: true },
            { k: "incl", l: "Inclinaison (degres)", t: "num", d: -6 }, { k: "wrap", l: "Retour a la ligne du role (caracteres, 0 = jamais)", t: "num", d: 32 }], "Le cartouche suit la taille du texte : tu peux ecrire un long texte dans Role, ou modifier les calques MK Tag ensuite.");
        var k = Math.max(10, Q.taille) / 100, xy = vcPosXY(c, Q.pos, W * 0.2, H * 0.14), pad = 18, gap = 4, ind = 34, sw = 6;
        var nm = v2Text(c, trim(Q.nom), { size: 50, font: Q.font, fill: Q.cTexte, just: ParagraphJustification.LEFT_JUSTIFY, anchor: "left-center", name: "MK Tag nom" });
        var rl = v2Text(c, Q.wrap >= 8 ? m9Wrap(trim(Q.role), Math.round(Q.wrap)) : trim(Q.role), { size: 28, font: Q.font, fill: Q.cTexte, just: ParagraphJustification.LEFT_JUSTIFY, anchor: "left-center", name: "MK Tag role" });
        var card = c.layers.addShape(); card.name = uniq(c, "MK Tag"); card.label = 11;
        var E = 'var n=' + LREF(nm) + ',r=' + LREF(rl) + ';var a=n.sourceRectAtTime(time,false),b=r.sourceRectAtTime(time,false);var p=' + pad + ',g=' + gap + ';var w=Math.max(a.width,(b.width>0?b.width+' + ind + ':0))+2*p,h=a.height+(b.height>0?b.height+g:0)+2*p;';
        // v8.1 : cartouche facon Persona (reference) : pointe dechiquetee a gauche, fanion blanc a droite, contour blanc ; la forme suit la taille du texte
        var BODY = 'var q=h*0.28; createPath([[-w/2,-h/2],[w/2+q,-h/2-q*0.45],[w/2,h/2],[-w/2+q*0.5,h/2],[-w/2+q*0.15,h*0.14],[-w/2-q*1.7,h*0.02],[-w/2+q*0.05,-h*0.18]],[],[],true)';
        var FLAG = 'var q=h*0.28; createPath([[w/2-q*0.3,-h/2-q*0.1],[w/2+q*1.9,-h/2-q*1.3],[w/2+q*1.2,-h/2+q*0.9]],[],[],true)';
        var shp = function (g, ex) { var pg = path(g, [[0, 0], [1, 0], [0, 1]], true); pg.property("ADBE Vector Shape").expression = E + ex; return pg; };
        if (Q.eclairs) { var gfl = grp(card, "fanion"); shp(gfl, FLAG); fill(gfl, Q.cContour); stroke(gfl, Q.cFond, sw * 0.6); }
        var gf = grp(card, "fond"); shp(gf, BODY); stroke(gf, Q.cContour, sw); fill(gf, Q.cFond);
        if (Q.accent) { var ga = grp(card, "ombre"); shp(ga, BODY); fill(ga, Q.cAccent); GT(ga).property("ADBE Vector Position").setValue([12, 10]); }
        T(card).property("ADBE Position").setValue(xy); T(card).property("ADBE Rotate Z").setValue(Q.incl);
        timeRange(card, c, t0, D); timeRange(nm, c, t0, D); timeRange(rl, c, t0, D);
        nm.parent = card; rl.parent = card;
        T(nm).property("ADBE Position").expression = E + '[-w/2+p,-h/2+p+a.height/2]';
        T(rl).property("ADBE Position").expression = E + '[-w/2+p+' + ind + ',h/2-p-b.height/2]';
        nm.moveBefore(card); rl.moveBefore(card);
        c7Keys(c, T(card).property("ADBE Scale"), t0, [[0, [0, 0]], [3, [108 * k, 108 * k]], [5, [100 * k, 100 * k]]], "doux");
        c7Keys(c, T(card).property("ADBE Rotate Z"), t0, [[0, Q.incl - 18], [6, Q.incl]], "doux");
        m9Blink(card); m9Blink(nm); m9Blink(rl); mb(c, card);
        return card;
    }
    // m45 conversation SMS : une ligne = un message, ">" au debut = ton message (bulle bleue a droite)
    function m9SMS(c, P, o) {
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, i;
        var Q = vcAsk("m9sms", "Conversation SMS", [{ k: "ecart", l: "Ecart entre les messages (s)", t: "num", d: 0.9 }, { k: "cRecu", l: "Bulle recue", t: "color", d: [0.42, 0.42, 0.44] },
            { k: "cEnvoye", l: "Bulle envoyee", t: "color", d: [0.12, 0.62, 1] }, { k: "cTexte", l: "Couleur du texte", t: "color", d: WH }, { k: "taille", l: "Taille (%)", t: "num", d: 100 },
            { k: "fond", l: "Fond noir", t: "check", d: true }, { k: "flou", l: "Flou de mouvement a l'arrivee", t: "check", d: true }], "Texte du panneau : une ligne = un message. Commence la ligne par > pour TES messages (bulle bleue a droite).");
        var L = o.L && o.L.length ? o.L : ["wshh t'es la ???", "> wee keski s'passe ?", "demain rdv 6h30."], n = L.length, k = Math.max(20, Q.taille) / 100, gap = Math.max(0.1, Q.ecart);
        var fs = 36 * u * k, pad = 22 * u * k, lineH = fs * 1.25, step = 26 * u * k, end = t0 + n * gap + o.dur + 1, ys = [], y = H * 0.08, hs = [];
        for (i = 0; i < n; i++) { var nb = m9Wrap(String(L[i]).replace(/^\s*>\s*/, ""), 30).split("\r").length; hs.push(nb * lineH + pad * 2); ys.push(y + hs[i] / 2); y += hs[i] + step; }
        if (Q.fond) v2Solid(c, BK, "MK SMS fond", t0, end - t0);
        var sc = c.layers.addNull(); sc.name = uniq(c, "MK SMS defilement"); T(sc).property("ADBE Position").setValue([W / 2, H / 2]); timeRange(sc, c, t0, end - t0);
        var sk = [];
        for (i = 0; i < n; i++) { var bottom = ys[i] + hs[i] / 2, off = Math.min(0, H * 0.9 - bottom); if (!sk.length || off != sk[sk.length - 1][1]) sk.push([Math.round(i * gap * 30), off]); }
        if (sk.length > 1) { var kl = []; for (i = 0; i < sk.length; i++) kl.push([sk[i][0], [W / 2, H / 2 + sk[i][1]]]); c7Keys(c, T(sc).property("ADBE Position"), t0, kl, "doux"); }
        var top = null;
        for (i = 0; i < n; i++) {
            var me = /^\s*>/.test(L[i]), txt = m9Wrap(trim(String(L[i]).replace(/^\s*>\s*/, "")), 30), ti = t0 + i * gap, x = me ? W * 0.93 : W * 0.07, col = me ? Q.cEnvoye : Q.cRecu;
            var t = v2Text(c, txt, { size: fs, fill: Q.cTexte, font: pickFont(["SegoeUI-Semibold", "SegoeUI", "Montserrat-SemiBold", "ArialMT"]), just: me ? ParagraphJustification.RIGHT_JUSTIFY : ParagraphJustification.LEFT_JUSTIFY, anchor: me ? "right-center" : "left-center", name: "MK SMS texte " + (i + 1) });
            var b = c.layers.addShape(); b.name = uniq(c, "MK SMS bulle " + (i + 1)); b.label = 11;
            var BE = 'var q=' + LREF(t) + '.sourceRectAtTime(time,false);var w=q.width+' + Math.round(pad * 2) + ',h=q.height+' + Math.round(pad * 2) + ';';
            var gq = grp(b, "queue"); path(gq, me ? [[-6 * u, 0], [16 * u, 14 * u], [-24 * u, 4 * u]] : [[6 * u, 0], [-16 * u, 14 * u], [24 * u, 4 * u]], true); fill(gq, col);
            GT(gq).property("ADBE Vector Position").expression = BE + (me ? '[-' + Math.round(10 * u) + ',h/2-' + Math.round(10 * u) + ']' : '[' + Math.round(10 * u) + ',h/2-' + Math.round(10 * u) + ']');
            var gb = grp(b, "bulle"), rb = rect(gb, [10, 10], [0, 0], 30 * u * k); fill(gb, col); rb = C(gb).property("ADBE Vector Shape - Rect");
            rb.property("ADBE Vector Rect Size").expression = BE + '[w,h]'; rb.property("ADBE Vector Rect Position").expression = BE + (me ? '[-w/2,0]' : '[w/2,0]');
            timeRange(b, c, ti, end - ti); timeRange(t, c, ti, end - ti);
            T(b).property("ADBE Position").setValue([x, ys[i]]); t.parent = b; T(t).property("ADBE Position").setValue([me ? -pad : pad, 0]); t.moveBefore(b);
            var P2 = T(b).property("ADBE Position"); c7Keys(c, P2, ti, [[0, [x + (me ? 260 : -260) * u, ys[i]]], [6, [x, ys[i]]]], "doux");
            P2.expression = 'value+[0,' + LREF(sc) + '.transform.position[1]-' + (H / 2) + ']';
            c7Keys(c, T(b).property("ADBE Opacity"), ti, [[0, 0], [3, 100]], "doux"); c7Keys(c, T(t).property("ADBE Opacity"), ti, [[0, 0], [3, 100]], "doux");
            if (Q.flou) { var db = fx(b, "ADBE Motion Blur"); setP(db, "ADBE Motion Blur-0001", 90); c7Keys(c, db.property("ADBE Motion Blur-0002"), ti, [[0, 60 * u], [6, 0]], "doux"); }
            top = b;
        }
        return top;
    }
    // m50 passage en noir et blanc dramatique (calque de reglage)
    function m9DramaBW(c, P, o) {
        var t0 = o.start, s = c6Lay(o);
        var Q = vcAsk("m9nb", "Passage N&B dramatique", [{ k: "duree", l: "Duree (s)", t: "num", d: Math.max(1.5, o.dur + 1) }, { k: "contraste", l: "Contraste", t: "num", d: 45 },
            { k: "zoom", l: "Zoom lent (%)", t: "num", d: 6 }, { k: "grain", l: "Grain", t: "check", d: true }, { k: "vignette", l: "Vignette", t: "check", d: true }]);
        var D = Math.max(0.1, Q.duree), a = adjust(c, "MK N&B dramatique", t0, D);
        if (s.length) { var hi = s[0]; for (var i = 1; i < s.length; i++) if (s[i].index < hi.index) hi = s[i]; a.moveBefore(hi); } else a.moveToBeginning();
        var tn = fx(a, "ADBE Tint"); setP(tn, "ADBE Tint-0003", 100);
        var bc = fx(a, "ADBE Brightness & Contrast 2"); setP(bc, "ADBE Brightness & Contrast 2-0002", Q.contraste);
        if (Q.zoom) { var tr = fx(a, "ADBE Geometry2"), sp = c6P(tr, /^(scale|.chelle)$/i, undefined, PropertyValueType.OneD); if (sp) c7Keys(c, sp, t0, [[0, 100], [Math.round(D * 30), 100 + Q.zoom]], "lin"); }
        if (Q.grain) { var nz = fx(a, "ADBE Noise"); setP(nz, "ADBE Noise-0001", 8); }
        if (Q.vignette) try { var vg = fx(a, "CC Vignette"); c6P(vg, /amount|quantit/i, 60, PropertyValueType.OneD); } catch (e) {}
        return a;
    }
    // m51 mire TV avec glitch (coupure de quelques images)
    function m9TestCard(c, P, o) {
        var W = c.width, H = c.height, t0 = o.start, u = v2u(c), i;
        var Q = vcAsk("m9mire", "Mire TV (coupure)", [{ k: "style", l: "Style", t: "select", o: ["Barres de couleur", "Neige (pas de signal)", "Ecran bleu VHS"], d: 0 },
            { k: "img30", l: "Duree (images a 30 i/s)", t: "num", d: 8 }, { k: "txt", l: "Texte (vide = aucun)", t: "text", d: "PAS DE SIGNAL" },
            { k: "crt", l: "Vieux televiseur (lignes, bord bombe, halo)", t: "check", d: true }, { k: "glitch", l: "Glitch (decalage + bruit)", t: "check", d: true }]);
        var D = Math.max(2, Q.img30) / 30, l;
        if (Q.style == 1) {   // neige : bruit noir et blanc qui change a chaque image
            l = v2Solid(c, [0.5, 0.5, 0.5], "MK Mire neige", t0, D);
            var nz0 = fx(l, "ADBE Noise"); setP(nz0, "ADBE Noise-0001", 100); c6P(nz0, /color|couleur/i, 0); c6P(nz0, /clip|ecrete|écrête/i, 1);
            var bc = fx(l, "ADBE Brightness & Contrast 2"); setP(bc, "ADBE Brightness & Contrast 2-0002", 40);
        } else if (Q.style == 2) {   // ecran bleu de magnetoscope
            l = v2Solid(c, [0.02, 0.16, 0.78], "MK Mire ecran bleu", t0, D);
            var fv = pickFont(["VCROSDMono", "VCR OSD Mono", "Consolas", "CourierNewPS-BoldMT", "Arial-BoldMT"]);
            var pl = v2Text(c, "LECTURE \u25B6", { size: Math.round(58 * u), font: fv, fill: WH, name: "MK Mire VHS lecture", pos: [W * 0.08, H * 0.12] });
            T(pl).property("ADBE Anchor Point").expression = 'var r=sourceRectAtTime(time,false); [r.left, r.top]';
            timeRange(pl, c, t0, D);
            var tc = v2Text(c, "SP 00:00:00", { size: Math.round(52 * u), font: fv, fill: WH, name: "MK Mire VHS compteur", pos: [W * 0.08, H * 0.86] });
            T(tc).property("ADBE Anchor Point").expression = 'var r=sourceRectAtTime(time,false); [r.left, r.top]';
            try { tc.property("ADBE Text Properties").property("ADBE Text Document").expression = '"SP " + timeToTimecode(time - inPoint + 3723, 30).substr(0, 8)'; } catch (e) {}
            timeRange(tc, c, t0, D);
        } else {   // barres de couleur
            l = c.layers.addShape(); l.name = uniq(c, "MK Mire TV"); l.label = 11; T(l).property("ADBE Position").setValue([0, 0]); T(l).property("ADBE Anchor Point").setValue([0, 0]);
            var top = [[0.75, 0.75, 0.75], [0.75, 0.75, 0], [0, 0.75, 0.75], [0, 0.75, 0], [0.75, 0, 0.75], [0.75, 0, 0], [0, 0, 0.75]];
            var mid = [[0, 0, 0.75], [0.07, 0.07, 0.07], [0.75, 0, 0.75], [0.07, 0.07, 0.07], [0, 0.75, 0.75], [0.07, 0.07, 0.07], [0.75, 0.75, 0.75]];
            var low = [[0, 0.13, 0.3], [1, 1, 1], [0.2, 0, 0.42], [0.07, 0.07, 0.07], [0.02, 0.02, 0.02], [0.07, 0.07, 0.07], [0.12, 0.12, 0.12]];
            var bw = W / 7, rows = [[top, 0, H * 0.67], [mid, H * 0.67, H * 0.08], [low, H * 0.75, H * 0.25]];
            for (var r2 = 0; r2 < 3; r2++) for (i = 0; i < 7; i++) { var g = grp(l, "barre " + r2 + "-" + i); rect(g, [bw + 2, rows[r2][2] + 1], [bw * i + bw / 2, rows[r2][1] + rows[r2][2] / 2]); fill(g, rows[r2][0][i]); }
            timeRange(l, c, t0, D);
        }
        if (trim(Q.txt || "") && Q.style != 2) {   // bandeau de texte au centre (style chaine TV)
            var bd = c.layers.addShape(); bd.name = uniq(c, "MK Mire bandeau"); T(bd).property("ADBE Position").setValue([W / 2, H / 2]);
            var gb = grp(bd, "bandeau"); rect(gb, [W * 0.46, H * 0.13], [0, 0]); fill(gb, [0.02, 0.02, 0.03]); timeRange(bd, c, t0, D);
            var tt = v2Text(c, trim(Q.txt).toUpperCase(), { size: Math.round(64 * u), font: pickFont(["VCROSDMono", "VCR OSD Mono", "Consolas", "Arial-BoldMT"]), fill: WH, name: "MK Mire texte", pos: [W / 2, H / 2] });
            T(tt).property("ADBE Scale").expression = 'var r=sourceRectAtTime(time,false); var k=Math.min(1,' + Math.round(W * 0.42) + '/Math.max(1,r.width)); value*k';
            timeRange(tt, c, t0, D);
        } else if (trim(Q.txt || "") && Q.style == 2) {
            var tv = v2Text(c, trim(Q.txt).toUpperCase(), { size: Math.round(64 * u), font: pickFont(["VCROSDMono", "VCR OSD Mono", "Consolas", "Arial-BoldMT"]), fill: WH, name: "MK Mire texte", pos: [W / 2, H / 2] });
            T(tv).property("ADBE Opacity").expression = 'Math.floor((time-inPoint)*2)%2==0 ? 100 : 0';
            timeRange(tv, c, t0, D);
        }
        if (Q.crt) {   // lignes de balayage + bord bombe + halo, sur un calque d'effets au-dessus de la mire
            var lh = Math.max(1, Math.round(H / 540)), sl = c.layers.addShape(); sl.name = uniq(c, "MK Mire lignes"); T(sl).property("ADBE Position").setValue([0, 0]); T(sl).property("ADBE Anchor Point").setValue([0, 0]);
            var gs = grp(sl, "ligne"); rect(gs, [W + 40, lh], [W / 2, lh / 2]); fill(gs, [0, 0, 0]);
            repeater(gs, String(Math.ceil(H / (2 * lh)) + 1), '[0,' + (2 * lh) + ']');
            T(sl).property("ADBE Opacity").setValue(28); timeRange(sl, c, t0, D);
            var ad = adjust(c, "MK Mire vieux televiseur", t0, D); ad.moveToBeginning();
            try { var oc = fx(ad, "ADBE Optics Compensation"); c6P(oc, /field of view|champ/i, 28, PropertyValueType.OneD); } catch (e) {}
            var gw = fx(ad, "ADBE Glo2"); setP(gw, "ADBE Glo2-0002", 70); setP(gw, "ADBE Glo2-0003", Math.round(18 * u)); setP(gw, "ADBE Glo2-0004", 0.5);
            if (Q.glitch) {
                var of = fx(ad, "ADBE Offset"); try { of.property("ADBE Offset-0001").expression = 'posterizeTime(15); seedRandom(1,false); [thisComp.width/2+random(-' + Math.round(W * 0.06) + ',' + Math.round(W * 0.06) + '), thisComp.height/2+random(-' + Math.round(H * 0.02) + ',' + Math.round(H * 0.02) + ')]'; } catch (e) {}
                var nz = fx(ad, "ADBE Noise"); setP(nz, "ADBE Noise-0001", 18);
            }
        } else if (Q.glitch) {
            var of2 = fx(l, "ADBE Offset"); try { of2.property("ADBE Offset-0001").expression = 'posterizeTime(15); seedRandom(1,false); [value[0]+random(-' + Math.round(W * 0.08) + ',' + Math.round(W * 0.08) + '), value[1]]'; } catch (e) {}
            var nz2 = fx(l, "ADBE Noise"); setP(nz2, "ADBE Noise-0001", 25);
        }
        return l;
    }
    // m53 carton "ANECDOTE ... !" : gros titre, deux photos en coin, emoji
    function m9Anecdote(c, P, o) {
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start;
        var fonts = vcFonts(["BebasNeue-Regular", "Anton-Regular", "Impact", "Montserrat-Black", "Arial-BoldMT"]);
        var Q = vcAsk("m9anecdote", "Carton ANECDOTE", [{ k: "l1", l: "Ligne 1", t: "text", d: v2L(o, 0, "EXEMPLE") }, { k: "l2", l: "Ligne 2", t: "text", d: v2L(o, 1, "") },
            { k: "imgG", l: "Photo en haut a gauche", t: "file", d: "" }, { k: "imgD", l: "Photo en haut a droite", t: "file", d: "" }, { k: "emoji", l: "Emoji / petit texte en bas", t: "text", d: "" },
            { k: "duree", l: "Duree (s)", t: "num", d: 2 }, { k: "font", l: "Police", t: "font", o: fonts, d: fonts[0] }, { k: "cTexte", l: "Couleur du texte", t: "color", d: WH }, { k: "fond", l: "Couleur du fond", t: "color", d: BK }]);
        var D = Math.max(0.3, Q.duree), bg = v2Solid(c, Q.fond, "MK Anecdote fond", t0, D), tx = trim(Q.l1).toUpperCase() + (trim(Q.l2) ? "\r" + trim(Q.l2).toUpperCase() : "");
        var t = v2Text(c, tx, { size: 150 * u, font: Q.font, fill: Q.cTexte, name: "MK Anecdote titre", pos: [W / 2, H * 0.5] }); timeRange(t, c, t0, D);
        c7Keys(c, T(t).property("ADBE Scale"), t0, [[0, [110, 110]], [4, [100, 100]]], "doux");
        T(t).property("ADBE Scale").expression = 'var r=sourceRectAtTime(time,false); var k=Math.min(1,' + Math.round(W * 0.8) + '/Math.max(1,r.width),' + Math.round(H * 0.6) + '/Math.max(1,r.height)); value*k';
        var im = [[Q.imgG, W * 0.12, -4], [Q.imgD, W * 0.88, 4]];
        for (var i = 0; i < 2; i++) { var L = m9Img(c, im[i][0], "MK Anecdote photo " + (i + 1), t0, D); if (!L) L = vcSlot(c, W * 0.17, H * 0.27, t0, D, "photo"); vcFit(c, L, im[i][1], H * 0.18, W * 0.17, H * 0.27, false, false); T(L).property("ADBE Rotate Z").setValue(im[i][2]); var v = T(L).property("ADBE Scale").value; c7Keys(c, T(L).property("ADBE Scale"), t0, [[1 + i * 2, [0, 0]], [4 + i * 2, [v[0] * 1.05, v[1] * 1.05]], [6 + i * 2, v]], "doux"); }
        if (trim(Q.emoji)) { var e = v2Text(c, trim(Q.emoji), { size: 80 * u, fill: Q.cTexte, name: "MK Anecdote emoji", pos: [W / 2, H * 0.84] }); timeRange(e, c, t0 + 0.1, D - 0.1); T(e).property("ADBE Scale").expression = POP(); }
        return t;
    }
    // m56 plan reduit dans un cadre fin + legende dessous ("?" qui pop juste avant)
    function m9FrameCaption(c, P, o) {
        var s = c6Need(o, "Selectionne le plan (video) a reduire."), u = v2u(c), W = c.width, H = c.height, t0 = o.start, L = s[0];
        var Q = vcAsk("m9cadre", "Plan reduit + legende", [{ k: "leg", l: "Legende (dessous)", t: "text", d: v2L(o, 0, "") }, { k: "taille", l: "Taille du plan (%)", t: "num", d: 70 },
            { k: "ep", l: "Epaisseur du cadre", t: "num", d: 3 }, { k: "cCadre", l: "Couleur du cadre et du texte", t: "color", d: WH }, { k: "quest", l: "Point d'interrogation avant", t: "check", d: true },
            { k: "fond", l: "Fond noir derriere", t: "check", d: true }, { k: "retour", l: "Revient en plein ecran a la fin", t: "check", d: true }]);
        var D = o.dur + 2, k = Math.max(10, Q.taille) / 100, S = T(L).property("ADBE Scale"), v = S.valueAtTime(t0, false), vk = [v[0] * k, v[1] * k], kl = [[0, v], [6, vk]];
        if (Q.retour) { kl.push([Math.round(D * 30) - 6, vk]); kl.push([Math.round(D * 30), v]); }
        c7Keys(c, S, t0, kl, "doux");
        var R = 'var L=' + LREF(L) + ',r=L.sourceRectAtTime(time,false),s=L.transform.scale;';
        var f = c.layers.addShape(); f.name = uniq(c, "MK Cadre fin"); f.label = 11; var g = grp(f, "cadre"), rc = rect(g, [10, 10], [0, 0]);
        rc.property("ADBE Vector Rect Size").expression = R + '[Math.abs(r.width*s[0]/100),Math.abs(r.height*s[1]/100)]'; stroke(g, Q.cCadre, Math.max(1, Q.ep) * u);
        T(f).property("ADBE Position").expression = R + 'L.toComp([r.left+r.width/2,r.top+r.height/2])'; timeRange(f, c, t0, D); f.moveBefore(L);
        c7Keys(c, T(f).property("ADBE Opacity"), t0, [[3, 0], [6, 100]], "doux");
        if (trim(Q.leg)) {
            var t = v2Text(c, m9Wrap(trim(Q.leg).toUpperCase(), 40), { size: 28 * u, fill: Q.cCadre, font: pickFont(["Montserrat-Black", "Arial-BoldMT"]), anchor: "center-top", name: "MK Cadre legende" });
            T(t).property("ADBE Position").expression = R + 'var p=L.toComp([r.left+r.width/2,r.top+r.height]); [p[0],p[1]+' + Math.round(18 * u) + ']';
            timeRange(t, c, t0, D); t.moveBefore(L); c7Keys(c, T(t).property("ADBE Opacity"), t0, [[5, 0], [9, 100]], "doux");
        }
        if (Q.fond) { var bg = v2Solid(c, BK, "MK Cadre fond", t0, D); bg.moveAfter(L); }
        if (Q.quest) {
            var qs = Math.max(0, t0 - 0.45), q = v2Text(c, "?", { size: 110 * u, fill: WH, font: pickFont(["Montserrat-Black", "Arial-BoldMT"]), name: "MK Cadre ?", pos: [W / 2, H * 0.4] });
            shadow(q, 70, 3 * u, 8 * u, BK); timeRange(q, c, qs, Math.max(0.2, t0 - qs + 0.1)); T(q).property("ADBE Scale").expression = POP();
        }
        return f;
    }
    // m57 ecran de fin "profil Instagram" (recree en formes + ta photo)
    function m9InstaEnd(c, P, o) {
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, D = Math.max(3, o.dur + 3), i;
        var Q = vcAsk("m9insta", "Ecran de fin profil", [{ k: "pseudo", l: "Pseudo", t: "text", d: v2L(o, 0, "exemple") }, { k: "bio", l: "Bio", t: "text", d: v2L(o, 1, "exemple") },
            { k: "lien", l: "Lien", t: "text", d: v2L(o, 2, "exemple") }, { k: "avatar", l: "Photo de profil", t: "file", d: "" },
            { k: "pub", l: "Publications", t: "text", d: "0" }, { k: "abo", l: "Abonnes (ex. 921 ou 12,5k)", t: "text", d: "921" }, { k: "abt", l: "Abonnements", t: "text", d: "83" },
            { k: "theme", l: "Theme", t: "select", o: ["Sombre", "Clair"], d: 0 }, { k: "grille", l: "Publications en bas", t: "select", o: ["Aucune", "Cases grises", "Cadres SLOT a remplir"], d: 1 },
            { k: "clic", l: "Clic sur S'abonner (le bouton passe a Abonne, +1 abonne)", t: "check", d: true }, { k: "compte", l: "Compteur d'abonnes qui monte", t: "check", d: true },
            { k: "cBouton", l: "Couleur du bouton S'abonner", t: "color", d: [0, 0.58, 0.96] }, { k: "zoom", l: "Zoom lent", t: "check", d: true }, { k: "pulse", l: "Bouton qui pulse", t: "check", d: true }]);
        var dark = Q.theme != 1, FG = dark ? WH : [0.06, 0.06, 0.07], BG = dark ? BK : WH, SUB = dark ? [0.15, 0.15, 0.17] : [0.92, 0.92, 0.93], LNK = dark ? [0.62, 0.78, 1] : [0.0, 0.22, 0.52];
        var oy = Q.grille > 0 ? -55 : 0, X = function (x) { return W / 2 + (x - 500) * u * 1.6; }, Y = function (y) { return H / 2 + (y + oy - 250) * u * 1.6; }, z = u * 1.6, made = [];
        var CK = 'var tc=inPoint+(outPoint-inPoint)*0.55;', q = function (x) { return '"' + String(x).replace(/["\\\r\n]/g, "") + '"'; };
        var bg = v2Solid(c, BG, "MK Profil fond", t0, D);
        var nl = c.layers.addNull(); nl.name = uniq(c, "MK Profil"); T(nl).property("ADBE Position").setValue([W / 2, H / 2]); timeRange(nl, c, t0, D);
        var tx = function (s, x, y, sz, col, bold, just, anc) { var t = v2Text(c, s, { size: sz * z, fill: col || FG, font: pickFont(bold ? ["SegoeUI-Bold", "Montserrat-Bold", "Arial-BoldMT"] : ["SegoeUI", "Montserrat-Regular", "ArialMT"]), just: just, anchor: anc, name: "MK Profil " + String(s).substr(0, 12), pos: [X(x), Y(y)] }); timeRange(t, c, t0, D); made.push(t); return t; };
        var srcT = function (t, ex) { try { t.property("ADBE Text Properties").property("ADBE Text Document").expression = ex; } catch (e) {} };
        tx(trim(Q.pseudo), 500, 20, 26, FG, true); tx("<", 30, 20, 30, FG, true); tx("...", 960, 14, 30, FG, true);
        var ring = c.layers.addShape(); ring.name = uniq(c, "MK Profil anneau"); T(ring).property("ADBE Position").setValue([X(110), Y(140)]);
        var gr = grp(ring, "anneau"); ellipse(gr, [150 * z, 150 * z], [0, 0]); stroke(gr, [0.88, 0.19, 0.42], 5 * z);
        var gi = grp(ring, "interieur"); ellipse(gi, [138 * z, 138 * z], [0, 0]); fill(gi, SUB); timeRange(ring, c, t0, D); made.push(ring);
        var av = m9Img(c, Q.avatar, "MK Profil photo", t0, D); if (!av) av = vcSlot(c, 136 * z, 136 * z, t0, D, "photo de profil"); if (av) { vcFit(c, av, X(110), Y(140), 136 * z, 136 * z, true, false); m9Circle(av); made.push(av); }
        // chiffres (le compteur d'abonnes monte de 0 a la valeur, +1 au clic)
        var st = [[Q.pub, "Publications", 360], [Q.abo, "Abonnes", 560], [Q.abt, "Abonnements", 760]];
        for (i = 0; i < 3; i++) {
            var nt = tx(trim(st[i][0]), st[i][2], 120, 28, FG, true); tx(st[i][1], st[i][2], 160, 18, FG, false);
            if (i == 1) {
                var raw = trim(String(Q.abo)), m = /^([\d\s.,]+)\s*([kKmM]?)$/.exec(raw), N = null, suf = "";
                if (m) { suf = m[2]; N = suf ? parseFloat(m[1].replace(/\s/g, "").replace(",", ".")) : parseInt(m[1].replace(/[\s.,]/g, ""), 10); }
                if (N !== null && !isNaN(N) && (Q.compte || Q.clic)) {
                    var ex = CK + 'var t=time-inPoint, k=' + (Q.compte ? 'Math.min(1,Math.max(0,(t-0.3)/1.1))' : '1') + '; k=1-Math.pow(1-k,3); var v=' + N + '*k;';
                    ex += suf ? '(Math.round(v*10)/10).toString().replace(".",",")+' + q(suf) : 'Math.round(v)' + (Q.clic ? '+(time>=tc?1:0)' : '') + '+""';
                    srcT(nt, ex);
                }
            }
        }
        tx(trim(Q.pseudo), 30, 250, 20, FG, true, ParagraphJustification.LEFT_JUSTIFY, "left-center");
        tx(trim(Q.bio), 30, 280, 20, FG, false, ParagraphJustification.LEFT_JUSTIFY, "left-center");
        tx(trim(Q.lien), 30, 310, 20, LNK, false, ParagraphJustification.LEFT_JUSTIFY, "left-center");
        var kids = [];
        var btn = function (lab, x, col, pulse, clic) {
            var b = c.layers.addShape(); b.name = uniq(c, "MK Profil bouton " + lab); var g = grp(b, "bouton"); rect(g, [440 * z, 58 * z], [0, 0], 12 * z);
            fill(g, col, clic ? CK + 'time<tc ? value : [' + SUB.join(",") + ',1]' : null);
            T(b).property("ADBE Position").setValue([X(x), Y(390)]); timeRange(b, c, t0, D); made.push(b);
            var t = tx(lab, x, 390, 22, clic || col == SUB ? FG : WH, true); t.moveBefore(b);
            if (clic) { srcT(t, CK + 'time<tc ? ' + q(lab) + ' : ' + q("Abonn\u00e9")); }
            if (clic) { try { var tf = fx(t, "ADBE Fill"), tcp = c6P(tf, /^(color|couleur)$/i); if (tcp) tcp.expression = CK + 'time<tc ? [1,1,1,1] : [' + FG.join(",") + ',1]'; } catch (e) {} }   // texte blanc sur le bleu, puis couleur du theme sur le gris
            if (pulse) { T(b).property("ADBE Scale").expression = CK + 'time<tc ? mul(value,1+0.03*Math.sin((time-inPoint)*6)) : value'; t.parent = b; kids.push(t); }
            return b;
        };
        var bS = btn("S'abonner", 270, Q.cBouton, Q.pulse, Q.clic); btn("Ecrire", 730, SUB, false, false);
        // publications en bas (le haut de la grille, comme si on pouvait faire defiler)
        if (Q.grille > 0) for (i = 0; i < 3; i++) {
            var gx = 170 + i * 330, gw = 318 * z, gh = 150 * z, cell;
            if (Q.grille == 2) { cell = vcSlot(c, gw, gh, t0, D, "publication " + (i + 1)); vcFit(c, cell, X(gx), Y(490), gw, gh, true, false); }
            else { cell = c.layers.addShape(); cell.name = uniq(c, "MK Profil publication " + (i + 1)); var gc = grp(cell, "case"); rect(gc, [gw, gh], [0, 0]); fill(gc, SUB); T(cell).property("ADBE Position").setValue([X(gx), Y(490)]); timeRange(cell, c, t0, D); }
            made.push(cell);
        }
        for (i = 0; i < made.length; i++) if (!made[i].parent) made[i].parent = nl;
        if (av) av.moveBefore(ring);
        // entree en cascade : chaque element apparait et remonte un peu
        for (i = 0; i < made.length; i++) {
            var d0 = (0.05 + i * 0.035).toFixed(3), L = made[i];
            try { T(L).property("ADBE Opacity").expression = 'var k=Math.min(1,Math.max(0,(time-inPoint-' + d0 + ')/0.25)); value*k'; } catch (e) {}
            if (L.parent == nl) try { T(L).property("ADBE Position").expression = 'var k=Math.min(1,Math.max(0,(time-inPoint-' + d0 + ')/0.35)); k=1-Math.pow(1-k,3); add(value,[0,' + Math.round(26 * z) + '*(1-k)])'; } catch (e) {}
        }
        if (Q.clic) {   // curseur qui arrive sur le bouton + onde au clic
            var bp = [X(270) - W / 2, Y(390) - H / 2];
            var cu = c.layers.addShape(); cu.name = uniq(c, "MK Profil curseur"); var gcu = grp(cu, "doigt"); ellipse(gcu, [34 * z, 34 * z], [0, 0]); fill(gcu, WH); stroke(gcu, [0.1, 0.1, 0.12], 3 * z);
            timeRange(cu, c, t0, D); cu.parent = nl;
            T(cu).property("ADBE Position").expression = CK + 'var a=[' + (bp[0] + 330 * z) + ',' + (bp[1] + 260 * z) + '], b=[' + (bp[0] + 60 * z) + ',' + bp[1] + ']; var k=Math.min(1,Math.max(0,(time-(tc-0.7))/0.55)); k=k<0.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2; add(a,mul(sub(b,a),k))';
            T(cu).property("ADBE Scale").expression = CK + 'var t=time-tc; (t>-0.08 && t<0.1) ? mul(value,0.8) : value';
            T(cu).property("ADBE Opacity").expression = CK + 'var t=time-tc; t<-0.75 ? 0 : (t<-0.6 ? linear(t,-0.75,-0.6,0,100) : linear(t,0.35,0.6,100,0))';
            var rp = c.layers.addShape(); rp.name = uniq(c, "MK Profil onde clic"); var grp2 = grp(rp, "onde"); ellipse(grp2, [60 * z, 60 * z], [0, 0]); stroke(grp2, WH, 4 * z);
            timeRange(rp, c, t0, D); rp.parent = nl; T(rp).property("ADBE Position").setValue([bp[0] + 60 * z, bp[1]]);
            T(rp).property("ADBE Scale").expression = CK + 'var t=time-tc; t<0 ? [0,0] : mul([1,1],linear(t,0,0.4,40,220))';
            T(rp).property("ADBE Opacity").expression = CK + 'var t=time-tc; t<0 ? 0 : linear(t,0,0.4,80,0)';
            cu.moveToBeginning(); rp.moveAfter(cu);
        }
        if (Q.zoom) c7Keys(c, T(nl).property("ADBE Scale"), t0, [[0, [100, 100]], [Math.round(D * 30), [106, 106]]], "lin");
        return nl;
    }

    // ================================================================ v7.0 : REGLAGES COMMUNS A TOUS LES EFFETS ("Mouvement & placement")
    // Applique apres n'importe quel effet : vitesse et intensite des images cles ajoutees, placement / taille / rotation / opacite
    // des calques crees, ombre, flou de mouvement, pre-compo. g = { vit, int, pos, dx, dy, taille, rot, opa, ombre, mb, precomp }
    function vcGenWalk(grp, cb, pth) {
        pth = pth || "";
        for (var i = 1; i <= grp.numProperties; i++) {
            var q = null; try { q = grp.property(i); } catch (e) { q = null; }
            if (!q) continue;
            try {
                if (q.propertyType == PropertyType.PROPERTY) { if (q.matchName != "ADBE Marker" && q.numKeys > 0) cb(q, pth + "/" + i); }
                else vcGenWalk(q, cb, pth + "/" + i);
            } catch (e2) {}
        }
    }
    function vcGenSnap(c) {
        var s = { ids: {}, keys: {}, n: c.numLayers }, i;
        for (i = 1; i <= c.numLayers; i++) s.ids[c.layer(i).id] = 1;
        var sel = c.selectedLayers;
        for (i = 0; i < sel.length; i++) (function (L) {
            vcGenWalk(L, function (q, pth) { var t = []; for (var k = 1; k <= q.numKeys; k++) t.push(q.keyTime(k)); s.keys[L.id + pth] = t; });
        })(sel[i]);
        s.sel = []; for (i = 0; i < sel.length; i++) s.sel.push(sel[i]);
        s.expr = {};
        var walkE = function (L, grp, pth) { for (var j = 1; j <= grp.numProperties; j++) { var q = null; try { q = grp.property(j); } catch (e) { q = null; } if (!q) continue; try { if (q.propertyType == PropertyType.PROPERTY) { if (q.canSetExpression && q.expression) s.expr[L.id + pth + "/" + j] = q.expression; } else walkE(L, q, pth + "/" + j); } catch (e2) {} } };
        for (i = 0; i < sel.length; i++) walkE(sel[i], sel[i], "");
        return s;
    }
    function vcGenNum(v) { if (typeof v == "number") return true; if (v instanceof Array) { for (var i = 0; i < v.length; i++) if (typeof v[i] != "number") return false; return v.length > 0; } return false; }
    function vcGenMix(b, v, k) { if (typeof v == "number") return b + (v - b) * k; var o = []; for (var i = 0; i < v.length; i++) o.push(b[i] + (v[i] - b[i]) * k); return o; }
    // re-pose les cles "nouvelles" d'une propriete : temps etire autour de t0 (vitesse), ecart au repos multiplie (intensite)
    function vcGenRetime(c, q, isNew, t0, sp, ik) {
        var d = [], k, fd = c.frameDuration;
        for (k = 1; k <= q.numKeys; k++) {
            var t = q.keyTime(k); if (!isNew(t)) continue;
            var e = { t: t, v: q.keyValue(k), ii: q.keyInInterpolationType(k), oi: q.keyOutInterpolationType(k), ie: null, oe: null };
            try { e.ie = q.keyInTemporalEase(k); e.oe = q.keyOutTemporalEase(k); } catch (er) {}
            d.push(e);
        }
        if (!d.length) return;
        var num = vcGenNum(d[0].v), base = d[d.length - 1].v;
        if (!num && sp == 1) return;
        for (k = q.numKeys; k >= 1; k--) if (isNew(q.keyTime(k))) q.removeKey(k);
        var ez = function (a, f) { if (!a) return null; var o = []; for (var j = 0; j < a.length; j++) o.push(new KeyframeEase(a[j].speed * f, a[j].influence)); return o; };
        for (k = 0; k < d.length; k++) {
            var nt = Math.round((t0 + (d[k].t - t0) / sp) / fd) * fd, nv = (num && ik != 1) ? vcGenMix(base, d[k].v, ik) : d[k].v;
            q.setValueAtTime(nt, nv); var ix = q.nearestKeyIndex(nt);
            try { q.setInterpolationTypeAtKey(ix, d[k].ii, d[k].oi); } catch (e3) {}
            try { if (d[k].ie) q.setTemporalEaseAtKey(ix, ez(d[k].ie, sp * (num ? ik : 1)), ez(d[k].oe, sp * (num ? ik : 1))); } catch (e4) {}
        }
    }
    function vcGenBox(L, t) {   // rectangle approximatif du calque dans la compo (sans rotation)
        var r; try { r = L.sourceRectAtTime(t, false); } catch (e) { return null; }
        if (!r || !r.width || !r.height) return null;
        var tr = L.property("ADBE Transform Group"), p = tr.property("ADBE Position").valueAtTime(t, false), a = tr.property("ADBE Anchor Point").valueAtTime(t, false), s = tr.property("ADBE Scale").valueAtTime(t, false);
        var x0 = p[0] + (r.left - a[0]) * s[0] / 100, y0 = p[1] + (r.top - a[1]) * s[1] / 100, x1 = x0 + r.width * s[0] / 100, y1 = y0 + r.height * s[1] / 100;
        return [Math.min(x0, x1), Math.min(y0, y1), Math.max(x0, x1), Math.max(y0, y1)];
    }
    function vcGenApply(c, S, g, t0) {
        if (!g) return;
        var i, L, nl = [], sp = Math.max(10, Number(g.vit) || 100) / 100, ik = (g.int === undefined ? 100 : Number(g.int)) / 100;
        for (i = 1; i <= c.numLayers; i++) if (!S.ids[c.layer(i).id]) nl.push(c.layer(i));
        // 1) vitesse / intensite : cles ajoutees aux calques selectionnes + toutes les cles des calques crees
        if (sp != 1 || ik != 1) {
            for (i = 0; i < S.sel.length; i++) (function (Ls) {   // calques selectionnes : seulement les cles qui n'existaient pas avant
                if (S.ids[Ls.id] !== 1) return;
                vcGenWalk(Ls, function (q, pth) { var old = S.keys[Ls.id + pth] || []; vcGenRetime(c, q, function (t) { for (var j = 0; j < old.length; j++) if (Math.abs(old[j] - t) < c.frameDuration / 2) return false; return true; }, t0, sp, ik); });
            })(S.sel[i]);
            for (i = 0; i < nl.length; i++) vcGenWalk(nl[i], function (q) { vcGenRetime(c, q, function () { return true; }, t0, sp, ik); });
        }
        // 1 bis) expressions animees par "time" (rayons, shakes, emotes, Finzar...) : le temps passe Vitesse fois plus vite depuis le debut du calque
        if (sp != 1) {
            var retimeExpr = function (q, pth, old) {
                try {
                    if (!q.canSetExpression || !q.expressionEnabled) return; var ex = q.expression; if (!ex || !/\btime\b/.test(ex) || ex.indexOf("__vcT") >= 0) return;
                    if (old !== undefined && old === ex) return;   // expression deja la avant l'effet : on n'y touche pas
                    q.expression = "var __vcT=inPoint+(time-inPoint)*" + sp + ";\n" + ex.replace(/\btime\b/g, "__vcT");
                } catch (e) {}
            };
            var walkAll = function (grp, cb, pth) { for (var j = 1; j <= grp.numProperties; j++) { var q = null; try { q = grp.property(j); } catch (e) { q = null; } if (!q) continue; try { if (q.propertyType == PropertyType.PROPERTY) cb(q, pth + "/" + j); else walkAll(q, cb, pth + "/" + j); } catch (e2) {} } };
            for (i = 0; i < nl.length; i++) walkAll(nl[i], function (q, pth) { retimeExpr(q, pth); }, "");
            for (i = 0; i < S.sel.length; i++) (function (Ls) { if (S.ids[Ls.id] !== 1) return; walkAll(Ls, function (q, pth) { retimeExpr(q, pth, S.expr[Ls.id + pth] === undefined ? "" : S.expr[Ls.id + pth]); }, ""); })(S.sel[i]);
        }
        // 2) flou de mouvement
        if (g.mb !== undefined && g.mb !== null) { var all = nl.concat(S.sel); for (i = 0; i < all.length; i++) try { all[i].motionBlur = !!g.mb; } catch (e) {} if (g.mb) try { c.motionBlur = true; } catch (e2) {} }
        if (!nl.length) return;
        // 3) ombre
        if (g.ombre) for (i = 0; i < nl.length; i++) { L = nl[i]; if (L.nullLayer || L.adjustmentLayer || L instanceof CameraLayer || L instanceof LightLayer) continue; try { if (L.source && L.source.mainSource instanceof SolidSource && L.source.width >= c.width) continue; } catch (e5) {} shadow(L, 55, 8 * v2u(c), 18 * v2u(c), BK); }
        // 4) opacite (valeur fixe ou images cles ; les opacites par expression restent telles quelles)
        var ok = (g.opa === undefined ? 100 : Number(g.opa)) / 100;
        if (ok != 1) for (i = 0; i < nl.length; i++) { var op = nl[i].property("ADBE Transform Group").property("ADBE Opacity"); try { if (op.expressionEnabled && op.expression) continue; } catch (e6) {} if (op.numKeys) { for (var kk = 1; kk <= op.numKeys; kk++) op.setValueAtKey(kk, op.keyValue(kk) * ok); } else op.setValue(op.value * ok); }
        // 5) placement : un null parent de tous les calques crees de premier niveau
        var pos = Math.round(Number(g.pos) || 0), dx = Number(g.dx) || 0, dy = Number(g.dy) || 0, sc = (g.taille === undefined ? 100 : Number(g.taille)), rot = Number(g.rot) || 0;
        if (pos > 0 || dx || dy || sc != 100 || rot) {
            var tops = [], inn = 1e9, outt = -1e9, box = null, set = {};
            for (i = 0; i < nl.length; i++) set[nl[i].id] = 1;
            for (i = 0; i < nl.length; i++) { L = nl[i]; inn = Math.min(inn, L.inPoint); outt = Math.max(outt, L.outPoint); if (!L.parent || !set[L.parent.id]) { if (L.adjustmentLayer) continue; tops.push(L); } }
            var tb = Math.min(outt - c.frameDuration, t0 + 0.5), keep = [];
            for (i = 0; i < tops.length; i++) { var bb = tops[i].nullLayer ? null : vcGenBox(tops[i], tb); if (bb && bb[0] <= 1 && bb[1] <= 1 && bb[2] >= c.width - 1 && bb[3] >= c.height - 1) continue; keep.push(tops[i]); }
            tops = keep;
            for (i = 0; i < tops.length; i++) { if (tops[i].nullLayer) continue; try { if (tops[i].source && tops[i].source.mainSource instanceof SolidSource && tops[i].source.width >= c.width) continue; } catch (e7) {} var b = vcGenBox(tops[i], tb); if (b) box = box ? [Math.min(box[0], b[0]), Math.min(box[1], b[1]), Math.max(box[2], b[2]), Math.max(box[3], b[3])] : b; }
            var cx = box ? (box[0] + box[2]) / 2 : c.width / 2, cy = box ? (box[1] + box[3]) / 2 : c.height / 2;
            var n = c.layers.addNull(); n.name = uniq(c, "MK Placement"); n.label = 2; timeRange(n, c, inn, outt - inn);
            var tn = n.property("ADBE Transform Group"); tn.property("ADBE Anchor Point").setValue([0, 0]); tn.property("ADBE Position").setValue([cx, cy]);
            for (i = 0; i < tops.length; i++) tops[i].parent = n;
            var tg = pos > 0 ? vcPosXY(c, pos - 1, (box ? (box[2] - box[0]) / 2 : 0) * sc / 100 + c.width * 0.04, (box ? (box[3] - box[1]) / 2 : 0) * sc / 100 + c.height * 0.05) : [cx, cy];
            tn.property("ADBE Position").setValue([tg[0] + dx, tg[1] + dy]); tn.property("ADBE Scale").setValue([sc, sc]); tn.property("ADBE Rotate Z").setValue(rot);
        }
        // 6) pre-compo
        if (g.precomp) { var idx = []; for (i = 0; i < nl.length; i++) idx.push(nl[i].index); for (i = 1; i <= c.numLayers; i++) if (c.layer(i).name.indexOf("MK Placement") === 0 && !S.ids[c.layer(i).id]) { var f2 = false; for (var q2 = 0; q2 < idx.length; q2++) if (idx[q2] == i) f2 = true; if (!f2) idx.push(i); }
            idx.sort(function (a, b) { return a - b; }); try { c.layers.precompose(idx, uniq(c, "MK Effet"), true); } catch (e8) {} }
    }

    // ================================================================ v7.1 (P0) : decoupes d'ecran robustes (masques sur les videos, pas de caches blancs)
    // position d'un calque, dimensions separees ou non
    function m10Pos(L) { if ($.global.UP) return $.global.UP.getPos(L); var tr = T(L), P = tr.property("ADBE Position"); if (P.dimensionsSeparated) return [tr.property("ADBE Position_0").value, tr.property("ADBE Position_1").value]; return P.value; }
    // point de la compo -> point dans le calque (rotation, echelle et ancre comprises ; calque non parente)
    function m10ToLayer(L, pt) {
        if ($.global.UP) return $.global.UP.toLayer(L, pt);
        var tr = T(L), p = m10Pos(L), a = tr.property("ADBE Anchor Point").value, s = tr.property("ADBE Scale").value, r = 0;
        try { r = tr.property("ADBE Rotate Z").value * Math.PI / 180; } catch (e) {}
        var dx = pt[0] - p[0], dy = pt[1] - p[1], ca = Math.cos(-r), sa = Math.sin(-r), x = dx * ca - dy * sa, y = dx * sa + dy * ca;
        return [x / (s[0] / 100) + a[0], y / (s[1] / 100) + a[1]];
    }
    // masque sur le calque, dessine en coordonnees de compo
    function m10Mask(L, pts, name) {
        var v = [], i; for (i = 0; i < pts.length; i++) v.push(m10ToLayer(L, pts[i]));
        var M = L.property("ADBE Mask Parade"), had = M.numProperties, m = M.addProperty("ADBE Mask Atom"), sh = new Shape();
        sh.vertices = v; sh.closed = true; m.property("ADBE Mask Shape").setValue(sh); m.name = name;
        try { m.maskMode = had ? MaskMode.INTERSECT : MaskMode.ADD; } catch (e) {}
        return m;
    }
    // generateur de trait : "eclair" BD (angles irreguliers), "zigzag" (dents regulieres), "droit"
    function m10Bolt(x0, y0, x1, y1, n, amp, style, seed) {
        var st = seed || 7, rnd = function () { st = (st * 9301 + 49297) % 233280; return st / 233280; };
        var dx = x1 - x0, dy = y1 - y0, L = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / L, ny = dx / L, pts = [[x0, y0]], i;
        if (style == 2) { pts.push([x1, y1]); return pts; }
        n = Math.max(2, Math.round(n));
        for (i = 1; i < n; i++) {
            var t = i / n, side = (i % 2) ? 1 : -1, a = amp;
            if (style == 0) { t += (rnd() - 0.5) * 0.6 / n; a = amp * (0.45 + 0.75 * rnd()); if (Math.abs(t - 0.5) < 0.5 / n) a *= 1.6; }   // un grand coup au milieu, comme en BD
            pts.push([x0 + dx * t + nx * a * side, y0 + dy * t + ny * a * side]);
        }
        pts.push([x1, y1]); return pts;
    }
    function jsonPts(p) { var a = []; for (var i = 0; i < p.length; i++) a.push("[" + (Math.round(p[i][0] * 10) / 10) + "," + (Math.round(p[i][1] * 10) / 10) + "]"); return "[" + a.join(",") + "]"; }
    function m10Dense(pts, n) {
        var seg = [], tot = 0, i, o = [];
        for (i = 1; i < pts.length; i++) { var l = Math.sqrt(Math.pow(pts[i][0] - pts[i - 1][0], 2) + Math.pow(pts[i][1] - pts[i - 1][1], 2)); seg.push(l); tot += l; }
        for (var k = 0; k < n; k++) {
            var d = tot * k / (n - 1), j = 0; while (j < seg.length - 1 && d > seg[j]) { d -= seg[j]; j++; }
            var f = seg[j] ? Math.min(1, d / seg[j]) : 0; o.push([Math.round((pts[j][0] + (pts[j + 1][0] - pts[j][0]) * f) * 10) / 10, Math.round((pts[j][1] + (pts[j + 1][1] - pts[j][1]) * f) * 10) / 10]);
        }
        return o;
    }
    function m10Shift(pts, dx) { var o = []; for (var i = 0; i < pts.length; i++) o.push([pts[i][0] + dx, pts[i][1]]); return o; }
    // ecran coupe en deux : 2 videos qui remplissent leur moitie, masques jointifs sous le trait, trait reglable
    function m10Split(c, P, o, mode) {
        var s = c6NeedSlot(c, o, 2, c.width, c.height, "video"), u = v2u(c), W = c.width, H = c.height, t0 = o.start, k, i;
        var zig = mode == "zigzag";
        var Q = vcAsk(zig ? "split_zigzag" : "split_eclair", zig ? "Split zigzag + bulles" : "Face-a-face eclair", [
            { k: "style", l: "Forme du trait", t: "select", o: ["Eclair BD", "Zigzag regulier", "Trait droit (comme la reference)"], d: zig ? 1 : 2 },
            { k: "dents", l: "Nombre d'angles", t: "num", d: zig ? 8 : 6 }, { k: "amp", l: "Amplitude des angles (% largeur)", t: "num", d: zig ? 2.5 : 3.5 },
            { k: "incl", l: "Inclinaison de la coupe (% largeur)", t: "num", d: zig ? 0 : 7 },
            { k: "cTrait", l: "Couleur du trait", t: "color", d: zig ? [1, 0.8, 0.05] : WH }, { k: "ep", l: "Epaisseur du trait", t: "num", d: zig ? 22 : 16 },
            { k: "contourEp", l: "Epaisseur du contour sombre (0 = aucun)", t: "num", d: 0 }, { k: "lueur", l: "Lueur douce (%, 0 = aucune)", t: "num", d: zig ? 0 : 100 },
            { k: "ondul", l: "Ondulation : puissance (px, 0 = aucune)", t: "num", d: 0, h: "A regler ici : a 0, l'ondulation n'est pas creee (plus leger pour ton PC)" }, { k: "ondulV", l: "Ondulation : vitesse (vagues par seconde)", t: "num", d: 1 },
            { k: "ondulW", l: "Ondulation : nombre de vagues sur la hauteur", t: "num", d: 2 },
            { k: "trace", l: "Duree du trace (images)", t: "num", d: 6 }, { k: "glisse", l: "Les videos arrivent en glissant", t: "check", d: !zig },
            { k: "inverse", l: "Inverser gauche / droite", t: "check", d: false }, { k: "bulles", l: "Bulles \"...\" au-dessus", t: "check", d: zig },
            { k: "duree", l: "Duree (s)", t: "num", d: o.dur + 2 }]);
        var D = Math.max(0.2, Q.duree), A = s[Q.inverse ? 1 : 0], B = s[Q.inverse ? 0 : 1], vids = [A, B];
        var sl = W * Q.incl / 100, top = [W / 2 + sl, -H * 0.05], bot = [W / 2 - sl, H * 1.05];
        var bolt = m10Bolt(top[0], top[1], bot[0], bot[1], Q.dents, W * Math.max(0, Q.amp) / 100, Q.style, 11), ov = 2, dense = m10Dense(bolt, Q.ondul > 0 ? 40 : 2), WV = Q.ondul > 0;
        var Mx = Math.max(W * 0.06, Math.max(0, Q.ondul) * u * 1.6), ldx = bot[0] - top[0], ldy = bot[1] - top[1], ll = Math.sqrt(ldx * ldx + ldy * ldy) || 1, NX = -ldy / ll, NY = ldx / ll;
        var minX = W, maxX = 0; for (i = 0; i < bolt.length; i++) { minX = Math.min(minX, bolt[i][0]); maxX = Math.max(maxX, bolt[i][0]); }
        var boxes = [[0, maxX + ov + 4 + Mx], [minX - ov - 4 - Mx, W]];
        // calque du trait + ses reglages (crees avant les masques, qui les lisent)
        var ln = v2Shape(c, zig ? "MK Split trait" : "MK Face-a-face eclair"), REF = LREF(ln);
        ctrl(ln, "color", "MK Couleur", Q.cTrait); ctrl(ln, "slider", "MK Epaisseur", Math.max(1, Q.ep) * u);
        ctrl(ln, "slider", "MK Contour", Math.max(0, Q.contourEp) * u); ctrl(ln, "slider", "MK Lueur %", Math.max(0, Q.lueur));
        if (WV) { ctrl(ln, "slider", "MK Ondulation", Math.max(0, Q.ondul) * u); ctrl(ln, "slider", "MK Ondulation vitesse", Q.ondulV); ctrl(ln, "slider", "MK Ondulation vagues", Q.ondulW); }
        var WAVE = 'var L=' + REF + ',a=Math.min(' + Math.round(Mx) + ',Math.max(0,L.effect("MK Ondulation")(1))),v=L.effect("MK Ondulation vitesse")(1),w=L.effect("MK Ondulation vagues")(1),P=' + jsonPts(dense) +
            ',o=[];for(var i=0;i<P.length;i++){var t=i/(P.length-1),d=a*Math.sin(2*Math.PI*(w*t-v*time));o.push([P[i][0]+' + NX.toFixed(5) + '*d,P[i][1]+' + NY.toFixed(5) + '*d]);}';
        var corners = [[[-W * 0.1, -H * 0.1], [-W * 0.1, H * 1.1]], [[W * 1.1, -H * 0.1], [W * 1.1, H * 1.1]]];
        for (k = 0; k < 2; k++) {
            var L = vids[k]; coverRect(c, L, boxes[k][0], 0, boxes[k][1] - boxes[k][0], H);
            var cc = corners[k], dxo = k ? -ov : ov;
            var mk = m10Mask(L, [cc[0]].concat(m10Shift(WV ? dense : bolt, dxo)).concat([cc[1]]), "MK Coupe " + (k ? "droite" : "gauche"));
            if (WV) try { mk.property("ADBE Mask Shape").expression = WAVE + 'var q=[' + jsonPts([cc[0]]).slice(1, -1) + '];for(var j=0;j<o.length;j++)q.push([o[j][0]+(' + dxo + '),o[j][1]]);q.push(' + jsonPts([cc[1]]).slice(1, -1) + ');for(var j=0;j<q.length;j++)q[j]=fromComp(q[j]);createPath(q,[],[],true)'; } catch (e) {}
            if (Q.glisse) { var p0 = m10Pos(L), q0 = [p0[0] + (k ? 1 : -1) * W * 0.6, p0[1]], PP = T(L).property("ADBE Position");
                if (PP.dimensionsSeparated) c7Keys(c, T(L).property("ADBE Position_0"), t0, [[0, q0[0]], [9, p0[0]]], "sk"); else c7Keys(c, PP, t0, [[0, q0], [9, p0]], "sk"); mb(c, L); }
        }
        var wavePath = function (g) { var pp = path(g, WV ? dense : bolt, false); if (WV) try { pp.property("ADBE Vector Shape").expression = WAVE + 'createPath(o,[],[],false)'; } catch (e) {} return pp; };
        var gt = grp(ln, "trait"); wavePath(gt); var st = stroke(gt, Q.cTrait, Q.ep * u, E("MK Couleur"), E("MK Epaisseur"));
        try { st.property("ADBE Vector Stroke Line Join").setValue(Q.style == 2 ? 2 : 1); st.property("ADBE Vector Stroke Line Cap").setValue(2); } catch (e) {}
        var gc = grp(ln, "contour"); wavePath(gc); var sc2 = stroke(gc, [0.05, 0.05, 0.07], Q.ep * u, null, 'var c=effect("MK Contour")(1); c>0 ? effect("MK Epaisseur")(1)+2*c : 0');
        try { sc2.property("ADBE Vector Stroke Line Join").setValue(1); } catch (e) {}
        GT(gc).property("ADBE Vector Group Opacity").expression = 'effect("MK Contour")(1)>0 ? 100 : 0';
        var tr = ln.property("ADBE Root Vectors Group").addProperty("ADBE Vector Filter - Trim"), dl = Q.glisse ? 7 : 0, tl = Math.max(1, Math.round(Q.trace));
        c7Keys(c, tr.property("ADBE Vector Trim End"), t0, [[dl, 0], [dl + tl, 100]], "doux");
        // lueur : copie du trait, plus large et floutee, sous le trait (plus propre qu'une lueur d'effet)
        var gl = v2Shape(c, (zig ? "MK Split" : "MK Face-a-face") + " lueur"), gg = grp(gl, "halo"); wavePath(gg);
        stroke(gg, Q.cTrait, Q.ep * u * 3, REF + '.effect("MK Couleur")(1)', REF + '.effect("MK Epaisseur")(1)*3');
        var tr2 = gl.property("ADBE Root Vectors Group").addProperty("ADBE Vector Filter - Trim"); c7Keys(c, tr2.property("ADBE Vector Trim End"), t0, [[dl, 0], [dl + tl, 100]], "doux");
        var gb = fx(gl, "ADBE Gaussian Blur 2"); setP(gb, "ADBE Gaussian Blur 2-0001", 24 * u); setP(gb, "ADBE Gaussian Blur 2-0003", 1);
        T(gl).property("ADBE Opacity").expression = 'Math.min(100,' + REF + '.effect("MK Lueur %")(1)*0.85)';
        timeRange(gl, c, t0, D); gl.moveToBeginning();
        timeRange(ln, c, t0, D); ln.moveToBeginning();
        if (Q.bulles) for (k = 0; k < 2; k++) {
            var bx = W * (k ? 0.75 : 0.25), b = v2ShapeAt(c, "MK Bulle points " + (k + 1), [bx, H * 0.14]);
            for (i = 0; i < 3; i++) {
                var gd = grp(b, "point " + (i + 1)); ellipse(gd, [24 * u, 24 * u], [(i - 1) * 40 * u, 0]); fill(gd, [0.45, 0.45, 0.48]);
                GT(gd).property("ADBE Vector Position").expression = '[0,-Math.max(0,Math.sin((time-inPoint)*7-' + i + '))*' + Math.round(10 * u) + ']';
            }
            var gq = grp(b, "bulle"); rect(gq, [170 * u, 84 * u], [0, 0], 42 * u); path(gq, [[-14 * u, 38 * u], [14 * u, 38 * u], [0, 64 * u]], true); stroke(gq, BK, 5 * u); fill(gq, WH);
            T(b).property("ADBE Scale").expression = POP(String(0.3 + k * 0.15)); timeRange(b, c, t0, D); b.moveToBeginning();
        }
        return ln;
    }
    function n8FaceOff(c, P, o) { return m10Split(c, P, o, "eclair"); }
    function n8Zigzag(c, P, o) { return m10Split(c, P, o, "zigzag"); }
    // 35 fond spirale : tourne pile sur le centre de la spirale (et non le centre de l'image), couleurs et vitesse reglables
    function n8Spiral(c, P, o) {
        var u = v2u(c), W = c.width, H = c.height, t0 = o.start, s = c6Lay(o);
        var Q = vcAsk("spirale", "Fond spirale", [{ k: "cRayons", l: "Couleur des rayons", t: "color", d: WH }, { k: "cFond", l: "Couleur du fond", t: "color", d: [0.95, 0.55, 0.65] },
            { k: "opa", l: "Opacite des rayons (%)", t: "num", d: 55 }, { k: "vit", l: "Vitesse (degres par seconde)", t: "num", d: 90 }, { k: "sens", l: "Sens", t: "select", o: ["Anti-horaire", "Horaire"], d: 0 },
            { k: "duree", l: "Duree (s)", t: "num", d: Math.max(o.dur + 3, c.duration - t0) }]);
        var D = Math.max(0.2, Q.duree); Q.cx = 52.34; Q.cy = 48.52; Q.rayon = 20.5;   // point de convergence des rayons mesure sur spirale.png (1005, 524 px)
        var bg = v2Solid(c, Q.cFond, "MK Spirale fond", t0, D); ctrl(bg, "color", "MK Couleur", Q.cFond);
        var fl = fx(bg, "ADBE Fill"); try { fl.property("ADBE Fill-0002").expression = E("MK Couleur"); } catch (e) {}
        var sp = numLayer(c, "01 Fonds", "spirale", "MK Spirale", t0, D, false); if (!sp) throw "Spirale introuvable : 2 - Bibliotheque\\Assets Numiss\\01 Fonds\\spirale.png";
        var r = sp.sourceRectAtTime(t0, false), tr = T(sp);
        try { while (tr.property("ADBE Scale").numKeys) tr.property("ADBE Scale").removeKey(1); } catch (e) {}
        var av = tr.property("ADBE Anchor Point").value; av[0] = r.left + r.width * Q.cx / 100; av[1] = r.top + r.height * Q.cy / 100; tr.property("ADBE Anchor Point").setValue(av);
        var rad = Math.max(1, r.width * Q.rayon / 100), k = Math.sqrt(W * W + H * H) / 2 * 1.08 / rad * 100;
        var sv = tr.property("ADBE Scale").value; sv[0] = k; sv[1] = k; tr.property("ADBE Scale").setValue(sv);
        if (tr.property("ADBE Position").dimensionsSeparated) { tr.property("ADBE Position_0").setValue(W / 2); tr.property("ADBE Position_1").setValue(H / 2); }
        else { var pv = tr.property("ADBE Position").value; pv[0] = W / 2; pv[1] = H / 2; tr.property("ADBE Position").setValue(pv); }
        ctrl(sp, "color", "MK Couleur rayons", Q.cRayons); ctrl(sp, "slider", "MK Vitesse", (Q.sens ? 1 : -1) * Math.abs(Q.vit));
        var f2 = fx(sp, "ADBE Fill"); try { f2.property("ADBE Fill-0002").expression = E("MK Couleur rayons"); } catch (e) {}
        tr.property("ADBE Rotate Z").expression = E("MK Vitesse") + '*(time-inPoint)';
        tr.property("ADBE Opacity").setValue(Math.max(0, Math.min(100, Q.opa)));
        var low = s.length ? v2Lowest(s) : null; if (low) { sp.moveAfter(low); bg.moveAfter(sp); } else { sp.moveToEnd(); bg.moveToEnd(); }
        return sp;
    }

    function m11C(id, title, specs, fn) {
        return function (c, P, o) {
            var f = [], i; for (i = 0; i < specs.length; i++) f.push({ k: "c" + i, l: specs[i][0], t: "color", d: specs[i][1][0] });
            var Q = vcAsk("couleurs_" + id, title, f, "Les couleurs de l'effet (les valeurs par defaut sont celles d'origine).");
            VC_COLMAP = {}; for (i = 0; i < specs.length; i++) for (var j = 0; j < specs[i][1].length; j++) VC_COLMAP[vcColKey(specs[i][1][j])] = Q["c" + i];
            try { return fn(c, P, o); } finally { VC_COLMAP = null; }
        };
    }
    // ---- REGISTRE : [cle, nom affiche, section (0 Jeux & manga, 1 Stream & reactions, 2 Recit & finitions, 3 Effets SK), fonction, aide, rangee]
    // v6.0 : familles du catalogue 7 regroupees en un bouton personnalisable (rangee -> nom du bouton)
    var V2_VARIANTS = { "Woggle :": "Woggle", "Basic :": "Apparition", "Pop in :": "Pop in", "Pop out :": "Pop out", "Squish :": "Squish", "Rotation :": "Rotation boucle",
        "Slide in :": "Slide in", "Slide out :": "Slide out", "In / Out :": "In / Out", "3D :": "3D in / out", "Debut :": "Debut d'element", "Divers :": "Divers MMVA",
        "Right / Wrong :": "Right / Wrong", "Swish :": "Swish", "Sous-titres :": "Sous-titre", "Shake texte :": "Shake texte", "Auto :": "Transition auto",
        "Smooth slide :": "Smooth slide", "Spin / zoom :": "Spin / zoom", "Whip :": "Whip", "Wipe lines :": "Wipe lines", "Cadres 90 % :": "Cadre 90 %",
        "Good :": "Good", "Bad :": "Bad", "Finzar video :": "Effet video Finzar", "Visuels :": "Visuel perso" };
    var V2_SECTIONS = ["Jeux & manga", "Stream & reactions", "Recit & finitions", "Effets SK (zooms, secousses)", "Pack Trash", "Transitions +", "Documentaire", "(retire)", "Apparitions", "Secousses & camera", "Textes animes", "Transitions & cadres", "Visuels, CTA & outils", "Effets Numiss", "Briques (effets decomposes)", "Effets motion"];
    var V2 = [
        ["hudcombat", "Interface de combat retro", 0, v2FightHud, "Fenetre : noms, image (PNG) de chaque combattant, texte de debut, police. Reglages : MK Vie J1 % et MK Vie J2 %."],
        ["challenger", "Arrivee d'un challenger", 0, v2Challenger, "Lignes : nom (blanc metal) / phrase doree (ex. Affronte les Maths)."],
        ["combo", "Compteur de combo", 0, v2Combo, "Fenetre : texte + nombre (1 a 9), entree 3D. Reglage : MK Combo."],
        ["victoire", "VICTOIRE", 0, v2Victoire, "Ligne 1 : le mot. Un anneau sonar, lueur douce."],
        ["emote_colere", "Colere", 0, function (c, P, o) { return v2Emote(c, P, o, "colere"); }, "Veine de colere a cote du calque selectionne.", "Emote :"],
        ["emote_sueur", "Sueur", 0, function (c, P, o) { return v2Emote(c, P, o, "sueur"); }, "Goutte de sueur.", "Emote :"],
        ["emote_etoiles", "Etoiles", 0, function (c, P, o) { return v2Emote(c, P, o, "etoiles"); }, "Etoiles qui scintillent.", "Emote :"],
        ["emote_rougir", "Rougir", 0, function (c, P, o) { return v2Emote(c, P, o, "rougir"); }, "Joues roses (deplace-les sur le visage).", "Emote :"],
        ["emote_exclamation", "!", 0, function (c, P, o) { return v2Emote(c, P, o, "exclamation"); }, "Point d'exclamation.", "Emote 2 :"],
        ["emote_question", "?", 0, function (c, P, o) { return v2Emote(c, P, o, "question"); }, "Point d'interrogation.", "Emote 2 :"],
        ["emote_choc", "Choc", 0, function (c, P, o) { return v2Emote(c, P, o, "choc"); }, "Traits de surprise qui jaillissent.", "Emote 2 :"],
        ["emote_degoute", "Degoute", 0, function (c, P, o) { return v2Emote(c, P, o, "degoute"); }, "Rayures de malaise qui descendent sur le visage, vagues de nausee.", "Emote 2 :"],
        ["emote_realise", "Je realise", 0, function (c, P, o) { return v2Emote(c, P, o, "realise"); }, "Traits au-dessus de la tete (style anime).", "Emote 2 :"],
        ["emote_agace", "Agace", 0, function (c, P, o) { return v2Emote(c, P, o, "agace"); }, "Gribouillis d'agacement (style anime).", "Emote 2 :"],
        ["emote_png", "Ton PNG", 0, v2EmotePng, "Choisis une ou plusieurs images (emotes trouvees sur internet) : meme pop que les emotes dessinees.", "Emote 2 :"],
        ["menace", "Menace (ゴゴゴ)", 0, function (c, P, o) { return v2Onomato(c, P, o, true); }, "Symboles menacants sur les cotes."],
        ["cases", "Bandes manga", 0, v2MangaPanels, "1 calque selectionne = 1 bande (rien de selectionne : 3 cadres SLOT). Style facon JJK : bandes inclinees teintees + pluie de traits, ou style simple."],
        ["parole", "Mise en avant de celui qui parle", 1, v2Speaker, "Selectionne la webcam : bordure verte style Discord. MK Parle (case animable) pour l'allumer / l'eteindre."],
        ["motpause", "Mot de transition", 1, v2WordCard, "Ligne 1 : le mot."],
        ["recap", "Recapitulatif de fin", 1, v2Recap, "Fenetre : autant d'objets que tu veux (image + nom), titre et phrase."],
        ["trajet_point", "Ajouter un point", 2, v2RoutePoint, "Pose un point (nom du lieu demande) : deplace-le sur la carte, puis ajoute le suivant.", "Trajet :"],
        ["trajet_fini", "Fini (tracer)", 2, v2RouteDone, "Trace le chemin pointille par tous les points, dans l'ordre, avec les epingles.", "Trajet :"],
        ["craie", "Texte a la craie", 2, v2Chalk, "Le texte s'ecrit puis un trait le souligne."],
        ["spoil", "Badge d'avertissement", 2, v2SpoilBadge, "Ligne 1 : RISQUE DE SPOIL..."],
        ["titrederriere", "Titre derriere le personnage", 2, v2TitleBehind, "Selectionne le perso : le titre (ligne 1) se place sous lui."],
        ["eclat", "Eclat d'etoile", 2, v2Glint, "Scintillement sur le calque selectionne."],
        ["code", "Pluie de code", 2, v2CodeRain, "2 videos de code au choix, ou caracteres generes (pre-compo). Opacite, vitesse, couleur."],
        ["papier", "Cadre de papier dechire", 2, v2TornPaper, "Calque sel. : seuls ses bords sont dechires. Sinon fine bordure dechiree sur toute l'image (look archive : case MK Archive N&B)."],
        ["vieilecran", "Vieil ecran qui s'allume", 2, v2OldScreen, "Ecran noir qui s'allume ; il s'eteint a la fin du calque MK Vieil ecran (deplace sa fin pour choisir le moment)."],
        ["carres", "Transition carres de pixels", 2, v2BlockTransition, "Centree sur la tete de lecture. Couleur 1."],
        ["fin", "Carte de fin lumineuse", 2, v2EndCard, "Lignes : ton nom / reseaux / credits musique."],
        ["sk_boom", "Boom (punch)", 3, function (c, P, o) { return v2SK(c, P, o, "boom"); }, "Punch d'entree : 80 % -> 103 % en 6 images -> 100 %. Calque selectionne, a la tete de lecture.", "SK :"],
        ["sk_pop", "Pop SK", 3, function (c, P, o) { return v2SK(c, P, o, "pop"); }, "30 % -> 101 % en 3 images -> 100 % : pop sec (textes, emojis).", "SK :"],
        ["sk_zoomsmooth", "Zoom smooth", 3, function (c, P, o) { return v2SK(c, P, o, "zoomsmooth"); }, "+10 % en 15 images : depart franc, arrivee tres freinee (comme l'original).", "SK :"],
        ["sk_dezoomsmooth", "Dezoom smooth", 3, function (c, P, o) { return v2SK(c, P, o, "dezoomsmooth"); }, "-10 % en 15 images (part de 110 %).", "SK :"],
        ["sk_paliers", "Zoom par paliers", 3, function (c, P, o) { return v2SK(c, P, o, "paliers"); }, "100 -> 105 -> 110 -> 115 %, un palier toutes les 15 images.", "SK :"],
        ["sk_zoomcontinu", "Zoom continu", 3, function (c, P, o) { return v2SK(c, P, o, "zoomcontinu"); }, "+3 % sur la Duree (min. 2 s), lineaire : pousse lente sous la voix.", "SK :"],
        ["sk_dezoomcontinu", "Dezoom continu", 3, function (c, P, o) { return v2SK(c, P, o, "dezoomcontinu"); }, "-3 % sur la Duree (min. 2 s).", "SK :"],
        ["sk_secousse", "Secousse amortie", 3, function (c, P, o) { return v2SK(c, P, o, "secousse"); }, "13 rebonds (rotation + decalage) qui s'eteignent en 19 images, 2,2 deg au depart.", "SK :"],
        ["sk_balance", "Balancement", 3, function (c, P, o) { return v2SK(c, P, o, "balance"); }, "Rotation 0 / +1 / -1 / +1 / 0 deg sur 2,4 s.", "SK :"],
        ["sk_flashexpo", "Flash d'exposition", 3, function (c, P, o) { return v2SK(c, P, o, "flashexpo"); }, "Exposition +3 -> 0 en 20 images (effet Exposition ajoute au calque).", "SK :"],
        ["sk_floue", "Apparition floue", 3, function (c, P, o) { return v2SK(c, P, o, "floue"); }, "Flou 10 -> 0 en 20 images.", "SK :"],
        ["sk_echo", "Echo d'impact", 3, function (c, P, o) { return v2SK(c, P, o, "echo"); }, "Copie a 50 % qui grossit et s'efface en 22 images (mode Addition).", "SK :"],
        ["tr_devantderriere", "Media devant / fond derriere", 4, function (c, P, o) { return c6Trash(c, P, o, "devantderriere"); }, "Media avec ombre devant, meme media floute et assombri derriere (calque sel.).", "Trash :"],
        ["tr_zoomcote", "Zoom cote", 4, function (c, P, o) { return c6Trash(c, P, o, "zoomcote"); }, "Pousse lente inclinee : 147 -> 156 %, -7 -> -9 deg sur 2,65 s (calque sel.).", "Trash :"],
        ["tr_zoomcoteinv", "Zoom cote inverse", 4, function (c, P, o) { return c6Trash(c, P, o, "zoomcoteinv"); }, "+7 -> +9 deg sur 5,8 s.", "Trash :"],
        ["tr_zoomfond", "Zoom sur fond", 4, function (c, P, o) { return c6Trash(c, P, o, "zoomfond"); }, "100 -> 123 %, 0 -> 5 deg sur 5,5 s, pour les images fixes.", "Trash :"],
        ["tr_chibicote", "Chibi entree gauche", 4, function (c, P, o) { return c6Trash(c, P, o, "chibicote"); }, "Glisse depuis la gauche en 5 images, arrivee freinee.", "Trash :"],
        ["tr_chibicoteinv", "Chibi entree droite", 4, function (c, P, o) { return c6Trash(c, P, o, "chibicoteinv"); }, "Glisse depuis la droite en 7 images.", "Trash :"],
        ["tr_chibipop", "Chibi pop", 4, function (c, P, o) { return c6Trash(c, P, o, "chibipop"); }, "1 % -> 100 % en 4 images.", "Trash :"],
        ["tr_chibicentre", "Chibi arrivee centre", 4, function (c, P, o) { return c6Trash(c, P, o, "chibicentre"); }, "40 % -> 100 % en 0,48 s.", "Trash :"],
        ["tr_chibidiag", "Chibi arrivee diagonale", 4, function (c, P, o) { return c6Trash(c, P, o, "chibidiag"); }, "Du coin haut droit en 0,25 s puis derive lente (104 %, -6 deg).", "Trash :"],
        ["tr_zoomclean", "Zoom media clean", 4, function (c, P, o) { return c6Trash(c, P, o, "zoomclean"); }, "1 % -> 110 % -> 100 % en 0,34 s, rotation -7 -> 0 deg.", "Trash :"],
        ["tr_fonduzoom", "Fondu d'arrivee zoome", 4, function (c, P, o) { return c6Trash(c, P, o, "fonduzoom"); }, "140 % -> 100 % et fondu en 0,33 s.", "Trash :"],
        ["tr_petitesecousse", "Petite secousse", 4, function (c, P, o) { return c6Trash(c, P, o, "petitesecousse"); }, "1 % de la hauteur, retour en 0,25 s : sur chaque punchline.", "Trash :"],
        ["tr_glowtexte", "Glow texte trash", 4, function (c, P, o) { return c6Trash(c, P, o, "glowtexte"); }, "Halo epais colore (Accent) derriere le texte sel.", "Trash :"],
        ["tr_ombretexte", "Ombre texte trash", 4, function (c, P, o) { return c6Trash(c, P, o, "ombretexte"); }, "Ombre dure decalee, sans flou.", "Trash :"],
        ["tr_fondvert", "Fond vert", 4, function (c, P, o) { return c6Trash(c, P, o, "fondvert"); }, "Keylight regle sur le vert + nettoyage des bords (calque sel.).", "Trash :"],
        ["tr_cadrecentre", "Recadrage centre", 4, function (c, P, o) { return c6Trash(c, P, o, "cadrecentre"); }, "Remplit la compo en gardant le centre.", "Trash :"],
        ["tr_cadrebas", "Recadrage bas", 4, function (c, P, o) { return c6Trash(c, P, o, "cadrebas"); }, "Remplit la compo en gardant le bas.", "Trash :"],
        ["tr_coinpin", "Coin deforme", 4, function (c, P, o) { return c6Trash(c, P, o, "coinpin"); }, "Coins deplacables, effet carte posee (Corner Pin).", "Trash :"],
        ["tr_eau", "Image sous l'eau", 4, function (c, P, o) { return c6Trash(c, P, o, "eau"); }, "Ondulation lente de toute l'image.", "Trash :"],
        ["tr_papier", "Papier noir", 4, function (c, P, o) { return c6Trash(c, P, o, "papier"); }, "Fond papier sombre texture, sous la selection.", "Trash :"],
        ["tr_fondrayures", "Fond rayures trash", 4, function (c, P, o) { o.arg = "rayures.png"; return c6Trash(c, P, o, "fondtrash"); }, "Image trash en motif qui defile (MK Vitesse, MK Direction).", "Fonds :"],
        ["tr_fonddents", "Fond dents de scie", 4, function (c, P, o) { o.arg = "dents-de-scie.png"; return c6Trash(c, P, o, "fondtrash"); }, "Image trash en motif qui defile (MK Vitesse, MK Direction).", "Fonds :"],
        ["tr_fonddollars", "Fond dollars", 4, function (c, P, o) { o.arg = "dollars jaune.png"; return c6Trash(c, P, o, "fondtrash"); }, "Image trash en motif qui defile (MK Vitesse, MK Direction).", "Fonds :"],
        ["tx_chromatique", "Distorsion chromatique", 5, function (c, P, o) { return c6Trans(c, P, o, "chromatique"); }, "Les couches RVB des 2 plans selectionnes s'ecartent puis se recollent sur la coupe. Tete de lecture sur la coupe ; duree = champ Transition.", "Transition :"],
        ["tx_flashdist", "Distorsion flash", 5, function (c, P, o) { return c6Trans(c, P, o, "flashdist"); }, "Flash + deformation sur la coupe. Tete de lecture sur la coupe ; duree = champ Transition.", "Transition :"],
        ["tx_bruit", "Bruit", 5, function (c, P, o) { return c6Trans(c, P, o, "bruit"); }, "L'image se dissout dans le grain. Tete de lecture sur la coupe ; duree = champ Transition.", "Transition :"],
        ["tx_pellicule", "Pellicule", 5, function (c, P, o) { return c6Trans(c, P, o, "pellicule"); }, "Defile verticalement comme une bobine. Tete de lecture sur la coupe ; duree = champ Transition.", "Transition :"],
        ["tx_verre", "Verre", 5, function (c, P, o) { return c6Trans(c, P, o, "verre"); }, "Refraction a travers un verre bombe. Tete de lecture sur la coupe ; duree = champ Transition.", "Transition :"],
        ["tx_oblique", "Oblique", 5, function (c, P, o) { return c6Trans(c, P, o, "oblique"); }, "L'image s'incline et part en biais. Tete de lecture sur la coupe ; duree = champ Transition.", "Transition :"],
        ["tx_decoupe", "Decoupe", 5, function (c, P, o) { return c6Trans(c, P, o, "decoupe"); }, "Haut vers la gauche, bas vers la droite. Tete de lecture sur la coupe ; duree = champ Transition.", "Transition :"],
        ["tx_etirement", "Etirement", 5, function (c, P, o) { return c6Trans(c, P, o, "etirement"); }, "L'image s'etire dans le sens du mouvement. Tete de lecture sur la coupe ; duree = champ Transition.", "Transition :"],
        ["tx_trippy", "Trippy", 5, function (c, P, o) { return c6Trans(c, P, o, "trippy"); }, "Miroir qui tourne + tourbillon. Tete de lecture sur la coupe ; duree = champ Transition.", "Transition :"],
        ["tx_glitchvideo", "Glitch video", 5, function (c, P, o) { return c6Trans(c, P, o, "glitchvideo"); }, "Une de tes transitions glitch (Assets trash) sur la coupe, mode Ecran. Tete de lecture sur la coupe ; duree = champ Transition.", "Transition :"],
        ["tx_encre", "Encre", 5, function (c, P, o) { return c6Trans(c, P, o, "encre"); }, "Ta transition INK HARD sur la coupe. Tete de lecture sur la coupe ; duree = champ Transition.", "Transition :"],
        ["doc_frise", "Frise chronologique", 6, function (c, P, o) { return c6Doc(c, P, o, "frise"); }, "Une ligne du Texte = un point (date, jeu...). La frise glisse d'un point a l'autre.", "Doc :"],
        ["doc_ordi", "Ecran d'ordinateur", 6, function (c, P, o) { return c6Doc(c, P, o, "ordi"); }, "La video selectionnee joue dans un ecran de bureau.", "Doc :"],
        ["doc_encadre", "Capture encadree N&B", 6, function (c, P, o) { return c6Doc(c, P, o, "encadre"); }, "Image couleur encadree, fond noir et blanc floute (calque sel.).", "Doc :"],
        ["doc_tweet", "Carte de post", 6, function (c, P, o) { return c6Doc(c, P, o, "tweet"); }, "Lignes : pseudo / @compte / texte.", "Doc :"],
        ["doc_citation", "Citation plein ecran", 6, function (c, P, o) { return c6Doc(c, P, o, "citation"); }, "Ligne 1 = citation (mot a mot), ligne 2 = auteur.", "Doc :"],
        ["doc_comparaison", "Comparaison 1 | 2", 6, function (c, P, o) { return c6Doc(c, P, o, "comparaison"); }, "2 calques sel. coupes en diagonale par un bord dechire.", "Doc :"],
        ["doc_silhouette", "Silhouette ?", 6, function (c, P, o) { return c6Doc(c, P, o, "silhouette"); }, "Perso sel. en silhouette + ?, revele apres la Duree avec un flash.", "Doc :"],
        ["doc_commentaire", "Commentaire qui se tape", 6, function (c, P, o) { return c6Doc(c, P, o, "commentaire"); }, "Ligne 1 = commentaire, tape lettre par lettre.", "Doc :"],
        ["doc_cartontitre", "Carton titre N&B", 6, function (c, P, o) { return c6Doc(c, P, o, "cartontitre"); }, "Image en N&B assombri + gros titre (ligne 1).", "Doc :"],
        // v6.4 : briques (effets Numiss decomposes)
        ["b_noir", "Ecran noir", 14, bNoir, "Ecran noir pendant la Duree, a la tete de lecture. (morceau de : Intro noir + flash)"],
        ["b_flash", "Flash blanc", 14, bFlash, "Flash blanc + exposition, centre sur la tete de lecture. (morceau de : Intro noir + flash)"],
        ["b_tape", "Texte qui se tape", 14, bTape, "Texte selectionne : s'ecrit lettre par lettre avec un curseur | qui clignote. (morceau de : Barre de recherche)"],
        ["b_curseur", "Curseur qui clique", 14, bCurseur, "Le curseur souris arrive sur le calque selectionne et clique. (morceau de : Barre de recherche)"],
        ["b_bascule", "Sortie qui bascule (3D)", 14, bBascule, "Le calque bascule en arriere a sa fin. (morceau de : Barre de recherche)"],
        ["b_neon", "Contour neon", 14, bNeon, "Texte selectionne : contour seul + double lueur. (morceau de : Titre neon + chargement)"],
        ["b_clignote", "Clignotement neon", 14, bClignote, "Le calque clignote en s'allumant (0,6 s). (morceau de : Titre neon + chargement)"],
        ["b_chargement", "Barre de chargement", 14, bChargement, "Barre seule (MK Chargement %, images cles). (morceau de : Titre neon + chargement)"],
        ["b_entree3d", "Entree 3D inclinee", 14, bEntree3D, "Le calque arrive incline en 3D et se redresse. (morceau de : Titre neon + chargement)"],
        ["b_claque", "Zoom qui claque", 14, bClaque, "160 -> 96 -> 100 % en 8 images. (morceau de : Titre qui claque)"],
        ["b_flouradial", "Flou radial qui retombe", 14, bFlouRadial, "Flou radial 90 -> 0 en 6 images. (morceau de : Titre qui claque)"],
        ["b_volet", "Volet blanc", 14, bVolet, "Volet blanc flou qui traverse, centre sur la tete de lecture. (morceau de : Titre qui claque)"],
        ["b_chaud", "Etalonnage chaud", 14, bChaud, "Calque d'effets : orange, contraste, lueur. (morceau de : Ambiance karaoke)"],
        ["b_flare", "Reflet de lumiere", 14, bFlare, "Lens flare qui traverse le haut de l'image. (morceau de : Ambiance karaoke)"],
        ["b_vignette", "Vignette", 14, bVignette, "Bords sombres (03 Elements PNG\\vignette.png). (morceau de : Ambiance karaoke)"],
        ["b_zoomlent", "Zoom lent", 14, bZoomLent, "Calque d'effets : 100 -> 105 % sur toute sa duree. (morceau de : Ambiance karaoke)"],
        ["b_rayons", "Rayons dores", 14, bRayons, "Rayons qui tournent, derriere la selection. (morceau de : Revelation de nom / VICTORY)"],
        ["b_paillettes", "Paillettes", 14, bPaillettes, "Paillettes dorees qui scintillent. (morceau de : Revelation de nom / VICTORY)"],
        ["b_nb", "Noir et blanc", 14, bNB, "Image selectionnee en noir et blanc. (morceau de : Image N&B + fond blanc)"],
        ["b_fondpop", "Fond blanc qui pop", 14, m11C("b_fondpop", "Fond blanc qui pop", [["Couleur du fond", [WH]], ["Couleur sombre", [BK]]], bFondPop), "Fond blanc arrondi qui pop derriere le calque selectionne. (morceau de : Image N&B + fond blanc)"],
        ["b_contour", "Contour blanc (sticker)", 14, bContour, "PNG detoure : contour blanc + ombre dure. (morceau de : Sticker / Fiche perso)"],
        ["b_saccade", "Image saccadee", 14, bSaccade, "Petite rotation a 8 images/s, facon decoupage. (morceau de : Sticker papier decoupe)"],
        ["b_onde", "Onde audio", 14, bOnde, "Onde rouge du son (calque son selectionne ou le 1er). (morceau de : Onde audio + citation)"],
        ["b_assombrir", "Assombrir", 14, bAssombrir, "Le calque selectionne s'assombrit (0 -> -45). (morceau de : Yeux rouges)"],
        ["b_yeux", "Yeux lumineux", 14, m11C("b_yeux", "Yeux lumineux", [["Couleur des yeux", [[1, 0.1, 0.08]]]], bYeux), "2 points rouges lumineux colles au perso (place-les sur ses yeux). (morceau de : Yeux rouges)"],
        ["b_lettres", "Lettres qui tombent", 14, bLettres, "Texte selectionne : les lettres tombent une a une. (morceau de : Fiche perso)"],
        ["b_ligne", "Ligne qui se trace", 14, m11C("b_ligne", "Ligne qui se trace", [["Couleur de la ligne", [WH]]], bLigne), "Ligne blanche sous le calque selectionne. (morceau de : Fiche perso)"],
        ["b_eclair", "Trait electrique", 14, m11C("b_eclair", "Trait electrique", [["Couleur du trait", [WH]]], bEclair), "Diagonale lumineuse qui tremble. (morceau de : Face-a-face eclair)"],
        ["b_bulle", "Bulle \"...\"", 14, m11C("b_bulle", "Bulle", [["Couleur de la bulle", [WH]], ["Couleur du contour", [BK]], ["Couleur des points", [[0.45, 0.45, 0.48]]]], bBulle), "Bulle de discussion avec 3 points qui sautent. (morceau de : Split zigzag + bulles)"],
        ["b_traitlum", "Trait de lumiere", 14, m11C("b_traitlum", "Trait de lumiere", [["Couleur du trait", [WH]]], bTraitLum), "Trait lumineux qui passe toutes les 3 s. (morceau de : Carte de fin logo)"],
        ["b_etoiles", "Etoiles qui poppent", 14, bEtoiles, "Ligne 1 = nombre d'etoiles (4 par defaut). (morceau de : Carte gacha)"],
        ["b_hachures", "Hachures qui balaient", 14, m11C("b_hachures", "Hachures", [["Couleur des hachures", [WH]]], bHachures), "Bande de hachures qui traverse (avant un bandeau). (morceau de : Bandeau nom (Kelyan))"],
        // v6.8 : catalogue 9 (motion)
        ["m9_trombi", "Trombinoscope dessine", 15, m9Trombi, "Fenetre : un dessin + un pseudo par membre ; les dessins tremblent (boiling)."],
        ["m9_capture", "Capture qui pop", 15, m9ScreenPop, "Calque selectionne (ou image choisie) qui pop par-dessus la video, petite note entre parentheses a cote."],
        ["m9_flash", "Image flash sur noir", 15, m9FlashImage, "Image reduite sur fond noir pendant quelques images, entre deux plans."],
        ["m9_tag", "Etiquette nom (Persona)", 15, m9Tag, "Nom + role dans un cartouche incline facon Persona ; il s'agrandit avec le texte (pave possible)."],
        ["m9_sms", "Conversation SMS", 15, m9SMS, "Texte : une ligne = un message ; > au debut = ton message (bulle bleue a droite)."],
        ["m9_nb", "Passage N&B dramatique", 15, m9DramaBW, "Noir et blanc contraste + zoom lent + grain, sur la reaction (calque de reglage)."],
        ["m9_mire", "Mire TV (coupure)", 15, m9TestCard, "Coupure TV : barres de couleur, neige ou ecran bleu VHS, texte, effet vieux televiseur et glitch."],
        ["m9_anecdote", "Carton ANECDOTE", 15, m9Anecdote, "Gros titre en 2 lignes, deux photos en coin, emoji en bas."],
        ["m9_cadre", "Plan reduit + legende", 15, m9FrameCaption, "Le plan selectionne se reduit dans un cadre fin, legende en capitales dessous, ? qui pop avant."],
        ["m9_insta", "Ecran de fin profil", 15, m9InstaEnd, "Profil anime (theme sombre ou clair) : entree en cascade, compteur d'abonnes, clic sur S'abonner, publications en bas (cases ou SLOT)."],
        // v6.3 : catalogue 8 (Numiss)
        ["n8_intro", "Intro ecran noir + flash", 13, n8Intro, "Ecran noir pendant la Duree, puis s'ouvre sur un flash (02 VFX\\flash.mp4 si present)."],
        ["n8_recherche", "Barre de recherche", 13, m11C("n8_recherche", "Barre de recherche", [["Couleur claire (barre, texte)", [WH]]], n8Search), "Ligne 1 = texte tape. Curseur = 03 Elements PNG\\curseur souris.png."],
        ["n8_neon", "Titre neon + chargement", 13, n8NeonTitle, "Ligne 1 = titre (contour lumineux), ligne 2 = sur-titre pixel. MK Chargement %."],
        ["n8_braises", "Braises", 13, n8Embers, "6 videos de braises au choix (ou particules) : opacite, vitesse et couleur reglables (MK Vitesse %, MK Opacite %).", "Ambiance :"],
        ["n8_karaoke", "Ambiance karaoke", 13, n8Karaoke, "Etalonnage orange, braises, reflet de lumiere, vignette (03 Elements PNG\\vignette.png), zoom lent.", "Ambiance :"],
        ["n8_nom", "Revelation de nom", 13, n8NameReveal, "Ligne 1 = nom. Rayons dores (01 Fonds\\rayons dores.png) + paillettes derriere le perso selectionne."],
        ["n8_nb", "Image N&B + fond blanc", 13, m11C("n8_nb", "Image N&B + fond", [["Couleur du fond", [WH]], ["Couleur sombre", [BK]]], n8ThoughtBW), "L'image selectionnee passe en noir et blanc, un fond blanc pop derriere."],
        ["n8_triple", "Triple ecran incline", 13, n8Triple, "Selectionne 3 calques (2 a 4) : les lignes coupent l'ecran, puis les plans glissent."],
        ["n8_jour", "Jour", 13, function (c, P, o) { return n8DayNight(c, P, o, "jour"); }, "Fond de jour (01 Fonds) sous la selection.", "Jour / nuit :"],
        ["n8_nuit", "Nuit", 13, function (c, P, o) { return n8DayNight(c, P, o, "nuit"); }, "Fond de nuit + lumiere de nuit sur l'image.", "Jour / nuit :"],
        ["n8_journuit", "Passage jour -> nuit", 13, function (c, P, o) { return n8DayNight(c, P, o, "trans"); }, "Le fond passe du jour a la nuit sur 1,5 s (images cles).", "Jour / nuit :"],
        ["n8_sticker", "Sticker papier decoupe", 13, n8Sticker, "PNG selectionne : contour blanc irregulier, ombre dure, image qui saute."],
        ["n8_onde", "Onde audio + citation", 13, n8AudioQuote, "Onde rouge du son (calque son selectionne ou le 1er), ligne 1 = citation."],
        ["n8_flash", "Flash chaud", 13, n8WarmFlash, "Sur la coupe (tete de lecture)."],
        ["n8_yeux", "Yeux rouges", 13, m11C("n8_yeux", "Yeux rouges", [["Couleur des yeux", [[1, 0.1, 0.08]]]], n8RedEyes), "Perso selectionne : il s'assombrit, 2 yeux rouges lumineux (deplace-les sur ses yeux)."],
        ["n8_projecteurs", "Projecteurs", 13, n8Spotlights, "3 faisceaux qui balaient, derriere les calques selectionnes. Avec tes plugins : lens flare a chaque source et light wrap sur le perso (sinon un message le signale)."],
        ["n8_choisis", "Choose your opponent", 13, n8Choose, "Ligne 1 = titre, lignes 2 et 3 = boutons. La main = 03 Elements PNG\\main wii.png."],
        ["n8_fenetre", "Fenetre de jeu", 13, m11C("n8_fenetre", "Fenetre de jeu", [["Couleur du cadre et du nom", [WH]], ["Couleur du contour", [BK]]], n8GameWindow), "Video selectionnee dans un cadre blanc arrondi."],
        ["n8_fiche", "Fiche perso", 13, n8CharSheet, "Image du perso selectionnee. Fenetre : nom, points sous la ligne, police, couleurs, bande sous le perso, fond."],
        ["n8_miniatures", "Mur de miniatures", 13, n8ThumbWall, "Fenetre : images et titres au choix."],
        ["n8_faceaface", "Face-a-face eclair", 13, n8FaceOff, "2 videos selectionnees (gauche puis droite) separees par un eclair BD reglable ; chaque video remplit sa moitie."],
        ["n8_logo", "Logo qui tombe", 13, n8LogoDrop, "Calque selectionne : tombe et rebondit."],
        ["n8_carte", "Carte du monde", 13, n8World, "Fenetre : pays, couleur, zoom, fond. Carte Natural Earth (04 Carte du monde)."],
        ["n8_spirale", "Fond spirale", 13, n8Spiral, "Spirale qui tourne sur son propre centre ; couleur des rayons, du fond et vitesse reglables (MK Couleur rayons, MK Vitesse)."],
        ["n8_carrousel", "Carrousel Select game", 13, n8Carousel, "Fenetre : images + titre ; MK Selection avance d'un ecran a l'autre."],
        ["n8_victoire", "VICTORY", 13, n8Victory, "Ligne 1 = mot, ligne 2 = points. Rayons dores + paillettes derriere le perso selectionne."],
        ["n8_info", "Bandeau info TV", 13, m11C("n8_info", "Bandeau info TV", [["Couleur rouge (DIRECT, ALERTE)", [[0.85, 0.05, 0.1], [1, 0.15, 0.15]]], ["Couleur des bandeaux clairs", [WH]], ["Couleur sombre", [[0.1, 0.1, 0.12], BK]]], n8NewsTicker), "Lignes : titre / texte qui defile / heure / chaine. Image selectionnee = vignette a droite."],
        ["n8_pub", "Fausse pub", 13, n8AdBurst, "Etoile qui pop (MK Couleur) : mets ton objet devant. Mention PUBLICITE."],
        ["n8_fin", "Carte de fin logo", 13, m11C("n8_fin", "Carte de fin logo", [["Couleur du titre", [[0.18, 0.32, 0.95]]], ["Couleur du fond", [[0.03, 0.05, 0.2], [0.05, 0.08, 0.3]]], ["Couleur claire", [WH]]], n8EndCard), "Lignes : nom / role 1 / role 2 / reseau / mail / musique. Logos Pr / Ae de ta bibliotheque."],
        ["n8_bandeau", "Bandeau nom (Kelyan)", 13, n8NameBars, "Ligne 1 = nom, ligne 2 = sous-titre. Hachures puis 2 barres en biais."],
        ["n8_chibi", "Chibi sur le gameplay", 13, n8ChibiCorner, "Chibi selectionne : grand, en bas a droite, se balance."],
        ["n8_expressions", "Bibliotheque d'expressions", 13, n8Faces, "Fenetre : tes visages (vide possible). MK Expression = visage affiche."],
        ["n8_lance", "Objet lance", 13, n8Throw, "Objet selectionne (place a l'arrivee) : arrive en arc en tournant."],
        ["n8_panneau", "Panneau qui prend vie", 13, n8ExitSign, "1er calque = panneau (sinon panneau sortie de secours), 2e = bonhomme. Ligne 1 = sous-titre."],
        ["n8_titrechiffre", "Gros titre chiffre", 13, n8BigTitle, "Ligne 1 jaune, ligne 2 rouge, sur le ciel (01 Fonds\\jour.png)."],
        ["n8_lettres", "Titre lettre par lettre", 13, n8LetterPop, "Ligne 1 = mot, ligne 2 = n° de la lettre en couleur. Derriere le perso selectionne."],
        ["n8_gacha", "Carte gacha", 13, n8Gacha, "Perso selectionne. Ligne 1 = nom, ligne 2 = nombre d'etoiles."],
        ["n8_japonais", "Sous-titre", 13, n8JapSub, "Ligne 1 = texte. Blanc contour noir (MK Couleur / MK Contour pour le passer en rouge). Police japonaise si le texte est en japonais."],
        ["n8_neonschema", "Schema neon + fleches", 13, n8NeonDiagram, "Lignes : mot du haut / bas gauche / bas droite."],
        ["n8_glitch", "Titre glitch", 13, n8GlitchTitle, "Ligne 1 = titre : tranches qui se recalent + separation RVB."],
        // v5.9 : catalogue 7 (tes presets perso P24-P53)
        ["ap_woggle_pop", "Pop", 8, function (c, P, o) { return c7Apply(c, o, "woggle_pop"); }, "Calque sel., tete de lecture au debut. 1 -> 110 -> 90 -> 100 % en 16 images, avec etirement.", "Woggle :"],
        ["ap_woggle_gring", "Gring", 8, function (c, P, o) { return c7Apply(c, o, "woggle_gring"); }, "Calque sel., tete de lecture au debut. Pop + oblique +/-5 deg.", "Woggle :"],
        ["ap_woggle_compression", "Compression", 8, function (c, P, o) { return c7Apply(c, o, "woggle_compression"); }, "Calque sel., tete de lecture au debut. Ecrase puis rebondit (16 images).", "Woggle :"],
        ["ap_woggle_etirement", "Etirement", 8, function (c, P, o) { return c7Apply(c, o, "woggle_etirement"); }, "Calque sel., tete de lecture au debut. S'etire en hauteur puis rebondit.", "Woggle :"],
        ["ap_woggle_rotate", "Rotate", 8, function (c, P, o) { return c7Apply(c, o, "woggle_rotate"); }, "Calque sel., tete de lecture au debut. Arrive en tournant (-90 deg), petit rebond.", "Woggle :"],
        ["ap_woggle_zoom", "Zoom wobble", 8, function (c, P, o) { return c7Apply(c, o, "woggle_zoom"); }, "Calque sel., tete de lecture au debut. 115 -> 95 -> 102 -> 100 %.", "Woggle :"],
        ["ap_woggle_haut", "Haut", 8, function (c, P, o) { return c7Apply(c, o, "woggle_haut"); }, "Calque sel., tete de lecture au debut. Tombe du haut avec rebond.", "Woggle :"],
        ["ap_woggle_bas", "Bas", 8, function (c, P, o) { return c7Apply(c, o, "woggle_bas"); }, "Calque sel., tete de lecture au debut. Monte du bas avec rebond.", "Woggle :"],
        ["ap_choc", "Choc", 8, function (c, P, o) { return c7Apply(c, o, "choc"); }, "Calque sel., tete de lecture au debut. 110 -> 95 -> 100 % (6 images).", "Basic :"],
        ["ap_chocopop", "ChocoPop", 8, function (c, P, o) { return c7Apply(c, o, "chocopop"); }, "Calque sel., tete de lecture au debut. 200 -> 97 -> 100 % en 11 images.", "Basic :"],
        ["ap_b_gring", "Gring", 8, function (c, P, o) { return c7Apply(c, o, "b_gring"); }, "Calque sel., tete de lecture au debut. Oscillation +/-6 deg (9 images).", "Basic :"],
        ["ap_b_pop", "Pop", 8, function (c, P, o) { return c7Apply(c, o, "b_pop"); }, "Calque sel., tete de lecture au debut. 0 -> 108 -> 100 %.", "Basic :"],
        ["ap_b_rotation", "Rotation", 8, function (c, P, o) { return c7Apply(c, o, "b_rotation"); }, "Calque sel., tete de lecture au debut. Arrive en tournant (-180 deg) depuis 0 %.", "Basic :"],
        ["ap_b_stretch", "Stretch", 8, function (c, P, o) { return c7Apply(c, o, "b_stretch"); }, "Calque sel., tete de lecture au debut. Etire 160/60 % puis revient.", "Basic :"],
        ["ap_b_tremble", "Tremblement", 8, function (c, P, o) { return c7Apply(c, o, "b_tremble"); }, "Calque sel., tete de lecture au debut. 6 images de tremblement horizontal.", "Basic :"],
        ["ap_popin110", "110", 8, function (c, P, o) { return c7Apply(c, o, "popin110"); }, "Calque sel., tete de lecture au debut. 110 -> 100 % (2 images).", "Pop in :"],
        ["ap_popin0", "0", 8, function (c, P, o) { return c7Apply(c, o, "popin0"); }, "Calque sel., tete de lecture au debut. 0 -> 100 % (5 images).", "Pop in :"],
        ["ap_popin80", "80", 8, function (c, P, o) { return c7Apply(c, o, "popin80"); }, "Calque sel., tete de lecture au debut. 80 -> 100 % (2 images).", "Pop in :"],
        ["ap_popout10", "10", 8, function (c, P, o) { return c7Apply(c, o, "popout10"); }, "Calque sel., tete de lecture au debut. 100 -> 10 % + fondu (6 images) : sortie.", "Pop out :"],
        ["ap_popout80", "80", 8, function (c, P, o) { return c7Apply(c, o, "popout80"); }, "Calque sel., tete de lecture au debut. 100 -> 80 % + fondu (4 images) : sortie.", "Pop out :"],
        ["ap_squish_h", "Hauteur", 8, function (c, P, o) { return c7Apply(c, o, "squish_h"); }, "Calque sel., tete de lecture au debut. Tahaa : 150/40 -> 50/184 -> 110/50 -> 75/115 -> 100 % (24 images).", "Squish :"],
        ["ap_squish_hr", "Hauteur rapide", 8, function (c, P, o) { return c7Apply(c, o, "squish_hr"); }, "Calque sel., tete de lecture au debut. Meme chose en 12 images.", "Squish :"],
        ["ap_squish_l", "Largeur", 8, function (c, P, o) { return c7Apply(c, o, "squish_l"); }, "Calque sel., tete de lecture au debut. Version largeur (24 images).", "Squish :"],
        ["ap_squish_lr", "Largeur rapide", 8, function (c, P, o) { return c7Apply(c, o, "squish_lr"); }, "Calque sel., tete de lecture au debut. Version largeur en 12 images.", "Squish :"],
        ["ap_arrivee", "Arrivee", 8, function (c, P, o) { return c7Apply(c, o, "arrivee"); }, "Calque sel., tete de lecture au debut. Hauteur 0 -> 100 % en 23 images, pousse depuis le bas (ancre mise en bas).", "Squish :"],
        ["ap_rot_g_lent", "G lent", 8, function (c, P, o) { return c7Apply(c, o, "rot_g_lent"); }, "Calque sel., tete de lecture au debut. Balancement de 3 deg en boucle (lent 160, normal 106, rapide 60 images par cycle).", "Rotation :"],
        ["ap_rot_g", "Gauche", 8, function (c, P, o) { return c7Apply(c, o, "rot_g"); }, "Calque sel., tete de lecture au debut. Balancement de 3 deg en boucle (lent 160, normal 106, rapide 60 images par cycle).", "Rotation :"],
        ["ap_rot_g_rapide", "G rapide", 8, function (c, P, o) { return c7Apply(c, o, "rot_g_rapide"); }, "Calque sel., tete de lecture au debut. Balancement de 3 deg en boucle (lent 160, normal 106, rapide 60 images par cycle).", "Rotation :"],
        ["ap_rot_d_lent", "D lent", 8, function (c, P, o) { return c7Apply(c, o, "rot_d_lent"); }, "Calque sel., tete de lecture au debut. Balancement de 3 deg en boucle (lent 160, normal 106, rapide 60 images par cycle).", "Rotation :"],
        ["ap_rot_d", "Droite", 8, function (c, P, o) { return c7Apply(c, o, "rot_d"); }, "Calque sel., tete de lecture au debut. Balancement de 3 deg en boucle (lent 160, normal 106, rapide 60 images par cycle).", "Rotation :"],
        ["ap_rot_d_rapide", "D rapide", 8, function (c, P, o) { return c7Apply(c, o, "rot_d_rapide"); }, "Calque sel., tete de lecture au debut. Balancement de 3 deg en boucle (lent 160, normal 106, rapide 60 images par cycle).", "Rotation :"],
        ["ap_sl_in_b", "Bas", 8, function (c, P, o) { return c7Apply(c, o, "sl_in_b"); }, "Calque sel., tete de lecture au debut. Finzar : entre depuis le bord en 10 images, arrivee freinee, flou de mouvement.", "Slide in :"],
        ["ap_sl_in_h", "Haut", 8, function (c, P, o) { return c7Apply(c, o, "sl_in_h"); }, "Calque sel., tete de lecture au debut. Finzar : entre depuis le bord en 10 images, arrivee freinee, flou de mouvement.", "Slide in :"],
        ["ap_sl_in_g", "Gauche", 8, function (c, P, o) { return c7Apply(c, o, "sl_in_g"); }, "Calque sel., tete de lecture au debut. Finzar : entre depuis le bord en 10 images, arrivee freinee, flou de mouvement.", "Slide in :"],
        ["ap_sl_in_d", "Droite", 8, function (c, P, o) { return c7Apply(c, o, "sl_in_d"); }, "Calque sel., tete de lecture au debut. Finzar : entre depuis le bord en 10 images, arrivee freinee, flou de mouvement.", "Slide in :"],
        ["ap_sl_in_z", "Zoom", 8, function (c, P, o) { return c7Apply(c, o, "sl_in_z"); }, "Calque sel., tete de lecture au debut. Finzar : entre depuis le bord en 10 images, arrivee freinee, flou de mouvement.", "Slide in :"],
        ["ap_sl_out_b", "Bas", 8, function (c, P, o) { return c7Apply(c, o, "sl_out_b"); }, "Calque sel., tete de lecture au debut. Finzar : sort par le bord en 10 images (depart freine).", "Slide out :"],
        ["ap_sl_out_h", "Haut", 8, function (c, P, o) { return c7Apply(c, o, "sl_out_h"); }, "Calque sel., tete de lecture au debut. Finzar : sort par le bord en 10 images (depart freine).", "Slide out :"],
        ["ap_sl_out_g", "Gauche", 8, function (c, P, o) { return c7Apply(c, o, "sl_out_g"); }, "Calque sel., tete de lecture au debut. Finzar : sort par le bord en 10 images (depart freine).", "Slide out :"],
        ["ap_sl_out_d", "Droite", 8, function (c, P, o) { return c7Apply(c, o, "sl_out_d"); }, "Calque sel., tete de lecture au debut. Finzar : sort par le bord en 10 images (depart freine).", "Slide out :"],
        ["ap_sl_out_z", "Zoom", 8, function (c, P, o) { return c7Apply(c, o, "sl_out_z"); }, "Calque sel., tete de lecture au debut. Finzar : sort par le bord en 10 images (depart freine).", "Slide out :"],
        ["ap_io_in_d", "In droite", 8, function (c, P, o) { return c7Apply(c, o, "io_in_d"); }, "Calque sel., tete de lecture au debut. kdo : 30 % de la largeur + fondu, 13 images.", "In / Out :"],
        ["ap_io_in_g", "In gauche", 8, function (c, P, o) { return c7Apply(c, o, "io_in_g"); }, "Calque sel., tete de lecture au debut. kdo : 30 % de la largeur + fondu, 13 images.", "In / Out :"],
        ["ap_io_in_h", "In haut", 8, function (c, P, o) { return c7Apply(c, o, "io_in_h"); }, "Calque sel., tete de lecture au debut. kdo : 30 % de la largeur + fondu, 13 images.", "In / Out :"],
        ["ap_io_out_d", "Out droite", 8, function (c, P, o) { return c7Apply(c, o, "io_out_d"); }, "Calque sel., tete de lecture au debut. kdo : 30 % de la largeur + fondu, 13 images.", "In / Out :"],
        ["ap_io_out_g", "Out gauche", 8, function (c, P, o) { return c7Apply(c, o, "io_out_g"); }, "Calque sel., tete de lecture au debut. kdo : 30 % de la largeur + fondu, 13 images.", "In / Out :"],
        ["ap_io_out_h", "Out haut", 8, function (c, P, o) { return c7Apply(c, o, "io_out_h"); }, "Calque sel., tete de lecture au debut. kdo : 30 % de la largeur + fondu, 13 images.", "In / Out :"],
        ["ap_d3_in_g", "In G", 8, function (c, P, o) { return c7Apply(c, o, "d3_in_g"); }, "Calque sel., tete de lecture au debut. Bascule 3D de 90 deg en 15 images (le calque passe en 3D).", "3D :"],
        ["ap_d3_in_d", "In D", 8, function (c, P, o) { return c7Apply(c, o, "d3_in_d"); }, "Calque sel., tete de lecture au debut. Bascule 3D de 90 deg en 15 images (le calque passe en 3D).", "3D :"],
        ["ap_d3_in_h", "In H", 8, function (c, P, o) { return c7Apply(c, o, "d3_in_h"); }, "Calque sel., tete de lecture au debut. Bascule 3D de 90 deg en 15 images (le calque passe en 3D).", "3D :"],
        ["ap_d3_in_b", "In B", 8, function (c, P, o) { return c7Apply(c, o, "d3_in_b"); }, "Calque sel., tete de lecture au debut. Bascule 3D de 90 deg en 15 images (le calque passe en 3D).", "3D :"],
        ["ap_d3_out_g", "Out G", 8, function (c, P, o) { return c7Apply(c, o, "d3_out_g"); }, "Calque sel., tete de lecture au debut. Bascule 3D de 90 deg en 15 images (le calque passe en 3D).", "3D :"],
        ["ap_d3_out_d", "Out D", 8, function (c, P, o) { return c7Apply(c, o, "d3_out_d"); }, "Calque sel., tete de lecture au debut. Bascule 3D de 90 deg en 15 images (le calque passe en 3D).", "3D :"],
        ["ap_d3_out_h", "Out H", 8, function (c, P, o) { return c7Apply(c, o, "d3_out_h"); }, "Calque sel., tete de lecture au debut. Bascule 3D de 90 deg en 15 images (le calque passe en 3D).", "3D :"],
        ["ap_d3_out_b", "Out B", 8, function (c, P, o) { return c7Apply(c, o, "d3_out_b"); }, "Calque sel., tete de lecture au debut. Bascule 3D de 90 deg en 15 images (le calque passe en 3D).", "3D :"],
        ["ap_deb_dezoom", "Dezoom", 8, function (c, P, o) { return c7Apply(c, o, "deb_dezoom"); }, "Calque sel., tete de lecture au debut. MMVA : 115 -> 100 % en 12 images.", "Debut :"],
        ["ap_deb_dezoomshake", "Dezoom shake", 8, function (c, P, o) { return c7Apply(c, o, "deb_dezoomshake"); }, "Calque sel., tete de lecture au debut. MMVA : Dezoom + petite secousse de rotation.", "Debut :"],
        ["ap_deb_zoomshake", "Zoom 110 shake", 8, function (c, P, o) { return c7Apply(c, o, "deb_zoomshake"); }, "Calque sel., tete de lecture au debut. MMVA : 100 -> 110 % + secousse (8 images).", "Debut :"],
        ["ap_deb_goofy", "Zoom goofy", 8, function (c, P, o) { return c7Apply(c, o, "deb_goofy"); }, "Calque sel., tete de lecture au debut. MMVA : 130 / 90 / 120 % qui tangue.", "Debut :"],
        ["ap_deb_rotation", "Zoom rotation", 8, function (c, P, o) { return c7Apply(c, o, "deb_rotation"); }, "Calque sel., tete de lecture au debut. MMVA : 130 -> 100 %, -10 -> 0 deg.", "Debut :"],
        ["ap_mm_etire", "Etire goofy", 8, function (c, P, o) { return c7Apply(c, o, "mm_etire"); }, "Calque sel., tete de lecture au debut. MMVA : Largeur 100 -> 200 % en 67 images (lineaire).", "Divers :"],
        ["ap_mm_fadeup", "Fade up", 8, function (c, P, o) { return c7Apply(c, o, "mm_fadeup"); }, "Calque sel., tete de lecture au debut. MMVA : Monte de 3 % + fondu (12 images).", "Divers :"],
        ["ap_mm_rebond", "Rebond", 8, function (c, P, o) { return c7Apply(c, o, "mm_rebond"); }, "Calque sel., tete de lecture au debut. MMVA : Tombe et rebondit 3 fois (22 images).", "Divers :"],
        ["ap_mm_tourniquet", "Tourniquet 3D", 8, function (c, P, o) { return c7Apply(c, o, "mm_tourniquet"); }, "Calque sel., tete de lecture au debut. MMVA : Un tour complet en 3D (30 images).", "Divers :"],
        ["ap_right", "Right", 8, function (c, P, o) { return c7RightWrong(c, o, true); }, "Calque sel., tete de lecture au debut. Flash vert qui clignote 3 fois + petit pop (22 images).", "Right / Wrong :"],
        ["ap_wrong", "Wrong", 8, function (c, P, o) { return c7RightWrong(c, o, false); }, "Calque sel., tete de lecture au debut. Flash rouge qui clignote 3 fois + secousse (22 images).", "Right / Wrong :"],
        ["se_secousse", "Secousse camera...", 9, c7Shake36, "Ouvre une fenetre : 20 types (impacts 1-5, normal / tele / grand-angle x 3 forces, vehicule, seisme, zoom), intensite, duree. Sur les calques sel. ou un calque d'effets.", "Fenetres :"],
        ["se_finzar", "Coin Finzar...", 9, c7Finzar, "Tous les effets Finzar dans une fenetre : shakes (standard, rotation, wobble, flash meme) x force x zoom 110-150 %, slides, effets video.", "Fenetres :"],
        ["se_shakeblur", "Shake blur", 9, function (c, P, o) { return c7ShakeBlur(c, o); }, "Calque sel., tete de lecture au debut. Flou directionnel 25 -> 0, zoom 103 -> 100 %, flash d'exposition, en 20 images.", "Shake :"],
        ["se_zone", "Zoom sur zone", 9, c7ZoneZoom, "Calque sel., tete de lecture au debut. Deplace le point MK Zone dans la compo : le zoom (MK Zoom zone %, 160 %) se fait autour de ce point sur la Duree.", "Shake :"],
        ["se_swish1", "01", 9, function (c, P, o) { return c7Apply(c, o, "swish1"); }, "Calque sel., tete de lecture au debut. Allers-retours rapides de position (15 images).", "Swish :"],
        ["se_swish2", "02", 9, function (c, P, o) { return c7Apply(c, o, "swish2"); }, "Calque sel., tete de lecture au debut. Allers-retours rapides de position (15 images).", "Swish :"],
        ["se_swish3", "03", 9, function (c, P, o) { return c7Apply(c, o, "swish3"); }, "Calque sel., tete de lecture au debut. Allers-retours rapides de position (15 images).", "Swish :"],
        ["se_swish4", "04", 9, function (c, P, o) { return c7Apply(c, o, "swish4"); }, "Calque sel., tete de lecture au debut. Allers-retours rapides de position (15 images).", "Swish :"],
        ["se_swish5", "05", 9, function (c, P, o) { return c7Apply(c, o, "swish5"); }, "Calque sel., tete de lecture au debut. Allers-retours rapides de position (15 images).", "Swish :"],
        ["te_st_compression", "Compression", 10, function (c, P, o) { return c7Apply(c, o, "st_compression"); }, "Calque de TEXTE sel. (sinon rien). MMVA : Ecrase puis s'etire (7 images).", "Sous-titres :"],
        ["te_st_pop", "Pop", 10, function (c, P, o) { return c7Apply(c, o, "st_pop"); }, "Calque de TEXTE sel. (sinon rien). MMVA : 70 -> 110 -> 100 % en 5 images.", "Sous-titres :"],
        ["te_st_pop2", "Pop 2", 10, function (c, P, o) { return c7Apply(c, o, "st_pop2"); }, "Calque de TEXTE sel. (sinon rien). MMVA : 0 -> 115 -> 100 %.", "Sous-titres :"],
        ["te_st_rotate", "Rotate", 10, function (c, P, o) { return c7Apply(c, o, "st_rotate"); }, "Calque de TEXTE sel. (sinon rien). MMVA : Oblique -55 -> 0 deg.", "Sous-titres :"],
        ["te_st_slide", "Slide", 10, function (c, P, o) { return c7Apply(c, o, "st_slide"); }, "Calque de TEXTE sel. (sinon rien). MMVA : Glisse de 5 % + fondu.", "Sous-titres :"],
        ["te_st_stretch", "Stretch", 10, function (c, P, o) { return c7Apply(c, o, "st_stretch"); }, "Calque de TEXTE sel. (sinon rien). MMVA : Largeur 150 -> 90 -> 100 %.", "Sous-titres :"],
        ["te_shake_doux", "Doux", 10, function (c, P, o) { return c7TextShake(c, o, "doux"); }, "Texte sel. : tremble doucement sur toute sa duree. Reglage MK Force shake.", "Shake texte :"],
        ["te_shake_heavy", "Heavy", 10, function (c, P, o) { return c7TextShake(c, o, "heavy"); }, "Texte sel. : secousse forte + rotation sur toute sa duree. Reglage MK Force shake.", "Shake texte :"],
        ["te_shake_pulse", "Pulsation", 10, function (c, P, o) { return c7TextShake(c, o, "pulse"); }, "Texte sel. : pulse 2 fois par seconde sur toute sa duree. Reglage MK Force shake.", "Shake texte :"],
        ["te_shake_epi", "Epileptique", 10, function (c, P, o) { return c7TextShake(c, o, "epi"); }, "Texte sel. : luminosite qui clignote + saccades sur toute sa duree. Reglage MK Force shake.", "Shake texte :"],
        ["te_shake_rot", "Rotation", 10, function (c, P, o) { return c7TextShake(c, o, "rot"); }, "Texte sel. : oscille de 6 deg sur toute sa duree. Reglage MK Force shake.", "Shake texte :"],
        ["te_shake_zoom", "Zoom", 10, function (c, P, o) { return c7TextShake(c, o, "zoom"); }, "Texte sel. : zoom saccade sur toute sa duree. Reglage MK Force shake.", "Shake texte :"],
        ["te_loann", "Pop Loann", 10, function (c, P, o) { return c7LoannPop(c, o); }, "Texte sel. : les lettres poppent une par une avec un rebond.", "Texte :"],
        ["te_digits", "Chiffres qui defilent", 10, function (c, P, o) { return c7Digits(c, o); }, "Texte sel. : chaque chiffre tourne au hasard puis se fige (gauche -> droite) sur la Duree. Reglage MK Duree defilement.", "Chiffres :"],
        ["te_countdown", "Compte a rebours...", 10, c7Countdown, "Ouvre une fenetre : duree, format (10 / 0:10 / 00:10 / 00:00:10 / centiemes), et ce qui se passe a la fin.", "Chiffres :"],
        ["tf_auto_d", "Droite", 11, function (c, P, o) { return c7Trans(c, P, o, "auto_d"); }, "Tete de lecture sur la coupe ; duree = champ Transition. Pinguins : Glisse vers la droite.", "Auto :"],
        ["tf_auto_d_rapide", "Droite rapide", 11, function (c, P, o) { return c7Trans(c, P, o, "auto_d_rapide"); }, "Tete de lecture sur la coupe ; duree = champ Transition. Pinguins : Glisse vers la droite, plus court.", "Auto :"],
        ["tf_auto_zoom", "Zoom", 11, function (c, P, o) { return c7Trans(c, P, o, "auto_zoom"); }, "Tete de lecture sur la coupe ; duree = champ Transition. Pinguins : Zoom avant a travers la coupe.", "Auto :"],
        ["tf_auto_loupe", "Loupe", 11, function (c, P, o) { return c7Trans(c, P, o, "auto_loupe"); }, "Tete de lecture sur la coupe ; duree = champ Transition. Pinguins : Zoom + effet loupe (renflement).", "Auto :"],
        ["tf_auto_pelld", "Pellicule droite", 11, function (c, P, o) { return c7Trans(c, P, o, "auto_pelld"); }, "Tete de lecture sur la coupe ; duree = champ Transition. Pinguins : Defile horizontalement comme une bobine.", "Auto :"],
        ["tf_auto_pellh", "Pellicule haut", 11, function (c, P, o) { return c7Trans(c, P, o, "auto_pellh"); }, "Tete de lecture sur la coupe ; duree = champ Transition. Pinguins : Defile vers le haut.", "Auto :"],
        ["tf_slide_g", "G", 11, function (c, P, o) { return c7Trans(c, P, o, "slide_g"); }, "Tete de lecture sur la coupe ; duree = champ Transition. Smooth slide (8 directions), image miroir + flou de mouvement.", "Smooth slide :"],
        ["tf_slide_d", "D", 11, function (c, P, o) { return c7Trans(c, P, o, "slide_d"); }, "Tete de lecture sur la coupe ; duree = champ Transition. Smooth slide (8 directions), image miroir + flou de mouvement.", "Smooth slide :"],
        ["tf_slide_h", "H", 11, function (c, P, o) { return c7Trans(c, P, o, "slide_h"); }, "Tete de lecture sur la coupe ; duree = champ Transition. Smooth slide (8 directions), image miroir + flou de mouvement.", "Smooth slide :"],
        ["tf_slide_b", "B", 11, function (c, P, o) { return c7Trans(c, P, o, "slide_b"); }, "Tete de lecture sur la coupe ; duree = champ Transition. Smooth slide (8 directions), image miroir + flou de mouvement.", "Smooth slide :"],
        ["tf_slide_hg", "HG", 11, function (c, P, o) { return c7Trans(c, P, o, "slide_hg"); }, "Tete de lecture sur la coupe ; duree = champ Transition. Smooth slide (8 directions), image miroir + flou de mouvement.", "Smooth slide :"],
        ["tf_slide_hd", "HD", 11, function (c, P, o) { return c7Trans(c, P, o, "slide_hd"); }, "Tete de lecture sur la coupe ; duree = champ Transition. Smooth slide (8 directions), image miroir + flou de mouvement.", "Smooth slide :"],
        ["tf_slide_bg", "BG", 11, function (c, P, o) { return c7Trans(c, P, o, "slide_bg"); }, "Tete de lecture sur la coupe ; duree = champ Transition. Smooth slide (8 directions), image miroir + flou de mouvement.", "Smooth slide :"],
        ["tf_slide_bd", "BD", 11, function (c, P, o) { return c7Trans(c, P, o, "slide_bd"); }, "Tete de lecture sur la coupe ; duree = champ Transition. Smooth slide (8 directions), image miroir + flou de mouvement.", "Smooth slide :"],
        ["tf_spin_g", "Spin G", 11, function (c, P, o) { return c7Trans(c, P, o, "spin_g"); }, "Tete de lecture sur la coupe ; duree = champ Transition. Smooth spin / zoom (kdo, Finzar).", "Spin / zoom :"],
        ["tf_spin_d", "Spin D", 11, function (c, P, o) { return c7Trans(c, P, o, "spin_d"); }, "Tete de lecture sur la coupe ; duree = champ Transition. Smooth spin / zoom (kdo, Finzar).", "Spin / zoom :"],
        ["tf_zoom_in", "Zoom in", 11, function (c, P, o) { return c7Trans(c, P, o, "zoom_in"); }, "Tete de lecture sur la coupe ; duree = champ Transition. Smooth spin / zoom (kdo, Finzar).", "Spin / zoom :"],
        ["tf_zoom_out", "Zoom out", 11, function (c, P, o) { return c7Trans(c, P, o, "zoom_out"); }, "Tete de lecture sur la coupe ; duree = champ Transition. Smooth spin / zoom (kdo, Finzar).", "Spin / zoom :"],
        ["tf_whip_g", "G", 11, function (c, P, o) { return c7Trans(c, P, o, "whip_g"); }, "Tete de lecture sur la coupe ; duree = champ Transition. Whip : slide tres rapide, flou 360 deg.", "Whip :"],
        ["tf_whip_d", "D", 11, function (c, P, o) { return c7Trans(c, P, o, "whip_d"); }, "Tete de lecture sur la coupe ; duree = champ Transition. Whip : slide tres rapide, flou 360 deg.", "Whip :"],
        ["tf_whip_h", "H", 11, function (c, P, o) { return c7Trans(c, P, o, "whip_h"); }, "Tete de lecture sur la coupe ; duree = champ Transition. Whip : slide tres rapide, flou 360 deg.", "Whip :"],
        ["tf_whip_b", "B", 11, function (c, P, o) { return c7Trans(c, P, o, "whip_b"); }, "Tete de lecture sur la coupe ; duree = champ Transition. Whip : slide tres rapide, flou 360 deg.", "Whip :"],
        ["tf_wipe1", "01", 11, function (c, P, o) { return c7Wipe(c, P, o, 1); }, "Traits qui se tracent puis s'effacent (Accent / blanc). 05 = balayage plein ecran.", "Wipe lines :"],
        ["tf_wipe2", "02", 11, function (c, P, o) { return c7Wipe(c, P, o, 2); }, "Traits qui se tracent puis s'effacent (Accent / blanc). 05 = balayage plein ecran.", "Wipe lines :"],
        ["tf_wipe3", "03", 11, function (c, P, o) { return c7Wipe(c, P, o, 3); }, "Traits qui se tracent puis s'effacent (Accent / blanc). 05 = balayage plein ecran.", "Wipe lines :"],
        ["tf_wipe4", "04", 11, function (c, P, o) { return c7Wipe(c, P, o, 4); }, "Traits qui se tracent puis s'effacent (Accent / blanc). 05 = balayage plein ecran.", "Wipe lines :"],
        ["tf_wipe5", "05", 11, function (c, P, o) { return c7Wipe(c, P, o, 5); }, "Traits qui se tracent puis s'effacent (Accent / blanc). 05 = balayage plein ecran.", "Wipe lines :"],
        ["tf_cadre_basflou", "Bas flou", 11, function (c, P, o) { return c7Cadre(c, P, o, "basflou"); }, "Video sel. (format Shorts 9:16) : media a 90 % plus haut, fond flou.", "Cadres 90 % :"],
        ["tf_cadre_haut169", "Haut 16:9", 11, function (c, P, o) { return c7Cadre(c, P, o, "haut169"); }, "Video sel. (format Shorts 9:16) : media 16:9 en haut, coins arrondis, fond flou.", "Cadres 90 % :"],
        ["tf_cadre_haut43", "Haut 4:3", 11, function (c, P, o) { return c7Cadre(c, P, o, "haut43"); }, "Video sel. (format Shorts 9:16) : media recadre en 4:3 en haut, fond flou.", "Cadres 90 % :"],
        ["vi_good1", "01", 12, function (c, P, o) { return c7GoodBad(c, P, o, true, 1); }, "Validation animee style 1, a la position du calque sel. (01 rond, 02 badge, 03 tampon, 04 signe seul, 05 bord d'ecran).", "Good :"],
        ["vi_good2", "02", 12, function (c, P, o) { return c7GoodBad(c, P, o, true, 2); }, "Validation animee style 2, a la position du calque sel. (01 rond, 02 badge, 03 tampon, 04 signe seul, 05 bord d'ecran).", "Good :"],
        ["vi_good3", "03", 12, function (c, P, o) { return c7GoodBad(c, P, o, true, 3); }, "Validation animee style 3, a la position du calque sel. (01 rond, 02 badge, 03 tampon, 04 signe seul, 05 bord d'ecran).", "Good :"],
        ["vi_good4", "04", 12, function (c, P, o) { return c7GoodBad(c, P, o, true, 4); }, "Validation animee style 4, a la position du calque sel. (01 rond, 02 badge, 03 tampon, 04 signe seul, 05 bord d'ecran).", "Good :"],
        ["vi_good5", "05", 12, function (c, P, o) { return c7GoodBad(c, P, o, true, 5); }, "Validation animee style 5, a la position du calque sel. (01 rond, 02 badge, 03 tampon, 04 signe seul, 05 bord d'ecran).", "Good :"],
        ["vi_bad1", "01", 12, function (c, P, o) { return c7GoodBad(c, P, o, false, 1); }, "Erreur animee style 1 (01 rond, 02 badge, 03 tampon, 04 signe seul, 05 bord d'ecran).", "Bad :"],
        ["vi_bad2", "02", 12, function (c, P, o) { return c7GoodBad(c, P, o, false, 2); }, "Erreur animee style 2 (01 rond, 02 badge, 03 tampon, 04 signe seul, 05 bord d'ecran).", "Bad :"],
        ["vi_bad3", "03", 12, function (c, P, o) { return c7GoodBad(c, P, o, false, 3); }, "Erreur animee style 3 (01 rond, 02 badge, 03 tampon, 04 signe seul, 05 bord d'ecran).", "Bad :"],
        ["vi_bad4", "04", 12, function (c, P, o) { return c7GoodBad(c, P, o, false, 4); }, "Erreur animee style 4 (01 rond, 02 badge, 03 tampon, 04 signe seul, 05 bord d'ecran).", "Bad :"],
        ["vi_bad5", "05", 12, function (c, P, o) { return c7GoodBad(c, P, o, false, 5); }, "Erreur animee style 5 (01 rond, 02 badge, 03 tampon, 04 signe seul, 05 bord d'ecran).", "Bad :"],
        ["vi_cta", "Carte CTA...", 12, c7CTA, "Ouvre une fenetre : ta photo, nom, abonnes, texte du bouton, cloche + curseur qui clique.", "CTA :"],
        ["vi_rainbow", "Rainbow", 12, function (c, P, o) { return c7Visuel(c, P, o, "rainbow"); }, "Calque sel. : couleurs qui tournent (effets video Finzar).", "Finzar video :"],
        ["vi_cadre", "Cadre blanc", 12, function (c, P, o) { return c7Visuel(c, P, o, "cadre"); }, "Calque sel. : contour blanc qui suit le calque (effets video Finzar).", "Finzar video :"],
        ["vi_rond", "Recadrage rond", 12, function (c, P, o) { return c7Visuel(c, P, o, "rond"); }, "Calque sel. : decoupe ronde (effets video Finzar).", "Finzar video :"],
        ["vi_pixel", "Pixelise", 12, function (c, P, o) { return c7Visuel(c, P, o, "pixel"); }, "Calque sel. : mosaique (effets video Finzar).", "Finzar video :"],
        ["vi_deform", "Deformation", 12, function (c, P, o) { return c7Visuel(c, P, o, "deform"); }, "Calque sel. : ondulation animee (effets video Finzar).", "Finzar video :"],
        ["vi_rouge", "Effet rouge", 12, function (c, P, o) { return c7Visuel(c, P, o, "rouge"); }, "Calque sel. : teinte rouge contrastee.", "Visuels :"],
        ["vi_lumiere", "Lumiere 100", 12, function (c, P, o) { return c7Visuel(c, P, o, "lumiere"); }, "Calque sel. : luminosite +100 -> 0 en 12 images.", "Visuels :"],
        ["vi_ombre", "Ombre d'affichage", 12, function (c, P, o) { return c7Visuel(c, P, o, "ombre"); }, "Calque sel. : grande ombre portee douce.", "Visuels :"],
        ["vi_omori", "Turbulence Omori", 12, function (c, P, o) { return c7Visuel(c, P, o, "omori"); }, "Calque sel. : image qui ondule par saccades.", "Visuels :"],
        ["vi_shine", "Shine", 12, function (c, P, o) { return c7Visuel(c, P, o, "shine"); }, "Calque sel. : reflet qui passe.", "Visuels :"],
        ["te_ch_flicker", "Flicker texte", 10, c8Flicker, "Texte sel. : copie en contour dessous + lettres qui clignotent en ordre aleatoire (Creators Home).", "Creators Home :"],
        ["te_ch_counter", "Compteur 0 -> N", 10, c8Counter, "Compte de 0 jusqu'au nombre de la ligne 1 (sinon 1000) sur la Duree, arrondi, arrivee freinee. Texte sel. ou nouveau.", "Creators Home :"],
        ["te_ch_rise", "Texte qui monte (cadre)", 10, c8Rise, "Texte sel. : monte de 250 px dans un cadre masque, en 12 images (depart franc, arrivee tres freinee).", "Creators Home :"],
        ["te_ch_slide", "Texte glisse", 10, c8Slide, "Texte sel. : les lettres glissent de 150 px une par une (decalage -100 -> 100, rampe, lissage bas 100 %).", "Creators Home :"],
        ["te_ch_highlight", "Surligneur", 10, m11C("te_ch_highlight", "Surligneur", [["Couleur du surligneur", [[1, 0.86, 0.1]]]], c8Highlight), "Texte sel. : rectangle jaune 55 % qui se deroule sous le texte en 10 images.", "Creators Home :"],
        ["vi_ch_echo", "Fantome (echo)", 12, c8Echo, "Calque sel. qui bouge : effet Echo, 3 echos, attenuation 0,3, intervalle -0,02 s.", "Creators Home :"],
        ["vi_ch_focus", "Mettre en valeur", 12, c8Focus, "Calque sel. : tout autour s'assombrit (exposition -2,5, masque inverse adouci 60) en 12 images.", "Creators Home :"]
    ];

    if (HEADLESS) {
        var HOST_FILE = ""; try { HOST_FILE = File($.fileName).fsName; } catch (e) {}   // chemin du script (pour img/thumbs)
        var jq = function (s) {
            return '"' + String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\r\n|\r|\n/g, "\\n").replace(/\t/g, "\\t") + '"';
        };
        var json = function (v) {
            if (v === null || v === undefined) return "null";
            if (typeof v == "number" || typeof v == "boolean") return String(v);
            if (typeof v == "string") return jq(v);
            var i, out = [];
            if (v instanceof Array) { for (i = 0; i < v.length; i++) out.push(json(v[i])); return "[" + out.join(",") + "]"; }
            for (i in v) if (v.hasOwnProperty(i)) out.push(jq(i) + ":" + json(v[i]));
            return "{" + out.join(",") + "}";
        };
        var compH = function () {
            var c = app.project.activeItem;
            if (!(c && c instanceof CompItem)) throw "Ouvre d'abord une composition (clique dans sa timeline).";
            return c;
        };
        var selH = function (c) {
            var s = c.selectedLayers;
            if (!s.length) throw "Selectionne au moins un calque dans la timeline.";
            return s;
        };
        var eachH = function (fn) { var c = compH(), s = selH(c); for (var i = 0; i < s.length; i++) fn(c, s[i]); };
        var spOf = function (line, sp) {
            var m = String(line).match(/^\s*([^:]{1,24}?)\s*:\s*(.+)$/);
            if (m) {
                var k = trim(m[1]);
                if (/^[1-4]$/.test(k)) return { sp: parseInt(k, 10) - 1, txt: m[2] };
                for (var i = 0; i < sp.length; i++) if (trim(sp[i].name).toLowerCase() == k.toLowerCase()) return { sp: i, txt: m[2] };
            }
            return { sp: 0, txt: line };
        };
        var subO = function (p, start, dur, sp) {
            var y = parseFloat(p.ypct);
            return { style: p.style, anim: p.anim, col: p.speakers[sp].col, keyCol: p.acc, keys: parseKeys(p.keys || ""),
                start: start, dur: dur, ypct: isNaN(y) ? 0 : y, wps: p.wps > 0 ? p.wps : 5 };
        };
        var PALp = function (p) { return { c1: p.c1, c2: p.c2, acc: p.acc }; };
        var libList = function () {
            ensureLib();
            var pe = libFiles("Persos"), te = libFiles("Terrains"), a = [], b = [], i;
            for (i = 0; i < pe.length; i++) a.push(libLabel(pe[i], "Persos"));
            for (i = 0; i < te.length; i++) b.push(baseName(te[i]));
            return { ok: true, root: libRoot().fsName, persos: a, terrains: b, terrainNames: TERRAIN_NAMES };
        };
        // v8.1 : 2 calques image selectionnes (dans l'ordre de selection) remplacent les persos de la bibliotheque ; les originaux sont masques
        var selPair = function (c, p) {
            var s = c.selectedLayers, fs = [], ls = [], i;
            for (i = 0; i < s.length && fs.length < 2; i++) { try { var f = s[i].source && s[i].source.mainSource && s[i].source.mainSource.file; if (f && f.exists) { fs.push(f); ls.push(s[i]); } } catch (e) {} }
            if (fs.length < 2) { if (s.length) throw "Selectionne 2 images dans la timeline (la 1re = a gauche / avant, la 2e = a droite / apres)."; return monO(p); }
            for (i = 0; i < ls.length; i++) try { ls[i].enabled = false; } catch (e) {}
            return { fileA: fs[0], fileB: fs[1], terrain: TERRAIN_NAMES[p.ter || 0] || "", terrainFile: null, nameA: trim(p.na || "") || String(ls[0].name).replace(/\.[^.]+$/, ""), nameB: trim(p.nb || "") || String(ls[1].name).replace(/\.[^.]+$/, ""),
                pixel: !!p.pixel, dialog: !!p.dialog, flip: !!p.flip, group: !!p.group, encounter: true, dur: p.dur + 5 };
        };
        var monO = function (p) {
            var pe = libFiles("Persos"), te = libFiles("Terrains");
            if (!pe.length) throw "Ta bibliotheque est vide : mets des PNG detoures dans " + libRoot().fsName + "\\Persos puis clique Actualiser.";
            var ti = p.ter || 0;
            return {
                fileA: pe[Math.min(p.pa || 0, pe.length - 1)], fileB: pe[Math.min(p.pb || 0, pe.length - 1)],
                terrain: ti < TERRAIN_NAMES.length ? TERRAIN_NAMES[ti] : "", terrainFile: ti >= TERRAIN_NAMES.length ? te[ti - TERRAIN_NAMES.length] : null,
                nameA: trim(p.na || "") || "A", nameB: trim(p.nb || "") || "B",
                pixel: !!p.pixel, dialog: !!p.dialog, flip: !!p.flip, group: !!p.group, encounter: true, dur: p.dur + 5
            };
        };
        var L1 = function (p) { return lines(p.text || ""); };
        var pkO = function (p) {
            var K = pkLoad(), ti = p.pkter || 0, auto = 0, i;
            for (i = 0; i < K.ter.length; i++) if (/tall_grass_B2W2/i.test(K.ter[i])) { auto = i; break; }
            var pl = pkPlatNames();
            return { opp: p.pko, ply: p.pkj, ter: ti > 0 ? ti - 1 : auto, plat: p.pkplat > 0 ? pl[p.pkplat - 1] : "",
                anim: !!p.pkanim, shinyOpp: !!p.pkshO, shinyPly: !!p.pkshJ, hpOpp: (p.pkhp >= 0 ? p.pkhp : 30), lvlOpp: p.pklvO || 50, lvlPly: p.pklvJ || 50,
                transition: !!p.pktr, dialog: p.pkdlgmode ? p.pkdlgmode != "aucun" : !!p.pkdlg, dlgLines: p.pkdlgmode == "texte" ? [p.pkb1 || "", p.pkb2 || ""] : null,
                group: !!p.pkgrp, dur: p.dur + 5, nameOpp: p.pknO || "", namePly: p.pknJ || "", anim2: true,
                tiers: !!p.pktiers, sexOpp: p.pksexO || 0, sexPly: p.pksexJ || 0, hpPly: (p.pkhpJ >= 0 ? p.pkhpJ : 100), hpMaxPly: p.pkhm || 100, entree: p.pkent || "Pop",
                dlgStyle: (p.pkdlgsty && p.pkdlgsty != "Auto") ? p.pkdlgsty : undefined, sizeOpp: p.pksizO || 160, sizePly: p.pksizJ || 160 };
        };
        var A = {
            // 1 fonds
            fond: function (p) { var c = compH(); if (p.type == "Damier etoiles") v2Halftone(c, PALp(p), { L: L1(p), sel: v2Arr(c.selectedLayers), dur: p.dur, start: c.time }); else bgPattern(c, p.type, p.c1, p.c2); },
            // 2 sous-titres
            soustitres: function (p) {
                var c = compH(), L = L1(p);
                if (!L.length) throw "Ecris le texte : une ligne = un sous-titre.";
                for (var i = 0; i < L.length; i++) { var s = spOf(L[i], p.speakers); subtitle(c, s.txt, subO(p, c.time + i * p.dur, p.dur, s.sp)); }
            },
            srt: function (p) {
                var c = compH(), f = File.openDialog("Choisis un fichier de sous-titres .srt");
                if (!f) return;
                f.encoding = "UTF-8"; f.open("r"); var str = f.read(); f.close();
                var list = parseSRT(str);
                if (!list.length) throw "Aucun sous-titre trouve dans ce fichier.";
                for (var i = 0; i < list.length; i++) { var s = spOf(list[i].t, p.speakers); subtitle(c, s.txt, subO(p, list[i].a, Math.max(0.2, list[i].b - list[i].a), s.sp)); }
                return json({ ok: true, msg: list.length + " sous-titres crees" });
            },
            // 3 titres
            chapitre: function (p) { var c = compH(), L = L1(p); chapterLabel(c, L[0] || "EXEMPLE", L[1] || "", p.acc, c.time, p.dur + 1.5); },
            titre: function (p) { var c = compH(), L = L1(p); bigTitle(c, L[0] || "EXEMPLE", L[1] || "", p.acc, c.time, p.dur + 1.5); },
            impact: function (p) { var c = compH(), L = L1(p); impactWord(c, L[0] || "EXEMPLE", p.acc, c.time, p.dur); },
            carte: function (p) { var c = compH(), L = L1(p); callout(c, L[0] || "EXEMPLE", L[1] || "exemple", p.acc, c.time, p.dur + 1.5); },
            musique: function (p) { var c = compH(), L = L1(p); musicCredit(c, L[0] || "exemple", p.acc, c.time, p.dur + 3); },
            filigrane: function (p) { var c = compH(), L = L1(p); watermark(c, L[0] || "EXEMPLE"); },
            // 4 cadres
            fenetre: function (p) { eachH(function (c, L) { frameWindow(c, L, p.wtitle || "cam.exe", p.c1); }); },
            cartecadre: function (p) { eachH(function (c, L) { frameCard(c, L, p.acc); }); },
            sticker: function (p) { eachH(function (c, L) { frameSticker(c, L, WH); }); },
            // 5 animations
            pop: function (p) { eachH(function (c, L) { animPop(L); }); },
            glisse: function (p) { eachH(function (c, L) { animSlide(L, p.dir); }); },
            flotte: function (p) { eachH(function (c, L) { animFloat(L); }); },
            secousse: function (p) { eachH(function (c, L) { animShake(c, L, 0.5); }); },
            punch: function (p) { eachH(function (c, L) { animPunch(c, L, 1.25); }); },
            kenburns: function (p) { eachH(function (c, L) { animKenBurns(L); }); },
            // 6 transitions
            whip: function (p) { trWhip(compH(), p.tdir, p.tdur); },
            volet: function (p) { trWipe(compH(), p.tdir, p.c1, p.c2, Math.max(0.4, p.tdur)); },
            flash: function (p) { trFlash(compH(), p.acc, p.tdur, p.flashkind || "Blanc"); },
            glitch: function (p) { trGlitch(compH(), p.tdur); },
            pixel: function (p) { trPixel(compH(), Math.max(0.3, p.tdur)); },
            // 7 looks
            look: function (p) { look(compH(), p.kind, p.acc, p.dur); },
            // 8 layouts
            split: function (p) { var c = compH(); layoutSplit(c, selH(c), p.acc); },
            grille: function (p) { var c = compH(); if (p.gridstyle == "appel") v2CallGrid(c, PALp(p), { L: L1(p), sel: v2Arr(c.selectedLayers), dur: p.dur, start: c.time }); else layoutGrid(c, selH(c), p.acc); },
            pip: function (p) { eachH(function (c, L) { layoutPip(c, L, p.corner || "Haut droite", p.acc); }); },
            cine: function (p) { letterbox(compH()); },
            blurfill: function (p) { eachH(function (c, L) { blurFill(c, L); }); },
            remplir: function (p) { eachH(function (c, L) { fitLayer(c, L, "fill"); }); },
            largeur: function (p) { eachH(function (c, L) { fitLayer(c, L, "width"); }); },
            // 10 effets +
            lignes: function (p) {
                var c = compH(), Q = vcAsk("lignes", "Lignes de vitesse", [{ k: "style", l: "Style", t: "select", o: ["Generees (reglables)", "Image anime 1", "Image anime 2", "Image anime 3"], d: 0 }, { k: "col", l: "Couleur", t: "color", d: WH }],
                    "Images anime : 2 - Bibliotheque\\Assets Numiss\\04 Emotes anime (lignes.png, lignes 2.png, lignes 3.png).");
                if (Q.style > 0) {
                    var L = numLayer(c, "04 Emotes anime", ["lignes", "lignes 2", "lignes 3"][Q.style - 1], "MK Lignes de vitesse (anime)", c.time, p.dur);
                    if (L) {
                        var fl = fx(L, "ADBE Fill"), fc = c6P(fl, /^(color|couleur)$/i, c4(Q.col));
                        T(L).property("ADBE Scale").expression = 'posterizeTime(12); seedRandom(5,false); mul(value,random(1,1.04))';
                        T(L).property("ADBE Rotate Z").expression = 'posterizeTime(12); seedRandom(7,false); random(-0.8,0.8)';
                        T(L).property("ADBE Opacity").expression = 'var a=Math.min(1,(time-inPoint)/0.1,(outPoint-time)/0.1); value*Math.max(0,a)';
                        return;
                    }
                }
                speedLines(c, Q.col, c.time, p.dur);
            },
            cercle: function (p) { var c = compH(); circleMark(c, p.acc, c.time, p.dur + 1); },
            fleche: function (p) { var c = compH(); if (p.arrowstyle == "etiquette") v2ArrowLabel(c, PALp(p), { L: L1(p), sel: v2Arr(c.selectedLayers), dur: p.dur, start: c.time }); else arrowMark(c, p.acc, c.time, p.dur + 1); },
            censurepixel: function (p) { var c = compH(); censorShape(c, "pixel", c.time, p.dur); },
            censureflou: function (p) { var c = compH(); censorShape(c, "flou", c.time, p.dur); },
            censurenoir: function (p) { var c = compH(); censorShape(c, "noir", c.time, p.dur); },
            projecteur: function (p) { var c = compH(); spotlight(c, c.time, p.dur + 1); },
            arret: function (p) { var L = L1(p); eachH(function (c, Ly) { freezeFrame(c, Ly, L[0] || "", p.acc, p.dur, !!p.shift); }); },
            progression: function (p) { progressBar(compH(), p.acc); },
            confettis: function (p) {
                var c = compH(), Q = vcAsk("confettis", "Confettis", [
                    { k: "src", l: "Rendu", t: "select", o: ["Video 1 : confettis dores qui tombent", "Video 2 : rafales dorees", "Generes (couleurs du style)"], d: 0 },
                    { k: "op", l: "Opacite (%)", t: "num", d: 100 }, { k: "sp", l: "Vitesse (%)", t: "num", d: 100 },
                    { k: "tint", l: "Changer la couleur", t: "check", d: false }, { k: "col", l: "Couleur", t: "color", d: [1, 0.8, 0.3] }]);
                if (Q.src < 2 && vcVfx(c, ["confettis", "confettis 2"], Q.src, "MK Confettis", c.time, p.dur + 1, Q)) return;
                burst(c, PALp(p), c.time, p.dur + 1, "confettis");
            },
            etincelles: function (p) {
                var c = compH(), Q = vcAsk("etincelles", "Etincelles", [
                    { k: "src", l: "Rendu", t: "select", o: ["Video 1 : gerbe qui explose (sur la selection)", "Video 2 : etincelles qui flottent (plein ecran)", "Generees (couleurs du style)"], d: 0 },
                    { k: "op", l: "Opacite (%)", t: "num", d: 100 }, { k: "sp", l: "Vitesse (%)", t: "num", d: 100 },
                    { k: "tint", l: "Changer la couleur", t: "check", d: false }, { k: "col", l: "Couleur", t: "color", d: [1, 0.6, 0.2] }],
                    "Videos : 2 - Bibliotheque\\Assets Numiss\\02 VFX (videos) (etincelles.mp4, etincelles 2.mp4).");
                if (Q.src < 2) {
                    Q.once = Q.src == 0;
                    var v = vcVfx(c, ["etincelles", "etincelles 2"], Q.src, "MK Etincelles", c.time, Math.max(p.dur, Q.src == 0 ? 2.5 : 1), Q);
                    if (v) { if (Q.src == 0) { var sp = selPos(c); T(v).property("ADBE Position").setValue([sp[0], sp[1]]); } return; }
                }
                burst(c, PALp(p), c.time, p.dur, "etincelles");
            },
            neon: function (p) { eachH(function (c, L) { neonGlow(c, L, p.acc); }); },
            // 11 chat & rpg
            chat: function (p) {
                var c = compH(), L = L1(p), it = [];
                for (var i = 0; i < L.length; i++) {
                    var m = L[i].match(/^\s*([^:]{1,25}?)\s*:\s*(.+)$/), u = m ? trim(m[1]) : "viewer", col = null;
                    for (var k = 0; k < p.speakers.length; k++) if (trim(p.speakers[k].name).toLowerCase() == u.toLowerCase()) col = p.speakers[k].col;
                    it.push({ user: u, msg: m ? m[2] : L[i], col: col || nameColor(u) });
                }
                if (!it.length) throw "Ecris les messages dans Texte : une ligne = un message, ex.  Niro: GG !";
                chatStack(c, it, { start: c.time, interval: p.chatgap > 0 ? p.chatgap : 0.9, hold: Math.max(2, p.dur + 1), bg: [0.09, 0.08, 0.12],
                    badge: !!p.badge, bubble: !!p.bubble, wrap: Math.round(p.chatwrap > 0 ? p.chatwrap : 32), pos: [c.width * 0.03, c.height * 0.9] });
            },
            rencontre: function (p) { rpgEncounter(compH(), p.c1, Math.max(0.8, p.dur * 0.8)); },
            silhouette: function (p) { eachH(function (c, L) { silhouetteReveal(c, L, p.acc, p.dur, trim(p.rpgname || "")); }); },
            dialogue: function (p) {
                var c = compH(), L = L1(p);
                if (!L.length) throw "Ecris le dialogue dans Texte.";
                rpgDialog(c, L, PALp(p), c.time, Math.max(1, p.dur + 1), p.dlgstyle || "Clair");
            },
            pv: function (p) {
                var c = compH();
                hpBar(c, trim(p.rpgname || "") || "???", PALp(p), c.time, p.dur + 2.5, { side: p.pvside || "adversaire", from: 100, to: (p.pvto >= 0 ? p.pvto : 30), lvl: p.pvlvl || 50, tiers: !!p.pvtiers, sex: p.pvsex || 0 });
            },
            chatsolo: function (p) {
                var c = compH(), L = L1(p), it = [];
                for (var i = 0; i < L.length; i++) {
                    var m = L[i].match(/^\s*([^:]{1,25}?)\s*:\s*(.+)$/), u = m ? trim(m[1]) : "viewer", col = null;
                    for (var k = 0; k < p.speakers.length; k++) if (trim(p.speakers[k].name).toLowerCase() == u.toLowerCase()) col = p.speakers[k].col;
                    it.push({ user: u, msg: m ? m[2] : L[i], col: col || nameColor(u) });
                }
                if (!it.length) throw "Ecris les messages dans Texte : une ligne = un message, ex.  Niro: GG !";
                chatSingle(c, it, { start: c.time, dur: Math.max(1, p.dur + 0.5), bg: [0.09, 0.08, 0.12], badge: !!p.badge, wrap: Math.round(p.chatwrap > 0 ? p.chatwrap : 32) });
            },
            // Pokemon (tes packs)
            pkList: function (p) {
                if (p.style) pkSetStyle(p.style);
                var K = pkLoad(!!p.reload), a = pkSearch(p.q || "", p.max || 5000), t = [], i, j, ks = ["ff", "sff", "df", "sdf"];
                for (i = 0; i < K.ter.length; i++) t.push(pkTerName(K.ter[i]));
                for (i = 0; i < a.length; i++) { var ef = K.list[a[i].i].f || {}; for (j = 0; j < ks.length; j++) if (ef[ks[j]] && /\.png$/i.test(ef[ks[j]])) { a[i].png = ef[ks[j]]; break; } }
                var pn = pkPlatNames(), pf = [];
                for (i = 0; i < pn.length; i++) pf.push(K.plat[pn[i]].adversaire || K.plat[pn[i]].joueur || "");
                return json({ ok: true, root: pkRoot().fsName, items: a, terrains: t, plats: pn, platFiles: pf, total: K.list.length, style: loadStr("pkstyle", "hd") });
            },
            pkLibChoose: function (p) {
                var f = Folder.selectDialog("Choisis le dossier Pokemon (celui qui contient catalogue.js)");
                if (f) { saveStr("pklib", f.fsName); PK = null; }
                return A.pkList({ reload: true });
            },
            pkLibOpen: function (p) { var r = pkRoot(); if (!r.exists) r.create(); r.execute(); },
            pkCombat: function (p) { var o = pkO(p); o.plat = ""; pkBattle(compH(), PALp(p), o); },
            pkEvo: function (p) { var o = pkO(p); pkEvolution(compH(), PALp(p), { from: o.opp, to: o.ply, anim: o.anim, shiny: o.shinyOpp, ter: p.pkter > 0 ? p.pkter - 1 : -1, plat: o.plat, dialog: o.dialog, dlgLines: o.dlgLines, dlgStyle: o.dlgStyle, group: o.group, nameA: o.nameOpp, nameB: o.namePly }); },
            pkFace: function (p) { var o = pkO(p); o.side = "face"; pkSpriteOnly(compH(), o); },
            pkDos: function (p) { var o = pkO(p); o.side = "dos"; o.opp = o.ply; o.shinyOpp = o.shinyPly; pkSpriteOnly(compH(), o); },
            pkSoloFace: function (p) { var o = pkO(p); o.side = "face"; o.dur = p.dur + 2; pkSolo(compH(), o); },
            pkSoloDos: function (p) { var o = pkO(p); o.side = "dos"; o.opp = o.ply; o.shinyOpp = o.shinyPly; o.dur = p.dur + 2; pkSolo(compH(), o); },
            pkPvAdv: function (p) { var o = pkO(p); o.dur = p.dur + 2.5; pkHp(compH(), PALp(p), o, "adversaire"); },
            pkPvJou: function (p) { var o = pkO(p); o.dur = p.dur + 2.5; pkHp(compH(), PALp(p), o, "joueur"); },
            // bonus
            titreligne: function (p) { var c = compH(), L = L1(p); titleLine(c, L[0] || "EXEMPLE", L[1] || "", p.acc, c.time, p.dur + 2); },
            titre3d: function (p) { var c = compH(), L = L1(p); title3D(c, L[0] || "EXEMPLE", p.acc, c.time, p.dur + 1.5); },
            vs: function (p) { var c = compH(), L = L1(p), s = c.selectedLayers, Ls = []; for (var i = 0; i < s.length; i++) Ls.push(s[i]); vsScreen(c, PALp(p), L[0] || "", L[1] || "", c.time, p.dur + 1.5, Ls); },
            vitre: function (p) { var c = compH(); glassShatter(c, c.time, p.dur + 1); },
            zoomradial: function (p) { trZoomRadial(compH(), Math.max(0.2, p.tdur * 1.2), false); },
            tourbillon: function (p) { trZoomRadial(compH(), Math.max(0.2, p.tdur * 1.2), true); },
            reflet: function (p) { eachH(function (c, L) { shineSweep(c, L); }); },
            rvb: function (p) { eachH(function (c, L) { rgbSplit(c, L); }); },
            epingle: function (p) { var c = compH(), L = L1(p); locationPin(c, L[0] || "", p.acc, c.time, p.dur + 1.5); },
            coche: function (p) { var c = compH(); checkMark(c, "coche", c.time, p.dur + 0.5); },
            croix: function (p) { var c = compH(); checkMark(c, "croix", c.time, p.dur + 0.5); },
            // 12 evolution & combat
            evolution: function (p) { var c = compH(), O = selPair(c, p); evolution(c, PALp(p), O); },
            combat: function (p) { var c = compH(), O = selPair(c, p); battleScene(c, PALp(p), O); },
            terrain: function (p) {
                var c = compH(), te = libFiles("Terrains"), ti = p.ter || 0;
                var o = { terrain: ti < TERRAIN_NAMES.length ? TERRAIN_NAMES[ti] : "", terrainFile: ti >= TERRAIN_NAMES.length ? te[ti - TERRAIN_NAMES.length] : null };
                buildTerrain(c, o, PALp(p), [{ x: c.width * 0.27, y: c.height * 0.86, w: c.width * 0.46, h: c.height * 0.12 }, { x: c.width * 0.72, y: c.height * 0.5, w: c.width * 0.34, h: c.height * 0.09 }], 0, c.duration);
            },
            libList: function (p) { return json(libList()); },
            libChoose: function (p) {
                var f = Folder.selectDialog("Choisis le dossier bibliotheque (il contiendra Persos et Terrains)");
                if (f) saveStr("lib", f.fsName);
                return json(libList());
            },
            libOpen: function (p) { ensureLib(); libRoot().execute(); },
            // 9 premiere
            mogrt: function (p) {
                var c = compH(), f = File.saveDialog("Enregistrer le modele .mogrt", "*.mogrt");
                if (!f) return;
                if (!/\.mogrt$/i.test(f.name)) f = new File(f.fsName + ".mogrt");
                if (!exportMogrt(c, f, true)) throw "Export .mogrt impossible (verifie Preferences > Scripts et expressions).";
                return json({ ok: true, msg: "Exporte : " + f.fsName });
            },
            pack: function (p) { packPremiere(PALp(p)); },
            planAE: function (p) { return json({ ok: true, msg: planTravailAE(parseFloat(p.planfps) || 30) }); }
        };
        // pipette (extension) : renvoie la couleur lue en hexa, ou explique l'etape suivante
        A.pipette = function (p) {
            var r = pipetteSample(compH());
            if (r.created) return json({ ok: true, step: 1, msg: "Etape 2/2 : dans Controles d'effets (calque MK Pipette), clique l'icone pipette a cote de la couleur, clique l'image, puis reclique sur Pipette." });
            return json({ ok: true, hex: rgbHex(r.col), msg: "Couleur " + rgbHex(r.col) + " prise sur " + r.layer });
        };
        // v5.4 : nouveaux effets (extension) -> actions "v2_<cle>"
        for (var vi = 0; vi < V2.length; vi++) (function (it) {
            A["v2_" + it[0]] = function (p) { var c = compH(); it[3](c, PALp(p), { L: L1(p), sel: v2Arr(c.selectedLayers), dur: p.dur, tdur: p.tdur, start: c.time }); };
        })(V2[vi]);
        // v5.6 : cible affichee dans le panneau (compo active, selection, tete de lecture)
        // v6.7 : polices installees (familles + graisses) pour le choix de police du panneau
        A.polices = function (p) {
            var out = [], all = null, i, j;
            try { all = app.fonts.allFonts; } catch (e) { all = null; }
            if (!all || !all.length) return json({ ok: false, err: "Liste des polices indisponible (After Effects 24 ou plus requis)." });
            for (i = 0; i < all.length; i++) {
                var g = all[i], fam = "", st = [];
                if (!(g instanceof Array)) g = [g];
                for (j = 0; j < g.length; j++) { try { fam = fam || g[j].familyName; st.push([g[j].styleName, g[j].postScriptName]); } catch (e) {} }
                if (fam && st.length) out.push({ f: fam, s: st });
            }
            out.sort(function (x, y) { return x.f.toLowerCase() < y.f.toLowerCase() ? -1 : 1; });
            return json({ ok: true, fonts: out });
        };
        A.cible = function (p) {
            var c = app.project ? app.project.activeItem : null;
            if (!(c && c instanceof CompItem)) return json({ ok: false });
            var tc = ""; try { tc = timeToCurrentFormat(c.time, c.frameRate); } catch (e) { tc = c.time.toFixed(2) + " s"; }
            return json({ ok: true, comp: c.name, n: c.selectedLayers.length, t: tc });
        };
        A.pipetteAnnule = function (p) {
            var c = app.project ? app.project.activeItem : null;
            if (c && c instanceof CompItem) for (var i = c.numLayers; i >= 1; i--) if (c.layer(i).name == PIP_NAME) try { c.layer(i).remove(); } catch (e) {}
        };
        // v5.6 : apercus = chaque effet cree dans une compo temporaire 640x360, une image PNG enregistree dans img/thumbs,
        // puis la compo est supprimee. Sert aussi de controle visuel (protocole de test).
        A.apercus = function (p) {
            var dir = new Folder(File(HOST_FILE).parent.parent.fsName + "/img/thumbs");
            if (!dir.exists) dir.create();
            var acts = p.acts || [], ok = 0, bad = [], fold = app.project.items.addFolder("MK Apercus"), keep = app.project.activeItem;
            for (var i = 0; i < acts.length; i++) {
                var it = acts[i], c = null;
                if (!A[it.a] || /^(srt|pack|mogrt|pipette|v2_recap|v2_combo|v2_hudcombat|v2_trajet|v2_emote_png|v2_n8_(jour|nuit|journuit|miniatures|carte|carrousel|expressions|onde|fiche)|v2_m9_)/.test(it.a)) continue;   // v6.2 : effets a fenetre exclus
                try {
                    c = app.project.items.addComp("MK Apercu " + it.id, 640, 360, 1, 4, 30);
                    c.parentFolder = fold; c.bgColor = [0.08, 0.08, 0.1];
                    var bg = c.layers.addSolid([0.2, 0.22, 0.3], "Exemple fond", 640, 360, 1);
                    var rp = fx(bg, "ADBE Ramp"); setP(rp, "ADBE Ramp-0001", [0, 0]); setP(rp, "ADBE Ramp-0002", c4(p.c2 || [0.4, 0.2, 0.8])); setP(rp, "ADBE Ramp-0003", [640, 360]); setP(rp, "ADBE Ramp-0004", c4(p.c1 || [0.1, 0.06, 0.2]));
                    var ex = mkText(c, "EXEMPLE", { size: 64, font: pickFont(FONT_BOLD), fill: WH });
                    T(ex).property("ADBE Position").setValue([320, 180]);
                    c.openInViewer(); c.time = 0.6;
                    for (var k = 1; k <= c.numLayers; k++) c.layer(k).selected = false;
                    if (it.sel) ex.selected = true;
                    var q = {}, key; for (key in p) if (p.hasOwnProperty(key) && key != "acts") q[key] = p[key];
                    if (it.arg) for (key in it.arg) if (it.arg.hasOwnProperty(key)) q[key] = it.arg[key];
                    A[it.a](q);
                    c.saveFrameToPng(Math.min(c.duration - 0.05, /^(whip|volet|flash|glitch|pixel|zoomradial|tourbillon|v2_carres|v2_trainee)$/.test(it.a) ? 0.6 : 1.25), new File(dir.fsName + "/" + it.id + ".png"));
                    ok++;
                } catch (e) { bad.push(it.id + " (" + (e.message || e) + ")"); }
                try { if (c) c.remove(); } catch (e) {}
            }
            try { fold.remove(); } catch (e) {}
            try { if (keep && keep instanceof CompItem) keep.openInViewer(); } catch (e) {}
            var rep = new File(dir.fsName + "/_rapport.txt"); rep.encoding = "UTF-8"; rep.open("w"); rep.writeln(ok + " apercus OK"); for (var b = 0; b < bad.length; b++) rep.writeln("ECHEC : " + bad[b]); rep.close();
            return json({ ok: true, msg: ok + " aperçus créés" + (bad.length ? ", " + bad.length + " échecs (voir img/thumbs/_rapport.txt)" : "") });
        };
        // v5.6 : anciens noms d'actions conserves (effets fusionnes)
        A.v2_onomatopee = A.impact;
        A.v2_soustitresreaction = function (p) { p.style = "reaction"; return A.soustitres(p); };
        A.v2_trame = function (p) { p.type = "Damier etoiles"; return A.fond(p); };
        A.v2_fleche = function (p) { p.arrowstyle = "etiquette"; return A.fleche(p); };
        A.v2_grilleappel = function (p) { p.gridstyle = "appel"; return A.grille(p); };
        // v7.7 : remplace le contenu du SLOT selectionne par une image / video, mise a la taille du cadre
        A.slotReplace = function (p) {
            var c = compH(), s = c.selectedLayers, L = null, i;
            for (i = 0; i < s.length; i++) if (s[i].source instanceof CompItem && /^SLOT_\d+$/.test(s[i].source.name)) { L = s[i]; break; }
            if (!L) throw "Selectionne d'abord un calque SLOT_ dans la timeline (cadre vide cree par un effet).";
            var f = new File(p.path || ""); if (!f.exists) throw "Fichier introuvable.";
            var sc = L.source, it = importImg(f), N = sc.layers.add(it); N.name = decodeURI(f.name);
            if ($.global.UP) $.global.UP.fit(sc, N, 0, 0, sc.width, sc.height, p.mode != "entier"); else vcFit(sc, N, sc.width / 2, sc.height / 2, sc.width, sc.height, p.mode != "entier", false);
            for (i = 1; i <= sc.numLayers; i++) { var q = sc.layer(i); if (q.name == "SLOT fond" || q.name == "SLOT texte") q.enabled = false; }
            try { if (it.duration && it.duration > sc.duration) sc.duration = it.duration; } catch (e) {}
            return json({ ok: true, msg: L.name + " rempli avec " + decodeURI(f.name) + " (Ctrl+Z pour annuler)" });
        };
        // v8.1 : export vers Premiere Pro
        A.exportPremiere = function (p) {
            if (!app.project.file) throw "Enregistre d'abord ton projet After Effects (Fichier > Enregistrer), puis reclique sur Pr.";
            app.project.save();
            var f = app.project.file, dst = new File(f.parent.fsName + "/" + decodeURI(f.name).replace(/\.aep$/i, "") + " - pour Premiere.aep");
            if (dst.exists) dst.remove();
            if (!f.copy(dst.fsName)) throw "Impossible de copier le projet vers " + dst.fsName;
            return json({ ok: true, path: dst.fsName, msg: "Projet pret pour Premiere : " + decodeURI(dst.name) + " (dans Premiere : Fichier > Importer, tes compos arrivent en Dynamic Link)." });
        };
        A.openPremiere = function (p) {
            var base = new Folder(Folder.appPackage.parent.parent.fsName), cand = base.getFiles("Adobe Premiere Pro*"), exe = null, i;
            for (i = cand.length - 1; i >= 0 && !exe; i--) { var e = new File(cand[i].fsName + "/Adobe Premiere Pro.exe"); if (e.exists) exe = e; }
            if (!exe) throw "Premiere Pro introuvable dans " + base.fsName + ".";
            exe.execute();
            return json({ ok: true, msg: "Premiere Pro s'ouvre. Importe ensuite : " + (p.path || "la copie \"pour Premiere\"") + " (Fichier > Importer)." });
        };
        // v7.6 : un effet = une execution (police, reglages de la fenetre, Mouvement & placement, bruitage) ; partage par MKX_run et la pile
        var vcLayerIds = function (c) { var o = {}; if (!c) return o; for (var i = 1; i <= c.numLayers; i++) { try { o[c.layer(i).id] = 1; } catch (e) {} } return o; };
        var vcTextStyle = function (c, before, p) {
            var mode = parseInt(p.txtc, 10) || 0; if (!c || !mode) return false;
            var col = (p.txtcol instanceof Array) ? p.txtcol : [0, 0, 0], w = Math.max(0, parseFloat(p.txtw) || 0), u = Math.min(c.width, c.height) / 1080;
            for (var i = 1; i <= c.numLayers; i++) {
                var L = c.layer(i); try { if (before[L.id] || !(L instanceof TextLayer)) continue; } catch (e) { continue; }
                try {
                    var tp = L.property("ADBE Text Properties").property("ADBE Text Document"), d = tp.value, ep = L.property("ADBE Effect Parade"), k;
                    for (k = ep.numProperties; k >= 1; k--) { var mn = ep.property(k).matchName; if (/Drop Shadow|Glo2/.test(mn)) ep.property(k).remove(); }   // on remplace la decoration de l'effet
                    if (mode == 1) { d.applyStroke = false; }
                    else if (mode == 2) { d.applyStroke = true; d.strokeColor = col; d.strokeWidth = Math.max(1, w * u); d.strokeOverFill = false; }
                    else { d.applyStroke = false; }
                    if (tp.expression === "") tp.setValue(d); else { var ex = tp.expression; tp.expression = ""; tp.setValue(d); tp.expression = ex; }
                    if (mode == 3) { var sd = shadow(L, 70, Math.max(2, w * u * 0.6), Math.max(4, w * u * 1.5), col); sd.name = "MK Contour texte"; }
                    if (mode == 4) { var gw = fx(L, "ADBE Glo2"); gw.name = "MK Contour texte"; setP(gw, "ADBE Glo2-0003", Math.max(4, w * u * 3)); setP(gw, "ADBE Glo2-0004", 1); try { setP(gw, "ADBE Glo2-0005", 3); setP(gw, "ADBE Glo2-0007", c4(col)); setP(gw, "ADBE Glo2-0008", c4(col)); } catch (e3) {} }
                } catch (e2) {}
            }
            return true;
        };
        var vcReadable = function (c, before) {
            if (!c) return; var u = Math.min(c.width, c.height) / 1080;
            for (var i = 1; i <= c.numLayers; i++) {
                var L = c.layer(i); try { if (before[L.id] || !(L instanceof TextLayer)) continue; } catch (e) { continue; }
                try {
                    var d = L.property("ADBE Text Properties").property("ADBE Text Document").value, ep = L.property("ADBE Effect Parade"), has = false;
                    for (var k = 1; k <= ep.numProperties; k++) if (/Drop Shadow|Glo2|Stroke/.test(ep.property(k).matchName)) has = true;
                    if (has || d.applyStroke || !d.applyFill) continue;
                    var f = d.fillColor; if (Math.min(f[0], f[1], f[2]) < 0.82) continue;
                    var sd = shadow(L, 55, Math.max(2, Math.round(3 * u)), Math.round(Math.max(6, d.fontSize * 0.18)), BK); sd.name = "MK Lisibilite";
                } catch (e2) {}
            }
        };
        var runOne = function (name, p) {
            FONT_OVERRIDE = p.font ? trim(p.font) : "";
            VC_OPTS = p.opts || null;
            if (!p.dur || p.dur <= 0) p.dur = 1.5;
            if (!p.tdur || p.tdur <= 0) p.tdur = 0.25;
            if (!p.speakers) p.speakers = [{ name: "1", col: p.acc }];
            var res = json({ ok: true });
            try { var cS = (p.sfxauto && app.project && app.project.activeItem instanceof CompItem) ? app.project.activeItem : null, tS = cS ? cS.time : 0;
                var cG = (p.gen && !p.probe && app.project && app.project.activeItem instanceof CompItem) ? app.project.activeItem : null, sG = cG ? vcGenSnap(cG) : null, tG = cG ? cG.time : 0;
                var cR = (!p.probe && app.project && app.project.activeItem instanceof CompItem) ? app.project.activeItem : null, bR = vcLayerIds(cR);
                VC_WARN = [];
                var plus = $.global.VCP && VCP.a(name) && (!p.probe || (VCP.fen && VCP.fen(name))) && (VCP.seul(name) || (p.gen && p.gen.rendu == 1));   // mode avance : "Nouveau rendu"
                $.global.VC_BIBLIO = VC_LIB();
                var r = plus ? VCP.go(name, p, function () { return A[name](p); }) : A[name](p); if (r) res = r;
                if (VC_WARN.length && res.indexOf('"ok":false') < 0 && res.indexOf('"msg"') < 0) res = json({ ok: true, msg: "Effet applique. " + VC_WARN.join(" ") });
                if (cR && res.indexOf('"ok":false') < 0) { if (!vcTextStyle(cR, bR, p)) vcReadable(cR, bR); }
                if (cG && res.indexOf('"ok":false') < 0) vcGenApply(cG, sG, p.gen, tG);   // v7.0 : reglages communs (Mouvement & placement)
                if (cS && res.indexOf('"ok":false') < 0) { var sk = sfxKey(name); if (sk) sfxAuto(cS, sk, tS); } }
            catch (err) { res = (err && err.ask) ? json({ ok: false, ask: err.ask }) : json({ ok: false, err: String(err.message || err) + (err.line ? " (ligne " + err.line + ")" : "") }); }
            VC_OPTS = null; FONT_OVERRIDE = "";
            return res;
        };
        // v7.6 : pile d'effets : chaque effet s'applique dans l'ordre, sur la meme selection et au meme instant ; un seul Ctrl+Z annule toute la pile
        A.pile = function (p) {
            var c = compH(), items = p.items || [], sel = v2Arr(c.selectedLayers), t0 = c.time, done = 0, errs = [], i, j;
            for (i = 0; i < items.length; i++) {
                var it = items[i]; if (!it || !(A[it.a] || ($.global.VCP && VCP.seul(it.a))) || it.a == "pile") { errs.push((it && it.n) || "?"); continue; }
                for (j = 1; j <= c.numLayers; j++) { try { c.layer(j).selected = false; } catch (e) {} }   // meme selection qu'au depart pour chaque effet
                for (j = 0; j < sel.length; j++) { try { sel[j].selected = true; } catch (e2) {} }
                c.time = t0;
                var pi = {}, k; for (k in p) if (k != "items") pi[k] = p[k]; var x = it.x || {}; for (k in x) pi[k] = x[k];
                if (!pi.opts) pi.opts = {};   // effet a fenetre jamais regle : ses valeurs par defaut
                var r = runOne(it.a, pi);
                if (r.indexOf('"ok":false') >= 0) { var m = /"err":"((?:[^"\\]|\\.)*)"/.exec(r); errs.push((it.n || it.a) + (m ? " : " + m[1] : "")); } else done++;
            }
            c.time = t0;
            var msg = done + " effet" + (done > 1 ? "s" : "") + " de la pile applique" + (done > 1 ? "s" : "") + " (un seul Ctrl+Z annule tout)";
            if (errs.length) msg += ". Non appliques : " + errs.join(" ; ");
            return json({ ok: done > 0, msg: msg, err: done ? undefined : msg });
        };
        $.global.MKX_run = function (name, str) {
            var p;
            try { p = eval("(" + str + ")"); } catch (e) { return json({ ok: false, err: "Parametres invalides." }); }
            if (!A[name] && !($.global.VCP && VCP.seul(name))) return json({ ok: false, err: "Action inconnue : " + name });
            if (p.probe && !/^v2_/.test(name)) return json({ ok: false, err: "Pas de reglages a lire pour cet effet." });
            var undo = name.indexOf("lib") !== 0 && !p.probe;   // v6.6 : lecture des reglages (aucune creation) hors annulation
            if (undo) app.beginUndoGroup(APPNAME + " - " + (name == "pile" ? "pile d'effets" : name));
            var res;
            if (name == "pile") { try { res = A.pile(p); } catch (err) { res = json({ ok: false, err: String(err.message || err) }); } }
            else res = runOne(name, p);
            if (undo) app.endUndoGroup();
            return res;
        };
        $.global.MKX_version = function () { return VERSION; };
        return;
    }

    // ================================================================ INTERFACE
    function run(name, fn) {
        return function () {
            SAID = false; var ok = true;
            app.beginUndoGroup(APPNAME + " - " + name);
            try { fn(); } catch (err) {
                ok = false;
                if (typeof err == "string") say(name + " : " + err, true);          // message prevu (ex. "Choisis un Pokemon")
                else { say(name + " : " + err.toString() + " (ligne " + err.line + ")", true); alert(APPNAME + " (" + name + ") : " + err.toString() + "\nligne " + err.line); }
            }
            app.endUndoGroup();
            if (ok && !SAID) say("OK : " + name);
            if (ok) try { if (stx && !HEADLESS) stx.text += "   (Ctrl+Z pour annuler)"; } catch (e) {}
            try { updTarget(); } catch (e) {}
        };
    }
    // --- petits outils d'interface (v5.2)
    function val(e) { return e.isHint ? "" : e.text; }
    function penOf(e, col) { try { e.graphics.foregroundColor = e.graphics.newPen(e.graphics.PenType.SOLID_COLOR, col, 1); } catch (x) {} }
    function setVal(e, v) { if (e.isHint) { e.isHint = false; penOf(e, [0.86, 0.86, 0.86, 1]); } e.text = v; if (v === "" && e.hintText) { e.isHint = true; e.text = e.hintText; penOf(e, [0.5, 0.5, 0.5, 1]); } }
    // texte d'aide gris dans un champ vide, efface au clic (simule un placeholder)
    function ph(e, hint) {
        e.hintText = hint; if (!e.helpTip) e.helpTip = hint;
        if (e.text === "") { e.isHint = true; e.text = hint; penOf(e, [0.5, 0.5, 0.5, 1]); }
        e.onActivate = function () { if (e.isHint) { e.isHint = false; e.text = ""; penOf(e, [0.86, 0.86, 0.86, 1]); } };
        e.onDeactivate = function () { if (e.text === "") { e.isHint = true; e.text = hint; penOf(e, [0.5, 0.5, 0.5, 1]); } };
    }
    // JSON minimal (ES3)
    function jsonStr(v) {
        if (v === null || v === undefined) return "null";
        if (typeof v == "number" || typeof v == "boolean") return String(v);
        if (typeof v == "string") return '"' + v.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\r/g, "\\r").replace(/\n/g, "\\n") + '"';
        var a = [], k;
        if (v instanceof Array) { for (k = 0; k < v.length; k++) a.push(jsonStr(v[k])); return "[" + a.join(",") + "]"; }
        for (k in v) if (v.hasOwnProperty(k)) a.push(jsonStr(String(k)) + ":" + jsonStr(v[k]));
        return "{" + a.join(",") + "}";
    }
    function jsonParse(t) { try { return eval("(" + t + ")"); } catch (e) { return null; } }

    // ---- panneau defilant. ScriptUI n'a pas de defilement natif : le contenu (w) est deplace a la main.
    //  - barre fixe en haut (boutons haut / bas) : marche meme si AE annonce une mauvaise taille de panneau ancre
    //  - barre de defilement a droite quand la taille du panneau est connue
    var host = (thisObj instanceof Panel) ? thisObj : new Window("palette", APPNAME + " " + VERSION, undefined, { resizeable: true });
    host.orientation = "column"; host.alignChildren = ["fill", "top"]; host.margins = 0; host.spacing = 0;
    var BARH = 26;
    var sbar = host.add("group"); sbar.orientation = "row"; sbar.alignChildren = ["right", "center"]; sbar.spacing = 3; sbar.margins = [4, 2, 6, 2];
    var sInfo = sbar.add("statictext", undefined, "D\u00e9filer :"); sInfo.alignment = ["right", "center"];
    var bUp = sbar.add("button", undefined, "\u25B2"); bUp.preferredSize = [40, 21]; bUp.helpTip = "Remonter";
    var bDn = sbar.add("button", undefined, "\u25BC"); bDn.preferredSize = [40, 21]; bDn.helpTip = "Descendre (voir la suite du panneau)";
    var view = host.add("group"); view.orientation = "stack"; view.alignChildren = ["fill", "top"]; view.margins = 0;
    var w = view.add("group");
    w.orientation = "column"; w.alignChildren = ["fill", "top"]; w.spacing = 6; w.margins = [8, 4, 24, 8];
    var vsb = view.add("scrollbar", undefined, 0, 0, 1); vsb.preferredSize = [16, 100]; vsb.stepdelta = 30; vsb.helpTip = "Faire defiler le panneau";
    var SCROLL = 0, UILOG = null;
    function uiLog(s) {   // journal de diagnostic : %TEMP%\VioletCypher_ui.log (20 lignes max par ouverture)
        try {
            if (UILOG === null) { UILOG = 0; var f0 = new File(Folder.temp.fsName + "/VioletCypher_ui.log"); f0.open("w"); f0.close(); }
            if (UILOG++ > 20) return;
            var f = new File(Folder.temp.fsName + "/VioletCypher_ui.log"); f.open("a"); f.writeln(s); f.close();
        } catch (e) {}
    }
    function geo() {
        var hw = 0, hh = 0, ch = 0, pw = 0;
        try { hw = host.size.width; hh = host.size.height; } catch (e) {}
        try { ch = w.preferredSize.height; pw = w.preferredSize.width; } catch (e) {}
        if (!(hw > 0)) hw = pw; if (!(hh > 0)) hh = ch + BARH;
        return { hw: hw, hh: hh, ch: ch, vh: Math.max(60, hh - BARH) };
    }
    // boutons : on peut toujours descendre jusqu'a voir le bas du contenu, meme si la hauteur visible est inconnue
    function scrollMax(g) { return Math.max(0, g.ch - g.vh, g.ch - 220); }
    function setScroll(v) {
        var g = geo(), mx = scrollMax(g);
        SCROLL = Math.max(0, Math.min(mx, Math.round(v)));
        try { w.location = [0, -SCROLL]; } catch (e) {}
        try { if (vsb.visible) vsb.value = Math.min(SCROLL, vsb.maxvalue); } catch (e) {}
        bUp.enabled = SCROLL > 0; bDn.enabled = SCROLL < mx;
    }
    function fitScroll() {
        try {
            var g = geo(), mxBar = Math.max(0, g.ch - g.vh);
            sbar.location = [0, 0]; sbar.size = [g.hw, BARH]; try { sbar.layout.resize(); } catch (e) {}
            view.location = [0, BARH]; view.size = [g.hw, g.vh];
            w.size = [g.hw, Math.max(g.ch, g.vh)]; w.layout.resize();
            vsb.visible = mxBar > 0;
            vsb.size = [16, g.vh]; vsb.location = [g.hw - 16, 0];
            vsb.maxvalue = Math.max(1, mxBar); vsb.jumpdelta = Math.max(30, g.vh - 40);
            setScroll(SCROLL);
            uiLog((host instanceof Panel ? "ancre" : "fenetre") + " panneau=" + g.hw + "x" + g.hh + " contenu=" + g.ch + " barre=" + vsb.visible + " max=" + scrollMax(g) + " pos=" + SCROLL);
        } catch (e) { uiLog("ERREUR fitScroll " + e + " ligne " + e.line); }
    }
    function stepH() { var g = geo(); return Math.max(150, Math.min(350, g.vh - 60)); }
    bDn.onClick = function () { setScroll(SCROLL + stepH()); };
    bUp.onClick = function () { setScroll(SCROLL - stepH()); };
    vsb.onChanging = vsb.onChange = function () { setScroll(this.value); };
    // panneau ancre : jamais host.layout.layout(true) (AE agrandirait le panneau a toute la hauteur du contenu)
    function relayout() {
        if (host instanceof Window) {
            var s = null; try { if (host.size && host.size.height > 0) s = [host.size.width, host.size.height]; } catch (e) {}
            try { host.layout.layout(true); } catch (e) {}
            try { if (s) host.size = s; } catch (e) {}
        } else {
            // ScriptUI garde la taille calculee la 1re fois : sans remise a zero, un mode plus long (ex. Evolution)
            // est coupe en bas (bouton Valider invisible). On oublie donc les tailles des conteneurs avant de recalculer.
            resetPS(w);
            try { sbar.layout.layout(true); w.layout.layout(true); } catch (e) {}
        }
        fitScroll();
    }
    function resetPS(p) {
        try { if (!p.fixedPS) p.preferredSize = [-1, -1]; } catch (e) {}
        for (var i = 0; i < p.children.length; i++) {
            var c = p.children[i], ty = c.type;
            if (ty == "group" || ty == "panel" || ty == "tabbedpanel" || ty == "tab") resetPS(c);
        }
    }

    // --- palette
    function swatch(p, key, def, label) {
        var g = p.add("group"); g.spacing = 3; g.alignChildren = ["left", "center"];
        g.add("statictext", undefined, label);
        var b = g.add("button", undefined, "");
        b.preferredSize = [30, 20];
        b.col = loadCol(key, def);
        b.helpTip = "Clique pour choisir la couleur";
        b.onDraw = function () {
            var gr = this.graphics, c = this.col;
            gr.newPath(); gr.rectPath(0, 0, this.size[0], this.size[1]);
            gr.fillPath(gr.newBrush(gr.BrushType.SOLID_COLOR, [c[0], c[1], c[2], 1]));
            gr.strokePath(gr.newPen(gr.PenType.SOLID_COLOR, [0.5, 0.5, 0.5, 1], 1));
        };
        b.onClick = function () {
            var cur = Math.round(this.col[0] * 255) * 65536 + Math.round(this.col[1] * 255) * 256 + Math.round(this.col[2] * 255);
            var r = $.colorPicker(cur);
            if (r !== undefined && r >= 0) {
                this.col = [((r >> 16) & 255) / 255, ((r >> 8) & 255) / 255, (r & 255) / 255];
                saveCol(key, this.col);
                this.hide(); this.show();
                if (this.onColor) try { this.onColor(); } catch (e) {}
            }
        };
        return b;
    }
    var gh = null;
    try {
        var logoF = new File(File($.fileName).parent.fsName + "/VioletCypher_logo.png");
        if (!logoF.exists) logoF = new File(File($.fileName).parent.fsName + "/MotionKit_logo.png");
        if (logoF.exists) {
            gh = w.add("group"); gh.alignChildren = ["left", "center"]; gh.spacing = 8;
            gh.add("image", undefined, logoF);
            var ht = gh.add("statictext", undefined, APPNAME + " " + VERSION);
            try { ht.graphics.font = ScriptUI.newFont(ht.graphics.font.name, "BOLD", 14); } catch (e) {}
        }
    } catch (e) {}
    var ftg = w.add("group"); ftg.alignChildren = ["fill", "center"]; ftg.spacing = 2;   // mode compact : replier les panneaux
    var bFP = ftg.add("button", undefined, "Palette"), bFT = ftg.add("button", undefined, "Texte");
    // ---------------- (v5.3) recherche d'outil, favoris, cible : n'ajoute que de la navigation, les effets ne changent pas
    var gsr = w.add("panel", undefined, "Aller à un outil"); gsr.orientation = "column"; gsr.alignChildren = ["fill", "top"]; gsr.margins = [8, 14, 8, 6]; gsr.spacing = 4;
    var lbCible = gsr.add("statictext", undefined, "Cible : (survole le panneau pour actualiser)");
    lbCible.alignment = ["fill", "center"]; lbCible.helpTip = "Compo active et calques sélectionnés : c'est là que l'outil va s'appliquer.";
    var gsr1 = gsr.add("group"); gsr1.alignChildren = ["fill", "center"]; gsr1.spacing = 4;
    var eFind = gsr1.add("edittext", undefined, ""); eFind.alignment = ["fill", "center"];
    ph(eFind, "Rechercher : glitch, pv, bulle...");
    eFind.helpTip = "Tape un mot : la liste en dessous montre les outils correspondants, toutes sections confondues.";
    var ddFind = gsr.add("dropdownlist", undefined, ["(tape un mot ci-dessus)"]); ddFind.selection = 0; ddFind.alignment = ["fill", "center"];
    ddFind.helpTip = "Choisis un outil : le panneau va dessus, puis clique sur le bouton ▶ en bas.";
    var gsr2 = gsr.add("group"); gsr2.alignChildren = ["fill", "center"]; gsr2.spacing = 4;
    gsr2.add("statictext", undefined, "Favoris :");
    var ddFav = gsr2.add("dropdownlist"); ddFav.alignment = ["fill", "center"];
    ddFav.helpTip = "Tes outils favoris : choisis-en un pour y aller directement.";
    var bFav = gsr2.add("button", undefined, "☆"); bFav.preferredSize = [30, -1];
    bFav.helpTip = "Ajoute (ou retire) des favoris l'outil du bouton ▶ en bas.";
    var FAVS = [], LAST_T = 0;
    try { var fv0 = loadStr("favs", ""); FAVS = fv0 ? fv0.split("\n") : []; } catch (e) { FAVS = []; }
    function bKey(e) { return e.sec + "|" + e.label; }
    function findKey(k) { for (var i = 0; i < ALLB.length; i++) if (bKey(ALLB[i]) == k) return ALLB[i]; return null; }
    function findBtn(b) { for (var i = 0; i < ALLB.length; i++) if (ALLB[i].b === b) return ALLB[i]; return null; }
    function updTarget() {
        try {
            var c = app.project ? app.project.activeItem : null, t;
            if (c && c instanceof CompItem) {
                var n = c.selectedLayers.length;
                t = "Cible : " + c.name + "  ·  " + (n ? n + " calque" + (n > 1 ? "s" : "") + " sélectionné" + (n > 1 ? "s" : "") : "aucun calque sélectionné");
            } else t = "Cible : aucune compo ouverte (clique dans une timeline)";
            if (lbCible.text != t) lbCible.text = t;
        } catch (e) {}
    }
    try { w.addEventListener("mouseover", function () { var n = new Date().getTime(); if (n - LAST_T > 700) { LAST_T = n; updTarget(); } }); } catch (e) {}
    function updFav() {
        try {
            var e = mainB && mainB.target ? findBtn(mainB.target) : null, on = false;
            if (e) for (var i = 0; i < FAVS.length; i++) if (FAVS[i] == bKey(e)) on = true;
            bFav.text = on ? "★" : "☆"; bFav.enabled = !!e;
        } catch (x) {}
    }
    function favFill() {
        ddFav.LOCK = true; ddFav.removeAll();
        ddFav.add("item", FAVS.length ? "(choisir un favori)" : "(aucun : clique sur ☆)");
        for (var i = 0; i < FAVS.length; i++) { var e = findKey(FAVS[i]); ddFav.add("item", "★ " + (e ? e.label : FAVS[i].replace(/^\d+\|/, ""))); }
        ddFav.selection = 0; ddFav.LOCK = false;
    }
    // va sur l'outil : bon onglet, bonne section, et le bouton ▶ du bas le lance
    function goTo(e) {
        var t = -1, j = -1, a, k;
        for (a = 0; a < TABS.length; a++) for (k = 0; k < TABS[a][1].length; k++) if (TABS[a][1][k] == e.sec) { t = a; j = k; }
        if (t < 0) return;
        try { tp.selection = tp.children[t]; } catch (x) {}
        try { TABDD[t].selection = j; } catch (x) {}
        showSec(e.sec);
        mainB.target = e.b; mainB.enabled = true; mainB.text = "▶  " + e.b.text;
        updFav();
        say("Outil « " + e.label + " » (" + SECTIONS[e.sec] + ") : règle-le puis clique sur ▶ en bas.");
    }
    eFind.onChanging = function () {
        var q = pkNorm(trim(val(eFind))), n = 0;
        ddFind.LOCK = true; ddFind.removeAll(); ddFind.MAP = [];
        if (q.length < 2) ddFind.add("item", "(tape un mot ci-dessus)");
        else {
            for (var i = 0; i < ALLB.length && n < 40; i++) {
                var e = ALLB[i], hay = pkNorm(e.label + " " + SECTIONS[e.sec] + " " + (e.b.helpTip || ""));
                if (hay.indexOf(q) >= 0) { ddFind.MAP.push(e); n++; }
            }
            ddFind.add("item", n ? n + " outil" + (n > 1 ? "s" : "") + " : choisis" : "(aucun outil pour « " + trim(val(eFind)) + " »)");
            for (var m = 0; m < ddFind.MAP.length; m++) ddFind.add("item", ddFind.MAP[m].label + "   ·  " + SECTIONS[ddFind.MAP[m].sec]);
        }
        ddFind.selection = 0; ddFind.LOCK = false;
    };
    ddFind.onChange = function () {
        if (ddFind.LOCK || !ddFind.selection || ddFind.selection.index == 0 || !ddFind.MAP) return;
        var e = ddFind.MAP[ddFind.selection.index - 1]; if (e) goTo(e);
    };
    ddFav.onChange = function () {
        if (ddFav.LOCK || !ddFav.selection || ddFav.selection.index == 0) return;
        var e = findKey(FAVS[ddFav.selection.index - 1]);
        if (e) goTo(e); else say("Ce favori n'existe plus dans cette version.", true);
    };
    bFav.onClick = function () {
        var e = mainB && mainB.target ? findBtn(mainB.target) : null;
        if (!e) { say("Choisis d'abord un outil (le bouton ▶ en bas).", true); return; }
        var k = bKey(e), out = [], had = false;
        for (var i = 0; i < FAVS.length; i++) { if (FAVS[i] == k) had = true; else out.push(FAVS[i]); }
        if (!had) out.push(k);
        FAVS = out; saveStr("favs", FAVS.join("\n")); favFill(); updFav();
        say(had ? "« " + e.label + " » retiré des favoris." : "« " + e.label + " » ajouté aux favoris.");
    };
    var gp = w.add("panel", undefined, "Palette de la video (utilisee par tous les outils)"); gp.orientation = "column"; gp.alignChildren = ["fill", "top"]; gp.margins = [8, 14, 8, 6]; gp.spacing = 3;
    var gpr = gp.add("group"); gpr.alignChildren = ["left", "center"];
    var sw1 = swatch(gpr, "c1", [0.10, 0.06, 0.20], "Couleur 1");
    var sw2 = swatch(gpr, "c2", [0.48, 0.17, 1.0], "Couleur 2");
    var swA = swatch(gpr, "acc", [1.0, 0.82, 0.1], "Accent");
    sw1.helpTip = "Couleur 1 : fonds animes (couleur 1), volets, barres de fenetre, fond des dialogues 'Palette'.";
    sw2.helpTip = "Couleur 2 : motifs des fonds, deco, 2e couleur des volets, panneau gauche du VS.";
    swA.helpTip = "Accent : textes et mots cles, contours, titres, cartes, cercles / fleches, etiquettes.";
    // (v5.4) code hexa + pipette pour la couleur choisie
    var ghx = gp.add("group"); ghx.alignChildren = ["left", "center"]; ghx.spacing = 4;
    var ddHx = ghx.add("dropdownlist", undefined, ["Couleur 1", "Couleur 2", "Accent"]); ddHx.selection = 2; ddHx.preferredSize = [86, -1];
    ddHx.helpTip = "Couleur modifiee par le code hexa et la pipette.";
    var eHx = ghx.add("edittext", undefined, ""); eHx.characters = 8;
    eHx.helpTip = "Code couleur hexa (ex. #FFD11A ou FFD11A) puis Entree.";
    var bPip = ghx.add("button", undefined, "Pipette"); bPip.preferredSize = [62, -1];
    bPip.helpTip = "Pipette native After Effects (lit l'image affichee, effets et looks compris).\n1er clic : cree le calque d'aide MK Pipette.\nClique l'icone pipette dans ses Controles d'effets, puis l'image.\n2e clic : la couleur est prise et le calque d'aide supprime.";
    function hxSw() { return [sw1, sw2, swA][ddHx.selection ? ddHx.selection.index : 2]; }
    function hxShow() { try { eHx.text = rgbHex(hxSw().col); } catch (e) {} }
    function hxSet(col) {
        var b = hxSw(); b.col = col; saveCol(["c1", "c2", "acc"][ddHx.selection ? ddHx.selection.index : 2], col); redraw(b); hxShow();
    }
    ddHx.onChange = hxShow;
    eHx.onChange = function () {
        var col = hexRgb(eHx.text);
        if (!col) { say("Code hexa invalide : ecris 6 caracteres 0-9 / A-F (ex. #FFD11A).", true); hxShow(); return; }
        hxSet(col); say((ddHx.selection ? ddHx.selection.text : "Couleur") + " = " + rgbHex(col));
    };
    bPip.onClick = function () {
        var c = comp(); if (!c) return;
        app.beginUndoGroup(APPNAME + " - pipette");
        try {
            var r = pipetteSample(c);
            if (r.created) say("Etape 2/2 : dans Controles d'effets (calque MK Pipette), clique l'icone pipette a cote de la couleur, clique l'image, puis reclique sur Pipette.");
            else { hxSet(r.col); say((ddHx.selection ? ddHx.selection.text : "Couleur") + " = " + rgbHex(r.col) + " (prise sur " + r.layer + ")"); }
        } catch (e) { say(String(e.message || e), true); }
        app.endUndoGroup();
    };
    sw1.onColor = sw2.onColor = swA.onColor = hxShow;
    hxShow();
    var gpn = gp.add("statictext", undefined, "1 : fonds, volets.  2 : motifs, deco.  Accent : textes, contours, titres.", { multiline: true });
    gpn.preferredSize = [230, 28];
    try { gpn.graphics.font = ScriptUI.newFont(gpn.graphics.font.name, "REGULAR", 10); } catch (e) {}
    function PAL() { return { c1: sw1.col, c2: sw2.col, acc: swA.col }; }
    function hex(h) { return [parseInt(h.substr(1, 2), 16) / 255, parseInt(h.substr(3, 2), 16) / 255, parseInt(h.substr(5, 2), 16) / 255]; }
    function redraw(c) { try { c.hide(); c.show(); } catch (e) {} }
    function setPal(c1, c2, acc) {
        sw1.col = c1; sw2.col = c2; swA.col = acc;
        saveCol("c1", c1); saveCol("c2", c2); saveCol("acc", acc);
        redraw(sw1); redraw(sw2); redraw(swA);
        try { hxShow(); } catch (e) {}
    }
    var PALETTES = [["Violet Signal", "#1A1030", "#7B2FF7", "#FFC800"], ["Game Boy", "#0F380F", "#306230", "#9BBC0F"],
        ["Pok\u00e9mon N&B", "#151515", "#EDEDED", "#E63946"], ["N\u00e9on", "#0B0221", "#FF2BD6", "#00F0FF"], ["Monochrome", "#111111", "#5A5A5A", "#FFFFFF"]];
    var gpp = gp.add("group"); gpp.alignChildren = ["fill", "center"];
    gpp.add("statictext", undefined, "Palette :");
    var palNames = ["(choisir...)"]; for (var pi0 = 0; pi0 < PALETTES.length; pi0++) palNames.push(PALETTES[pi0][0]);
    var ddPal = gpp.add("dropdownlist", undefined, palNames); ddPal.selection = 0;
    ddPal.helpTip = "Palettes toutes pretes (Couleur 1 / Couleur 2 / Accent). Les pastilles restent cliquables pour ajuster.";
    ddPal.onChange = function () {
        if (!ddPal.selection || ddPal.selection.index == 0) return;
        var P0 = PALETTES[ddPal.selection.index - 1];
        setPal(hex(P0[1]), hex(P0[2]), hex(P0[3]));
        say("Palette " + P0[0] + " appliquee.");
        ddPal.selection = 0;
    };
    // prereglages : palette, Pokemon, terrain, plateforme, cases, duree -> JSON dans userData/VioletCypher
    function presetFile() { var d = new Folder(Folder.userData.fsName + "/VioletCypher"); if (!d.exists) d.create(); return new File(d.fsName + "/prereglages.json"); }
    function presetsRead() { var f = presetFile(), o = null; if (f.exists) { f.encoding = "UTF-8"; f.open("r"); o = jsonParse(f.read()); f.close(); } return o || {}; }
    function presetsWrite(o) { var f = presetFile(); f.encoding = "UTF-8"; f.open("w"); f.write(jsonStr(o)); f.close(); }
    var gpr2 = gp.add("group"); gpr2.alignChildren = ["fill", "center"];
    gpr2.add("statictext", undefined, "Pr\u00e9r\u00e9glage :");
    var ddPre = gpr2.add("dropdownlist"); ddPre.helpTip = "Recharge palette, Pokemon, terrain, plateforme, cases a cocher et duree.";
    var bPreS = gpr2.add("button", undefined, "Sauver"); bPreS.preferredSize = [52, -1]; bPreS.helpTip = "Enregistre les reglages actuels sous un nom.";
    var bPreD = gpr2.add("button", undefined, "Suppr."); bPreD.preferredSize = [48, -1]; bPreD.helpTip = "Supprime le prereglage choisi.";
    function presetsFill(keep) {
        var o = presetsRead(), k; ddPre.removeAll(); ddPre.add("item", "(aucun)");
        for (k in o) if (o.hasOwnProperty(k)) ddPre.add("item", k);
        var sel = 0; for (var i = 0; i < ddPre.items.length; i++) if (ddPre.items[i].text == keep) sel = i;
        ddPre.LOCK = true; ddPre.selection = sel; ddPre.LOCK = false;
    }
    function selText(d) { return (d && d.selection) ? d.selection.text : ""; }
    function selIdx(d) { return (d && d.selection) ? d.selection.index : 0; }
    function presetGrab() {
        var r = { pal: { c1: sw1.col, c2: sw2.col, acc: swA.col }, dur: edur.text, txt: null };
        try {
            r.pko = selText(ddPO); r.pkj = selText(ddPJ); r.pkter = selIdx(ddPT); r.pkplat = selIdx(ddPP); r.pkcat = selIdx(ddPkCat);
            r.checks = { anim: cbPkA.value, shO: cbPkSO.value, shJ: cbPkSJ.value, tr: cbPkT.value, dlg: ddPkDlg.selection ? ddPkDlg.selection.index : 0, grp: cbPkG.value, tiers: cbPkTi.value };
        } catch (e) {}
        return r;
    }
    function presetApply(r) {
        if (r.pal) setPal(r.pal.c1, r.pal.c2, r.pal.acc);
        if (r.dur) { edur.text = r.dur; saveStr("dur", r.dur); }
        try {
            if (r.pko) saveStr("pko", r.pko); if (r.pkj) saveStr("pkj", r.pkj);
            if (r.pkter !== undefined) saveStr("pkter", r.pkter); if (r.pkplat !== undefined) saveStr("pkplat", r.pkplat);
            setVal(eQO, ""); setVal(eQJ, ""); pkRefresh(false);
            if (r.pkcat !== undefined) ddPkCat.selection = r.pkcat;
            var c = r.checks || {};
            if (c.anim !== undefined) { cbPkA.value = c.anim; cbPkSO.value = c.shO; cbPkSJ.value = c.shJ; cbPkT.value = c.tr; ddPkDlg.selection = (c.dlg === true) ? 0 : (c.dlg === false ? 2 : (c.dlg || 0)); cbPkG.value = c.grp; cbPkTi.value = c.tiers; }
        } catch (e) {}
    }
    ddPre.onChange = function () {
        if (ddPre.LOCK || !ddPre.selection || ddPre.selection.index == 0) return;
        var o = presetsRead(), n = ddPre.selection.text;
        if (o[n]) { presetApply(o[n]); say("Prereglage \"" + n + "\" charge."); }
    };
    bPreS.onClick = function () {
        var cur = (ddPre.selection && ddPre.selection.index > 0) ? ddPre.selection.text : "";
        var n = prompt("Nom du prereglage :", cur || "Mon reglage");
        if (!n) return; n = trim(n); if (!n) return;
        try { var o = presetsRead(); o[n] = presetGrab(); presetsWrite(o); presetsFill(n); say("Prereglage \"" + n + "\" enregistre."); }
        catch (e) { say("Impossible d'enregistrer le prereglage : " + e, true); }
    };
    bPreD.onClick = function () {
        if (!ddPre.selection || ddPre.selection.index == 0) { say("Choisis d'abord un prereglage a supprimer.", true); return; }
        var n = ddPre.selection.text;
        if (!confirm("Supprimer le prereglage \"" + n + "\" ?")) return;
        var o = presetsRead(); delete o[n]; presetsWrite(o); presetsFill(""); say("Prereglage \"" + n + "\" supprime.");
    };
    try { presetsFill(""); } catch (e) {}

    // --- texte commun + duree
    var gt = w.add("panel", undefined, "Texte  (1 ligne = 1 element)"); gt.alignChildren = ["fill", "top"]; gt.margins = [8, 14, 8, 8];
    var et = gt.add("edittext", undefined, loadStr("txt", "On va le finir ce jeu !\rNan...."), { multiline: true, wantReturn: true });
    et.preferredSize = [230, 64];
    et.onChange = function () { saveStr("txt", et.text); };
    var gd = gt.add("group"); gd.alignChildren = ["left", "center"];
    gd.add("statictext", undefined, "Duree (s) :");
    var edur = gd.add("edittext", undefined, loadStr("dur", "1.5")); edur.characters = 4;
    edur.onChange = function () { saveStr("dur", edur.text); };
    gd.add("statictext", undefined, "Police :");
    var efont = gd.add("edittext", undefined, loadStr("font", "")); efont.characters = 10;
    var cbSfx = gt.add("checkbox", undefined, "Bruitage auto (sons Assets trash)"); cbSfx.value = loadStr("sfx", "0") == "1"; cbSfx.onClick = function () { saveStr("sfx", cbSfx.value ? "1" : "0"); };
    efont.helpTip = (function () { var t = "Optionnel : nom PostScript. Vide = automatique. Polices Numiss :"; for (var q = 0; q < FONT_NUMISS.length; q++) t += "\r" + FONT_NUMISS[q][0] + "  (" + FONT_NUMISS[q][1] + ")"; return t; })();
    efont.onChange = function () { saveStr("font", val(efont)); };
    ph(efont, "auto");
    function DUR() { return num(edur, 1.5); }
    function prep() { FONT_OVERRIDE = trim(val(efont)); }

    // --- sections
    var SECTIONS = ["Fonds animes", "Sous-titres", "Titres & textes", "Cadres", "Animations", "Transitions", "Looks", "Layouts", "Effets +", "Chat & RPG", "Evolution & combat (tes images)", "Pokemon", "Bonus", "Premiere / export"].concat(V2_SECTIONS);
    // onglets (v5.2) : chaque onglet regroupe des sections existantes (indices dans SECTIONS)
    var TABS = [["G\u00e9n\u00e9ral", [0, 3, 7, 6, 13]], ["Pok\u00e9mon", [11, 10, 9]], ["Transitions", [5, 4]], ["Textes", [1, 2]], ["Effets", [8, 12]], ["Nouveaux", [14, 15, 16, 17]], ["Catalogue 6", [18, 19, 20]], ["Catalogue 7", [22, 23, 24, 25, 26]], ["Numiss", [27]], ["Briques", [28]], ["Motion", [29]]];
    var tp = w.add("tabbedpanel"); tp.alignChildren = ["fill", "top"];
    var TABDD = [];
    for (var ti0 = 0; ti0 < TABS.length; ti0++) {
        var tb = tp.add("tab", undefined, TABS[ti0][0]); tb.alignChildren = ["fill", "top"]; tb.margins = [6, 8, 6, 4];
        var nms = []; for (var tj = 0; tj < TABS[ti0][1].length; tj++) nms.push(SECTIONS[TABS[ti0][1][tj]]);
        var tg0 = tb.add("group"); tg0.alignChildren = ["fill", "center"];
        tg0.add("statictext", undefined, "Section :");
        var tdd = tg0.add("dropdownlist", undefined, nms); tdd.alignment = ["fill", "center"]; tdd.tabNo = ti0;
        tdd.helpTip = "Outils de l'onglet " + TABS[ti0][0];
        TABDD.push(tdd);
    }
    var PRIMARY = [], FIRSTB = [], CURSEC = 0, mainB = null, PKPRIM = [], ALLB = [];   // ALLB : tous les boutons d'outil (recherche / favoris)
    var stack = w.add("group"); stack.orientation = "stack"; stack.alignChildren = ["fill", "top"];
    var secs = [];
    function sec() { var g = stack.add("group"); g.orientation = "column"; g.alignChildren = ["fill", "top"]; g.spacing = 4; secs.push(g); return g; }
    function btn(p, label, f, tip) {
        var b = p.add("button", undefined, label); b.onClick = f; b.helpTip = tip || label;
        var k = secs.length - 1; if (k >= 0 && !FIRSTB[k]) FIRSTB[k] = b;
        if (k >= 0) ALLB.push({ b: b, label: label, sec: k });
        if (k >= 0 && !PRIMARY[k] && /^(Creer|Cr\u00e9er|Combat|Evolution|Appliquer|Ajouter|Generer|Importer)/i.test(label)) PRIMARY[k] = b;
        return b;
    }
    function row(p, label) { var g = p.add("group"); g.alignChildren = ["left", "center"]; if (label) g.add("statictext", undefined, label); return g; }
    function note(p, txt) {   // passe a la ligne, hauteur selon la longueur (aucun texte tronque)
        var s = p.add("statictext", undefined, txt, { multiline: true });
        s.preferredSize = [230, Math.max(1, Math.ceil(String(txt).length / 36)) * 15 + 2]; s.alignment = ["fill", "top"];
        return s;
    }

    // 1 Fonds
    var s1 = sec();
    var r1 = row(s1, "Motif :");
    var ddBg = r1.add("dropdownlist", undefined, ["Damier", "Rayures", "Pois", "Grille", "Rayons", "Damier etoiles"]); ddBg.selection = 0;
    btn(s1, "Creer le fond anime", run("fond", function () { var c = comp(); if (!c) return; if (ddBg.selection.text == "Damier etoiles") v2Halftone(c, PAL(), { L: lines(et.text), sel: v2Arr(c.selectedLayers), dur: DUR(), start: c.time }); else bgPattern(c, ddBg.selection.text, sw1.col, sw2.col); }),
        "Couleurs 1/2 de la palette. Ensuite : Controles d'effets > MK Taille, Vitesse, Direction, Rotation, Inclinaison 3D, Flou, Vignette, Tunnel.");
    note(s1, "Tout se regle apres coup dans Controles d'effets (MK ...). Astuce : Rotation 45 = losanges, Tunnel = cercles / vortex.");

    // 2 Sous-titres
    var s2 = sec();
    var r2a = row(s2, "Style :");
    var ddSt = r2a.add("dropdownlist", undefined, ["Gras contour", "Boite couleur", "Pixel", "Propre", "Reaction (italique)"]); ddSt.selection = 0;
    var r2b = row(s2, "Anim :");
    var ddAn = r2b.add("dropdownlist", undefined, ["Pop", "Glisse", "Mot a mot", "Machine a ecrire"]); ddAn.selection = 0;
    var r2c = row(s2, "Hauteur % :");
    var eY = r2c.add("edittext", undefined, "auto"); eY.characters = 4;
    r2c.add("statictext", undefined, "Mots/s :");
    var eW = r2c.add("edittext", undefined, "5"); eW.characters = 3;
    var r2d = row(s2, "Mots cles :");
    var eK = r2d.add("edittext", undefined, loadStr("keys", "")); eK.characters = 16;
    eK.onChange = function () { saveStr("keys", val(eK)); };
    ph(eK, "ex. GG, gagner");
    eK.helpTip = "Separes par des virgules : ils prennent la couleur Accent.";
    var spPanel = s2.add("panel", undefined, "Personnes (ligne  \"2: texte\"  ou  \"Nom: texte\")"); spPanel.alignChildren = ["fill", "top"]; spPanel.margins = [8, 14, 8, 6];
    var SPDEF = [[0.12, 0.12, 0.45], [0.35, 0.08, 0.12], [0.48, 0.17, 1.0], [0.1, 0.55, 0.35]];
    var SPN = [], SPC = [];
    for (var i = 0; i < 4; i++) {
        var rr = spPanel.add("group"); rr.alignChildren = ["left", "center"];
        var en = rr.add("edittext", undefined, loadStr("spn" + i, "Personne " + (i + 1))); en.characters = 11;
        (function (k, e) { e.onChange = function () { saveStr("spn" + k, e.text); }; })(i, en);
        SPN.push(en);
        SPC.push(swatch(rr, "spc" + i, SPDEF[i], String(i + 1)));
    }
    function speakerOf(line) {
        var m = String(line).match(/^\s*([^:]{1,24}?)\s*:\s*(.+)$/);
        if (m) {
            var k = trim(m[1]);
            if (/^[1-4]$/.test(k)) return { sp: parseInt(k, 10) - 1, txt: m[2] };
            for (var i = 0; i < 4; i++) if (trim(SPN[i].text).toLowerCase() == k.toLowerCase()) return { sp: i, txt: m[2] };
        }
        return { sp: 0, txt: line };
    }
    function subOpts(start, dur, sp) {
        var st = ["gras", "boite", "pixel", "propre", "reaction"][ddSt.selection.index];
        var an = ["pop", "glisse", "motamot", "machine"][ddAn.selection.index];
        var y = parseFloat(eY.text);
        return { style: st, anim: an, col: SPC[sp].col, keyCol: swA.col, keys: parseKeys(val(eK)), start: start, dur: dur, ypct: isNaN(y) ? 0 : y, wps: num(eW, 5) };
    }
    btn(s2, "Creer depuis le texte", run("sous-titres", function () {
        var c = comp(); if (!c) return; prep();
        var L = lines(et.text); if (!L.length) { say("Ecris le texte : une ligne = un sous-titre.", true); return; }
        var d = DUR(), t0 = c.time;
        for (var i = 0; i < L.length; i++) { var s = speakerOf(L[i]); subtitle(c, s.txt, subOpts(t0 + i * d, d, s.sp)); }
    }), "Un sous-titre par ligne, enchaines depuis la tete de lecture.");
    btn(s2, "Importer un fichier .srt", run("srt", function () {
        var c = comp(); if (!c) return; prep();
        var f = File.openDialog("Choisis un fichier de sous-titres .srt");
        if (!f) return;
        f.encoding = "UTF-8"; f.open("r"); var s = f.read(); f.close();
        var list = parseSRT(s);
        if (!list.length) { say("Aucun sous-titre trouve dans ce fichier.", true); return; }
        for (var i = 0; i < list.length; i++) { var sp = speakerOf(list[i].t); subtitle(c, sp.txt, subOpts(list[i].a, Math.max(0.2, list[i].b - list[i].a), sp.sp)); }
        say(list.length + " sous-titres crees.");
    }), "Exporte les sous-titres de Premiere (ou d'un outil auto) en .srt, puis importe-les ici.");

    // 3 Titres
    var s3 = sec();
    note(s3, "Utilise le champ Texte : ligne 1 / ligne 2. Couleur = Accent.");
    btn(s3, "Etiquette chapitre (coin)", run("chapitre", function () { var c = comp(); if (!c) return; prep(); var L = lines(et.text); chapterLabel(c, L[0] || "EXEMPLE", L[1] || "", swA.col, c.time, DUR() + 1.5); }),
        "Ex. ligne 1 \"JOUR 12\" (dernier mot colore), ligne 2 \"POV Pseudo\" (mots apres le 1er colores).");
    btn(s3, "Grand titre centre", run("titre", function () { var c = comp(); if (!c) return; prep(); var L = lines(et.text); bigTitle(c, L[0] || "EXEMPLE", L[1] || "", swA.col, c.time, DUR() + 1.5); }));
    btn(s3, "Mot impact", run("impact", function () { var c = comp(); if (!c) return; prep(); var L = lines(et.text); impactWord(c, L[0] || "EXEMPLE", swA.col, c.time, DUR()); }));
    btn(s3, "Carte commentaire", run("carte", function () { var c = comp(); if (!c) return; prep(); var L = lines(et.text); callout(c, L[0] || "EXEMPLE", L[1] || "exemple", swA.col, c.time, DUR() + 1.5); }),
        "Ligne 1 = en-tete (ex. VIEWER :), ligne 2 = message.");
    btn(s3, "Credit musique", run("musique", function () { var c = comp(); if (!c) return; prep(); var L = lines(et.text); musicCredit(c, L[0] || "exemple", swA.col, c.time, DUR() + 3); }));
    btn(s3, "Filigrane (pseudo)", run("filigrane", function () { var c = comp(); if (!c) return; prep(); var L = lines(et.text); watermark(c, L[0] || "EXEMPLE"); }));

    // 4 Cadres
    var s4 = sec();
    var r4 = row(s4, "Titre fenetre :");
    var eWin = r4.add("edittext", undefined, loadStr("win", "cam.exe")); eWin.characters = 12;
    eWin.onChange = function () { saveStr("win", eWin.text); };
    btn(s4, "Fenetre OS  (calque sel.)", run("fenetre", function () {
        var c = comp(); if (!c) return; var s = sel(c); if (!s) return; prep();
        for (var i = 0; i < s.length; i++) frameWindow(c, s[i], eWin.text, sw1.col);
    }), "Barre de titre + boutons. Couleur = Coul. 1.");
    btn(s4, "Carte arrondie + ombre  (calque sel.)", run("carte", function () {
        var c = comp(); if (!c) return; var s = sel(c); if (!s) return;
        for (var i = 0; i < s.length; i++) frameCard(c, s[i], swA.col);
    }), "Bord colore, coins arrondis, ombre, MK Inclinaison sur le calque. Couleur = Accent.");
    btn(s4, "Contour sticker  (PNG detoure sel.)", run("sticker", function () {
        var c = comp(); if (!c) return; var s = sel(c); if (!s) return;
        for (var i = 0; i < s.length; i++) frameSticker(c, s[i], WH);
    }), "Contour blanc epais facon autocollant (avatar, emoji, objet).");

    // 5 Animations
    var s5 = sec();
    var r5 = row(s5, "Direction :");
    var ddDir = r5.add("dropdownlist", undefined, ["Bas", "Haut", "Gauche", "Droite"]); ddDir.selection = 0;
    function eachSel(fn) { return function () { var c = comp(); if (!c) return; var s = sel(c); if (!s) return; for (var i = 0; i < s.length; i++) fn(c, s[i]); }; }
    btn(s5, "Pop elastique", run("pop", eachSel(function (c, L) { animPop(L); })));
    btn(s5, "Glisser depuis la direction", run("glisse", eachSel(function (c, L) { animSlide(L, ddDir.selection.text); })), "Entree avec rebond depuis le bord choisi.");
    btn(s5, "Flottement (idle)", run("flotte", eachSel(function (c, L) { animFloat(L); })));
    btn(s5, "Secousse (tete de lecture)", run("shake", eachSel(function (c, L) { animShake(c, L, 0.5); })));
    btn(s5, "Zoom punch (tete de lecture)", run("punch", eachSel(function (c, L) { animPunch(c, L, 1.25); })));
    btn(s5, "Zoom lent (Ken Burns)", run("kenburns", eachSel(function (c, L) { animKenBurns(L); })));

    // 6 Transitions
    var s6 = sec();
    var r6 = row(s6, "Direction :");
    var ddTd = r6.add("dropdownlist", undefined, ["Droite", "Gauche", "Bas", "Haut"]); ddTd.selection = 0;
    var r6b = row(s6, "Duree :");
    var eTd = r6b.add("edittext", undefined, "0.25"); eTd.characters = 4;
    note(s6, "Centree sur la tete de lecture : place-la sur la coupe.");
    btn(s6, "Whip (balayage flou)", run("whip", function () { var c = comp(); if (c) trWhip(c, ddTd.selection.text, num(eTd, 0.25)); }));
    var r6z = row(s6, "Zoom :");
    btn(r6z, "Radial", run("zoom radial", function () { var c = comp(); if (c) trZoomRadial(c, Math.max(0.2, num(eTd, 0.25) * 1.2), false); }), "Zoom traversant : le plan sortant grossit, le plan entrant arrive grossi. Flou de mouvement.");
    btn(r6z, "Tourbillon", run("tourbillon", function () { var c = comp(); if (c) trZoomRadial(c, Math.max(0.2, num(eTd, 0.25) * 1.2), true); }));
    btn(s6, "Volet 2 couleurs", run("volet", function () { var c = comp(); if (c) trWipe(c, ddTd.selection.text, sw1.col, sw2.col, Math.max(0.4, num(eTd, 0.5))); }));
    var r6c = row(s6, "Flash :");
    var ddFl = r6c.add("dropdownlist", undefined, FLASHES); ddFl.selection = 0;
    btn(r6c, "Creer", run("flash", function () { var c = comp(); if (c) trFlash(c, swA.col, num(eTd, 0.25), ddFl.selection.text); }), "Couleur = Accent (style Couleur). Modifiable ensuite : MK Couleur.");
    btn(s6, "Glitch", run("glitch", function () { var c = comp(); if (c) trGlitch(c, num(eTd, 0.25)); }), "Duree = champ Duree (0,25 s = coupe seche, 0,6 s et plus = glitch long). MK Intensite pour doser.");
    btn(s6, "Pixel", run("pixel", function () { var c = comp(); if (c) trPixel(c, num(eTd, 0.4)); }));

    // 7 Looks
    var s7 = sec();
    var r7 = row(s7, "Look :");
    var ddLk = r7.add("dropdownlist", undefined, LOOKS); ddLk.selection = 0;
    btn(s7, "Appliquer (tete de lecture + duree)", run("look", function () { var c = comp(); if (c) look(c, ddLk.selection.text, swA.col, DUR()); }),
        "Calque d'effets. MK Intensite = force du look. Les looks (couleur) utilisent Accent.");
    note(s7, "Pour Premiere : utilise les LUT .cube fournies (Lumetri > Creative > Look).");

    // 8 Layouts
    var s8 = sec();
    note(s8, "Fonctionne sur les calques selectionnes, dans n'importe quel format (16:9, 9:16, carre).");
    btn(s8, "Ecran partage (2 calques)", run("split", function () { var c = comp(); if (!c) return; var s = sel(c); if (!s) return; layoutSplit(c, s, swA.col); }), "Cote a cote en 16:9, l'un sur l'autre en 9:16. Separateur couleur Accent.");
    var r8g = row(s8, "Grille :");
    var ddGr = r8g.add("dropdownlist", undefined, ["Plein ecran (2 a 4)", "Appel video (2 a 6)"]); ddGr.selection = 0;
    btn(r8g, "Creer", run("grille", function () { var c = comp(); if (!c) return; var s = sel(c); if (!s) return; if (ddGr.selection.index == 1) v2CallGrid(c, PAL(), { L: lines(et.text), sel: v2Arr(s), dur: DUR(), start: c.time }); else layoutGrid(c, s, swA.col); }), "Plein ecran : cases jointives + separateurs Accent. Appel video : cases arrondies 16:9, case avatar si une place reste vide.");
    var r8a = row(s8, "Incrustation :");
    var ddCo = r8a.add("dropdownlist", undefined, CORNERS); ddCo.selection = 0;
    btn(r8a, "Placer", run("pip", eachSel(function (c, L) { layoutPip(c, L, ddCo.selection.text, swA.col); })), "Petite fenetre dans le coin + carte arrondie.");
    btn(s8, "Bandes cinema", run("cine", function () { var c = comp(); if (c) letterbox(c); }), "MK Hauteur % pour regler. Entree / sortie animees.");
    btn(s8, "Fond flou 16:9 -> 9:16 (calque sel.)", run("blurfill", eachSel(function (c, L) { blurFill(c, L); })));
    btn(s8, "Remplir l'ecran (calque sel.)", run("fill", eachSel(function (c, L) { fitLayer(c, L, "fill"); })));
    btn(s8, "Ajuster en largeur (calque sel.)", run("fitw", eachSel(function (c, L) { fitLayer(c, L, "width"); })));

    // 10 Effets +
    var s10 = sec();
    note(s10, "Debut = tete de lecture, duree = Duree. Si un calque est selectionne, l'effet se place dessus.");
    btn(s10, "Lignes de vitesse (manga)", run("lignes", function () { var c = comp(); if (c) speedLines(c, WH, c.time, DUR()); }),
        "Lignes qui convergent et scintillent. MK Zone libre, Epaisseur, Densite, Vitesse, Couleur.");
    var r10a = row(s10, "Dessin :");
    btn(r10a, "Cercle", run("cercle", function () { var c = comp(); if (c) circleMark(c, swA.col, c.time, DUR() + 1); }), "Cercle trace a la main (couleur Accent).");
    var ddArw = r10a.add("dropdownlist", undefined, ["Fleche dessinee", "Fleche + etiquette"]); ddArw.selection = 0;
    btn(r10a, "Fleche", run("fleche", function () { var c = comp(); if (!c) return; prep(); if (ddArw.selection.index == 1) v2ArrowLabel(c, PAL(), { L: lines(et.text), sel: v2Arr(c.selectedLayers), dur: DUR(), start: c.time }); else arrowMark(c, swA.col, c.time, DUR() + 1); }), "Pointe vers le calque selectionne. Avec etiquette : ligne 1 du Texte.");
    var r10b = row(s10, "Censure :");
    var TIPC = "Selectionne la FORME (calque de forme) qui couvre la zone a cacher. Sans selection, une forme 'MK Zone censure' est creee : modifie-la ou anime-la.";
    btn(r10b, "Pixel", run("censure pixel", function () { var c = comp(); if (c) censorShape(c, "pixel", c.time, DUR()); }), TIPC);
    btn(r10b, "Flou", run("censure flou", function () { var c = comp(); if (c) censorShape(c, "flou", c.time, DUR()); }), TIPC);
    btn(r10b, "Noir", run("censure noir", function () { var c = comp(); if (c) censorShape(c, "noir", c.time, DUR()); }), TIPC);
    btn(s10, "Projecteur (focus sur une zone)", run("projecteur", function () { var c = comp(); if (c) spotlight(c, c.time, DUR() + 1); }),
        "Assombrit tout sauf un cercle. Deplace MK Centre dans la compo.");
    var cbShift = s10.add("checkbox", undefined, "Arret sur image : decaler la suite");
    cbShift.value = true;
    btn(s10, "Arret sur image + nom  (video sel.)", run("arret", function () {
        var c = comp(); if (!c) return; var s = sel(c); if (!s) return; prep();
        var L = lines(et.text);
        for (var i = 0; i < s.length; i++) freezeFrame(c, s[i], L[0] || "", swA.col, DUR(), cbShift.value);
    }), "Fige l'image a la tete de lecture (zoom, desature, flash). Nom = ligne 1 du Texte (vide = pas de nom).");
    btn(s10, "Barre de progression", run("progression", function () { var c = comp(); if (c) progressBar(c, swA.col); }));
    var r10c = row(s10, "Explosion :");
    btn(r10c, "Confettis", run("confettis", function () { var c = comp(); if (c) burst(c, PAL(), c.time, DUR() + 1, "confettis"); }));
    btn(r10c, "Etincelles", run("etincelles", function () { var c = comp(); if (c) burst(c, PAL(), c.time, DUR(), "etincelles"); }));
    btn(s10, "Neon (calque sel.)", run("neon", eachSel(function (c, L) { neonGlow(c, L, swA.col); })), "Halo colore colle au calque. MK Scintillement = neon qui gresille.");

    // 11 Chat & RPG
    var s11 = sec();
    var pch = s11.add("panel", undefined, "Chat de stream  (Texte : \"Pseudo: message\")"); pch.alignChildren = ["fill", "top"]; pch.margins = [8, 14, 8, 6];
    var r11a = row(pch, "Ecart (s) :");
    var eCi = r11a.add("edittext", undefined, loadStr("chatgap", "0.9")); eCi.characters = 4;
    eCi.onChange = function () { saveStr("chatgap", eCi.text); };
    r11a.add("statictext", undefined, "Car./ligne :");
    var eCw = r11a.add("edittext", undefined, loadStr("chatwrap", "32")); eCw.characters = 3;
    eCw.onChange = function () { saveStr("chatwrap", eCw.text); };
    var r11b = row(pch);
    var cbBub = r11b.add("checkbox", undefined, "Bulles"); cbBub.value = true;
    var cbBdg = r11b.add("checkbox", undefined, "Badges"); cbBdg.value = true;
    function chatItems(str) {
        var L = lines(str), out = [];
        for (var i = 0; i < L.length; i++) {
            var m = L[i].match(/^\s*([^:]{1,25}?)\s*:\s*(.+)$/);
            var u = m ? trim(m[1]) : "viewer", msg = m ? m[2] : L[i], col = null;
            for (var k = 0; k < 4; k++) if (trim(SPN[k].text).toLowerCase() == u.toLowerCase()) col = SPC[k].col;
            out.push({ user: u, msg: msg, col: col || nameColor(u) });
        }
        return out;
    }
    btn(pch, "Creer le chat", run("chat", function () {
        var c = comp(); if (!c) return; prep();
        var it = chatItems(et.text);
        if (!it.length) { say("Ecris les messages dans Texte : une ligne = un message, ex.  Niro: GG !", true); return; }
        chatStack(c, it, { start: c.time, interval: num(eCi, 0.9), hold: Math.max(2, DUR() + 1), bg: [0.09, 0.08, 0.12],
            badge: cbBdg.value, bubble: cbBub.value, wrap: Math.round(num(eCw, 32)), pos: [c.width * 0.03, c.height * 0.9] });
    }), "Les messages s'empilent comme un vrai chat. Couleur du pseudo = couleur de la Personne (section Sous-titres) si le nom correspond, sinon automatique. Deplace / redimensionne le calque MK Chat.");

    btn(pch, "Messages individuels (1 bulle a la fois)", run("chat solo", function () {
        var c = comp(); if (!c) return; prep();
        var it = chatItems(et.text);
        if (!it.length) { say("Ecris les messages dans Texte : une ligne = un message, ex.  Niro: GG !", true); return; }
        chatSingle(c, it, { start: c.time, dur: Math.max(1, DUR() + 0.5), bg: [0.09, 0.08, 0.12], badge: cbBdg.value, wrap: Math.round(num(eCw, 32)) });
    }), "Chaque ligne devient une bulle seule (pop), qui reste Duree + 0,5 s. Chaque bulle a son calque MK Chat.");
    var prp = s11.add("panel", undefined, "Jeu retro (RPG)"); prp.alignChildren = ["fill", "top"]; prp.margins = [8, 14, 8, 6];
    var r11c = row(prp, "Nom :");
    var eNm = r11c.add("edittext", undefined, loadStr("rpgname", "PSEUDO")); eNm.characters = 14;
    eNm.onChange = function () { saveStr("rpgname", eNm.text); };
    btn(prp, "Transition rencontre (sur la coupe)", run("rencontre", function () { var c = comp(); if (c) rpgEncounter(c, sw1.col, Math.max(0.8, DUR() * 0.8)); }),
        "Flashs puis bandes qui se ferment sur la coupe et se rouvrent. Couleur = Coul. 1.");
    btn(prp, "Silhouette + revelation (calque sel.)", run("silhouette", function () {
        var c = comp(); if (!c) return; var s = sel(c); if (!s) return; prep();
        for (var i = 0; i < s.length; i++) silhouetteReveal(c, s[i], swA.col, DUR(), trim(eNm.text));
    }), "Le calque (PNG detoure) devient une silhouette sur des rayons, puis se revele apres Duree (s) avec un flash et le Nom.");
    var r11d = row(prp, "Style dialogue :");
    var ddDs = r11d.add("dropdownlist", undefined, DIALOG_STYLES); ddDs.selection = 0;
    btn(prp, "Boite de dialogue (1 ligne = 1 bulle)", run("dialogue", function () {
        var c = comp(); if (!c) return; prep();
        var L = lines(et.text); if (!L.length) { say("Ecris le dialogue dans Texte.", true); return; }
        rpgDialog(c, L, PAL(), c.time, Math.max(1, DUR() + 1), ddDs.selection.text);
    }), "Texte machine a ecrire, fleche qui rebondit a la fin de chaque bulle.");

    // 12 Evolution & combat
    var s12 = sec();
    var plb = s12.add("panel", undefined, "Bibliotheque (tes images)"); plb.alignChildren = ["fill", "top"]; plb.margins = [8, 14, 8, 6];
    var libTxt = plb.add("statictext", undefined, "", { truncate: "middle" }); libTxt.preferredSize = [230, 18];
    var r12a = row(plb);
    var PERSOS = [], TERFILES = [];
    var ddPA, ddPB, ddTr, eNA, eNB;
    function fillDD(dd, items, keep) {
        dd.removeAll();
        var idx = 0, i;
        for (i = 0; i < items.length; i++) { dd.add("item", items[i]); if (items[i] == keep) idx = i; }
        if (!items.length) dd.add("item", "(vide)");
        dd.selection = idx;
    }
    function refreshLib() {
        ensureLib();
        PERSOS = libFiles("Persos"); TERFILES = libFiles("Terrains");
        var pn = [], tn = [], i;
        for (i = 0; i < PERSOS.length; i++) pn.push(libLabel(PERSOS[i], "Persos"));
        for (i = 0; i < TERRAIN_NAMES.length; i++) tn.push(TERRAIN_NAMES[i]);
        for (i = 0; i < TERFILES.length; i++) tn.push("Image : " + baseName(TERFILES[i]));
        fillDD(ddPA, pn, loadStr("pa", ""));
        fillDD(ddPB, pn, loadStr("pb", pn.length > 1 ? pn[1] : ""));
        fillDD(ddTr, tn, loadStr("ter", "Prairie"));
        libTxt.text = libRoot().fsName;
        libTxt.helpTip = libRoot().fsName + "\n" + PERSOS.length + " perso(s), " + TERFILES.length + " terrain(s) image";
    }
    btn(r12a, "Dossier...", function () {
        var f = Folder.selectDialog("Choisis le dossier bibliotheque (il contiendra Persos et Terrains)");
        if (f) { saveStr("lib", f.fsName); refreshLib(); }
    }, "Change le dossier bibliotheque.");
    btn(r12a, "Ouvrir", function () { ensureLib(); libRoot().execute(); }, "Ouvre le dossier : mets tes PNG detoures dans Persos, tes decors dans Terrains.");
    btn(r12a, "Actualiser", function () { refreshLib(); });
    var r12b = row(s12, "Perso A :"); ddPA = r12b.add("dropdownlist"); ddPA.preferredSize = [160, -1];
    var r12c = row(s12, "Perso B :"); ddPB = r12c.add("dropdownlist"); ddPB.preferredSize = [160, -1];
    var r12d = row(s12, "Terrain :"); ddTr = r12d.add("dropdownlist"); ddTr.preferredSize = [160, -1];
    var r12e = row(s12, "Nom A :");
    eNA = r12e.add("edittext", undefined, loadStr("na", "")); eNA.characters = 8;
    r12e.add("statictext", undefined, "B :");
    eNB = r12e.add("edittext", undefined, loadStr("nb", "")); eNB.characters = 8;
    eNA.onChange = function () { saveStr("na", val(eNA)); };
    eNB.onChange = function () { saveStr("nb", val(eNB)); };
    ph(eNA, "nom A"); ph(eNB, "nom B");
    ddPA.onChange = function () { if (ddPA.selection && PERSOS.length) { saveStr("pa", ddPA.selection.text); setVal(eNA, ddPA.selection.text.toUpperCase()); saveStr("na", val(eNA)); } };
    ddPB.onChange = function () { if (ddPB.selection && PERSOS.length) { saveStr("pb", ddPB.selection.text); setVal(eNB, ddPB.selection.text.toUpperCase()); saveStr("nb", val(eNB)); } };
    ddTr.onChange = function () { if (ddTr.selection) saveStr("ter", ddTr.selection.text); };
    var r12f = row(s12);
    var cbPix = r12f.add("checkbox", undefined, "Pixel art net"); cbPix.value = loadStr("pix", "1") == "1";
    cbPix.onClick = function () { saveStr("pix", cbPix.value ? "1" : "0"); };
    var cbDlg = r12f.add("checkbox", undefined, "Dialogue"); cbDlg.value = true;
    var r12g = row(s12);
    var cbFlip = r12g.add("checkbox", undefined, "Retourner A"); cbFlip.value = false;
    var cbGrp = r12g.add("checkbox", undefined, "Pre-compo"); cbGrp.value = true;
    function monOpts() {
        if (!PERSOS.length) {
            say("Ta bibliotheque est vide.\nMets des images PNG detourees (fond transparent) dans :\n" + libRoot().fsName + "\\Persos\npuis clique Actualiser.");
            return null;
        }
        var ti = ddTr.selection ? ddTr.selection.index : 0;
        return {
            fileA: PERSOS[ddPA.selection ? ddPA.selection.index : 0], fileB: PERSOS[ddPB.selection ? ddPB.selection.index : 0],
            terrain: ti < TERRAIN_NAMES.length ? TERRAIN_NAMES[ti] : "", terrainFile: ti >= TERRAIN_NAMES.length ? TERFILES[ti - TERRAIN_NAMES.length] : null,
            nameA: trim(val(eNA)) || "A", nameB: trim(val(eNB)) || "B",
            pixel: cbPix.value, dialog: cbDlg.value, flip: cbFlip.value, group: cbGrp.value, encounter: true, dur: DUR() + 5
        };
    }
    btn(s12, "Evolution  (A devient B)", run("evolution", function () { var c = comp(); if (!c) return; prep(); var o = monOpts(); if (o) evolution(c, PAL(), o); }),
        "~7,5 s depuis la tete de lecture : A brille, alterne avec B de plus en plus vite, flash, B apparait sur des rayons + etincelles.");
    btn(s12, "Scene de combat  (A contre B)", run("combat", function () { var c = comp(); if (!c) return; prep(); var o = monOpts(); if (o) battleScene(c, PAL(), o); }),
        "Transition rencontre, terrain a 2 plateformes, A pres / B loin, 2 barres de PV, dialogue. Duree = Duree + 5 s.");
    btn(s12, "Terrain seul", run("terrain", function () {
        var c = comp(); if (!c) return;
        var ti = ddTr.selection ? ddTr.selection.index : 0;
        var o = { terrain: ti < TERRAIN_NAMES.length ? TERRAIN_NAMES[ti] : "", terrainFile: ti >= TERRAIN_NAMES.length ? TERFILES[ti - TERRAIN_NAMES.length] : null };
        buildTerrain(c, o, PAL(), [{ x: c.width * 0.27, y: c.height * 0.86, w: c.width * 0.46, h: c.height * 0.12 }, { x: c.width * 0.72, y: c.height * 0.5, w: c.width * 0.34, h: c.height * 0.09 }], 0, c.duration);
    }), "Decor seul (toute la duree), a mettre sous tes calques.");
    refreshLib();

    // 13 Pokemon (tes packs) : 1) mode  2) Pokemon  3) decor (plateforme(s) / fond)  4) texte et options  -> Valider
    //   Base       : un Pokemon -> sa plateforme
    //   Apparition : un Pokemon -> sa plateforme (avec entree Pop / Glisser)
    //   Evolution  : Pokemon de base -> son evolution -> UNE plateforme + le fond -> texte
    //   Combat     : 2 Pokemon -> 2 plateformes + le fond -> texte
    //   Barres PV  : barres de vie seules
    // seuls les champs utiles au mode choisi sont affiches (les autres ne prennent pas de place)
    var s13 = sec();
    function pkShow(g, on) {
        g.visible = on; g.maximumSize = on ? [10000, 10000] : [0, 0];
        // un element masque au demarrage garde une taille nulle quand on le reaffiche (ex. bouton Valider) :
        // on lui fait recalculer sa taille (sauf menus / champs / vignettes, qui ont une largeur imposee)
        if (on && !g.fixedPS && g.type != "dropdownlist" && g.type != "edittext") try { g.preferredSize = [-1, -1]; } catch (e) {}
    }
    function pkStep(txt) {
        var bx = s13.add("group"); bx.margins = 0; bx.alignChildren = ["left", "center"];   // dans un groupe : seuls les groupes reapparaissent en panneau ancre
        var s = bx.add("statictext", undefined, txt); s.box = bx;
        try { s.graphics.font = ScriptUI.newFont(s.graphics.font.name, "BOLD", 12); } catch (e) {}
        return s;
    }
    var PKO = [], PKJ = [];
    var ddPO, ddPJ, ddPT, ddPP, eQO, eQJ, pkPath = null;
    // ---- 1) mode
    pkStep("①  Que veux-tu créer ?");
    var r13k = row(s13);
    var PKCAT = ["Base (Pokémon + plateforme)", "Apparition (entrée animée)", "Evolution", "Combat", "Barres de PV seules"];
    var ddPkCat = r13k.add("dropdownlist", undefined, PKCAT); ddPkCat.preferredSize = [230, -1];
    ddPkCat.helpTip = "Le reste du panneau s'adapte au mode choisi.";
    // bouton Valider juste sous le mode : toujours visible, quelle que soit la hauteur du panneau (les boutons y sont ajoutes plus bas)
    var gVal = s13.add("group"); gVal.orientation = "column"; gVal.alignChildren = ["fill", "top"]; gVal.margins = [0, 2, 0, 4];
    // style des sprites : 3D HD (Pokemon 3D HD, rendu lisse), Pixel art (Pokemon Pixel art, Scale3x) ou Modeles 3D (Pokemon Modeles 3D)
    var rSprSty = s13.add("group"); rSprSty.alignChildren = ["left", "center"]; rSprSty.spacing = 6; rSprSty.margins = 0;
    rSprSty.add("statictext", undefined, "Style des sprites :");
    var PKSTY = ["hd", "pixel", "jeux"];
    var ddPkStyle = rSprSty.add("dropdownlist", undefined, ["3D HD (lisse)", "Pixel art (Noir/Blanc)", "Modèles 3D (jeux)"]);
    ddPkStyle.selection = loadStr("pkstyle", "hd") == "pixel" ? 1 : (loadStr("pkstyle", "hd") == "jeux" ? 2 : 0);
    ddPkStyle.helpTip = "3D HD : sprites Showdown / HOME lisses.\nPixel art : sprites Noir/Blanc animes, agrandis x3 en Scale3x (pixels nets, contours adoucis).\nModeles 3D (jeux) : modeles Epee/Bouclier, sinon 3DS (dossier 2 - Bibliotheque\\Pokemon Modeles 3D), vue de face.";
    ddPkStyle.onChange = function () {
        if (!ddPkStyle.selection) return;
        pkSetStyle(PKSTY[ddPkStyle.selection.index]);
        try { pkRefresh(true); say("Style des sprites : " + ddPkStyle.selection.text + " (" + pkRoot().name + ")"); } catch (e) { say("" + e, true); }
    };
    // pixel perfect : case (active / desactive le rendu au plus proche voisin) + correction des calques selectionnes
    var rPP = s13.add("group"); rPP.alignChildren = ["left", "center"]; rPP.spacing = 6; rPP.margins = 0;
    var cbPP = rPP.add("checkbox", undefined, "Pixel perfect"); cbPP.value = PIXEL_PERFECT;
    cbPP.helpTip = "Sprites nets au plus proche voisin : qualite Brouillon, echelle entiere (200, 300 %...), position au pixel, GIF a 15 / 20 i/s.";
    cbPP.onClick = function () { PIXEL_PERFECT = cbPP.value; saveStr("pixperf", cbPP.value ? "1" : "0"); };
    var bPPfix = rPP.add("button", undefined, "Corriger la sélection");
    bPPfix.helpTip = "Applique le rendu pixel perfect aux calques selectionnes de la compo active (et a l'interieur des pre-compos).";
    bPPfix.onClick = function () {
        var c = app.project.activeItem;
        if (!(c && c instanceof CompItem)) { say("Ouvre d'abord une composition (clique dans sa timeline).", true); return; }
        var sel = c.selectedLayers;
        if (!sel.length) { say("Selectionne au moins un calque dans la timeline.", true); return; }
        app.beginUndoGroup("Pixel Perfect");
        try { var seen = {}; for (var i = 0; i < sel.length; i++) pixelPerfect(sel[i], seen); say("Pixel perfect applique a " + sel.length + " calque(s)."); }
        catch (e) { say("Pixel perfect : " + e, true); }
        app.endUndoGroup();
    };
    // ---- 2) Pokemon
    var stPk = pkStep("②  Pokémon");
    function pkFill(dd, q, keepKey, store) {
        var a = [];
        try { a = pkSearch(q, 5000); } catch (e) { a = []; }
        dd.removeAll(); store.length = 0;
        var keep = loadStr(keepKey, ""), sel = 0;
        for (var i = 0; i < a.length; i++) { dd.add("item", a[i].label); store.push(a[i].i); if (a[i].label == keep) sel = i; }
        if (!a.length) dd.add("item", "(aucun resultat)");
        dd.selection = sel;
    }
    function pkRefresh(force) {
        try {
            var K = pkLoad(force), i;
            if (pkPath) { pkPath.text = pkRoot().fsName; pkPath.helpTip = K.list.length + " Pokemon, " + K.ter.length + " terrains"; }
            pkFill(ddPO, val(eQO), "pko", PKO); pkFill(ddPJ, val(eQJ), "pkj", PKJ);
            ddPT.removeAll(); ddPT.add("item", "Auto (herbe / fond evolution)");
            for (i = 0; i < K.ter.length; i++) ddPT.add("item", pkTerName(K.ter[i]));
            ddPT.selection = Math.min(ddPT.items.length - 1, parseInt(loadStr("pkter", "0"), 10) || 0);
            ddPP.removeAll(); ddPP.add("item", "(aucune)");
            var pl = pkPlatNames(); for (i = 0; i < pl.length; i++) ddPP.add("item", pl[i]);
            ddPP.selection = Math.min(ddPP.items.length - 1, parseInt(loadStr("pkplat", "0"), 10) || 0);
        } catch (e) {
            if (pkPath) { pkPath.text = "Catalogue introuvable : bouton Dossier... en bas"; pkPath.helpTip = String(e); }
        }
    }
    var r13b = row(s13, "Pokémon :"); eQO = r13b.add("edittext", undefined, ""); eQO.characters = 7; eQO.helpTip = "Recherche (nom FR / EN ou numero)";
    ddPO = r13b.add("dropdownlist"); ddPO.preferredSize = [150, -1];
    var r13c = row(s13, "Evolution :"); eQJ = r13c.add("edittext", undefined, ""); eQJ.characters = 7; eQJ.helpTip = "Recherche (nom FR / EN ou numero)";
    ddPJ = r13c.add("dropdownlist"); ddPJ.preferredSize = [150, -1];
    eQO.onChanging = function () { pkFill(ddPO, val(eQO), "pko", PKO); };
    eQJ.onChanging = function () { pkFill(ddPJ, val(eQJ), "pkj", PKJ); };
    ph(eQO, "chercher"); ph(eQJ, "chercher");
    ddPO.onChange = function () { if (ddPO.selection && PKO.length) saveStr("pko", ddPO.selection.text); pkThumbs(); };
    ddPJ.onChange = function () { if (ddPJ.selection && PKJ.length) saveStr("pkj", ddPJ.selection.text); pkThumbs(); };
    var labO = r13b.children[0], labJ = r13c.children[0]; labO.preferredSize = [104, -1]; labJ.preferredSize = [104, -1];
    var r13v = row(s13, "Vue :"); r13v.children[0].preferredSize = [104, -1];
    var ddPkVue = r13v.add("dropdownlist", undefined, ["Face (adversaire)", "Dos (ton Pokémon)"]); ddPkVue.selection = 0;
    var r13f = row(s13);
    var cbPkA = r13f.add("checkbox", undefined, "Animé"); cbPkA.value = true;
    cbPkA.helpTip = "Sprite anime (converti automatiquement en images nettes a la 1re utilisation).";
    var cbPkSO = r13f.add("checkbox", undefined, "Shiny"); var bxSJ = r13f.add("group"); bxSJ.margins = 0; var cbPkSJ = bxSJ.add("checkbox", undefined, "Shiny (le tien)");
    // vignettes 64x64 : sprite face (PNG fixe du catalogue) + plateforme choisie
    var gTh = s13.add("group"); gTh.alignChildren = ["left", "center"]; gTh.spacing = 6;
    function thumbBox(g, tip) {
        var b = g.add("group"); b.preferredSize = [64, 64]; b.fixedPS = true; b.helpTip = tip; b.img = null;
        b.onDraw = function () {
            var gr = this.graphics;
            try { gr.newPath(); gr.rectPath(0, 0, 64, 64); gr.fillPath(gr.newBrush(gr.BrushType.SOLID_COLOR, [0.12, 0.12, 0.14, 1])); } catch (e) {}
            if (!this.img) return;
            try { var iw = this.img.size[0], ih = this.img.size[1], k = Math.min(64 / iw, 64 / ih); gr.drawImage(this.img, (64 - iw * k) / 2, (64 - ih * k) / 2, iw * k, ih * k); }
            catch (e2) { try { gr.drawImage(this.img, 0, 0); } catch (e3) {} }
        };
        return b;
    }
    var thO = thumbBox(gTh, "Apercu : 1er Pokemon"), thJ = thumbBox(gTh, "Apercu : 2e Pokemon"), thP = thumbBox(gTh, "Apercu : plateforme");
    function pkPng(e) { if (!e || !e.f) return null; var ks = ["ff", "sff", "df", "sdf"]; for (var i = 0; i < ks.length; i++) if (e.f[ks[i]] && /\.png$/i.test(e.f[ks[i]])) return e.f[ks[i]]; return null; }
    function setThumb(b, rel) {
        b.img = null;
        try { if (rel) { var f = new File(pkRoot().fsName + "/" + rel); if (f.exists) b.img = ScriptUI.newImage(f); } } catch (e) { b.img = null; }
        redraw(b);
    }
    function pkThumbs() {
        try {
            var K = pkLoad();
            setThumb(thO, (ddPO && ddPO.selection && PKO.length) ? pkPng(K.list[PKO[ddPO.selection.index]]) : null);
            setThumb(thJ, (ddPJ && ddPJ.selection && PKJ.length) ? pkPng(K.list[PKJ[ddPJ.selection.index]]) : null);
            var pl = pkPlatNames(), pi = ddPP && ddPP.selection ? ddPP.selection.index : 0, pp = pi > 0 ? K.plat[pl[pi - 1]] : null;
            setThumb(thP, pp ? (pp.adversaire || pp.joueur) : null);
        } catch (e) {}
    }
    // ---- 3) decor
    var stDec = pkStep("③  Décor");
    var r13e = row(s13, "Plateforme :"); ddPP = r13e.add("dropdownlist"); ddPP.preferredSize = [170, -1];
    ddPP.onChange = function () { if (ddPP.selection) saveStr("pkplat", ddPP.selection.index); pkThumbs(); };
    var labP = r13e.children[0]; labP.preferredSize = [104, -1];
    var r13d = row(s13, "Fond :"); ddPT = r13d.add("dropdownlist"); ddPT.preferredSize = [170, -1];
    ddPT.onChange = function () { if (ddPT.selection) saveStr("pkter", ddPT.selection.index); };
    r13d.children[0].preferredSize = [104, -1];
    // ---- 4) texte et options
    var stTxt = pkStep("④  Texte et options");
    var rDlg = row(s13, "Boîte de texte :"); rDlg.children[0].preferredSize = [104, -1];
    var ddPkDlg = rDlg.add("dropdownlist", undefined, ["Automatique", "Personnalisée", "Aucune"]);
    ddPkDlg.helpTip = "Automatique = phrases du jeu.  Personnalisee = tes phrases ci-dessous.  Aucune = pas de boite de texte.";
    ddPkDlg.selection = Math.min(2, parseInt(loadStr("pkdlgmode", "0"), 10) || 0);
    var gDlg = s13.add("group"); gDlg.orientation = "column"; gDlg.alignChildren = ["fill", "top"]; gDlg.spacing = 3; gDlg.margins = 0;
    var rB1 = row(gDlg, "Boîte 1 :"); rB1.children[0].preferredSize = [104, -1];
    var eB1 = rB1.add("edittext", undefined, loadStr("pkb1", "")); eB1.characters = 22; eB1.onChange = function () { saveStr("pkb1", val(eB1)); };
    var rB2 = row(gDlg, "Boîte 2 :"); rB2.children[0].preferredSize = [104, -1];
    var eB2 = rB2.add("edittext", undefined, loadStr("pkb2", "")); eB2.characters = 22; eB2.onChange = function () { saveStr("pkb2", val(eB2)); };
    eB1.helpTip = "1re boite (vide = pas de boite)."; eB2.helpTip = "2e boite (vide = pas de boite).";
    var rSty = row(gDlg, "Style :"); rSty.children[0].preferredSize = [104, -1];
    var ddPkSty = rSty.add("dropdownlist", undefined, ["Auto", "Clair", "Sombre", "Palette", "Jeu (N/B)"]);
    ddPkSty.selection = Math.min(4, parseInt(loadStr("pkdlgsty", "0"), 10) || 0);
    ddPkSty.onChange = function () { if (ddPkSty.selection) saveStr("pkdlgsty", ddPkSty.selection.index); };
    ddPkSty.helpTip = "Apparence de la boite. Auto = clair pour l'evolution, facon Noir / Blanc pour le combat (bandeau sombre + barres de PV du jeu).\nJeu (N/B) = bandeau de combat partout. Palette = tes couleurs.";
    // options propres a certains modes
    var r13n = row(s13, "Entrée :"); r13n.children[0].preferredSize = [104, -1];
    var ddPkEnt = r13n.add("dropdownlist", undefined, ["Pop", "Glisser"]); ddPkEnt.selection = 0;
    var r13g = row(s13, "PV adv. après % :"); var ePkHp = r13g.add("edittext", undefined, "30"); ePkHp.characters = 3;
    r13g.add("statictext", undefined, "Niv. adv / toi"); var ePkLO = r13g.add("edittext", undefined, "50"); ePkLO.characters = 3;
    var ePkLJ = r13g.add("edittext", undefined, "50"); ePkLJ.characters = 3;
    var r13p = row(s13, "PV joueur après % :"); var ePkHpJ = r13p.add("edittext", undefined, "100"); ePkHpJ.characters = 3;
    r13p.add("statictext", undefined, "PV max toi"); var ePkHM = r13p.add("edittext", undefined, "100"); ePkHM.characters = 4;
    ePkHM.helpTip = "PV affiches sous ta barre (ex. 164 -> 164/164). Modifiable apres coup : MK PV max.";
    var SEXES = ["Aucun", "Male", "Femelle"];
    var r13q = row(s13, "Sexe adv. / joueur :");
    var ddPkSO = r13q.add("dropdownlist", undefined, SEXES); ddPkSO.selection = 0;
    var ddPkSJ = r13q.add("dropdownlist", undefined, SEXES); ddPkSJ.selection = 0;
    var bxTi = s13.add("group"); bxTi.margins = 0; bxTi.alignChildren = ["left", "center"];
    var cbPkTi = bxTi.add("checkbox", undefined, "Paliers du jeu (vert / jaune / rouge)");
    cbPkTi.helpTip = "Decoche : la couleur change a chaque pourcent (100 vert -> 0 rouge). Modifiable apres coup : MK Paliers du jeu.";
    var r13h = row(s13);
    var bxT = r13h.add("group"); bxT.margins = 0;
    var cbPkT = bxT.add("checkbox", undefined, "Transition"); cbPkT.value = true;
    cbPkT.helpTip = "Transition 'rencontre' avant le combat.";
    var cbPkG = r13h.add("checkbox", undefined, "Pre-compo"); cbPkG.value = true;
    cbPkG.helpTip = "Range tous les calques crees dans une pre-compo.";
    function pkHint(e, h) { if (e.isHint) e.text = ""; ph(e, h); }   // change le texte d'aide meme s'il est deja affiche
    function pkMode() { return ddPkCat.selection ? ddPkCat.selection.index : 0; }
    function pkOpts() {
        if (!PKO.length || !PKJ.length) throw "Choisis les Pokemon (catalogue charge ?).";
        var ti = ddPT.selection ? ddPT.selection.index : 0, K = pkLoad(), auto = 0, i;
        for (i = 0; i < K.ter.length; i++) if (/tall_grass_B2W2/i.test(K.ter[i])) { auto = i; break; }
        var pl = pkPlatNames(), pi = ddPP.selection ? ddPP.selection.index : 0;
        var dm = ddPkDlg.selection ? ddPkDlg.selection.index : 0, st = ddPkSty.selection ? ddPkSty.selection.index : 0;
        return { opp: PKO[ddPO.selection.index], ply: PKJ[ddPJ.selection.index], ter: ti > 0 ? ti - 1 : auto, terEvo: ti > 0 ? ti - 1 : -1,
            plat: pi > 0 ? pl[pi - 1] : "", noPlat: pi == 0, anim: cbPkA.value, shinyOpp: cbPkSO.value, shinyPly: cbPkSJ.value,
            hpOpp: Math.max(0, Math.min(100, parseFloat(ePkHp.text) || 0)), lvlOpp: parseInt(ePkLO.text, 10) || 50, lvlPly: parseInt(ePkLJ.text, 10) || 50,
            hpPly: Math.max(0, Math.min(100, parseFloat(ePkHpJ.text) || 0)), hpMaxPly: Math.max(1, parseInt(ePkHM.text, 10) || 100),
            tiers: cbPkTi.value, sexOpp: ddPkSO.selection ? ddPkSO.selection.index : 0, sexPly: ddPkSJ.selection ? ddPkSJ.selection.index : 0,
            entree: ddPkEnt.selection ? ddPkEnt.selection.text : "Pop",
            transition: cbPkT.value, dialog: dm != 2, dlgLines: dm == 1 ? [val(eB1), val(eB2)] : null,
            dlgStyle: st > 0 ? ddPkSty.selection.text : undefined, group: cbPkG.value, dur: DUR() + 5 };
    }
    // ---- Valider : l'action depend du mode
    function pkSoloRun(entree) {
        var c = comp(); if (!c) return; var o = pkOpts();
        o.entree = entree; o.dur = DUR() + 2;
        if (ddPkVue.selection && ddPkVue.selection.index == 1) { o.side = "dos"; } else o.side = "face";
        pkSolo(c, o);
    }
    var bxVal = gVal.add("group"); bxVal.orientation = "column"; bxVal.alignChildren = ["fill", "top"]; bxVal.margins = 0;
    var bPkVal = btn(bxVal, "✔  Valider", run("pokemon", function () {
        var k = pkMode();
        if (k == 0) return pkSoloRun("Aucune");
        if (k == 1) return pkSoloRun(ddPkEnt.selection ? ddPkEnt.selection.text : "Pop");
        var c = comp(); if (!c) return; prep(); var o = pkOpts();
        if (k == 2) pkEvolution(c, PAL(), { from: o.opp, to: o.ply, anim: o.anim, shiny: o.shinyOpp, ter: o.terEvo, plat: o.plat, dialog: o.dialog, dlgLines: o.dlgLines, dlgStyle: o.dlgStyle, group: o.group });
        else { o.plat = ""; pkBattle(c, PAL(), o); }   // combat : pas de plateformes en plus (deja dans le terrain)
    }), "Cree l'element du mode choisi dans la compo active, a la tete de lecture.");
    var r13r = row(gVal);
    var bPkPvA = btn(r13r, "✔  PV adversaire", run("pk pv adv", function () { var c = comp(); if (!c) return; prep(); var o = pkOpts(); o.dur = DUR() + 2.5; pkHp(c, PAL(), o, "adversaire"); }));
    btn(r13r, "✔  PV joueur", run("pk pv joueur", function () { var c = comp(); if (!c) return; prep(); var o = pkOpts(); o.dur = DUR() + 2.5; pkHp(c, PAL(), o, "joueur"); }));
    PKPRIM[0] = PKPRIM[1] = PKPRIM[2] = PKPRIM[3] = bPkVal; PKPRIM[4] = bPkPvA;
    // ---- dossier des packs (reglage ponctuel) : en bas
    var ppl = s13.add("panel", undefined, "Dossier des packs Pokemon"); ppl.alignChildren = ["fill", "top"]; ppl.margins = [8, 14, 8, 6];
    pkPath = ppl.add("statictext", undefined, "", { truncate: "middle" }); pkPath.preferredSize = [230, 18];
    var r13a = row(ppl);
    btn(r13a, "Dossier...", function () { var f = Folder.selectDialog("Choisis le dossier Pokemon (celui qui contient catalogue.js)"); if (f) { saveStr("pklib", f.fsName); PK = null; pkRefresh(true); } });
    btn(r13a, "Ouvrir", function () { var r = pkRoot(); if (!r.exists) r.create(); r.execute(); });
    btn(r13a, "Actualiser", function () { PK = null; pkRefresh(true); });
    // ---- affichage selon le mode
    var PK_READY = false;   // mode applique seulement apres le 1er affichage (en panneau ancre, un bouton masque pendant la construction ne revient jamais)
    function pkShowCat() {
        if (!PK_READY) return;
        var k = pkMode(), two = (k >= 2), dlg = (k == 2 || k == 3), dm = ddPkDlg.selection ? ddPkDlg.selection.index : 0;
        saveStr("pkmode", k);
        labO.text = ["Pokémon :", "Pokémon :", "Pokémon de base :", "Adversaire :", "Adversaire :"][k];
        labJ.text = ["", "", "Evolution :", "Ton Pokémon :", "Joueur :"][k];
        stPk.text = two ? "②  Pokémon (x2)" : "②  Pokémon";
        pkShow(r13c, two);                         // 2e Pokemon : evolution, combat, PV
        pkShow(r13v, k <= 1);                      // vue face / dos : base, apparition
        pkShow(thJ, two);
        pkShow(r13f, k <= 3);                      // anime / shiny : il y a des sprites
        pkShow(bxSJ, k == 3);                    // 2e reglage shiny : combat
        cbPkSO.text = (k == 3) ? "Shiny adv." : "Shiny";
        pkShow(stDec.box, k <= 3);
        labP.text = "Plateforme :";
        pkShow(r13e, k <= 2);                      // plateforme : base, apparition, evolution (le terrain du combat a deja les siennes)
        pkShow(thP, k <= 2);
        pkShow(r13d, k == 3);                      // fond : combat seulement (evolution = sans fond, sur ta video)
        pkShow(stTxt.box, true);
        pkShow(rDlg, dlg);                         // boite de texte : evolution, combat
        pkShow(gDlg, dlg && dm != 2);
        pkShow(rB1, dlg && dm == 1); pkShow(rB2, dlg && dm == 1);
        pkHint(eB1, k == 2 ? "Hein ? ... se met a briller..." : "... entre en scene !");
        pkHint(eB2, k == 2 ? "... est devenu ... !" : "A toi de jouer, ... !");
        pkShow(r13n, k == 1);                      // entree : apparition
        pkShow(r13g, k == 3 || k == 4);            // PV adv / niveaux : combat, PV
        pkShow(r13p, k == 3 || k == 4); pkShow(r13q, k == 3 || k == 4); pkShow(bxTi, k == 3 || k == 4);   // PV joueur / PV max / sexe / paliers : combat, PV
        pkShow(bxT, k == 3);                     // transition : combat
        pkShow(r13h, k <= 3);
        pkShow(bxVal, k <= 3); pkShow(r13r, k == 4);
        updMain();
        relayout();
    }
    ddPkCat.onChange = pkShowCat;
    ddPkDlg.onChange = function () { if (ddPkDlg.selection) saveStr("pkdlgmode", ddPkDlg.selection.index); pkShowCat(); };
    ddPkCat.selection = Math.min(PKCAT.length - 1, parseInt(loadStr("pkmode", "2"), 10) || 0);
    pkShowCat();
    pkRefresh(false);
    pkThumbs();

    // 14 Bonus (effets reperes dans les showreels)
    var s14 = sec();
    note(s14, "Texte : ligne 1 / ligne 2. Si un calque est selectionne, l'effet se place dessus.");
    btn(s14, "Titre + ligne", run("titre ligne", function () { var c = comp(); if (!c) return; prep(); var L = lines(et.text); titleLine(c, L[0] || "EXEMPLE", L[1] || "", swA.col, c.time, DUR() + 2); }));
    btn(s14, "Titre 3D (relief)", run("titre 3d", function () { var c = comp(); if (!c) return; prep(); var L = lines(et.text); title3D(c, L[0] || "EXEMPLE", swA.col, c.time, DUR() + 1.5); }),
        "Modifie seulement le texte principal : les 14 couches de relief suivent. MK Profondeur / Direction relief.");
    btn(s14, "Ecran VS (2 calques sel. en option)", run("vs", function () {
        var c = comp(); if (!c) return; prep(); var L = lines(et.text), s = c.selectedLayers, Ls = [];
        for (var i = 0; i < s.length; i++) Ls.push(s[i]);
        vsScreen(c, PAL(), L[0] || "", L[1] || "", c.time, DUR() + 1.5, Ls);
    }), "Lignes 1 / 2 = noms. Avec 2 calques selectionnes, chacun remplit sa moitie.");
    btn(s14, "Reflet lumineux (calque sel.)", run("reflet", eachSel(function (c, L) { shineSweep(c, L); })));
    btn(s14, "Separation RVB (calque sel.)", run("rvb", eachSel(function (c, L) { rgbSplit(c, L); })));
    btn(s14, "Epingle localisation (ligne 1)", run("epingle", function () { var c = comp(); if (!c) return; prep(); var L = lines(et.text); locationPin(c, L[0] || "", swA.col, c.time, DUR() + 1.5); }));
    var r14b = row(s14, "Icone :");
    btn(r14b, "Coche", run("coche", function () { var c = comp(); if (c) checkMark(c, "coche", c.time, DUR() + 0.5); }));
    btn(r14b, "Croix", run("croix", function () { var c = comp(); if (c) checkMark(c, "croix", c.time, DUR() + 0.5); }));

    // 9 Premiere
    var s9 = sec();
    btn(s9, "Exporter la compo active en .mogrt", run("mogrt", function () {
        var c = comp(); if (!c) return;
        var f = File.saveDialog("Enregistrer le modele .mogrt", "*.mogrt");
        if (!f) return;
        if (!/\.mogrt$/i.test(f.name)) f = new File(f.fsName + ".mogrt");
        exportMogrt(c, f, false);
    }), "Tous les controles MK + les textes deviennent des reglages dans Premiere.");
    btn(s9, "Generer le pack Premiere complet", run("pack", function () { prep(); packPremiere(PAL()); }),
        "Fonds (5 motifs), sous-titres, titres, cartes... en 16:9 et 9:16, avec la palette actuelle.");
    note(s9, "Dans Premiere : Objets graphiques essentiels > Parcourir, puis glisse le modele dans la timeline.");
    btn(s9, "Creer le plan de travail (dossiers + compos)", run("plan de travail", function () { say(planTravailAE(30)); }), "Dossiers 01 RUSHS a 06 EXPORT, compos MONTAGE 16x9 / SHORTS 9x16 / MINIATURE a 30 i/s, grille des tiers en calque guide, sons essentiels importes.");

    // 15-17 (v5.4) nouveaux effets : Jeux & manga, Stream & reactions, Recit & finitions (registre V2)
    // une section a la fois (btn() range chaque bouton dans la derniere section creee)
    function v2Button(par, it) {
        btn(par, it[1], run(it[1], function () {
            var c = comp(); if (!c) return; prep();
            var t0s = c.time; it[3](c, PAL(), { L: lines(et.text), sel: v2Arr(c.selectedLayers), dur: DUR(), tdur: num(eTd, 0.25), start: t0s });
            if (cbSfx.value) { var kk = sfxKey("v2_" + it[0]); if (kk) sfxAuto(c, kk, t0s); }
        }), it[4]);
    }
    var V2FAM = {}, V2FAMS = [];
    for (var vs = 0; vs < V2_SECTIONS.length; vs++) {
        var sv = sec(), V2ROWS = {}; V2FAM = {};
        note(sv, vs == 0 ? "Texte : 1 ligne = 1 element (noms, mots...). Les emotes et bulles se placent a cote du calque selectionne."
            : (vs == 1 ? "Selectionne tes webcams / ton perso avant de cliquer. Texte : 1 ligne = 1 element."
            : "Texte : 1 ligne = 1 element. Les effets ponctuels se placent sur le calque selectionne."));
        for (var vk = 0; vk < V2.length; vk++) {
            var it = V2[vk]; if (it[2] != vs) continue;
            if (vs >= 8 && it[5] && V2_VARIANTS[it[5]]) {   // v6.0 : une famille = un bouton + un menu (direction, style...)
                var fam = V2FAM[it[5]];
                if (!fam) {
                    var fr = row(sv, ""); fr.alignment = ["fill", "top"];
                    fam = V2FAM[it[5]] = { items: [], dd: null };
                    (function (fm, label) {
                        var bb = btn(fr, V2_VARIANTS[label], function () { var k = fm.dd.selection ? fm.dd.selection.index : 0; fm.items[k].b.onClick(); }, "");
                        fm.dd = fr.add("dropdownlist", undefined, []); fm.dd.preferredSize = [150, -1];
                        fm.dd.onChange = function () { if (fm.dd.selection) { bb.helpTip = fm.items[fm.dd.selection.index].tip; saveStr("v6fam_" + label, fm.dd.selection.index); } };
                        fm.label = label; fm.bb = bb;
                    })(fam, it[5]);
                    V2FAMS.push(fam);
                }
                var ghost = { onClick: null };
                (function (item, g) { g.onClick = run(item[1], function () {
                    var c = comp(); if (!c) return; prep();
                    var t0s = c.time; item[3](c, PAL(), { L: lines(et.text), sel: v2Arr(c.selectedLayers), dur: DUR(), tdur: num(eTd, 0.25), start: t0s });
                    if (cbSfx.value) { var kk = sfxKey("v2_" + item[0]); if (kk) sfxAuto(c, kk, t0s); }
                }); })(it, ghost);
                fam.items.push({ b: ghost, tip: it[4] }); fam.dd.add("item", it[1]);
                continue;
            }
            var par = sv;
            if (it[5]) {
                var rw = V2ROWS[it[5]];
                if (!rw || rw.children.length >= 5) { rw = row(sv, it[5]); V2ROWS[it[5]] = rw; }
                par = rw;
            }
            v2Button(par, it);
        }
    }

    for (var fz = 0; fz < V2FAMS.length; fz++) {
        var fmz = V2FAMS[fz], kz = parseInt(loadStr("v6fam_" + fmz.label, "0"), 10) || 0;
        fmz.dd.selection = Math.min(fmz.items.length - 1, kz); fmz.bb.helpTip = fmz.items[fmz.dd.selection.index].tip;
    }
    // ---------------- 6) bouton d'action principal (toujours visible, libelle selon la section / categorie)
    mainB = w.add("button", undefined, "Creer");
    mainB.alignment = ["fill", "bottom"];
    mainB.helpTip = "Action principale de la section (ou de la categorie Pokemon) affichee.";
    function updMain() {
        if (!mainB) return;
        var b = (CURSEC == 11) ? PKPRIM[ddPkCat && ddPkCat.selection ? ddPkCat.selection.index : 0] : (PRIMARY[CURSEC] || FIRSTB[CURSEC]);
        mainB.target = b || null; mainB.enabled = !!b;
        mainB.text = b ? "\u25B6  " + b.text : "(choisis un outil dans la section)";
        try { updFav(); } catch (e) {}
    }
    mainB.onClick = function () { if (mainB.target && mainB.target.onClick) mainB.target.onClick(); };
    // ---------------- 7) ligne de statut
    var stx = w.add("statictext", undefined, "Pret.", { multiline: true });
    stx.preferredSize = [230, 30]; stx.alignment = ["fill", "bottom"];
    stx.helpTip = "Dernier resultat (succes ou erreur).";
    SAY = function (m, err) {
        stx.text = (err ? "\u26A0 " : "\u2713 ") + m;
        penOf(stx, err ? [1, 0.45, 0.42, 1] : [0.5, 0.9, 0.55, 1]);
    };
    // ---------------- 1) onglets -> sections
    function showSec(k) {
        CURSEC = k;
        for (var i = 0; i < secs.length; i++) secs[i].visible = (i == k);
        saveStr("sec", k);
        updMain();
        relayout();
    }
    for (var td = 0; td < TABDD.length; td++)
        TABDD[td].onChange = function () { if (this.selection) showSec(TABS[this.tabNo][1][this.selection.index]); };
    tp.onChange = function () {
        if (!tp.selection) return;
        for (var i = 0; i < tp.children.length; i++) if (tp.children[i] == tp.selection) {
            var d = TABDD[i]; if (!d.selection) d.selection = 0; else d.onChange(); saveStr("tab", i);
        }
    };
    var startSec = parseInt(loadStr("sec", "0"), 10), sT = 0, sJ = 0;
    if (isNaN(startSec) || startSec < 0 || startSec >= SECTIONS.length) startSec = 0;
    for (var t1 = 0; t1 < TABS.length; t1++) for (var j1 = 0; j1 < TABS[t1][1].length; j1++) if (TABS[t1][1][j1] == startSec) { sT = t1; sJ = j1; }
    for (var t2 = 0; t2 < TABDD.length; t2++) TABDD[t2].selection = (t2 == sT) ? sJ : 0;
    tp.selection = tp.children[sT];
    showSec(startSec);
    try { favFill(); updFav(); updTarget(); } catch (e) {}

    var foot = w.add("statictext", undefined, APPNAME + " " + VERSION);
    foot.alignment = ["right", "bottom"];

    // ---------------- 3) + 5) passe finale : menus / champs en ["fill","center"], aide sur chaque controle
    function polish(p) {
        for (var i = 0; i < p.children.length; i++) {
            var c = p.children[i], ty = c.type;
            if (ty == "dropdownlist" || (ty == "edittext" && !c.properties.multiline)) c.alignment = ["fill", "center"];
            if ((ty == "button" || ty == "checkbox" || ty == "radiobutton") && !c.helpTip) c.helpTip = c.text;
            if ((ty == "dropdownlist" || ty == "edittext") && !c.helpTip) {
                var lab = ""; for (var k = i - 1; k >= 0; k--) if (p.children[k].type == "statictext") { lab = p.children[k].text; break; }
                c.helpTip = lab ? lab.replace(/\s*:\s*$/, "") : "Reglage";
            }
            if (c.children && c.children.length && ty != "dropdownlist") polish(c);
        }
    }
    try { polish(w); } catch (e) {}

    // ---------------- 10) mode compact automatique sous 300 px : panneaux repliables, petits boutons
    var COMPACT = null, BIGF = null, SMALLF = null, IN_RS = false;
    try { BIGF = mainB.graphics.font; SMALLF = ScriptUI.newFont(BIGF.name, "REGULAR", 9); } catch (e) {}
    function fontAll(p, f) { for (var i = 0; i < p.children.length; i++) { var c = p.children[i]; if (c.type == "button") try { c.graphics.font = f; } catch (e) {} if (c.children && c.children.length && c.type != "dropdownlist") fontAll(c, f); } }
    // en-tetes repliables : un clic sur le titre du panneau (en mode compact) masque son contenu
    var FOLD = { gp: loadStr("fold_gp", "0") == "1", gt: loadStr("fold_gt", "0") == "1" };
    function foldPanel(pnl, key, on) {
        for (var i = 0; i < pnl.children.length; i++) pnl.children[i].visible = !on;
        pnl.text = pnl.baseText + (COMPACT ? (on ? "  [+]" : "  [-]") : "");
    }
    gp.baseText = gp.text; gt.baseText = gt.text;
    bFP.helpTip = "Mode compact : replier / deplier la palette"; bFT.helpTip = "Mode compact : replier / deplier le texte et la duree";
    bFP.onClick = function () { FOLD.gp = !FOLD.gp; saveStr("fold_gp", FOLD.gp ? "1" : "0"); applyCompact(true); };
    bFT.onClick = function () { FOLD.gt = !FOLD.gt; saveStr("fold_gt", FOLD.gt ? "1" : "0"); applyCompact(true); };
    function applyCompact(force) {
        var cmp = false; try { cmp = host.size && host.size.width > 0 && host.size.width < 300; } catch (e) {}
        if (cmp === COMPACT && !force) return;
        COMPACT = cmp;
        ftg.visible = cmp;
        if (gh) gh.visible = !cmp;
        foot.visible = !cmp;
        foldPanel(gp, "gp", cmp && FOLD.gp); foldPanel(gt, "gt", cmp && FOLD.gt);
        if (!(cmp && FOLD.gp)) gpn.visible = !cmp;
        try { et.preferredSize = [230, cmp ? 40 : 64]; } catch (e) {}
        if (SMALLF && BIGF) fontAll(w, cmp ? SMALLF : BIGF);
        IN_RS = true; relayout(); IN_RS = false;
    }
    host.onResizing = host.onResize = function () { if (host instanceof Window) { try { this.layout.resize(); } catch (e) {} } fitScroll(); if (!IN_RS) applyCompact(false); };
    if (host instanceof Window) { relayout(); try { host.size = [host.size.width, Math.min(host.size.height, 640)]; } catch (e) {} fitScroll(); host.center(); host.show(); } else relayout();
    applyCompact(true);
    PK_READY = true; try { pkShowCat(); } catch (e) {}
    if ($.global.MK_UIDBG === true) $.global.MK_UIDBG = { host: host, view: view, w: w, sb: vsb, fit: fitScroll, down: bDn, up: bUp, pos: function () { return SCROLL; }, pkCat: ddPkCat, pkShow: pkShowCat, pkDlg: ddPkDlg, labP: labP, ppFix: bPPfix, ppBox: cbPP };
    if (host instanceof Window && !HEADLESS) { try { if (SAY) SAY("Fenetre flottante (non ancrable). Pour l'ancrer : Fenetre > Violet Cypher.jsx", false); } catch (e) {} }

})(this);
