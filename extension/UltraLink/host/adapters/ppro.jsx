/*
 * Ultra Link — adaptateur Premiere Pro (ES3).
 */
UL.adapter = (function () {
    var APP = "PPRO";
    var TICKS_PER_SECOND = 254016000000;
    var BIN_NAME = "Ultra Link";
    var MEDIA_ALL = 4;

    function projectOpen() {
        try { return !!(app.project && app.project.path); } catch (e) { return false; }
    }

    function normPath(p) {
        return String(p).replace(/\\/g, "/").toLowerCase();
    }

    function sequenceInfo(seq) {
        var fps = null;
        try {
            var frame = seq.getSettings().videoFrameRate.seconds;
            if (frame > 0) { fps = Math.round(100 / frame) / 100; }
        } catch (e) { fps = null; }
        return {
            sequenceName: seq.name,
            width: seq.frameSizeHorizontal,
            height: seq.frameSizeVertical,
            fps: fps,
            durationSec: parseFloat(seq.end) / TICKS_PER_SECOND,
            playheadSec: seq.getPlayerPosition().seconds
        };
    }

    function selectedVideoClips(seq) {
        var sel = seq.getSelection();
        var out = [];
        var i;
        for (i = 0; i < sel.length; i++) {
            if (sel[i].mediaType === "Video") { out.push(sel[i]); }
        }
        return out;
    }

    function ping() {
        return { app: APP, version: app.version, projectOpen: projectOpen() };
    }

    function getSelection() {
        var base = { app: APP, projectOpen: projectOpen() };
        if (!base.projectOpen) {
            return UL.extend(base, { kind: "NONE", label: "Aucun projet ouvert" });
        }
        var seq = app.project.activeSequence;
        if (!seq) {
            return UL.extend(base, { kind: "NONE", label: "Aucune séquence active" });
        }
        UL.extend(base, sequenceInfo(seq));

        var clips = selectedVideoClips(seq);
        if (clips.length === 0) {
            return UL.extend(base, { kind: "SEQUENCE", label: seq.name, count: 1, hasSourceFile: false });
        }
        if (clips.length > 1) {
            return UL.extend(base, { kind: "MULTI", label: clips.length + " clips · " + seq.name, count: clips.length, hasSourceFile: false });
        }

        var clip = clips[0];
        var item = clip.projectItem;
        var path = "";
        var nested = false;
        if (item) {
            try { nested = item.isSequence(); } catch (e1) { nested = false; }
            if (!nested) {
                try { path = item.getMediaPath(); } catch (e2) { path = ""; }
            }
        }
        var has = !!path && new File(path).exists;
        return UL.extend(base, {
            kind: "VIDEO",
            label: clip.name,
            count: 1,
            sourcePath: has ? new File(path).fsName : null,
            hasSourceFile: has,
            inPointSec: clip.inPoint.seconds,
            outPointSec: clip.outPoint.seconds
        });
    }

    function exportSourceFile() {
        var sel = getSelection();
        if (sel.kind !== "VIDEO" || !sel.hasSourceFile) {
            UL.fail("E_NO_SOURCE_FILE", "Le clip sélectionné n'a pas de fichier source sur le disque.");
        }
        return { files: [sel.sourcePath], trim: { inSec: sel.inPointSec, outSec: sel.outPointSec } };
    }

    function exportFrame(seq, outPath) {
        var qeSeq = null;
        try {
            app.enableQE();
            qeSeq = qe.project.getActiveSequence();
        } catch (e1) {
            qeSeq = null;
        }
        if (!qeSeq) {
            UL.fail("E_QE_UNAVAILABLE", "La capture d'image n'est pas disponible dans cette version de Premiere Pro (API QE).");
        }
        var out = new File(outPath);
        try {
            qeSeq.exportFramePNG(seq.CTI.timecode, out.fsName);
        } catch (e2) {
            UL.fail("E_QE_UNAVAILABLE", "La capture d'image a échoué : " + e2.message);
        }
        // L'export est asynchrone : le panneau attend l'apparition du fichier.
        return { files: [out.fsName] };
    }

    function queueInAME(seq, job) {
        var preset = job.options.amePresetPath;
        if (!preset || !new File(preset).exists) {
            UL.fail("E_NO_PRESET", "Choisis un preset Media Encoder (.epr) dans les options avancées.");
        }
        var out = new File(job.payload.outPath);
        app.encoder.launchEncoder();
        var id = app.encoder.encodeSequence(seq, out.fsName, new File(preset).fsName, 0, 1);
        if (!id || id === "0") {
            UL.fail("E_EXPORT_FAILED", "Media Encoder a refusé la séquence.");
        }
        if (job.options.ameStart) { app.encoder.startBatch(); }
        return { files: [out.fsName], ameJobId: String(id) };
    }

    function exportPrproj(seq, outPath) {
        var out = new File(outPath);
        if (typeof seq.exportAsProject !== "function") {
            UL.fail("E_UNSUPPORTED", "Cette version de Premiere Pro ne peut pas exporter une séquence en projet.");
        }
        seq.exportAsProject(out.fsName);
        return { files: [out.fsName] };
    }

    function exportMedia(job) {
        if (job.mode === "SOURCE_FILE") { return exportSourceFile(); }
        var seq = app.project.activeSequence;
        if (!seq) { UL.fail("E_NO_SELECTION", "Aucune séquence active dans Premiere Pro."); }
        if (job.mode === "FRAME_PNG") { return exportFrame(seq, job.payload.outPath); }
        if (job.mode === "AME_QUEUE") { return queueInAME(seq, job); }
        if (job.mode === "PRPROJ") { return exportPrproj(seq, job.payload.outPath); }
        UL.fail("E_UNSUPPORTED", "Mode d'export non pris en charge par Premiere Pro : " + job.mode);
    }

    function findBin(name) {
        var root = app.project.rootItem;
        var i, c;
        for (i = 0; i < root.children.numItems; i++) {
            c = root.children[i];
            if (c.type === ProjectItemType.BIN && c.name === name) { return c; }
        }
        return null;
    }

    function findOrCreateBin(name) {
        var bin = findBin(name);
        if (bin) { return bin; }
        bin = app.project.rootItem.createBin(name);
        return bin || findBin(name) || app.project.rootItem;
    }

    function findItemByPath(bin, path) {
        var wanted = normPath(path);
        var i, c, p;
        for (i = bin.children.numItems - 1; i >= 0; i--) {
            c = bin.children[i];
            try { p = c.getMediaPath(); } catch (e) { p = ""; }
            if (p && normPath(p) === wanted) { return c; }
        }
        return null;
    }

    function freeVideoTrack(seq, t) {
        var i, j, track, busy, clip, locked;
        for (i = 0; i < seq.videoTracks.numTracks; i++) {
            track = seq.videoTracks[i];
            try { locked = track.isLocked(); } catch (e) { locked = false; }
            if (locked) { continue; }
            busy = false;
            for (j = 0; j < track.clips.numItems; j++) {
                clip = track.clips[j];
                if (clip.start.seconds <= t && clip.end.seconds > t) { busy = true; break; }
            }
            if (!busy) { return track; }
        }
        return null;
    }

    function importMedia(job) {
        if (!projectOpen()) { UL.fail("E_NO_PROJECT", "Ouvre ou crée un projet dans Premiere Pro."); }
        var file = UL.requireFile(job.payload.files[0]);
        var bin = findOrCreateBin(BIN_NAME);

        app.project.importFiles([file.fsName], true, bin, false);
        var item = findItemByPath(bin, file.fsName);
        if (!item) { UL.fail("E_IMPORT_FAILED", "Premiere Pro n'a pas importé le fichier."); }

        var trim = job.payload.trim;
        if (trim && trim.outSec > trim.inSec) {
            try {
                item.setInPoint(trim.inSec, MEDIA_ALL);
                item.setOutPoint(trim.outSec, MEDIA_ALL);
            } catch (e) {}
        }

        var placed = false;
        var warning = null;
        if (job.options.placeInTarget) {
            var seq = app.project.activeSequence;
            if (!seq) {
                warning = "Aucune séquence active : média importé dans le chutier « " + BIN_NAME + " » uniquement.";
            } else {
                var t = seq.getPlayerPosition().seconds;
                var track = freeVideoTrack(seq, t);
                if (track) {
                    track.overwriteClip(item, t);
                    placed = true;
                } else {
                    warning = "Aucune piste vidéo libre à la tête de lecture : média importé dans le chutier uniquement.";
                }
            }
        }
        return { imported: [file.fsName], placed: placed, warning: warning };
    }

    return { ping: ping, getSelection: getSelection, exportMedia: exportMedia, importMedia: importMedia };
}());
