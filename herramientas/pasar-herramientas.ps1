# Copia las herramientas rescatadas a G:\Mis-Herramientas. No borra, no mueve y no reemplaza nada que ya exista.
$ErrorActionPreference = 'Continue'; $prueba = $env:PASAR_EN
$sal = New-Object Collections.ArrayList; function T($x, $c = 'Gray') { [void]$sal.Add("$x"); Write-Host $x -ForegroundColor $c }
$mh = 'G:\Mis-Herramientas'; $raiz = 'C:\'; $inf = Join-Path "$env:TEMP" 'rescate-herramientas\informe.txt'; if ($prueba) { $mh = Join-Path $prueba 'Mis-Herramientas'; $raiz = $prueba; $inf = Join-Path $prueba 'informe.txt' }
T 'PASANDO TUS HERRAMIENTAS A MIS-HERRAMIENTAS (copio; no borro ni reemplazo nada)' 'Cyan'; T ''
if (-not (Test-Path -LiteralPath $mh)) { T 'No encuentro G:\Mis-Herramientas. Conecta el disco G: y pega otra vez la linea.' 'Red'; return }
$o = Get-ChildItem -LiteralPath $raiz -Directory -Filter 'HERRAMIENTAS-RECUPERADAS*' | Where-Object { @(Get-ChildItem -LiteralPath $_.FullName).Count } | Sort-Object LastWriteTime -Descending | Select-Object -First 1
if (-not $o) { T 'No encuentro C:\HERRAMIENTAS-RECUPERADAS.' 'Red'; return }
$txt = ''; if (Test-Path -LiteralPath $inf) { $txt = [IO.File]::ReadAllText($inf) }
function Falta($de, $a) { # cuantos archivos no llegaron iguales
  $m = 0; foreach ($f in (Get-ChildItem -LiteralPath $de -Recurse -File -Force)) { $r = $f.FullName.Substring($de.Length).TrimStart('\', '/'); $p = Join-Path $a $r; if (-not (Test-Path -LiteralPath $p) -or (Get-Item -LiteralPath $p -Force).Length -ne $f.Length) { $m++ } }; $m }
$inc = @()
foreach ($d in (Get-ChildItem -LiteralPath $o.FullName -Directory | Sort-Object Name)) {
  $dest = Join-Path $mh $d.Name; $n = @(Get-ChildItem -LiteralPath $d.FullName -Recurse -File -Force).Count
  if ($d.Name -like 'Lector-Voz*' -and (Test-Path -LiteralPath $dest)) { foreach ($f in (Get-ChildItem -LiteralPath $d.FullName -Recurse -File -Force)) { $p = Join-Path $dest $f.FullName.Substring($d.FullName.Length).TrimStart('\', '/'); if (-not (Test-Path -LiteralPath $p)) { [void](New-Item -ItemType Directory -Path (Split-Path $p) -Force); Copy-Item -LiteralPath $f.FullName -Destination $p; T "   $($d.Name): le agregue $($f.Name)" 'Green' } }; continue }
  $sec = ''; $m = [regex]::Match($txt, '(?ms)^   ' + [regex]::Escape($d.Name) + '\s*$(.*?)(?=^   \S|^\d\. |\z)'); if ($m.Success) { $sec = $m.Groups[1].Value }
  if ($n -lt 3 -and $sec -notmatch 'copiada la mas nueva') { $inc += $d.Name; continue }
  if (Test-Path -LiteralPath $dest) { T "   $($d.Name): ya existe en Mis-Herramientas, no la toque" 'Yellow'; continue }
  Copy-Item -LiteralPath $d.FullName -Destination $dest -Recurse -Force; $x = Falta $d.FullName $dest
  if ($x) { T "   $($d.Name): OJO, no llegaron bien $x de $n archivos" 'Red' } else { T "   $($d.Name): PASADA COMPLETA ($n archivos)" 'Green' }
  T ('        adentro: ' + ((@(Get-ChildItem -LiteralPath $dest -Force | Select-Object -First 14 | ForEach-Object { $_.Name })) -join ', ')) }
if ($inc.Count) { T ''; T "   No las pase porque estan incompletas: $($inc -join ', ')" 'Yellow'; T "   (lo poco que hay sigue en $($o.FullName))" }
T ''; T "Tu respaldo queda en $($o.FullName)"
if (-not $prueba) { if ($txt) { [void]$sal.Add("`r`n===== INFORME DEL RESCATE =====`r`n" + $txt) }; try { Set-Clipboard ($sal -join "`r`n"); $cp = $true } catch { }; Start-Process explorer.exe $mh }
Write-Host ''; Write-Host 'LISTO.' -ForegroundColor Cyan; if ($cp) { Write-Host 'Ve al chat y presiona Ctrl + V: ahi va tambien el informe completo.' -ForegroundColor Cyan }
