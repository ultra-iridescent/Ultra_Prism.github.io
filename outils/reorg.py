import io, os, re, json
X = os.path.join(os.environ["APPDATA"], "Adobe", "CEP", "extensions", "VioletCypher")
rd = lambda p: io.open(p, encoding="utf-8").read()
def wr(p, s): io.open(p, "w", encoding="utf-8", newline="").write(s)
G = {
 "titres": "chapitre titre titreligne titre3d v2_motpause v2_titrederriere v2_spoil v2_fin v2_n8_neon v2_n8_claque v2_n8_nom v2_n8_logo v2_n8_fin v2_n8_bandeau v2_n8_titrechiffre v2_n8_glitch v2_m9_tag v2_m9_anecdote v2_doc_cartontitre v2_b_hachures",
 "textes": "soustitres srt v2_craie v2_te_st_compression v2_te_st_pop v2_te_st_pop2 v2_te_st_rotate v2_te_st_slide v2_te_st_stretch v2_te_shake_doux v2_te_shake_heavy v2_te_shake_pulse v2_te_shake_epi v2_te_shake_rot v2_te_shake_zoom v2_te_loann v2_te_digits v2_te_countdown v2_te_ch_flicker v2_te_ch_counter v2_te_ch_rise v2_te_ch_slide v2_te_ch_highlight v2_tr_glowtexte v2_tr_ombretexte v2_n8_japonais v2_n8_lettres v2_b_tape v2_b_lettres v2_doc_commentaire filigrane",
 "anim": "pop glisse flotte v2_tr_fonduzoom v2_tr_zoomclean v2_b_entree3d v2_b_bascule v2_sk_pop v2_sk_floue v2_sk_balance v2_b_saccade",
 "camera": "secousse punch kenburns v2_sk_boom v2_sk_zoomsmooth v2_sk_dezoomsmooth v2_sk_paliers v2_sk_zoomcontinu v2_sk_dezoomcontinu v2_sk_secousse v2_sk_echo v2_sk_flashexpo v2_se_secousse v2_se_finzar v2_se_shakeblur v2_se_zone v2_se_swish1 v2_se_swish2 v2_se_swish3 v2_se_swish4 v2_se_swish5 v2_tr_zoomcote v2_tr_zoomcoteinv v2_tr_zoomfond v2_tr_petitesecousse v2_b_claque v2_b_zoomlent",
 "trans": "whip volet flash glitch pixel zoomradial tourbillon v2_carres v2_n8_intro v2_n8_flash v2_b_noir v2_b_flash v2_b_volet v2_b_flouradial v2_m9_mire",
 "looks": "look neon reflet rvb v2_eclat projecteur v2_vi_rainbow v2_vi_pixel v2_vi_deform v2_vi_rouge v2_vi_lumiere v2_vi_ombre v2_vi_omori v2_vi_shine v2_vi_ch_echo v2_vi_ch_focus v2_n8_karaoke v2_n8_braises v2_n8_projecteurs v2_n8_nb v2_b_chaud v2_b_flare v2_b_vignette v2_b_nb v2_b_assombrir v2_b_neon v2_b_clignote v2_b_traitlum v2_b_paillettes v2_m9_nb v2_tr_eau",
 "fonds": "fond v2_trame v2_papier v2_code v2_tr_papier v2_tr_fondrayures v2_tr_fonddents v2_tr_fonddollars v2_tr_fondvert v2_n8_jour v2_n8_nuit v2_n8_journuit v2_n8_spirale v2_b_rayons v2_b_fondpop",
 "cadres": "fenetre cartecadre sticker split grille v2_grilleappel pip cine blurfill remplir largeur v2_cases v2_parole v2_vieilecran v2_tr_devantderriere v2_tr_cadrecentre v2_tr_cadrebas v2_tr_coinpin v2_tf_cadre_basflou v2_tf_cadre_haut169 v2_tf_cadre_haut43 v2_vi_cadre v2_vi_rond v2_n8_triple v2_n8_sticker v2_n8_fenetre v2_n8_zigzag v2_n8_faceaface v2_n8_miniatures v2_m9_capture v2_m9_flash v2_m9_cadre v2_b_contour",
 "persos": "v2_aura v2_tr_chibicote v2_tr_chibicoteinv v2_tr_chibipop v2_tr_chibicentre v2_tr_chibidiag v2_n8_chibi v2_n8_expressions v2_n8_lance v2_n8_panneau v2_n8_yeux v2_b_yeux v2_m9_trombi",
 "react": "impact v2_onomatopee v2_emote_colere v2_emote_sueur v2_emote_etoiles v2_emote_rougir v2_emote_exclamation v2_emote_question v2_emote_png v2_menace lignes confettis etincelles v2_fumee vitre cercle fleche v2_fleche censurepixel censureflou censurenoir arret coche croix v2_vi_good1 v2_vi_good2 v2_vi_good3 v2_vi_good4 v2_vi_good5 v2_vi_bad1 v2_vi_bad2 v2_vi_bad3 v2_vi_bad4 v2_vi_bad5 v2_b_eclair v2_b_etoiles v2_b_bulle v2_n8_neonschema",
 "infos": "chat chatsolo v2_recap progression carte musique v2_vi_cta v2_n8_recherche v2_b_curseur v2_n8_info v2_n8_pub v2_n8_onde v2_b_onde v2_m9_sms v2_m9_insta v2_doc_tweet v2_b_chargement",
 "jeux": "v2_hudcombat v2_challenger v2_combo v2_victoire vs v2_n8_choisis v2_n8_victoire v2_n8_round v2_n8_carrousel v2_n8_gacha v2_n8_fiche v2_doc_speedrun",
 "doc": "v2_doc_frise v2_doc_ordi v2_doc_encadre v2_doc_citation v2_doc_comparaison v2_doc_silhouette v2_doc_metronome epingle v2_trajet_point v2_trajet_fini v2_n8_carte v2_b_ligne",
}
CATS = [
 ("titres", "Titres, noms &amp; cartons", "Gros titres, cartons plein écran, étiquettes de nom, cartes de fin."),
 ("textes", "Sous-titres &amp; textes animés", "Sélectionne un calque de texte pour les animations de texte ; sinon le Texte de la fenêtre est utilisé."),
 ("anim", "Apparitions &amp; animations", "Sélectionne le calque, tête de lecture au début du mouvement."),
 ("camera", "Zooms, secousses &amp; caméra", "Images clés sur le calque sélectionné, à la tête de lecture."),
 ("trans", "Transitions", "Place la tête de lecture sur la coupe."),
 ("looks", "Looks, lumières &amp; ambiances", ""),
 ("fonds", "Fonds &amp; décors", ""),
 ("cadres", "Cadres, inserts &amp; mises en page", ""),
 ("persos", "Persos &amp; chibis", ""),
 ("react", "Réactions, manga &amp; annotations", ""),
 ("infos", "Infos, chat &amp; réseaux", ""),
 ("jeux", "Jeux vidéo", ""),
 ("doc", "Documentaire &amp; cartes", ""),
]
SRCKW = {"numiss": "numiss", "briques": "brique", "motion": "motion vlog", "trash": "trash", "sk": "sk", "c7app": "preset", "c7sec": "preset", "c7txt": "preset", "c7tr": "preset", "c7vis": "preset", "doc": "documentaire"}
MAP = {}
for k, v in G.items():
    for a in v.split():
        assert a not in MAP, a; MAP[a] = k

m = rd(os.path.join(X, "main.js"))
fx = m[m.index("var FX = ["):m.index("var GROUPS")]
acts = re.findall(r'\{ a: "([^"]+)"', fx)
c7app = [a for a in acts if a.startswith("v2_ap_")]
for a in c7app: MAP.setdefault(a, "anim")
for a in acts:
    if a.startswith("v2_tf_") or a.startswith("v2_tx_"): MAP.setdefault(a, "trans")
miss = sorted(set(a for a in acts if a not in MAP))
print("non classes :", miss)
assert not miss
code = '''
  // v6.9 : bibliotheque rangee par usage (et non plus par origine) ; l'origine reste trouvable dans la recherche
  (function () {
    var MAP = %s, SRC = %s;
    FX.forEach(function (f) { if (SRC[f.c]) f.k = (f.k || "") + " " + SRC[f.c]; if (MAP[f.a]) f.c = MAP[f.a]; });
  })();
''' % (json.dumps(MAP, separators=(",", ":")), json.dumps(SRCKW, separators=(",", ":")))
anchor = "  // v6.0 : effets en double regroupes"
assert m.count(anchor) == 1 and "v6.9 : bibliotheque rangee" not in m
m = m.replace(anchor, code.lstrip("\n") + anchor)
wr(os.path.join(X, "main.js"), m)

h = rd(os.path.join(X, "index.html"))
i0 = h.index('    <!-- chaque categorie : <details data-cat>'); i1 = h.index('    <!-- outils a formulaire (inchanges) -->')
blk = '    <!-- chaque categorie : <details data-cat> ; les cartes sont generees par main.js (catalogue FX), rangees par usage -->\n'
for cid, name, hint in CATS:
    blk += '    <details class="cat" data-cat="%s"><summary>%s<span class="n"></span></summary>%s<div class="cards"></div></details>\n' % (cid, name, ('<p class="hint">%s</p>' % hint) if hint else "")
h = h[:i0] + blk + "\n" + h[i1:]
wr(os.path.join(X, "index.html"), h)
import collections
print(collections.Counter(MAP[a] for a in acts))
