// Infra-Vert : moteur (Premiere Pro + After Effects). Ajoute / regle l'effet Lumetri du clip ou calque selectionne,
// capture l'image de la tete de lecture et ouvre les dossiers de presets.
function IV_q(s) { return '"' + String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\r\n|\r|\n/g, "\\n") + '"'; }
function IV_ok(msg, extra) { var s = '{"ok":true,"msg":' + IV_q(msg); if (extra) for (var k in extra) s += ',' + IV_q(k) + ':' + IV_q(extra[k]); return s + '}'; }
function IV_err(msg) { return '{"ok":false,"err":' + IV_q(msg) + '}'; }
function IV_isAE() { return (typeof app !== "undefined") && (typeof app.project !== "undefined") && (typeof CompItem !== "undefined"); }
// reglages -> parametres Lumetri (anglais / francais). n = occurrence (0 = premiere, -1 = derniere)
var IV_MAP = [
    ["temp", /^(temperature|température)$/i, 0], ["tint", /^(tint|teinte)$/i, 0], ["exposure", /^(exposure|exposition)$/i, 0],
    ["contrast", /^(contrast|contraste)$/i, 0], ["highlights", /^(highlights|tons clairs|hautes lumières)$/i, 0], ["shadows", /^(shadows|tons foncés|ombres)$/i, 0],
    ["whites", /^(whites|blancs)$/i, 0], ["blacks", /^(blacks|noirs)$/i, 0], ["saturation", /^saturation$/i, 0],
    ["faded", /(faded film|film fané|film délavé|délavement)/i, 0], ["vibrance", /^(vibrance|vivacité)$/i, 0],
    ["vignette", /^(amount|quantité|gain)$/i, -1]
];
function IV_setAll(props, p) {   // props : [{name, set(v)}] dans l'ordre d'affichage
    var n = 0, i, j;
    for (i = 0; i < IV_MAP.length; i++) {
        var key = IV_MAP[i][0]; if (p[key] === undefined || p[key] === null) continue;
        var hits = [];
        for (j = 0; j < props.length; j++) if (IV_MAP[i][1].test(props[j].name)) hits.push(props[j]);
        if (!hits.length) continue;
        var h = IV_MAP[i][2] < 0 ? hits[hits.length - 1] : hits[Math.min(IV_MAP[i][2], hits.length - 1)];
        try { h.set(p[key]); n++; } catch (e) {}
    }
    return n;
}
// ---------- Premiere
function IV_ppSel() {
    var seq = app.project.activeSequence, out = []; if (!seq) return out;
    for (var t = 0; t < seq.videoTracks.numTracks; t++) { var tr = seq.videoTracks[t]; for (var c = 0; c < tr.clips.numItems; c++) { var cl = tr.clips[c]; try { if (cl.isSelected()) out.push({ item: cl, track: t, index: c }); } catch (e) {} } }
    return out;
}
function IV_ppQe(sel) {
    app.enableQE(); var q = qe.project.getActiveSequence(), qt = q.getVideoTrackAt(sel.track), rank = -1;
    for (var j = 0; j < qt.numItems; j++) { var qi = qt.getItemAt(j); if (qi && qi.type != "Empty") { rank++; if (rank == sel.index) return qi; } }
    return null;
}
function IV_ppLumetri(sel, create) {
    var comps = sel.item.components, i;
    for (i = comps.numItems - 1; i >= 0; i--) if (/lumetri/i.test(comps[i].displayName)) return comps[i];
    if (!create) return null;
    var qi = IV_ppQe(sel); if (!qi) return null;
    var list = qe.project.getVideoEffectList(), name = null;
    for (i = 0; i < list.length; i++) if (/lumetri/i.test(String(list[i]))) { name = String(list[i]); break; }
    if (!name) return null;
    qi.addVideoEffect(qe.project.getVideoEffectByName(name));
    comps = sel.item.components;
    for (i = comps.numItems - 1; i >= 0; i--) if (/lumetri/i.test(comps[i].displayName)) return comps[i];
    return null;
}
function IV_ppProps(comp) {
    var out = [];
    for (var i = 0; i < comp.properties.numItems; i++) (function (pr) { out.push({ name: String(pr.displayName), set: function (v) { pr.setValue(v, true); } }); })(comp.properties[i]);
    return out;
}
// ---------- After Effects
function IV_aeProps(fx) {
    var out = [];
    var walk = function (g) {
        for (var i = 1; i <= g.numProperties; i++) {
            var pr = g.property(i);
            if (pr.propertyType == PropertyType.PROPERTY) { if (pr.propertyValueType == PropertyValueType.OneD) (function (p) { out.push({ name: String(p.name), set: function (v) { p.setValue(v); } }); })(pr); }
            else walk(pr);
        }
    };
    walk(fx); return out;
}
function IV_aeLumetri(L, create) {
    var fp = L.property("ADBE Effect Parade");
    for (var i = fp.numProperties; i >= 1; i--) if (fp.property(i).matchName == "ADBE Lumetri") return fp.property(i);
    return create ? fp.addProperty("ADBE Lumetri") : null;
}
// ---------- appliquer : p = reglages ; look = nom du LUT a choisir (ou "")
function IV_apply(pStr, look) {
    var p; try { p = eval("(" + pStr + ")"); } catch (e) { return IV_err("Reglages invalides."); }
    var n = 0, nb = 0;
    if (IV_isAE()) {
        var c = app.project.activeItem; if (!(c && c instanceof CompItem)) return IV_err("Ouvre une composition.");
        var s = c.selectedLayers; if (!s.length) return IV_err("Selectionne le calque (ou un calque d'effets) a etalonner.");
        app.beginUndoGroup("Infra-Vert");
        try { for (var i = 0; i < s.length; i++) { var fx = IV_aeLumetri(s[i], true); if (!fx) continue; if (look) try { fx.name = "IV " + look; } catch (e) {} n += IV_setAll(IV_aeProps(fx), p); nb++; } }
        finally { app.endUndoGroup(); }
    } else {
        var sel = IV_ppSel(); if (!sel.length) return IV_err("Selectionne le clip video (ou un calque d'effets) dans la timeline.");
        for (var k = 0; k < sel.length; k++) { var comp = IV_ppLumetri(sel[k], true); if (!comp) continue; n += IV_setAll(IV_ppProps(comp), p); nb++; }
    }
    if (!nb) return IV_err("Lumetri introuvable dans ta version.");
    return IV_ok((look ? "Lumetri ajoute. Choisis « IV " + look + " » dans Lumetri > Créatif > Look (nom copié). " : "Réglages appliqués. ") + "(" + n + " parametres sur " + nb + " element" + (nb > 1 ? "s" : "") + ")");
}
// ---------- image de la tete de lecture (apercu sur ta vraie image)
function IV_frame() {
    var f = new File(Folder.temp.fsName + "/infravert_apercu.png"); try { if (f.exists) f.remove(); } catch (e) {}
    try {
        if (IV_isAE()) {
            var c = app.project.activeItem; if (!(c && c instanceof CompItem)) return IV_err("Ouvre une composition.");
            c.saveFrameToPng(c.time, f);
            for (var w = 0; w < 50 && !f.exists; w++) $.sleep(100);
        } else {
            app.enableQE(); var q = qe.project.getActiveSequence(); if (!q) return IV_err("Ouvre une sequence.");
            var base = Folder.temp.fsName + "/infravert_apercu"; q.exportFramePNG(q.CTI.timecode, base);
            for (var w2 = 0; w2 < 50 && !f.exists; w2++) $.sleep(100);
        }
        if (!f.exists) return IV_err("Capture impossible sur ta version.");
        return IV_ok("Image capturee.", { file: f.fsName.replace(/\\/g, "/") });
    } catch (e) { return IV_err("Capture impossible : " + e); }
}
function IV_open(path) { try { var d = new Folder(path); if (!d.exists) return IV_err("Dossier introuvable : " + path); d.execute(); return IV_ok("Dossier ouvert."); } catch (e) { return IV_err(String(e)); } }
