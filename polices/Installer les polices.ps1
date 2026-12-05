# Installe les polices de ce dossier pour l'utilisateur Windows courant (pas besoin d'etre administrateur).
# Polices libres (licence SIL Open Font License) : Montserrat, Lilita One, Fredoka, Pixelify Sans, Press Start 2P,
# M PLUS 1p, Cinzel, Bevan, Fira Sans, Poppins, Bebas Neue. Relance After Effects / Premiere apres l'installation.
$src = Split-Path -Parent $MyInvocation.MyCommand.Path
$dst = Join-Path $env:LOCALAPPDATA "Microsoft\Windows\Fonts"
$reg = "HKCU:\Software\Microsoft\Windows NT\CurrentVersion\Fonts"
New-Item -ItemType Directory -Force $dst | Out-Null
if (-not (Test-Path $reg)) { New-Item -Path $reg -Force | Out-Null }
Add-Type -AssemblyName System.Drawing
$n = 0
foreach ($f in Get-ChildItem $src -Filter *.ttf) {
    $to = Join-Path $dst $f.Name
    Copy-Item $f.FullName $to -Force
    $name = $f.BaseName
    try { $pc = New-Object System.Drawing.Text.PrivateFontCollection; $pc.AddFontFile($to); $name = $pc.Families[0].Name + " " + ($f.BaseName -replace '^[^-\[]+-?', '' -replace '\[.*\]', '') } catch {}
    Set-ItemProperty -Path $reg -Name ($name.Trim() + " (TrueType)") -Value $to
    $n++
}
Write-Host " - polices   : $n installees dans $dst"
