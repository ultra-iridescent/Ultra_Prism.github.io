/*
 * Ultra Link — adaptateur Photoshop (ES3).
 */
UL.adapter = (function () {
    var APP = "PHXS";

    function withPrefs(fn) {
        var units = app.preferences.rulerUnits;
        var dialogs = app.displayDialogs;
        app.preferences.rulerUnits = Units.PIXELS;
        app.displayDialogs = DialogModes.NO;
        try {
            return fn();
        } finally {
            app.preferences.rulerUnits = units;
            app.displayDialogs = dialogs;
        }
    }

    function px(v) {
        return Math.round(v.as("px"));
    }

    function isBackground(layer) {
        try { return layer.typename === "ArtLayer" && layer.isBackgroundLayer; } catch (e) { return false; }
    }

    function isAdjustment(layer) {
        if (layer.typename !== "ArtLayer") { return false; }
        var k = layer.kind;
        return k == LayerKind.BRIGHTNESSCONTRAST || k == LayerKind.CHANNELMIXER || k == LayerKind.COLORBALANCE ||
            k == LayerKind.CURVES || k == LayerKind.GRADIENTMAP || k == LayerKind.HUESATURATION ||
            k == LayerKind.INVERSION || k == LayerKind.LEVELS || k == LayerKind.POSTERIZE ||
            k == LayerKind.SELECTIVECOLOR || k == LayerKind.THRESHOLD || k == LayerKind.BLACKANDWHITE ||
            k == LayerKind.EXPOSURE || k == LayerKind.PHOTOFILTER || k == LayerKind.VIBRANCE;
    }

    function hasPixels(layer) {
        if (layer.typename !== "ArtLayer") { return true; }
        var b = layer.bounds;
        return px(b[2]) - px(b[0]) > 0 && px(b[3]) - px(b[1]) > 0;
    }

    function newDocModeFor(doc) {
        if (doc.mode == DocumentMode.RGB) { return NewDocumentMode.RGB; }
        if (doc.mode == DocumentMode.CMYK) { return NewDocumentMode.CMYK; }
        if (doc.mode == DocumentMode.GRAYSCALE) { return NewDocumentMode.GRAYSCALE; }
        if (doc.mode == DocumentMode.LAB) { return NewDocumentMode.LAB; }
        UL.fail("E_UNSUPPORTED", "Mode colorimétrique non pris en charge (bitmap, couleurs indexées…) : convertis le document en RVB.");
    }

    function ping() {
        return { app: APP, version: app.version, projectOpen: true };
    }

    function getSelection() {
        if (app.documents.length === 0) {
            return { app: APP, kind: "NONE", label: "Aucun document ouvert", projectOpen: true };
        }
        return withPrefs(function () {
            var doc = app.activeDocument;
            var layer = null;
            try { layer = doc.activeLayer; } catch (e) { layer = null; }
            return {
                app: APP,
                kind: "IMAGE",
                label: layer ? layer.name + " · " + doc.name : doc.name,
                docName: doc.name,
                layerName: layer ? layer.name : null,
                isBackground: layer ? isBackground(layer) : false,
                width: px(doc.width),
                height: px(doc.height),
                hasAlpha: true,
                count: 1,
                projectOpen: true
            };
        });
    }

    function exportPng(job) {
        if (app.documents.length === 0) {
            UL.fail("E_NO_SELECTION", "Aucun document ouvert dans Photoshop.");
        }
        var out = new File(job.payload.outPath);
        return withPrefs(function () {
            var src = app.activeDocument;
            var tmp = null;
            try {
                if (job.options.psWholeDocument) {
                    tmp = src.duplicate("UltraLink_tmp", true);
                } else {
                    var layer = src.activeLayer;
                    if (isAdjustment(layer) || !hasPixels(layer)) {
                        UL.fail("E_NO_PIXELS", "Le calque « " + layer.name + " » ne contient pas de pixels.");
                    }
                    tmp = app.documents.add(src.width, src.height, src.resolution, "UltraLink_tmp",
                        newDocModeFor(src), DocumentFill.TRANSPARENT, src.pixelAspectRatio, src.bitsPerChannel);
                    app.activeDocument = src;
                    var dup = layer.duplicate(tmp, ElementPlacement.PLACEATBEGINNING);
                    app.activeDocument = tmp;
                    dup.visible = true;
                }
                app.activeDocument = tmp;
                if (tmp.mode != DocumentMode.RGB) { tmp.changeMode(ChangeMode.RGB); }
                if (tmp.bitsPerChannel != BitsPerChannelType.EIGHT) { tmp.bitsPerChannel = BitsPerChannelType.EIGHT; }
                var opts = new PNGSaveOptions();
                opts.interlaced = false;
                tmp.saveAs(out, opts, true, Extension.LOWERCASE);
            } finally {
                if (tmp) {
                    try { tmp.close(SaveOptions.DONOTSAVECHANGES); } catch (e1) {}
                }
                try { app.activeDocument = src; } catch (e2) {}
            }
            return { files: [out.fsName] };
        });
    }

    function exportMedia(job) {
        if (job.mode === "PNG_EXPORT") { return exportPng(job); }
        UL.fail("E_UNSUPPORTED", "Mode d'export non pris en charge par Photoshop : " + job.mode);
    }

    function placeEmbedded(file) {
        var desc = new ActionDescriptor();
        desc.putPath(charIDToTypeID("null"), file);
        desc.putEnumerated(charIDToTypeID("FTcs"), charIDToTypeID("QCSt"), charIDToTypeID("Qcsa"));
        executeAction(charIDToTypeID("Plc "), desc, DialogModes.NO);
    }

    function importMedia(job) {
        var file = UL.requireFile(job.payload.files[0]);
        var asLayer = !!job.options.placeInTarget && app.documents.length > 0;
        var dialogs = app.displayDialogs;
        app.displayDialogs = DialogModes.NO;
        try {
            if (asLayer) {
                placeEmbedded(file);
            } else {
                app.open(file);
            }
        } finally {
            app.displayDialogs = dialogs;
        }
        return {
            imported: [file.fsName],
            placed: asLayer,
            warning: job.options.placeInTarget && !asLayer ? "Aucun document ouvert : l'image a été ouverte dans un nouveau document." : null
        };
    }

    function focus() {
        app.bringToFront();
    }

    return { ping: ping, getSelection: getSelection, exportMedia: exportMedia, importMedia: importMedia, focus: focus };
}());
