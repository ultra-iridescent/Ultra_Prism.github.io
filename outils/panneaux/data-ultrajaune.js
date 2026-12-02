/* UltraJaune : animations de chibi (valeurs de tes presets Creators' Home, Pinguins, TrashEssentiel ; images a 30 i/s)
   x / y = decalage en % de l'image ; ax / ay = position absolue 0-1 ; pv = agrandissement de l'apercu */
window.PLUGIN = {
  id: "ultrajaune", nom: "UltraJaune", couleur: "#f8e6c2", encre: "#2b2116", logo: "img/logo.png", chibi: "img/chibi.png", hotes: "Premiere Pro et After Effects", sprite: "chibi", mb: true,
  aide: "Sélectionne le chibi dans la timeline, place la tête de lecture, clique un mouvement.",
  aideAE: "Sélectionne le calque du chibi, place la tête de lecture, clique un mouvement (images clés modifiables).",
  params: { dur: 2, amp: 100 },
  groupes: [
    { t: "Creators Home", fx: [
      { id: "ch_etire", n: "Apparition étirée", d: 10, k: { sx: [[0, 0], [7, 102], [10, 100]] }, info: "0 → 102 → 100 % en 10 img + flou" },
      { id: "ch_stretch", n: "Stretch (boucle)", d: 120, loop: 1, k: { sx: [[0, 105], [30, 100], [60, 105], [90, 100], [120, 105]], r: [[0, -2], [60, 2], [120, -2]] }, info: "largeur 105/100 %, ±2°" },
      { id: "ch_flotte", n: "Item qui flotte", d: 60, loop: 1, k: { y: [[0, 0], [30, -6.9], [60, 0]] }, pv: 3, info: "−75 px puis retour, chaque seconde" }
    ]},
    { t: "Parler & réagir", fx: [
      { id: "parle", n: "Parle", d: 7, loop: 1, k: { sy: [[0, 100], [3.5, 97], [7, 100]] }, info: "97 % toutes les 3,5 img, sur la Durée" },
      { id: "rire_calme", n: "Rire calme", d: 10, loop: 1, k: { y: [[0, 0], [5, -0.6], [10, 0]] }, pv: 8 },
      { id: "rire", n: "Rire", d: 10, loop: 1, k: { y: [[0, 0], [5, -1.2], [10, 0]], r: [[0, 0], [5, -1], [10, 0]] }, pv: 6 },
      { id: "rire_fort", n: "Rire fort", d: 10, loop: 1, k: { y: [[0, 0], [5, -2], [10, 0]], r: [[0, 0], [5, -2.5], [10, 0]], sy: [[0, 100], [5, 104], [10, 100]] }, pv: 5 },
      { id: "enerve", n: "Énervement", d: 6, loop: 1, k: { x: [[0, 0.25], [1, -0.25], [2, 0.2], [3, -0.2], [4, 0.15], [5, -0.1], [6, 0]] }, pv: 12 },
      { id: "flotte", n: "Flottement", d: 90, loop: 1, k: { y: [[0, 0], [18, -0.21], [36, 0.15], [54, -0.27], [72, 0.2], [90, 0]] }, pv: 14 },
      { id: "hesite", n: "Hésitation", d: 30, k: { x: [[0, 0], [18, -11.2], [30, 0]] } },
      { id: "ecrase_in", n: "Écrasement in", d: 2, k: { sy: [[0, 97], [2, 100]] } },
      { id: "ecrase_out", n: "Écrasement out", d: 2, k: { sy: [[0, 100], [2, 97]] } }
    ]},
    { t: "Entrées & sorties", fx: [
      { id: "entree_g", n: "Entrée par la gauche", d: 4.6, k: { x: [[0, -44.9], [4.6, 0]] }, info: "TrashEssentiel" },
      { id: "entree_d", n: "Entrée par la droite", d: 6.6, k: { x: [[0, 30.4], [6.6, 0]] } },
      { id: "pop", n: "Pop", d: 3.9, k: { s: [[0, 1], [3.9, 100]] } },
      { id: "centre", n: "Arrivée centre", d: 14.5, k: { s: [[0, 40], [14.5, 100]] } },
      { id: "diag", n: "Arrivée diagonale", d: 104, k: { x: [[0, 27.6], [7.5, 0]], y: [[0, -50], [7.5, 0]], s: [[0, 100], [104, 104]], r: [[0, -4], [104, -6]] } },
      { id: "tremble_in", n: "Tremblement in", d: 12, k: { x: [[0, 73.6], [12, 0]], r: [[5, 0], [7, 3], [9, -3], [11, 1.5], [12, 0]] } },
      { id: "tremble_out", n: "Tremblement out", d: 12, k: { x: [[0, 0], [12, 73.6]], r: [[0, 0], [1, 1.5], [3, -3], [5, 3], [7, 0]] } },
      { id: "bord", n: "Apparaît du bord", d: 19, k: { ax: [[0, 1.1635], [19, 0.9359]], r: [[0, 0], [19, -24]] } },
      { id: "angle", n: "Apparaît de l'angle", d: 19, k: { ax: [[0, -0.12], [19, 0.0572]], r: [[0, 0], [19, 24]] } },
      { id: "transition", n: "Transition chibi", d: 24, k: { ax: [[0, -0.6], [24, 1.6]], s: [[0, 220], [24, 220]] } }
    ]},
    { t: "Déplacements & combat", fx: [
      { id: "panique_d", n: "Panique vers la droite", d: 30, k: { ax: [[0, -0.085], [30, 1.108]], r: [[0, 0], [4, 2], [25, 2], [30, 0]] } },
      { id: "panique_g", n: "Panique vers la gauche", d: 30, k: { ax: [[0, 1.085], [30, -0.108]], r: [[0, 0], [4, -2], [25, -2], [30, 0]] } },
      { id: "marche_g", n: "Parle en marchant (gauche)", d: 48, k: { x: [[0, 0], [48, -2.66]], r: [[0, 0], [10, 5], [19, -1.5], [29, 3], [38, -1.5], [48, 3]] }, pv: 4 },
      { id: "marche_d", n: "Parle en marchant (droite)", d: 48, k: { x: [[0, 0], [48, 2.66]], r: [[0, 0], [10, -5], [19, 1.5], [29, -3], [38, 1.5], [48, -3]] }, pv: 4 },
      { id: "coup1", n: "Coup 1", d: 22, k: { r: [[0, 0], [22, 7.5]] } },
      { id: "coup2", n: "Coup 2", d: 22, k: { r: [[0, 0], [22, -7.5]] } },
      { id: "frappe", n: "Frapper", d: 12, k: { r: [[0, 0], [3, 12], [12, 0]], x: [[0, 0], [3, 3], [12, 0]] }, pv: 3 },
      { id: "rot5d", n: "Rotation 5° droite", d: 10, k: { r: [[0, 0], [10, 5]] } },
      { id: "rot5g", n: "Rotation 5° gauche", d: 10, k: { r: [[0, 0], [10, -5]] } }
    ]},
    { t: "Zooms & positions", fx: [
      { id: "z105", n: "Zoom 100 → 105", d: 15, k: { s: [[0, 100], [15, 105]] } },
      { id: "z110", n: "Zoom 100 → 110", d: 15, k: { s: [[0, 100], [15, 110]] } },
      { id: "dz105", n: "Dezoom 105 → 100", d: 15, k: { s: [[0, 105], [15, 100]] } },
      { id: "dz110", n: "Dezoom 110 → 100", d: 15, k: { s: [[0, 110], [15, 100]] } },
      { id: "fixe_c", n: "Fixe au centre", d: 1, set: { ax: 0.5 }, k: {} },
      { id: "fixe_d", n: "Fixe à droite", d: 1, set: { ax: 0.78 }, k: {} },
      { id: "fixe_g", n: "Fixe à gauche", d: 1, set: { ax: 0.22 }, k: {} },
      { id: "taille80", n: "Chibi 80 %", d: 1, set: { s: 80 }, k: {} },
      { id: "taille130", n: "Chibi 130 %", d: 1, set: { s: 130 }, k: {} }
    ]}
  ]
};
