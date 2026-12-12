/*
 * Ultra Link — polyfill JSON pour ExtendScript (ES3).
 * N'écrase pas une implémentation native éventuelle.
 */
if (typeof $.global.JSON !== "object") {
    $.global.JSON = {};
}

(function () {
    function quote(s) {
        var out = "", i, c, code, hex;
        for (i = 0; i < s.length; i++) {
            c = s.charAt(i);
            code = s.charCodeAt(i);
            if (c === "\"") {
                out += "\\\"";
            } else if (c === "\\") {
                out += "\\\\";
            } else if (code < 0x20 || code > 0x7e) {
                hex = code.toString(16);
                while (hex.length < 4) { hex = "0" + hex; }
                out += "\\u" + hex;
            } else {
                out += c;
            }
        }
        return "\"" + out + "\"";
    }

    function str(v) {
        var t = typeof v, parts, i, k;
        if (v === null || v === undefined) { return "null"; }
        if (t === "string") { return quote(v); }
        if (t === "number") { return isFinite(v) ? String(v) : "null"; }
        if (t === "boolean") { return v ? "true" : "false"; }
        if (t === "function") { return "null"; }
        if (v instanceof Array) {
            parts = [];
            for (i = 0; i < v.length; i++) { parts.push(str(v[i])); }
            return "[" + parts.join(",") + "]";
        }
        parts = [];
        for (k in v) {
            if (v.hasOwnProperty(k) && v[k] !== undefined && typeof v[k] !== "function") {
                parts.push(quote(k) + ":" + str(v[k]));
            }
        }
        return "{" + parts.join(",") + "}";
    }

    if (typeof JSON.stringify !== "function") {
        JSON.stringify = function (value) { return str(value); };
    }

    if (typeof JSON.parse !== "function") {
        JSON.parse = function (text) {
            var s = String(text);
            var safe = s
                .replace(/\\(?:["\\\/bfnrt]|u[0-9a-fA-F]{4})/g, "@")
                .replace(/"[^"\\\n\r]*"|true|false|null|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?/g, "]")
                .replace(/(?:^|:|,)(?:\s*\[)+/g, "");
            if (!/^[\],:{}\s]*$/.test(safe)) {
                throw new Error("JSON invalide");
            }
            return eval("(" + s + ")");
        };
    }
}());
