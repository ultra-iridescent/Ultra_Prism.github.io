# Outils de fabrication

- `infravert/` : `looks.py` = les 53 looks relevés dans les reels (valeurs Lightroom) ; `build.py` génère les LUT `.cube`, les presets `.xmp` et les aperçus ; `pack.py` assemble et installe l'extension Infra-Vert.
- `panneaux/` : sources communes des panneaux UltraJaune, Infra-Rouge, Ultra Bleu et Infra-Orange (`panel.js`, `style.css`, `index.html`, `data-*.js`, moteurs `host/*.jsx`) ; `build61.py` construit les extensions.
- `logos/` : logos 256 px tirés des pfp.

Les chemins dans les scripts pointent vers `%TEMP%\vc` : recopier ces dossiers à cet endroit avant de relancer, ou adapter les chemins.
