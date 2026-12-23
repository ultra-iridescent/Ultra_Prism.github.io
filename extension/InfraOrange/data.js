/* Infra-Orange : outils After Effects pour animer des cases de manga (methode des tutos @zehngli, Visual Alters...) */
window.PLUGIN = {
  id: "infraorange", nom: "Infra-Orange", couleur: "#fb9d27", encre: "#2a1400", logo: "img/logo.png", hotes: "After Effects", sprite: "manga", host: "io",
  aide: "1. Importe ta case  2. Découpe les parties  3. Précompose  4. Anime chaque partie  5. Style manga. Sélectionne le calque avant de cliquer.",
  apercus: ["comp916", "comp169", "import", "part_cheveux", "part_oeil_haut", "part_oeil_bas", "part_sourcil", "part_bouche", "part_main", "part_vetement", "precomp", "cheveux", "vetement", "vent", "clignement", "sourcil", "respiration", "tete", "bouche", "main", "parallax", "zoom_lent", "pan_v", "pan_h", "impact", "lignes", "transition", "ombre", "teinte_peau", "teinte_cheveux", "teinte_vetement", "contour", "lumiere"],
  params: { dur: 4, amp: 100 },
  groupes: [
    { t: "1 · Préparer", fx: [
      { id: "comp916", n: "Compo manga 9:16", info: "1080×1920, fond papier" },
      { id: "comp169", n: "Compo manga 16:9", info: "1920×1080" },
      { id: "import", n: "Importer la case / les parties", info: "PNG détourés, centrés" },
      { id: "part_cheveux", n: "Partie : cheveux", info: "copie + masque à redessiner" },
      { id: "part_oeil_haut", n: "Partie : œil (haut)" },
      { id: "part_oeil_bas", n: "Partie : œil (bas)" },
      { id: "part_sourcil", n: "Partie : sourcil" },
      { id: "part_bouche", n: "Partie : bouche" },
      { id: "part_main", n: "Partie : main" },
      { id: "part_vetement", n: "Partie : vêtement" },
      { id: "precomp", n: "Précomposer la sélection", info: "pour colorier dedans" }
    ]},
    { t: "2 · Animer", fx: [
      { id: "cheveux", n: "Cheveux qui bougent", info: "turbulence 4, taille 42", d: 60, loop: 1, k: { r: [[0, 0], [30, 2], [60, 0]], sx: [[0, 100], [30, 103], [60, 100]] } },
      { id: "vetement", n: "Vêtement qui flotte", info: "turbulence 4, taille 52", d: 60, loop: 1, k: { sy: [[0, 100], [30, 102], [60, 100]], x: [[0, 0], [30, 2], [60, 0]] } },
      { id: "vent", n: "Vent (ondulation)", d: 40, loop: 1, k: { r: [[0, -2], [20, 2], [40, -2]] } },
      { id: "clignement", n: "Clignement d'yeux", info: "toutes les 3,4 s", d: 30, loop: 1, k: { sy: [[0, 100], [18, 100], [21, 10], [24, 100], [30, 100]] } },
      { id: "sourcil", n: "Sourcils (avec le clignement)", d: 30, loop: 1, k: { y: [[0, 0], [18, 0], [21, 4], [24, 0], [30, 0]] } },
      { id: "respiration", n: "Respiration", info: "1,2 %, ancre en bas", d: 96, loop: 1, k: { sy: [[0, 100], [48, 103], [96, 100]] } },
      { id: "tete", n: "Tête qui tourne (nul au cou)", info: "sélectionne tête + yeux + cheveux", d: 120, loop: 1, k: { r: [[0, 0], [30, 4], [90, -4], [120, 0]] } },
      { id: "bouche", n: "Bouche qui parle", info: "lèvres, dents, langue séparées · auto ou voix", d: 16, loop: 1, k: { sy: [[0, 60], [4, 110], [8, 70], [12, 105], [16, 60]] } },
      { id: "main", n: "Main qui bouge", info: "ancre au poignet", d: 50, loop: 1, k: { r: [[0, -3], [25, 3], [50, -3]] } }
    ]},
    { t: "3 · Caméra & profondeur", fx: [
      { id: "transition", n: "Transition entre deux cases", info: "1 masque par case, ou 2 calques, ou sur la coupe" },
      { id: "parallax", n: "Profondeur 3D (parallax)", info: "plans en 3D + caméra qui avance", d: 90, k: { s: [[0, 100], [90, 108]], x: [[0, 0], [90, 3]] } },
      { id: "zoom_lent", n: "Zoom lent", info: "+8 % sur la Durée", d: 90, lin: 1, k: { s: [[0, 100], [90, 108]] } },
      { id: "pan_v", n: "Balayage vertical", info: "parcourt la planche", d: 90, k: { y: [[0, 12], [90, -12]] } },
      { id: "pan_h", n: "Balayage horizontal", d: 90, k: { x: [[0, 12], [90, -12]] } },
      { id: "impact", n: "Image d'impact", info: "N&B inversé, 4 images", d: 8, k: { o: [[0, 100], [2, 30], [4, 100], [8, 100]] } },
      { id: "lignes", n: "Lignes de concentration", info: "vibrent à 12 i/s", d: 12, loop: 1, k: { s: [[0, 100], [6, 104], [12, 100]] } }
    ]},
    { t: "4 · Style manga", fx: [
      { id: "ombre", n: "Ombre dramatique rouge", info: "lumière douce au-dessus du perso" },
      { id: "teinte_peau", n: "Colorier : peau" },
      { id: "teinte_cheveux", n: "Colorier : cheveux" },
      { id: "teinte_vetement", n: "Colorier : vêtement" },
      { id: "contour", n: "Contour blanc (autocollant)" },
      { id: "lumiere", n: "Lumière (glow + rayons)" }
    ]}
  ]
};
