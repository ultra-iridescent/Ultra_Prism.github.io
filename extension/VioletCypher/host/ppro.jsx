// MotionKit - script hote Premiere Pro (charge par le panneau HTML)
// Liste les modeles .mogrt, les insere a la tete de lecture avec la palette et le texte,
// et installe les LUT MotionKit dans Lumetri (Creative > Look).

function MKP_q(s) {
    return '"' + String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\r\n|\r|\n/g, "\\n").replace(/\t/g, "\\t") + '"';
}
function MKP_json(v) {
    if (v === null || v === undefined) return "null";
    if (typeof v == "number" || typeof v == "boolean") return String(v);
    if (typeof v == "string") return MKP_q(v);
    var i, out = [];
    if (v instanceof Array) { for (i = 0; i < v.length; i++) out.push(MKP_json(v[i])); return "[" + out.join(",") + "]"; }
    for (i in v) if (v.hasOwnProperty(i)) out.push(MKP_q(i) + ":" + MKP_json(v[i]));
    return "{" + out.join(",") + "}";
}
function MKP_err(msg) { return MKP_json({ ok: false, err: msg }); }
// "~" = dossier perso (Folder.userData = ...\AppData\Roaming sous Windows, ~/Library/Application Support sous macOS)
function MKP_path(p) { return new Folder(String(p).replace(/^~/, Folder.userData.parent.parent.fsName)); }

function MKP_list(dir) {
    var f = MKP_path(dir);
    if (!f.exists) return MKP_json({ ok: true, dir: f.fsName, files: [], missing: true });
    var a = f.getFiles("*.mogrt"), names = [];
    for (var i = 0; i < a.length; i++) names.push(decodeURI(a[i].name).replace(/\.mogrt$/i, ""));
    names.sort();
    return MKP_json({ ok: true, dir: f.fsName, files: names });
}

function MKP_choose(title) {
    var f = Folder.selectDialog(title || "Choisis un dossier");
    return MKP_json({ ok: !!f, dir: f ? f.fsName : "" });
}

function MKP_open(dir) {
    var f = MKP_path(dir);
    if (!f.exists) f.create();
    f.execute();
    return MKP_json({ ok: true });
}

function MKP_insert(dir, name, track, str) {
    var seq = app.project.activeSequence;
    if (!seq) return MKP_err("Ouvre d'abord une sequence.");
    var file = new File(MKP_path(dir).fsName + "/" + name + ".mogrt");
    if (!file.exists) return MKP_err("Modele introuvable : " + file.fsName);
    var p;
    try { p = eval("(" + str + ")"); } catch (e) { p = {}; }
    var vt = Math.max(0, (parseInt(track, 10) || 1) - 1);
    if (vt >= seq.videoTracks.numTracks) return MKP_err("La piste V" + (vt + 1) + " n'existe pas dans cette sequence.");
    var item;
    try { item = seq.importMGT(file.fsName, seq.getPlayerPosition().ticks, vt, 0); } catch (e) { return MKP_err("Insertion impossible : " + e); }
    if (!item) return MKP_err("Premiere n'a pas pu inserer le modele (piste verrouillee ?).");
    var set = 0;
    try {
        var comp = item.getMGTComponent();
        if (comp) for (var i = 0; i < comp.properties.numItems; i++) {
            var pr = comp.properties[i], n = String(pr.displayName);
            try {
                var col = null;
                if (n == "Couleur 1") col = p.c1;
                else if (n == "Couleur 2") col = p.c2;
                else if (/^Couleur( pseudo| mots)?$/.test(n)) col = p.acc;
                if (col && p.applyColors) { pr.setColorValue(255, Math.round(col[0] * 255), Math.round(col[1] * 255), Math.round(col[2] * 255), true); set++; continue; }
                var m = n.match(/^Texte (\d+)$/);
                if (m && p.lines && p.lines.length && p.applyText) {
                    var txt = p.lines[Math.min(p.lines.length - 1, parseInt(m[1], 10) - 1)];
                    var v = pr.getValue(), o = null;
                    try { o = eval("(" + v + ")"); } catch (e2) { o = null; }
                    if (o && o.textEditValue !== undefined) { o.textEditValue = txt; pr.setValue(MKP_json(o), true); }
                    else pr.setValue(txt, true);
                    set++;
                }
            } catch (e3) {}
        }
    } catch (e4) {}
    return MKP_json({ ok: true, msg: name + " insere sur V" + (vt + 1) + (set ? " (" + set + " reglages appliques)" : "") });
}

// copie les .cube dans le dossier utilisateur de Lumetri : ils apparaissent dans Creative > Look
function MKP_luts(dir) {
    var src = MKP_path(dir);
    if (!src.exists) return MKP_err("Dossier LUT introuvable : " + src.fsName);
    var dst = new Folder(Folder.userData.fsName + "/Adobe/Common/LUTs/Creative");
    if (!dst.exists) { new Folder(Folder.userData.fsName + "/Adobe/Common/LUTs").create(); dst.create(); }
    var a = src.getFiles("*.cube"), n = 0;
    for (var i = 0; i < a.length; i++) if (a[i].copy(dst.fsName + "/" + a[i].name)) n++;
    return MKP_json({ ok: n > 0, msg: n + " LUT installees dans " + dst.fsName + ". Redemarre Premiere : elles seront dans Lumetri > Creative > Look.", err: "Aucune LUT copiee." });
}

// ---------------------------------------------------------------- v5.7 : PLAN DE TRAVAIL (Premiere)
// Cree les chutiers types, importe les sons essentiels (Assets trash) et la grille des tiers,
// cree les sequences MONTAGE 16x9 et SHORTS 9x16. Ne supprime ni ne deplace rien d'existant.
var MKP_BINS = ["01 RUSHS", "02 AUDIO", "02 AUDIO/MUSIQUES", "02 AUDIO/SFX", "03 ASSETS", "03 ASSETS/IMAGES", "03 ASSETS/CHIBIS", "03 ASSETS/TRANSITIONS", "04 SEQUENCES", "05 EXPORT"];
function MKP_bin(path) {
    var parts = String(path).split("/"), cur = app.project.rootItem;
    for (var i = 0; i < parts.length; i++) {
        var found = null;
        for (var k = 0; k < cur.children.numItems; k++) { var it = cur.children[k]; if (it.type == ProjectItemType.BIN && it.name == parts[i]) { found = it; break; } }
        cur = found || cur.createBin(parts[i]);
    }
    return cur;
}
function MKP_files(folder, re) {
    var out = [], f = new Folder(folder); if (!f.exists) return out;
    var all = f.getFiles(); for (var i = 0; i < all.length; i++) if (all[i] instanceof File && re.test(all[i].name)) out.push(all[i].fsName);
    return out;
}
// prereglage 1080p de Premiere (evite la fenetre "Nouvelle sequence") ; null si introuvable
function MKP_preset() {
    var found = null;
    var walk = function (f, depth) {
        if (found || depth > 4) return;
        var all = f.getFiles();
        for (var i = 0; i < all.length && !found; i++) {
            if (all[i] instanceof Folder) walk(all[i], depth + 1);
            else if (/\.sqpreset$/i.test(all[i].name) && /1080p/i.test(all[i].fsName) && /(30|29[.,]97)/.test(all[i].name)) found = all[i].fsName;
        }
    };
    try { var d = new Folder(app.path + "/Settings/SequencePresets"); if (d.exists) walk(d, 0); } catch (e) {}
    return found;
}
function MKP_seq(name, w, h, bin) {
    for (var i = 0; i < app.project.sequences.numSequences; i++) if (app.project.sequences[i].name == name) return app.project.sequences[i];
    var s = null, pre = MKP_preset();
    if (pre) {
        try {
            app.enableQE(); qe.project.newSequence(name, pre);
            for (var k = 0; k < app.project.sequences.numSequences; k++) if (app.project.sequences[k].name == name) s = app.project.sequences[k];
        } catch (e) { s = null; }
    }
    if (!s) s = app.project.createNewSequence(name, "vc-" + name + "-" + new Date().getTime());   // repli : Premiere peut demander les reglages
    if (!s) return null;
    try { var st = s.getSettings(); st.videoFrameWidth = w; st.videoFrameHeight = h; s.setSettings(st); } catch (e) {}
    try { var it = s.projectItem; if (it && bin) it.moveBin(bin); } catch (e) {}
    return s;
}
function MKP_plan() {
    if (!app.project) return MKP_err("Ouvre d'abord un projet Premiere.");
    var B = {}, i;
    for (i = 0; i < MKP_BINS.length; i++) B[MKP_BINS[i]] = MKP_bin(MKP_BINS[i]);
    var lib = Folder.desktop.fsName + "/Violet Cypher/2 - Bibliotheque/Assets trash", n = 0;
    // n'importe que ce qui n'est pas deja dans le chutier (relancer le plan ne cree pas de doublons)
    var imp = function (files, bin) {
        var have = {}; for (var k = 0; k < bin.children.numItems; k++) have[bin.children[k].name] = 1;
        var todo = []; for (var j = 0; j < files.length; j++) { var nm = files[j].replace(/^.*[\\/]/, ""); if (!have[nm]) todo.push(files[j]); }
        if (todo.length) app.project.importFiles(todo, true, bin, false);
        n += todo.length;
    };
    imp(MKP_files(lib + "/SOUNDS/Sounds Effects", /\.(wav|mp3)$/i), B["02 AUDIO/SFX"]);
    imp(MKP_files(lib + "/IMAGES", /\.(png|jpg)$/i), B["03 ASSETS/IMAGES"]);
    imp(MKP_files(lib + "/EFFETS/Transitions (autres)", /\.(mov|mp4)$/i), B["03 ASSETS/TRANSITIONS"]);
    var s1 = MKP_seq("MONTAGE 16x9", 1920, 1080, B["04 SEQUENCES"]), s2 = MKP_seq("SHORTS 9x16", 1080, 1920, B["04 SEQUENCES"]);
    return MKP_json({ ok: true, msg: "Plan de travail cree : " + MKP_BINS.length + " chutiers, " + n + " nouveaux assets importes, sequences " + (s1 ? "MONTAGE 16x9 " : "") + (s2 ? "SHORTS 9x16" : "") + (new Folder(lib).exists ? "" : " (Assets trash introuvables : Bureau/Violet Cypher/2 - Bibliotheque/Assets trash)") });
}
// importe un dossier de rushs dans 01 RUSHS et cree la sequence DERUSH (reglages identiques aux rushs)
function MKP_rushs() {
    if (!app.project) return MKP_err("Ouvre d'abord un projet Premiere.");
    var f = Folder.selectDialog("Dossier des rushs a deruser");
    if (!f) return MKP_json({ ok: false, err: "" });
    var files = MKP_files(f.fsName, /\.(mts|m2ts|mp4|mov|mxf|avi|mkv)$/i);
    if (!files.length) return MKP_err("Aucune video dans " + f.fsName);
    files.sort();
    var bin = MKP_bin("01 RUSHS/" + f.name), before = bin.children.numItems;
    app.project.importFiles(files, true, bin, false);
    var clips = []; for (var i = 0; i < bin.children.numItems; i++) if (bin.children[i].type == ProjectItemType.CLIP) clips.push(bin.children[i]);
    var seq = null;
    try { seq = app.project.createNewSequenceFromClips("DERUSH " + f.name, clips, MKP_bin("04 SEQUENCES")); } catch (e) {}
    return MKP_json({ ok: true, msg: (bin.children.numItems - before) + " rushs importes dans 01 RUSHS/" + f.name + (seq ? ", sequence DERUSH " + f.name + " creee (bout a bout, reglages des rushs)" : "") });
}
