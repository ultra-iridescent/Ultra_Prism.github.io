---
name: violet-cypher
description: Install or update the user's Violet Cypher After Effects plugin (extension, ScriptUI panel, effect assets) to the latest version from their private GitHub repo, and publish a new version from the dev PC. Use when the user asks (in French or English) to install, update, "mettre a jour", "mise a jour", download the latest assets of, check the version of, or publish Violet Cypher / Cypher Violet / Violet Signal / MotionKit.
---

# Violet Cypher : installer, mettre à jour, publier

The user speaks French: answer in French, short and plain.

Repository (source of truth): `https://github.com/ultra-iridescent/Ultra_Prism.github.io.git`
Local clone on every device: `%USERPROFILE%\VioletCypher` on Windows, `~/VioletCypher` on a Mac.
Heavy Pokémon libraries (7 GB and more, not in Git): https://drive.google.com/drive/folders/11L8ERDgqTJCq3DgZ_zZy2B4KlzkKtD_1

## Update or install (any device)

1. Check that `git` is available. If it is missing on Windows, tell the user to install Git for Windows (https://git-scm.com/download/win), then stop.
2. If the clone does not exist, run `git clone https://github.com/ultra-iridescent/Ultra_Prism.github.io.git "%USERPROFILE%\VioletCypher"`. If it exists, run `git -C "%USERPROFILE%\VioletCypher" fetch` and then `pull --ff-only`. The repo is private, so the first time Git opens a GitHub sign-in window. The user signs in themselves: never type, ask for or store their password or token.
3. Report the change: compare the installed version (`%APPDATA%\VioletCypher\version-installee.txt`, may be missing) with the `VERSION` file. Summarize the matching new sections of `CHANGELOG.md` in two to five lines.
4. Check whether After Effects is running (`Get-Process AfterFX`). If it is, ask the user to close it and wait for their answer. Do not kill the process yourself.
5. Install: `powershell -ExecutionPolicy Bypass -File "%USERPROFILE%\VioletCypher\installer.ps1"`. Exit code 2 means After Effects is still open. Any other non-zero code is an error: show the output.
6. Tell the user to restart After Effects and open Window > Extensions > Violet Cypher, where the title shows the version. If the script lists missing libraries, give the Drive link above and the target folder it printed. Only the Pokémon and Evolution tools need those libraries.
7. Never run After Effects scripts or test renders without the user's explicit agreement.

On a Mac, `installer.ps1` does not run. Do these steps instead:
- Copy `extension/VioletCypher` to `~/Library/Application Support/Adobe/CEP/extensions/`.
- Run `defaults write com.adobe.CSXS.<n> PlayerDebugMode 1` for each n from 9 to 14.
- Copy `panneau/*` into `~/Library/Preferences/Adobe/After Effects/<version>/Scripts/ScriptUI Panels/` when that folder exists.
- Copy `assets/` to `~/Desktop/Violet Cypher 7.0/2 - Bibliotheque/Assets effets/`.
- Tell the user this path has not been tested.

## Publish a new version (dev PC only)

Do this only when the user asks to publish or share their changes. The working copies live in `Desktop\Violet Cypher 7.0\` (engine: `1 - Plugin After Effects\VioletCypher.jsx`; extension: `3 - Installer\1 - Extension\VioletCypher`; panel: `3 - Installer\2 - Panneau`; assets: `2 - Bibliotheque\Assets effets`).

1. Mirror them into the clone. Never copy the `img\thumbs` folder, which is generated locally.
   - `1 - Plugin After Effects\VioletCypher.jsx` goes to `extension/VioletCypher/host/` and to `panneau/Violet Cypher.jsx`.
   - The other extension files go to `extension/VioletCypher/`.
   - The assets go to `assets/`.
2. Read `var VERSION = "x.y"` in the engine and write it to `VERSION`. Add a dated section at the top of `CHANGELOG.md` in plain French.
3. `git add -A`, commit with message `Violet Cypher x.y : <summary>`, then `git push`. Pushing to the user's own private repo is what they asked for, but show what will be pushed first and ask once.
