// =====================================================================
//  Ultra Bleu : pose des SFX dans Premiere (marques, clips, tete de lecture). Charge apres vcpr.jsx (VCP_*).
//  Le panneau (sfx.js) choisit et mesure les sons ; ici on lit la sequence et on pose de vrais clips audio :
//  point d'entree / sortie, volume, fondus en images cles, filtres. Chaque clip pose s'appelle "SFX | famille | fichier".
// =====================================================================
var SFX_TAG = "SFX | ";
function SFX_path(it) { try { return it.projectItem ? String(it.projectItem.getMediaPath() || "") : ""; } catch (e) { return ""; } }
function SFX_isText(it, tr) {
    var n = String(it.name), p = SFX_path(it), i;
    try { if (it.isMGT && it.isMGT()) return true; } catch (e) {}
    try { for (i = 0; i < it.components.numItems; i++) if (/ADBE Text|Capsule/i.test(it.components[i].matchName) || /^(text|texte)\b/i.test(it.components[i].displayName)) return true; } catch (e2) {}
    if (/(^|[^a-z])(txt|texte?s?|titres?|titles?|mots?|sous[-_ ]?titres?|captions?|lettrage)([^a-z]|$)/i.test(n)) return true;
    // rendu de texte (MOT_EN_CAPITALES.mov pose au-dessus de l'image), hors decors et effets
    return tr > 0 && /\.(mov|png|webm)$/i.test(p || n) && /^([A-Z]+\d+_)?[A-Z\u00c0-\u00dc][A-Z\u00c0-\u00dc_' -]{2,}\.\w+$/.test(n) && !/FOND|RAYON|PARTICUL|ETINCEL|\u00c9TINCEL|COFFRE|OVERLAY|GRIS|WHIP|FLASH|LOGO|FLOU|FUM|GRAIN|LIGHT|LUMI|CADRE|OUTRO|INTRO/.test(n);
}
function SFX_clip(it, tr, audio) {
    var o = { t: it.start.seconds, end: it.end.seconds, name: String(it.name), id: String(it.nodeId), tr: tr };
    if (audio) { o.audio = true; o.path = SFX_path(it); o.ss = it.inPoint.seconds; if (o.name.indexOf(SFX_TAG) === 0) o.sfx = o.name.split(" | ")[1]; }
    else o.txt = SFX_isText(it, tr);
    return o;
}
function SFX_state() {
    var seq = VCP_seq(); if (!seq) return VCP_err("Ouvre d'abord une s\u00e9quence.");
    try {
        var o = { ok: true, seq: String(seq.name), id: String(seq.sequenceID), fps: VCP_fps(seq), ph: seq.getPlayerPosition().seconds, marks: [], sel: [], vid: [], sfx: [], io: null }, i, j, k, m, it, tr, ids = {};
        var a = Number(seq.getInPoint()), b = Number(seq.getOutPoint()); if (b > a && a >= 0) o.io = [a, b];
        o.end = Number(seq.end) / VCP_TPS;
        var mk = function (ms, f, src) { var q = ms ? ms.getFirstMarker() : null, n = 0; while (q && n++ < 2000) { var t = f(q.start.seconds); if (t !== null) o.marks.push({ t: t, end: f(q.end.seconds) || t, name: String(q.name || ""), com: String(q.comments || ""), src: src }); q = ms.getNextMarker(q); } };
        mk(seq.markers, function (t) { return t; }, "");
        var sel = seq.getSelection(); for (i = 0; sel && i < sel.length; i++) if (sel[i]) ids[sel[i].nodeId] = 1;
        for (i = 0; i < seq.videoTracks.numTracks; i++) { tr = seq.videoTracks[i]; for (j = 0; j < tr.clips.numItems; j++) {
            it = tr.clips[j]; k = SFX_clip(it, i, false); o.vid.push(k);
            if (ids[it.nodeId]) { o.sel.push(k); try { mk(it.projectItem.getMarkers(), function (t) { t = it.start.seconds + t - it.inPoint.seconds; return t >= it.start.seconds - 0.001 && t < it.end.seconds ? t : null; }, k.name); } catch (e) {} }
        } }
        for (i = 0; i < seq.audioTracks.numTracks; i++) { tr = seq.audioTracks[i]; for (j = 0; j < tr.clips.numItems; j++) {
            it = tr.clips[j]; m = !!ids[it.nodeId]; if (!m && String(it.name).indexOf(SFX_TAG) !== 0) continue;
            k = SFX_clip(it, i, true); if (k.sfx) o.sfx.push(k); if (m) o.sel.push(k);
        } }
        o.marks.sort(function (x, y) { return x.t - y.t; });
        return VCP_json(o);
    } catch (e3) { return VCP_err("Lecture de la sequence impossible : " + e3); }
}
function SFX_bin() {
    var r = app.project.rootItem, i; for (i = 0; i < r.children.numItems; i++) if (r.children[i].type == ProjectItemType.BIN && r.children[i].name == "SFX auto") return r.children[i];
    return r.createBin("SFX auto");
}
function SFX_norm(p) { return String(p).replace(/\\/g, "/").replace(/^\/\/\?\//, "").toLowerCase(); }
function SFX_items(paths) {   // importe une seule fois chaque son dans le chutier "SFX auto"
    var bin = SFX_bin(), have = {}, todo = [], i, p;
    var lit = function () { have = {}; for (var k = 0; k < bin.children.numItems; k++) { try { have[SFX_norm(bin.children[k].getMediaPath())] = bin.children[k]; } catch (e) {} } };
    lit(); for (i = 0; i < paths.length; i++) { p = SFX_norm(paths[i]); if (!have[p]) { have[p] = 1; todo.push(new File(paths[i]).fsName); } }
    if (todo.length) { app.project.importFiles(todo, true, bin, false); lit(); }
    return have;
}
function SFX_libre(seq, t, mus) {   // la piste ne contient que nos sons (ou rien) ; les musiques ont leurs propres pistes
    var tr = seq.audioTracks[t], i; try { if (tr.isLocked && tr.isLocked()) return false; } catch (e) {}
    for (i = 0; i < tr.clips.numItems; i++) if (String(tr.clips[i].name).indexOf(SFX_TAG) !== 0 || (String(tr.clips[i].name).indexOf(SFX_TAG + "Musique") === 0) !== !!mus) return false;
    return true;
}
function SFX_place1(seq, a, b, essai, mus) {   // premiere de nos pistes libre sur [a, b], sinon une nouvelle piste stereo
    var i, j, tr, ok; for (i = 0; i < seq.audioTracks.numTracks; i++) {
        if (!SFX_libre(seq, i, mus)) continue; tr = seq.audioTracks[i]; ok = true;
        for (j = 0; j < tr.clips.numItems && ok; j++) if (tr.clips[j].start.seconds < b - 0.001 && tr.clips[j].end.seconds > a + 0.001) ok = false;
        if (ok) return i;
    }
    if (essai) return -1;
    app.enableQE(); var n = seq.audioTracks.numTracks; qe.project.getActiveSequence().addTracks(0, 0, 1, 1, n);
    return seq.audioTracks.numTracks > n ? SFX_place1(seq, a, b, true, mus) : -1;
}
function SFX_vol(it, s) {   // niveau (dB) et fondus a puissance constante ; Premiere : 1 = +15 dB
    var c = null, i, p = null; for (i = 0; i < it.components.numItems; i++) if (/^volume$/i.test(it.components[i].displayName) || /Internal Volume/i.test(it.components[i].matchName)) { c = it.components[i]; break; }
    if (!c) return false;
    p = VCP_param(c, 1, /^(level|niveau)$/i); if (!p) return false;
    var v = Math.pow(10, (Math.min(15, s.db) - 15) / 20), a = it.inPoint.seconds, b = it.outPoint.seconds, k = [];
    p.setValue(v, true); var fi = Math.min(s.fi || 0, (b - a) / 2), fo = Math.min(s.fo || 0, (b - a) / 2);
    if (fi > 0.015) k.push([a, 0], [a + fi / 2, 0.7071 * v], [a + fi, v]);
    if (fo > 0.015) k.push([b - fo, v], [b - fo / 2, 0.7071 * v], [b, 0]);
    if (k.length) { p.setTimeVarying(true); for (i = 0; i < k.length; i++) { p.addKey(k[i][0]); p.setValueAtKey(k[i][0], k[i][1], true); try { p.setInterpolationTypeAtKey(k[i][0], 0, true); } catch (e) {} } }
    return true;
}
function SFX_filtre(it, s) {
    var f = [["lp", [/^low ?pass$/i, /passe-?\s?bas/i]], ["hp", [/^high ?pass$/i, /passe-?\s?haut/i]]], i, j, L = [], l, nm, c;
    if (!s.lp && !s.hp) return; app.enableQE(); l = qe.project.getAudioEffectList(); for (i = 0; i < l.length; i++) L.push(String(l[i]));
    for (i = 0; i < 2; i++) if (s[f[i][0]]) { nm = VCP_fxName(L, f[i][1]); if (!nm) continue; VCP_qeItem(it).addAudioEffect(qe.project.getAudioEffectByName(nm)); c = it.components[it.components.numItems - 1]; for (j = 0; j < c.properties.numItems; j++) if (/cut ?off|coupe|coupure|fr.quence/i.test(c.properties[j].displayName)) {
            // Premiere recent : reglage de 0 a 1, frequence = k x valeur au carre (k mesure sur du bruit blanc) ; sinon en Hz
            c.properties[j].setValue(c.properties[j].getValue() <= 1 ? Math.sqrt(s[f[i][0]] / (i ? 27560 : 19490)) : s[f[i][0]], true); break;
        } }
}
function SFX_cherche(seq, id) { for (var i = 0; i < seq.audioTracks.numTracks; i++) for (var j = 0; j < seq.audioTracks[i].clips.numItems; j++) if (String(seq.audioTracks[i].clips[j].nodeId) == id) return seq.audioTracks[i].clips[j]; return null; }
// str = [{ path, ss, out, t, db, fi, fo, lp, hp, name, old }] : temps en secondes
function SFX_pose(str) {
    var seq = VCP_seq(); if (!seq) return VCP_err("Ouvre d'abord une s\u00e9quence.");
    var L = eval("(" + str + ")"), i, j, s, P = [], ids = [], rate = [], have, pi, k, tr, it, w;
    try {
        for (i = 0; i < L.length; i++) P.push(L[i].path);
        have = SFX_items(P);
        for (i = 0; i < L.length; i++) {
            s = L[i]; pi = have[SFX_norm(s.path)];
            if (!pi || pi === 1) { rate.push(s.name + " (import refuse)"); continue; }
            try {
                if (s.old) { w = SFX_cherche(seq, s.old); if (w) w.remove(false, false); }
                pi.setInPoint(s.ss, 4); pi.setOutPoint(s.out, 4);
                k = SFX_place1(seq, s.t, s.t + s.out - s.ss, false, s.name.indexOf("Musique") === 0); if (k < 0) { rate.push(s.name + " (pas de piste)"); continue; }
                tr = seq.audioTracks[k]; tr.overwriteClip(pi, s.t); it = null;
                for (j = 0; j < tr.clips.numItems; j++) if (Math.abs(tr.clips[j].start.seconds - s.t) < 0.03) it = tr.clips[j];
                if (!it) { rate.push(s.name + " (clip introuvable)"); continue; }
                it.name = SFX_TAG + s.name; try { SFX_vol(it, s); } catch (e1) { rate.push(s.name + " (volume)"); } try { SFX_filtre(it, s); } catch (e2) {}
                ids.push(String(it.nodeId));
            } catch (e) { rate.push(s.name + " (" + e + ")"); }
            try { pi.clearInPoint(); pi.clearOutPoint(); } catch (e3) {}
        }
    } catch (e4) { return VCP_err("Pose impossible : " + e4); }
    if (!ids.length) return VCP_err("Aucun son pos\u00e9 : " + rate.join(", "));
    return VCP_ok(ids.length + " son" + (ids.length > 1 ? "s pos\u00e9s" : " pos\u00e9") + (rate.length ? ". Rat\u00e9s : " + rate.join(", ") : ""), { ids: ids, rate: rate.length });
}
function SFX_retire(str) {   // liste d'identifiants, ou "tout" : ne touche jamais a un clip qui n'est pas a nous
    var seq = VCP_seq(); if (!seq) return VCP_err("Ouvre d'abord une s\u00e9quence.");
    var L = eval("(" + str + ")"), H = {}, i, j, n = 0, c; if (L !== "tout") for (i = 0; i < L.length; i++) H[L[i]] = 1;
    for (i = 0; i < seq.audioTracks.numTracks; i++) for (j = seq.audioTracks[i].clips.numItems - 1; j >= 0; j--) {
        c = seq.audioTracks[i].clips[j]; if (String(c.name).indexOf(SFX_TAG) !== 0 || (L === "tout" && String(c.name).indexOf(SFX_TAG + "Musique") === 0) || (L !== "tout" && !H[String(c.nodeId)])) continue;
        c.remove(false, false); n++;
    }
    return n ? VCP_ok(n + " son" + (n > 1 ? "s enlev\u00e9s" : " enlev\u00e9")) : VCP_err("Aucun son \u00e0 enlever.");
}
function SFX_va(t) { var seq = VCP_seq(); if (!seq) return VCP_err("Ouvre d'abord une s\u00e9quence."); seq.setPlayerPosition(String(Math.round(t * VCP_TPS))); return VCP_ok(""); }
function SFX_silence(d) {   // trou net dans la musique : entre I et O, sinon d secondes des la tete de lecture. Clips audio selectionnes, sinon nos musiques
    var seq = VCP_seq(); if (!seq) return VCP_err("Ouvre d'abord une s\u00e9quence.");
    var a = Number(seq.getInPoint()), b = Number(seq.getOutPoint()), fps = VCP_fps(seq), i, j, c, tr, sel = [], n = 0, ids = {}, S, qs, qt, deb, fin;
    if (!(b > a) || a < 0) { a = seq.getPlayerPosition().seconds; b = a + d; }
    a = Math.round(a * fps) / fps; b = Math.round(b * fps) / fps;
    S = seq.getSelection(); for (i = 0; S && i < S.length; i++) if (S[i]) ids[S[i].nodeId] = 1;
    var liste = function (choix) { var L = []; for (i = 0; i < seq.audioTracks.numTracks; i++) for (j = 0; j < seq.audioTracks[i].clips.numItems; j++) { c = seq.audioTracks[i].clips[j]; if (c.start.seconds < b - 0.01 && c.end.seconds > a + 0.01 && (choix ? ids[c.nodeId] : String(c.name).indexOf(SFX_TAG + "Musique") === 0)) L.push(i); } return L; };
    sel = liste(true); if (!sel.length) sel = liste(false);
    if (!sel.length) return VCP_err("S\u00e9lectionne le clip de musique \u00e0 couper.");
    app.enableQE(); qs = qe.project.getActiveSequence();
    var tc = function (t) { var z = seq.getSettings().videoDisplayFormat, x = new Time(); x.seconds = t; return x.getFormatted(seq.getSettings().videoFrameRate, z); };
    try {
        for (i = 0; i < sel.length; i++) {
            tr = seq.audioTracks[sel[i]]; qt = qs.getAudioTrackAt(sel[i]); qt.razor(tc(a)); qt.razor(tc(b));
            for (j = tr.clips.numItems - 1; j >= 0; j--) { deb = tr.clips[j].start.seconds; fin = tr.clips[j].end.seconds; if (deb > a - 0.02 && fin < b + 0.02 && fin > deb) { tr.clips[j].remove(false, false); n++; } }
        }
    } catch (e) { return VCP_err("Coupe impossible : " + e); }
    return n ? VCP_ok("Musique coup\u00e9e pendant " + (b - a).toFixed(1).replace(".", ",") + " s") : VCP_err("Rien n'a \u00e9t\u00e9 coup\u00e9.");
}
