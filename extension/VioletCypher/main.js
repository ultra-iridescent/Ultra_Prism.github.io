/* Violet Cypher 6.6 - panneau HTML (CEP) pour After Effects et Premiere Pro : bibliotheque d'effets (recherche, favoris, recents, apercus), palette, preréglages */
(function () {
  "use strict";
  var cep = window.__adobe_cep__;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // ------------------------------------------------------------ hote
  var host = "";
  try { host = JSON.parse(cep.getHostEnvironment()).appName; } catch (e) { host = ""; }
  var extPath = "";
  try {
    extPath = decodeURI(cep.getSystemPath("extension"));
    extPath = extPath.replace(/^file:\/\/\//, navigator.platform.indexOf("Win") === 0 ? "" : "/").replace(/^file:\/\//, "");
  } catch (e) {}
  function evalScript(code, cb) {
    if (!cep) { if (cb) cb("EvalScript error."); return; }
    cep.evalScript(code, function (r) { if (cb) cb(r); });
  }
  function parse(r) {
    if (!r || r === "EvalScript error." || r === "undefined") return { ok: false, err: r === "EvalScript error." ? "Erreur du script hote." : "" };
    try { return JSON.parse(r); } catch (e) { return { ok: false, err: String(r) }; }
  }

  // ------------------------------------------------------------ toast
  var toastT;
  function toast(msg, bad) {
    var t = $("#toast");
    t.textContent = msg;
    t.className = "show" + (bad ? " err" : "");
    clearTimeout(toastT);
    toastT = setTimeout(function () { t.className = bad ? "err" : ""; }, bad ? 6000 : 2200);
  }

  // ------------------------------------------------------------ reglages memorises
  var root, PREFIX;
  function store(k, v) { try { localStorage.setItem(PREFIX + k, v); } catch (e) {} }
  function load(k) { try { return localStorage.getItem(PREFIX + k); } catch (e) { return null; } }
  function restore() {
    $$("[data-k]", root).forEach(function (el) {
      var v = load(el.dataset.k);
      if (v === null || el.tagName === "SELECT" && el.id) return;      // listes dynamiques : restaurees apres chargement
      if (el.type === "checkbox") el.checked = v === "1"; else el.value = v;
    });
    $$("[data-k]", root).forEach(function (el) {
      var save = function () { store(el.dataset.k, el.type === "checkbox" ? (el.checked ? "1" : "0") : el.value); paletteVars(); };
      el.addEventListener("change", save);
      if (el.type === "color" || el.tagName === "TEXTAREA" || el.type === "text") el.addEventListener("input", save);
    });
    paletteVars();
  }
  function paletteVars() {
    ["c1", "c2", "acc"].forEach(function (k) {
      var el = $('[data-k="' + k + '"]', root);
      if (el) document.documentElement.style.setProperty("--" + k, el.value);
    });
    if (root && root.id === "ae") syncMirrors();
  }
  function hex2rgb(h) {
    h = h.replace("#", "");
    return [parseInt(h.substr(0, 2), 16) / 255, parseInt(h.substr(2, 2), 16) / 255, parseInt(h.substr(4, 2), 16) / 255].map(function (x) { return Math.round(x * 1000) / 1000; });
  }
  function gather(extra) {
    var p = {};
    $$("[data-k]", root).forEach(function (el) {
      var k = el.dataset.k, v;
      if (el.type === "checkbox") v = el.checked;
      else if (el.type === "color") v = hex2rgb(el.value);
      else if (el.type === "number") v = parseFloat(el.value);
      else if (el.tagName === "SELECT" && el.dataset.val) v = parseInt(el.value, 10);
      else if (el.tagName === "SELECT" && el.id) v = el.selectedIndex;
      else v = el.value;
      p[k] = v;
    });
    if (p.text !== undefined) p.lines = p.text.split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean);
    if (p.sp0n !== undefined) {
      p.speakers = [0, 1, 2, 3].map(function (i) { return { name: p["sp" + i + "n"], col: p["sp" + i + "c"] }; });
    }
    if (extra) for (var k in extra) p[k] = extra[k];
    return p;
  }

  // ------------------------------------------------------------ AFTER EFFECTS (v5.6 : bibliotheque unique)
  // catalogue : a = action MKX, n = nom, c = categorie, k = mots de recherche, img = apercu tire des videos de reference,
  // v = video du passage d'origine, arg = parametres fixes, sel = demande un calque selectionne
  var FX = [
    // texte & sous-titres
    { a: "soustitres", n: "Sous-titres (depuis le Texte)", c: "texte", k: "subtitle shorts pop mot a mot machine" },
    { a: "srt", n: "Importer un .srt", c: "texte", k: "sous-titres fichier premiere" },
    { a: "chapitre", n: "Étiquette chapitre (coin)", c: "texte", k: "jour pov titre coin" },
    { a: "titre", n: "Grand titre centré", c: "texte", k: "titre bandes" },
    { a: "impact", n: "Mot impact / onomatopée", c: "texte", k: "boum bam quoi eclat bd", img: "38" },
    { a: "carte", n: "Carte commentaire", c: "texte", k: "viewer message callout" },
    { a: "musique", n: "Crédit musique", c: "texte", k: "titre artiste son" },
    { a: "filigrane", n: "Filigrane (pseudo)", c: "texte", k: "watermark" },
    { a: "titreligne", n: "Titre + ligne", c: "texte", k: "titre trait souligne" },
    { a: "titre3d", n: "Titre 3D (relief)", c: "texte", k: "extrude relief victoire" },
    { a: "v2_motpause", n: "Mot de transition", c: "texte", k: "carton mot etiquette", img: "16" },
    { a: "v2_craie", n: "Texte à la craie", c: "texte", k: "tableau ecriture", img: "24" },
    { a: "v2_titrederriere", n: "Titre derrière le perso", c: "texte", k: "titre perso derriere", img: "29", sel: 1 },
    { a: "v2_spoil", n: "Badge d'avertissement", c: "texte", k: "spoil attention danger", img: "27" },
    { a: "v2_fin", n: "Carte de fin", c: "texte", k: "outro credits fin nom", img: "37" },
    // animer un calque
    { a: "pop", n: "Pop", c: "calque", k: "elastique apparition", sel: 1 },
    { a: "glisse", n: "Glisser depuis un bord", c: "calque", k: "slide entree", sel: 1 },
    { a: "flotte", n: "Flottement", c: "calque", k: "idle float", sel: 1 },
    { a: "secousse", n: "Secousse", c: "calque", k: "shake impact tremble", sel: 1 },
    { a: "punch", n: "Zoom punch", c: "calque", k: "zoom rapide", sel: 1 },
    { a: "kenburns", n: "Zoom lent", c: "calque", k: "ken burns", sel: 1 },
    { a: "neon", n: "Néon", c: "calque", k: "halo glow", sel: 1 },
    { a: "reflet", n: "Reflet lumineux", c: "calque", k: "shine brillance", sel: 1 },
    { a: "rvb", n: "Séparation RVB", c: "calque", k: "rgb aberration chromatique", sel: 1 },
    { a: "v2_eclat", n: "Éclat d'étoile", c: "calque", k: "scintillement brille", img: "30" },
    // transitions
    { a: "whip", n: "Whip", c: "trans", k: "balayage flou mouvement" },
    { a: "volet", n: "Volet 2 couleurs", c: "trans", k: "wipe" },
    { a: "flash", n: "Flash", c: "trans", k: "blanc bloom" },
    { a: "glitch", n: "Glitch", c: "trans", k: "bug numerique" },
    { a: "pixel", n: "Pixel", c: "trans", k: "mosaique" },
    { a: "zoomradial", n: "Zoom traversant", c: "trans", k: "zoom radial blur" },
    { a: "tourbillon", n: "Tourbillon", c: "trans", k: "spin rotation" },
    { a: "v2_carres", n: "Carrés de pixels", c: "trans", k: "blocs squares", img: "35" },
    // fonds & looks
    { a: "fond", arg: { type: "Damier" }, n: "Fond damier", c: "fonds", k: "fond anime motif", css: "damier" },
    { a: "fond", arg: { type: "Rayures" }, n: "Fond rayures", c: "fonds", k: "fond anime motif", css: "rayures" },
    { a: "fond", arg: { type: "Pois" }, n: "Fond pois", c: "fonds", k: "fond anime motif", css: "pois" },
    { a: "fond", arg: { type: "Grille" }, n: "Fond grille", c: "fonds", k: "fond anime motif", css: "grille" },
    { a: "fond", arg: { type: "Rayons" }, n: "Fond rayons", c: "fonds", k: "fond anime motif sunburst", css: "rayons" },
    { a: "fond", arg: { type: "Damier etoiles" }, n: "Fond damier étoiles", c: "fonds", k: "fond trame etoiles", img: "11" },
    { a: "look", n: "Look (réglages)", c: "fonds", k: "etalonnage couleur vhs film n&b meme" },
    { a: "v2_papier", n: "Papier déchiré", c: "fonds", k: "archive cadre papier", img: "33" },
    { a: "v2_vieilecran", n: "Vieil écran", c: "fonds", k: "crt tv scanlines", img: "34", v: [{ l: "S'allume et s'éteint", a: "v2_vieilecran" }, { l: "Lignes et verre bombé", a: "v2_vieilecran2" }] },
    { a: "v2_plus_cadre", n: "Cadre jaune", c: "fonds", k: "encadre cadre jaune image" },
    { a: "v2_plus_separation", n: "Séparation blanche", c: "fonds", k: "barre split ecran partage" },
    { a: "v2_code", n: "Pluie de code", c: "fonds", k: "matrix hacker", img: "32" },
    // cadres & mises en page
    { a: "fenetre", n: "Fenêtre OS", c: "cadres", k: "cam exe windows", sel: 1 },
    { a: "cartecadre", n: "Carte arrondie + ombre", c: "cadres", k: "cadre arrondi", sel: 1 },
    { a: "sticker", n: "Contour sticker", c: "cadres", k: "autocollant contour blanc png", sel: 1 },
    { a: "split", n: "Écran partagé", c: "cadres", k: "split 2 calques", sel: 1 },
    { a: "grille", n: "Grille (plein écran / appel)", c: "cadres", k: "grid webcam appel video", img: "13", sel: 1 },
    { a: "pip", n: "Incrustation (coin)", c: "cadres", k: "pip picture", sel: 1 },
    { a: "cine", n: "Bandes cinéma", c: "cadres", k: "letterbox" },
    { a: "blurfill", n: "Fond flou 16:9 > 9:16", c: "cadres", k: "vertical shorts", sel: 1 },
    { a: "remplir", n: "Remplir l'écran", c: "cadres", k: "fit fill", sel: 1 },
    { a: "largeur", n: "Ajuster en largeur", c: "cadres", k: "fit width", sel: 1 },
    { a: "v2_cases", n: "Bandes manga", c: "cadres", k: "panels bd cases bandes", img: "12" },
    { a: "v2_parole", n: "Celui qui parle", c: "cadres", k: "speaker cadre vert", img: "14", sel: 1 },
    // reactions, manga & annotations
    { a: "v2_emote_colere", n: "Emote colère", c: "react", k: "veine anger", img: "07" },
    { a: "v2_emote_sueur", n: "Emote sueur", c: "react", k: "goutte", img: "07" },
    { a: "v2_emote_etoiles", n: "Emote étoiles", c: "react", k: "yeux", img: "07" },
    { a: "v2_emote_rougir", n: "Emote rougir", c: "react", k: "joues blush", img: "07" },
    { a: "v2_emote_exclamation", n: "Emote !", c: "react", k: "exclamation", img: "07" },
    { a: "v2_emote_question", n: "Emote ?", c: "react", k: "question", img: "07" },
    { a: "v2_emote_choc", n: "Emote choc", c: "react", k: "surprise traits", img: "07" },
    { a: "v2_emote_degoute", n: "Emote dégoûté", c: "react", k: "degout malaise rayures nausee gloom", img: "07" },
    { a: "v2_emote_realise", n: "Emote je réalise", c: "react", k: "comprendre realise traits anime", img: "07" },
    { a: "v2_emote_agace", n: "Emote agacé", c: "react", k: "agace enerve gribouillis anime", img: "07" },
    { a: "v2_emote_png", n: "Emote PNG (ton image)", c: "react", k: "emote png image manga internet", img: "07" },
    { a: "v2_menace", n: "Menace (ゴゴゴ)", c: "react", k: "jojo manga", img: "08" },
    { a: "lignes", n: "Lignes de vitesse", c: "react", k: "manga speed lines" },
    { a: "confettis", n: "Confettis", c: "react", k: "explosion fete" },
    { a: "etincelles", n: "Étincelles", c: "react", k: "explosion sparks" },
    { a: "cercle", n: "Cercle dessiné", c: "react", k: "entourer annotation" },
    { a: "fleche", n: "Flèche (dessinée / étiquette)", c: "react", k: "annotation pointer", img: "28" },
    { a: "projecteur", n: "Projecteur", c: "react", k: "spotlight focus" },
    { a: "censurepixel", n: "Censure pixel", c: "react", k: "flouter cacher" },
    { a: "censureflou", n: "Censure flou", c: "react", k: "flouter cacher" },
    { a: "censurenoir", n: "Censure noire", c: "react", k: "cacher bande" },
    { a: "arret", n: "Arrêt sur image + nom", c: "react", k: "freeze frame", sel: 1 },
    { a: "coche", n: "Coche", c: "react", k: "valide check" },
    { a: "croix", n: "Croix", c: "react", k: "faux erreur" },
    // jeux video
    { a: "v2_j_rang", n: "Carte de rang…", c: "jeux", k: "place classement score podium resultat rang carte joueur", img: "g01" },
    { a: "v2_j_roue", n: "Roue de la chance…", c: "jeux", k: "tirage hasard gage wheel spin loterie choix", img: "g02" },
    { a: "v2_j_viewer", n: "Message de viewer…", c: "jeux", k: "chat commentaire twitch abonne pseudo message", img: "g03" },
    { a: "v2_j_pov", n: "Badge POV…", c: "jeux", k: "point de vue joueur pseudo coin tete", img: "g06" },
    { a: "v2_j_avance", n: "Avance rapide…", c: "jeux", k: "fast forward accelere vitesse x3 cassette vhs", img: "g09", sel: 1 },
    { a: "v2_hudcombat", n: "Interface de combat rétro", c: "jeux", k: "street fighter hud vie", img: "01" },
    { a: "v2_challenger", n: "Arrivée d'un challenger", c: "jeux", k: "nouveau challenger", img: "03" },
    { a: "v2_combo", n: "Compteur de combo", c: "jeux", k: "hits", img: "04" },
    { a: "v2_victoire", n: "VICTOIRE", c: "jeux", k: "win lose", img: "05" },
    { a: "vs", n: "Écran VS", c: "jeux", k: "versus duel" },
    // stream & reseaux
    // catalogue 6 (v5.8)
    { a: "v2_tr_devantderriere", n: "Média devant / fond derrière", c: "trash", k: "fond flou ombre 1080", sel: 1 },
    { a: "v2_tr_zoomcote", n: "Zoom côté", c: "trash", k: "pousse inclinee", sel: 1 },
    { a: "v2_tr_zoomcoteinv", n: "Zoom côté inversé", c: "trash", k: "pousse inclinee", sel: 1 },
    { a: "v2_tr_zoomfond", n: "Zoom sur fond", c: "trash", k: "image fixe pousse", sel: 1 },
    { a: "v2_tr_chibicote", n: "Chibi entrée gauche", c: "trash", k: "chibi glisse", sel: 1 },
    { a: "v2_tr_chibicoteinv", n: "Chibi entrée droite", c: "trash", k: "chibi glisse", sel: 1 },
    { a: "v2_tr_chibipop", n: "Chibi pop", c: "trash", k: "chibi apparition", sel: 1 },
    { a: "v2_tr_chibicentre", n: "Chibi arrivée centre", c: "trash", k: "chibi zoom", sel: 1 },
    { a: "v2_tr_chibidiag", n: "Chibi arrivée diagonale", c: "trash", k: "chibi coin", sel: 1 },
    { a: "v2_tr_zoomclean", n: "Zoom média clean", c: "trash", k: "zoom rebond", sel: 1 },
    { a: "v2_tr_fonduzoom", n: "Fondu d'arrivée zoomé", c: "trash", k: "fondu zoom", sel: 1 },
    { a: "v2_tr_petitesecousse", n: "Petite secousse", c: "trash", k: "shake punchline", sel: 1 },
    { a: "v2_tr_glowtexte", n: "Glow texte trash", c: "trash", k: "halo titre", sel: 1 },
    { a: "v2_tr_ombretexte", n: "Ombre texte trash", c: "trash", k: "ombre dure", sel: 1 },
    { a: "v2_tr_fondvert", n: "Fond vert", c: "trash", k: "keylight incrustation", sel: 1 },
    { a: "v2_tr_cadrecentre", n: "Recadrage centré", c: "trash", k: "vertical crop", sel: 1 },
    { a: "v2_tr_cadrebas", n: "Recadrage bas", c: "trash", k: "vertical crop", sel: 1 },
    { a: "v2_tr_coinpin", n: "Coin déformé", c: "trash", k: "corner pin carte", sel: 1 },
    { a: "v2_tr_eau", n: "Image sous l'eau", c: "trash", k: "ondulation wave", sel: 1 },
    { a: "v2_tr_papier", n: "Papier noir", c: "fonds", k: "fond texture sombre" },
    { a: "v2_tr_fondrayures", n: "Fond rayures trash", c: "fonds", k: "fond motif" },
    { a: "v2_tr_fonddents", n: "Fond dents de scie", c: "fonds", k: "fond motif" },
    { a: "v2_tr_fonddollars", n: "Fond dollars", c: "fonds", k: "fond argent motif" },
    { a: "v2_tx_chromatique", n: "Distorsion chromatique", c: "trans", k: "rgb aberration", sel: 1 },
    { a: "v2_tx_flashdist", n: "Distorsion flash", c: "trans", k: "flash deformation" },
    { a: "v2_tx_bruit", n: "Bruit", c: "trans", k: "grain noise" },
    { a: "v2_tx_pellicule", n: "Pellicule", c: "trans", k: "filmstrip bobine" },
    { a: "v2_tx_verre", n: "Verre", c: "trans", k: "glass refraction" },
    { a: "v2_tx_oblique", n: "Oblique", c: "trans", k: "skew biais" },
    { a: "v2_tx_decoupe", n: "Découpe", c: "trans", k: "split bandes" },
    { a: "v2_tx_etirement", n: "Étirement", c: "trans", k: "stretch" },
    { a: "v2_tx_trippy", n: "Trippy", c: "trans", k: "miroir kaleidoscope" },
    { a: "v2_tx_glitchvideo", n: "Glitch vidéo (tes .mov)", c: "trans", k: "glitch assets" },
    { a: "v2_tx_encre", n: "Encre (INK HARD)", c: "trans", k: "ink encre assets" },
    { a: "v2_doc_frise", n: "Frise chronologique", c: "doc", k: "timeline dates" },
    { a: "v2_doc_ordi", n: "Écran d'ordinateur", c: "doc", k: "imac mockup moniteur" },
    { a: "v2_doc_encadre", n: "Capture encadrée N&B", c: "doc", k: "cadre noir et blanc" },
    { a: "v2_doc_tweet", n: "Carte de post", c: "doc", k: "tweet reddit wiki" },
    { a: "v2_doc_citation", n: "Citation plein écran", c: "doc", k: "quote guillemets" },
    { a: "v2_doc_comparaison", n: "Comparaison 1 | 2", c: "doc", k: "split dechire" },
    { a: "v2_doc_silhouette", n: "Silhouette ?", c: "doc", k: "mystere revelation", sel: 1 },
    { a: "v2_doc_commentaire", n: "Commentaire qui se tape", c: "doc", k: "youtube comment" },
    { a: "v2_doc_cartontitre", n: "Carton titre N&B", c: "doc", k: "titre gris" },
    // effets SK (recrees d'apres le projet SK DISCORD PRESET)
    { a: "v2_sk_boom", n: "Boom (punch)", c: "sk", k: "sk discord punch impact entree zoom", sel: 1 },
    { a: "v2_sk_pop", n: "Pop SK", c: "sk", k: "sk discord pop texte emoji", sel: 1 },
    { a: "v2_sk_zoomsmooth", n: "Zoom smooth", c: "sk", k: "sk discord zoom doux", sel: 1 },
    { a: "v2_sk_dezoomsmooth", n: "Dezoom smooth", c: "sk", k: "sk discord dezoom recul", sel: 1 },
    { a: "v2_sk_paliers", n: "Zoom par paliers", c: "sk", k: "sk discord zoom escalier marches", sel: 1 },
    { a: "v2_sk_zoomcontinu", n: "Zoom continu", c: "sk", k: "sk discord pousse lente voix", sel: 1 },
    { a: "v2_sk_dezoomcontinu", n: "Dezoom continu", c: "sk", k: "sk discord recul lent", sel: 1 },
    { a: "v2_sk_secousse", n: "Secousse amortie", c: "sk", k: "sk discord shake tremblement s_shake", sel: 1 },
    { a: "v2_sk_balance", n: "Balancement", c: "sk", k: "sk discord rotation tangage", sel: 1 },
    { a: "v2_sk_flashexpo", n: "Flash d'exposition", c: "sk", k: "sk discord flash lumiere exposition", sel: 1 },
    { a: "v2_sk_floue", n: "Apparition floue", c: "sk", k: "sk discord flou blur entree", sel: 1 },
    { a: "v2_sk_echo", n: "Écho d'impact", c: "sk", k: "sk discord ghost copie impact", sel: 1 },
    { a: "chat", n: "Chat qui défile", c: "stream", k: "twitch messages" },
    { a: "chatsolo", n: "Messages un par un", c: "stream", k: "chat bulle" },
    { a: "v2_recap", n: "Récapitulatif", c: "stream", k: "resume fin", img: "18" },
    { a: "progression", n: "Barre de progression", c: "stream", k: "progress" },
    { a: "epingle", n: "Épingle de lieu", c: "stream", k: "localisation map pin" },
    { a: "v2_trajet_point", n: "Trajet sur une carte", c: "stream", k: "map route voyage point", img: "23" },
    { a: "v2_trajet_fini", n: "Trajet : fini", c: "stream", k: "map route tracer" },
    // v5.9 : catalogue 7 (tes presets perso P24-P53)
    { a: "v2_ap_woggle_pop", n: "Woggle pop", c: "c7app", k: "100 110 avec calque debut etirement images lecture sel tete woggle", sel: 1 },
    { a: "v2_ap_woggle_gring", n: "Woggle gring", c: "c7app", k: "calque debut deg lecture oblique pop sel tete woggle", sel: 1 },
    { a: "v2_ap_woggle_compression", n: "Woggle compression", c: "c7app", k: "calque debut ecrase images lecture puis rebondit sel tete woggle", sel: 1 },
    { a: "v2_ap_woggle_etirement", n: "Woggle étirement", c: "c7app", k: "calque debut etire hauteur lecture puis rebondit sel tete woggle", sel: 1 },
    { a: "v2_ap_woggle_rotate", n: "Woggle rotate", c: "c7app", k: "arrive calque debut deg lecture petit rebond sel tete tournant woggle", sel: 1 },
    { a: "v2_ap_woggle_zoom", n: "Woggle zoom wobble", c: "c7app", k: "100 102 115 calque debut lecture sel tete woggle", sel: 1 },
    { a: "v2_ap_woggle_haut", n: "Woggle haut", c: "c7app", k: "avec calque debut haut lecture rebond sel tete tombe woggle", sel: 1 },
    { a: "v2_ap_woggle_bas", n: "Woggle bas", c: "c7app", k: "avec bas calque debut lecture monte rebond sel tete woggle", sel: 1 },
    { a: "v2_ap_choc", n: "Basic choc", c: "c7app", k: "100 110 basic calque debut images lecture sel tete", sel: 1 },
    { a: "v2_ap_chocopop", n: "Basic chocopop", c: "c7app", k: "100 200 basic calque debut images lecture sel tete", sel: 1 },
    { a: "v2_ap_b_gring", n: "Basic gring", c: "c7app", k: "basic calque debut deg images lecture oscillation sel tete", sel: 1 },
    { a: "v2_ap_b_pop", n: "Basic pop", c: "c7app", k: "100 108 basic calque debut lecture sel tete", sel: 1 },
    { a: "v2_ap_b_rotation", n: "Basic rotation", c: "c7app", k: "180 arrive basic calque debut deg depuis lecture sel tete tournant", sel: 1 },
    { a: "v2_ap_b_stretch", n: "Basic stretch", c: "c7app", k: "160 basic calque debut etire lecture puis revient sel tete", sel: 1 },
    { a: "v2_ap_b_tremble", n: "Basic tremblement", c: "c7app", k: "basic calque debut horizontal images lecture sel tete tremblement", sel: 1 },
    { a: "v2_ap_popin110", n: "Pop in 110", c: "c7app", k: "100 110 calque debut images lecture pop sel tete", sel: 1 },
    { a: "v2_ap_popin0", n: "Pop in 0", c: "c7app", k: "100 calque debut images lecture pop sel tete", sel: 1 },
    { a: "v2_ap_popin80", n: "Pop in 80", c: "c7app", k: "100 calque debut images lecture pop sel tete", sel: 1 },
    { a: "v2_ap_popout10", n: "Pop out 10", c: "c7app", k: "100 calque debut fondu images lecture out pop sel sortie tete", sel: 1 },
    { a: "v2_ap_popout80", n: "Pop out 80", c: "c7app", k: "100 calque debut fondu images lecture out pop sel sortie tete", sel: 1 },
    { a: "v2_ap_squish_h", n: "Squish Hauteur", c: "c7app", k: "100 110 115 150 184 calque debut images lecture sel squish tahaa tete", sel: 1 },
    { a: "v2_ap_squish_hr", n: "Squish Hauteur rapide", c: "c7app", k: "calque chose debut images lecture meme sel squish tete", sel: 1 },
    { a: "v2_ap_squish_l", n: "Squish Largeur", c: "c7app", k: "calque debut images largeur lecture sel squish tete version", sel: 1 },
    { a: "v2_ap_squish_lr", n: "Squish Largeur rapide", c: "c7app", k: "calque debut images largeur lecture sel squish tete version", sel: 1 },
    { a: "v2_ap_arrivee", n: "Squish Arrivée", c: "c7app", k: "100 ancre bas calque debut depuis hauteur images lecture mise pousse sel squish tete", sel: 1 },
    { a: "v2_ap_rot_g_lent", n: "Rotation G lent", c: "c7app", k: "106 160 balancement boucle calque cycle debut deg images lecture lent normal par rapide rotation sel tete", sel: 1 },
    { a: "v2_ap_rot_g", n: "Rotation Gauche", c: "c7app", k: "106 160 balancement boucle calque cycle debut deg images lecture lent normal par rapide rotation sel tete", sel: 1 },
    { a: "v2_ap_rot_g_rapide", n: "Rotation G rapide", c: "c7app", k: "106 160 balancement boucle calque cycle debut deg images lecture lent normal par rapide rotation sel tete", sel: 1 },
    { a: "v2_ap_rot_d_lent", n: "Rotation D lent", c: "c7app", k: "106 160 balancement boucle calque cycle debut deg images lecture lent normal par rapide rotation sel tete", sel: 1 },
    { a: "v2_ap_rot_d", n: "Rotation Droite", c: "c7app", k: "106 160 balancement boucle calque cycle debut deg images lecture lent normal par rapide rotation sel tete", sel: 1 },
    { a: "v2_ap_rot_d_rapide", n: "Rotation D rapide", c: "c7app", k: "106 160 balancement boucle calque cycle debut deg images lecture lent normal par rapide rotation sel tete", sel: 1 },
    { a: "v2_ap_sl_in_b", n: "Slide in Bas", c: "c7app", k: "arrivee bord calque debut depuis entre finzar flou freinee images lecture mouvement sel slide tete", sel: 1 },
    { a: "v2_ap_sl_in_h", n: "Slide in Haut", c: "c7app", k: "arrivee bord calque debut depuis entre finzar flou freinee images lecture mouvement sel slide tete", sel: 1 },
    { a: "v2_ap_sl_in_g", n: "Slide in Gauche", c: "c7app", k: "arrivee bord calque debut depuis entre finzar flou freinee images lecture mouvement sel slide tete", sel: 1 },
    { a: "v2_ap_sl_in_d", n: "Slide in Droite", c: "c7app", k: "arrivee bord calque debut depuis entre finzar flou freinee images lecture mouvement sel slide tete", sel: 1 },
    { a: "v2_ap_sl_in_z", n: "Slide in Zoom", c: "c7app", k: "arrivee bord calque debut depuis entre finzar flou freinee images lecture mouvement sel slide tete", sel: 1 },
    { a: "v2_ap_sl_out_b", n: "Slide out Bas", c: "c7app", k: "bord calque debut depart finzar freine images lecture out par sel slide sort tete", sel: 1 },
    { a: "v2_ap_sl_out_h", n: "Slide out Haut", c: "c7app", k: "bord calque debut depart finzar freine images lecture out par sel slide sort tete", sel: 1 },
    { a: "v2_ap_sl_out_g", n: "Slide out Gauche", c: "c7app", k: "bord calque debut depart finzar freine images lecture out par sel slide sort tete", sel: 1 },
    { a: "v2_ap_sl_out_d", n: "Slide out Droite", c: "c7app", k: "bord calque debut depart finzar freine images lecture out par sel slide sort tete", sel: 1 },
    { a: "v2_ap_sl_out_z", n: "Slide out Zoom", c: "c7app", k: "bord calque debut depart finzar freine images lecture out par sel slide sort tete", sel: 1 },
    { a: "v2_ap_io_in_d", n: "In droite", c: "c7app", k: "calque debut fondu images kdo largeur lecture out sel tete", sel: 1 },
    { a: "v2_ap_io_in_g", n: "In gauche", c: "c7app", k: "calque debut fondu images kdo largeur lecture out sel tete", sel: 1 },
    { a: "v2_ap_io_in_h", n: "In haut", c: "c7app", k: "calque debut fondu images kdo largeur lecture out sel tete", sel: 1 },
    { a: "v2_ap_io_out_d", n: "Out droite", c: "c7app", k: "calque debut fondu images kdo largeur lecture out sel tete", sel: 1 },
    { a: "v2_ap_io_out_g", n: "Out gauche", c: "c7app", k: "calque debut fondu images kdo largeur lecture out sel tete", sel: 1 },
    { a: "v2_ap_io_out_h", n: "Out haut", c: "c7app", k: "calque debut fondu images kdo largeur lecture out sel tete", sel: 1 },
    { a: "v2_ap_d3_in_g", n: "3D In G", c: "c7app", k: "bascule calque debut deg images lecture passe sel tete", sel: 1 },
    { a: "v2_ap_d3_in_d", n: "3D In D", c: "c7app", k: "bascule calque debut deg images lecture passe sel tete", sel: 1 },
    { a: "v2_ap_d3_in_h", n: "3D In H", c: "c7app", k: "bascule calque debut deg images lecture passe sel tete", sel: 1 },
    { a: "v2_ap_d3_in_b", n: "3D In B", c: "c7app", k: "bascule calque debut deg images lecture passe sel tete", sel: 1 },
    { a: "v2_ap_d3_out_g", n: "3D Out G", c: "c7app", k: "bascule calque debut deg images lecture passe sel tete", sel: 1 },
    { a: "v2_ap_d3_out_d", n: "3D Out D", c: "c7app", k: "bascule calque debut deg images lecture passe sel tete", sel: 1 },
    { a: "v2_ap_d3_out_h", n: "3D Out H", c: "c7app", k: "bascule calque debut deg images lecture passe sel tete", sel: 1 },
    { a: "v2_ap_d3_out_b", n: "3D Out B", c: "c7app", k: "bascule calque debut deg images lecture passe sel tete", sel: 1 },
    { a: "v2_ap_deb_dezoom", n: "Début Dezoom", c: "c7app", k: "100 115 calque debut images lecture mmva sel tete", sel: 1 },
    { a: "v2_ap_deb_dezoomshake", n: "Début Dezoom shake", c: "c7app", k: "calque debut dezoom lecture mmva petite rotation secousse sel tete", sel: 1 },
    { a: "v2_ap_deb_zoomshake", n: "Début Zoom 110 shake", c: "c7app", k: "100 110 calque debut images lecture mmva secousse sel tete", sel: 1 },
    { a: "v2_ap_deb_goofy", n: "Début Zoom goofy", c: "c7app", k: "120 130 calque debut lecture mmva qui sel tangue tete", sel: 1 },
    { a: "v2_ap_deb_rotation", n: "Début Zoom rotation", c: "c7app", k: "100 130 calque debut deg lecture mmva sel tete", sel: 1 },
    { a: "v2_ap_mm_etire", n: "Étiré goofy", c: "c7app", k: "100 200 calque debut divers images largeur lecture lineaire mmva sel tete", sel: 1 },
    { a: "v2_ap_mm_fadeup", n: "Fade up", c: "c7app", k: "calque debut divers fondu images lecture mmva monte sel tete", sel: 1 },
    { a: "v2_ap_mm_rebond", n: "Rebond", c: "c7app", k: "calque debut divers fois images lecture mmva rebondit sel tete tombe", sel: 1 },
    { a: "v2_ap_mm_tourniquet", n: "Tourniquet 3D", c: "c7app", k: "calque complet debut divers images lecture mmva sel tete tour", sel: 1 },
    { a: "v2_ap_right", n: "Right", c: "c7app", k: "calque clignote debut flash fois images lecture petit pop qui right sel tete vert wrong", sel: 1 },
    { a: "v2_ap_wrong", n: "Wrong", c: "c7app", k: "calque clignote debut flash fois images lecture qui right rouge secousse sel tete wrong", sel: 1 },
    { a: "v2_se_secousse", n: "Secousse caméra…", c: "c7sec", k: "angle calque calques duree effets fenetre fenetres forces grand impacts intensite les normal ouvre seisme sel sur tele types une vehicule zoom" },
    { a: "v2_se_finzar", n: "Coin Finzar…", c: "c7sec", k: "110 150 dans effets fenetre fenetres finzar flash force les meme rotation shakes slides standard tous une video wobble zoom" },
    { a: "v2_se_shakeblur", n: "Shake blur", c: "c7sec", k: "100 103 calque debut directionnel exposition flash flou images lecture sel shake tete zoom", sel: 1 },
    { a: "v2_se_zone", n: "Zoom sur zone", c: "c7sec", k: "160 autour calque compo dans debut deplace duree fait lecture point sel shake sur tete zone zoom", sel: 1 },
    { a: "v2_se_swish1", n: "Swish 01", c: "c7sec", k: "allers calque debut images lecture position rapides retours sel swish tete", sel: 1 },
    { a: "v2_se_swish2", n: "Swish 02", c: "c7sec", k: "allers calque debut images lecture position rapides retours sel swish tete", sel: 1 },
    { a: "v2_se_swish3", n: "Swish 03", c: "c7sec", k: "allers calque debut images lecture position rapides retours sel swish tete", sel: 1 },
    { a: "v2_se_swish4", n: "Swish 04", c: "c7sec", k: "allers calque debut images lecture position rapides retours sel swish tete", sel: 1 },
    { a: "v2_se_swish5", n: "Swish 05", c: "c7sec", k: "allers calque debut images lecture position rapides retours sel swish tete", sel: 1 },
    { a: "v2_te_st_compression", n: "Sous-titres Compression", c: "c7txt", k: "calque ecrase etire images mmva puis rien sel sinon sous texte titres", sel: 1 },
    { a: "v2_te_st_pop", n: "Sous-titres Pop", c: "c7txt", k: "100 110 calque images mmva rien sel sinon sous texte titres", sel: 1 },
    { a: "v2_te_st_pop2", n: "Sous-titres Pop 2", c: "c7txt", k: "100 115 calque mmva rien sel sinon sous texte titres", sel: 1 },
    { a: "v2_te_st_rotate", n: "Sous-titres Rotate", c: "c7txt", k: "calque deg mmva oblique rien sel sinon sous texte titres", sel: 1 },
    { a: "v2_te_st_slide", n: "Sous-titres Slide", c: "c7txt", k: "calque fondu glisse mmva rien sel sinon sous texte titres", sel: 1 },
    { a: "v2_te_st_stretch", n: "Sous-titres Stretch", c: "c7txt", k: "100 150 calque largeur mmva rien sel sinon sous texte titres", sel: 1 },
    { a: "v2_te_shake_doux", n: "Shake texte Doux", c: "c7txt", k: "doucement duree force reglage sel shake sur texte toute tremble", sel: 1 },
    { a: "v2_te_shake_heavy", n: "Shake texte Heavy", c: "c7txt", k: "duree force forte reglage rotation secousse sel shake sur texte toute", sel: 1 },
    { a: "v2_te_shake_pulse", n: "Shake texte Pulsation", c: "c7txt", k: "duree fois force par pulse reglage seconde sel shake sur texte toute", sel: 1 },
    { a: "v2_te_shake_epi", n: "Shake texte Épileptique", c: "c7txt", k: "clignote duree force luminosite qui reglage saccades sel shake sur texte toute", sel: 1 },
    { a: "v2_te_shake_rot", n: "Shake texte Rotation", c: "c7txt", k: "deg duree force oscille reglage sel shake sur texte toute", sel: 1 },
    { a: "v2_te_shake_zoom", n: "Shake texte Zoom", c: "c7txt", k: "duree force reglage saccade sel shake sur texte toute zoom", sel: 1 },
    { a: "v2_te_loann", n: "Pop Loann", c: "c7txt", k: "avec les lettres par poppent rebond sel texte une", sel: 1 },
    { a: "v2_te_digits", n: "Chiffres qui défilent", c: "c7txt", k: "chaque chiffre chiffres defilement droite duree fige gauche hasard puis reglage sel sur texte tourne", sel: 1 },
    { a: "v2_te_countdown", n: "Compte à rebours…", c: "c7txt", k: "centiemes chiffres duree fenetre fin format ouvre passe qui une" },
    { a: "v2_tf_auto_d", n: "Auto Droite", c: "c7tr", k: "auto champ coupe droite duree glisse lecture pinguins sur tete transition vers" },
    { a: "v2_tf_auto_d_rapide", n: "Auto Droite rapide", c: "c7tr", k: "auto champ coupe court droite duree glisse lecture pinguins plus sur tete transition vers" },
    { a: "v2_tf_auto_zoom", n: "Auto Zoom", c: "c7tr", k: "auto avant champ coupe duree lecture pinguins sur tete transition travers zoom" },
    { a: "v2_tf_auto_loupe", n: "Auto Loupe", c: "c7tr", k: "auto champ coupe duree effet lecture loupe pinguins renflement sur tete transition zoom" },
    { a: "v2_tf_auto_pelld", n: "Auto Pellicule droite", c: "c7tr", k: "auto bobine champ comme coupe defile duree horizontalement lecture pinguins sur tete transition une" },
    { a: "v2_tf_auto_pellh", n: "Auto Pellicule haut", c: "c7tr", k: "auto champ coupe defile duree haut lecture pinguins sur tete transition vers" },
    { a: "v2_tf_slide_g", n: "Smooth slide G", c: "c7tr", k: "champ coupe directions duree flou image lecture miroir mouvement slide smooth sur tete transition" },
    { a: "v2_tf_slide_d", n: "Smooth slide D", c: "c7tr", k: "champ coupe directions duree flou image lecture miroir mouvement slide smooth sur tete transition" },
    { a: "v2_tf_slide_h", n: "Smooth slide H", c: "c7tr", k: "champ coupe directions duree flou image lecture miroir mouvement slide smooth sur tete transition" },
    { a: "v2_tf_slide_b", n: "Smooth slide B", c: "c7tr", k: "champ coupe directions duree flou image lecture miroir mouvement slide smooth sur tete transition" },
    { a: "v2_tf_slide_hg", n: "Smooth slide HG", c: "c7tr", k: "champ coupe directions duree flou image lecture miroir mouvement slide smooth sur tete transition" },
    { a: "v2_tf_slide_hd", n: "Smooth slide HD", c: "c7tr", k: "champ coupe directions duree flou image lecture miroir mouvement slide smooth sur tete transition" },
    { a: "v2_tf_slide_bg", n: "Smooth slide BG", c: "c7tr", k: "champ coupe directions duree flou image lecture miroir mouvement slide smooth sur tete transition" },
    { a: "v2_tf_slide_bd", n: "Smooth slide BD", c: "c7tr", k: "champ coupe directions duree flou image lecture miroir mouvement slide smooth sur tete transition" },
    { a: "v2_tf_spin_g", n: "Spin G", c: "c7tr", k: "champ coupe duree finzar kdo lecture smooth spin sur tete transition zoom" },
    { a: "v2_tf_spin_d", n: "Spin D", c: "c7tr", k: "champ coupe duree finzar kdo lecture smooth spin sur tete transition zoom" },
    { a: "v2_tf_zoom_in", n: "Zoom in", c: "c7tr", k: "champ coupe duree finzar kdo lecture smooth spin sur tete transition zoom" },
    { a: "v2_tf_zoom_out", n: "Zoom out", c: "c7tr", k: "champ coupe duree finzar kdo lecture smooth spin sur tete transition zoom" },
    { a: "v2_tf_whip_g", n: "Whip G", c: "c7tr", k: "360 champ coupe deg duree flou lecture rapide slide sur tete transition tres whip" },
    { a: "v2_tf_whip_d", n: "Whip D", c: "c7tr", k: "360 champ coupe deg duree flou lecture rapide slide sur tete transition tres whip" },
    { a: "v2_tf_whip_h", n: "Whip H", c: "c7tr", k: "360 champ coupe deg duree flou lecture rapide slide sur tete transition tres whip" },
    { a: "v2_tf_whip_b", n: "Whip B", c: "c7tr", k: "360 champ coupe deg duree flou lecture rapide slide sur tete transition tres whip" },
    { a: "v2_tf_wipe1", n: "Wipe lines 01", c: "c7tr", k: "accent balayage blanc ecran effacent lines plein puis qui tracent traits wipe" },
    { a: "v2_tf_wipe2", n: "Wipe lines 02", c: "c7tr", k: "accent balayage blanc ecran effacent lines plein puis qui tracent traits wipe" },
    { a: "v2_tf_wipe3", n: "Wipe lines 03", c: "c7tr", k: "accent balayage blanc ecran effacent lines plein puis qui tracent traits wipe" },
    { a: "v2_tf_wipe4", n: "Wipe lines 04", c: "c7tr", k: "accent balayage blanc ecran effacent lines plein puis qui tracent traits wipe" },
    { a: "v2_tf_wipe5", n: "Wipe lines 05", c: "c7tr", k: "accent balayage blanc ecran effacent lines plein puis qui tracent traits wipe" },
    { a: "v2_tf_cadre_basflou", n: "Cadres 90 % Bas flou", c: "c7tr", k: "cadres flou fond format haut media plus sel shorts video", sel: 1 },
    { a: "v2_tf_cadre_haut169", n: "Cadres 90 % Haut 16:9", c: "c7tr", k: "arrondis cadres coins flou fond format haut media sel shorts video", sel: 1 },
    { a: "v2_tf_cadre_haut43", n: "Cadres 90 % Haut 4:3", c: "c7tr", k: "cadres flou fond format haut media recadre sel shorts video", sel: 1 },
    { a: "v2_vi_good1", n: "Good 01", c: "c7vis", k: "animee badge bord calque ecran good position rond sel seul signe style tampon validation" },
    { a: "v2_vi_good2", n: "Good 02", c: "c7vis", k: "animee badge bord calque ecran good position rond sel seul signe style tampon validation" },
    { a: "v2_vi_good3", n: "Good 03", c: "c7vis", k: "animee badge bord calque ecran good position rond sel seul signe style tampon validation" },
    { a: "v2_vi_good4", n: "Good 04", c: "c7vis", k: "animee badge bord calque ecran good position rond sel seul signe style tampon validation" },
    { a: "v2_vi_good5", n: "Good 05", c: "c7vis", k: "animee badge bord calque ecran good position rond sel seul signe style tampon validation" },
    { a: "v2_vi_bad1", n: "Bad 01", c: "c7vis", k: "animee bad badge bord ecran erreur rond seul signe style tampon" },
    { a: "v2_vi_bad2", n: "Bad 02", c: "c7vis", k: "animee bad badge bord ecran erreur rond seul signe style tampon" },
    { a: "v2_vi_bad3", n: "Bad 03", c: "c7vis", k: "animee bad badge bord ecran erreur rond seul signe style tampon" },
    { a: "v2_vi_bad4", n: "Bad 04", c: "c7vis", k: "animee bad badge bord ecran erreur rond seul signe style tampon" },
    { a: "v2_vi_bad5", n: "Bad 05", c: "c7vis", k: "animee bad badge bord ecran erreur rond seul signe style tampon" },
    { a: "v2_vi_cta", n: "Carte CTA…", c: "c7vis", k: "abonnes bouton clique cloche cta curseur fenetre nom ouvre photo qui texte une" },
    { a: "v2_vi_rainbow", n: "Rainbow", c: "c7vis", k: "calque couleurs effets finzar qui sel tournent video", sel: 1 },
    { a: "v2_vi_cadre", n: "Cadre blanc", c: "c7vis", k: "blanc calque contour effets finzar qui sel suit video", sel: 1 },
    { a: "v2_vi_rond", n: "Recadrage rond", c: "c7vis", k: "calque decoupe effets finzar ronde sel video", sel: 1 },
    { a: "v2_vi_pixel", n: "Pixélisé", c: "c7vis", k: "calque effets finzar mosaique sel video", sel: 1 },
    { a: "v2_vi_deform", n: "Déformation", c: "c7vis", k: "animee calque effets finzar ondulation sel video", sel: 1 },
    { a: "v2_vi_rouge", n: "Effet rouge", c: "c7vis", k: "calque contrastee rouge sel teinte visuels", sel: 1 },
    { a: "v2_vi_lumiere", n: "Lumière 100", c: "c7vis", k: "100 calque images luminosite sel visuels", sel: 1 },
    { a: "v2_vi_ombre", n: "Ombre d'affichage", c: "c7vis", k: "calque douce grande ombre portee sel visuels", sel: 1 },
    { a: "v2_vi_omori", n: "Turbulence Omori", c: "c7vis", k: "calque image ondule par qui saccades sel visuels", sel: 1 },
    { a: "v2_vi_shine", n: "Shine", c: "c7vis", k: "calque passe qui reflet sel visuels", sel: 1 },
    { a: "v2_te_ch_flicker", n: "Flicker texte", c: "c7txt", k: "creators home clignote contour aleatoire", sel: 1 },
    { a: "v2_te_ch_counter", n: "Compteur 0 → N", c: "c7txt", k: "creators home nombre chiffres compte", sel: 1 },
    { a: "v2_te_ch_rise", n: "Texte qui monte (cadre)", c: "c7txt", k: "creators home apparition masque", sel: 1 },
    { a: "v2_te_ch_slide", n: "Texte glissé", c: "c7txt", k: "creators home lettres glissement", sel: 1 },
    { a: "v2_te_ch_highlight", n: "Surligneur", c: "c7txt", k: "creators home surligner jaune", sel: 1 },
    { a: "v2_vi_ch_echo", n: "Fantôme (écho)", c: "c7vis", k: "creators home echo trainee", sel: 1 },
    { a: "v2_vi_ch_focus", n: "Mettre en valeur", c: "c7vis", k: "creators home focus assombrir vignette", sel: 1 },
    // v6.3 : catalogue 8 (Numiss)
    { a: "v2_n8_intro", n: "Intro écran noir + flash", c: "numiss", k: "numiss intro noir flash ouverture", img: "n01" },
    { a: "v2_n8_recherche", n: "Barre de recherche", c: "numiss", k: "numiss search google tape", img: "n02" },
    { a: "v2_n8_neon", n: "Titre néon + chargement", c: "numiss", k: "numiss neon showreel chargement 3d", img: "n04" },
    { a: "v2_n8_braises", n: "Braises", c: "numiss", k: "numiss feu embers particules", img: "n06" },
    { a: "v2_n8_karaoke", n: "Ambiance karaoke", c: "numiss", k: "numiss chaud orange bar karaoke flare", img: "n45" },
    { a: "v2_n8_nom", n: "Révélation de nom", c: "numiss", k: "numiss nom rayons paillettes presentation", img: "n07" },
    { a: "v2_n8_nb", n: "Image N&B + fond blanc", c: "numiss", k: "numiss noir blanc pensee", img: "n08" },
    { a: "v2_n8_triple", n: "Triple écran incliné", c: "numiss", k: "numiss split 3 ecrans lignes", img: "n10" },
    { a: "v2_n8_jour", n: "Jour", c: "numiss", k: "numiss jour fond ciel", img: "n11" },
    { a: "v2_n8_nuit", n: "Nuit", c: "numiss", k: "numiss nuit fond ciel", img: "n11" },
    { a: "v2_n8_journuit", n: "Passage jour -> nuit", c: "numiss", k: "numiss transition jour nuit", img: "n11" },
    { a: "v2_n8_sticker", n: "Sticker papier découpé", c: "numiss", k: "numiss decoupe papier contour", img: "n12", sel: 1 },
    { a: "v2_n8_onde", n: "Onde audio + citation", c: "numiss", k: "numiss audio waveform citation", img: "n13" },
    { a: "v2_n8_flash", n: "Flash chaud", c: "numiss", k: "numiss flash transition chaud", img: "n14" },
    { a: "v2_n8_yeux", n: "Yeux rouges", c: "numiss", k: "numiss yeux rouges deep glow demon", img: "n16", sel: 1 },
    { a: "v2_n8_projecteurs", n: "Projecteurs", c: "numiss", k: "numiss spot lumiere scene", img: "n17" },
    { a: "v2_n8_choisis", n: "Choose your opponent", c: "numiss", k: "numiss choix boutons curseur wii", img: "n20" },
    { a: "v2_n8_fenetre", n: "Fenêtre de jeu", c: "numiss", k: "numiss cadre gameplay fenetre", img: "n22" },
    { a: "v2_n8_fiche", n: "Fiche perso", c: "numiss", k: "numiss smash fiche personnage", img: "n23" },
    { a: "v2_n8_miniatures", n: "Mur de miniatures", c: "numiss", k: "numiss youtube miniatures grille", img: "n25" },
    { a: "v2_n8_faceaface", n: "Face-à-face eclair", c: "numiss", k: "numiss duel split diagonale", img: "n26" },
    { a: "v2_n8_logo", n: "Logo qui tombe", c: "numiss", k: "numiss logo chute rebond", img: "n32", sel: 1 },
    { a: "v2_n8_carte", n: "Carte du monde", c: "numiss", k: "numiss map monde pays zoom", img: "n34" },
    { a: "v2_n8_spirale", n: "Fond spirale", c: "numiss", k: "numiss hypnose spirale fond", img: "n35" },
    { a: "v2_n8_carrousel", n: "Carrousel Select game", c: "numiss", k: "numiss famicom select menu jeux", img: "n36" },
    { a: "v2_n8_victoire", n: "VICTORY", c: "numiss", k: "numiss victoire points or", img: "n37" },
    { a: "v2_n8_info", n: "Bandeau info TV", c: "numiss", k: "numiss bfm info direct alerte", img: "n39" },
    { a: "v2_n8_pub", n: "Fausse pub", c: "numiss", k: "numiss publicite etoile pop", img: "n41" },
    { a: "v2_n8_fin", n: "Carte de fin logo", c: "numiss", k: "numiss outro fin logo monteur", img: "n43" },
    { a: "v2_n8_bandeau", n: "Bandeau nom (Kelyan)", c: "numiss", k: "numiss lower third nom delfuego", img: "n44" },
    { a: "v2_n8_chibi", n: "Chibi sur le gameplay", c: "numiss", k: "numiss chibi coin gameplay", img: "n46" },
    { a: "v2_n8_expressions", n: "Bibliothèque d'expressions", c: "numiss", k: "numiss visages expressions chibi", img: "n49" },
    { a: "v2_n8_lance", n: "Objet lancé", c: "numiss", k: "numiss couteau objet jete", img: "n50", sel: 1 },
    { a: "v2_n8_panneau", n: "Panneau qui prend vie", c: "numiss", k: "numiss fire exit sortie secours", img: "n53" },
    { a: "v2_n8_titrechiffre", n: "Gros titre chiffré", c: "numiss", k: "numiss titre chiffre invocations", img: "n54" },
    { a: "v2_n8_lettres", n: "Titre lettre par lettre", c: "numiss", k: "numiss lettres pop titre", img: "n56" },
    { a: "v2_n8_gacha", n: "Carte gacha", c: "numiss", k: "numiss gacha genshin carte etoiles", img: "n57" },
    { a: "v2_n8_japonais", n: "Sous-titre simple", c: "numiss", k: "numiss sous-titre japonais rouge texte", img: "n61" },
    { a: "v2_n8_neonschema", n: "Schéma néon + fleches", c: "numiss", k: "numiss neon fleches schema", img: "n63" },
    { a: "v2_n8_glitch", n: "Titre glitch", c: "numiss", k: "numiss glitch planning tv", img: "n65" },
    // v6.4 : briques
    { a: "v2_b_noir", n: "Écran noir", c: "briques", k: "brique noir intro intro noir + flash" },
    { a: "v2_b_flash", n: "Flash blanc", c: "briques", k: "brique flash blanc transition intro noir + flash" },
    { a: "v2_b_tape", n: "Texte qui se tape", c: "briques", k: "brique machine a ecrire typing barre de recherche", sel: 1 },
    { a: "v2_b_curseur", n: "Curseur qui clique", c: "briques", k: "brique souris clic barre de recherche" },
    { a: "v2_b_bascule", n: "Sortie qui bascule (3D)", c: "briques", k: "brique sortie 3d barre de recherche", sel: 1 },
    { a: "v2_b_neon", n: "Contour néon", c: "briques", k: "brique neon contour lueur titre neon + chargement", sel: 1 },
    { a: "v2_b_clignote", n: "Clignotement néon", c: "briques", k: "brique clignote neon titre neon + chargement", sel: 1 },
    { a: "v2_b_chargement", n: "Barre de chargement", c: "briques", k: "brique loading progression titre neon + chargement" },
    { a: "v2_b_entree3d", n: "Entrée 3D inclinée", c: "briques", k: "brique 3d entree rotation titre neon + chargement", sel: 1 },
    { a: "v2_b_claque", n: "Zoom qui claque", c: "briques", k: "brique zoom impact titre qui claque", sel: 1 },
    { a: "v2_b_flouradial", n: "Flou radial qui retombe", c: "briques", k: "brique flou radial zoom titre qui claque", sel: 1 },
    { a: "v2_b_volet", n: "Volet blanc", c: "briques", k: "brique transition volet blanc titre qui claque" },
    { a: "v2_b_chaud", n: "Étalonnage chaud", c: "briques", k: "brique chaud orange etalonnage ambiance karaoke" },
    { a: "v2_b_flare", n: "Reflet de lumière", c: "briques", k: "brique lens flare lumiere ambiance karaoke" },
    { a: "v2_b_vignette", n: "Vignette", c: "briques", k: "brique vignette bords ambiance karaoke" },
    { a: "v2_b_zoomlent", n: "Zoom lent", c: "briques", k: "brique zoom lent ambiance karaoke" },
    { a: "v2_b_rayons", n: "Rayons dorés", c: "briques", k: "brique rayons sunburst revelation de nom / victory" },
    { a: "v2_b_paillettes", n: "Paillettes", c: "briques", k: "brique paillettes etincelles revelation de nom / victory" },
    { a: "v2_b_nb", n: "Noir et blanc", c: "briques", k: "brique noir blanc image n&b + fond blanc", sel: 1 },
    { a: "v2_b_fondpop", n: "Fond blanc qui pop", c: "briques", k: "brique fond carte pop image n&b + fond blanc", sel: 1 },
    { a: "v2_b_contour", n: "Contour blanc (sticker)", c: "briques", k: "brique contour sticker sticker / fiche perso", sel: 1 },
    { a: "v2_b_saccade", n: "Image saccadée", c: "briques", k: "brique saccade 8 ips sticker papier decoupe", sel: 1 },
    { a: "v2_b_onde", n: "Onde audio", c: "briques", k: "brique audio waveform onde audio + citation" },
    { a: "v2_b_assombrir", n: "Assombrir", c: "briques", k: "brique sombre ombre yeux rouges", sel: 1 },
    { a: "v2_b_yeux", n: "Yeux lumineux", c: "briques", k: "brique yeux rouges glow yeux rouges", sel: 1 },
    { a: "v2_b_lettres", n: "Lettres qui tombent", c: "briques", k: "brique lettres titre fiche perso", sel: 1 },
    { a: "v2_b_ligne", n: "Ligne qui se trace", c: "briques", k: "brique ligne trait fiche perso" },
    { a: "v2_b_eclair", n: "Trait électrique", c: "briques", k: "brique eclair diagonale face-a-face eclair" },
    { a: "v2_b_bulle", n: "Bulle \"...\"", c: "briques", k: "brique bulle points discussion split zigzag + bulles" },
    { a: "v2_b_traitlum", n: "Trait de lumière", c: "briques", k: "brique light streak carte de fin logo" },
    { a: "v2_b_etoiles", n: "Étoiles qui poppent", c: "briques", k: "brique etoiles rang carte gacha" },
    { a: "v2_b_hachures", n: "Hachures qui balaient", c: "briques", k: "brique hachures bandeau bandeau nom (kelyan)" },
    { a: "v2_m9_trombi", n: "Trombinoscope dessiné", c: "motion", k: "membres avatars pseudo grille dessin boiling equipe", img: "m02" },
    { a: "v2_m9_capture", n: "Capture qui pop", c: "motion", k: "screenshot image pop note parentheses", img: "m09" },
    { a: "v2_m9_flash", n: "Image flash sur noir", c: "motion", k: "image insert fond noir meme anime", img: "m11" },
    { a: "v2_m9_tag", n: "Étiquette nom (Persona)", c: "motion", k: "nom pseudo role bandeau persona cartouche presentation", img: "m25" },
    { a: "v2_m9_sms", n: "Conversation SMS", c: "motion", k: "message bulles imessage texto discussion", img: "m45" },
    { a: "v2_m9_nb", n: "Passage N&B dramatique", c: "motion", k: "noir et blanc reaction choc drama", img: "m50" },
    { a: "v2_m9_mire", n: "Mire TV (coupure)", c: "motion", k: "barres couleur glitch tv coupure", img: "m51" },
    { a: "v2_m9_anecdote", n: "Carton ANECDOTE", c: "motion", k: "carton titre anecdote photos emoji", img: "m53" },
    { a: "v2_m9_cadre", n: "Plan réduit + légende", c: "motion", k: "cadre reduit legende interrogation ironie", img: "m56", sel: 1 },
    { a: "v2_m9_insta", n: "Écran de fin profil", c: "motion", k: "instagram profil abonne fin outro reseaux", img: "m57" }
  ];

  // v6.9 : bibliotheque rangee par usage (et non plus par origine) ; l'origine reste trouvable dans la recherche
  (function () {
    var MAP = {"chapitre":"titres","titre":"titres","titreligne":"titres","titre3d":"titres","v2_motpause":"titres","v2_titrederriere":"titres","v2_spoil":"titres","v2_fin":"titres","v2_n8_neon":"titres","_x_v2_n8_claque":"titres","v2_n8_nom":"titres","v2_n8_logo":"titres","v2_n8_fin":"titres","v2_n8_bandeau":"titres","v2_n8_titrechiffre":"titres","v2_n8_glitch":"titres","v2_m9_tag":"titres","v2_m9_anecdote":"titres","v2_doc_cartontitre":"titres","v2_b_hachures":"titres","soustitres":"textes","srt":"textes","v2_craie":"textes","v2_te_st_compression":"textes","v2_te_st_pop":"textes","v2_te_st_pop2":"textes","v2_te_st_rotate":"textes","v2_te_st_slide":"textes","v2_te_st_stretch":"textes","v2_te_shake_doux":"textes","v2_te_shake_heavy":"textes","v2_te_shake_pulse":"textes","v2_te_shake_epi":"textes","v2_te_shake_rot":"textes","v2_te_shake_zoom":"textes","v2_te_loann":"textes","v2_te_digits":"textes","v2_te_countdown":"textes","v2_te_ch_flicker":"textes","v2_te_ch_counter":"textes","v2_te_ch_rise":"textes","v2_te_ch_slide":"textes","v2_te_ch_highlight":"textes","v2_tr_glowtexte":"textes","v2_tr_ombretexte":"textes","v2_n8_japonais":"textes","v2_n8_lettres":"textes","v2_b_tape":"textes","v2_b_lettres":"textes","v2_doc_commentaire":"textes","filigrane":"textes","pop":"anim","glisse":"anim","flotte":"anim","v2_tr_fonduzoom":"anim","v2_tr_zoomclean":"anim","v2_b_entree3d":"anim","v2_b_bascule":"anim","v2_sk_pop":"anim","v2_sk_floue":"anim","v2_sk_balance":"anim","v2_b_saccade":"anim","secousse":"camera","punch":"camera","kenburns":"camera","v2_sk_boom":"camera","v2_sk_zoomsmooth":"camera","v2_sk_dezoomsmooth":"camera","v2_sk_paliers":"camera","v2_sk_zoomcontinu":"camera","v2_sk_dezoomcontinu":"camera","v2_sk_secousse":"camera","v2_sk_echo":"camera","v2_sk_flashexpo":"camera","v2_se_secousse":"camera","v2_se_finzar":"camera","v2_se_shakeblur":"camera","v2_se_zone":"camera","v2_se_swish1":"camera","v2_se_swish2":"camera","v2_se_swish3":"camera","v2_se_swish4":"camera","v2_se_swish5":"camera","v2_tr_zoomcote":"camera","v2_tr_zoomcoteinv":"camera","v2_tr_zoomfond":"camera","v2_tr_petitesecousse":"camera","v2_b_claque":"camera","v2_b_zoomlent":"camera","whip":"trans","volet":"trans","flash":"trans","glitch":"trans","pixel":"trans","zoomradial":"trans","tourbillon":"trans","v2_carres":"trans","v2_n8_intro":"trans","v2_n8_flash":"trans","v2_b_noir":"trans","v2_b_flash":"trans","v2_b_volet":"trans","v2_b_flouradial":"trans","v2_m9_mire":"trans","look":"looks","neon":"looks","reflet":"looks","rvb":"looks","v2_eclat":"looks","projecteur":"looks","v2_vi_rainbow":"looks","v2_vi_pixel":"looks","v2_vi_deform":"looks","v2_vi_rouge":"looks","v2_vi_lumiere":"looks","v2_vi_ombre":"looks","v2_vi_omori":"looks","v2_vi_shine":"looks","v2_vi_ch_echo":"looks","v2_vi_ch_focus":"looks","v2_n8_karaoke":"looks","v2_n8_braises":"looks","v2_n8_projecteurs":"looks","v2_n8_nb":"looks","v2_b_chaud":"looks","v2_b_flare":"looks","v2_b_vignette":"looks","v2_b_nb":"looks","v2_b_assombrir":"looks","v2_b_neon":"looks","v2_b_clignote":"looks","v2_b_traitlum":"looks","v2_b_paillettes":"looks","v2_m9_nb":"looks","v2_tr_eau":"looks","fond":"fonds","v2_trame":"fonds","v2_papier":"fonds","v2_code":"fonds","v2_tr_papier":"fonds","v2_tr_fondrayures":"fonds","v2_tr_fonddents":"fonds","v2_tr_fonddollars":"fonds","v2_tr_fondvert":"fonds","v2_n8_jour":"fonds","v2_n8_nuit":"fonds","v2_n8_journuit":"fonds","v2_n8_spirale":"fonds","v2_b_rayons":"fonds","v2_b_fondpop":"fonds","fenetre":"cadres","cartecadre":"cadres","sticker":"cadres","split":"cadres","grille":"cadres","v2_grilleappel":"cadres","pip":"cadres","cine":"cadres","blurfill":"cadres","remplir":"cadres","largeur":"cadres","v2_cases":"cadres","v2_parole":"cadres","v2_vieilecran":"cadres","v2_tr_devantderriere":"cadres","v2_tr_cadrecentre":"cadres","v2_tr_cadrebas":"cadres","v2_tr_coinpin":"cadres","v2_tf_cadre_basflou":"cadres","v2_tf_cadre_haut169":"cadres","v2_tf_cadre_haut43":"cadres","v2_vi_cadre":"cadres","v2_vi_rond":"cadres","v2_n8_triple":"cadres","v2_n8_sticker":"cadres","v2_n8_fenetre":"cadres","_x_v2_n8_zigzag":"cadres","v2_n8_faceaface":"cadres","v2_n8_miniatures":"cadres","v2_m9_capture":"cadres","v2_m9_flash":"cadres","v2_m9_cadre":"cadres","v2_b_contour":"cadres","v2_aura":"persos","v2_tr_chibicote":"persos","v2_tr_chibicoteinv":"persos","v2_tr_chibipop":"persos","v2_tr_chibicentre":"persos","v2_tr_chibidiag":"persos","v2_n8_chibi":"persos","v2_n8_expressions":"persos","v2_n8_lance":"persos","v2_n8_panneau":"persos","v2_n8_yeux":"persos","v2_b_yeux":"persos","v2_m9_trombi":"persos","impact":"react","v2_onomatopee":"react","v2_emote_colere":"react","v2_emote_sueur":"react","v2_emote_etoiles":"react","v2_emote_rougir":"react","v2_emote_exclamation":"react","v2_emote_question":"react","v2_emote_choc":"react","v2_emote_degoute":"react","v2_emote_realise":"react","v2_emote_agace":"react","v2_emote_png":"react","v2_menace":"react","lignes":"react","confettis":"react","etincelles":"react","v2_fumee":"react","vitre":"react","cercle":"react","fleche":"react","v2_fleche":"react","censurepixel":"react","censureflou":"react","censurenoir":"react","arret":"react","coche":"react","croix":"react","v2_vi_good1":"react","v2_vi_good2":"react","v2_vi_good3":"react","v2_vi_good4":"react","v2_vi_good5":"react","v2_vi_bad1":"react","v2_vi_bad2":"react","v2_vi_bad3":"react","v2_vi_bad4":"react","v2_vi_bad5":"react","v2_b_eclair":"react","v2_b_etoiles":"react","v2_b_bulle":"react","v2_n8_neonschema":"react","chat":"infos","chatsolo":"infos","v2_recap":"infos","progression":"infos","carte":"infos","musique":"infos","v2_vi_cta":"infos","v2_n8_recherche":"infos","v2_b_curseur":"infos","v2_n8_info":"infos","v2_n8_pub":"infos","v2_n8_onde":"infos","v2_b_onde":"infos","v2_m9_sms":"infos","v2_m9_insta":"infos","v2_doc_tweet":"infos","v2_b_chargement":"infos","v2_hudcombat":"jeux","v2_challenger":"jeux","v2_combo":"jeux","v2_victoire":"jeux","vs":"jeux","v2_n8_choisis":"jeux","v2_n8_victoire":"jeux","_x_v2_n8_round":"jeux","v2_n8_carrousel":"jeux","v2_n8_gacha":"jeux","v2_n8_fiche":"jeux","_x_v2_doc_speedrun":"jeux","v2_doc_frise":"doc","v2_doc_ordi":"doc","v2_doc_encadre":"doc","v2_doc_citation":"doc","v2_doc_comparaison":"doc","v2_doc_silhouette":"doc","_x_v2_doc_metronome":"doc","epingle":"doc","v2_trajet_point":"doc","v2_trajet_fini":"doc","v2_n8_carte":"doc","v2_b_ligne":"doc","v2_ap_woggle_pop":"anim","v2_ap_woggle_gring":"anim","v2_ap_woggle_compression":"anim","v2_ap_woggle_etirement":"anim","v2_ap_woggle_rotate":"anim","v2_ap_woggle_zoom":"anim","v2_ap_woggle_haut":"anim","v2_ap_woggle_bas":"anim","v2_ap_choc":"anim","v2_ap_chocopop":"anim","v2_ap_b_gring":"anim","v2_ap_b_pop":"anim","v2_ap_b_rotation":"anim","v2_ap_b_stretch":"anim","v2_ap_b_tremble":"anim","v2_ap_popin110":"anim","v2_ap_popin0":"anim","v2_ap_popin80":"anim","v2_ap_popout10":"anim","v2_ap_popout80":"anim","v2_ap_squish_h":"anim","v2_ap_squish_hr":"anim","v2_ap_squish_l":"anim","v2_ap_squish_lr":"anim","v2_ap_arrivee":"anim","v2_ap_rot_g_lent":"anim","v2_ap_rot_g":"anim","v2_ap_rot_g_rapide":"anim","v2_ap_rot_d_lent":"anim","v2_ap_rot_d":"anim","v2_ap_rot_d_rapide":"anim","v2_ap_sl_in_b":"anim","v2_ap_sl_in_h":"anim","v2_ap_sl_in_g":"anim","v2_ap_sl_in_d":"anim","v2_ap_sl_in_z":"anim","v2_ap_sl_out_b":"anim","v2_ap_sl_out_h":"anim","v2_ap_sl_out_g":"anim","v2_ap_sl_out_d":"anim","v2_ap_sl_out_z":"anim","v2_ap_io_in_d":"anim","v2_ap_io_in_g":"anim","v2_ap_io_in_h":"anim","v2_ap_io_out_d":"anim","v2_ap_io_out_g":"anim","v2_ap_io_out_h":"anim","v2_ap_d3_in_g":"anim","v2_ap_d3_in_d":"anim","v2_ap_d3_in_h":"anim","v2_ap_d3_in_b":"anim","v2_ap_d3_out_g":"anim","v2_ap_d3_out_d":"anim","v2_ap_d3_out_h":"anim","v2_ap_d3_out_b":"anim","v2_ap_deb_dezoom":"anim","v2_ap_deb_dezoomshake":"anim","v2_ap_deb_zoomshake":"anim","v2_ap_deb_goofy":"anim","v2_ap_deb_rotation":"anim","v2_ap_mm_etire":"anim","v2_ap_mm_fadeup":"anim","v2_ap_mm_rebond":"anim","v2_ap_mm_tourniquet":"anim","v2_ap_right":"anim","v2_ap_wrong":"anim","v2_tx_chromatique":"trans","v2_tx_flashdist":"trans","v2_tx_bruit":"trans","v2_tx_pellicule":"trans","v2_tx_verre":"trans","v2_tx_oblique":"trans","v2_tx_decoupe":"trans","v2_tx_etirement":"trans","v2_tx_trippy":"trans","v2_tx_glitchvideo":"trans","v2_tx_encre":"trans","v2_tf_auto_d":"trans","v2_tf_auto_d_rapide":"trans","v2_tf_auto_zoom":"trans","v2_tf_auto_loupe":"trans","v2_tf_auto_pelld":"trans","v2_tf_auto_pellh":"trans","v2_tf_slide_g":"trans","v2_tf_slide_d":"trans","v2_tf_slide_h":"trans","v2_tf_slide_b":"trans","v2_tf_slide_hg":"trans","v2_tf_slide_hd":"trans","v2_tf_slide_bg":"trans","v2_tf_slide_bd":"trans","v2_tf_spin_g":"trans","v2_tf_spin_d":"trans","v2_tf_zoom_in":"trans","v2_tf_zoom_out":"trans","v2_tf_whip_g":"trans","v2_tf_whip_d":"trans","v2_tf_whip_h":"trans","v2_tf_whip_b":"trans","v2_tf_wipe1":"trans","v2_tf_wipe2":"trans","v2_tf_wipe3":"trans","v2_tf_wipe4":"trans","v2_tf_wipe5":"trans"}, SRC = {"numiss":"numiss","briques":"brique","motion":"motion vlog","trash":"trash","sk":"sk","c7app":"preset","c7sec":"preset","c7txt":"preset","c7tr":"preset","c7vis":"preset","doc":"documentaire"};
    FX.forEach(function (f) { if (SRC[f.c]) f.k = (f.k || "") + " " + SRC[f.c]; if (MAP[f.a]) f.c = MAP[f.a]; });
  })();
  // v6.0 : effets en double regroupes en une carte personnalisable (‹ variante ›), choix memorise par carte
  var GROUPS = [{"n": "Woggle", "items": [["v2_ap_woggle_pop", "Pop"], ["v2_ap_woggle_gring", "Gring"], ["v2_ap_woggle_compression", "Compression"], ["v2_ap_woggle_etirement", "Étirement"], ["v2_ap_woggle_rotate", "Rotate"], ["v2_ap_woggle_zoom", "Zoom wobble"], ["v2_ap_woggle_haut", "Haut"], ["v2_ap_woggle_bas", "Bas"]]}, {"n": "Apparition basic", "items": [["v2_ap_choc", "Choc"], ["v2_ap_chocopop", "ChocoPop"], ["v2_ap_b_gring", "Gring"], ["v2_ap_b_pop", "Pop"], ["v2_ap_b_rotation", "Rotation"], ["v2_ap_b_stretch", "Stretch"], ["v2_ap_b_tremble", "Tremblement"]]}, {"n": "Pop in", "items": [["v2_ap_popin110", "110"], ["v2_ap_popin0", "0"], ["v2_ap_popin80", "80"]]}, {"n": "Pop out", "items": [["v2_ap_popout10", "10"], ["v2_ap_popout80", "80"]]}, {"n": "Squish Tahaa", "items": [["v2_ap_squish_h", "Hauteur"], ["v2_ap_squish_hr", "Hauteur rapide"], ["v2_ap_squish_l", "Largeur"], ["v2_ap_squish_lr", "Largeur rapide"], ["v2_ap_arrivee", "Arrivée"]]}, {"n": "Rotation en boucle", "items": [["v2_ap_rot_g_lent", "G lent"], ["v2_ap_rot_g", "Gauche"], ["v2_ap_rot_g_rapide", "G rapide"], ["v2_ap_rot_d_lent", "D lent"], ["v2_ap_rot_d", "Droite"], ["v2_ap_rot_d_rapide", "D rapide"]]}, {"n": "Slide in", "items": [["v2_ap_sl_in_b", "↑ du bas"], ["v2_ap_sl_in_h", "↓ du haut"], ["v2_ap_sl_in_g", "→ de gauche"], ["v2_ap_sl_in_d", "← de droite"], ["v2_ap_sl_in_z", "Zoom"]]}, {"n": "Slide out", "items": [["v2_ap_sl_out_b", "↓ en bas"], ["v2_ap_sl_out_h", "↑ en haut"], ["v2_ap_sl_out_g", "← à gauche"], ["v2_ap_sl_out_d", "→ à droite"], ["v2_ap_sl_out_z", "Zoom"]]}, {"n": "In / Out kdo", "items": [["v2_ap_io_in_d", "In droite"], ["v2_ap_io_in_g", "In gauche"], ["v2_ap_io_in_h", "In haut"], ["v2_ap_io_out_d", "Out droite"], ["v2_ap_io_out_g", "Out gauche"], ["v2_ap_io_out_h", "Out haut"]]}, {"n": "3D in / out", "items": [["v2_ap_d3_in_g", "In G"], ["v2_ap_d3_in_d", "In D"], ["v2_ap_d3_in_h", "In H"], ["v2_ap_d3_in_b", "In B"], ["v2_ap_d3_out_g", "Out G"], ["v2_ap_d3_out_d", "Out D"], ["v2_ap_d3_out_h", "Out H"], ["v2_ap_d3_out_b", "Out B"]]}, {"n": "Début d'élément", "items": [["v2_ap_deb_dezoom", "Dézoom"], ["v2_ap_deb_dezoomshake", "Dézoom shake"], ["v2_ap_deb_zoomshake", "Zoom 110 shake"], ["v2_ap_deb_goofy", "Zoom goofy"], ["v2_ap_deb_rotation", "Zoom rotation"]]}, {"n": "Divers MMVA", "items": [["v2_ap_mm_etire", "Étiré goofy"], ["v2_ap_mm_fadeup", "Fade up"], ["v2_ap_mm_rebond", "Rebond"], ["v2_ap_mm_tourniquet", "Tourniquet 3D"]]}, {"n": "Right / Wrong", "items": [["v2_ap_right", "Right"], ["v2_ap_wrong", "Wrong"]]}, {"n": "Swish", "items": [["v2_se_swish1", "01"], ["v2_se_swish2", "02"], ["v2_se_swish3", "03"], ["v2_se_swish4", "04"], ["v2_se_swish5", "05"]]}, {"n": "Sous-titre MMVA", "items": [["v2_te_st_compression", "Compression"], ["v2_te_st_pop", "Pop"], ["v2_te_st_pop2", "Pop 2"], ["v2_te_st_rotate", "Rotate"], ["v2_te_st_slide", "Slide"], ["v2_te_st_stretch", "Stretch"]]}, {"n": "Shake texte", "items": [["v2_te_shake_doux", "Doux"], ["v2_te_shake_heavy", "Heavy"], ["v2_te_shake_pulse", "Pulsation"], ["v2_te_shake_epi", "Épileptique"], ["v2_te_shake_rot", "Rotation"], ["v2_te_shake_zoom", "Zoom"]]}, {"n": "Transition auto", "items": [["v2_tf_auto_d", "Droite"], ["v2_tf_auto_d_rapide", "Droite rapide"], ["v2_tf_auto_zoom", "Zoom"], ["v2_tf_auto_loupe", "Loupe"], ["v2_tf_auto_pelld", "Pellicule droite"], ["v2_tf_auto_pellh", "Pellicule haut"]]}, {"n": "Smooth slide", "items": [["v2_tf_slide_g", "←"], ["v2_tf_slide_d", "→"], ["v2_tf_slide_h", "↑"], ["v2_tf_slide_b", "↓"], ["v2_tf_slide_hg", "↖"], ["v2_tf_slide_hd", "↗"], ["v2_tf_slide_bg", "↙"], ["v2_tf_slide_bd", "↘"]]}, {"n": "Spin / zoom", "items": [["v2_tf_spin_g", "Spin G"], ["v2_tf_spin_d", "Spin D"], ["v2_tf_zoom_in", "Zoom in"], ["v2_tf_zoom_out", "Zoom out"]]}, {"n": "Whip", "items": [["v2_tf_whip_g", "←"], ["v2_tf_whip_d", "→"], ["v2_tf_whip_h", "↑"], ["v2_tf_whip_b", "↓"]]}, {"n": "Wipe lines", "items": [["v2_tf_wipe1", "01"], ["v2_tf_wipe2", "02"], ["v2_tf_wipe3", "03"], ["v2_tf_wipe4", "04"], ["v2_tf_wipe5", "05"]]}, {"n": "Cadre 90 %", "items": [["v2_tf_cadre_basflou", "Bas flou"], ["v2_tf_cadre_haut169", "Haut 16:9"], ["v2_tf_cadre_haut43", "Haut 4:3"]]}, {"n": "Good", "items": [["v2_vi_good1", "01"], ["v2_vi_good2", "02"], ["v2_vi_good3", "03"], ["v2_vi_good4", "04"], ["v2_vi_good5", "05"]]}, {"n": "Bad", "items": [["v2_vi_bad1", "01"], ["v2_vi_bad2", "02"], ["v2_vi_bad3", "03"], ["v2_vi_bad4", "04"], ["v2_vi_bad5", "05"]]}, {"n": "Effet vidéo Finzar", "items": [["v2_vi_rainbow", "Rainbow"], ["v2_vi_cadre", "Cadre blanc"], ["v2_vi_rond", "Recadrage rond"], ["v2_vi_pixel", "Pixélisé"], ["v2_vi_deform", "Déformation"]]}, {"n": "Visuel perso", "items": [["v2_vi_rouge", "Effet rouge"], ["v2_vi_lumiere", "Lumière 100"], ["v2_vi_ombre", "Ombre d'affichage"], ["v2_vi_omori", "Turbulence Omori"], ["v2_vi_shine", "Shine"]]}, {"n": "Zoom / dézoom smooth", "items": [["v2_sk_zoomsmooth", "Zoom +10 %"], ["v2_sk_dezoomsmooth", "Dézoom −10 %"]]}, {"n": "Zoom / dézoom continu", "items": [["v2_sk_zoomcontinu", "Zoom +3 %"], ["v2_sk_dezoomcontinu", "Dézoom −3 %"]]}, {"n": "Zoom côté", "items": [["v2_tr_zoomcote", "Normal"], ["v2_tr_zoomcoteinv", "Inversé"]]}, {"n": "Chibi entrée côté", "items": [["v2_tr_chibicote", "→ de gauche"], ["v2_tr_chibicoteinv", "← de droite"]]}, {"n": "Recadrage vertical", "items": [["v2_tr_cadrecentre", "Centre"], ["v2_tr_cadrebas", "Bas"]]}, {"n": "Fond trash qui défile", "items": [["v2_tr_fondrayures", "Rayures"], ["v2_tr_fonddents", "Dents de scie"], ["v2_tr_fonddollars", "Dollars"]]}, {"n": "Émote", "items": [["v2_emote_colere", "Colère"], ["v2_emote_sueur", "Sueur"], ["v2_emote_etoiles", "Étoiles"], ["v2_emote_rougir", "Rougir"], ["v2_emote_exclamation", "!"], ["v2_emote_question", "?"], ["v2_emote_choc", "Choc"], ["v2_emote_degoute", "Dégoûté"], ["v2_emote_realise", "Je réalise"], ["v2_emote_agace", "Agacé"], ["v2_emote_png", "Ton PNG"]]}, {"n": "Censure", "items": [["censurepixel", "Pixel"], ["censureflou", "Flou"], ["censurenoir", "Bande noire"]]}, {"n": "Coche / croix", "items": [["coche", "Coche ✓"], ["croix", "Croix ✗"]]}, {"n": "Fond animé", "items": [["fond", "Damier", "Damier"], ["fond", "Rayures", "Rayures"], ["fond", "Pois", "Pois"], ["fond", "Grille", "Grille"], ["fond", "Rayons", "Rayons"], ["fond", "Damier étoiles", "Damier etoiles"]]}, {"n": "Trajet sur une carte", "items": [["v2_trajet_point", "1. Ajouter un point"], ["v2_trajet_fini", "2. Fini (tracer)"]]}, {"n": "Jour / nuit", "items": [["v2_n8_jour", "Jour"], ["v2_n8_nuit", "Nuit"], ["v2_n8_journuit", "Passage jour → nuit"]]}, {"n": "Ambiance chaude", "items": [["v2_n8_braises", "Braises"], ["v2_n8_karaoke", "Ambiance karaoké"]]}, {"n": "Pop", "items": [["pop", "Pop élastique"], ["v2_sk_pop", "Pop SK"]]}, {"n": "Secousse", "items": [["secousse", "Secousse simple"], ["v2_sk_secousse", "Secousse amortie"], ["v2_tr_petitesecousse", "Petite secousse"], ["v2_se_secousse", "Secousse caméra (réglable)"]]}, {"n": "Flash", "items": [["flash", "Flash de transition"], ["v2_n8_flash", "Flash chaud"], ["v2_sk_flashexpo", "Flash d'exposition (calque)"]]}, {"n": "Contour sticker", "items": [["sticker", "Contour blanc"], ["v2_n8_sticker", "Papier découpé"]]}, {"n": "Projecteurs", "items": [["projecteur", "Projecteur"], ["v2_n8_projecteurs", "Projecteurs bleus (Numiss)"]]}];
  (function () {
    GROUPS.forEach(function (g) {
      var idx = -1, v = [], kw = [], sel = 0, base = null;
      g.items.forEach(function (it) {
        for (var i = 0; i < FX.length; i++) if (FX[i].a === it[0] && (it[2] ? (FX[i].arg && FX[i].arg.type === it[2]) : !FX[i].arg)) {
          if (idx < 0) { idx = i; base = FX[i]; }
          v.push({ a: it[0], l: it[1], arg: FX[i].arg || null }); kw.push(FX[i].n, FX[i].k || "", it[1]); if (FX[i].sel) sel = 1;
          if (FX[i] !== base) FX.splice(i, 1);
          break;
        }
      });
      if (!base || v.length < 2) return;
      var gid = "grp_" + norm(g.n).replace(/[^a-z0-9]+/g, "_");
      FX[FX.indexOf(base)] = { a: gid, n: g.n, c: base.c, k: kw.join(" "), sel: sel, img: base.img, css: base.css, v: v };
    });
  })();
  function fxId(f) { return f.a + (f.arg ? ":" + f.arg.type : ""); }
  function fxById(id) { for (var i = 0; i < FX.length; i++) if (fxId(FX[i]) === id) return FX[i]; return null; }
  function norm(s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); }
  function getList(k) { try { return JSON.parse(load(k) || "[]"); } catch (e) { return []; } }
  function setList(k, a) { store(k, JSON.stringify(a)); }

  // ------------------------------------------------------------ v6.5 : champs des fenetres du moteur (plus jamais de fenetre After Effects : elles figeaient AE)
  // Le moteur renvoie { ask: { id, title, intro, fields } } ; on affiche les champs dans le panneau puis on relance l'effet avec opts.
  function askFiles(multi, title) {
    try {
      var last = load("lastdir") || "";
      var r = window.cep.fs.showOpenDialogEx(!!multi, false, title || "Choisis une image", last, ["png", "jpg", "jpeg", "psd", "gif", "tif", "tiff", "bmp", "webp", "mp4", "mov"], "Images et vidéos");
      var out = (r && r.data) ? r.data : [];
      if (out.length) { var d = String(out[0]).replace(/[\\\/][^\\\/]*$/, ""); if (d) store("lastdir", d); }
      return out;
    } catch (e) { return []; }
  }
  function baseName(p) { return String(p).replace(/\\/g, "/").split("/").pop(); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }
  function btn(txt, title, fn, cls) { var b = el("button", cls, txt); b.type = "button"; if (title) b.title = title; if (fn) b.addEventListener("click", fn); return b; }
  var askN = 0;
  // construit les champs dans container ; renvoie { cle: lecteur }
  function askFields(container, fields) {
    var getters = {};
    fields.forEach(function (f) {
      var id = "ask_" + (++askN), half = /^(num|color|pos|check)$/.test(f.t) || (f.t === "select" && (f.o || []).length < 7);
      var row = el("div", "askrow" + (half ? " half" : ""));
      if (f.t === "check") {
        var lb = el("label", "askcheck"), cb = el("input"); cb.type = "checkbox"; cb.id = id; cb.checked = !!f.d;
        lb.appendChild(cb); lb.appendChild(document.createTextNode(f.l)); row.appendChild(lb); getters[f.k] = function () { return cb.checked; };
      } else if (f.t === "list") {
        var rows = [], sel = null, head = el("div", "asklab"), cnt = el("span", "cnt");
        head.append(document.createTextNode(f.l), cnt); row.appendChild(head);
        if (f.sel > 0) { var ls = el("label", "askcheck selpill"); sel = el("input"); sel.type = "checkbox"; sel.checked = true; ls.appendChild(sel); ls.appendChild(document.createTextNode("Commencer par les " + f.sel + " calque" + (f.sel > 1 ? "s" : "") + " sélectionné" + (f.sel > 1 ? "s" : ""))); row.appendChild(ls); }
        var list = el("div", "asklist"); row.appendChild(list);
        var addImgs = function () { askFiles(true, "Choisis une ou plusieurs images").forEach(function (pth) { rows.push({ name: baseName(pth).replace(/\.[^.]+$/, ""), path: pth }); }); paint(); };
        var paint = function () {
          list.innerHTML = ""; cnt.textContent = rows.length ? rows.length + "" : "";
          rows.forEach(function (r, j) {
            var it = el("div", "askitem"), nm = el("input"); nm.type = "text"; nm.value = r.name; nm.placeholder = "Nom"; nm.setAttribute("aria-label", "Nom " + (j + 1)); nm.addEventListener("input", function () { r.name = nm.value; });
            var th = thumbBtn(r.path, "Changer l'image", function () { var a = askFiles(false, "Image pour " + (r.name || "l'objet")); if (a.length) { r.path = a[0]; paint(); } });
            var ac = el("span", "itacts");
            ac.append(btn("↑", "Monter", function () { if (j > 0) { rows.splice(j - 1, 0, rows.splice(j, 1)[0]); paint(); } }, "mini"),
              btn("↓", "Descendre", function () { if (j < rows.length - 1) { rows.splice(j + 1, 0, rows.splice(j, 1)[0]); paint(); } }, "mini"),
              btn("✕", "Retirer", function () { rows.splice(j, 1); paint(); }, "mini del"));
            it.append(th, nm, ac); list.appendChild(it);
          });
        };
        var add = btn("", "Ajouter une ou plusieurs images (ou glisse-les ici)", addImgs, "dropadd");
        add.append(el("b", "", "＋ Ajouter des images"), el("small", "", "Clique ou glisse tes fichiers ici · PNG, JPG, PSD, vidéo"));
        var onDrop = function (e) { e.preventDefault(); add.classList.remove("over"); var fl = (e.dataTransfer && e.dataTransfer.files) || [];
          for (var q = 0; q < fl.length; q++) { var pth = fl[q].path || ""; if (pth && /\.(png|jpe?g|psd|gif|tiff?|bmp|webp|mp4|mov)$/i.test(pth)) rows.push({ name: baseName(pth).replace(/\.[^.]+$/, ""), path: pth }); } paint(); };
        [add, list].forEach(function (z) { z.addEventListener("dragover", function (e) { e.preventDefault(); add.classList.add("over"); }); z.addEventListener("dragleave", function () { add.classList.remove("over"); }); z.addEventListener("drop", onDrop); });
        row.append(add, btn("＋ " + (f.empty ? f.empty.replace(/^\+\s*/, "") : "Ligne sans image"), "", function () { rows.push({ name: "Objet " + (rows.length + 1), path: "" }); paint(); setTimeout(function () { var ins = list.querySelectorAll("input"); if (ins.length) ins[ins.length - 1].select(); }, 0); }, "linkbtn"));
        paint();
        getters[f.k] = function () { return rows.map(function (r) { return { name: r.name, path: r.path || "" }; }); };
        if (sel) getters[f.k + "_sel"] = function () { return sel.checked; };
      } else if (f.t === "font") {
        row.className = "askrow"; row.appendChild(el("label", "asklab", f.l));
        var fp = fontPicker(String(f.d || ""), true); row.appendChild(fp.el);
        getters[f.k] = function () { return fp.value() || String(f.d || ""); };
      } else {
        var l = el("label", "asklab", f.l); l.htmlFor = id; row.appendChild(l);
        var e;
        if (f.t === "select" || f.t === "font" || f.t === "pos") {
          e = el("select"); e.id = id;
          (f.o || []).forEach(function (op, k) { var o = el("option", "", op); o.value = f.t === "font" ? op : String(k); e.appendChild(o); });
          e.value = f.t === "font" ? String(f.d) : String(f.d || 0);
          getters[f.k] = function () { return f.t === "font" ? e.value : parseInt(e.value, 10); };
        } else if (f.t === "color") {
          e = el("input"); e.type = "color"; e.id = id; e.value = /^#[0-9a-f]{6}$/i.test(f.d) ? f.d : "#ffffff";
          getters[f.k] = function () { return e.value; };
        } else if (f.t === "file") {
          e = el("div", "filerow"); var path = f.d || "";
          var pick = function () { var a = askFiles(false, f.l); if (a.length) { path = a[0]; upd(); } };
          var upd = function () { e.innerHTML = ""; var bt = btn(path ? baseName(path) : "Choisir une image…", path || "", pick, "fname"); bt.id = id;
            e.append(thumbBtn(path, "Choisir une image", pick), bt); if (path) e.appendChild(btn("✕", "Aucune image", function () { path = ""; upd(); }, "mini del")); };
          upd();
          getters[f.k] = function () { return path; };
        } else {
          e = el("input"); e.type = f.t === "num" ? "number" : "text"; e.id = id; e.value = f.d === undefined || f.d === null ? "" : f.d; if (f.t === "num") e.step = "any";
          getters[f.k] = function () { return f.t === "num" ? parseFloat(e.value) : e.value; };
        }
        if (f.h) e.title = f.h;
        row.appendChild(e);
      }
      container.appendChild(row);
    });
    return getters;
  }
  function fileUrl2(p) { return encodeURI("file:///" + String(p).replace(/\\/g, "/")).replace(/#/g, "%23"); }
  function thumbBtn(path, title, fn) {
    var b = btn("", title, fn, "thumbb");
    if (path && /\.(png|jpe?g|gif|webp|bmp)$/i.test(path)) { var im = el("img"); im.alt = ""; im.src = fileUrl2(path); im.onerror = function () { this.remove(); b.textContent = "IMG"; }; b.appendChild(im); }
    else b.textContent = path ? (/\.(mp4|mov|webm)$/i.test(path) ? "VID" : (/\.psd$/i.test(path) ? "PSD" : "IMG")) : "＋";
    if (!path) b.classList.add("empty");
    return b;
  }
  var FONTS = null;
  try { FONTS = JSON.parse(localStorage.getItem("mk.fonts") || "null"); } catch (e) { FONTS = null; }
  var FONT_FALLBACK = [["Montserrat", [["Black", "Montserrat-Black"], ["Black Italic", "Montserrat-BlackItalic"], ["ExtraBold", "Montserrat-ExtraBold"]]], ["Lilita One", [["Regular", "LilitaOne"]]], ["Fredoka", [["Bold", "Fredoka-Bold"]]],
    ["Pixelify Sans", [["Bold", "PixelifySans-Bold"]]], ["Press Start 2P", [["Regular", "PressStart2P-Regular"]]], ["M PLUS 1p", [["Black", "MPLUS1p-Black"]]], ["Cinzel", [["Black", "CinzelRoman-Black"]]], ["Bevan", [["Regular", "Bevan-Regular"]]], ["Fira Sans", [["Regular", "FiraSans-Regular"]]]];
  function fontList() { return FONTS && FONTS.length ? FONTS : FONT_FALLBACK.map(function (x) { return { f: x[0], s: x[1] }; }); }
  function loadFonts(cb) {
    evalScript("MKX_run('polices','{}')", function (r) {
      var res = parse(r); if (!res.ok || !res.fonts) return;
      FONTS = res.fonts; try { localStorage.setItem("mk.fonts", JSON.stringify(FONTS)); } catch (e) {}
      if (cb) cb();
    });
  }
  var WEIGHTS = [[/hairline|thin/i, 100], [/extra ?light|ultra ?light/i, 200], [/light/i, 300], [/medium/i, 500], [/semi ?bold|demi/i, 600], [/extra ?bold|ultra ?bold/i, 800], [/black|heavy/i, 900], [/bold/i, 700]];
  function weightOf(st) { for (var i = 0; i < WEIGHTS.length; i++) if (WEIGHTS[i][0].test(st)) return WEIGHTS[i][1]; return 400; }
  // ps = nom PostScript choisi ("" = police de l'effet) ; noAuto : pas de choix "Auto"
  function fontPicker(ps, noAuto, onChange) {
    var wrap = el("div", "fontpick"), fam = el("select", "fpfam"), sty = el("select", "fpsty"), prev = el("div", "fpprev", "Aa Bb Cc 123 — Le jeu continue !");
    fam.setAttribute("aria-label", "Famille de police"); sty.setAttribute("aria-label", "Graisse / style");
    var L = fontList(), cur = { f: -1, s: 0 };
    L.forEach(function (x, i) { x.s.forEach(function (s, j) { if (s[1] === ps) { cur.f = i; cur.s = j; } }); });
    if (ps && cur.f < 0) { L = L.concat([{ f: ps, s: [["", ps]] }]); cur.f = L.length - 1; }
    if (!noAuto) { var o0 = el("option", "", "Auto (police de l'effet)"); o0.value = "-1"; fam.appendChild(o0); }
    L.forEach(function (x, i) { var o = el("option", "", x.f); o.value = String(i); fam.appendChild(o); });
    if (noAuto && cur.f < 0) cur.f = 0;
    fam.value = String(cur.f);
    var fillSty = function (keep) {
      sty.innerHTML = ""; var i = parseInt(fam.value, 10);
      if (i < 0) { sty.disabled = true; sty.appendChild(el("option", "", "—")); return; }
      sty.disabled = false;
      L[i].s.forEach(function (s, j) { var o = el("option", "", s[0] || "Normal"); o.value = String(j); sty.appendChild(o); });
      var k = keep !== undefined ? keep : 0;
      if (keep === undefined) L[i].s.forEach(function (s, j) { if (/^(regular|normal|book|roman)$/i.test(s[0])) k = j; });
      sty.value = String(k);
    };
    var value = function () { var i = parseInt(fam.value, 10); return i < 0 ? "" : L[i].s[parseInt(sty.value, 10) || 0][1]; };
    var show = function () {
      var i = parseInt(fam.value, 10);
      if (i < 0) { prev.style.fontFamily = ""; prev.style.fontWeight = ""; prev.style.fontStyle = ""; prev.classList.add("off"); }
      else { var s = L[i].s[parseInt(sty.value, 10) || 0][0] || ""; prev.classList.remove("off"); prev.style.fontFamily = '"' + L[i].f + '", "' + value() + '", sans-serif'; prev.style.fontWeight = weightOf(s); prev.style.fontStyle = /italic|oblique/i.test(s) ? "italic" : "normal"; }
    };
    fillSty(cur.f >= 0 ? cur.s : undefined); show();
    fam.addEventListener("change", function () { fillSty(); show(); if (onChange) onChange(value()); });
    sty.addEventListener("change", function () { show(); if (onChange) onChange(value()); });
    var g = el("div", "fprow"); g.append(fam, sty); wrap.append(g, prev);
    return { el: wrap, value: value };
  }
  function mountFontField() {
    var host = $("#fFontPick"), inp = $("#fFont"); if (!host || !inp) return;
    host.innerHTML = "";
    host.appendChild(fontPicker(inp.value, false, function (v) { inp.value = v; inp.dispatchEvent(new Event("change")); }).el);
  }
  function readGetters(g) { var v = {}; for (var k in g) v[k] = g[k](); return v; }
  // fenetre modale de secours (boutons des formulaires)
  function openAsk(ask, done) {
    var old = $("#askBox"); if (old) old.remove();
    var box = el("div", "askbox"); box.id = "askBox"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", ask.title);
    var card = el("form", "askcard"); box.appendChild(card);
    card.appendChild(el("h3", "", ask.title));
    if (ask.intro) card.appendChild(el("p", "hint", ask.intro));
    var getters = askFields(card, ask.fields);
    var acts = el("div", "askacts"), ok = el("button", "main", "Créer"); ok.type = "submit";
    var close = function () { box.remove(); document.removeEventListener("keydown", onKey); };
    var onKey = function (e) { if (e.key === "Escape") close(); };
    acts.append(btn("Annuler", "", close), ok); card.appendChild(acts);
    document.addEventListener("keydown", onKey);
    box.addEventListener("click", function (e) { if (e.target === box) close(); });
    card.addEventListener("submit", function (e) { e.preventDefault(); var v = readGetters(getters); close(); done(v); });
    document.body.appendChild(box);
    var first = card.querySelector("input, select, button"); if (first) first.focus();
  }
  function runAct(act, extra, label, b, done) {
    var p = gather(extra);
    if (b) b.classList.add("busy");
    evalScript("MKX_run(" + JSON.stringify(act) + "," + JSON.stringify(JSON.stringify(p)) + ")", function (r) {
      if (b) b.classList.remove("busy");
      var res = parse(r);
      if (res.ask) {
        if (S.f && S.act === act) { showAsk(res.ask); toast("Règle l'effet puis clique sur Appliquer."); }
        else openAsk(res.ask, function (v) { var e2 = {}; for (var k in (extra || {})) e2[k] = extra[k]; e2.opts = v; runAct(act, e2, label, b, done); });
        return;
      }
      if (res.ok) toast(res.msg || ("OK : " + label + "  (Ctrl+Z pour annuler)"));
      else toast(res.err || "Echec (aucune reponse d'After Effects).", true);
      if (done) done(res);
      refreshTarget();
    });
  }

  // ------------------------------------------------------------ v6.6 : cartes (clic = fenetre de reglages ; ▶ = appliquer tout de suite)
  var META = window.VC_META || {};
  function metaOf(a) { var m = META[a]; return { f: m && m[0] ? m[0].split(" ") : [], ask: !!(m && (m[1] & 1)), sfx: !!(m && (m[1] & 2)), tip: m ? m[2] : "" }; }
  function varIdx(f) { var vi = parseInt(load("var_" + fxId(f)) || "0", 10); return f.v && vi >= 0 && vi < f.v.length ? vi : 0; }
  function actOf(f, vi) { return f.v ? f.v[vi].a : f.a; }
  function argOf(f, vi) { return f.v ? f.v[vi].arg : (f.arg || null); }
  function labelOf(f, vi) { return f.v ? f.n + " (" + f.v[vi].l + ")" : f.n; }
  function glyphOf(f) { return f.n.replace(/[^A-Za-z0-9ÀÉÈÊéèêàçÔô!?]/g, " ").trim().split(/\s+/).slice(0, 2).map(function (w) { return /^[0-9]+$/.test(w) ? w : w.charAt(0); }).join("").toUpperCase(); }
  function thumbOf(f) { return f.img ? "img/fx/" + f.img + ".jpg" : "img/thumbs/" + fxId(f).replace(/[^a-z0-9_]+/gi, "_") + ".png"; }
  function pushRecent(id) { var rec = getList("recents"), i = rec.indexOf(id); if (i >= 0) rec.splice(i, 1); rec.unshift(id); setList("recents", rec.slice(0, 8)); renderStrips(); }
  function toggleFav(id) { var fav = getList("favs"), i = fav.indexOf(id); if (i >= 0) fav.splice(i, 1); else fav.unshift(id); setList("favs", fav); renderStrips(); markFavs(); return i < 0; }
  function makeCard(f) {
    var id = fxId(f), b = el("button", "fxcard"); b.dataset.id = id;
    b.title = f.n + " : clic = réglages" + (f.sel ? "  (sélectionne d'abord le calque)" : "");
    var media = el("span", "fxmedia");
    if (f.css) { media.appendChild(el("i", "pv pv-" + f.css)); }
    else {
      var im = el("img"); im.alt = ""; im.loading = "lazy"; im.src = thumbOf(f);
      im.onerror = function () { this.remove(); media.classList.add("noimg"); };
      media.appendChild(im);
      if (f.img) { var v = el("video"); v.muted = true; v.loop = true; v.setAttribute("playsinline", ""); v.preload = "none"; v.dataset.src = "img/fx/" + f.img + ".webm"; media.appendChild(v); }
      media.appendChild(el("span", "glyph", glyphOf(f)));
    }
    if (f.sel) media.appendChild(el("span", "needsel", "calque"));
    if (f.v) media.appendChild(el("span", "nvar", f.v.length + " variantes"));
    var q = el("span", "quick", "▶"); q.setAttribute("role", "button"); q.title = "Appliquer tout de suite (réglages actuels)"; media.appendChild(q);
    var star = el("span", "star", "★"); star.title = "Favori"; star.setAttribute("role", "button");
    if (getList("favs").indexOf(id) >= 0) b.classList.add("fav");
    var pk = el("span", "pick"); pk.setAttribute("role", "checkbox"); pk.setAttribute("aria-checked", "false"); pk.setAttribute("aria-label", "Ajouter " + f.n + " a la pile"); pk.title = "Ajouter a la pile (plusieurs effets d'un coup)"; pk.tabIndex = 0;
    pk.addEventListener("click", function (e) { e.stopPropagation(); pileToggle(f); });
    pk.addEventListener("keydown", function (e) { if (e.key === " " || e.key === "Enter") { e.preventDefault(); e.stopPropagation(); pileToggle(f); } });
    media.appendChild(pk);
    b.append(media, el("span", "fxname", f.n), star);
    star.addEventListener("click", function (e) { e.stopPropagation(); toggleFav(id); });
    q.addEventListener("click", function (e) {
      e.stopPropagation(); var vi = varIdx(f), ex = {}, ag = argOf(f, vi), gv = genRead(id);
      if (ag) for (var kq in ag) ex[kq] = ag[kq]; if (gv) ex.gen = gv;
      runAct(actOf(f, vi), ex, labelOf(f, vi), b, function (res) { if (res.ok) pushRecent(id); });
    });
    b.addEventListener("click", function () { openFx(f); });
    var vid = media.querySelector("video");
    if (vid) {
      b.addEventListener("mouseenter", function () {
        if (!vid.getAttribute("src")) vid.setAttribute("src", vid.dataset.src);
        b.classList.add("playing"); try { var pr = vid.play(); if (pr && pr["catch"]) pr["catch"](function () {}); } catch (e) {}
      });
      b.addEventListener("mouseleave", function () { b.classList.remove("playing"); try { vid.pause(); vid.currentTime = 0; } catch (e) {} });
    }
    return b;
  }

  // ------------------------------------------------------------ v6.6 : fenetre de reglages d'un effet (dans le panneau)
  var S = { f: null, vi: 0, act: "", getters: null, tok: 0, askFields: null };
  var FGROUPS = [["Texte", ["text"]], ["Couleurs", ["c1", "c2", "acc"]], ["Police", ["font"]],
    ["Sous-titres", ["style", "anim", "ypct", "wps", "keys", "speakers"]],
    ["Options", ["dir", "tdir", "flashkind", "kind", "wtitle", "gridstyle", "corner", "arrowstyle", "shift", "chatgap", "chatwrap", "bubble", "badge"]],
    ["Timing", ["dur", "tdur", "sfx"]]];
  var COLN = { c1: ["Couleur 1", "fonds, volets"], c2: ["Couleur 2", "motifs, déco"], acc: ["Accent", "textes, contours"] };
  function catName(c) { var d = $('details.cat[data-cat="' + c + '"] > summary', root); return d ? d.firstChild.textContent.trim() : ""; }
  function parkFields() { $$("#shFields .fld[data-f]", root).forEach(function (x) { $("#fstore").appendChild(x); }); }
  function group(title) { var g = el("div", "fgroup"); g.appendChild(el("span", "label", title)); return g; }
  // ---- editeur de couleur : hexa (applique des 6 caracteres) + R/V/B (molette, fleches, Shift = x10) ----
  var HIST_T = {};
  function normHex(v) {
    v = String(v).trim().replace(/^#/, "");
    if (/^[0-9a-fA-F]{3}$/.test(v)) v = v.charAt(0) + v.charAt(0) + v.charAt(1) + v.charAt(1) + v.charAt(2) + v.charAt(2);
    return /^[0-9a-fA-F]{6}$/.test(v) ? "#" + v.toLowerCase() : null;
  }
  function hexToInts(h) { return [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)]; }
  function intsToHex(a) { return "#" + a.map(function (n) { n = Math.max(0, Math.min(255, n | 0)); return (n < 16 ? "0" : "") + n.toString(16); }).join(""); }
  function setColorLive(k, hex) {
    var s = colIn(k); if (!s || !hex) return;
    hex = hex.toLowerCase(); if (s.value === hex) return;
    s.value = hex; s.dispatchEvent(new Event("input"));            // stocke + miroirs + champs
    PIPK = k; clearTimeout(HIST_T[k]); HIST_T[k] = setTimeout(function () { pushHist(hex); }, 700);
  }
  function syncEditors() {
    $$("[data-ced]", root).forEach(function (w) {
      var k = w.dataset.ced, s = colIn(k); if (!s) return;
      var a = hexToInts(s.value), act = document.activeElement;
      var dot = w.querySelector(".cdot"); if (dot) dot.style.background = s.value;
      var hx = w.querySelector(".ced-hex"); if (hx && hx !== act) { hx.value = s.value.toUpperCase(); hx.classList.remove("bad"); }
      $$(".ced-n", w).forEach(function (n, i) { if (n !== act) n.value = String(a[i]); });
    });
  }
  function colorEditor(k) {
    var src = colIn(k), w = el("div", "colf2"); w.dataset.ced = k;
    var head = el("div", "ced-head"), dot = el("i", "cdot"), nm = el("span", "", COLN[k][0]);
    nm.appendChild(el("small", "", COLN[k][1])); head.append(dot, nm); w.appendChild(head);
    var row = el("div", "ced-row"), hx = el("input", "hexc ced-hex");
    hx.type = "text"; hx.maxLength = 7; hx.placeholder = "#RRGGBB"; hx.spellcheck = false; hx.title = "Code hexa : s'applique des le 6e caractere";
    hx.addEventListener("input", function () {
      var v = this.value.trim().replace(/^#/, "");
      if (/^[0-9a-fA-F]{6}$/.test(v)) { this.classList.remove("bad"); setColorLive(k, "#" + v); }
      else this.classList.toggle("bad", v.length > 0 && !/^[0-9a-fA-F]{0,5}$/.test(v));
    });
    hx.addEventListener("change", function () {
      var h = normHex(this.value);
      if (h) setColorLive(k, h); else toast("Code hexa invalide (ex. #FFD11A).", true);
      syncEditors();
    });
    row.appendChild(hx);
    w.appendChild(row);
    return w;
  }
  function colorGroup(keys) {
    var g = group("Couleurs"), cols = el("div", "cols"); cols.style.flex = "1 1 100%";
    keys.forEach(function (k) { cols.appendChild(colorEditor(k)); });
    g.appendChild(cols);
    var pq = el("div", "palquick");
    palAll().forEach(function (p) {
      var b = btn("", "Palette " + p[0], function () { hexSet("c1", p[1], 1); hexSet("c2", p[2], 1); hexSet("acc", p[3], 1); syncMirrors(); toast("Palette " + p[0]); }, "palq");
      var dots = el("i"); [p[1], p[2], p[3]].forEach(function (h) { var d = el("b"); d.style.background = h; dots.appendChild(d); });
      b.append(dots, document.createTextNode(p[0])); pq.appendChild(b);
    });
    g.appendChild(pq);
    syncEditors();
    return g;
  }
  function syncMirrors() { syncEditors(); $$("[data-mirror]", root).forEach(function (c) { c.value = colIn(c.dataset.mirror).value; var s = c.parentNode.querySelector("small"); if (s) s.textContent = c.value.toUpperCase(); }); }
  function renderSheet() {
    var f = S.f, vi = S.vi, a = actOf(f, vi), m = metaOf(a);
    S.act = a; S.getters = null; S.tok++;
    parkFields();
    var box = $("#shFields"); box.innerHTML = "";
    $("#shTip").textContent = m.tip || (f.sel ? "Sélectionne d'abord le calque dans la timeline, puis applique." : "");
    // variantes
    var vb = $("#shVars"); vb.innerHTML = "";
    if (f.v) {
      var vl = el("label", "flab", "Variante"), vs = el("select"); vs.id = "shVarSel"; vl.htmlFor = "shVarSel";
      f.v.forEach(function (v, i) { var op = el("option", "", v.l); op.value = String(i); vs.appendChild(op); });
      vs.value = String(vi);
      vs.addEventListener("change", function () { S.vi = parseInt(vs.value, 10) || 0; store("var_" + fxId(f), String(S.vi)); renderSheet(); });
      var vw = el("div", "varpick"); vw.append(vl, vs); vb.appendChild(vw);
    }
    // reglages du moteur (fenetre propre a l'effet)
    if (m.ask && /^v2_/.test(a)) {
      var g0 = group("Réglages de l'effet"); g0.id = "shAsk"; g0.appendChild(el("div", "skel")); g0.appendChild(el("div", "skel")); box.appendChild(g0);
      probe(a, argOf(f, vi));
    }
    var used = {}; m.f.forEach(function (k) { used[k] = 1; });
    if (m.sfx) used.sfx = 1;
    var any = false;
    FGROUPS.forEach(function (G) {
      var keys = G[1].filter(function (k) { return used[k]; });
      if (!keys.length) return;
      any = true;
      if (G[0] === "Couleurs") { box.appendChild(colorGroup(keys)); return; }
      var g = group(G[0]); g.dataset.g = G[0];
      keys.forEach(function (k) { var fl = $('#fstore .fld[data-f="' + k + '"]', root); if (fl) g.appendChild(fl); });
      if (keys.length === 1 && g.querySelector(".flab")) g.firstChild.remove();   // un seul champ : son libelle suffit
      box.appendChild(g);
    });
    if (!any && !(m.ask && /^v2_/.test(a))) box.appendChild(el("p", "sh-none", advMode() ? "Pas de réglage propre à cet effet : règle-le avec « Mouvement & placement » ci-dessous." : "Pas de réglage propre à cet effet : clique Appliquer."));
    if (advMode()) { plusGroup(box, fxId(f), a); genGroup(box, fxId(f)); } else box.appendChild(advHint());
  }
  function probe(a, arg) {
    var tok = S.tok, p = {}; if (arg) for (var k in arg) p[k] = arg[k]; p.probe = 1;
    evalScript("MKX_run(" + JSON.stringify(a) + "," + JSON.stringify(JSON.stringify(gather(p))) + ")", function (r) {
      if (tok !== S.tok) return;
      var res = parse(r), g = $("#shAsk"); if (!g) return;
      if (res.ask) { showAsk(res.ask); return; }
      $$(".skel", g).forEach(function (x) { x.remove(); });
      var msg = res.err || "Réglages indisponibles.";
      if (/compo/i.test(msg)) msg = "Ouvre une composition (clique dans sa timeline) pour voir les réglages de cet effet.";
      g.appendChild(el("p", "sh-err", msg));
      g.appendChild(btn("Réessayer", "", function () { renderSheet(); }));
    });
  }
  function showAsk(ask) {
    var g = $("#shAsk");
    if (!g) { g = group("Réglages de l'effet"); g.id = "shAsk"; $("#shFields").insertBefore(g, $("#shFields").firstChild); }
    g.innerHTML = ""; g.appendChild(el("span", "label", "Réglages de l'effet"));
    if (ask.intro) g.appendChild(el("p", "hint", ask.intro));
    if (S.pile >= 0 && PILE[S.pile] && PILE[S.pile].opts) { var po = PILE[S.pile].opts; ask.fields.forEach(function (fd) { if (po[fd.k] !== undefined && fd.t !== "list") fd.d = po[fd.k]; }); }
    S.getters = askFields(g, ask.fields);
    // le texte / la police de l'effet sont deja dans ses reglages : on retire les doublons
    var hasT = ask.fields.some(function (x) { return x.t === "text" || x.t === "list"; }), hasF = ask.fields.some(function (x) { return x.t === "font"; });
    [["text", hasT, "Texte"], ["font", hasF, "Police"]].forEach(function (d) {
      if (!d[1]) return; var fl = $('#shFields .fld[data-f="' + d[0] + '"]', root); if (!fl) return;
      var gg = fl.parentNode; $("#fstore").appendChild(fl); if (gg && gg.querySelectorAll(".fld").length === 0) gg.remove();
    });
  }
  function openFx(f, pileIdx) {
    S.f = f; S.pile = (pileIdx === undefined || pileIdx === null) ? -1 : pileIdx; S.vi = S.pile >= 0 && PILE[S.pile] ? (PILE[S.pile].vi || 0) : varIdx(f);
    $("#shApply").textContent = S.pile >= 0 ? "Enregistrer dans la pile" : "Appliquer";
    $("#shTitleTag").textContent = S.pile >= 0 ? "Réglages pour la pile (effet " + (S.pile + 1) + ")" : "";
    var sh = $("#sheet"); sh.classList.remove("out"); sh.hidden = false; document.body.classList.add("sheet-on");
    $("#shName").textContent = f.n; $("#shCat").textContent = catName(f.c) + (f.v ? "  ·  " + f.v.length + " variantes" : "");
    $("#shFav").classList.toggle("on", getList("favs").indexOf(fxId(f)) >= 0);
    var md = $("#shMedia"); md.innerHTML = "";
    if (f.css) { var pv = el("i", "pv pv-" + f.css); pv.style.position = "absolute"; pv.style.left = pv.style.top = "0"; pv.style.width = pv.style.height = "100%"; md.appendChild(pv); }
    else {
      md.appendChild(el("span", "glyph", glyphOf(f)));
      var im = el("img"); im.alt = ""; im.src = thumbOf(f); im.onerror = function () { this.remove(); }; md.appendChild(im);
      if (f.img) { var v = el("video"); v.muted = true; v.loop = true; v.autoplay = true; v.setAttribute("playsinline", ""); v.src = "img/fx/" + f.img + ".webm"; v.onerror = function () { this.remove(); }; md.appendChild(v); }
    }
    renderSheet(); refreshTarget();
    $("#shBody").scrollTop = 0;
    setTimeout(function () { $("#shApply").focus(); }, 30);
  }
  function closeFx() {
    if (!S.f) return;
    S.f = null; S.tok++; var sh = $("#sheet"); document.body.classList.remove("sheet-on");
    sh.classList.add("out");
    setTimeout(function () { if (S.f) return; parkFields(); sh.hidden = true; sh.classList.remove("out"); $("#shMedia").innerHTML = ""; $("#shFields").innerHTML = ""; }, 240);
  }
  function applyFx() {
    var f = S.f; if (!f) return;
    if (S.pile >= 0 && PILE[S.pile]) {   // v7.6 : on garde les reglages pour la pile
      var it = PILE[S.pile], mm = metaOf(actOf(f, S.vi)), g0 = gather({}), base = {}, keys = mm.f.concat(["c1", "c2", "acc", "sfxauto"]);
      keys.forEach(function (k) { if (k === "sfx") k = "sfxauto"; if (g0[k] !== undefined) base[k] = g0[k]; });
      if (base.text !== undefined) base.lines = g0.lines; if (mm.f.indexOf("speakers") >= 0) base.speakers = g0.speakers;
      it.vi = S.vi; it.n = labelOf(f, S.vi); it.opts = S.getters ? readGetters(S.getters) : null; it.base = base; it.gen = genRead(fxId(f));
      pileSave(); closeFx(); toast("Réglages enregistrés dans la pile"); return;
    }
    var vi = S.vi, a = actOf(f, vi), arg = argOf(f, vi), extra = {};
    if (arg) for (var k in arg) extra[k] = arg[k];
    if (S.getters) extra.opts = readGetters(S.getters);
    var gv = genRead(fxId(f)); if (gv) extra.gen = gv;
    runAct(a, extra, labelOf(f, vi), $("#shApply"), function (res) { if (res.ok) { pushRecent(fxId(f)); closeFx(); } });
  }
  // v7.0 : "Mouvement & placement" : memes reglages pour tous les effets (appliques par le moteur apres l'effet), memorises par effet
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
  function advMode() { return load("advmode") === "1"; }
  function advHint() {
    var p = el("p", "advhint"); p.append(document.createTextNode("Réglages précis (vitesse, intensité, position, taille…) : "));
    var b = btn("passer en mode avancé", "", function () { store("advmode", "1"); syncAdv(); if (S.f) renderSheet(); }, "linkbtn"); p.appendChild(b); return p;
  }
  function syncAdv() { var t = $("#bAdv"); if (t) { t.classList.toggle("on", advMode()); t.setAttribute("aria-pressed", advMode() ? "true" : "false"); t.title = advMode() ? "Mode avancé (clic : mode simple)" : "Mode simple (clic : mode avancé)"; } }
  // rendus "Nouveau" : proposes seulement en mode avance ; l'animation et l'apercu d'origine restent le choix par defaut
  var PLUS = { v2_n8_braises: 1, v2_b_paillettes: 1, confettis: 1, etincelles: 1, v2_b_flare: 1, v2_b_eclair: 1, v2_n8_projecteurs: 1, v2_tr_eau: 1, v2_n8_logo: 1, v2_b_neon: 1, v2_craie: 1, carte: 1, v2_doc_commentaire: 1, v2_doc_tweet: 1, chat: 1, chatsolo: 1, musique: 1, v2_vi_cta: 1, v2_n8_recherche: 1, v2_m9_sms: 1, v2_m9_insta: 1 };
  function plusGroup(box, id, act) {
    var seul = act === "v2_vieilecran2", v = genLoad(id); if (!PLUS[act] && !seul) return;
    var g = el("div", "fgroup plusg"); g.appendChild(el("span", "label", seul ? "Aperçu" : "Rendu"));
    var vd = el("video"); vd.muted = true; vd.loop = true; vd.autoplay = true; vd.setAttribute("playsinline", ""); vd.src = "img/plus/" + act + ".webm";
    vd.onerror = function () { vd.style.display = "none"; };
    if (!seul) {
      var row = el("div", "plusrow"); [["D'origine", 0], ["Nouveau", 1]].forEach(function (x) {
        var b = el("button", "", x[0]); b.type = "button";
        b.addEventListener("click", function () { var w = genLoad(id); w.rendu = x[1]; store("gen_" + id, JSON.stringify(w)); $$("button", row).forEach(function (q) { q.setAttribute("aria-pressed", q === b ? "true" : "false"); }); vd.classList.toggle("off", !x[1]); });
        b.setAttribute("aria-pressed", (v.rendu === 1 ? 1 : 0) === x[1] ? "true" : "false"); row.appendChild(b);
      }); g.appendChild(row); vd.classList.toggle("off", v.rendu !== 1);
    }
    g.appendChild(vd); if (!seul) g.appendChild(el("p", "hint", "Vidéo : aperçu du nouveau rendu. D'origine garde l'animation actuelle.")); box.appendChild(g);
  }
  function genLoad(id) { try { return JSON.parse(load("gen_" + id) || "{}"); } catch (e) { return {}; } }
  function genRead(id) {   // seulement ce qui differe des valeurs par defaut (rien en mode simple)
    if (!advMode()) return null;
    var v = genLoad(id), o = {}, any = false;
    GEN_F.forEach(function (f) { if (v[f.k] !== undefined && v[f.k] !== f.d && !(typeof f.d === "number" && isNaN(v[f.k]))) { o[f.k] = v[f.k]; any = true; } });
    if (v.rendu === 1) { o.rendu = 1; any = true; }
    if (o.mb !== undefined) o.mb = o.mb === 1 ? true : (o.mb === 2 ? false : null);
    return any ? o : null;
  }
  function genGroup(box, id) {
    var v = genLoad(id), g = el("div", "fgroup gen"), head = el("button", "genhead"); head.type = "button";
    var mod = !!genRead(id);
    head.append(el("span", "label", "Mouvement & placement"), el("span", "gentag", mod ? "modifié" : "par défaut"), el("span", "chev", "▾"));
    var body = el("div", "genbody"), fields = GEN_F.map(function (f) { var c = {}; for (var k in f) c[k] = f[k]; if (v[f.k] !== undefined) c.d = v[f.k]; return c; });
    var get = askFields(body, fields);
    var save = function () { var nv = readGetters(get), rv = genLoad(id).rendu; if (rv !== undefined) nv.rendu = rv; store("gen_" + id, JSON.stringify(nv)); var md = !!genRead(id); head.querySelector(".gentag").textContent = md ? "modifié" : "par défaut"; g.classList.toggle("mod", md); };
    body.addEventListener("change", save); body.addEventListener("input", save);
    var rs = btn("Remettre par défaut", "", function () { store("gen_" + id, genLoad(id).rendu === 1 ? '{"rendu":1}' : "{}"); var nb = el("div"); genGroup(nb, id); g.replaceWith(nb.firstChild); }, "linkbtn");
    body.appendChild(rs);
    body.appendChild(el("p", "hint", "S'applique à tous les effets : la vitesse et l'intensité changent les images clés ajoutées ; position, taille, rotation et opacité s'appliquent aux calques créés par l'effet."));
    var open = load("genopen") === "1" || mod; g.classList.toggle("open", open); g.classList.toggle("mod", mod);
    head.addEventListener("click", function () { var o = !g.classList.contains("open"); g.classList.toggle("open", o); store("genopen", o ? "1" : "0"); });
    g.append(head, body); box.appendChild(g);
  }
  // ------------------------------------------------------------ v7.6 : PILE D'EFFETS (cocher plusieurs effets, les ordonner, les appliquer d'un coup)
  // un element : { id (carte), vi (variante), n (nom), on (actif), opts (reglages de sa fenetre), gen (Mouvement & placement), base (texte, police, couleurs, duree...) }
  var PILE = []; try { PILE = JSON.parse(load("pile") || "[]") || []; } catch (e) { PILE = []; }
  function pileSave() { store("pile", JSON.stringify(PILE)); paintPile(); markPicks(); }
  function pileHas(id) { for (var i = 0; i < PILE.length; i++) if (PILE[i].id === id) return i; return -1; }
  function pileToggle(f) {
    var id = fxId(f), i = pileHas(id), vi = varIdx(f);
    if (i >= 0) PILE.splice(i, 1); else PILE.push({ id: id, vi: vi, n: labelOf(f, vi), on: true, opts: null, gen: null, base: null });
    pileSave(); if (i < 0 && PILE.length === 1) { $("#pilePanel").hidden = false; store("pileopen", "1"); paintPile(); }
  }
  function markPicks() { $$(".fxcard", root).forEach(function (b) { var on = pileHas(b.dataset.id) >= 0, k = b.querySelector(".pick"); b.classList.toggle("picked", on); if (k) { k.setAttribute("aria-checked", on ? "true" : "false"); k.textContent = on ? "✓" : ""; } }); }
  function pileItemParams(it) {
    var f = fxById(it.id); if (!f) return null;
    var vi = (f.v && it.vi >= 0 && it.vi < f.v.length) ? it.vi : 0, x = {}, arg = argOf(f, vi), k;
    if (arg) for (k in arg) x[k] = arg[k];
    if (it.base) for (k in it.base) x[k] = it.base[k];
    if (it.opts) x.opts = it.opts;
    var gv = it.gen || (advMode() ? genRead(it.id) : null); if (gv) x.gen = gv;
    return { a: actOf(f, vi), n: it.n, x: x };
  }
  function pileApply() {
    var items = []; PILE.forEach(function (it) { if (!it.on) return; var p = pileItemParams(it); if (p) items.push(p); });
    if (!items.length) { toast("Coche au moins un effet actif dans la pile.", true); return; }
    runAct("pile", { items: items }, "Pile (" + items.length + " effets)", $("#pileGo"), function (res) { if (res.ok) PILE.forEach(function (it) { if (it.on) pushRecent(it.id); }); });
  }
  function paintPile() {
    var bar = $("#pileBar"), list = $("#pileList"); if (!bar) return;
    bar.hidden = !PILE.length; document.body.classList.toggle("pile-on", !!PILE.length);
    var nOn = PILE.filter(function (it) { return it.on; }).length;
    $("#pileCount").textContent = PILE.length + " effet" + (PILE.length > 1 ? "s" : "") + (nOn !== PILE.length ? " · " + nOn + " actif" + (nOn > 1 ? "s" : "") : "");
    list.innerHTML = "";
    PILE.forEach(function (it, i) {
      var f = fxById(it.id), row = el("li", "pitem" + (it.on ? "" : " off"));
      var tg = el("input"); tg.type = "checkbox"; tg.checked = !!it.on; tg.id = "pon" + i; tg.title = "Activer / desactiver"; tg.addEventListener("change", function () { it.on = tg.checked; pileSave(); });
      var nm = el("label", "pname"); nm.htmlFor = tg.id; nm.append(el("b", "", (i + 1) + ". "), document.createTextNode(it.n || (f ? f.n : it.id)));
      if (!f) nm.appendChild(el("small", "", " (effet introuvable)"));
      else if (it.opts || it.base || it.gen) nm.appendChild(el("small", "", " · réglé"));
      var ac = el("span", "pacts");
      ac.append(btn("Régler", "Ouvrir la fenêtre de cet effet pour la pile", function () { if (f) openFx(f, i); }, "mini wide"),
        btn("↑", "Monter", function () { if (i > 0) { PILE.splice(i - 1, 0, PILE.splice(i, 1)[0]); pileSave(); } }, "mini"),
        btn("↓", "Descendre", function () { if (i < PILE.length - 1) { PILE.splice(i + 1, 0, PILE.splice(i, 1)[0]); pileSave(); } }, "mini"),
        btn("✕", "Retirer de la pile", function () { PILE.splice(i, 1); pileSave(); }, "mini del"));
      row.append(tg, nm, ac); list.appendChild(row);
    });
    $("#pilePanel").hidden = !PILE.length || load("pileopen") === "0";
    $("#pileToggle").setAttribute("aria-expanded", $("#pilePanel").hidden ? "false" : "true");
  }
  function setupPile() {
    $("#pileToggle").addEventListener("click", function () { var p = $("#pilePanel"); p.hidden = !p.hidden; store("pileopen", p.hidden ? "0" : "1"); paintPile(); });
    $("#pileGo").addEventListener("click", pileApply);
    $("#pileClear").addEventListener("click", function () { PILE = []; pileSave(); toast("Pile vidée"); });
    paintPile(); markPicks();
  }
  function setupSheet() {
    $("#shBack").addEventListener("click", closeFx);
    $("#shCancel").addEventListener("click", closeFx);
    $("#shApply").addEventListener("click", applyFx);
    $("#shFav").addEventListener("click", function () { if (S.f) this.classList.toggle("on", toggleFav(fxId(S.f))); });
    $("#sheet").addEventListener("keydown", function (e) {
      if (e.key === "Escape") { e.preventDefault(); closeFx(); }
      else if (e.key === "Enter" && (e.ctrlKey || (e.target.tagName !== "TEXTAREA" && e.target.tagName !== "BUTTON"))) { e.preventDefault(); applyFx(); }
    });
  }
  function markFavs2() {}
  function markFavs() { try { markPicks(); } catch (e) {} var fav = getList("favs"); $$(".fxcard", root).forEach(function (b) { b.classList.toggle("fav", fav.indexOf(b.dataset.id) >= 0); }); }
  function renderStrips() {
    [["favs", "#favBox", "#favCards"], ["recents", "#recBox", "#recCards"]].forEach(function (s) {
      var box = $(s[2]); box.innerHTML = "";
      var ids = getList(s[0]).filter(function (id) { return !!fxById(id); });
      ids.forEach(function (id) { box.appendChild(makeCard(fxById(id))); });
      $(s[1]).hidden = !ids.length || !!$("#q").value.trim();
    });
    try { markPicks(); } catch (e) {}
  }
  function renderLib() {
    $$("details.cat", root).forEach(function (d) {
      var box = d.querySelector(":scope > .cards"); if (!box) return;
      box.innerHTML = "";
      FX.forEach(function (f) { if (f.c === d.dataset.cat) box.appendChild(makeCard(f)); });
    });
    $$("details.cat", root).forEach(function (d) {
      var n = d.querySelectorAll(":scope > .cards > .fxcard").length, s = d.querySelector(":scope > summary .n");
      if (s) s.textContent = n ? " " + n : "";
      var key = "open_" + d.dataset.cat, o = load(key);
      if (o !== null) d.open = o === "1";
      d.addEventListener("toggle", function () { if (!$("#q").value.trim()) store(key, d.open ? "1" : "0"); });
    });
    renderStrips();
  }
  function filterLib() {
    var q = norm($("#q").value.trim()), any = false;
    $$("details.cat", root).forEach(function (d) {
      var cards = d.querySelectorAll(":scope > .cards > .fxcard"), hit = 0;
      Array.prototype.forEach.call(cards, function (b) {
        var f = fxById(b.dataset.id), ok = !q || norm(f.n + " " + f.k + " " + d.querySelector("summary").textContent).indexOf(q) >= 0;
        b.hidden = !ok; if (ok) hit++;
      });
      var formHit = d.classList.contains("form") && q && norm(d.textContent).indexOf(q) >= 0;
      d.hidden = !!q && !hit && !formHit;
      if (q) d.open = hit > 0 || formHit; else { var o = load("open_" + d.dataset.cat); d.open = o === "1"; }
      if (hit || formHit) any = true;
    });
    $("#noRes").hidden = !q || any;
    renderStrips();
  }
  // cible : compo active + selection (le panneau indique ou l'effet va s'appliquer)
  var tgtT = null;
  function refreshTarget() {
    evalScript("MKX_run('cible','{}')", function (r) {
      var res = parse(r), el = $("#shTarget"); if (!el) return;
      if (!res.ok) { el.textContent = "Cible : aucune compo ouverte (clique dans une timeline)"; el.classList.add("warn"); return; }
      el.classList.remove("warn");
      el.textContent = "Cible : " + res.comp + "  ·  " + (res.n ? res.n + " calque" + (res.n > 1 ? "s" : "") + " sélectionné" + (res.n > 1 ? "s" : "") : "aucun calque sélectionné") + "  ·  " + res.t;
    });
  }

  // palette : hexa, pipette, historique, palettes enregistrees
  var NOMS = { c1: "Couleur 1", c2: "Couleur 2", acc: "Accent" };
  var PAL_BASE = [["Violet Signal", "#1A1030", "#7B2FF7", "#FFC800"], ["Game Boy", "#0F380F", "#306230", "#9BBC0F"],
    ["Pokémon N&B", "#151515", "#EDEDED", "#E63946"], ["Néon", "#0B0221", "#FF2BD6", "#00F0FF"], ["Monochrome", "#111111", "#5A5A5A", "#FFFFFF"]];
  function colIn(k) { return $('[data-k="' + k + '"]', root); }
  function hexShow(k) { var s = colIn(k), h = $('[data-hex="' + k + '"]', root); if (s && h) h.value = s.value.toUpperCase(); }
  function pushHist(v) {
    v = v.toUpperCase(); var h = getList("colhist"), i = h.indexOf(v);
    if (i >= 0) h.splice(i, 1); h.unshift(v); setList("colhist", h.slice(0, 12)); renderHist();
  }
  function hexSet(k, v, noHist) {
    var s = colIn(k); if (!s) return;
    s.value = v.toLowerCase(); s.dispatchEvent(new Event("change")); hexShow(k);
    if (!noHist) pushHist(v);
  }
  var PIPK = "acc";
  function renderHist() {
    var box = $("#colHist"); box.innerHTML = "";
    getList("colhist").forEach(function (v) {
      var c = document.createElement("button"); c.className = "chip"; c.style.background = v; c.title = v + " : clic = l'appliquer a " + NOMS[PIPK];
      c.addEventListener("click", function () { hexSet(PIPK, v); toast(NOMS[PIPK] + " = " + v); });
      box.appendChild(c);
    });
  }
  function palAll() { var u = {}; try { u = JSON.parse(load("palettes") || "{}"); } catch (e) {} var a = PAL_BASE.slice(); for (var k in u) a.push([k, u[k][0], u[k][1], u[k][2], 1]); return a; }
  function renderPals(keep) {
    var s = $("#palSel"); s.innerHTML = "<option value=''>(choisir...)</option>";
    palAll().forEach(function (p) { var o = document.createElement("option"); o.value = p[0]; o.textContent = p[0] + (p[4] ? "" : "  (fournie)"); s.appendChild(o); });
    s.value = keep || "";
  }
  function setupPalette() {
    ["c1", "c2", "acc"].forEach(function (k) {
      var s = colIn(k), h = $('[data-hex="' + k + '"]', root), b = $('[data-pip="' + k + '"]', root);
      s.addEventListener("input", function () { hexShow(k); });
      s.addEventListener("change", function () { PIPK = k; });
      h.addEventListener("input", function () { var v = this.value.trim().replace(/^#/, ""); if (/^[0-9a-fA-F]{6}$/.test(v)) setColorLive(k, "#" + v); });
      var lb = s.closest("label"); if (lb) lb.addEventListener("click", function (e) { e.preventDefault(); h.focus(); h.select(); });   // plus de sélecteur natif
      h.addEventListener("change", function () {
        var v = this.value.trim().replace(/^#/, "");
        if (/^[0-9a-fA-F]{3}$/.test(v)) v = v.charAt(0) + v.charAt(0) + v.charAt(1) + v.charAt(1) + v.charAt(2) + v.charAt(2);
        if (!/^[0-9a-fA-F]{6}$/.test(v)) { toast("Code hexa invalide : 6 caractères 0-9 / A-F (ex. #FFD11A).", true); hexShow(k); return; }
        hexSet(k, "#" + v); toast(NOMS[k] + " = #" + v.toUpperCase());
      });
      b.addEventListener("click", function () { pipette(k); });
      $('[data-sw="' + k + '"]', root).addEventListener("click", function () { PIPK = k; renderHist(); });
      hexShow(k);
    });
    renderHist(); renderPals();
    $("#palSel").addEventListener("change", function () {
      var n = this.value; if (!n) return;
      palAll().forEach(function (p) { if (p[0] === n) { hexSet("c1", p[1], 1); hexSet("c2", p[2], 1); hexSet("acc", p[3], 1); toast("Palette " + n + " appliquée"); } });
    });
    $("#palSave").addEventListener("click", function () {
      var n = $("#palName").value.trim() || ("Palette " + (Object.keys(JSON.parse(load("palettes") || "{}")).length + 1));
      var u = {}; try { u = JSON.parse(load("palettes") || "{}"); } catch (e) {}
      u[n] = [colIn("c1").value.toUpperCase(), colIn("c2").value.toUpperCase(), colIn("acc").value.toUpperCase()];
      store("palettes", JSON.stringify(u)); renderPals(n); toast("Palette « " + n + " » enregistrée");
    });
    $("#palDel").addEventListener("click", function () {
      var n = $("#palSel").value, u = {}; try { u = JSON.parse(load("palettes") || "{}"); } catch (e) {}
      if (!n || !u[n]) { toast("Choisis une de TES palettes (les palettes fournies ne se suppriment pas).", true); return; }
      delete u[n]; store("palettes", JSON.stringify(u)); renderPals(); toast("Palette « " + n + " » supprimée");
    });
    $("#pipRead").addEventListener("click", function () { pipetteAE(PIPK); });
    $("#pipCancel").addEventListener("click", function () { evalScript("MKX_run('pipetteAnnule','{}')"); $("#pipStep").hidden = true; });
  }
  // pipette : 1) pipette de l'ecran (Chromium, 1 clic, n'importe ou sur l'ecran) si disponible
  //           2) sinon pipette native d'After Effects via un calque d'aide (lit l'image affichee, effets compris)
  function pipette(k) {
    PIPK = k; renderHist();
    if (window.EyeDropper) {
      try {
        new window.EyeDropper().open().then(function (r) { if (r && r.sRGBHex) { hexSet(k, r.sRGBHex); toast(NOMS[k] + " = " + r.sRGBHex.toUpperCase()); } })["catch"](function () {});
        return;
      } catch (e) {}
    }
    pipetteAE(k);
  }
  function pipetteAE(k) {
    evalScript("MKX_run('pipette','{}')", function (r) {
      var res = parse(r);
      if (!res.ok) { toast(res.err || "Pipette indisponible.", true); return; }
      if (res.step === 1) { $("#pipMsg").textContent = res.msg; $("#pipStep").hidden = false; return; }
      $("#pipStep").hidden = true;
      if (res.hex) { hexSet(k, res.hex); toast(NOMS[k] + " = " + res.hex); }
    });
  }
  // preréglages : tous les champs data-k
  function presetsAll() { try { return JSON.parse(load("presets") || "{}"); } catch (e) { return {}; } }
  function renderPresets(keep) {
    var s = $("#preSel"), o = presetsAll(); s.innerHTML = "<option value=''>(choisir...)</option>";
    Object.keys(o).forEach(function (n) { var op = document.createElement("option"); op.value = n; op.textContent = n; s.appendChild(op); });
    s.value = keep || "";
  }
  function setupPresets() {
    renderPresets();
    $("#preSel").addEventListener("change", function () {
      var n = this.value, o = presetsAll()[n]; if (!o) return;
      $$("[data-k]", root).forEach(function (el) {
        var v = o[el.dataset.k]; if (v === undefined || (el.tagName === "SELECT" && el.id)) return;
        if (el.type === "checkbox") el.checked = !!v; else el.value = v;
        el.dispatchEvent(new Event("change"));
      });
      ["c1", "c2", "acc"].forEach(hexShow); mountFontField(); toast("Preréglage « " + n + " » chargé");
    });
    $("#preSave").addEventListener("click", function () {
      var n = $("#preName").value.trim() || $("#preSel").value || ("Réglage " + (Object.keys(presetsAll()).length + 1));
      var o = presetsAll(), v = {};
      $$("[data-k]", root).forEach(function (el) { if (el.tagName === "SELECT" && el.id) return; v[el.dataset.k] = el.type === "checkbox" ? el.checked : el.value; });
      o[n] = v; store("presets", JSON.stringify(o)); renderPresets(n); toast("Preréglage « " + n + " » enregistré");
    });
    $("#preDel").addEventListener("click", function () {
      var n = $("#preSel").value, o = presetsAll(); if (!n || !o[n]) { toast("Choisis d'abord un preréglage.", true); return; }
      delete o[n]; store("presets", JSON.stringify(o)); renderPresets(); toast("Preréglage « " + n + " » supprimé");
    });
  }

  function bootAE() {
    root = $("#ae"); PREFIX = "mk.ae."; root.hidden = false;
    if (load("txt67") === null) { store("text", ""); store("txt67", "1"); }   // v6.7 : plus de texte d'exemple
    restore();
    var file = extPath + "/host/VioletCypher.jsx";
    evalScript("$.global.MK_HEADLESS=true; try{$.evalFile(new File(" + JSON.stringify(extPath + "/host/up_core.jsx") + "));}catch(e0){} try{$.evalFile(new File(" + JSON.stringify(extPath + "/host/vc_plus.jsx") + "));}catch(e1){} try{$.evalFile(new File(" + JSON.stringify(extPath + "/host/vc_jeux.jsx") + "));}catch(e2){} try{$.evalFile(new File(" + JSON.stringify(file) + "));}catch(e){} (typeof MKX_run=='function')?MKX_version():'ERR'", function (r) {
      if (!r || r === "ERR" || r === "EvalScript error.") { toast("Violet Cypher : impossible de charger le script hote (" + file + ")", true); return; }
      $("#ver").textContent = /^V/.test(r) ? "UltraViolet " + r : "v" + r;
      lib("libList");
      loadFonts(mountFontField);
      pk("pkList");
      refreshTarget();
    });
    renderLib();
    $("#q").addEventListener("input", filterLib);
    $("#q").addEventListener("keydown", function (e) {
      if (e.key === "Escape") { this.value = ""; filterLib(); }
      if (e.key === "Enter") { var b = $("details.cat:not([hidden]) .fxcard:not([hidden])", root); if (b) b.click(); }
    });
    // palette / preréglages : popovers (un seul ouvert, clic ailleurs = ferme)
    var drawers = [["#bPal", "#dPal"], ["#bPre", "#dPre"]];
    var shut = function () { drawers.forEach(function (t) { $(t[1]).hidden = true; $(t[0]).classList.remove("on"); }); };
    drawers.forEach(function (t) {
      $(t[0]).addEventListener("click", function (e) { e.stopPropagation(); var was = !$(t[1]).hidden; shut(); if (!was) { $(t[1]).hidden = false; $(t[0]).classList.add("on"); } });
      $(t[1]).addEventListener("click", function (e) { e.stopPropagation(); });
    });
    $$("[data-close]", root).forEach(function (b) { b.addEventListener("click", shut); });
    document.addEventListener("click", function (e) { if (!e.target.closest || !e.target.closest(".drawer")) shut(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") shut(); });
    // barre du haut : se cache quand on descend, revient des qu'on remonte
    var lastY = 0, top = $("#top");
    window.addEventListener("scroll", function () {
      var y = window.pageYOffset || document.documentElement.scrollTop;
      if (y > lastY + 6 && y > 70) top.classList.add("up"); else if (y < lastY - 6 || y < 30) top.classList.remove("up");
      lastY = y;
    }, { passive: true });
    $("#q").addEventListener("focus", function () { top.classList.remove("up"); });
    setupSheet();
    setupPile();
    mountFontField();
    var bS = $("#bSlot"); if (bS) bS.addEventListener("click", function (e) {
      e.stopPropagation(); var fs = askFiles(false, "Image ou video pour le SLOT selectionne"); if (!fs.length) return;
      runAct("slotReplace", { path: fs[0], mode: "remplir" }, "Remplacer le slot", bS);
    });
    var bP = $("#bPr"); if (bP) bP.addEventListener("click", function (e) {
      e.stopPropagation();
      runAct("exportPremiere", {}, "Exporter vers Premiere", bP, function (res) {
        if (res && res.ok && window.confirm("Projet prêt pour Premiere :\n" + (res.path || "") + "\n\nOuvrir Premiere Pro maintenant ?")) runAct("openPremiere", { path: res.path || "" }, "Ouvrir Premiere", bP);
      });
    });
    var bA = $("#bAdv"); if (bA) bA.addEventListener("click", function (e) { e.stopPropagation(); store("advmode", advMode() ? "0" : "1"); syncAdv(); if (S.f) renderSheet(); toast(advMode() ? "Mode avancé : réglages précis visibles" : "Mode simple"); });
    syncAdv();
    setupPalette();
    setupPresets();
    // cible : actualisee au survol du panneau (pas de sondage permanent)
    root.addEventListener("mouseenter", function () { if (!S.f) return; clearTimeout(tgtT); tgtT = setTimeout(refreshTarget, 120); });
    // boutons des formulaires (RPG, Pokemon, Evolution, Export) : meme circuit que les cartes
    $$("[data-act]", root).forEach(function (b) {
      b.addEventListener("click", function () { runAct(b.dataset.act, b.dataset.arg ? JSON.parse(b.dataset.arg) : null, b.textContent.trim(), b); });
    });
    if ($("#bThumbs")) $("#bThumbs").addEventListener("click", function () {
      var acts = FX.filter(function (f) { return !f.css; }).map(function (f) { return { id: fxId(f).replace(/[^a-z0-9_]+/gi, "_"), a: f.a, arg: f.arg || null, sel: !!f.sel }; });
      var b = this; b.classList.add("busy"); toast("Génération des aperçus... (1 à 3 min, ne touche pas à AE)");
      evalScript("MKX_run('apercus'," + JSON.stringify(JSON.stringify(gather({ acts: acts }))) + ")", function (r) {
        b.classList.remove("busy");
        var res = parse(r);
        if (!res.ok) { toast(res.err || "Échec de la génération.", true); return; }
        toast(res.msg); renderLib(); filterLib();
      });
    });
    $$("[data-lib]", root).forEach(function (b) { b.addEventListener("click", function () { lib(b.dataset.lib); }); });
    // Pokemon : recherche dans le catalogue de tes packs
    $$("[data-pk]", root).forEach(function (b) { b.addEventListener("click", function () { pk(b.dataset.pk); }); });
    var pkT = {};
    [["qO", "pko"], ["qJ", "pkj"]].forEach(function (a) {
      $("#" + a[0]).addEventListener("input", function () {
        clearTimeout(pkT[a[0]]);
        pkT[a[0]] = setTimeout(function () { pkSearch(a[1], $("#" + a[0]).value); }, 180);
      });
      $("#" + a[1]).addEventListener("change", function () { var s = $("#" + a[1]); store(a[1] + "_label", s.options[s.selectedIndex] ? s.options[s.selectedIndex].text : ""); pkThumbs(); });
    });
    ["pkter", "pkplat"].forEach(function (id) { $("#" + id).addEventListener("change", function () { store(id + "_i", String($("#" + id).selectedIndex)); pkThumbs(); }); });
    $$("#pkTabs button").forEach(function (b) { b.addEventListener("click", function () { pkCat(+b.dataset.cat); }); });
    $('[data-k="pkdlgmode"]', root).addEventListener("change", function () { pkTexte(parseInt(load("pkcat") || "0", 10)); });
    $("#pkstyle").addEventListener("change", function () {
      var s = $("#pkstyle"); pk("pkList", { style: s.value, reload: true, max: 5000 });
      toast("Style des sprites : " + s.options[s.selectedIndex].text);
    });
    pkCat(parseInt(load("pkcat") || "0", 10));
    ["pa", "pb"].forEach(function (id) {
      $("#" + id).addEventListener("change", function () {
        var sel = $("#" + id), name = sel.options[sel.selectedIndex] ? sel.options[sel.selectedIndex].text : "";
        store(id + "_name", name);
        var n = $(id === "pa" ? "#na" : "#nb"); n.value = name.toUpperCase(); store(id === "pa" ? "na" : "nb", n.value);
      });
    });
    $("#ter").addEventListener("change", function () { var s = $("#ter"); store("ter_name", s.options[s.selectedIndex].text); });
  }

  function fillSelect(sel, items, keep) {
    sel.innerHTML = "";
    items.forEach(function (t, i) { var o = document.createElement("option"); o.textContent = t; o.value = i; sel.appendChild(o); });
    if (!items.length) { var o = document.createElement("option"); o.textContent = "(vide : mets des PNG dans Persos)"; sel.appendChild(o); }
    var i = items.indexOf(keep); sel.selectedIndex = i >= 0 ? i : 0;
  }
  function lib(action) {
    evalScript("MKX_run(" + JSON.stringify(action) + ",'{}')", function (r) {
      var res = parse(r);
      if (!res.ok) { if (res.err) toast(res.err, true); return; }
      if (!res.persos) return;
      $("#libPath").textContent = res.root; $("#libPath").title = res.root;
      fillSelect($("#pa"), res.persos, load("pa_name") || res.persos[0]);
      fillSelect($("#pb"), res.persos, load("pb_name") || res.persos[1]);
      var ter = res.terrainNames.concat(res.terrains.map(function (t) { return "Image : " + t; }));
      fillSelect($("#ter"), ter, load("ter_name") || "Prairie");
      if (!$("#na").value && res.persos.length) $("#na").value = $("#pa").options[$("#pa").selectedIndex].text.toUpperCase();
      if (!$("#nb").value && res.persos.length) $("#nb").value = $("#pb").options[$("#pb").selectedIndex].text.toUpperCase();
      if (action !== "libList") toast(res.persos.length + " perso(s), " + res.terrains.length + " terrain(s) image");
    });
  }

  function pkFillSel(sel, items, keepLabel) {
    sel.innerHTML = "";
    items.forEach(function (it) { var o = document.createElement("option"); o.textContent = it.label; o.value = it.i; if (it.png) o.dataset.png = it.png; sel.appendChild(o); });
    if (!items.length) { var o = document.createElement("option"); o.textContent = "(aucun resultat)"; o.value = -1; sel.appendChild(o); }
    var k = -1; items.forEach(function (it, i) { if (it.label === keepLabel) k = i; });
    sel.selectedIndex = k >= 0 ? k : 0;
  }
  function pkSearch(id, q) {
    evalScript("MKX_run('pkList'," + JSON.stringify(JSON.stringify({ q: q, max: 5000 })) + ")", function (r) {
      var res = parse(r); if (!res.ok) return;
      pkFillSel($("#" + id), res.items, load(id + "_label"));
      pkThumbs();
    });
  }
  // vignettes : PNG fixe du catalogue (jamais le GIF), plateforme choisie
  var PKROOT = "", PLATF = [];
  function fileUrl(rel) { return rel ? encodeURI("file:///" + (PKROOT + "/" + rel).replace(/\\/g, "/")).replace(/#/g, "%23") : ""; }
  function setThumb(img, rel) { if (rel) img.setAttribute("src", fileUrl(rel)); else img.removeAttribute("src"); }
  function pkThumbs() {
    ["pko", "pkj"].forEach(function (id, k) {
      var s = $("#" + id), o = s.options[s.selectedIndex];
      setThumb($(k ? "#thJ" : "#thO"), o && o.dataset.png ? o.dataset.png : "");
    });
    var pi = $("#pkplat").selectedIndex;
    setThumb($("#thP"), pi > 0 ? PLATF[pi - 1] : "");
  }
  // sous-categories Pokemon : Combat / Evolution / Individuel / Interface
  var PKLAB = [["Adversaire", "Joueur", "adv.", "joueur"], ["D\u00e9part", "Arriv\u00e9e", "d\u00e9part", "arriv\u00e9e"],
    ["Pok\u00e9mon (face)", "Pok\u00e9mon (dos)", "face", "dos"], ["Adversaire", "Joueur", "adv.", "joueur"]];
  // texte des boites (combat / evolution) : champs visibles en mode Personnalisee, exemples selon l'onglet
  var PKTXT = [
    { b1: "... entre en scene !", b2: "A toi de jouer, ... !", n1: "Nom adversaire", n2: "Nom joueur" },
    { b1: "Hein ? ... se met a briller...", b2: "... est devenu ... !", n1: "Nom depart", n2: "Nom arrivee" }
  ];
  function pkTexte(k) {
    var m = $('[data-k="pkdlgmode"]', root), perso = $("#pkdlgperso");
    if (!m || !perso) return;
    perso.hidden = m.value !== "texte";
    var t = PKTXT[k === 1 ? 1 : 0];
    $("#pkb1").placeholder = t.b1; $("#pkb2").placeholder = t.b2;
    $("#labN1").textContent = t.n1; $("#labN2").textContent = t.n2;
  }
  function pkCat(k) {
    k = (k >= 0 && k < 4) ? k : 0;
    pkTexte(k);
    $$("#pkTabs button").forEach(function (b) { b.classList.toggle("on", +b.dataset.cat === k); });
    $$('[data-pane="pk"] [data-cats]').forEach(function (el) { el.classList.toggle("hid", el.dataset.cats.split(" ").indexOf(String(k)) < 0); });
    $("#labO").textContent = PKLAB[k][0]; $("#labJ").textContent = PKLAB[k][1];
    $$(".shO").forEach(function (e) { e.textContent = PKLAB[k][2]; }); $$(".shJ").forEach(function (e) { e.textContent = PKLAB[k][3]; });
    store("pkcat", String(k));
  }
  function pk(action, prm) {
    evalScript("MKX_run(" + JSON.stringify(action) + "," + JSON.stringify(JSON.stringify(prm || {})) + ")", function (r) {
      var res = parse(r);
      if (!res.ok) { if (res.err) toast(res.err, true); $("#pkPath").textContent = "Catalogue introuvable : verifie Bureau\\Violet Cypher\\2 - Bibliotheque (ou bouton Dossier...)"; return; }
      if (!res.items) return;
      if (res.style && $("#pkstyle")) $("#pkstyle").value = res.style;
      $("#pkPath").textContent = res.root + "  (" + res.total + " Pokemon)"; $("#pkPath").title = res.root;
      PKROOT = res.root; PLATF = res.platFiles || [];
      pkFillSel($("#pko"), res.items, load("pko_label"));
      pkFillSel($("#pkj"), res.items, load("pkj_label"));
      var t = ["Auto (herbe / fond evolution)"].concat(res.terrains), pl = ["(aucune : deja dans le terrain)"].concat(res.plats);
      [["pkter", t], ["pkplat", pl]].forEach(function (a) {
        var sel = $("#" + a[0]); sel.innerHTML = "";
        a[1].forEach(function (x) { var o = document.createElement("option"); o.textContent = x; sel.appendChild(o); });
        var i = parseInt(load(a[0] + "_i") || "0", 10); sel.selectedIndex = (i >= 0 && i < a[1].length) ? i : 0;
      });
      pkThumbs();
      if (action !== "pkList") toast(res.total + " Pokemon, " + res.terrains.length + " terrains");
    });
  }

  // ------------------------------------------------------------ PREMIERE PRO
  var MG = { dir: "~/Downloads/Violet_Signal/Premiere/MOGRT", lut: "~/Downloads/Violet_Signal/Premiere/LUTs", files: [] };
  function bootPP() {
    root = $("#pp"); PREFIX = "mk.pp."; root.hidden = false;
    restore();
    MG.dir = load("mgdir") || MG.dir; MG.lut = load("lutdir") || MG.lut;
    var file = extPath + "/host/ppro.jsx";
    evalScript("try{$.evalFile(new File(" + JSON.stringify(file) + "));}catch(e){} (typeof MKP_list=='function')?'OK':'ERR'", function (r) {
      if (r !== "OK") { toast("Violet Cypher : impossible de charger le script hote Premiere.", true); return; }
      listMogrt();
    });
    $("#lutDir").textContent = "LUT : " + MG.lut;
    // plan de travail Premiere (v5.7)
    [["#ppPlan", "MKP_plan()"], ["#ppRushs", "MKP_rushs()"]].forEach(function (b) {
      $(b[0]).addEventListener("click", function () {
        var el = $(b[0]); el.classList.add("busy");
        evalScript(b[1], function (r) { el.classList.remove("busy"); var res = parse(r); if (res.ok) toast(res.msg); else if (res.err) toast(res.err, true); });
      });
    });
    $("#q").addEventListener("input", renderMogrt);
    $("#fmt").addEventListener("change", renderMogrt);
    $("#mgRefresh").addEventListener("click", listMogrt);
    $("#mgOpen").addEventListener("click", function () { evalScript("MKP_open(" + JSON.stringify(MG.dir) + ")"); });
    $("#mgChoose").addEventListener("click", function () {
      evalScript('MKP_choose("Dossier des modeles .mogrt")', function (r) { var res = parse(r); if (res.ok) { MG.dir = res.dir; store("mgdir", MG.dir); listMogrt(); } });
    });
    $("#lutChoose").addEventListener("click", function () {
      evalScript('MKP_choose("Dossier des LUT .cube")', function (r) { var res = parse(r); if (res.ok) { MG.lut = res.dir; store("lutdir", MG.lut); $("#lutDir").textContent = "LUT : " + MG.lut; } });
    });
    $("#lutInstall").addEventListener("click", function () {
      evalScript("MKP_luts(" + JSON.stringify(MG.lut) + ")", function (r) { var res = parse(r); toast(res.ok ? res.msg : (res.err || "Echec"), !res.ok); });
    });
  }
  function listMogrt() {
    evalScript("MKP_list(" + JSON.stringify(MG.dir) + ")", function (r) {
      var res = parse(r);
      if (!res.ok) { toast(res.err || "Lecture du dossier impossible", true); return; }
      MG.files = res.files || [];
      $("#mgDir").textContent = "MOGRT : " + res.dir; $("#mgDir").title = res.dir;
      renderMogrt();
      if (!MG.files.length) toast("Aucun modele : genere le pack depuis After Effects (onglet Premiere du panneau).", true);
    });
  }
  function renderMogrt() {
    var q = $("#q").value.trim().toLowerCase(), fmt = $("#fmt").value, box = $("#mogrts"), last = "";
    box.innerHTML = "";
    MG.files.filter(function (n) {
      return (!q || n.toLowerCase().indexOf(q) >= 0) && (!fmt || n.indexOf(fmt) >= 0);
    }).forEach(function (n) {
      var m = n.match(/^(?:MK )?(.*?)(?: (16x9|9x16))?$/), label = m[1], f = m[2] || "";
      var grp = label.split(" ")[0];
      if (grp !== last) { var g = document.createElement("div"); g.className = "group"; g.textContent = grp; box.appendChild(g); last = grp; }
      var b = document.createElement("button");
      b.innerHTML = "<span></span>" + (f ? "<em>" + f.replace("x", ":") + "</em>" : "");
      b.firstChild.textContent = label;
      b.title = "Inserer a la tete de lecture";
      b.addEventListener("click", function () {
        var p = gather();
        b.classList.add("busy");
        evalScript("MKP_insert(" + [MG.dir, n, String(p.track || 1), JSON.stringify(p)].map(function (x) { return JSON.stringify(x); }).join(",") + ")", function (r) {
          b.classList.remove("busy");
          var res = parse(r); toast(res.ok ? res.msg : (res.err || "Echec"), !res.ok);
        });
      });
      box.appendChild(b);
    });
  }

  // ------------------------------------------------------------ demarrage
  if (!cep && location.hash === "#ae") host = "AEFT";   // apercu dans un navigateur
  if (!cep && location.hash === "#pp") host = "PPRO";
  if (host === "AEFT") bootAE();
  else if (host === "PPRO") bootPP();
  else $("#nohost").hidden = false;
})();
