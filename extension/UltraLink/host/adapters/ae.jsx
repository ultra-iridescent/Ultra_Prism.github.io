/*
 * Ultra Link — adaptateur After Effects (ES3).
 */
UL.adapter = (function () {
    var APP = "AEFT";
    var FOLDER_NAME = "Ultra Link";

    function fileFootage(item) {
        try {
            if (item && item instanceof FootageItem && item.mainSource instanceof FileSource && item.file) {
                return item;
            }
        } catch (e) {}
        return null;
    }

    function compInfo(comp) {
        return {
            compName: comp.name,
            width: comp.width,
            height: comp.height,
            fps: Math.round(comp.frameRate * 100) / 100,
            durationSec: comp.duration,
            playheadSec: comp.time
        };
    }

    function activeComp() {
        var item = app.project ? app.project.activeItem : null;
        if (!(item instanceof CompItem)) {
            UL.fail("E_NO_SELECTION", "Aucune composition active dans After Effects.");
        }
        return item;
    }

    function ping() {
        return { app: APP, version: app.version, projectOpen: !!app.project };
    }

    function getSelection() {
        var base = { app: APP, projectOpen: true };
        var item = app.project ? app.project.activeItem : null;

        if (item instanceof CompItem) {
            UL.extend(base, compInfo(item));
            var layers = item.selectedLayers;
            if (layers.length === 1) {
                var layer = layers[0];
                var src = null;
                try { src = fileFootage(layer.source); } catch (e) { src = null; }
                if (src) {
                    var still = src.mainSource.isStill;
                    return UL.extend(base, {
                        kind: still ? "IMAGE" : "VIDEO",
                        label: layer.name + " · " + item.name,
                        count: 1,
                        sourcePath: src.file.fsName,
                        hasSourceFile: true,
                        inPointSec: still ? 0 : layer.inPoint - layer.startTime,
                        outPointSec: still ? 0 : layer.outPoint - layer.startTime
                    });
                }
            }
            return UL.extend(base, { kind: "COMP", label: item.name, count: 1, hasSourceFile: false });
        }

        var footage = fileFootage(item);
        if (footage) {
            return UL.extend(base, {
                kind: footage.mainSource.isStill ? "IMAGE" : "VIDEO",
                label: footage.name,
                count: 1,
                sourcePath: footage.file.fsName,
                hasSourceFile: true,
                width: footage.width,
                height: footage.height,
                durationSec: footage.duration
            });
        }
        return UL.extend(base, { kind: "NONE", label: "Aucune composition active" });
    }

    /** Ajoute la comp à la file de rendu en désactivant temporairement les autres éléments. */
    function withIsolatedQueue(comp, fn) {
        var rq = app.project.renderQueue;
        var disabled = [];
        var i, it;
        for (i = 1; i <= rq.numItems; i++) {
            it = rq.item(i);
            if (it.status === RQItemStatus.QUEUED) {
                it.render = false;
                disabled.push(it);
            }
        }
        var item = rq.items.add(comp);
        try {
            return fn(item, rq);
        } finally {
            for (i = 0; i < disabled.length; i++) {
                try { disabled[i].render = true; } catch (e) {}
            }
        }
    }

    function configureOutput(item, outPath, template) {
        var om = item.outputModule(1);
        if (template) {
            try { om.applyTemplate(template); } catch (e) {
                UL.fail("E_EXPORT_FAILED", "Modèle de module de sortie introuvable : « " + template + " ».");
            }
        }
        // On garde l'extension choisie par le module de sortie (.mov, .avi…).
        var ext = ".mov";
        try {
            var m = /(\.[^.\/\\]+)$/.exec(om.file.name);
            if (m) { ext = m[1]; }
        } catch (e2) {}
        om.file = new File(String(outPath).replace(/\.[^.\/\\]+$/, "") + ext);
        return om;
    }

    function renderComp(comp, job) {
        return withIsolatedQueue(comp, function (item, rq) {
            var om = configureOutput(item, job.payload.outPath, job.options.aeOutputTemplate);
            rq.render();
            if (item.status !== RQItemStatus.DONE) {
                UL.fail("E_EXPORT_FAILED", "Le rendu de « " + comp.name + " » n'a pas abouti.");
            }
            var out = om.file.fsName;
            try { item.remove(); } catch (e) {}
            return { files: [out] };
        });
    }

    function queueInAME(comp, job) {
        var rq = app.project.renderQueue;
        if (typeof rq.queueInAME !== "function") {
            UL.fail("E_UNSUPPORTED", "Cette version d'After Effects ne peut pas envoyer vers Media Encoder.");
        }
        return withIsolatedQueue(comp, function (item) {
            var om = configureOutput(item, job.payload.outPath, job.options.aeOutputTemplate);
            rq.queueInAME(!!job.options.ameStart);
            return { files: [om.file.fsName] };
        });
    }

    function exportFrame(comp, job) {
        if (typeof comp.saveFrameToPng !== "function") {
            UL.fail("E_UNSUPPORTED", "Cette version d'After Effects ne permet pas d'exporter une image (saveFrameToPng).");
        }
        var out = new File(job.payload.outPath);
        comp.saveFrameToPng(comp.time, out);
        // Export asynchrone : le panneau attend l'apparition du fichier.
        return { files: [out.fsName] };
    }

    function exportMedia(job) {
        if (job.mode === "SOURCE_FILE") {
            var sel = getSelection();
            if (!sel.hasSourceFile) {
                UL.fail("E_NO_SOURCE_FILE", "La sélection n'a pas de fichier source sur le disque.");
            }
            var trim = sel.kind === "VIDEO" && sel.outPointSec > sel.inPointSec
                ? { inSec: sel.inPointSec, outSec: sel.outPointSec }
                : null;
            return { files: [sel.sourcePath], trim: trim };
        }
        var comp = activeComp();
        if (job.mode === "FRAME_PNG") { return exportFrame(comp, job); }
        if (job.mode === "RENDER_MOV") { return renderComp(comp, job); }
        if (job.mode === "AME_QUEUE") { return queueInAME(comp, job); }
        UL.fail("E_UNSUPPORTED", "Mode d'export non pris en charge par After Effects : " + job.mode);
    }

    function findOrCreateFolder(name) {
        var items = app.project.items;
        var i, it;
        for (i = 1; i <= items.length; i++) {
            it = items[i];
            if (it instanceof FolderItem && it.name === name && it.parentFolder === app.project.rootFolder) {
                return it;
            }
        }
        return items.addFolder(name);
    }

    function firstComp(folder) {
        var i, it, sub;
        for (i = 1; i <= folder.numItems; i++) {
            it = folder.item(i);
            if (it instanceof CompItem) { return it; }
            if (it instanceof FolderItem) {
                sub = firstComp(it);
                if (sub) { return sub; }
            }
        }
        return null;
    }

    /** Projet Premiere Pro (.prproj) : After Effects le convertit en compositions. */
    function importPremiereProject(file, job) {
        var io = new ImportOptions(file);
        if (!io.canImportAs(ImportAsType.PROJECT)) {
            UL.fail("E_IMPORT_FAILED", "After Effects ne peut pas importer ce projet Premiere Pro.");
        }
        io.importAs = ImportAsType.PROJECT;
        var folder = app.project.importFile(io);
        if (folder instanceof FolderItem) {
            folder.parentFolder = findOrCreateFolder(FOLDER_NAME);
        }
        var comp = folder instanceof FolderItem ? firstComp(folder) : null;
        var placed = false;
        if (comp && job.options.placeInTarget) {
            comp.openInViewer();
            placed = true;
        }
        return {
            imported: [file.fsName],
            placed: placed,
            warning: comp ? null : "Projet importé, mais aucune composition n'a été trouvée dedans."
        };
    }

    function importMedia(job) {
        var file = UL.requireFile(job.payload.files[0]);
        if (/\.prproj$/i.test(file.name)) {
            app.beginUndoGroup("Ultra Link");
            try { return importPremiereProject(file, job); } finally { app.endUndoGroup(); }
        }
        var placed = false;
        var warning = null;

        app.beginUndoGroup("Ultra Link");
        try {
            var io = new ImportOptions(file);
            if (io.canImportAs(ImportAsType.FOOTAGE)) { io.importAs = ImportAsType.FOOTAGE; }
            var item = app.project.importFile(io);
            item.parentFolder = findOrCreateFolder(FOLDER_NAME);

            if (job.options.placeInTarget) {
                var comp = app.project.activeItem;
                if (comp instanceof CompItem) {
                    var layer = comp.layers.add(item);
                    var t = comp.time;
                    var trim = job.payload.trim;
                    var still = false;
                    try { still = item.mainSource.isStill; } catch (e) { still = false; }
                    if (trim && trim.outSec > trim.inSec && !still) {
                        layer.startTime = t - trim.inSec;
                        layer.inPoint = t;
                        layer.outPoint = t + (trim.outSec - trim.inSec);
                    } else {
                        layer.startTime = t;
                    }
                    placed = true;
                } else {
                    warning = "Aucune composition active : média importé dans le dossier « " + FOLDER_NAME + " » uniquement.";
                }
            }
        } finally {
            app.endUndoGroup();
        }
        return { imported: [file.fsName], placed: placed, warning: warning };
    }

    function focus() {
        if (typeof app.activate === "function") { app.activate(); }
    }

    return { ping: ping, getSelection: getSelection, exportMedia: exportMedia, importMedia: importMedia, focus: focus };
}());
