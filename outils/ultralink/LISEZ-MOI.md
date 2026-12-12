# Ultra Link 1.0.0

Extension CEP qui envoie la sélection d'un logiciel Adobe vers un autre : Photoshop, Premiere Pro, After Effects, et Media Encoder en cible.
Code : `extension/UltraLink`. Conception détaillée : `CONCEPTION.md`.

## Installation
Elle passe par l'installateur commun du dépôt (`installer.ps1`), qui copie `extension/UltraLink` dans `%APPDATA%\Adobe\CEP\extensions\UltraLink`.
Ensuite, relance les logiciels et ouvre **Fenêtre > Extensions > Ultra Link**.

## Transferts

| De → vers | Mode |
|---|---|
| Photoshop → After Effects / Premiere Pro | PNG transparent aux dimensions du document (calque actif, ou document fusionné) |
| Premiere Pro (1 clip) → After Effects | fichier source, avec les points d'entrée et de sortie |
| Premiere Pro (séquence, plusieurs clips, clip imbriqué) → After Effects | `sequence.exportAsProject()` vers un `.prproj`, importé en compositions |
| Premiere Pro (image courante) → Photoshop | PNG via l'API QE |
| Premiere Pro (séquence active) → Media Encoder | `encodeSequence` avec un preset `.epr` (options avancées) |
| After Effects (calque avec fichier) → Premiere Pro | fichier source, avec les points d'entrée et de sortie |
| After Effects (comp) → Premiere Pro | rendu par la file de rendu (After Effects est bloqué pendant le rendu) |
| After Effects (image courante) → Photoshop | `saveFrameToPng` |
| After Effects (image fixe) → Photoshop / Premiere Pro | fichier source |
| After Effects (comp) → Media Encoder | `queueInAME` |

Media Encoder comme **source** n'est pas possible : son API ne donne accès ni à la sélection ni à la file d'attente.

## Organisation du code (`extension/UltraLink`)
```text
CSXS/manifest.xml   panneau visible + récepteur invisible (StartOn) pour PHXS/PHSP, PPRO, AEFT
index.html, style.css, img/   interface (DA du portfolio), logo, logos des logiciels
receiver.html       extension invisible qui traite la boîte de réception
js/                 cep, rules, cache, launcher, host-bridge, transport, job, main, receiver
host/               json.jsx (polyfill ES3), core.jsx (fonctions ul_*), adapters/ps|ppro|ae.jsx
```
Fichiers d'échange et journal : `Documents\UltraLink_Cache\` (`log.txt`).

## Tests sans Adobe
```text
node outils/ultralink/tests/rules.test.js
node outils/ultralink/tests/host-core.test.js
```

## Checklist de test dans les logiciels
En cas de souci, envoie le message affiché en bas du panneau et `Documents\UltraLink_Cache\log.txt`.

**A. Chargement**
1. [ ] Le panneau apparaît dans Photoshop, Premiere Pro et After Effects, et la barre du bas affiche « Prêt. ».
2. [ ] La sélection se met à jour quand tu cliques sur un autre calque, clip ou comp.
3. [ ] Récepteur invisible : ferme le panneau dans un logiciel, relance ce logiciel, puis regarde le journal. Une ligne « Récepteur actif dans PPRO (com.gseven.ultralink.receiver) » doit apparaître.

**B. Transferts**
4. [ ] Photoshop calque → After Effects (avec une comp active) : le PNG est placé à la tête de lecture.
5. [ ] Photoshop calque → Premiere Pro fermé : Premiere se lance. Ouvre un projet, et l'import se fait tout seul.
6. [ ] Premiere Pro clip → After Effects : les points d'entrée et de sortie sont respectés.
7. [ ] Premiere Pro séquence → After Effects : le projet est importé et la comp s'ouvre.
8. [ ] Premiere Pro, coche « image courante » → Photoshop.
9. [ ] After Effects calque vidéo → Premiere Pro, puis comp sans calque sélectionné → Premiere Pro (rendu).
10. [ ] After Effects, coche « image courante » → Photoshop.
11. [ ] Premiere Pro → Media Encoder (avec un preset `.epr`), puis After Effects → Media Encoder.

**C. Cas d'erreur**
12. [ ] Calque de réglage dans Photoshop : message « ne contient pas de pixels ».
13. [ ] Bouton **Annuler** pendant le lancement d'un logiciel.
