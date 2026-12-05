import io, os, json, re
H = os.path.dirname(os.path.abspath(__file__))
T = io.open(os.path.join(H, "..", "numcat", "page", "catalogue-numiss.html"), encoding="utf-8").read()
# cat, temps, nom, ce qu'on voit, dans AE, proche de, source
FX = [
 ["carte", "0:23", "Carte qui dézoome + trajet tracé", "La carte part d'un gros plan de régions, dézoome sur toute la France, un trait rose qui s'affine se trace de Paris à Marseille et les avatars du groupe poppent au bout.", "Carte (image ou formes) avec <b>Échelle</b> 300 → 100 % en 8 images, <b>tracé</b> (Trim Paths) d'une forme effilée, avatars en pop décalé.", "Trajet sur une carte", "zs"],
 ["carte", "0:26", "Trombinoscope dessiné", "Tous les membres en avatars dessinés noir et blanc avec leur pseudo dessous ; les visages changent d'expression en boucle comme un dessin animé.", "Grille d'images (une par membre) + nom ; <b>animation « boiling »</b> : 2-3 dessins par perso alternés toutes les 4 images (ou petit Turbulent Displace saccadé).", "", "zs"],
 ["carte", "0:28", "Membre barré (zoom + X rouge)", "La caméra fonce sur un avatar, il passe en gris et une grande croix rouge se dessine dessus.", "Zoom punch sur la case, Teinte (N&B) sur le calque, deux traits rouges qui se tracent l'un après l'autre en 3 images.", "Coche / croix", "zs"],
 ["carte", "13:19", "Plan de la maison + anecdote", "Fondu depuis le noir sur un plan dessiné à la main : pièces, piscine, tente, avatars rangés par chambre, bloc « ANECDOTE » ; il revient plusieurs fois avec une nouvelle anecdote.", "Plan en image ou formes au trait, avatars posés dans les pièces, texte d'anecdote modifiable, fondu 0,4 s, petit tremblement du trait (boiling).", "", "zs"],
 ["titre", "38:44", "Titre jour + heure", "« JOUR 4 » en lettrage stylisé avec un éclair, « 10H00 » en gras dessous, posé au centre sur l'action pendant 2 s.", "Deux textes empilés (titre déco + heure), contour fin, apparition sèche ou pop rapide, disparition en fondu court.", "Étiquette chapitre (coin)", "zs"],
 ["titre", "16:53", "Carton « 10 min plus tard » + clip", "Écran noir, un petit clip vertical à gauche et « 10 min plus tard » en gros blanc à droite.", "Fond noir, vidéo verticale réduite à gauche (coins arrondis), texte gras 2 lignes, coupe sèche.", "Mot de transition", "zs"],
 ["titre", "20:45", "Carton narration noir", "Plein écran noir avec une phrase en blanc centrée (« littéralement 5 secondes plus tard », « pile après que j'aie dit ça… »).", "Solide noir + texte centré gras, tenu 2-3 s, coupe sèche avant et après.", "Mot de transition", "zs"],
 ["titre", "2:13", "Prénom géant qui claque", "« PALTAY », « HAYTO » : le prénom remplit tout l'écran en lettres blanches très serrées, contour noir et ombre en relief, puis s'efface en 0,3 s.", "Texte condensé (Impact / Bebas) mis à l'échelle sur toute la largeur, contour noir épais + <b>ombre dure décalée</b> (relief), apparition sèche, fondu de sortie 8 images.", "Mot impact / onomatopée", "ss"],
 ["insert", "17:02", "Capture d'écran qui pop", "Une capture de téléphone apparaît toute petite au centre puis grandit par-dessus la vidéo, avec une petite note entre parenthèses à côté.", "Image avec <b>pop</b> (Échelle 0 → 105 → 100 %), ombre portée douce, texte de note qui suit.", "Carte de post", "zs"],
 ["insert", "49:25", "Clip vertical au centre", "Un TikTok vertical est posé au centre sur fond noir, avec sa légende d'origine.", "Vidéo 9:16 ajustée en hauteur, centrée sur un solide noir (ou fond flouté), coupe sèche.", "Recadrage vertical", "zs"],
 ["insert", "0:21", "Image flash encadrée de noir", "Une illustration (dessin d'anime) apparaît 0,5 s au milieu d'un écran noir, entre deux plans.", "Image réduite à 70 % centrée sur fond noir, tenue 12-15 images, coupe sèche des deux côtés.", "", "zs"],
 ["insert", "4:49", "Image réaction dans la grille", "Pendant l'appel à 4 caméras, une image d'anime pop par-dessus une case avec de petites étincelles.", "Image ancrée sur la case choisie, pop rapide + étincelles blanches, tenue moins d'1 s.", "Appel vidéo", "ss"],
 ["info", "39:14", "Carte réseau « lien en description »", "En bas à gauche, une carte de profil (avatar rond, pseudo, abonnés) avec « (lien en description) » au-dessus.", "Carte sombre arrondie (avatar masqué en rond, nom, stats), libellé au-dessus, apparition sèche, tenue 6 s.", "Carte CTA (abonne-toi)", "zs"],
 ["info", "50:52", "Liste qui s'écrit (photo + puces)", "Fond blanc, la photo d'une personne à gauche, puis la liste de ce qu'on lui a volé s'écrit ligne par ligne à droite.", "Fond blanc, photo, texte en police BD ; <b>une ligne apparaît à chaque coup</b> (animateur d'opacité par ligne).", "Récapitulatif", "zs"],
 ["info", "3:32", "Diapo « Pseudo : » + 3 images", "Fond blanc, « hayto: » en haut, trois images de ce qu'il aime (musique, Algérie, foot) et sa caméra en petit dans le coin.", "Fond blanc, titre, 3 images détourées posées en triangle, caméra réduite en haut à droite.", "", "ss"],
 ["info", "3:01", "Note entre parenthèses", "Une petite remarque du monteur entre parenthèses, en blanc, posée à côté de la personne concernée.", "Petit texte blanc avec ombre, entre parenthèses, placé librement, apparition sèche.", "Sous-titres (depuis le Texte)", "zs"],
 ["info", "29:37", "Crédit musique en bas", "« son : Lock in - Luvumaxx (clip dispo en desc) » centré en bas, en petit.", "Deux lignes de texte blanc centrées en bas avec ombre, tenues quelques secondes.", "Crédit musique", "zs"],
 ["info", "24:17", "Citation en coin", "Une citation entre guillemets en haut à gauche (« laisse moi retenter ma chance :(( »).", "Texte blanc avec guillemets, ancré en haut à gauche, apparition sèche.", "", "zs"],
 ["info", "1:41", "Sous-titres vlog minimalistes", "Petits sous-titres blancs en bas, seulement sur les phrases importantes.", "Texte blanc fin avec ombre légère, bas centré, sans fond.", "Sous-titres (depuis le Texte)", "zs"],
 ["grille", "4:50", "Pseudo sur la caméra", "Chaque caméra porte le pseudo de la personne en petit en bas à droite (« Shoune », « Koume »).", "Petit texte blanc semi-transparent ancré au coin du calque caméra.", "Appel vidéo", "ss"],
 ["grille", "0:01", "Intro image puis grille d'appel", "Fondu depuis le noir sur une image d'ambiance (chalet sous la neige), puis coupe sur la grille des 4 caméras.", "Image + fondu d'entrée 0,6 s, puis grille 2×2 des caméras.", "Appel vidéo", "ss"],
 ["grille", "2:21", "Partage d'écran + caméra en coin", "L'écran partagé (navigateur) en plein cadre et la caméra de celui qui parle en petit dans un coin.", "Capture d'écran plein cadre, caméra réduite à 25 % dans un coin.", "Incrustation (coin)", "ss"],
 ["grille", "24:09", "Mosaïque de censure", "Une partie de l'image (écran, visage) passe en gros pixels.", "Mosaïque sur un masque suivi, gros blocs.", "Censure", "zs"],
 ["titre", "16:24", "Écran de fin « nos autres vidéos »", "Fond noir avec « nos autres vidéos : » en haut, la place pour les écrans de fin YouTube.", "Solide noir + texte en haut, cases réservées pour les vignettes YouTube.", "Carte de fin", "zs"],
]
from fx2 import FX2, SRC2
FX = FX + FX2
SRC = {"zs": "Vlog ZS Marseille", "ss": "Secret Santa"}
SRC.update(SRC2)
r = T
r = r.replace("<title>Catalogue Numiss</title>", "<title>Catalogue Motion</title>")
r = re.sub(r'<div class="eyebrow">Catalogue 8.*?</div>', '<div class="eyebrow">Catalogue 9 · motion design seulement · 6 vidéos analysées</div>', r, 1)
r = r.replace("<h1>Catalogue Numiss</h1>", "<h1>Catalogue Motion</h1>")
r = re.sub(r'<p class="lead">.*?</p>', '<p class="lead">Les effets de motion repérés dans 6 vidéos (deux vlogs de la Zéon Squad, les Zéon Awards, le Secret Santa de Chronically Online et deux vidéos de S73) : le moment où ils apparaissent, comment les refaire dans After Effects, et ce qui existe déjà dans Violet Cypher.</p>', r, 1, flags=re.S)
r = re.sub(r'<div class="facts">.*?</div>', '<div class="facts"><span>vidéos <b>6</b></span><span>durée analysée <b>2 h 45</b></span><span>effets repérés <b id="tot">%d</b></span><span>nouveaux <b id="nnew">0</b></span></div>' % len(FX), r, 1, flags=re.S)
r = re.sub(r'<section class="style".*?</section>', '''<section class="style" aria-label="Signature du montage">
    <div><h3>Montage sobre</h3><p>Peu d'effets, mais placés au bon moment : le motion sert à raconter (qui est là, où on est, quand, ce qui s'est passé).</p></div>
    <div><h3>Cartons secs</h3><p>Écrans noirs avec une phrase blanche, prénoms géants qui claquent : presque tout arrive en coupe sèche, sans fondu.</p></div>
    <div><h3>Dessins « boiling »</h3><p>Avatars, plan de maison et carte au trait noir et blanc qui tremblent légèrement : un style fait main reconnaissable.</p></div>
    <div><h3>Infos à l'écran</h3><p>Notes entre parenthèses, crédit musique, carte réseau, pseudos sur les caméras : petit texte blanc, jamais de fond chargé.</p></div>
  </section>''', r, 1, flags=re.S)
r = re.sub(r'<nav class="bar" aria-label="Filtres">.*?</nav>', '''<nav class="bar" aria-label="Filtres">
    <button class="chip" data-f="all" aria-pressed="true">Tout</button>
    <button class="chip" data-f="new" aria-pressed="false">Nouveaux</button>
    <button class="chip" data-f="near" aria-pressed="false">Proche d'un effet existant</button>
    <button class="chip" data-f="titre" aria-pressed="false">Titres &amp; cartons</button>
    <button class="chip" data-f="carte" aria-pressed="false">Cartes &amp; dessins</button>
    <button class="chip" data-f="insert" aria-pressed="false">Inserts d'images</button>
    <button class="chip" data-f="info" aria-pressed="false">Infos à l'écran</button>
    <button class="chip" data-f="grille" aria-pressed="false">Appels &amp; caméras</button>
    <button class="chip" data-f="pick" aria-pressed="false">Cochés</button>
    <span class="sep" aria-hidden="true"></span>
    <button class="chip" data-f="zs" aria-pressed="false">Vlog ZS Marseille</button>
    <button class="chip" data-f="ss" aria-pressed="false">Secret Santa</button>
    <button class="chip" data-f="zc" aria-pressed="false">Vlog ZS Cypher</button>
    <button class="chip" data-f="za" aria-pressed="false">Zéon Awards</button>
    <button class="chip" data-f="s1" aria-pressed="false">S73 · Il croit encore</button>
    <button class="chip" data-f="s2" aria-pressed="false">S73 · Il croit que</button>
    <span class="count" id="count"></span>
  </nav>''', r, 1, flags=re.S)
r = re.sub(r'<section class="wait".*?</section>', '''<section class="wait" aria-label="Vidéos analysées">
    <div class="eyebrow">Vidéos analysées</div>
    <h2>Sources</h2>
    <p><a href="https://youtu.be/XwLf9dXwqyM">Plus jamais on retourne à Marseille (vlog ZS)</a> · <a href="https://youtu.be/UiAMhQj59RE">Qui m'a offert ça ??? (Secret Santa)</a> · <a href="https://youtu.be/-k03KXcQeso">La police nous a arrêtés (vlog ZS Cypher)</a> · <a href="https://youtu.be/CNexDY64L1I">Qui est le meilleur Zéon ? (Zéon Awards)</a> · <a href="https://youtu.be/lVa7a74piHc">Il croit encore que je suis gay (S73)</a> · <a href="https://youtu.be/I5UShFBtgK0">Il croit que je suis gay (S73)</a>.</p>
    <p>Seul le motion design est listé : pas les coupes, l'étalonnage ni le son.</p>
  </section>''', r, 1, flags=re.S)
r = re.sub(r'<footer>.*?</footer>', '<footer>Les aperçus sont des extraits de 1 à 3 secondes (clique dessus pour les mettre en pause). Rien n\'est encore codé. Coche les effets que tu veux et écris tes remarques sous chacun : tout est enregistré, je les relis quand tu me dis « c\'est bon ».</footer>', r, 1, flags=re.S)
r = re.sub(r'var FX = \[.*?\n\];', "var FX = " + json.dumps(FX, ensure_ascii=False, indent=0).replace("</", "<\\/") + ";", r, 1, flags=re.S)
r = re.sub(r'var SRC = \{.*?\};', "var SRC = " + json.dumps(SRC, ensure_ascii=False) + ";", r, 1)
r = r.replace('c.dataset.src = f[6] || "s25"', 'c.dataset.src = f[6]').replace('SRC[f[6] || "s25"]', 'SRC[f[6]]')
r = r.replace('"img/e" + n', '"img/m" + n').replace('"vid/e" + n', '"vid/m" + n')
r = r.replace('"pick-e" + n', '"pick-m" + n').replace('"e" + n', '"m" + n').replace('"note-e" + n', '"note-m" + n')
r = r.replace('db.doc("choix/" + id)', 'db.doc("motion/" + id)').replace('db.collection("choix")', 'db.collection("motion")')
out = os.path.join(H, "..", "motioncat", "catalogue-motion.html")
io.open(out, "w", encoding="utf-8").write(r)
print("ok", len(FX), r.count('"m" + n'), 'motion/' in r)
