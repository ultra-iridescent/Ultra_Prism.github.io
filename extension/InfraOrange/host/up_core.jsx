// =====================================================================================
//  up_core.jsx  —  noyau commun Ultra Prism (Violet Cypher, UltraJaune, Infra-Rouge,
//  Ultra Bleu, Infra-Orange, Infra-Vert). Charge par chaque extension AVANT son moteur.
//  Une correction ici profite aux 6 extensions. ExtendScript (ES3), sans dependance.
//  Contenu : echelle d'ecran, remplissage 16:9 / 9:16, position (dimensions separees),
//  point compo -> calque, lueur Deep Glow ou native, recherche de proprietes FR / EN.
// =====================================================================================
(function (G) {
    if (G.UP && G.UP.version >= 1) return;
    var UP = { version: 1 };
    function T(L) { return L.property("ADBE Transform Group"); }
    // unite d'ecran : 1 pour une compo 1080 de haut (ou de large en 9:16)
    UP.u = function (c) { return Math.min(c.width, c.height) / 1080; };
    // position, que les dimensions soient separees ou non
    UP.getPos = function (L) { var tr = T(L), P = tr.property("ADBE Position"); if (P.dimensionsSeparated) return [tr.property("ADBE Position_0").value, tr.property("ADBE Position_1").value]; return P.value; };
    UP.setPos = function (L, x, y, clearKeys) {
        var tr = T(L), P = tr.property("ADBE Position"), list = P.dimensionsSeparated ? [tr.property("ADBE Position_0"), tr.property("ADBE Position_1")] : [P], i;
        if (clearKeys) for (i = 0; i < list.length; i++) { try { while (list[i].numKeys) list[i].removeKey(1); list[i].expression = ""; } catch (e) {} }
        if (P.dimensionsSeparated) { list[0].setValue(x); list[1].setValue(y); } else { var v = P.value; v[0] = x; v[1] = y; P.setValue(v); }
    };
    // place le calque dans la boite (x, y, w, h) : cover = remplit toute la boite (aucun trou), sinon tient dedans
    UP.fit = function (c, L, x, y, w, h, cover) {
        try { if (L.parent) L.parent = null; } catch (e0) {}
        var r = L.sourceRectAtTime(c.time, false); if (!r.width || !r.height) return false;
        var k = (cover ? Math.max(w / r.width, h / r.height) : Math.min(w / r.width, h / r.height)) * 100, tr = T(L);
        var S = tr.property("ADBE Scale"); try { while (S.numKeys) S.removeKey(1); S.expression = ""; } catch (e) {}
        var sv = S.value; sv[0] = (sv[0] < 0 ? -k : k); sv[1] = k; S.setValue(sv);
        var A = tr.property("ADBE Anchor Point"), av = A.value; av[0] = r.left + r.width / 2; av[1] = r.top + r.height / 2; A.setValue(av);
        UP.setPos(L, x + w / 2, y + h / 2, true);
        return true;
    };
    // remplit toute la compo (16:9 comme 9:16)
    UP.fill = function (c, L) { return UP.fit(c, L, 0, 0, c.width, c.height, true); };
    // point de la compo -> point dans le calque (rotation, echelle, ancre ; calque non parente)
    UP.toLayer = function (L, pt) {
        var tr = T(L), p = UP.getPos(L), a = tr.property("ADBE Anchor Point").value, s = tr.property("ADBE Scale").value, r = 0;
        try { r = tr.property("ADBE Rotate Z").value * Math.PI / 180; } catch (e) {}
        var dx = pt[0] - p[0], dy = pt[1] - p[1], ca = Math.cos(-r), sa = Math.sin(-r);
        return [(dx * ca - dy * sa) / (s[0] / 100) + a[0], (dx * sa + dy * ca) / (s[1] / 100) + a[1]];
    };
    // propriete d'effet par nom affiche, en francais ou en anglais (ex. /^(radius|rayon)/i)
    UP.prop = function (ef, re, ty) {
        for (var k = 1; k <= ef.numProperties; k++) { var q = ef.property(k); try { if ((!ty || q.propertyValueType == ty) && re.test(q.name)) return q; } catch (e) {} }
        return null;
    };
    // lueur : Deep Glow s'il est installe, sinon lueur native en 3 couches ; renvoie "deep" ou "native"
    UP.glow = function (L, u, k) {
        var fxp = L.property("ADBE Effect Parade"), e = null, names = ["PEDG", "Deep Glow", "PEDG2", "Deep Glow 2"], i;
        for (i = 0; i < names.length && !e; i++) { try { e = fxp.addProperty(names[i]); } catch (er) { e = null; } }
        if (e) { var R = UP.prop(e, /^(radius|rayon)/i, PropertyValueType.OneD), X = UP.prop(e, /^(exposure|exposition)/i, PropertyValueType.OneD); try { if (R) R.setValue(Math.round(140 * u * k)); if (X) X.setValue(0.5 * k); } catch (e2) {} return "deep"; }
        var Rr = [[25, 1.6], [90, 1.2], [260, 0.9]];
        for (i = 0; i < 3; i++) { var g = fxp.addProperty("ADBE Glo2"); try { g.property("ADBE Glo2-0002").setValue(15); g.property("ADBE Glo2-0003").setValue(Math.round(Rr[i][0] * u * Math.max(0.5, k))); g.property("ADBE Glo2-0004").setValue(Rr[i][1] * Math.max(0.3, k)); } catch (e3) {} }
        return "native";
    };
    G.UP = UP;
})($.global);
