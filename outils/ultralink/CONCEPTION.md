# Ultra Link — Document de conception (v0.1)

> Statut : conception initiale. Ultra Link 1.0.0 la met en œuvre, avec le transfert de séquence vers After Effects (.prproj) déjà inclus (voir LISEZ-MOI.md).
> Nom de travail initial : CreativeBridge.

---

## 1. Périmètre

### Inclus dans la v1 (MVP)
| # | Transfert | Priorité |
|---|---|---|
| T1 | Photoshop (calque / document) → After Effects | P0 |
| T2 | Photoshop (calque / document) → Premiere Pro | P0 |
| T3 | Premiere Pro (clip unique) → After Effects | P0 |
| T4 | After Effects (calque avec source / comp) → Premiere Pro | P0 |
| T5 | Premiere Pro (image à la tête de lecture) → Photoshop | P1 |
| T6 | After Effects (image courante) → Photoshop | P1 |
| T7 | Premiere Pro (séquence) → Media Encoder | P1 |
| T8 | After Effects (comp) → Media Encoder | P1 |
| T9 | Premiere Pro (séquence / multi-sélection) → After Effects via `.prproj` | P2 |

### Exclus de la v1
- Media Encoder comme **source** : l'API ne le permet pas proprement. C'est reporté en v2 (import des fichiers encodés).
- Le transfert des effets, des vitesses et de l'étalonnage de Premiere Pro.
- La migration UXP. L'architecture la prépare toutefois en isolant la logique métier (voir §3).

### Hypothèses
- Versions 2024 à 2026, avec CSXS 11 ou 12.
- Windows 11 et macOS.
- Un seul utilisateur, sur une seule machine : pas de transfert réseau.

---

## 2. Vue d'ensemble

```text
┌──────────────────────── Application SOURCE (ex. Photoshop) ────────────────────────┐
│                                                                                      │
│  ┌─────────────── Panneau CEP (client/) ───────────────┐     ┌──── ExtendScript ────┐ │
│  │  UI (index.html)                                    │     │  bridge_host.jsx     │ │
│  │   └─ Controller (app.js)                            │◄───►│   ├─ core/ (ES3)     │ │
│  │        ├─ SelectionWatcher                          │ eval│   ├─ adapters/ps.jsx │ │
│  │        ├─ CompatibilityRules  (pur, testable)       │Script   ├─ adapters/ppro   │ │
│  │        ├─ JobRunner (machine d'états)               │     │   └─ adapters/ae     │ │
│  │        ├─ AppLauncher (Node : tasklist/pgrep/spawn) │     └──────────┬───────────┘ │
│  │        ├─ CacheManager (Node : fs)                  │                │             │
│  │        └─ Transport ─────────────┐                  │                │ BridgeTalk  │
│  └──────────────────────────────────┼──────────────────┘                │ (PS, AE,AME)│
└─────────────────────────────────────┼───────────────────────────────────┼────────────┘
                                      │ inbox/<cible>/<jobId>.json         │
                                      ▼ (fichiers)                         ▼
┌──────────────────────── Application CIBLE (ex. Premiere Pro) ──────────────────────┐
│  Récepteur : extension invisible « Ultra Link.Receiver » (démarrage auto)       │
│     └─ InboxWatcher → evalScript(ul_import(job)) → écrit outbox/<jobId>.ack.json    │
└──────────────────────────────────────────────────────────────────────────────────────┘
```

### Idée clé : un récepteur dans chaque application cible
Le bundle déclare **deux extensions** :

1. **`com.gseven.ultralink.panel`** : le panneau visible, avec l'interface et la source des transferts.
2. **`com.gseven.ultralink.receiver`** : une extension invisible, sans interface, démarrée automatiquement avec l'application (`<StartOn>` sur `ApplicationActivate`). Elle surveille `inbox/<app>/` et exécute les imports.

L'utilisateur n'a donc **pas besoin d'ouvrir le panneau dans la cible**. C'est aussi un transport identique pour toutes les applications. BridgeTalk reste un **plan B** pour Photoshop et After Effects, et le canal natif pour Media Encoder.

> ⚠️ Risque R1 (§10) : le démarrage automatique (`StartOn`) doit être validé dans Premiere Pro. Si Premiere Pro ne le prend pas en charge, il faudra lui demander de garder le panneau ouvert dans l'espace de travail.

---

## 3. Découpage en modules

### 3.1 Côté client (JavaScript moderne, Node activé)

| Module | Responsabilité | Dépendances |
|---|---|---|
| `HostBridge` | Encapsule `CSInterface.evalScript` : promesse, encodage des arguments, décodage `{ok, data, error}` | CSInterface |
| `SelectionWatcher` | S'abonne aux événements de l'hôte (PS `slct`, PPRO `onActiveSequenceSelectionChanged`), interroge AE toutes les 1,5 s quand le panneau est visible, et émet `selectionChanged(SelectionDescriptor)` | HostBridge |
| `CompatibilityRules` | **Fonction pure** `(selection, options) → TargetAvailability[]`. Ne dépend de rien d'Adobe et peut être testée sous Node | — |
| `JobRunner` | Machine d'états d'un transfert (§6) : délais, annulation, progression | tous |
| `AppLauncher` | `isRunning(app)`, `launch(app)`, `waitReady(app, timeout)` | Node `child_process` |
| `CacheManager` | Arborescence, nommage, purge de `tmp/`, journal | Node `fs` |
| `Transport` | `deliver(job)` : écrit dans l'inbox ou envoie par BridgeTalk ; attend l'`ack` | fs, HostBridge |
| `UI` | Affichage uniquement : reçoit un état et le dessine | — |

### 3.2 Côté hôte (ExtendScript ES3)

```text
host/
├── json2.js
├── core.jsx          # ul_ok/ul_err, encode/decode, log, util chemins
├── adapters/
│   ├── ps.jsx        # getSelection, exportImage, importImage
│   ├── ppro.jsx      # getSelection, exportSource, exportFrame, exportPrproj, sendToAME, importMedia
│   └── ae.jsx        # getSelection, exportSource, renderComp, exportFrame, queueInAME, importMedia
└── bridge_host.jsx   # point d'entrée : #include + routeur selon l'application hôte
```

**Interface publique**, identique dans les trois applications. Chaque adaptateur implémente ce qu'il sait faire et renvoie `E_UNSUPPORTED` pour le reste.

| Fonction | Entrée | Sortie |
|---|---|---|
| `ul_ping()` | — | `{app, version, projectOpen}` |
| `ul_getSelection()` | — | `SelectionDescriptor` |
| `ul_export(jobEnc)` | `TransferJob` (encodé) | `{files:[...], meta}` |
| `ul_import(jobEnc)` | `TransferJob` (encodé) | `{imported:[...], placed:bool}` |
| `ul_focus()` | — | `{}` |

**Convention de retour** : chaque fonction renvoie **toujours** une chaîne JSON `{"ok":true,"data":...}` ou `{"ok":false,"error":{"code":"E_...","message":"..."}}`. Le code ExtendScript ne lève jamais d'exception jusqu'au client.

**Passage des arguments** : `encodeURIComponent(JSON.stringify(job))` côté client, `JSON.parse(decodeURIComponent(s))` côté hôte. Cela évite tous les problèmes d'échappement (guillemets, antislashs Windows, retours à la ligne, accents), et les deux fonctions existent en ES3.

---

## 4. Modèle de données

### 4.1 `SelectionDescriptor`
```json
{
  "app": "PPRO",
  "kind": "VIDEO",
  "label": "Interview_A.mp4",
  "count": 1,
  "sourcePath": "D:/Rushes/Interview_A.mp4",
  "hasSourceFile": true,
  "width": 3840, "height": 2160,
  "fps": 25,
  "durationSec": 12.4,
  "inPointSec": 2.0, "outPointSec": 9.5,
  "playheadSec": 4.2,
  "hasAlpha": false,
  "projectOpen": true
}
```
`kind` ∈ `NONE | IMAGE | VIDEO | SEQUENCE | COMP | MULTI`

### 4.2 `TransferJob`
```json
{
  "id": "20261211-143052-7f3a",
  "createdAt": "2026-12-11T14:30:52Z",
  "source": "PPRO",
  "target": "AEFT",
  "mode": "SOURCE_FILE",
  "selection": { "...": "SelectionDescriptor" },
  "options": {
    "placeInTarget": true,
    "frameCapture": false,
    "amePresetPath": null
  },
  "payload": {
    "files": ["D:/Rushes/Interview_A.mp4"],
    "trim": { "inSec": 2.0, "outSec": 9.5 }
  },
  "status": "DELIVERED"
}
```
`mode` ∈ `PNG_EXPORT | SOURCE_FILE | FRAME_PNG | RENDER_MOV | PRPROJ | AME_QUEUE`

### 4.3 Accusé de réception (`outbox/<jobId>.ack.json`)
```json
{ "id": "…", "ok": true, "imported": ["…"], "placed": true, "error": null }
```

---

## 5. Règles de compatibilité

```text
source  kind       frameCapture  → cibles (mode)
PS      IMAGE      —             → AEFT (PNG_EXPORT), PPRO (PNG_EXPORT)
PPRO    VIDEO      false         → AEFT (SOURCE_FILE)
PPRO    VIDEO      true          → PHXS (FRAME_PNG)
PPRO    SEQUENCE   false         → AEFT (PRPROJ), AME (AME_QUEUE)
PPRO    SEQUENCE   true          → PHXS (FRAME_PNG)
PPRO    MULTI      —             → AEFT (PRPROJ)
AE      VIDEO      false         → PPRO (SOURCE_FILE si hasSourceFile, sinon RENDER_MOV)
AE      COMP       false         → PPRO (RENDER_MOV), AME (AME_QUEUE)
AE      VIDEO|COMP true          → PHXS (FRAME_PNG)
*       NONE       —             → aucune
cible == source                  → toujours grisée
```
Chaque cible grisée porte une **raison** affichée en infobulle, par exemple « Photoshop n'accepte que des images : coche "Capturer l'image courante" ».

Cette table vit dans un seul fichier (`client/rules.js`) et dispose de tests unitaires Node, sans Adobe.

---

## 6. Déroulement d'un transfert

```text
 IDLE
  │ clic sur la cible
  ▼
 VALIDATING ── règle KO ─────────────────────────────► FAILED(E_INCOMPATIBLE)
  │
  ▼
 EXPORTING   (evalScript ul_export dans la SOURCE)
  │          PNG / frame / .prproj / rendu .mov / rien si SOURCE_FILE
  ├─ erreur ────────────────────────────────────────► FAILED(code hôte)
  ▼
 ENSURING_TARGET
  │  isRunning? ── non ──► LAUNCHING ── > 120 s ──────► FAILED(E_LAUNCH_TIMEOUT)
  │                           │ ready
  ◄───────────────────────────┘
  │  ping : projectOpen? ── non ──────────────────────► FAILED(E_NO_PROJECT)  (+ conseil)
  ▼
 DELIVERING  (inbox/<cible>/<id>.json ou BridgeTalk)
  ▼
 AWAITING_ACK ── > 60 s ──────────────────────────────► FAILED(E_ACK_TIMEOUT)
  ▼
 DONE → ul_focus() dans la cible + statut « ✓ Importé dans After Effects »
```

- **Annulation** : possible jusqu'à `DELIVERING` inclus.
- **Concurrence** : un seul job actif par panneau. Les clics suivants sont ignorés et le bouton est désactivé pendant le transfert.
- **Rendu After Effects (`RENDER_MOV`)** : prévenir **avant** de lancer (« le rendu bloquera After Effects ~N s ») et proposer AME comme alternative.

### Détection « application prête »
1. **Processus présent** : `tasklist /FI "IMAGENAME eq AfterFX.exe"` sous Windows, `pgrep -x "After Effects"` sous macOS.
2. **Application réellement prête** : le récepteur écrit `outbox/<APP>.alive` (avec un horodatage) toutes les 2 s. Un fichier « alive » récent signifie que la cible est prête. C'est plus fiable que `BridgeTalk.isRunning`, qui répond `true` avant la fin du chargement.

### Lancement
Ordre de tentative :
1. `BridgeTalk.launch(BridgeTalk.getSpecifier(appName))`, exécuté dans l'hôte source.
2. Recherche de l'exécutable de l'année la plus récente, avec `child_process.spawn(..., {detached:true})`.

Les deux chemins sont journalisés.

---

## 7. Détails par adaptateur (points délicats)

### Photoshop (`ps.jsx`)
- **Export d'un calque** : dupliquer le calque actif vers un nouveau document **de la même taille**, en transparence, convertir en RVB 8 bits, enregistrer en PNG, puis fermer sans enregistrer. Le document de l'utilisateur ne doit jamais être modifié.
- **Cas particuliers** :
  - Groupe → aplatir le duplicata.
  - Objet dynamique → pixelliser le duplicata.
  - Calque de réglage ou calque vide → `E_NO_PIXELS`.
  - Aucun document ouvert → `kind: NONE`.
- **Import d'une image capturée** : ouvrir la PNG, puis, si un document est ouvert et que l'option « en nouveau calque » est active, la placer comme calque incorporé.

### Premiere Pro (`ppro.jsx`)
- **Sélection** : `activeSequence.getSelection()` pour un clip, puis `projectItem.getMediaPath()`, ainsi que `clip.inPoint` et `clip.outPoint`.
- **Image à la tête de lecture** : passe par l'API QE (`app.enableQE()`, puis `qe.project.getActiveSequence().exportFramePNG(...)`), dans un try/catch dédié, avec l'erreur `E_QE_UNAVAILABLE` en cas d'échec.
- **Import** : `app.project.importFiles([...], true, bin)` dans un chutier « Ultra Link », puis, en option, `activeSequence.videoTracks[0].overwriteClip(item, playhead)`.
- **AME** : `app.encoder.launchEncoder()`, puis `encodeSequence(seq, outPath, presetPath, 0)` et `startBatch()` (au choix).

### After Effects (`ae.jsx`)
- **Sélection** : `app.project.activeItem` (CompItem), puis `selectedLayers[0].source.file` pour savoir si le calque a un fichier source.
- **Import** : `app.project.importFile(new ImportOptions(file))`, puis, en option, `activeItem.layers.add(item)` avec `inPoint` et `outPoint` réglés selon le trim. Tout cela dans `app.beginUndoGroup("Ultra Link")`.
- **Import d'un `.prproj` (T9)** : `ImportOptions` avec un fichier `.prproj`. Le comportement de la boîte de dialogue de sélection de séquence est à valider (risque R4).
- **Image courante** : `comp.saveFrameToPng(comp.time, file)`, puis attente que le fichier existe et que sa taille soit stable.

---

## 8. Cache et fichiers

```text
~/Documents/UltraLink_Cache/
├── media/2026-12-11/<jobId>_<nom_sanitisé>.png   # JAMAIS purgé automatiquement
├── tmp/                                         # .prproj temporaires, rendus intermédiaires — purge > 24 h
├── inbox/{PHXS,PPRO,AEFT,AME}/<jobId>.json      # supprimé par le récepteur après traitement
├── outbox/<jobId>.ack.json, <APP>.alive         # purge > 1 h
└── log.txt                                      # rotation à 1 Mo (log.1.txt)
```
- **Nettoyage des noms** : remplacer `\/:*?"<>|`, garder les accents et limiter à 80 caractères.
- **Écriture atomique dans l'inbox** : écrire dans `.tmp`, puis renommer. Le récepteur ne lit que les fichiers `.json`.
- **Option** « Copier dans le dossier du projet cible » : si le projet cible est enregistré, les médias sont copiés à côté de lui, dans `Ultra Link Media/`.

---

## 9. Interface du panneau

```text
┌─ Ultra Link ─────────────────── [Cache] [↻] ┐
│ Sélection                                        │
│ ┌──────────────────────────────────────────────┐ │
│ │ 🎞  Interview_A.mp4                           │ │
│ │ Clip vidéo · 3840×2160 · 25 i/s · 00:07:12   │ │
│ └──────────────────────────────────────────────┘ │
│ ☐ Capturer l'image courante pour Photoshop       │
│ ☑ Placer sur la timeline / composition cible     │
│                                                  │
│ Envoyer vers                                     │
│ ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐      │
│ │   Ps   │ │   Pr   │ │   Ae   │ │  AME   │      │
│ │ grisé  │ │(source)│ │ ●prêt  │ │ fermé  │      │
│ └────────┘ └────────┘ └────────┘ └────────┘      │
│                                                  │
│ ▸ Options avancées (preset AME, copie projet…)   │
├──────────────────────────────────────────────────┤
│ ⏳ Lancement d'After Effects… 34 s   [Annuler]   │
└──────────────────────────────────────────────────┘
```
- **Badges d'état des cibles** : `● prête`, `○ fermée` (sera lancée), `grisée` (incompatible, avec infobulle), `source`.
- **Thème** : les couleurs viennent de `getHostEnvironment().appSkinInfo` et sont mises à jour sur l'événement `ThemeColorChanged`.
- **Largeur minimale** : 260 px, mise en page sur une seule colonne en dessous.

---

## 10. Risques et prototypes à valider en premier

| ID | Risque | Prototype de validation (étape 0) | Plan B |
|---|---|---|---|
| R1 | `StartOn` du récepteur invisible non pris en charge dans PPRO | Extension minimale qui écrit un fichier au démarrage de chaque application | Panneau visible obligatoire dans la cible |
| R2 | `exportFramePNG` via QE absent ou cassé | Appel isolé dans PPRO 2025 et 2026 | Export d'une image via `encodeSequence` + preset PNG une image |
| R3 | `saveFrameToPng` asynchrone ou absent | Appel isolé et mesure du délai | Rendu d'une image via la file de rendu avec un module de sortie PNG |
| R4 | Import `.prproj` dans AE : dialogue de séquence bloquant | Test manuel puis par script | Reporter T9 en v2 |
| R5 | `BridgeTalk.launch` refuse de lancer une application (version, chemin) | Test depuis PS → AE et AE → PS | Lancement par exécutable (Node) |
| R6 | Événement de sélection PS trop fréquent (performance) | Mesurer sur un document lourd | Regrouper les appels (300 ms) |

---

## 11. Codes d'erreur

| Code | Message affiché |
|---|---|
| `E_NO_SELECTION` | Sélectionne un calque, un clip ou une composition. |
| `E_INCOMPATIBLE` | Cette application n'accepte pas ce type de média. |
| `E_NO_PIXELS` | Le calque sélectionné ne contient pas de pixels. |
| `E_NO_SOURCE_FILE` | Ce calque n'a pas de fichier source : utilise le rendu. |
| `E_QE_UNAVAILABLE` | La capture d'image n'est pas disponible dans cette version de Premiere. |
| `E_EXPORT_FAILED` | L'export a échoué (détails dans le journal). |
| `E_APP_NOT_FOUND` | Application introuvable sur ce poste. |
| `E_LAUNCH_TIMEOUT` | L'application ne répond pas après 120 s. |
| `E_NO_PROJECT` | Ouvre ou crée un projet dans l'application cible. |
| `E_ACK_TIMEOUT` | L'application cible n'a pas confirmé l'import. |
| `E_UNSUPPORTED` | Action non prise en charge par cette application. |

---

## 12. Plan de réalisation

| Étape | Contenu | Critère de sortie |
|---|---|---|
| **0. Prototypes** | Tests R1 à R5 | Décision écrite pour chaque risque |
| **1. Squelette** | Manifest (panneau + récepteur), installateurs, `HostBridge`, `ul_ping`, `ul_getSelection` dans les 3 applications, UI en lecture seule | La sélection s'affiche correctement dans PS, PPRO et AE |
| **2. Fondations** | `rules.js` + tests, `CacheManager`, `AppLauncher`, `Transport` + récepteur, `JobRunner` | Un « job vide » fait l'aller-retour avec ack |
| **3. P0** | T1, T2, T3, T4 | Checklist manuelle verte |
| **4. P1** | T5, T6, T7, T8 | Checklist manuelle verte |
| **5. P2** | T9 (selon R4), options avancées, copie dans le projet | — |
| **6. Finitions** | Signature ZXP, README, journal, gestion des cas particuliers | Installation propre sur un poste vierge |
