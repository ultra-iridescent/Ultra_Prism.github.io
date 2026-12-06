import io, os
X = os.path.join(os.environ["APPDATA"], "Adobe", "CEP", "extensions", "VioletCypher")
rd = lambda p: io.open(p, encoding="utf-8").read()
def wr(p, s): io.open(p, "w", encoding="utf-8", newline="").write(s)
def rep(s, a, b):
    assert s.count(a) == 1, a[:70]; return s.replace(a, b)
m = rd(os.path.join(X, "main.js"))
m = rep(m, '''    if (!any && !(m.ask && /^v2_/.test(a))) box.appendChild(el("p", "sh-none", "Rien à régler : l'effet reprend les valeurs de ton preset. Clique sur Appliquer."));''',
'''    if (!any && !(m.ask && /^v2_/.test(a))) box.appendChild(el("p", "sh-none", "Pas de réglage propre à cet effet : règle-le avec « Mouvement & placement » ci-dessous."));
    genGroup(box, fxId(f));''')
m = rep(m, '''    if (S.getters) extra.opts = readGetters(S.getters);''', '''    if (S.getters) extra.opts = readGetters(S.getters);
    var gv = genRead(fxId(f)); if (gv) extra.gen = gv;''')
m = rep(m, '''      e.stopPropagation(); var vi = varIdx(f);
      runAct(actOf(f, vi), argOf(f, vi), labelOf(f, vi), b, function (res) { if (res.ok) pushRecent(id); });''', '''      e.stopPropagation(); var vi = varIdx(f), ex = {}, ag = argOf(f, vi), gv = genRead(id);
      if (ag) for (var kq in ag) ex[kq] = ag[kq]; if (gv) ex.gen = gv;
      runAct(actOf(f, vi), ex, labelOf(f, vi), b, function (res) { if (res.ok) pushRecent(id); });''')
m = rep(m, "  function setupSheet() {", r'''  // v7.0 : "Mouvement & placement" : memes reglages pour tous les effets (appliques par le moteur apres l'effet), memorises par effet
  var GEN_POS = ["Comme prévu", "Centre", "Haut", "Bas", "Gauche", "Droite", "Haut gauche", "Haut droite", "Bas gauche", "Bas droite"];
  var GEN_F = [
    { k: "vit", l: "Vitesse (%)", t: "num", d: 100, h: "200 = deux fois plus rapide, 50 = deux fois plus lent (images clés de l'effet)" },
    { k: "int", l: "Intensité du mouvement (%)", t: "num", d: 100, h: "Amplitude des images clés : 50 = plus doux, 150 = plus fort" },
    { k: "pos", l: "Position", t: "select", o: GEN_POS, d: 0 },
    { k: "taille", l: "Taille (%)", t: "num", d: 100 },
    { k: "dx", l: "Décalage X (px)", t: "num", d: 0 }, { k: "dy", l: "Décalage Y (px)", t: "num", d: 0 },
    { k: "rot", l: "Rotation (°)", t: "num", d: 0 }, { k: "opa", l: "Opacité (%)", t: "num", d: 100 },
    { k: "mb", l: "Flou de mouvement", t: "select", o: ["Comme prévu", "Activé", "Désactivé"], d: 0 },
    { k: "ombre", l: "Ajouter une ombre", t: "check", d: false }, { k: "precomp", l: "Regrouper dans une pré-compo", t: "check", d: false }];
  function genLoad(id) { try { return JSON.parse(load("gen_" + id) || "{}"); } catch (e) { return {}; } }
  function genRead(id) {   // seulement ce qui differe des valeurs par defaut
    var v = genLoad(id), o = {}, any = false;
    GEN_F.forEach(function (f) { if (v[f.k] !== undefined && v[f.k] !== f.d && !(typeof f.d === "number" && isNaN(v[f.k]))) { o[f.k] = v[f.k]; any = true; } });
    if (o.mb !== undefined) o.mb = o.mb === 1 ? true : (o.mb === 2 ? false : null);
    return any ? o : null;
  }
  function genGroup(box, id) {
    var v = genLoad(id), g = el("div", "fgroup gen"), head = el("button", "genhead"); head.type = "button";
    var mod = !!genRead(id);
    head.append(el("span", "label", "Mouvement & placement"), el("span", "gentag", mod ? "modifié" : "par défaut"), el("span", "chev", "▾"));
    var body = el("div", "genbody"), fields = GEN_F.map(function (f) { var c = {}; for (var k in f) c[k] = f[k]; if (v[f.k] !== undefined) c.d = v[f.k]; return c; });
    var get = askFields(body, fields);
    var save = function () { store("gen_" + id, JSON.stringify(readGetters(get))); var md = !!genRead(id); head.querySelector(".gentag").textContent = md ? "modifié" : "par défaut"; g.classList.toggle("mod", md); };
    body.addEventListener("change", save); body.addEventListener("input", save);
    var rs = btn("Remettre par défaut", "", function () { store("gen_" + id, "{}"); var nb = el("div"); genGroup(nb, id); g.replaceWith(nb.firstChild); }, "linkbtn");
    body.appendChild(rs);
    body.appendChild(el("p", "hint", "S'applique à tous les effets : la vitesse et l'intensité changent les images clés ajoutées ; position, taille, rotation et opacité s'appliquent aux calques créés par l'effet."));
    var open = load("genopen") === "1" || mod; g.classList.toggle("open", open); g.classList.toggle("mod", mod);
    head.addEventListener("click", function () { var o = !g.classList.contains("open"); g.classList.toggle("open", o); store("genopen", o ? "1" : "0"); });
    g.append(head, body); box.appendChild(g);
  }
  function setupSheet() {''')
wr(os.path.join(X, "main.js"), m)
c = rd(os.path.join(X, "style.css"))
if ".genhead" not in c:
    c += """
/* v7.0 : Mouvement & placement (reglages communs) */
.fgroup.gen { padding: 0; gap: 0; overflow: hidden; }
.genhead { display: flex; align-items: center; gap: 8px; width: 100%; padding: 11px 12px; border: 0; border-radius: 0; background: transparent; text-align: left; flex: 1 1 100%; }
.genhead:hover { background: rgba(184, 166, 230, .06); transform: none; }
.genhead .label { flex: 1; margin: 0; }
.gentag { font-size: 10px; font-weight: 600; padding: 1px 8px; border-radius: 999px; border: 1px solid var(--line2); color: var(--muted); }
.fgroup.gen.mod .gentag { background: var(--c10); color: var(--on-accent); border-color: transparent; }
.chev { color: var(--muted); transition: transform .3s var(--ease); }
.fgroup.gen.open .chev { transform: rotate(180deg); }
.genbody { display: none; flex-wrap: wrap; gap: 10px; padding: 0 12px 12px; flex: 1 1 100%; }
.fgroup.gen.open .genbody { display: flex; animation: rise .3s var(--ease) both; }
"""
    wr(os.path.join(X, "style.css"), c)
print("ok")
