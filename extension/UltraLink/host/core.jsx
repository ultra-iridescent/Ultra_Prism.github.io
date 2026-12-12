/*
 * Ultra Link — noyau ExtendScript (ES3).
 *
 * Interface publique, identique dans toutes les applications :
 *   ul_ping()            -> {app, version, projectOpen}
 *   ul_getSelection()    -> SelectionDescriptor
 *   ul_export(jobEnc)    -> {files:[...], trim?}
 *   ul_import(jobEnc)    -> {imported:[...], placed, warning?}
 *   ul_focus()           -> {}
 *   ul_btLaunch(name)    -> {specifier}
 *
 * Chaque fonction renvoie TOUJOURS une chaîne JSON {"ok":true,"data":...}
 * ou {"ok":false,"error":{"code":"E_...","message":"..."}}.
 * Les arguments arrivent encodés avec encodeURIComponent(JSON.stringify(...)).
 */
var UL = $.global.UL || {};
$.global.UL = UL;

UL.fail = function (code, message) {
    var e = new Error(message);
    e.cbCode = code;
    throw e;
};

UL.run = function (fn) {
    try {
        var data = fn();
        return JSON.stringify({ ok: true, data: data === undefined ? null : data });
    } catch (e) {
        var msg = (e && e.message) ? e.message : String(e);
        if (!e.cbCode && e.line) {
            msg += " (ligne " + e.line + ")";
        }
        return JSON.stringify({ ok: false, error: { code: e.cbCode || "E_HOST", message: msg } });
    }
};

UL.decode = function (encoded) {
    return JSON.parse(decodeURIComponent(encoded));
};

UL.extend = function (target, source) {
    var k;
    for (k in source) {
        if (source.hasOwnProperty(k)) { target[k] = source[k]; }
    }
    return target;
};

UL.requireFile = function (path) {
    var f = new File(path);
    if (!f.exists) {
        UL.fail("E_FILE_MISSING", "Fichier introuvable : " + f.fsName);
    }
    return f;
};

UL.adapterOrFail = function () {
    if (!UL.adapter) {
        UL.fail("E_HOST_LOAD", "Adaptateur Ultra Link non chargé.");
    }
    return UL.adapter;
};

function ul_ping() {
    return UL.run(function () { return UL.adapterOrFail().ping(); });
}

function ul_getSelection() {
    return UL.run(function () { return UL.adapterOrFail().getSelection(); });
}

function ul_export(encodedJob) {
    return UL.run(function () { return UL.adapterOrFail().exportMedia(UL.decode(encodedJob)); });
}

function ul_import(encodedJob) {
    return UL.run(function () { return UL.adapterOrFail().importMedia(UL.decode(encodedJob)); });
}

function ul_focus() {
    return UL.run(function () {
        var a = UL.adapterOrFail();
        if (a.focus) { a.focus(); }
        return {};
    });
}

function ul_btLaunch(name) {
    return UL.run(function () {
        if (typeof BridgeTalk === "undefined") {
            UL.fail("E_UNSUPPORTED", "BridgeTalk n'est pas disponible dans cette application.");
        }
        var spec = BridgeTalk.getSpecifier(name);
        if (!spec) {
            UL.fail("E_APP_NOT_FOUND", "Application introuvable via BridgeTalk : " + name);
        }
        BridgeTalk.launch(spec);
        return { specifier: spec };
    });
}
