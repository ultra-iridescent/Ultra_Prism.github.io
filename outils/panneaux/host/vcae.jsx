// UltraJaune pour After Effects (v6.0) : memes fiches que dans Premiere, posees en images cles sur les calques selectionnes.
// Canaux : s, sx, sy (% de l'echelle actuelle), x, y (decalage en % de la compo), ax, ay (position absolue 0-1 de la compo),
// r (degres ajoutes), o (% de l'opacite actuelle) ; loop = boucle sur la Duree ; dynDur = etale sur la Duree ; lin = lineaire ; set = valeurs fixes.
function VCP_q(s) { return '"' + String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\r\n|\r|\n/g, "\\n") + '"'; }
function VCP_ok(msg) { return '{"ok":true,"msg":' + VCP_q(msg) + '}'; }
function VCP_err(msg) { return '{"ok":false,"err":' + VCP_q(msg) + '}'; }
function VCA_lerp(ch, f) {
    if (f <= ch[0][0]) return ch[0][1];
    for (var i = 1; i < ch.length; i++) if (f <= ch[i][0]) { var a = ch[i - 1], b = ch[i], t = (f - a[0]) / Math.max(1e-4, b[0] - a[0]); return a[1] + (b[1] - a[1]) * t; }
    return ch[ch.length - 1][1];
}
function VCA_union(k, names, loopEnd) {
    var m = {}, r = [], i, j;
    for (i = 0; i < names.length; i++) if (k[names[i]]) for (j = 0; j < k[names[i]].length; j++) m[k[names[i]][j][0]] = 1;
    if (loopEnd) m[loopEnd] = 1;
    for (i in m) if (m.hasOwnProperty(i)) r.push(parseFloat(i));
    r.sort(function (a, b) { return a - b; });
    return r;
}
function VCA_keys(c, prop, t0, list, lin) {
    try { prop.expression = ""; } catch (e) {}
    var fd = c.frameDuration, ty = prop.propertyValueType, n = (ty == PropertyValueType.ThreeD) ? 3 : ((ty == PropertyValueType.TwoD) ? 2 : 1), ts = [], last = -1, i;
    for (i = 0; i < list.length; i++) { var t = Math.round((t0 + list[i][0] / 30) / fd) * fd; if (t <= last) t = last + fd; prop.setValueAtTime(t, list[i][1]); ts.push(t); last = t; }
    for (i = 0; i < ts.length; i++) {
        var idx = prop.nearestKeyIndex(ts[i]);
        try {
            if (lin) prop.setInterpolationTypeAtKey(idx, KeyframeInterpolationType.LINEAR, KeyframeInterpolationType.LINEAR);
            else {
                prop.setInterpolationTypeAtKey(idx, KeyframeInterpolationType.BEZIER, KeyframeInterpolationType.BEZIER);
                var e = []; for (var d = 0; d < n; d++) e.push(new KeyframeEase(0, 33.33));
                prop.setTemporalEaseAtKey(idx, e, e);
            }
        } catch (er) {}
    }
    return ts;
}
function VCA_apply(c, L, spec, opt) {
    var tr = L.property("ADBE Transform Group"), t0 = c.time, amp = opt.amp, k = spec.k || {}, W = c.width, H = c.height, used = 0, i, f, list;
    if (spec.dynDur) {
        var target = Math.max(6, opt.dur * 30), fac = target / spec.d, kk = {}, ch;
        for (ch in k) { kk[ch] = []; for (i = 0; i < k[ch].length; i++) kk[ch].push([k[ch][i][0] * fac, k[ch][i][1]]); }
        k = kk; spec.d = target;
    }
    var tEnd = t0 + Math.max(spec.d, opt.dur * 30) / 30;
    var loop = function (p) { if (spec.loop) try { p.expression = 'time<' + tEnd.toFixed(4) + '?loopOut("cycle"):value'; } catch (e) {} };
    var dev = function (v) { return 100 + (v - 100) * amp; };
    if (k.s || k.sx || k.sy) {
        var S = tr.property("ADBE Scale"), v = S.valueAtTime(t0, false), fr = VCA_union(k, ["s", "sx", "sy"]); list = [];
        for (i = 0; i < fr.length; i++) {
            f = fr[i]; var s = dev(k.s ? VCA_lerp(k.s, f) : 100) / 100, sx = dev(k.sx ? VCA_lerp(k.sx, f) : 100) / 100, sy = dev(k.sy ? VCA_lerp(k.sy, f) : 100) / 100;
            var nv = v.slice(0); nv[0] = v[0] * s * sx; nv[1] = v[1] * s * sy; list.push([f, nv]);
        }
        VCA_keys(c, S, t0, list, spec.lin); loop(S); used++;
    }
    if (k.x || k.y || k.ax || k.ay) {
        var Po = tr.property("ADBE Position"), fr2 = VCA_union(k, ["x", "y", "ax", "ay"]);
        var at = function (f2, d) {   // valeur de la dimension d (0 = x, 1 = y) a l'image f2
            var abs = d ? k.ay : k.ax, off = d ? k.y : k.x, base = d ? p0[1] : p0[0], size = d ? H : W;
            if (abs) return VCA_lerp(abs, f2) * size;
            return base + (off ? VCA_lerp(off, f2) / 100 * size * amp : 0);
        };
        var p0;
        if (Po.dimensionsSeparated) {
            var PX = tr.property("ADBE Position_0"), PY = tr.property("ADBE Position_1"); p0 = [PX.valueAtTime(t0, false), PY.valueAtTime(t0, false)];
            var lx = [], ly = [];
            for (i = 0; i < fr2.length; i++) { lx.push([fr2[i], at(fr2[i], 0)]); ly.push([fr2[i], at(fr2[i], 1)]); }
            if (k.x || k.ax) { VCA_keys(c, PX, t0, lx, spec.lin); loop(PX); }
            if (k.y || k.ay) { VCA_keys(c, PY, t0, ly, spec.lin); loop(PY); }
        } else {
            p0 = Po.valueAtTime(t0, false); list = [];
            for (i = 0; i < fr2.length; i++) { var q = p0.slice(0); q[0] = at(fr2[i], 0); q[1] = at(fr2[i], 1); list.push([fr2[i], q]); }
            VCA_keys(c, Po, t0, list, spec.lin); loop(Po);
        }
        used++;
    }
    if (k.r) {
        var R = tr.property("ADBE Rotate Z"), r0 = R.valueAtTime(t0, false); list = [];
        for (i = 0; i < k.r.length; i++) list.push([k.r[i][0], r0 + k.r[i][1] * amp]);
        VCA_keys(c, R, t0, list, spec.lin); loop(R); used++;
    }
    if (k.o) {
        var O = tr.property("ADBE Opacity"), o0 = O.valueAtTime(t0, false); if (o0 < 1) o0 = 100; list = [];
        for (i = 0; i < k.o.length; i++) list.push([k.o[i][0], o0 * k.o[i][1] / 100]);
        VCA_keys(c, O, t0, list, spec.lin); used++;
    }
    if (spec.set) {
        var P2 = tr.property("ADBE Position");
        try { if (spec.set.ax !== undefined && !P2.numKeys && !P2.dimensionsSeparated) { var pv = P2.value; pv[0] = spec.set.ax * W; P2.setValue(pv); } } catch (e) {}
        try { if (spec.set.s !== undefined) { var S2 = tr.property("ADBE Scale"); if (!S2.numKeys) { var sv = S2.value; sv[0] = spec.set.s; sv[1] = spec.set.s; S2.setValue(sv); } } } catch (e) {}
        used++;
    }
    if (!spec.lin) try { L.motionBlur = true; c.motionBlur = true; } catch (e) {}
    return used;
}
function VCP_run(specStr, optStr) {
    var c = app.project ? app.project.activeItem : null;
    if (!(c && c instanceof CompItem)) return VCP_err("Ouvre une composition (clique dans sa timeline).");
    var spec, opt;
    try { spec = eval("(" + specStr + ")"); opt = eval("(" + optStr + ")") || {}; } catch (e) { return VCP_err("Parametres invalides."); }
    opt.amp = (opt.amp || 100) / 100; opt.dur = opt.dur > 0 ? opt.dur : 2;
    var s = c.selectedLayers, n = 0, errs = [];
    if (!s.length) return VCP_err("Selectionne le chibi (calque) dans la timeline, puis place la tete de lecture.");
    app.beginUndoGroup("UltraJaune - " + (spec.n || "mouvement"));
    try {
        for (var i = 0; i < s.length; i++) {
            if (s[i] instanceof CameraLayer || s[i] instanceof LightLayer) continue;
            try { if (VCA_apply(c, s[i], spec, opt)) n++; } catch (e) { errs.push(s[i].name + " : " + e); }
        }
    } finally { app.endUndoGroup(); }
    if (!n) return VCP_err(errs[0] || "Aucun calque compatible (les cameras et lumieres sont ignorees).");
    return VCP_ok((spec.n || "Mouvement") + " applique sur " + n + " calque" + (n > 1 ? "s" : "") + " (Ctrl+Z pour annuler)");
}
