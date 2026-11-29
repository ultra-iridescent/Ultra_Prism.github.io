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
