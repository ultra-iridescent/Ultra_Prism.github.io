/* Infrarouge : zooms et mouvements de camera (Essential Motion, Zooms Mx6, tes presets smooth, TrashEssentiel ; images a 30 i/s) */
window.PLUGIN = {
  id: "infrarouge", nom: "Infra-Rouge", couleur: "#fc7aa8", encre: "#2a0a17", logo: "img/logo.png", sprite: "photo", photo: "img/photo.jpg",
  aide: "Sélectionne le clip, place la tête de lecture, clique un zoom. « Zone » : clique un point de l'image pour zoomer dessus.",
  params: { dur: 2, amp: 100 },
  zoomPairs: true, zone: true, mb: true,
  groupes: [
    { t: "Zooms continus (sur la Durée)", fx: [
      { id: "leger", n: "Zoom léger +5 %", d: 60, dynDur: 1, k: { s: [[0, 100], [60, 105]] }, lin: 1 },
      { id: "lent", n: "Zoom lent +10 %", d: 60, dynDur: 1, k: { s: [[0, 100], [60, 110]] }, lin: 1 },
      { id: "normal", n: "Zoom +20 %", d: 60, dynDur: 1, k: { s: [[0, 100], [60, 120]] }, lin: 1 },
      { id: "rapide", n: "Zoom rapide +40 %", d: 60, dynDur: 1, k: { s: [[0, 100], [60, 140]] }, lin: 1 },
      { id: "clip7", n: "Clip +7 % (tout le clip)", d: 60, dynDur: 2, k: { s: [[0, 100], [60, 107]] }, lin: 1 },
      { id: "dlent", n: "Dezoom lent −10 %", d: 60, dynDur: 1, k: { s: [[0, 110], [60, 100]] }, lin: 1 },
      { id: "fond", n: "Zoom sur fond", d: 165, k: { s: [[0, 100], [165, 123]], r: [[0, 0], [165, 5.1]] }, info: "100 → 123 %, 0 → 5° sur 5,5 s" }
    ]},
    { t: "Coins & caméra", fx: [
      { id: "c_centre", n: "200 % au centre", d: 30, corner: [0.5, 0.5], k: { s: [[0, 100], [30, 200]] } },
      { id: "c_hg", n: "200 % haut gauche", d: 30, corner: [0.25, 0.25], k: { s: [[0, 100], [30, 200]] } },
      { id: "c_hd", n: "200 % haut droite", d: 30, corner: [0.75, 0.25], k: { s: [[0, 100], [30, 200]] } },
      { id: "c_bg", n: "200 % bas gauche", d: 30, corner: [0.25, 0.75], k: { s: [[0, 100], [30, 200]] } },
      { id: "c_bd", n: "200 % bas droite", d: 30, corner: [0.75, 0.75], k: { s: [[0, 100], [30, 200]] } },
      { id: "tangue", n: "Caméra qui tangue", d: 300, loop: 1, k: { x: [[0, 0], [31, -1.4], [56, 0.42], [86, 0.93], [151, 1.58], [190, -1.38], [300, 0]], s: [[0, 104], [56, 103.5], [103, 104.4], [163, 103.6], [222, 105.2], [300, 104]] }, pv: 6 },
      { id: "respire", n: "Mise au point qui respire", d: 60, loop: 1, k: { s: [[0, 100], [30, 106], [60, 100]] } },
      { id: "reveuse", n: "Rotation rêveuse", d: 600, k: { s: [[0, 106], [600, 110]], r: [[0, -2], [600, 3]] }, lin: 1, info: "image fixe, 20 s" },
      { id: "tilt_in", n: "Inclinaison + zoom avant", d: 90, k: { s: [[0, 100], [90, 115]], r: [[0, 0], [90, -4]] } },
      { id: "tilt_out", n: "Inclinaison + zoom arrière", d: 90, k: { s: [[0, 115], [90, 100]], r: [[0, -4], [90, 0]] } }
    ]},
    { t: "Entrées, sorties, glissés", fx: [
      { id: "from_b", n: "Arrive du bas", d: 12, k: { y: [[0, 100], [12, 0]] } },
      { id: "from_t", n: "Arrive du haut", d: 12, k: { y: [[0, -100], [12, 0]] } },
      { id: "from_l", n: "Arrive de gauche", d: 12, k: { x: [[0, -100], [12, 0]] } },
      { id: "from_r", n: "Arrive de droite", d: 12, k: { x: [[0, 100], [12, 0]] } },
      { id: "to_b", n: "Part en bas", d: 12, k: { y: [[0, 0], [12, 100]] } },
      { id: "to_t", n: "Part en haut", d: 12, k: { y: [[0, 0], [12, -100]] } },
      { id: "go_l", n: "Smooth go left", d: 20, k: { x: [[0, 0], [20, -100]] } },
      { id: "go_r", n: "Smooth go right", d: 20, k: { x: [[0, 0], [20, 100]] } },
      { id: "sfade", n: "Smooth scale fade (sortie)", d: 20, k: { s: [[0, 100], [20, 115]], o: [[0, 100], [20, 0]] } },
      { id: "sfade2", n: "Smooth scale fade (entrée)", d: 20, k: { s: [[0, 85], [20, 100]], o: [[0, 0], [20, 100]] } }
    ]},
    { t: "Fondus au noir", fx: [
      { id: "noir_in", n: "Ouverture au noir", fondu: "in", d: 18, k: { o: [[0, 0], [18, 100]] }, info: "0,6 s au début du clip" },
      { id: "noir_out", n: "Fermeture au noir", fondu: "out", d: 24, k: { o: [[0, 100], [24, 0]] }, info: "0,8 s à la fin du clip" },
      { id: "noir_io", n: "Ouverture + fermeture", fondu: "io", d: 60, k: { o: [[0, 0], [18, 100], [36, 100], [60, 0]] }, info: "les deux d'un coup" },
      { id: "noir_lent", n: "Fermeture lente", fondu: "out", fin: "duree", d: 60, k: { o: [[0, 100], [60, 0]] }, info: "pendant la Durée" },
      { id: "noir_fin", n: "Fin du montage", fondu: "fin", d: 24, k: { o: [[0, 100], [24, 0]] }, info: "toutes les pistes, rien à sélectionner" }
    ]},
    { t: "Effets & transitions (Creators Home)", fx: [
      { id: "ch_focus", n: "Zoom focus lent", d: 60, dynDur: 2, k: { s: [[0, 100], [60, 130]] }, info: "tout le clip, progressif + flou" },
      { id: "ch_goofy", n: "Déformation goofy", vfx: "goofy", info: "turbulence 75/75, évolution 0 → 750" },
      { id: "ch_flicker", n: "Flicker", vfx: "flicker", info: "stroboscope 0,04 / 0,08, 95 %" },
      { id: "ch_slide_h", n: "Transition glissée ↑", vfx: "slide", dir: "h", info: "sélectionne les 2 clips" },
      { id: "ch_slide_b", n: "Transition glissée ↓", vfx: "slide", dir: "b" },
      { id: "ch_slide_g", n: "Transition glissée ←", vfx: "slide", dir: "g" },
      { id: "ch_slide_d", n: "Transition glissée →", vfx: "slide", dir: "d" }
    ]}
  ]
};
