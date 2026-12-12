# UltraViolet V.1

Suite de 6 extensions pour After Effects et Premiere Pro (Violet Cypher, UltraJaune, Infra-Rouge, Ultra Bleu, Infra-Orange, Infra-Vert), anciennement Ultra Prism.

Kit de montage pour After Effects (extension + panneau), par GSeveN. Depot prive.

## Installer / mettre a jour
- **Avec Claude Code** (sur n'importe quel appareil, apres l'etape « Premiere fois ») : demande « mets a jour Violet Cypher ».
- **A la main (Windows)** : ferme After Effects, puis `powershell -ExecutionPolicy Bypass -File installer.ps1`.

## Premiere fois sur un nouvel appareil (Claude Code)
1. Installe Git for Windows et Claude Code.
2. Dans Claude Code : `/plugin marketplace add <URL de ce depot>` puis `/plugin install violet-cypher@violet-cypher`.
3. Demande « mets a jour Violet Cypher ».

## Contenu
- `extension/VioletCypher` : extension CEP (Fenetre > Extensions > Violet Cypher).
- `extension/UltraJaune`, `extension/Infrarouge` (Infra-Rouge), `extension/UltraBleu` : extensions Premiere Pro (Fenetre > Extensions dans Premiere).
- `extension/UltraLink` : Ultra Link, passerelle entre Photoshop, Premiere Pro, After Effects et Media Encoder (Fenetre > Extensions > Ultra Link dans chaque logiciel). Tests et conception : `outils/ultralink/`.
- `panneau/` : panneau ScriptUI (secours).
- `assets/` : logos, images, polices... des effets.
- `installer.ps1` : installation / mise a jour Windows.
- `plugins/violet-cypher` : plugin Claude Code (consignes de mise a jour).
- Bibliotheques Pokemon (plusieurs Go) : Google Drive, pas dans ce depot.
