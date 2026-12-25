// =====================================================================
//  Moteur Premiere commun (UltraJaune, Infrarouge, Ultra Bleu) - GSeveN / Violet Cypher
//  Pose de vraies images cles (Trajectoire / Opacite) sur les clips selectionnes, a la tete de lecture.
//  Specs : d = duree en images a 30 i/s ; k = canaux [[image, valeur], ...]
//    s (echelle %, relative a l'actuelle), sx / sy (largeur / hauteur %, relatives), x / y (decalage en % de l'image),
//    ax / ay (position absolue 0-1), r (rotation en degres, ajoutee), o (opacite %, relative)
//  loop = 1 : le cycle se repete jusqu'a la Duree choisie ; amp = intensite (1 = preset d'origine)
// =====================================================================
function VCP_q(s) { return '"' + String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\r\n|\r|\n/g, "\\n").replace(/\t/g, "\\t") + '"'; }
function VCP_json(v) {
    if (v === null || v === undefined) return "null";
    if (typeof v == "number" || typeof v == "boolean") return String(v);
    if (typeof v == "string") return VCP_q(v);
    var i, out = [];
    if (v instanceof Array) { for (i = 0; i < v.length; i++) out.push(VCP_json(v[i])); return "[" + out.join(",") + "]"; }
    for (i in v) if (v.hasOwnProperty(i)) out.push(VCP_q(i) + ":" + VCP_json(v[i]));
    return "{" + out.join(",") + "}";
}
function VCP_ok(msg, extra) { var o = { ok: true, msg: msg }; if (extra) for (var k in extra) o[k] = extra[k]; return VCP_json(o); }
function VCP_err(msg) { return VCP_json({ ok: false, err: msg }); }
function VCP_seq() { return app.project ? app.project.activeSequence : null; }
var VCP_TPS = 254016000000;
function VCP_fps(seq) { var tb = Number(seq.timebase); return tb > 0 ? VCP_TPS / tb : 30; }

// clips selectionnes (video = true : pistes video ; false : audio)
function VCP_selected(video) {
    var seq = VCP_seq(), out = [];
    if (!seq) return out;
    var sel = seq.getSelection();
    for (var i = 0; i < sel.length; i++) {
        var it = sel[i];
        if (!it) continue;
        var isVideo = (it.mediaType == "Video") || (it.mediaType === undefined && VCP_comp(it, "AE.ADBE Motion"));
        if (video ? isVideo : !isVideo) out.push(it);
    }
    return out;
}
function VCP_comp(item, match) {
    try { for (var i = 0; i < item.components.numItems; i++) { var c = item.components[i]; if (c.matchName == match) return c; } } catch (e) {}
    return null;
}
function VCP_param(comp, idx, re) {
    if (!comp) return null;
    try { if (re) for (var i = 0; i < comp.properties.numItems; i++) if (re.test(comp.properties[i].displayName)) return comp.properties[i]; } catch (e) {}
    try { return comp.properties[idx]; } catch (e2) { return null; }
}
// Trajectoire : 0 Position, 1 Echelle, 2 Largeur d'echelle, 3 Echelle uniforme, 4 Rotation, 5 Point d'ancrage
function VCP_motion(item) {
    var m = VCP_comp(item, "AE.ADBE Motion");
    if (!m) return null;
    return { pos: VCP_param(m, 0), sc: VCP_param(m, 1), scw: VCP_param(m, 2), uni: VCP_param(m, 3), rot: VCP_param(m, 4), anc: VCP_param(m, 5) };
}
// v6.1 : effet Transformation (comme Creators Home) : memes reglages + angle d'obturateur = flou de mouvement
// ordre : 0 Point d'ancrage, 1 Position, 2 Echelle uniforme, 3 Hauteur d'echelle, 4 Largeur d'echelle, 5 Inclinaison, 6 Axe, 7 Rotation, 8 Opacite, 9 Angle de la compo, 10 Angle d'obturateur
function VCP_transform(item) {
    var t = null, i;
    for (i = item.components.numItems - 1; i >= 0; i--) if (/^(transform|transformation|transformer)$/i.test(item.components[i].displayName)) { t = item.components[i]; break; }
    if (!t) {
        var qi = VCP_qeItem(item); if (!qi) return null;
        var list = qe.project.getVideoEffectList(), name = null;
        for (i = 0; i < list.length; i++) if (/^(transform|transformation|transformer)$/i.test(String(list[i]))) { name = String(list[i]); break; }
        if (!name) return null;
        qi.addVideoEffect(qe.project.getVideoEffectByName(name));
        for (i = item.components.numItems - 1; i >= 0; i--) if (/^(transform|transformation|transformer)$/i.test(item.components[i].displayName)) { t = item.components[i]; break; }
        if (!t) return null;
        try { VCP_param(t, 9, /composition|compo/i).setValue(false, true); } catch (e) {}
        try { VCP_param(t, 10, /shutter angle|angle d.obturat/i).setValue(250, true); } catch (e) {}
    }
    return { pos: VCP_param(t, 1, /^position$/i), sc: VCP_param(t, 3, /scale height|hauteur d.?.chelle|^(scale|.chelle)$/i), scw: VCP_param(t, 4, /scale width|largeur d.?.chelle/i),
        uni: VCP_param(t, 2, /uniform|uniforme/i), rot: VCP_param(t, 7, /^rotation$/i), anc: VCP_param(t, 0, /anchor|ancrage/i) };
}
// temps dans le media du clip (les images cles de Premiere sont exprimees en temps media)
function VCP_t0(seq, item) {
    var ph = seq.getPlayerPosition().seconds, st = item.start.seconds, en = item.end.seconds;
    if (ph < st || ph >= en) ph = st;
    return { media: item.inPoint.seconds + (ph - st), seq: ph, left: en - ph };
}
function VCP_val(p, t) { try { return p.isTimeVarying() ? p.getValueAtTime(t) : p.getValue(); } catch (e) { try { return p.getValue(); } catch (e2) { return null; } } }
function VCP_key(p, t, v, interp) {
    if (!p) return;
    try { if (!p.isTimeVarying()) p.setTimeVarying(true); } catch (e) {}
    try { p.addKey(t); } catch (e) {}
    try { p.setValueAtKey(t, v, true); } catch (e) {}
    try { p.setInterpolationTypeAtKey(t, interp === undefined ? 5 : interp, true); } catch (e) {}   // 5 = Bezier (ease), 0 = lineaire
}
function VCP_lerp(ch, f) {
    if (f <= ch[0][0]) return ch[0][1];
    for (var i = 1; i < ch.length; i++) if (f <= ch[i][0]) { var a = ch[i - 1], b = ch[i], q = (f - a[0]) / Math.max(1e-6, b[0] - a[0]); return a[1] + (b[1] - a[1]) * q; }
    return ch[ch.length - 1][1];
}
// liste des temps (images 30 i/s) d'un canal, repetee en boucle si besoin
function VCP_frames(ch, spec, durF) {
    var out = [], cyc = spec.d, n = spec.loop ? Math.max(1, Math.floor(durF / cyc)) : 1;
    for (var r = 0; r < n; r++) for (var i = 0; i < ch.length; i++) {
        if (r > 0 && i == 0) continue;   // la 1re cle d'un cycle = la derniere du precedent
        out.push([ch[i][0] + r * cyc, ch[i][1]]);
    }
    return out;
}
// applique une spec a un clip video
function VCP_apply(seq, item, spec, opt) {
    var M = (opt.mb ? VCP_transform(item) : null) || VCP_motion(item); if (!M) throw "Ce clip n'a pas de Trajectoire (clip audio ?).";
    var fps = VCP_fps(seq), T = VCP_t0(seq, item), amp = opt.amp, durF = Math.max(spec.d, Math.round(opt.dur * 30));
    if (spec.dynDur) {   // zoom etale sur la Duree (1) ou sur tout le reste du clip (2)
        var target = Math.max(6, spec.dynDur == 2 ? T.left * 30 : opt.dur * 30), f0 = target / spec.d, kk = {}, ch;
        for (ch in spec.k) { kk[ch] = []; for (var q = 0; q < spec.k[ch].length; q++) kk[ch].push([spec.k[ch][q][0] * f0, spec.k[ch][q][1]]); }
        spec.k = kk; spec.d = target;
    }
    var k = spec.k;
    if (spec.corner) {   // ancre + position sur le point vise (aucun saut), puis l'echelle zoome vers ce point
        try { M.anc.setValue(spec.corner, true); M.pos.setValue(spec.corner, true); } catch (e) {}
    }
    var INTERP = spec.lin ? 0 : 5;
    var snap = function (f) { return T.media + Math.round(f / 30 * fps) / fps; };
    var used = 0, c, i, fr;
    // valeurs de depart
    var p0 = VCP_val(M.pos, T.media) || [0.5, 0.5], s0 = VCP_val(M.sc, T.media) || 100, w0 = VCP_val(M.scw, T.media) || s0, r0 = VCP_val(M.rot, T.media) || 0;
    var uni = true; try { uni = !!M.uni.getValue(); } catch (e) {}
    if (k.sx || k.sy) {   // etirement : echelle non uniforme (Echelle = hauteur, Largeur d'echelle = largeur)
        if (uni) { try { M.uni.setValue(false, true); } catch (e) {} w0 = s0; }
        var sx = k.sx || [[0, 100], [spec.d, 100]], sy = k.sy || [[0, 100], [spec.d, 100]], ss = k.s || [[0, 100], [spec.d, 100]];
        var times = {};
        var all = VCP_frames(sx, spec, durF).concat(VCP_frames(sy, spec, durF)).concat(k.s ? VCP_frames(ss, spec, durF) : []);
        for (i = 0; i < all.length; i++) times[all[i][0]] = 1;
        for (fr in times) {
            var f = Number(fr), cf = spec.loop ? f % spec.d : f, fx = (spec.loop && f > 0 && cf == 0) ? spec.d : cf;
            var gs = 1 + (VCP_lerp(ss, fx) / 100 - 1) * amp;
            VCP_key(M.sc, snap(f), s0 * gs * (1 + (VCP_lerp(sy, fx) / 100 - 1) * amp), INTERP);
            VCP_key(M.scw, snap(f), w0 * gs * (1 + (VCP_lerp(sx, fx) / 100 - 1) * amp), INTERP);
        }
        used++;
    } else if (k.s) {
        var fs = VCP_frames(k.s, spec, durF);
        for (i = 0; i < fs.length; i++) VCP_key(M.sc, snap(fs[i][0]), s0 * (1 + (fs[i][1] / 100 - 1) * amp), INTERP);
        if (!uni) for (i = 0; i < fs.length; i++) VCP_key(M.scw, snap(fs[i][0]), w0 * (1 + (fs[i][1] / 100 - 1) * amp), INTERP);
        used++;
    }
    if (k.x || k.y || k.ax || k.ay) {
        var tp = {}, all2 = [];
        if (k.x) all2 = all2.concat(VCP_frames(k.x, spec, durF)); if (k.y) all2 = all2.concat(VCP_frames(k.y, spec, durF));
        if (k.ax) all2 = all2.concat(VCP_frames(k.ax, spec, durF)); if (k.ay) all2 = all2.concat(VCP_frames(k.ay, spec, durF));
        for (i = 0; i < all2.length; i++) tp[all2[i][0]] = 1;
        for (fr in tp) {
            var f2 = Number(fr), c2 = spec.loop ? f2 % spec.d : f2; if (spec.loop && f2 > 0 && c2 == 0) c2 = spec.d;
            var px = k.ax ? VCP_lerp(k.ax, c2) : p0[0] + (k.x ? VCP_lerp(k.x, c2) / 100 * amp : 0);
            var py = k.ay ? VCP_lerp(k.ay, c2) : p0[1] + (k.y ? VCP_lerp(k.y, c2) / 100 * amp : 0);
            VCP_key(M.pos, snap(f2), [px, py], INTERP);
        }
        used++;
    }
    if (k.r) {
        var frr = VCP_frames(k.r, spec, durF);
        for (i = 0; i < frr.length; i++) VCP_key(M.rot, snap(frr[i][0]), r0 + frr[i][1] * amp, INTERP);
        used++;
    }
    if (k.o) {
        var O = VCP_param(VCP_comp(item, "AE.ADBE Opacity"), 0), o0 = VCP_val(O, T.media); if (o0 === null) o0 = 100;
        var fo = VCP_frames(k.o, spec, durF);
        for (i = 0; i < fo.length; i++) VCP_key(O, snap(fo[i][0]), o0 * fo[i][1] / 100, INTERP);
        used++;
    }
    if (spec.set) {   // positions fixes : valeurs posees sans animation
        try { if (spec.set.ax !== undefined || spec.set.ay !== undefined) M.pos.setValue([spec.set.ax !== undefined ? spec.set.ax : p0[0], spec.set.ay !== undefined ? spec.set.ay : p0[1]], true); } catch (e) {}
        try { if (spec.set.s !== undefined) M.sc.setValue(spec.set.s, true); } catch (e) {}
        used++;
    }
    return used;
}
// point d'entree : spec en JSON, options {amp, dur}
function VCP_run(specStr, optStr) {
    var seq = VCP_seq(); if (!seq) return VCP_err("Ouvre d'abord une sequence.");
    var spec, opt;
    try { spec = eval("(" + specStr + ")"); opt = eval("(" + optStr + ")") || {}; } catch (e) { return VCP_err("Parametres invalides."); }
    opt.amp = (opt.amp > 0 ? opt.amp : 100) / 100; opt.dur = opt.dur > 0 ? opt.dur : 2;
    var clips = VCP_selected(true);
    if (!clips.length) return VCP_err("Selectionne un clip video (ou une image) dans la timeline, puis place la tete de lecture.");
    var n = 0, errs = [];
    for (var i = 0; i < clips.length; i++) { try { if (VCP_apply(seq, clips[i], spec, opt)) n++; } catch (e) { errs.push(String(e)); } }
    if (!n) return VCP_err(errs[0] || "Rien n'a pu etre applique.");
    return VCP_ok((spec.n || "Effet") + " applique sur " + n + " clip" + (n > 1 ? "s" : "") + " (Ctrl+Z pour annuler)");
}
// Infrarouge : image de la tete de lecture (pour cliquer la zone a zoomer)
function VCP_frame() {
    var seq = VCP_seq(); if (!seq) return VCP_err("Ouvre d'abord une sequence.");
    try {
        app.enableQE();
        var q = qe.project.getActiveSequence(), f = new File(Folder.temp.fsName + "/vc_infrarouge_" + new Date().getTime());
        q.exportFramePNG(q.CTI.timecode, f.fsName);
        var png = new File(f.fsName + ".png"); if (!png.exists) png = f;
        if (!png.exists) return VCP_err("Premiere n'a pas exporte l'image.");
        return VCP_ok("Clique la zone a zoomer.", { file: png.fsName.replace(/\\/g, "/") });
    } catch (e) { return VCP_err("Capture impossible : " + e); }
}
// zoom vers un point (nx, ny entre 0 et 1) : ancre et position deplacees ensemble (aucun saut), puis echelle animee
function VCP_zoomZone(nx, ny, zoom, dur) {
    var seq = VCP_seq(); if (!seq) return VCP_err("Ouvre d'abord une sequence.");
    var clips = VCP_selected(true); if (!clips.length) return VCP_err("Selectionne le clip a zoomer.");
    var fps = VCP_fps(seq), n = 0;
    for (var i = 0; i < clips.length; i++) {
        var it = clips[i], M = VCP_motion(it); if (!M) continue;
        var T = VCP_t0(seq, it), s0 = VCP_val(M.sc, T.media) || 100, d = Math.max(0.2, Math.min(dur, T.left));
        try { M.anc.setValue([nx, ny], true); M.pos.setValue([nx, ny], true); } catch (e) {}
        VCP_key(M.sc, T.media, s0, 0);
        VCP_key(M.sc, T.media + Math.round(d * fps) / fps, s0 * zoom / 100);
        n++;
    }
    return n ? VCP_ok("Zoom vers la zone choisie (" + Math.round(zoom) + " %)") : VCP_err("Aucun clip video selectionne.");
}

// ---------------------------------------------------------------- Ultra Bleu (audio) : effets ajoutes par QE, reglages par nom
function VCP_qeItem(item) {   // le clip QE qui correspond au clip DOM (meme piste, meme rang parmi les clips non vides)
    app.enableQE();
    var seq = VCP_seq(), q = qe.project.getActiveSequence(), isA = item.mediaType == "Audio";
    var tracks = isA ? seq.audioTracks : seq.videoTracks;
    for (var t = 0; t < tracks.numTracks; t++) {
        var tr = tracks[t];
        for (var c = 0; c < tr.clips.numItems; c++) if (tr.clips[c].nodeId == item.nodeId) {
            var qt = isA ? q.getAudioTrackAt(t) : q.getVideoTrackAt(t), rank = -1;
            for (var j = 0; j < qt.numItems; j++) { var qi = qt.getItemAt(j); if (qi && qi.type != "Empty") { rank++; if (rank == c) return qi; } }
        }
    }
    return null;
}
function VCP_fxName(list, res) {   // premier effet audio dont le nom correspond (anglais ou francais)
    for (var r = 0; r < res.length; r++) for (var i = 0; i < list.length; i++) if (res[r].test(list[i])) return list[i];
    return null;
}
// Noms anglais et francais (Premiere 2026). x = [[numero du reglage, valeur de 0 a 1]] : meme numero dans toutes les langues,
// valeurs mesurees sur des rendus. Un reglage qui n'est pas sur une echelle de 0 a 1 (vieille version) garde sa valeur.
var VCP_FX = {
    ton: [/pitch ?shift/i, /transpositeur/i, /hauteur/i], reverb: [/^studio reverb/i, /^r.verb.ration studio/i, /studio.*r.verb|r.verb.*studio/i],
    bas: [/^low ?pass/i, /^passe-? ?bas/i], haut: [/^high ?pass/i, /^passe-? ?haut/i], grave: [/^bass$/i, /^graves?$/i, /^basses$/i],
    flanger: [/^flanger/i], choeur: [/^chorus/i, /^ch.{1,2}ur/i], disto: [/^distortion/i, /^distorsion/i], delai: [/^delay$/i, /^retard$/i, /^d.lai$/i, /^analog delay/i, /^d.lai analogique/i],
    bruit: [/^denoise/i, /r.duction.*bruit/i], siffle: [/de-?esser/i, /sifflantes/i], limite: [/^hard limiter/i, /^limitateur/i, /^limiteur/i],
    dyn: [/^dynamics$/i, /^dynamique$/i], eq: [/^parametric equalizer/i, /^.galiseur param/i]
};
var VCP_AUDIO = {   // hauteur : (rapport - 0,5) / 1,5 ; passe-bas : racine(Hz / 19490) ; egaliseur : Hz / 24000 et 0,5 + dB / 96
    aigue: [["ton", [[1, 0.5066]]]], grave: [["ton", [[1, 0.1958]]]], chipmunk: [["ton", [[1, 0.6655]]]],
    grosse: [["ton", [[1, 0.1116]]], ["grave", [[1, 0.6]]]], basses: [["grave", [[1, 0.6]]]],
    reverbS: [["reverb", [[3, 0.4], [7, 0.13], [10, 0.75], [11, 0.3]]]], reverbM: [["reverb", [[3, 0.75], [7, 0.4], [10, 0.7], [11, 0.35]]]], reverbL: [["reverb", [[3, 1], [7, 0.75], [10, 0.6], [11, 0.5]]]],
    etouffe: [["bas", [[1, 0.1895]]]],
    telephone: [["eq", [[38, 1], [39, 0.0167], [41, 1], [42, 0.133]]]],
    radio: [["eq", [[38, 1], [39, 0.02], [41, 1], [42, 0.125], [25, 0.5]]], ["disto", []], ["eq", [[38, 1], [39, 0.02], [41, 1], [42, 0.125], [25, 0.52]]]],
    distorsion: [["disto", []], ["eq", [[25, 0.5]]]],
    meme: [["flanger", []]], robot: [["flanger", []], ["choeur", []]], chorus: [["choeur", []]],
    echo: [["delai", [[1, 0.15], [2, 0.35], [3, 0.3]]]],
    nettoyer: [["bruit", []], ["siffle", []], ["limite", []]], deesser: [["siffle", []]], limiteur: [["limite", []]],
    voixoff: [["dyn", [[6, 1], [7, 0.633], [8, 0.069], [11, 0.167]]], ["eq", [[38, 1], [39, 0.0033], [11, 0.479], [19, 0.531]]]],
    musiquevoix: [["eq", [[10, 0.0005], [11, 0.406], [14, 0.0005], [15, 0.3125], [18, 0.0005], [19, 0.406]]]]
};
function VCP_regle(comp, L) {
    for (var i = 0; i < L.length; i++) try {
        var p = comp.properties[L[i][0]], v = p.getValue();
        if (v === true || v === false || (v >= 0 && v <= 1)) p.setValue(L[i][1], true);
    } catch (e) {}
}
function VCP_audio(kind) {
    var seq = VCP_seq(); if (!seq) return VCP_err("Ouvre d'abord une sequence.");
    var clips = VCP_selected(false); if (!clips.length) return VCP_err("Selectionne un clip audio dans la timeline.");
    app.enableQE();
    var list = []; try { var L = qe.project.getAudioEffectList(); for (var i = 0; i < L.length; i++) list.push(String(L[i])); } catch (e) {}
    if (!list.length) return VCP_err("Liste des effets audio introuvable (QE).");
    var chain = VCP_AUDIO[kind] || [], done = [], miss = [];
    for (var c = 0; c < clips.length; c++) {
        var qi = VCP_qeItem(clips[c]); if (!qi) { miss.push("clip introuvable"); continue; }
        for (var k = 0; k < chain.length; k++) {
            var name = VCP_fxName(list, VCP_FX[chain[k][0]]), avant = clips[c].components.numItems;
            if (!name) { miss.push(chain[k][0]); continue; }
            try { qi.addAudioEffect(qe.project.getAudioEffectByName(name)); } catch (e) { miss.push(name); continue; }
            if (c === 0) done.push(name);
            if (clips[c].components.numItems > avant) VCP_regle(clips[c].components[clips[c].components.numItems - 1], chain[k][1]);
        }
    }
    if (!done.length) return VCP_err("Effet introuvable dans ta version de Premiere : " + miss.join(", "));
    return VCP_ok("Ajoute : " + done.join(" + ") + (miss.length ? " (manquant : " + miss.join(", ") + ")" : "") + ". Reglages dans Controles d'effets.");
}
// accelerer / ralentir un passage : coupe aux points d'entree / sortie de la sequence, change la vitesse du morceau du milieu
function VCP_speed(pct) {
    var seq = VCP_seq(); if (!seq) return VCP_err("Ouvre d'abord une sequence.");
    var a = Number(seq.getInPoint()), b = Number(seq.getOutPoint());
    if (!(b > a)) return VCP_err("Place un point d'entree (I) et un point de sortie (O) sur le passage a modifier.");
    var tracks = [seq.audioTracks, seq.videoTracks], picked = [], g, t, c;
    for (g = 0; g < 2; g++) for (t = 0; t < tracks[g].numTracks; t++) for (c = 0; c < tracks[g][t].clips.numItems; c++) {
        var cl0 = tracks[g][t].clips[c]; try { if (cl0.isSelected() && cl0.start.seconds < b && cl0.end.seconds > a) picked.push([g, t]); } catch (e) {}
    }
    if (!picked.length) return VCP_err("Selectionne le clip (audio ou video) qui couvre le passage.");
    try {
        app.enableQE();
        var q = qe.project.getActiveSequence(), fps = VCP_fps(seq), st = seq.getSettings();
        var tc = function (sec) { var tt = new Time(); tt.seconds = sec; return tt.getFormatted(st.videoFrameRate, st.videoDisplayFormat); };
        q.razor(tc(a)); q.razor(tc(b));
        var done = 0;
        for (var k = 0; k < picked.length; k++) {
            var tr = tracks[picked[k][0]][picked[k][1]];
            for (c = 0; c < tr.clips.numItems; c++) {
                var cl = tr.clips[c];
                if (Math.abs(cl.start.seconds - a) < 0.6 / fps) { var qi = VCP_qeItem(cl); if (qi) { qi.setSpeed(pct / 100, "", false, true, true); done++; } }
            }
        }
        if (!done) return VCP_err("Coupe faite, mais la vitesse n'a pas pu etre changee sur ta version de Premiere.");
        return VCP_ok("Passage entre I et O a " + pct + " % de vitesse (hauteur de la voix conservee), le reste reste normal.");
    } catch (e) { return VCP_err("Changement de vitesse impossible : " + e); }
}

// v6.0 : vitesse progressive entre I et O (ex. 100 -> 30 % = ralentit petit a petit), puis le clip redevient normal.
// Le passage est coupe en n morceaux de vitesses decroissantes (ou croissantes) ; on traite du dernier au premier
// pour que le decalage (ripple) d'un morceau ne deplace pas ceux d'avant.
function VCP_ramp(p0, p1, n) {
    var seq = VCP_seq(); if (!seq) return VCP_err("Ouvre d'abord une sequence.");
    var a = Number(seq.getInPoint()), b = Number(seq.getOutPoint()); n = Math.max(2, Math.min(12, n || 6));
    if (!(b > a)) return VCP_err("Place un point d'entree (I) et un point de sortie (O) sur le passage a modifier.");
    var tracks = [seq.audioTracks, seq.videoTracks], picked = [], g, t, c, i;
    for (g = 0; g < 2; g++) for (t = 0; t < tracks[g].numTracks; t++) for (c = 0; c < tracks[g][t].clips.numItems; c++) {
        var cl0 = tracks[g][t].clips[c]; try { if (cl0.isSelected() && cl0.start.seconds < b && cl0.end.seconds > a) picked.push([g, t]); } catch (e) {}
    }
    if (!picked.length) return VCP_err("Selectionne le clip (audio ou video) qui couvre le passage.");
    try {
        app.enableQE();
        var q = qe.project.getActiveSequence(), fps = VCP_fps(seq), st = seq.getSettings();
        var tc = function (sec) { var tt = new Time(); tt.seconds = sec; return tt.getFormatted(st.videoFrameRate, st.videoDisplayFormat); };
        var cuts = []; for (i = 0; i <= n; i++) cuts.push(a + (b - a) * i / n);
        for (i = 0; i <= n; i++) q.razor(tc(cuts[i]));
        var done = 0;
        for (i = n - 1; i >= 0; i--) {
            var pct = p0 + (p1 - p0) * (n === 1 ? 1 : i / (n - 1));
            for (var k = 0; k < picked.length; k++) {
                var tr = tracks[picked[k][0]][picked[k][1]];
                for (c = 0; c < tr.clips.numItems; c++) {
                    var cl = tr.clips[c];
                    if (Math.abs(cl.start.seconds - cuts[i]) < 0.6 / fps) { var qi = VCP_qeItem(cl); if (qi) { qi.setSpeed(pct / 100, "", false, true, true); done++; } break; }
                }
            }
        }
        if (!done) return VCP_err("Coupes faites, mais la vitesse n'a pas pu etre changee sur ta version de Premiere.");
        return VCP_ok("Vitesse progressive " + p0 + " -> " + p1 + " % entre I et O (" + n + " paliers, voix conservee), puis normal.");
    } catch (e) { return VCP_err("Vitesse progressive impossible : " + e); }
}

// ---------------------------------------------------------------- v6.1 : effets d'image et transition (methodes Creators Home)
function VCP_addVfx(item, res) {
    var qi = VCP_qeItem(item); if (!qi) return null;
    var list = qe.project.getVideoEffectList(), names = [], i;
    for (i = 0; i < list.length; i++) names.push(String(list[i]));
    var nm = VCP_fxName(names, res); if (!nm) return null;
    qi.addVideoEffect(qe.project.getVideoEffectByName(nm));
    return item.components[item.components.numItems - 1];
}
function VCP_setP(comp, re, v) { for (var i = 0; i < comp.properties.numItems; i++) { var p = comp.properties[i]; if (re.test(p.displayName)) { try { p.setValue(v, true); return p; } catch (e) {} } } return null; }
function VCP_vfx(kind, dir) {
    var seq = VCP_seq(); if (!seq) return VCP_err("Ouvre d'abord une sequence.");
    var clips = VCP_selected(true); if (!clips.length) return VCP_err("Selectionne le ou les clips dans la timeline.");
    app.enableQE();
    var fps = VCP_fps(seq), done = 0, i, c;
    try {
        if (kind == "goofy" || kind == "flicker") {
            for (i = 0; i < clips.length; i++) {
                c = clips[i];
                if (kind == "goofy") {   // turbulence : quantite 75, taille 75, evolution 0 -> 750 en 5 s
                    var tb = VCP_addVfx(c, [/turbulent displace/i, /d.placement de turbulence/i, /turbulence/i]); if (!tb) continue;
                    VCP_setP(tb, /^(amount|quantit.)$/i, 75); VCP_setP(tb, /^(size|taille)$/i, 75);
                    var ev = null; for (var j = 0; j < tb.properties.numItems; j++) if (/^(evolution|.volution)$/i.test(tb.properties[j].displayName)) ev = tb.properties[j];
                    if (ev) { var T = VCP_t0(seq, c); VCP_key(ev, T.media, 0, 0); VCP_key(ev, T.media + 5, 750, 0); }
                } else {   // stroboscope 0,04 / 0,08 / 95 %
                    var sb = VCP_addVfx(c, [/strobe light/i, /stroboscope/i, /strobo/i]); if (!sb) continue;
                    VCP_setP(sb, /(strobe duration|dur.e)/i, 0.04); VCP_setP(sb, /(strobe period|p.riode)/i, 0.08); VCP_setP(sb, /(blend with original|fusion|original)/i, 95);
                }
                done++;
            }
            if (!done) return VCP_err("Effet introuvable dans ta version de Premiere.");
            return VCP_ok((kind == "goofy" ? "Deformation goofy (turbulence 75 / 75, evolution 0 -> 750 en 5 s)" : "Flicker (stroboscope 0,04 / 0,08, 95 %)") + " sur " + done + " clip(s).");
        }
        if (kind == "slide") {   // transition glissee : decalage sur la fin du clip A et le debut du clip B (+ flou directionnel)
            if (clips.length < 2) return VCP_err("Selectionne les 2 clips qui se touchent (Maj+clic), sur la meme piste.");
            clips.sort(function (a, b) { return a.start.seconds - b.start.seconds; });
            var A = clips[0], B = clips[1], n = 10 / fps;
            var v = { h: [0, -1], b: [0, 1], g: [-1, 0], d: [1, 0] }[dir || "h"] || [0, -1];
            var oa = VCP_addVfx(A, [/^offset$/i, /^d.calage$/i, /d.caler/i]), ob = VCP_addVfx(B, [/^offset$/i, /^d.calage$/i, /d.caler/i]);
            if (!oa || !ob) return VCP_err("Effet Decalage introuvable dans ta version de Premiere.");
            var pa = VCP_param(oa, 0, /shift center|d.caler le centre|centre/i), pb = VCP_param(ob, 0, /shift center|d.caler le centre|centre/i);
            var tA1 = A.inPoint.seconds + (A.end.seconds - A.start.seconds), tA0 = tA1 - n, tB0 = B.inPoint.seconds, tB1 = tB0 + n;
            VCP_key(pa, tA0, [0.5, 0.5], 5); VCP_key(pa, tA1, [0.5 + v[0], 0.5 + v[1]], 5);
            VCP_key(pb, tB0, [0.5 - v[0], 0.5 - v[1]], 5); VCP_key(pb, tB1, [0.5, 0.5], 5);
            var da = VCP_addVfx(A, [/directional blur/i, /flou directionnel/i]), db = VCP_addVfx(B, [/directional blur/i, /flou directionnel/i]);
            var ang = (v[0] ? 90 : 0);
            if (da) { VCP_setP(da, /^(direction)$/i, ang); var la = VCP_param(da, 1, /(blur length|longueur|distance)/i); if (la) { VCP_key(la, tA0, 0, 5); VCP_key(la, tA1, 25, 5); } }
            if (db) { VCP_setP(db, /^(direction)$/i, ang); var lb = VCP_param(db, 1, /(blur length|longueur|distance)/i); if (lb) { VCP_key(lb, tB0, 25, 5); VCP_key(lb, tB1, 0, 5); } }
            return VCP_ok("Transition glissee (10 images de chaque cote, flou directionnel 25). Ajuste les poignees de vitesse pour plus de punch.");
        }
    } catch (e) { return VCP_err("Effet impossible : " + e); }
    return VCP_err("Effet inconnu.");
}
// reverbe de fin : coupe a la tete de lecture et met la reverbe studio (grande salle) sur la fin du son
function VCP_reverbEnd() {
    var seq = VCP_seq(); if (!seq) return VCP_err("Ouvre d'abord une sequence.");
    var clips = VCP_selected(false); if (!clips.length) return VCP_err("Selectionne la musique, place la tete de lecture sur la derniere note.");
    try {
        app.enableQE(); var q = qe.project.getActiveSequence(), st = seq.getSettings(), ph = seq.getPlayerPosition();
        q.razor(ph.getFormatted(st.videoFrameRate, st.videoDisplayFormat));
        var tr = null, ci; for (var t = 0; t < seq.audioTracks.numTracks && !tr; t++) for (ci = 0; ci < seq.audioTracks[t].clips.numItems; ci++) if (seq.audioTracks[t].clips[ci].nodeId == clips[0].nodeId) tr = seq.audioTracks[t];
        var after = null; if (tr) for (ci = 0; ci < tr.clips.numItems; ci++) { var cl = tr.clips[ci]; if (Math.abs(cl.start.seconds - ph.seconds) < 0.05) after = cl; }
        if (!after) return VCP_err("Coupe faite, mais la fin du son est introuvable.");
        var list = []; var L = qe.project.getAudioEffectList(); for (var i = 0; i < L.length; i++) list.push(String(L[i]));
        var nm = VCP_fxName(list, VCP_FX.reverb); if (!nm) return VCP_err("Reverbe introuvable.");
        VCP_qeItem(after).addAudioEffect(qe.project.getAudioEffectByName(nm));
        var comp = after.components[after.components.numItems - 1];
        VCP_regle(comp, [[3, 1], [7, 0.8], [10, 0.5], [11, 0.6]]);
        return VCP_ok("Reverbe de fin ajoutee apres la tete de lecture. Pour que l'echo depasse la fin : rallonge le clip avec du silence, imbrique (clic droit > Imbriquer), puis relance.");
    } catch (e) { return VCP_err("Reverbe de fin impossible : " + e); }
}

// ---------------------------------------------------------------- fondus au noir (Opacite) : image a image, mesures du montage de reference (0,6 s / 0,8 s)
// quoi = "in" (ouverture), "out" (fermeture), "io" (les deux) sur les clips choisis ; "fin" = toutes les pistes a la fin du montage
function VCP_fondu(quoi, dur) {
    var seq = VCP_seq(); if (!seq) return VCP_err("Ouvre d'abord une sequence.");
    var fps = VCP_fps(seq), L = [], i, t, c, fin = 0, di = dur > 0 ? dur : 0.6, dout = dur > 0 ? dur : 0.8, n = 0;
    if (quoi == "fin") {
        for (t = 0; t < seq.videoTracks.numTracks; t++) for (c = 0; c < seq.videoTracks[t].clips.numItems; c++) fin = Math.max(fin, seq.videoTracks[t].clips[c].end.seconds);
        for (t = 0; t < seq.videoTracks.numTracks; t++) for (c = 0; c < seq.videoTracks[t].clips.numItems; c++) { i = seq.videoTracks[t].clips[c]; if (i.end.seconds > fin - dout) L.push(i); }
    } else L = VCP_selected(true);
    if (!L.length) return VCP_err("Selectionne le clip a fondre au noir (tous les clips superposes a cet endroit).");
    for (i = 0; i < L.length; i++) {
        var it = L[i], O = VCP_param(VCP_comp(it, "AE.ADBE Opacity"), 0); if (!O) continue;
        var a = it.start.seconds, b = it.end.seconds, m = it.inPoint.seconds, D = b - a, x = Math.min(di, D / 2), y = Math.min(dout, D / 2);
        var cle = function (s, k) { return [m + Math.round((s - a) * fps) / fps, k]; }, K = [], o = [];
        if (quoi == "in" || quoi == "io") K.push(cle(a, 0), cle(a + x, 1));
        if (quoi == "out" || quoi == "io") K.push(cle(b - y, 1), cle(b - 1 / fps, 0));   // la derniere image est deja noire
        if (quoi == "fin") for (var q = 0; q <= 4; q++) { var s = fin - dout + (dout - 1 / fps) * q / 4; if (s >= a - 1e-4 && s < b) K.push(cle(s, 1 - q / 4)); }
        if (quoi == "fin" && a > fin - dout) K.unshift(cle(a, Math.max(0, 1 - (a - fin + dout) / (dout - 1 / fps))));
        for (var j = 0; j < K.length; j++) { var v = VCP_val(O, K[j][0]); o.push((v === null ? 100 : v) * K[j][1]); }   // on part de l'opacite deja reglee
        // les images cles deja presentes pendant le fondu feraient remonter l'image : elles sont remplacees
        if (O.isTimeVarying()) for (j = 1; j < K.length; j++) if (quoi != "io" || j != 2) try { O.removeKeyRange(K[j - 1][0], K[j][0], true); } catch (e) {}
        for (j = 0; j < K.length; j++) VCP_key(O, K[j][0], o[j], quoi == "fin" ? 0 : 5);
        n++;
    }
    return n ? VCP_ok("Fondu au noir pose sur " + n + " clip" + (n > 1 ? "s" : "") + " (Ctrl+Z pour annuler)") : VCP_err("Aucun clip video ici.");
}
