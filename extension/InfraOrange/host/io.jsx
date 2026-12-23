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
    // si le calque a des masques, on mesure la partie visible (sinon les yeux, la bouche... pivotent au centre de toute la case)
    var r = L.sourceRectAtTime(t, false), M = L.property("ADBE Mask Parade"), x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, i, j;
    if (M) for (i = 1; i <= M.numProperties; i++) {
        var q = M.property(i); if (q.maskMode == MaskMode.SUBTRACT || q.maskMode == MaskMode.NONE) continue;
        var V = q.property("ADBE Mask Shape").valueAtTime(t, false).vertices;
        for (j = 0; j < V.length; j++) { x0 = Math.min(x0, V[j][0]); x1 = Math.max(x1, V[j][0]); y0 = Math.min(y0, V[j][1]); y1 = Math.max(y1, V[j][1]); }
    }
    if (x1 > x0 && y1 > y0) { x0 = Math.max(x0, r.left); y0 = Math.max(y0, r.top); x1 = Math.min(x1, r.left + r.width); y1 = Math.min(y1, r.top + r.height); if (x1 > x0 && y1 > y0) r = { left: x0, top: y0, width: x1 - x0, height: y1 - y0 }; }
    return { x: r.left, y: r.top, w: r.width, h: r.height, cx: r.left + r.width / 2, cy: r.top + r.height / 2 };
}
function IO_anchor(c, L, ax, ay) {   // deplace l'ancre (espace calque) sans bouger le calque
    var tr = IO_T(L), A = tr.property("ADBE Anchor Point"), P = tr.property("ADBE Position"), S = tr.property("ADBE Scale");
    if (A.numKeys || P.numKeys || P.dimensionsSeparated) return;
    var a = A.value, p = P.value, s = S.value, na = a.slice(0), np = p.slice(0);
    na[0] = ax; na[1] = ay; np[0] += (ax - a[0]) * s[0] / 100; np[1] += (ay - a[1]) * s[1] / 100;
    A.setValue(na); P.setValue(np);
}
function IO_trou(c, src, L, nm) {   // bouche le trou laisse par la partie : la case est percee sous elle, et le vide prend la couleur du papier (ou de la peau) autour
    var ref = 'try{thisComp.layer("' + L.name + '").mask("' + nm + '").maskPath}catch(e){try{thisComp.layer("' + L.name + '").mask(1).maskPath}catch(e2){value}}', shp = L.property("ADBE Mask Parade").property(nm).property("ADBE Mask Shape").value, i;
    var F = L.duplicate(); F.name = IO_uniq(c, "IO Fond " + nm); F.label = 15; F.moveAfter(src);
    var fm = F.property("ADBE Mask Parade").property(nm); fm.property("ADBE Mask Offset").setValue(3); fm.property("ADBE Mask Shape").expression = ref;
    var fl = IO_fx(F, "ADBE Fill"); fl.name = "IO Couleur du fond";
    fl.property("ADBE Fill-0002").expression = 'posterizeTime(0); var L=thisComp.layer("' + L.name + '"),P=[]; try{P=L.mask("' + nm + '").maskPath.points()}catch(e){} var b=value,m=-1,cx=0,cy=0,i; for(i=0;i<P.length;i++){cx+=P[i][0]/P.length;cy+=P[i][1]/P.length} for(i=0;i<P.length;i++){var q=P[i],p=[Math.max(4,Math.min(thisLayer.width-4,cx+(q[0]-cx)*1.12)),Math.max(4,Math.min(thisLayer.height-4,cy+(q[1]-cy)*1.12))],k=sampleImage(p,[4,4],false,0),l=k[3]<.9?-1:k[0]+k[1]+k[2]; if(l>m){m=l;b=k}} [b[0],b[1],b[2],1]';
    var h = src.property("ADBE Mask Parade").addProperty("ADBE Mask Atom"); h.name = "IO trou " + nm; h.maskMode = MaskMode.SUBTRACT;
    h.property("ADBE Mask Shape").setValue(shp); h.property("ADBE Mask Shape").expression = ref; h.property("ADBE Mask Feather").setValue([2, 2]); if (nm == "Bouche") { h.property("ADBE Mask Offset").setValue(5); fm.property("ADBE Mask Offset").setValue(9); }
    try { F.parent = src; } catch (e) {}
}
function IO_pan(c, L, ax, d) {   // la planche couvre l'ecran : le balayage s'arrete a son bord (elle est agrandie s'il n'y a pas assez de marge)
    var tr = IO_T(L); if (L.parent || L.threeDLayer || tr.property("ADBE Rotate Z").value || tr.property("ADBE Position").numKeys || tr.property("ADBE Scale").numKeys) return null;
    var b = IO_box(L, c.time), a = tr.property("ADBE Anchor Point").value, S = tr.property("ADBE Scale"), s = S.value, p = tr.property("ADBE Position").value, W = [c.width, c.height], B = [[b.x, b.w], [b.y, b.h]], i, lo = [], sz = [];
    for (i = 0; i < 2; i++) { lo[i] = p[i] + (B[i][0] - a[i]) * s[i] / 100; sz[i] = B[i][1] * s[i] / 100; if (s[i] <= 0 || lo[i] > 2 || lo[i] + sz[i] < W[i] - 2) return null; }
    var marge = lo[ax] + sz[ax] - W[ax], q0 = p.slice(0), q1; if (marge >= d) { q1 = p.slice(0); q1[ax] -= d; return [q0, q1]; }
    var z = Math.max(1, (W[ax] + d) / sz[ax]); if (z > 1) { S.setValue([s[0] * z, s[1] * z]); for (i = 0; i < 2; i++) { var m = W[i] / 2; q0[i] = m + (p[i] - m) * z; lo[i] = q0[i] + (B[i][0] - a[i]) * s[i] * z / 100; sz[i] *= z; } }
    q0[ax] -= lo[ax]; q1 = q0.slice(0); q1[ax] -= Math.min(d, sz[ax] - W[ax]); return [q0, q1];   // part du bord haut / gauche
}
function IO_bouche(c, L, aud, k) {
    var b = IO_box(L, c.time), nm = L.name.replace(/"/g, '\\"');
    IO_anchor(c, L, b.cx, b.y + b.h * 0.25);
    var vi = IO_slider(L, "IO Vitesse", 100); var cb = IO_slider(L, "IO Courbe", 35); var tr = IO_slider(L, "IO Trait", 100);
    var ps = IO_fx(L, "ADBE Slider Control"); ps.name = IO_name(L, "IO Pose (0 fermee 1 demi 2 ouverte)"); var pn = 'effect("' + ps.name + '")(1)';
    ps.property(1).expression = aud
        ? 'posterizeTime(12); var a=thisComp.layer("' + aud.name + '").effect(1)(1); a>9?2:(a>3?1:0)'
        : 'posterizeTime(12); var q=[1,2,2,1,0,1,2,1,0,0,2,2,1,2,1,0,1,1,2,2,1,0,0,0,0,0,0,0], i=Math.floor(time*12*' + vi + '/100+' + (L.index * 5 % 7) + '); q[i%q.length]';
    IO_T(L).property("ADBE Scale").expression = pn + '==1?[value[0]*0.96,value[1]*' + Math.max(0.3, 1 - 0.45 * k).toFixed(2) + ']:value';
    IO_T(L).property("ADBE Opacity").expression = pn + '<1?0:value';
    var F = c.layers.addShape(); F.name = IO_uniq(c, "IO Bouche fermee"); F.label = L.label; F.moveBefore(L); F.inPoint = L.inPoint; F.outPoint = L.outPoint;
    IO_T(F).property("ADBE Anchor Point").setValue([0, 0]); IO_T(F).property("ADBE Position").setValue([0, 0]);
    var R = 'var L=thisComp.layer("' + nm + '"); ', g = F.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group"); g.name = "trait";
    var V = g.property("ADBE Vectors Group"), P = V.addProperty("ADBE Vector Shape - Group"), sh = new Shape();
    sh.vertices = [[0, 0], [10, 0]]; sh.closed = false; P.property("ADBE Vector Shape").setValue(sh);
    // la ligne va d'un coin de la bouche a l'autre, lus dans le masque : elle suit si on redessine le masque
    P.property("ADBE Vector Shape").expression = R + 'var p=[]; try{p=L.mask(1).maskPath.points()}catch(e){} if(p.length<3)p=[[' + b.x + ',' + (b.y + b.h * 0.25) + '],[' + (b.x + b.w) + ',' + (b.y + b.h * 0.25) + '],[' + b.cx + ',' + (b.y + b.h) + ']];'
        + ' var a=p[0],b=p[0],m=p[0][1],i; for(i=1;i<p.length;i++){if(p[i][0]<a[0])a=p[i];if(p[i][0]>b[0])b=p[i];m=Math.max(m,p[i][1])}'
        + ' var d=[b[0]-a[0],b[1]-a[1]],h=Math.max(0,m-(a[1]+b[1])/2)*L.' + cb + '/100, A=[a[0]+d[0]*.09,a[1]+d[1]*.09+h*.25], B=[b[0]-d[0]*.09,b[1]-d[1]*.09+h*.25], t=[d[0]*.28,d[1]*.28+h];'
        + ' function f(q){var r=fromComp(L.toComp(q));return [r[0],r[1]]} var A2=f(A),B2=f(B),TA=f([A[0]+t[0],A[1]+t[1]]),TB=f([B[0]-d[0]*.28,B[1]-d[1]*.28+h]); createPath([A2,B2],[[0,0],[TB[0]-B2[0],TB[1]-B2[1]]],[[TA[0]-A2[0],TA[1]-A2[1]],[0,0]],false)';
    var st = V.addProperty("ADBE Vector Graphic - Stroke"); st.property("ADBE Vector Stroke Color").setValue([0.04, 0.04, 0.04, 1]); st.property("ADBE Vector Stroke Line Cap").setValue(2);
    var wd = Math.max(1, b.w * Math.abs(IO_T(L).property("ADBE Scale").value[0]) / 100 * 0.04).toFixed(2);
    st.property("ADBE Vector Stroke Width").expression = R + wd + '*L.' + tr + '/100';
    try { var tp = st.property("ADBE Vector Stroke Taper"); tp.property("ADBE Vector Taper Start Length").setValue(35); tp.property("ADBE Vector Taper End Length").setValue(35); tp.property("ADBE Vector Taper Start Width").setValue(25); tp.property("ADBE Vector Taper End Width").setValue(25); } catch (e) {}
    IO_T(F).property("ADBE Opacity").expression = R + 'L.' + pn + '<1?100:0';
}
// Transition : UN calque d'effets pose sur la coupe. Il agit sur tout ce qu'il y a dessous, donc on peut le copier-coller sur n'importe quelle coupe.
function IO_transi(c, t, k) {
    var fd = c.frameDuration, u = IO_u(c), W = Math.max(c.width, c.height), S = c.layers.addSolid([1, 1, 1], IO_uniq(c, "IO Transition"), c.width, c.height, 1), e;
    S.adjustmentLayer = true; S.label = 11; S.moveToBeginning();
    S.inPoint = Math.max(0, t - Math.round(0.42 / fd) * fd); S.outPoint = Math.min(c.duration, t + Math.round(0.62 / fd) * fd);
    S.property("ADBE Marker").setValueAtTime(t, new MarkerValue("COUPE"));
    e = IO_fx(S, "ADBE Angle Control"); e.name = "IO Direction"; e.property(1).setValue(-115);
    e = IO_fx(S, "ADBE Slider Control"); e.name = "IO Force"; e.property(1).setValue(100 * k);
    e = IO_fx(S, "ADBE Point Control"); e.name = "IO Point de depart"; e.property(1).setValue([c.width / 2, c.height / 2]);
    e = IO_fx(S, "ADBE Point Control"); e.name = "IO Point d arrivee"; e.property(1).setValue([c.width / 2, c.height / 2]);
    e = IO_fx(S, "ADBE Checkbox Control"); e.name = "IO Flash d impact"; e.property(1).setValue(1);
    // E : 0 au repos, 1 sur la coupe. Avant : ca accelere ; apres : ca freine avec un petit rebond
    var X = 'var C=inPoint+(outPoint-inPoint)*.4; try{C=marker.key(1).time}catch(e){} var av=time<C-.0001, f=effect("IO Force")(1)/100, E; if(av){E=Math.pow(Math.max(0,(time-inPoint)/Math.max(.01,C-inPoint)),4)}else{var q=Math.min(1,(time-C)/Math.max(.01,outPoint-C)); E=Math.exp(-6.5*q)*Math.cos(q*7)*(1-q)} var P=av?effect("IO Point de depart")(1):effect("IO Point d arrivee")(1); ';
    e = IO_fx(S, "ADBE Tile"); e.name = "IO Bords en miroir"; e.property("ADBE Tile-0004").setValue(400); e.property("ADBE Tile-0005").setValue(400); e.property("ADBE Tile-0006").setValue(1);
    e = IO_fx(S, "ADBE Geometry2"); e.name = "IO Mouvement";
    e.property("ADBE Geometry2-0001").expression = X + 'P';
    e.property("ADBE Geometry2-0002").expression = X + 'var a=degreesToRadians(effect("IO Direction")(1)), d=[Math.sin(a),-Math.cos(a)], m=(av?-1:1)*Math.pow(Math.max(0,E),1.6)*f*' + (W * 0.5).toFixed(0) + '; [P[0]+d[0]*m,P[1]+d[1]*m]';
    e.property("ADBE Geometry2-0011").setValue(1); e.property("ADBE Geometry2-0003").expression = X + '100+Math.abs(E)*f*85';
    e.property("ADBE Geometry2-0007").expression = X + '(av?-1:1)*Math.max(0,E)*f*9';
    e.property("ADBE Geometry2-0009").setValue(0); e.property("ADBE Geometry2-0010").setValue(220);
    e = IO_fx(S, "ADBE Invert"); e.name = "IO Flash"; e.property("ADBE Invert-0002").expression = 'var C=marker.key(1).time, n=Math.round((time-C)/thisComp.frameDuration); effect("IO Flash d impact")(1)>0&&n>=1&&n<=2?0:100';
    return S;
}
function IO_cases(c, L, D) {   // une planche avec un masque par case : chaque case devient un plan plein ecran, dans l'ordre des masques
    var M = L.property("ADBE Mask Parade"), n = M.numProperties, R = [], i, j; if (n < 2) return null;
    for (i = 1; i <= n; i++) { var V = M.property(i).property("ADBE Mask Shape").value.vertices, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (j = 0; j < V.length; j++) { x0 = Math.min(x0, V[j][0]); x1 = Math.max(x1, V[j][0]); y0 = Math.min(y0, V[j][1]); y1 = Math.max(y1, V[j][1]); } R.push([x0, y0, x1 - x0, y1 - y0]); }
    var t0 = c.time, d = Math.min(D, (c.duration - t0) / n), out = [], nom = L.name; if (d < 0.3) throw "Pas assez de place apres la tete de lecture : recule-la ou allonge la compo.";
    for (i = 0; i < n; i++) {
        var Q = L.duplicate(), q = Q.property("ADBE Mask Parade"), r = R[i], z = Math.max(c.width / r[2], c.height / r[3]) * 100, T = IO_T(Q);
        for (j = q.numProperties; j >= 1; j--) q.property(j).remove();
        Q.name = IO_uniq(c, "IO Case " + (i + 1)); Q.enabled = true; Q.parent = null; T.property("ADBE Rotate Z").setValue(0); T.property("ADBE Anchor Point").setValue([r[0] + r[2] / 2, r[1] + r[3] / 2]); T.property("ADBE Position").setValue([c.width / 2, c.height / 2]); T.property("ADBE Scale").setValue([z, z]);
        Q.outPoint = t0 + (i + 1) * d; Q.inPoint = t0 + i * d; out.push(Q);
    }
    L.enabled = false; return out;
}
function IO_seed(L) { return (L.index * 7 % 13) / 10; }
var IO_COLORS = { peau: [1, 0.80, 0.68], cheveux: [0.17, 0.17, 0.23], vetement: [0.42, 0.60, 0.98] };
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
        var mp0 = L.property("ADBE Mask Parade"); for (i = mp0.numProperties; i >= 1; i--) if (/^IO trou /.test(mp0.property(i).name)) mp0.property(i).remove();   // les trous des autres parties restent dans la case
        var b = IO_box(L, c.time), m = L.property("ADBE Mask Parade").addProperty("ADBE Mask Atom"), sh = new Shape();
        sh.vertices = [[b.cx - b.w * 0.15, b.cy - b.h * 0.15], [b.cx + b.w * 0.15, b.cy - b.h * 0.15], [b.cx + b.w * 0.15, b.cy + b.h * 0.15], [b.cx - b.w * 0.15, b.cy + b.h * 0.15]]; sh.closed = true;
        m.property("ADBE Mask Shape").setValue(sh); m.name = nm; m.property("ADBE Mask Feather").setValue([2, 2]);
        IO_trou(c, s[0], L, nm);
        L.selected = true; s[0].selected = false;
        return "Partie « " + nm + " » creee au-dessus. Redessine son masque a la plume (double-clic sur le masque), puis anime-la. Le trou derriere est bouche tout seul (calque « IO Fond »).";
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
                IO_byName(ww, /^(wave height|hauteur)/i, Math.round(3 * u * k)); IO_byName(ww, /^(wave width|largeur)/i, Math.round(120 * u)); IO_byName(ww, /^(wave speed|vitesse)/i, 0.6); try { ww.property("ADBE Wave Warp-0006").setValue(2); } catch (e) {}   // bords fixes : pas de vide sur les cotes
                continue;
            }
            var sp = IO_slider(L, id == "cheveux" ? "IO Vitesse cheveux" : "IO Vitesse vetement", id == "cheveux" ? 90 : 70);
            var td = IO_fx(L, "ADBE Turbulent Displace"); td.name = IO_name(L, id == "cheveux" ? "IO Cheveux" : "IO Vetement");   // apres le curseur : ajouter un effet invalide les references
            td.property("ADBE Turbulent Displace-0002").setValue(4 * k); td.property("ADBE Turbulent Displace-0003").setValue(Math.round((id == "cheveux" ? 42 : 52) * u));
            td.property("ADBE Turbulent Displace-0006").expression = 'time*' + sp + '+' + (IO_seed(L) * 100).toFixed(0);
        }
        return (id == "cheveux" ? "Cheveux qui bougent" : (id == "vent" ? "Vent" : "Vetement qui flotte")) + " (turbulence 4, taille " + (id == "cheveux" ? 42 : 52) + ") sur " + s.length + " calque(s). Reglage : vitesse dans les effets.";
    }
    if (id == "clignement" || id == "sourcil") {
        s = IO_sel(c, id == "clignement" ? "Selectionne le ou les calques des yeux." : "Selectionne le ou les sourcils.");
        for (i = 0; i < s.length; i++) {
            L = s[i]; var bb = IO_box(L, c.time);
            var per = IO_slider(L, "IO Intervalle (s)", 3.4);
            var blink = 'var p=Math.max(0.6,' + per + '), t=time%p, d=0.24, b=t<d?Math.sin(t/d*Math.PI):0;';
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
    if (id == "bouche") {   // 3 poses tenues comme en anime (fermee, demi, ouverte) au lieu d'une bouche etiree au hasard
        s = IO_sel(c, "Selectionne le calque de la bouche (dessinee ouverte).");
        var aud = null; for (i = 1; i <= c.numLayers; i++) if (/audio amplitude|amplitude audio/i.test(c.layer(i).name)) aud = c.layer(i);
        for (i = 0; i < s.length; i++) IO_bouche(c, s[i], aud, k);
        return (aud ? "Bouche synchronisee sur « " + aud.name + " »" : "Bouche qui parle, 3 poses (fermee, demi, ouverte)") + ". Reglages sur le calque : IO Pose, IO Vitesse, IO Courbe, IO Trait." + (aud ? "" : " Pour suivre ta voix : clic droit sur l'audio > Assistant d'images cles > Convertir l'audio en images cles, puis relance.");
    }
    if (id == "main") {
        s = IO_sel(c, "Selectionne la main (mets l'ancre au poignet avec l'outil Deplacement arriere-plan).");
        for (i = 0; i < s.length; i++) IO_T(s[i]).property("ADBE Rotate Z").expression = 'value+' + (3 * k).toFixed(1) + '*Math.sin((time+' + IO_seed(s[i]).toFixed(2) + ')*Math.PI*1.2)';
        return "Main qui bouge (rotation douce autour de l'ancre).";
    }
    // ---------- camera & profondeur
    if (id == "transition") {   // 1 planche avec un masque par case, ou plusieurs calques, ou rien (= sur la coupe a la tete de lecture)
        var sl0 = c.selectedLayers, tl = []; for (i = 0; i < sl0.length; i++) if (!(sl0[i] instanceof CameraLayer || sl0[i] instanceof LightLayer) && !/^IO Transition/.test(sl0[i].name)) tl.push(sl0[i]);
        var fd0 = c.frameDuration, cuts = [], mode;
        if (tl.length == 1 && tl[0].property("ADBE Mask Parade") && tl[0].property("ADBE Mask Parade").numProperties > 1) { tl = IO_cases(c, tl[0], D); mode = tl.length + " cases mises a la suite, plein ecran"; for (i = 1; i < tl.length; i++) cuts.push(tl[i].inPoint); }
        else if (tl.length > 1) {
            tl.sort(function (a, b) { return Math.abs(a.inPoint - b.inPoint) > fd0 / 2 ? a.inPoint - b.inPoint : a.index - b.index; });
            var suite = true; for (i = 1; i < tl.length; i++) if (tl[i].inPoint - tl[i - 1].inPoint < fd0 / 2) suite = false;
            if (!suite) { var t1 = c.time, d1 = Math.min(D, (c.duration - t1) / tl.length); if (d1 < 0.3) throw "Pas assez de place apres la tete de lecture : recule-la ou allonge la compo."; for (i = 0; i < tl.length; i++) { tl[i].startTime += t1 + i * d1 - tl[i].inPoint; if (tl[i].outPoint > t1 + (i + 1) * d1) tl[i].outPoint = t1 + (i + 1) * d1; } }
            for (i = 1; i < tl.length; i++) cuts.push(tl[i].inPoint); mode = tl.length + " calques" + (suite ? "" : " mis a la suite");
        } else {
            var tc = c.time, best = 0.5; for (i = 1; i <= c.numLayers; i++) { var li = c.layer(i), di = Math.abs(li.inPoint - c.time); if (!li.adjustmentLayer && li.inPoint > fd0 && di < best) { best = di; tc = li.inPoint; } }
            cuts.push(tc); mode = "posee sur la coupe";
        }
        var tls = []; for (i = 0; i < cuts.length; i++) tls.push(IO_transi(c, cuts[i], k));
        for (i = 1; i <= c.numLayers; i++) c.layer(i).selected = false; for (i = 0; i < tls.length; i++) tls[i].selected = true;
        return "Transition : " + mode + ". Copie-colle le calque « IO Transition » sur une autre coupe (repere COUPE), et regle direction, force et points dans ses effets.";
    }
    if (id == "parallax") {
        s = IO_sel(c, "Selectionne les calques du decor et du perso (le plus haut = le plus proche).");
        var n = s.length; s.sort(function (a, b) { return a.index - b.index; });
        var Zc = c.width * 50 / 36, bord = Math.max(0, 80 * u * k / c.width - 160 * u * k / Zc) + 0.012;   // camera 50 mm ; "bord" : juste ce qu'il faut pour que le decor couvre toujours l'ecran
        for (i = 0; i < n; i++) { L = s[i]; L.threeDLayer = true; var z = (i - (n - 1)) * -220 * u; var pp = IO_T(L).property("ADBE Position").value; IO_T(L).property("ADBE Position").setValue([pp[0], pp[1], -z]); var f = (1 + (-z) / Zc) * (i == n - 1 ? 1 + bord : 1); var ss = IO_T(L).property("ADBE Scale").value; IO_T(L).property("ADBE Scale").setValue([ss[0] * f, ss[1] * f, 100]); }
        var cam = c.layers.addCamera(IO_uniq(c, "IO Camera"), [c.width / 2, c.height / 2]);
        var cp = cam.property("ADBE Transform Group").property("ADBE Position"), cv = [c.width / 2, c.height / 2, -Zc];   // valeurs fixees ici : sinon AE reprend la derniere camera utilisee et le decor laisse voir du noir
        cam.property("ADBE Camera Options Group").property("ADBE Camera Zoom").setValue(Zc); cam.property("ADBE Transform Group").property("ADBE Anchor Point").setValue([c.width / 2, c.height / 2, 0]);
        cp.setValueAtTime(c.time, cv); cp.setValueAtTime(c.time + D, [cv[0] + 40 * u * k, cv[1], cv[2] + 160 * u * k]);
        try { var ez = [new KeyframeEase(0, 60)]; cp.setTemporalEaseAtKey(1, ez, ez); cp.setTemporalEaseAtKey(2, ez, ez); } catch (e) {}
        return "Profondeur : " + n + " plans en 3D + camera qui avance sur la Duree. Plus de profondeur : ecarte les Z.";
    }
    if (id == "pan_v" || id == "pan_h" || id == "zoom_lent") {
        s = IO_sel(c, "Selectionne la planche / la case.");
        for (i = 0; i < s.length; i++) {
            L = s[i]; var tr = IO_T(L), t0 = c.time;
            if (id == "zoom_lent") { var S = tr.property("ADBE Scale"), v0 = S.value; S.setValueAtTime(t0, v0); S.setValueAtTime(t0 + D, [v0[0] * (1 + 0.08 * k), v0[1] * (1 + 0.08 * k)]); }
            else { var P = tr.property("ADBE Position"), q0 = P.value, d = id == "pan_v" ? [0, -0.25 * c.height * k] : [-0.25 * c.width * k, 0]; var ax = id == "pan_v" ? 1 : 0, e = IO_pan(c, L, ax, Math.abs(d[ax])), q1 = q0.slice(0); if (e) { q0 = e[0]; q1 = e[1]; } else { q1[0] += d[0]; q1[1] += d[1]; } P.setValueAtTime(t0, q0); P.setValueAtTime(t0 + D, q1); }
        }
        return (id == "zoom_lent" ? "Zoom lent +8 %" : "Balayage de la planche") + " sur la Duree.";
    }
    if (id == "impact") {
        var a2 = c.layers.addSolid([1, 1, 1], IO_uniq(c, "IO Impact"), c.width, c.height, 1); a2.adjustmentLayer = true; a2.inPoint = c.time; a2.outPoint = c.time + 4 * c.frameDuration;
        IO_fx(a2, "ADBE Invert"); try { var th = IO_fx(a2, "ADBE Threshold2"); var tp = th.property(1); tp.setValue(tp.value <= 1 ? 0.5 : 128); } catch (e) {}
        IO_T(a2).property("ADBE Opacity").expression = 'Math.floor((time-inPoint)/thisComp.frameDuration)%2==0?100:0';
        return "Image d'impact (noir et blanc inverse, 4 images) a la tete de lecture.";
    }
    if (id == "lignes") {
        var sl = c.layers.addShape(); sl.name = IO_uniq(c, "IO Lignes de vitesse"); IO_T(sl).property("ADBE Position").setValue([c.width / 2, c.height / 2]);
        var g = sl.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group"); g.name = "lignes";
        var pth = g.property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Group"), shp = new Shape(), R = Math.max(c.width, c.height);
        shp.vertices = [[0, -0.36 * R], [18 * u, -R], [-18 * u, -R]]; shp.closed = true; pth.property("ADBE Vector Shape").setValue(shp);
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
        for (i = 0; i < s.length; i++) { var tn = IO_fx(s[i], "ADBE Tint"); tn.name = IO_name(s[i], "IO Couleur " + id.substr(7)); var chv = id == "teinte_cheveux"; tn.property(1).setValue(chv ? [0.24, 0.14, 0.42, 1] : [0, 0, 0, 1]); tn.property(2).setValue(chv ? [0.78, 0.66, 1, 1] : [col[0], col[1], col[2], 1]); tn.property(3).setValue(100); }
        return (id == "teinte_cheveux" ? "Teinte appliquee (le noir des cheveux prend la couleur)." : "Teinte appliquee (le noir reste noir, le blanc prend la couleur).") + " Change la couleur avec la pipette de l'effet Teinte.";
    }
    if (id == "contour") {
        s = IO_sel(c, "Selectionne le perso.");
        for (i = 0; i < s.length; i++) {
            L = s[i]; var d3 = L.duplicate(); d3.name = IO_uniq(c, "IO Contour " + L.name); d3.moveAfter(L);
            var fl = IO_fx(d3, "ADBE Fill"); fl.property("ADBE Fill-0002").setValue([1, 1, 1, 1]);
            var mm = IO_fx(d3, "ADBE Minimax"); mm.property("ADBE Minimax-0001").setValue(2); mm.property("ADBE Minimax-0002").setValue(Math.round(8 * u * k)); mm.property("ADBE Minimax-0003").setValue(2);   // couleur ET alpha : sans l'alpha, le contour restait cache derriere le perso
        }
        return "Contour blanc (autocollant) sous le perso.";
    }
    if (id == "lumiere") {
        var lr = c.layers.addSolid([1, 1, 1], IO_uniq(c, "IO Lumiere"), c.width, c.height, 1); lr.adjustmentLayer = true;
        var gl = IO_fx(lr, "ADBE Glo2"); gl.property("ADBE Glo2-0002").setValue(82); gl.property("ADBE Glo2-0003").setValue(Math.round(40 * u)); gl.property("ADBE Glo2-0004").setValue(0.35 * k);
        try { var ray = IO_fx(lr, "CC Light Rays"); IO_byName(ray, /^(intensity|intensit)/i, 25 * k); } catch (e) {}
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
