"""Recopie les fichiers communs (outils/commun) dans chaque extension. A lancer apres toute modification d'un fichier commun."""
import pathlib, shutil
R = pathlib.Path(__file__).resolve().parent; C = R / "commun"; X = R.parent / "extension"
TOUS = ["VioletCypher", "UltraJaune", "Infrarouge", "UltraBleu", "InfraOrange", "InfraVert"]
OU = {"prism.js": TOUS, "prism.css": TOUS, "host/prism.jsx": TOUS, "host/up_core.jsx": TOUS,
      "panel.js": ["UltraJaune", "Infrarouge", "UltraBleu", "InfraOrange"], "host/vcpr.jsx": ["UltraJaune", "Infrarouge", "UltraBleu"]}
for f, L in OU.items():
    for e in L: shutil.copyfile(C / f, X / e / f)
print("fichiers communs recopies")
