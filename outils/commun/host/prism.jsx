// Prism, commun aux 6 plugins : aller d'un effet pose a l'autre. ExtendScript (ES3). Source : outils/commun.
function PRISM_q(s) { return '"' + String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/[\r\n\t]/g, " ") + '"'; }
function PRISM_rep(ok, m) { return '{"ok":' + ok + ',"' + (ok ? "msg" : "err") + '":' + PRISM_q(m) + "}"; }
// Premiere : un clip compte s'il porte un effet ajoute, des images cles de Trajectoire / Opacite, ou si c'est un son pose par Ultra Bleu
function PRISM_marque(it, audio) {
    var i, j, c;
    if (audio && /^SFX \|/.test(it.name)) return it.name.split(" | ")[1] || "SFX";
    try {
        c = it.components; if (c.numItems > 2) return c[c.numItems - 1].displayName;
        if (!audio) for (i = 0; i < c.numItems; i++) for (j = 0; j < c[i].properties.numItems && j < 6; j++) if (c[i].properties[j].isTimeVarying()) return c[i].displayName;
    } catch (e) {}
    return null;
}
function PRISM_sautPr(d) {
    var s = app.project ? app.project.activeSequence : null; if (!s) return PRISM_rep(false, "Ouvre d'abord une sequence.");
    var ph = s.getPlayerPosition().seconds, best = null, G = [s.videoTracks, s.audioTracks], g, t, i, C, it, x, m, e = 0.002;
    // sur chaque piste, on part du cote de la tete de lecture et on s'arrete au premier trouve
    for (g = 0; g < 2; g++) for (t = 0; t < G[g].numTracks; t++) {
        C = G[g][t].clips;
        for (i = d > 0 ? 0 : C.numItems - 1; i >= 0 && i < C.numItems; i += d) {
            it = C[i]; x = it.start.seconds; if ((x - ph) * d <= e) continue; if (best && (x - best.x) * d >= -e) break;
            m = PRISM_marque(it, g == 1); if (m) { best = { x: x, it: it, m: m, k: it.start.ticks }; break; }
        }
    }
    if (!best) return PRISM_rep(false, d > 0 ? "Pas d'autre effet apres la tete de lecture." : "Pas d'autre effet avant la tete de lecture.");
    var a = s.getSelection(); for (i = 0; a && i < a.length; i++) a[i].setSelected(false, true);
    s.setPlayerPosition(best.k); best.it.setSelected(true, true);
    return PRISM_rep(true, best.m + " : " + best.it.name);
}
// After Effects : calques crees par les plugins (VC, MK, IO, IV...), calques avec effets ou images cles
function PRISM_marqueAE(L) {
    if (/^(VC|MK|V2|IO|IV|UJ|UV)[ _]/.test(L.name)) return "Prism"; var F = L.property("ADBE Effect Parade"), T = L.property("ADBE Transform Group"), i;
    if (F && F.numProperties) return F.property(F.numProperties).name;
    if (T) for (i = 1; i <= T.numProperties; i++) if (T.property(i).numKeys) return T.property(i).name;
    return null;
}
function PRISM_sautAE(d) {
    var c = app.project ? app.project.activeItem : null; if (!(c && c instanceof CompItem)) return PRISM_rep(false, "Ouvre une composition.");
    var best = null, i, L, x, m, e = c.frameDuration / 2;
    for (i = 1; i <= c.numLayers; i++) {
        L = c.layer(i); x = Math.max(0, L.inPoint); if ((x - c.time) * d <= e || x >= c.duration || (best && (x - best.x) * d >= -e)) continue;
        m = PRISM_marqueAE(L); if (m) best = { x: x, L: L, m: m };
    }
    if (!best) return PRISM_rep(false, d > 0 ? "Pas d'autre effet apres la tete de lecture." : "Pas d'autre effet avant la tete de lecture.");
    for (i = 1; i <= c.numLayers; i++) if (c.layer(i).selected) c.layer(i).selected = false;
    c.time = best.x; best.L.selected = true; return PRISM_rep(true, best.m + " : " + best.L.name);
}
function PRISM_saut(d) { return typeof CompItem == "undefined" ? PRISM_sautPr(d) : PRISM_sautAE(d); }
