# Violet Cypher - installation / mise a jour (Windows, After Effects 2023+)
# Usage : powershell -ExecutionPolicy Bypass -File installer.ps1 [-Force]
#   - copie l'extension (CEP), le panneau ScriptUI et les assets
#   - active les extensions non signees (PlayerDebugMode, une fois par PC)
#   - verifie les bibliotheques Pokemon (trop lourdes pour GitHub : Google Drive)
# Messages sans accents : PowerShell 5.1 lit les .ps1 sans BOM en ANSI.
param([switch]$Force)
$ErrorActionPreference = "Stop"
$src = $PSScriptRoot
$ver = (Get-Content (Join-Path $src "VERSION") -Raw).Trim()
$state = Join-Path $env:APPDATA "VioletCypher"
$verFile = Join-Path $state "version-installee.txt"
$old = if (Test-Path $verFile) { (Get-Content $verFile -Raw).Trim() } else { "aucune" }
$drive = "https://drive.google.com/drive/folders/11L8ERDgqTJCq3DgZ_zZy2B4KlzkKtD_1"

Write-Host "Violet Cypher : installee $old -> depot $ver"

# After Effects ouvert : les fichiers du panneau sont verrouilles / l'ancienne version reste chargee
if (Get-Process AfterFX -ErrorAction SilentlyContinue) {
    if (-not $Force) { Write-Host "ARRET : After Effects est ouvert. Ferme-le puis relance (ou -Force pour installer quand meme)."; exit 2 }
    Write-Host "After Effects est ouvert : installation forcee, redemarre AE ensuite."
}

# 1) extension CEP (les vignettes generees localement, img\thumbs, sont conservees)
$ext = Join-Path $env:APPDATA "Adobe\CEP\extensions\VioletCypher"
New-Item -ItemType Directory -Force $ext | Out-Null
robocopy (Join-Path $src "extension\VioletCypher") $ext /MIR /XD thumbs /NFL /NDL /NJH /NJS /NP | Out-Null
if ($LASTEXITCODE -ge 8) { Write-Host "ERREUR : copie de l'extension ($LASTEXITCODE)"; exit 1 }
Write-Host " - extension : $ext"
# 1 ter) Infra-Vert : LUT (Premiere / After Effects) et presets Lightroom Classic / Camera Raw
$lut = Join-Path $env:APPDATA "Adobe\Common\LUTs\Creative"; New-Item -ItemType Directory -Force $lut | Out-Null
Copy-Item (Join-Path $src "infravert\LUT\*.cube") $lut -Force -ErrorAction SilentlyContinue
$crs = Join-Path $env:APPDATA "Adobe\CameraRaw\Settings\Infra-Vert"; New-Item -ItemType Directory -Force $crs | Out-Null
Copy-Item (Join-Path $src "infravert\Lightroom\*.xmp") $crs -Force -ErrorAction SilentlyContinue
Write-Host " - Infra-Vert : LUT et presets Lightroom installes"
# 1 quater) polices de Numiss (libres, installees pour l'utilisateur courant)
$pol = Join-Path $src "polices\Installer les polices.ps1"; if (Test-Path $pol) { & $pol }
# 1 bis) extensions Premiere Pro (UltraJaune, Infrarouge, Ultra Bleu)
# Ultra Link : passerelle Photoshop / Premiere Pro / After Effects (meme dossier CEP pour les trois)
foreach ($e in @("UltraJaune", "Infrarouge", "UltraBleu", "InfraOrange", "InfraVert", "UltraLink")) {
    $from = Join-Path $src ("extension\" + $e)
    if (Test-Path $from) {
        $to = Join-Path $env:APPDATA ("Adobe\CEP\extensions\" + $e)
        robocopy $from $to /MIR /NFL /NDL /NJH /NJS /NP | Out-Null
        if ($LASTEXITCODE -ge 8) { Write-Host "ERREUR : copie de $e ($LASTEXITCODE)"; exit 1 }
        Write-Host " - Premiere  : $to"
    }
}
if (Test-Path (Join-Path $env:APPDATA "Adobe\CEP\extensions\MotionKit")) { Write-Host "   ATTENTION : ancienne version MotionKit presente dans le meme dossier, a supprimer." }

# 2) panneau ScriptUI pour chaque version d'After Effects deja lancee une fois
$n = 0
Get-ChildItem (Join-Path $env:APPDATA "Adobe\After Effects") -Directory -ErrorAction SilentlyContinue | Where-Object { $_.Name -match '^\d+(\.\d+)*$' } | ForEach-Object {
    $p = Join-Path $_.FullName "Scripts\ScriptUI Panels"
    New-Item -ItemType Directory -Force $p | Out-Null
    Copy-Item (Join-Path $src "panneau\*") $p -Force
    Write-Host " - panneau   : $p"; $n++
}
if ($n -eq 0) { Write-Host " - panneau   : aucun dossier After Effects (lance AE une fois puis relance ce script). L'extension suffit." }

# 3) extensions non signees autorisees (CSXS 9 a 14)
9..14 | ForEach-Object {
    $k = "HKCU:\Software\Adobe\CSXS.$_"
    if (-not (Test-Path $k)) { New-Item -Path $k -Force | Out-Null }
    Set-ItemProperty -Path $k -Name PlayerDebugMode -Value "1" -Type String
}
Write-Host " - extensions non signees : autorisees"

# 4) assets (ajout / mise a jour ; ne supprime jamais tes propres fichiers)
$lib = Join-Path ([Environment]::GetFolderPath("Desktop")) "Violet Cypher 7.0\2 - Bibliotheque"
$assets = Join-Path $lib "Assets effets"
New-Item -ItemType Directory -Force $assets | Out-Null
robocopy (Join-Path $src "assets") $assets /E /NFL /NDL /NJH /NJS /NP | Out-Null
if ($LASTEXITCODE -ge 8) { Write-Host "ERREUR : copie des assets ($LASTEXITCODE)"; exit 1 }
Write-Host " - assets    : $assets"
# assets Numiss libres (carte du monde Natural Earth, panneaux ISO 7010, curseurs Wikimedia) ; tes propres fonds restent sur ton PC
if (Test-Path (Join-Path $src "assets-numiss")) {
    $num = Join-Path $lib "Assets Numiss"; New-Item -ItemType Directory -Force $num | Out-Null
    robocopy (Join-Path $src "assets-numiss") $num /E /NFL /NDL /NJH /NJS /NP | Out-Null
    if ($LASTEXITCODE -ge 8) { Write-Host "ERREUR : copie des assets Numiss ($LASTEXITCODE)"; exit 1 }
    Write-Host " - assets Numiss : $num"
}
# assets trash essentiels (sons, images, chibis) ; les transitions glitch (lourdes) restent sur Google Drive
if (Test-Path (Join-Path $src "assets-trash")) {
    $trash = Join-Path $lib "Assets trash"
    New-Item -ItemType Directory -Force $trash | Out-Null
    robocopy (Join-Path $src "assets-trash") $trash /E /NFL /NDL /NJH /NJS /NP | Out-Null
    if ($LASTEXITCODE -ge 8) { Write-Host "ERREUR : copie des assets trash ($LASTEXITCODE)"; exit 1 }
    Write-Host " - assets trash : $trash"
}

# 5) bibliotheques lourdes (Google Drive) : on signale seulement ce qui manque
$missing = @("Pokemon 3D HD", "Pokemon Pixel art", "Pokemon Modeles 3D", "Persos et decors") | Where-Object { -not (Test-Path (Join-Path $lib $_)) }
if ($missing) {
    Write-Host " - bibliotheques absentes : $($missing -join ', ')"
    Write-Host "   (seulement pour les outils Pokemon / Evolution) a telecharger depuis $drive"
    Write-Host "   et a placer dans $lib"
} else { Write-Host " - bibliotheques Pokemon : presentes" }

New-Item -ItemType Directory -Force $state | Out-Null
Set-Content -Path $verFile -Value $ver -Encoding ASCII
Write-Host "OK : Violet Cypher $ver installe. Redemarre After Effects puis Fenetre > Extensions > Violet Cypher. Dans Premiere : Fenetre > Extensions > UltraJaune / Infrarouge / Ultra Bleu. Ultra Link : Fenetre > Extensions > Ultra Link dans Photoshop, Premiere Pro et After Effects."
