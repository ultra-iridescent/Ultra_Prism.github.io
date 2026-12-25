# UltraViolet - historique des versions

## Prism - 25/12/2026 (Violet Cypher, Ultra Bleu, Infra-Orange 1.3.0 ; Infra-Rouge, Infra-Vert 1.2.0 ; UltraJaune 1.1.0)
- Barre Prism dans les 6 plugins : passer d'un plugin a l'autre, "Refaire" le dernier effet, aller a l'effet pose precedent / suivant dans la timeline.
- La recherche trouve aussi les effets des autres plugins et les ouvre au bon endroit.
- Clavier : / pour chercher, Entree pour prendre le premier resultat, fleches pour se deplacer entre les effets. Apres un clic a la souris, les fleches restent au logiciel.
- Infra-Rouge : fondus au noir (ouverture, fermeture, les deux, lente, fin du montage sur toutes les pistes).
- Violet Cypher : Coffre mystere, Fond a carreaux, Fondu au noir ; effet precedent / suivant dans la fenetre de reglages ; s'affiche sans attendre internet.
- Infra-Vert : apercu environ dix fois plus rapide quand on bouge un reglage.
- UltraJaune et Infra-Rouge utilisent le meme moteur Premiere qu'Ultra Bleu. Fichiers communs dans outils/commun, recopies par outils/synchro.py.
- installer.ps1 ne supprime plus la liste locale des dossiers de sons.

## Ultra Bleu 1.2.1 - 25/12/2026
- Onglet Voix repare pour Premiere en francais : voix aigue, grave, chipmunk, grosse voix, telephone, radio, etouffe, robot, reverbes, de-esser et limiteur trouvent le bon effet et appliquent leur reglage (valeurs mesurees sur des rendus).

## Ultra Bleu 1.2.0 - 25/12/2026
- 43 nouvelles situations SFX (66 au total), rangees par groupe avec une recherche : titre glitch, titre de video, podium, VS, argent, compteur, ecran noir, noir et blanc comique, flash, censure, malaise, screamer, ambiances...
- Une marque nommee ("argent", "chute", "vine boom"...) choisit sa situation ; un texte avec une date, un prix ou "mais" aussi. Moins de whooshs sur les coupes en mode automatique.
- Nouvel onglet "Musique" : morceaux classes par ambiance d'apres le nom des dossiers, au hasard, remplir entre I et O, partir d'ou on ecoute, couper net la musique.

## Ultra Bleu 1.1.0 - 25/12/2026
- Nouvel onglet "Placer les SFX" : pose risers, impacts, sons de texte, whooshs... sur les marques, les clips selectionnes, la tete de lecture ou toute la sequence. Le pic du son tombe sur l'instant, volume et fondus regles, pistes a part. Boutons "Changer ce son", "Enlever les derniers", "Tout enlever".
- Nouvel onglet "Mes sons" : parcourir ses dossiers de sons, rechercher, ecouter, favoris, poser a la tete de lecture. Les sons restent sur le disque, rien n'est copie dans l'extension.

## Violet Cypher 1.2.0 - 23/12/2026
- 5 nouveaux effets dans "Jeux video" : Carte de rang, Roue de la chance, Message de viewer, Badge POV, Avance rapide.
- Textes, images, couleurs et durees reglables dans la fenetre de chaque effet. Formes et effets natifs d'After Effects, formats horizontal et vertical.

## Panneaux - 23/12/2026 (Infra-Orange 1.2.3, Infra-Vert et Infra-Rouge 1.1.1, UltraJaune et Ultra Bleu 1.0.1, Violet Cypher 1.1.1)
- Plus de bande blanche sur le cote : barres de defilement fines et sombres, barre des categories refaite (branche fix/barre-categories fusionnee).

## Infra-Orange 1.2.2 - 23/12/2026
- Animation "Bouche qui parle" retiree : la bouche reste telle que dessinee.

## Infra-Orange 1.2.1 - 23/12/2026
- Bouche qui parle refaite : levres, dents, langue et fond separes, mouvement adouci, bouche resserree sur les "o", menton qui suit. Marche aussi sur une bouche dessinee fermee ou avec une voix.

## Infra-Orange 1.2.0 - 23/12/2026
- Nouveau : Transition entre deux cases (planche avec un masque par case, calques, ou coupe existante). Un seul calque a copier-coller.
- Nouveaux exemples pour cheveux, vetement, profondeur, impact, lignes, zoom et contour.

## Infra-Orange 1.1.1 - 23/12/2026
- Les 32 cartes montrent un exemple anime sur une planche manga (cartes plus grandes, images en pleine largeur).
- Colorier les cheveux agit sur le noir ; couleurs peau et vetement plus claires ; lignes de concentration plus epaisses.

## UltraViolet V.1.1 - 23/12/2026
- Violet Cypher, mode avance : choix "D'origine / Nouveau" avec apercu video sur 21 effets (commentaire, saisie, post, chat, direct, musique, abonnement, recherche, SMS, profil, logo qui tombe, neon, craie, eau, eclair, braises, paillettes, confettis, etincelles, reflet, projecteurs). D'origine reste le choix par defaut, les apercus existants ne changent pas.
- Vieil ecran : deux versions (s'allume et s'eteint / lignes et verre bombe).
- Nouveaux : Cadre jaune, Separation blanche. Rayons : 4 images au choix et vitesse reglable. Ciel dessine ajoute au passage jour -> nuit.
- Editeur de couleur hexa et sprites Pokemon perso (deja presents sur le PC, absents du depot).
- Infra-Orange : cheveux et vetement bougent vraiment ; yeux, bouche et tete pivotent au bon endroit ; les deux yeux et les sourcils clignent ensemble ; le trou derriere une partie decoupee est bouche ; profondeur 3D et balayages sans bord noir ; contour blanc visible ; lumiere moins brulee ; image d'impact lisible ; vraies videos d'apercu en option.
- Infra-Vert et Infra-Rouge : images d'exemple remplacees.
- Plugins Premiere (UltraJaune, Infra-Rouge, Ultra Bleu, Infra-Orange, Infra-Vert) : barre des categories refaite (fine barre de defilement a la couleur du plugin au lieu du gris Windows, fondu sur les bords quand il reste des onglets, molette pour defiler, la categorie choisie reste visible) ; barres de defilement du panneau fines et sans fleches.

## UltraViolet V.1 - 12/12/2026 (retours finaux)
- Le projet s'appelle UltraViolet (anciennement Ultra Prism), version V.1. Gestionnaire renomme UltraViolet Manager.exe. Les 6 extensions passent en 1.0.0.
- Supprimes : Split zigzag + bulles, HUD de speedrun, Carton ROUND 2, Metronome, Titre qui claque. Bouton "Generer les apercus" retire.
- Bulle "..." : les 3 points s'allument a tour de role (indicateur "en train d'ecrire"), vitesse reglable (MK Vitesse points).
- Fond blanc qui pop : le media pop avec le fond.
- Revelation de nom : rayons plus petits aux bords qui s'estompent, paillettes en video (confettis dores).
- Etiquette Persona : cartouche facon Persona (pointe a gauche, fanion blanc, contour), la boite suit la taille du texte (pave possible).
- Bandes manga : 1 calque selectionne = 1 bande (sans imposer le nombre) ; style facon JJK (bandes inclinees teintees + pluie de traits lumineux) ou simple ; couleurs, inclinaison, separations reglables.
- Lignes de vitesse : les lignes foncent vers le centre et scintillent.
- VICTOIRE (ex VICTOIRE / DEFAITE) : un seul anneau sonar, lueur plus douce.
- Choose your opponent : une seule main (pointeur Wii fourni), pointe du doigt sur le bouton, toutes les couleurs reglables, choix du bouton.
- Carrousel : bug corrige (images recadrees dans leur cadre). Tu choisis l'image d'arrivee puis les images autour ; plus il y en a, plus le defilement est long, arrivee freinee.
- Fenetre de choix d'images : retient le dernier dossier, glisser-deposer des fichiers dans la liste.
- Frise chronologique : duree imposee repartie entre les dates (glissement puis attente) + temps fige a la fin (5 s par defaut) ; points sur la ligne ; couleurs de la ligne, des points et des dates reglables.
- Carte du monde : plus de fond grille.
- Silhouette ? : choix du symbole (? ecrit, 3 images fournies, ton PNG, aucun) et taille.
- Carte de fin lumineuse : refaite d'apres la reference (grand nom, vraie lueur en 3 couches, texte du haut, autant de logo + nom en bas que de lignes ajoutees, turbulence Omori, image de fond optionnelle).
- Carte de fin logo : textes libres (Monteur, Motion designer...) avec logos de la suite Adobe seulement.
- Contour de tous les textes : reglage global dans la palette (auto, aucun, contour, ombre, lueur) avec couleur et epaisseur.
- Titre neon : lettres remplies. Badge : pop seul ou pop + balancement. Mot de transition : lettres serrees. Vieil ecran : flash blanc complet puis fondu lent (MK Fondu apres flash). Carton titre N&B : couleurs du texte reglables. Compteur de combo : MK Taille % apres coup. Hachures qui balaient : plein ecran, sens et couleur au choix.
- Triple ecran incline : memes reglages que le Face-a-face (couleur, epaisseur, lueur, contour, ondulation, vitesse, vagues, inclinaison).
- Evolution / Combat : selectionne 2 images dans la timeline (1re a gauche / avant, 2e a droite / apres).
- Passerelle Premiere : bouton Pr en haut du panneau (copie du projet prete pour Premiere, puis ouverture de Premiere Pro).
- Tous les textes d'exemple affichent "EXEMPLE".

## 8.0 - 12/12/2026 (Ultra Prism : regroupe toutes les versions 7.1 a 7.11)
- Version majeure : refonte Ultra Prism complete (noyau commun up_core, gestionnaire .exe, pile d'effets, cadres SLOT, VFX video, emotes Dessine/Anime, audit image par image et passe qualite, plugins optionnels). Les 6 extensions passent en 8.0.0.

### Plugins optionnels
- Projecteurs : utilise tes plugins s'ils sont installes - lens flare a la source de chaque faisceau, light wrap sur les calques selectionnes (la lumiere deborde sur leurs bords). Detection automatique par le nom du plugin dans After Effects.
- Plugin absent : l'effet s'applique quand meme en entier, un message indique quel plugin manque.

## 7.10 - 12/12/2026 (passe qualite apres audit image par image des 378 effets)
- Plantages corriges : Wipe lines 01-05, Vieil ecran, Silhouette, Secousse camera, Coin Finzar, Zoom sur zone, Conversation SMS, Pop Loann (reference de propriete invalidee apres un ajout), Carte du monde (variable d'interface absente dans l'extension), Fond dents de scie (image de 10 000 px au-dela de la limite AE), Sous-titres (position NaN si style inconnu).
- Listes vides (Recapitulatif, Mur de miniatures, Carrousel, Expressions, Trombinoscope) : message clair au lieu d'un plantage. Emote PNG : cadre SLOT si l'image a disparu. Arret sur image : message si le calque n'est pas une video.
- Pop, Glisser, Clignotement : demarrent a la tete de lecture (et non au debut du calque).
- Transitions : 64 echantillons de flou de mouvement (plus de copies en escalier) ; Tourbillon / Zoom traversant avec repetition miroir (plus de coins noirs) ; Glitch : bords epingles.
- Reflet lumineux / Shine adoucis (le sujet ne crame plus) ; Etalonnage chaud, Ambiance karaoke, Reflet de lumiere moderes ; Vignette = ovale doux.
- Volet blanc video : recouvre puis decouvre. Videos flash.mp4 et flash chaud.mp4 re-decoupees sans tache. Fond trash : motif repete a taille raisonnable (Fond dollars). Metronome redessine. Titre derriere le perso tient dans la largeur. Contour sticker et Papier dechire plus propres.
- Lisibilite : ombre douce automatique sur tout texte blanc sans contour ; Filigrane, Credit musique, sous-ligne du Chapitre agrandis ; Schema neon : textes par defaut neutres.

## 7.9 - 11/12/2026 (refonte Ultra Prism, phase P3 : videos VFX)
- Braises : fenetre de reglages avec 3 videos au choix (etincelles nettes, fines etincelles + fumee, bokeh flou) ou les particules generees. Opacite, vitesse et couleur reglables ; la video boucle toute seule si l'effet dure plus longtemps qu'elle.
- Volet blanc (Titre qui claque, Volet blanc) : utilise la video volet blanc.mp4 si presente, en mode Ecran (elle ne masque plus l'image au debut).
- Braises : 3 videos YouTube en plus (6 au choix + particules).
- Confettis : fenetre de reglages, 2 videos (confettis dores, rafales dorees) ou confettis generes aux couleurs du style.
- Pluie de code : fenetre de reglages, 2 videos ou la version generee ; opacite, vitesse, couleur.
- Flash : flash.mp4 (blanc) et flash chaud.mp4 (orange, utilise par Flash chaud) tires d'un pack gratuit.
- Mire TV refaite : 3 styles (barres de couleur, neige, ecran bleu VHS avec compteur), bandeau de texte (PAS DE SIGNAL par defaut), effet vieux televiseur (lignes de balayage, bord bombe, halo) et glitch.
- Ecran de fin profil refait : theme sombre ou clair, entree en cascade, compteur d'abonnes qui monte, curseur qui clique sur S'abonner (le bouton passe a Abonne, +1 abonne), publications en bas (cases grises ou cadres SLOT).
- Emotes : choix du style dans la fenetre (Dessine, net et recolorable, ou Anime, image de 04 Emotes anime), taille reglable. Nouvelles emotes Choc et Degoute (rayures de malaise qui descendent, vagues de nausee, petite goutte).
- Emotes anime triees : Je realise et Agace (nouvelles, style anime), 2e image pour Sueur (gicle), Etoiles (lot 2) et Degoute (rayures crayon) ; bandes de Degoute en violet (MK Couleur).
- Etincelles : fenetre de reglages, video de gerbe qui explose sur la selection (une seule fois), etincelles qui flottent en plein ecran, ou generees. Paillettes : video de paillettes ou generees. Opacite, vitesse, couleur.
- Lignes de vitesse : generees (comme avant) ou image anime (3 au choix), couleur reglable.
- Les videos sont lues en boucle, en mode Ecran, avec MK Vitesse % et MK Opacite % (fonction commune vcVfx).
- Les videos (Mixkit / Pixabay, gratuites) vont dans 2 - Bibliotheque\Assets Numiss\02 VFX (videos) ; elles ne sont pas dans ce depot (licence : pas de redistribution telles quelles).

## 7.8 - 11/12/2026 (refonte Ultra Prism, phase P3 : gestionnaire)
- Ultra Prism Manager.exe (dans Violet Cypher 7.0 et 3 - Installer) : active / desactive chacune des 6 extensions. Rien n'est supprime : une extension desactivee est rangee dans %APPDATA%\Adobe\CEP\extensions_desactivees (Ultra Prism). Avertit si After Effects ou Premiere est ouvert. Ne contient aucun effet (les effets restent dans les panneaux Adobe). Source : outils/gestionnaire.
- Versions des 6 extensions alignees sur la suite (7.7.0 dans les manifestes).

## 7.7 - 11/12/2026 (refonte Ultra Prism, phase P2 : cadres SLOT)
- Cadres vides SLOT_n : quand un effet a besoin d'une image ou d'une video et qu'il n'y en a pas (rien de selectionne, aucune image choisie), il cree un cadre vide pret a remplir au lieu d'afficher une erreur. Chaque SLOT est une pre-compo de la taille du cadre (dossier projet "Ultra Prism - SLOTS"), calque jamais verrouille.
- Effets concernes : Face-a-face, Split zigzag, Bandes manga, Ecran d'ordinateur, Capture encadree, Comparaison, Image N&B + fond, Triple ecran, Fenetre de jeu, Fiche perso, Chibi sur le gameplay, Carte gacha, Capture qui pop, Image flash, Carton ANECDOTE (photos), Ecran de fin profil (photo).
- Bouton "Remplacer le slot" (carre en haut du panneau) : selectionne un calque SLOT_ dans la timeline, choisis l'image ou la video, elle remplit le cadre (toutes les animations de l'effet sont gardees). A la main : ouvre la pre-compo SLOT_ et glisse ton fichier dedans.

## 7.6 - 11/12/2026 (refonte Ultra Prism, phase P2 : empilement)
- Pile d'effets : une case a cocher sur chaque carte ajoute l'effet a la pile. Barre "Pile" en bas : ordre (monter / descendre), activer / desactiver, retirer, "Regler" (ouvre la fenetre de l'effet et garde ses reglages pour la pile), vider.
- "Appliquer la pile" : les effets actifs s'appliquent dans l'ordre, sur la meme selection, a la tete de lecture ; un seul Ctrl+Z annule toute la pile. Les effets non appliques sont signales.
- La pile est gardee d'une session a l'autre.

## 7.5 - 11/12/2026 (refonte Ultra Prism, phase P1)
- Mode simple / mode avance (bouton engrenage en haut) : "Mouvement & placement" n'apparait et ne s'applique qu'en mode avance.
- Vitesse : le reglage Vitesse accelere ou ralentit aussi les animations par expression (rayons, shakes, emotes, effets Finzar, spirale...), pas seulement les images cles.
- Couleurs reglables sur 16 effets qui avaient des couleurs figees (Bandes manga, briques Fond blanc / Yeux / Ligne / Trait electrique / Bulle / Trait de lumiere / Hachures, Barre de recherche, Image N&B, Yeux rouges, Fenetre de jeu, Carton ROUND, Bandeau info TV, Carte de fin logo, Surligneur).
- Doublons regroupes en un seul effet avec un menu "Variante" dans sa fenetre : Pop, Secousse, Flash, Contour sticker, Projecteurs (les variantes existantes passent aussi en menu).
- Retires du catalogue (decision) : Aura d'energie, Nuage de fumee, Vitre brisee.
- Noyau commun up_core.jsx (remplissage 16:9 / 9:16, position a dimensions separees, conversion compo -> calque, lueur Deep Glow ou native, proprietes FR/EN) charge par les 6 extensions ; Violet Cypher et Infra-Orange l'utilisent deja.

## 7.4 - 11/12/2026
- Fond spirale : rotation sur le vrai point de convergence des rayons (1005 x 524 px dans spirale.png, avant 549 : 25 px d'ecart qui faisaient tourner autour d'un point decale).
- Face-a-face / split : plus leger pour le PC. L'ondulation (expressions recalculees a chaque image) n'est creee que si sa puissance est > 0 ; halo un peu moins flou.

## 7.3 - 11/12/2026
- Face-a-face et Split zigzag : ondulation du trait, puissance (px, 0 = aucune), vitesse et nombre de vagues reglables dans la fenetre et apres coup (MK Ondulation, MK Ondulation vitesse, MK Ondulation vagues). Les decoupes des deux videos suivent la meme vague (2 px de recouvrement, aucune zone vide).

## 7.2 - 11/12/2026 (retours des tests P0)
- Face-a-face : par defaut, barre de lumiere droite et inclinee comme la reference Numiss (coeur blanc + halo doux flou, sans contour noir). Lueur reglable en % (0 = aucune), contour sombre reglable en epaisseur (0 = aucun, par defaut), aussi apres coup (MK Lueur %, MK Contour).
- Split zigzag : plus de contour noir par defaut (MK Contour pour le remettre).
- Fond spirale : plus de reglage de placement (centre et rayon mesures fixes), fond toujours sous la spirale.
- Mouvement & placement : ne deplace plus les calques qui couvrent tout l'ecran (fonds, spirale).

## 7.1 - 11/12/2026 (refonte Ultra Prism, phase P0)
- Face-a-face eclair et Split zigzag refaits : chaque video remplit sa moitie (16:9 et 9:16), decoupe par masques sur les videos (plus de caches blancs), 2 px de recouvrement sous le trait, vrai eclair BD aux angles irreguliers (ou zigzag / trait droit), couleur, epaisseur, duree du trace, contour, lueur, glissement et inversion gauche/droite reglables.
- Placement des videos (coverRect) : gere les positions a dimensions separees et les calques parentes.
- Fond spirale : tourne sur le vrai centre de la spirale (mesure sur spirale.png), couvre tout l'ecran, couleur des rayons / du fond, vitesse et sens reglables.
- Sauvegarde de retour arriere : tag Git avant-refonte + 5 - Outils\Sauvegardes.

## 7.0 - 06/12/2026
- Meme logique pour TOUS les effets : chaque fenetre d'effet a le bloc "Mouvement & placement" (memorise par effet) : vitesse (%), intensite du mouvement (%), position (9 positions ou comme prevu), taille, decalage X / Y, rotation, opacite, flou de mouvement, ombre, pre-compo. Le moteur l'applique apres n'importe quel effet : vitesse et intensite re-posent les images cles ajoutees (temps et amplitude, aisances conservees), le placement passe par un null "MK Placement". Le bouton rond (appliquer tout de suite) utilise aussi ces reglages.
- Controle du motion par rapport a la charte des references (pop : 3 images, ~5 % de depassement, stable a 5 ; flash : pic sur la coupe, retombe vite) : pops des effets motion recales, brique Flash blanc raccourcie (24 -> 8 images).
- Fiche perso : fenetre complete (nom, points, police, couleurs, bande de couleur sous le perso, fond).

## 6.9 - 05/12/2026
- Bibliotheque de l'extension rangee par usage (et non plus par origine) : Titres, noms & cartons ; Sous-titres & textes animes ; Apparitions & animations ; Zooms, secousses & camera ; Transitions ; Looks, lumieres & ambiances ; Fonds & decors ; Cadres, inserts & mises en page ; Persos & chibis ; Reactions, manga & annotations ; Infos, chat & reseaux ; Jeux video ; Documentaire & cartes. L'origine se retrouve dans la recherche (numiss, brique, motion, trash, sk, preset).

## 6.9 - 05/12/2026
- Bibliotheque de l'extension rangee par usage (et non plus par origine) : Titres, noms & cartons ; Sous-titres & textes animes ; Apparitions & animations ; Zooms, secousses & camera ; Transitions ; Looks, lumieres & ambiances ; Fonds & decors ; Cadres, inserts & mises en page ; Persos & chibis ; Reactions, manga & annotations ; Infos, chat & reseaux ; Jeux video ; Documentaire & cartes. L'origine se retrouve dans la recherche (numiss, brique, motion, trash, sk, preset).

## 6.8 - 05/12/2026
- Nouvel onglet / categorie "Effets motion" : les 10 effets coches du catalogue motion.
  - Trombinoscope dessine (un dessin + un pseudo par membre, dessins qui tremblent).
  - Capture qui pop (+ note entre parentheses).
  - Image flash sur fond noir.
  - Etiquette nom facon Persona : cartouche incline, contour, ombre decalee, eclairs ; il s'agrandit tout seul avec le texte (un pave marche).
  - Conversation SMS (une ligne = un message, > = ton message en bleu), defilement automatique.
  - Passage N&B dramatique, mire TV avec glitch, carton ANECDOTE (titre + 2 photos + emoji).
  - Plan reduit dans un cadre fin + legende + ? qui pop.
  - Ecran de fin profil (photo ronde, abonnes, bio, bouton S'abonner qui pulse).

## 6.7 - 05/12/2026
- Le champ Texte est vide par defaut (plus de texte d'exemple).
- Police : deux menus, la famille (toutes les polices installees, lues dans After Effects) puis la graisse / le style (Thin, Light, Regular, Bold, Black, Italic...), avec un apercu. "Auto" = la police prevue par l'effet. Meme choix dans les reglages propres aux effets.
- Listes d'objets (Recapitulatif, Mur de miniatures, Carrousel, Appel video...) : vignette de chaque image (clic = la changer), nom, monter / descendre / retirer, grande zone "Ajouter des images" (plusieurs d'un coup), compteur, option "commencer par les calques selectionnes". Le champ image seule montre aussi sa vignette.
- Catalogue 9 (motion seulement, 24 effets tires de deux videos) : outils/catalogue-motion.

## 6.6 - 05/12/2026
- Nouvelle interface (inspiree de ton portfolio) : fond sombre violet, accent lavande, coins arrondis, titres Fraunces, animations douces (cartes qui montent au survol, apparitions, fenetres qui glissent), barre de defilement fine.
- Clic sur un effet = sa fenetre de reglages dans le panneau : apercu en grand, aide, cible (compo / calques), variantes en boutons, et seulement les reglages que l'effet utilise vraiment (texte, couleurs + palettes rapides, police, sous-titres, options, duree / transition, bruitage), plus ses reglages a lui (images, positions, couleurs...). "Appliquer" (ou Entree) cree l'effet, Echap = retour.
- Le bouton rond sur une carte applique l'effet tout de suite, avec les reglages actuels.
- Plus de zone de texte / duree / police toujours affichee en haut.
- Barre du haut compacte : logo + recherche + palette + preréglages sur une seule ligne ; elle se cache quand tu descends et revient quand tu remontes. Palette et preréglages s'ouvrent par-dessus la liste. S'adapte aux panneaux tres etroits (250 px) comme au plein ecran (cartes plus grandes, fenetre de reglages sur 2 colonnes).

## 6.5 - 05/12/2026
- Fenetres revues :
  - Depuis l'extension, plus aucune fenetre After Effects ne s'ouvre (c'est elle qui figeait / faisait planter AE). Les reglages s'affichent dans le panneau lui-meme, puis l'effet se cree quand tu cliques sur "Creer" (Echap ou clic a cote = annuler).
  - Un seul systeme de fenetre pour tout : texte, nombre, couleur (vraie pipette), liste, case a cocher, image (explorateur Windows), police, position a l'ecran (9 positions), liste d'objets illimitee (ajouter plusieurs images d'un coup, renommer, monter / descendre, retirer, inclure les calques selectionnes).
  - Chaque fenetre se souvient de tes derniers reglages.
  - Plus de choix : Recapitulatif (couleur du titre et des legendes, fond transparent possible, objets par ligne), Appel video (couleurs fond / cases / contour de celui qui parle, barre d'outils), Mur de miniatures (colonnes, titres, zoom, couleur), Carrousel (espacement, couleurs), HUD combat (couleurs vie / perte / GO, KO a la fin), Combo (position, taille, couleurs), Compte a rebours (couleur, taille, position), Carte CTA (couleurs bouton / carte, position), Carte du monde (autres pays, frontieres, zoom), Jour / nuit (decor de la bibliotheque OU tes deux images, couleur et force de la nuit, duree du passage), Point de trajet (nom dans la fenetre au lieu de la petite boite).
  - Le panneau ScriptUI garde ses fenetres, construites avec les memes reglages.

## 6.4 - 05/12/2026
- Briques : les effets Numiss coches decomposes en 32 morceaux simples (ecran noir, flash blanc, texte qui se tape, curseur qui clique, sortie qui bascule, contour neon, clignotement, barre de chargement, entree 3D, zoom qui claque, flou radial, volet blanc, etalonnage chaud, reflet de lumiere, vignette, zoom lent, rayons, paillettes, noir et blanc, fond qui pop, contour sticker, image saccadee, onde audio, assombrir, yeux lumineux, lettres qui tombent, ligne qui se trace, trait electrique, bulle "...", trait de lumiere, etoiles, hachures). Onglet "Briques" (panneau) / categorie (extension).
- Infra-Vert : onglet "Palette de couleurs" d'apres "La couleur expliquee simplement" : 10 recettes (A a J), 4 roles et 60-30-10, ombres / lumieres avec glissement de teinte, degrade sans gris, test noir et blanc, verifications des pieges, codes HSL et HSB, palette envoyee dans After Effects (calque IV Palette) et appliquee a la selection.
- Catalogue complet (551 effets, tous les plugins) avec case "a retravailler" et commentaire par effet : sources dans outils/catalogue-complet.

## 6.3 - 05/12/2026
- Nouvel onglet / categorie "Effets Numiss" : 43 boutons (catalogue 8, d'apres ses showreels et timelapses) : intro noir + flash, barre de recherche, titre neon + chargement, titre qui claque, braises / ambiance karaoke, revelation de nom, image N&B + fond blanc, triple ecran incline, jour / nuit / passage, sticker papier, onde audio + citation, flash chaud, yeux rouges, projecteurs, Choose your opponent, fenetre de jeu, fiche perso, mur de miniatures, face-a-face, split zigzag + bulles, logo qui tombe, carte du monde (pays au choix, zoom, couleur), fond spirale, carrousel Select game, VICTORY, carton ROUND, bandeau info TV, fausse pub, carte de fin, bandeau nom, chibi sur gameplay, bibliotheque d'expressions, objet lance, panneau qui prend vie, gros titre, titre lettre par lettre, carte gacha, sous-titre japonais, schema neon, titre glitch.
- Les visuels viennent de 2 - Bibliotheque\Assets Numiss (tes fonds et PNG, + carte Natural Earth, panneaux ISO 7010 et curseurs du domaine public).

## 6.2 - 04/12/2026
- Retours Violet Cypher appliques :
  - Recapitulatif : fenetre avant de lancer, autant d'objets que tu veux (image + nom, renommer, monter / descendre), titre + phrase facon reference.
  - Mot impact : plus de grosse etoile, seul le mouvement reste (aussi sur le VS).
  - Badge d'avertissement : rouge a l'exterieur, blanc a l'interieur.
  - Carte de fin : lueur bien plus forte (Deep Glow s'il est installe, sinon triple lueur native).
  - Reflet lumineux plus lumineux (MK Reflet intensite) ; eclat = vraie etoile a 4 branches.
  - Papier dechire : seulement les bords (calque selectionne = ses bords a lui).
  - Vieil ecran : ecran noir qui s'allume, et s'eteint a la fin du calque MK Vieil ecran (tu choisis le moment).
  - Grille plein ecran sans limite de calques ; appel video style Discord (ton PSD) : nombre de participants, noms, webcams ou photos de profil, qui parle ; celui qui parle = bordure verte Discord.
  - Bandes cinema en vraies images cles (MK Hauteur %).
  - Cases manga refaites : seulement des bandes verticales qui glissent.
  - Fumee facon Minecraft (blocs de pixels) ; fleche etiquette dessinee a la main (lueur bleue) ; vitre brisee plus riche ; cercle au marqueur autour du calque.
  - Menace : un gros ゴ violet de chaque cote + traits blancs depuis les bords, comme l'image d'origine.
  - ! et ? identiques (meme rouge, meme contour) ; nouvelle emote "Ton PNG" pour tes images.
  - Combat retro : fenetre (noms, image de chaque combattant, police) ; challenger refait facon titre de jeu de combat ; combo : fenetre (nombre 1 a 9) + entree 3D ; victoire : anneau plus epais ; ecran VS sans bulle ni eclair, violet / bleu.
  - Barre de progression : suit la duree du media selectionne, en haut pour les Shorts.
  - Trajet : "Ajouter un point" puis "Fini" trace le chemin (les points restent deplacables).
  - Silhouette : sans rayons, nom qui poppe lettre par lettre.
  - Barre de PV retiree du panneau.
- Polices de Numiss installees et integrees (libres, OFL) : Montserrat (10 graisses), Lilita One, Fredoka, Pixelify Sans, Press Start 2P, M PLUS 1p, Cinzel, Bevan, Fira Sans, Poppins, Bebas Neue. Dossier "3 - Polices" de l'installeur (installees pour ton compte Windows, sans droits admin) ; le champ Police propose leurs noms.
- Catalogue 8 (Numiss) : 65 effets tires de 6 videos, avec apercus, cases a cocher et commentaires.

## 6.1 - 02/12/2026
- Retires a ta demande : alerte d'abonnement, carte de profil, reaction de perso, trainee de lumiere, lunettes de soleil, les 3 bulles, emote choc, ecran titre retro, cartes de statistiques et de sequence, generique sur le cote.
- Nouveau : Infra-Vert (Premiere + After Effects). 53 looks releves image par image dans les reels alexandergrades (31) et fancienton (22) : LUT .cube (Lumetri > Creatif > Look, Photoshop), presets Lightroom / Camera Raw (groupe Infra-Vert), apercu en direct sur ton image, reglages simples.
- Nouveau : Infra-Orange (After Effects). Outils pour animer des cases de manga d'apres les tutos : decoupe en parties, cheveux et vetements (turbulence 4 / 42 et 52), clignement, sourcils, respiration, tete sur un nul, bouche, parallax 3D, ombre rouge soft light, colorisation.
- Corrections Creators Home : flou de mouvement par l'effet Transformation (angle 250) dans UltraJaune et Infra-Rouge ; apparition etiree, stretch en boucle, item qui flotte ; deformation goofy, flicker, transition glissee ; reverbe de fin et musique sous la voix (Ultra Bleu) ; flicker texte, compteur, texte qui monte, texte glisse, surligneur, fantome, mettre en valeur (Violet Cypher).

## 6.0 - 02/12/2026
- Interview A Hauteur d'Homme (AHH) retire : bandeau nom et fonction, logo en filigrane, carton de question, et le logo AHH des assets (AHH retire).
- Retours des fiches appliques. Identites : UltraJaune (creme), Infra-Rouge (rose, nouveau nom), Ultra Bleu (turquoise), Violet Cypher, chacun avec ta pfp en logo et une DA "case de manga en bichromie" (trame de points).
- Panneaux Premiere refaits facon Animation Composer / Flow : categories en pastilles, favoris, recents, recherche ( / ), apercus animes au survol, Duree / Intensite fixes en bas.
- UltraJaune marche aussi dans After Effects (images cles modifiables sur le calque selectionne). Ses apercus utilisent ton chibi.
- Ultra Bleu : voix chipmunk, grosse voix, voix robot, telephone, radio / talkie, echo, et vitesse progressive (ralentit progressivement, ralenti dramatique, accelere progressivement, freinage sec).
- Violet Cypher :
  - effets en double regroupes en cartes personnalisables (‹ variante ›, choix memorise) : 303 cartes -> 172 dans l'extension, 141 boutons -> 34 dans le panneau AE (bouton + menu) ;
  - Omori adouci ;
  - « ! » redessine en forme style manga (plus de police) ;
  - Glow + ombre retire.

## 5.9 - 01/12/2026
- Catalogue 7 (tes presets perso) : 142 boutons dans After Effects, onglet Catalogue 7 et 5 nouvelles categories de l'extension.
  - Apparitions : Woggle, basic, pop in/out, squish et arrivee Tahaa, rotations en boucle, slides Finzar, in/out kdo, 3D in/out, debut d'element et divers MMVA, Right / Wrong.
  - Secousses : fenetre « Secousse camera » (20 types, intensite, duree), fenetre « Coin Finzar » (shakes x force x zoom 110-150 %, slides, effets video), shake blur, swish 01-05, zoom sur zone (point MK Zone).
  - Textes : sous-titres MMVA (sur le texte selectionne uniquement), shakes de texte, pop Loann lettre par lettre, glow + ombre, chiffres qui defilent, fenetre « Compte a rebours » (duree, format, fin).
  - Transitions et cadres : transitions automatiques Pinguins, smooth slide 8 directions, spin, zoom, whip, wipe lines 01-05, cadres 90 % (Shorts).
  - Visuels : good / bad 01-05, fenetre « Carte CTA » (photo, nom, abonnes, bouton, cloche, curseur), effets video Finzar, effet rouge, lumiere 100, ombre d'affichage, turbulence Omori, shine.
- Silhouette « ? » (C8) : chaque objet selectionne devient noir avec un « ? » a sa taille et a sa place.
- Nouvelles extensions Premiere Pro : UltraJaune (mouvements de chibi), Infrarouge (zooms, zoom de A a B, zoom sur une zone cliquee), Ultra Bleu (effets de voix, nettoyage, vitesse d'un passage entre I et O). Apercus animes, duree et intensite reglables.

## 5.8 - 01/12/2026
- Double-check de la 5.7 : effets SK refaits avec les poignees de Bezier exactes de l'original (Boom verifie : ecart max 0,01 point), secousse complete (13 rebonds), Pop SK ajoute ; corrections calques 3D, position en dimensions separees, cameras, echo.
- Plans de travail relancables sans doublons ; Premiere cree les sequences sans fenetre (prereglage 1080p trouve automatiquement).
- Catalogue 6 : 23 effets Pack Trash (dont 3 fonds), 11 transitions, 11 effets documentaire, 3 effets interview A Hauteur d'Homme, bruitage auto (pop / whoosh / titre / bip).

## 5.7 - 01/12/2026
- 11 effets SK recrees d'apres le projet SK DISCORD PRESET (valeurs relevees image par image) : Boom, Zoom/Dezoom smooth, Zoom par paliers, Zoom/Dezoom continu, Secousse amortie, Balancement, Flash d'exposition, Apparition floue, Echo d'impact. Images cles reelles, modifiables.
- Plan de travail en un clic : After Effects (dossiers, compos 16:9 / 9:16 / miniature, grille des tiers en calque guide, sons) et Premiere (chutiers, sequences, import de rushs + sequence de derush).
- Assets trash essentiels (sons pop / whoosh / titres, bruitages, chibis, images) installes dans 2 - Bibliotheque\Assets trash.

## 5.6 - 28/11/2026
- Audit complet des effets (hors Pokemon) contre les videos de reference mesurees image par image.
- Pop refait : entree en 3 images, depassement ~5 %, stable a l'image 5 (avant : 121 %, 15 images).
- Tailles proportionnelles a la compo (4K et vertical corrects), texte qui s'ecrit sans glisser.
- Flash cale sur la coupe, zoom radial et tourbillon devenus de vrais zooms traversants, transitions a 0,25 s par defaut.
- 5 doublons fusionnes (sous-titres de reaction, onomatopee, damier etoiles, fleche, grille).
- Nouvelle extension : bibliotheque unique avec recherche, favoris, recents, apercus, preréglages.
- Nouvelle pipette (pipette native d'After Effects), historique des couleurs, palettes enregistrees.

## 5.5
- 37 effets du catalogue des showreels, apercus video dans l'extension, hexa + pipette, textes personnalises Pokemon.
