# Solo mira: busqueda completa de la carpeta del Lector y de cuando se movio o se borro. No cambia, no mueve y no borra nada.
$ErrorActionPreference = 'SilentlyContinue'
$sal = New-Object Collections.ArrayList; $prueba = $env:BUSCAR_EN
function T($x, $c = 'Gray') { [void]$sal.Add("$x"); Write-Host $x -ForegroundColor $c }
T 'BUSQUEDA COMPLETA DEL LECTOR (solo miro, no cambio nada). Puede tardar unos 5 minutos...' 'Cyan'
$adm = $false; if (-not $prueba) { $adm = (New-Object Security.Principal.WindowsPrincipal([Security.Principal.WindowsIdentity]::GetCurrent())).IsInRole(544) }
T ''; T '1. LOS ARCHIVOS DEL LECTOR EN TODO EL DISCO, CON CUALQUIER NOMBRE DE CARPETA' 'Yellow'
$r = @()
if ($prueba) { $r = @(Get-ChildItem $prueba -Recurse -Force -Filter 'regalos-capa.js' | ForEach-Object { $_.FullName }) }
else { foreach ($d in 'G:', 'C:') { Write-Host "   mirando $d ..."; $r += @(cmd /c "dir /s /b /a-d $d\regalos-capa.js 2>nul") } }
$r = @($r | Where-Object { $_ })
foreach ($x in $r) { T ("   {0:dd-MM-yyyy HH:mm}  {1}" -f (Get-Item -LiteralPath $x -Force).LastWriteTime, $x) 'Green' }
if (-not $r.Count) { T '   No estan en ningun sitio.' 'Red' }
if (-not $prueba) {
  T ''; T '2. PAPELERA COMPLETA: lo del Lector, y todo lo borrado desde el 26 de diciembre' 'Yellow'; $n = 0; $m = 0
  foreach ($k in (Get-ChildItem 'C:\$Recycle.Bin', 'G:\$Recycle.Bin' -Recurse -Depth 1 -Force -Filter '$I*' -File)) {
    $b = [IO.File]::ReadAllBytes($k.FullName); if ($b.Length -lt 28) { continue }; $f = [DateTime]::FromFileTime([BitConverter]::ToInt64($b, 16))
    if ([BitConverter]::ToInt64($b, 0) -eq 2) { $p = [Text.Encoding]::Unicode.GetString($b, 28, $b.Length - 28) } else { $p = [Text.Encoding]::Unicode.GetString($b, 24, $b.Length - 24) }
    $p = ($p -split "`0")[0]; $nuevo = $f -ge [DateTime]'2026-12-26'
    if ($p -match 'Lector-Voz' -or $nuevo) { $m++; if ($nuevo -or $p -match '^G:') { $n++; if ($n -le 40) { T ("   {0:dd-MM-yyyy HH:mm}  {1}" -f $f, $p) 'Green' } } } }
  T "   ($m en total, $n de esas fechas o del disco G)"
  T ''; T '3. HISTORIAL DEL DISCO G: cuando se creo, se movio o se borro' 'Yellow'
  if (-not $adm) { T '   Falta permiso de administrador para esta parte.' 'Red' } else {
    $u = @(cmd /c 'fsutil usn readjournal G: csv 2>nul | findstr /i /c:"Lector-Voz"')
    if (-not $u.Count) { T '   El disco no guarda ese historial o ya no llega a esas fechas.' 'Red'; (fsutil usn queryjournal G: 2>&1 | Select-Object -First 3) | ForEach-Object { T "   $_" } }
    $ids = @(); foreach ($l in ($u | Select-Object -Last 25)) { T ('   ' + ((@([regex]::Matches($l, '"([^"]*)"') | ForEach-Object { $_.Groups[1].Value }) | Where-Object { $_ }) -join '  |  ')); $ids += @([regex]::Matches($l, '\b(?:0x)?([0-9a-fA-F]{32})\b') | ForEach-Object { $_.Groups[1].Value }) }
    foreach ($i in ($ids | Select-Object -Unique | Select-Object -Last 6)) { $q = "$(fsutil file queryFileNameById G:\ 0x$i 2>&1)"; if ($q -match 'G:\\') { T "   ubicacion actual: $q" 'Green' } } }
  T ''; T '4. DISCO REPARADO (carpetas found.000)' 'Yellow'; $z = @(Get-ChildItem 'G:\', 'C:\' -Force -Directory -Filter 'found.*'); if ($z.Count) { $z | ForEach-Object { T ("   {0:dd-MM-yyyy HH:mm}  {1}" -f $_.LastWriteTime, $_.FullName) 'Green' } } else { T '   No hay.' } }
T ''; T '5. ORDENES DE MOVER O BORRAR EL LECTOR DADAS EN ESTA PC (PowerShell, Claude y Codex)' 'Yellow'
$casa = $env:USERPROFILE; if ($prueba) { $casa = $prueba }; $n = 0
$h = @(Get-Item (Join-Path $casa 'AppData/Roaming/Microsoft/Windows/PowerShell/PSReadLine/ConsoleHost_history.txt')) + @(Get-ChildItem (Join-Path $casa '.claude/projects'), (Join-Path $casa '.codex/sessions') -Recurse -Force -Filter '*.jsonl' | Where-Object { $_.LastWriteTime -ge [DateTime]'2026-12-26' })
$rx = '(?i)(Remove-Item|Move-Item|Rename-Item|\brm -|\bmv |\bmove |\brmdir|\brd /|shutil\.(move|rmtree)|git clean|robocopy)[^\r\n]{0,120}Lector-Voz[^\r\n"]{0,60}'
foreach ($a in $h) { if (-not $a) { continue }
  foreach ($l in [IO.File]::ReadLines($a.FullName)) { if ($l -notmatch 'Lector-Voz') { continue }; $c = [regex]::Match($l, $rx); if (-not $c.Success) { continue }
    $t = [regex]::Match($l, '"timestamp":"([^"]{16})').Groups[1].Value; if ($t -and $t -lt '2026-12-26') { continue }
    $n++; if ($n -le 15) { $o = 'PowerShell'; if ($a.FullName -match '\.claude') { $o = 'Claude en tu PC' } elseif ($a.FullName -match '\.codex') { $o = 'Codex' }; T "   $o  $t (hora UTC)  $($c.Value)" 'White' } } }
if (-not $n) { T '   Ninguna encontrada.' }
if (-not $prueba) { try { Set-Clipboard ($sal -join "`r`n"); $cp = $true } catch { } }
Write-Host ''; Write-Host 'LISTO. No cambie nada.' -ForegroundColor Cyan
if ($cp) { Write-Host 'El resultado ya esta copiado: ve al chat y presiona Ctrl + V.' -ForegroundColor Cyan }
