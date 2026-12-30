# Solo mira: compara las herramientas que se nombran en esta PC con las que hay hoy en G:\Mis-Herramientas. No cambia, no mueve y no borra nada.
$ErrorActionPreference = 'SilentlyContinue'
$sal = New-Object Collections.ArrayList; $prueba = $env:FALTAN_EN
function T($x, $c = 'Gray') { [void]$sal.Add("$x"); Write-Host $x -ForegroundColor $c }
$casa = $env:USERPROFILE; $mh = 'G:\Mis-Herramientas'; $temp = "$env:TEMP"; if ($prueba) { $casa = Join-Path $prueba 'casa'; $mh = Join-Path $prueba 'Mis-Herramientas'; $temp = Join-Path $prueba 'temp' }
T 'QUE HERRAMIENTAS TE FALTAN (solo miro: no cambio, no muevo y no borro nada)' 'Cyan'
if (-not (Test-Path -LiteralPath $mh)) { T 'No encuentro G:\Mis-Herramientas. Conecta el disco G: y pega otra vez la linea.' 'Red'; return }
$hoy = @{}; Get-ChildItem -LiteralPath $mh -Force | ForEach-Object { $hoy[$_.Name.ToLower()] = $_ }
# 1. nombres que aparecen en los registros de Claude y Codex, y en los accesos .bat
$nom = @{}
function Anota($n, $f, $de) { $n = $n.Trim(' .,;:)('); if ($n.Length -lt 3 -or $n -match '^(node_modules|_cache|\.claude|\.git)$|[{}$*%]') { return }; $k = $n.ToLower(); if (-not $script:nom.ContainsKey($k)) { $script:nom[$k] = [pscustomobject]@{ n = $n; f = $f; de = $de; c = 0 } }; $o = $script:nom[$k]; $o.c++; if ($f -gt $o.f) { $o.f = $f; $o.de = $de } }
$rx = New-Object Text.RegularExpressions.Regex 'Mis-Herramientas(?:\\+|/+)([^\\/"''<>|:*?`\r\n]{3,60})', 'IgnoreCase,Compiled'
Write-Host '   leyendo los registros de Claude y Codex (puede tardar unos minutos)...'
$ar = @(Get-ChildItem (Join-Path $casa '.claude'), (Join-Path $casa '.codex') -Recurse -Force -File | Where-Object { $_.Extension -in '.jsonl', '.json', '.md' -and $_.Length -lt 300MB })
foreach ($a in $ar) { $de = 'Claude'; if ($a.FullName -match '\.codex') { $de = 'Codex' }
  $s = New-Object IO.FileStream($a.FullName, [IO.FileMode]::Open, [IO.FileAccess]::Read, ([IO.FileShare]::ReadWrite -bor [IO.FileShare]::Delete)); if (-not $s) { continue }; $sr = New-Object IO.StreamReader($s, [Text.Encoding]::UTF8)
  while ($null -ne ($l = $sr.ReadLine())) { if ($l.IndexOf('Mis-Herramientas', [StringComparison]::OrdinalIgnoreCase) -lt 0) { continue }
    $f = $a.LastWriteTime; if ($l -match '"timestamp":"(\d{4}-\d\d-\d\dT\d\d:\d\d)') { $f = [DateTime]::Parse($Matches[1] + 'Z') }
    foreach ($m in $rx.Matches($l)) { Anota (($m.Groups[1].Value -split '\\|\s{2,}')[0]) $f $de } }
  $sr.Close() }
foreach ($b in (Get-ChildItem -LiteralPath $mh -Recurse -Depth 1 -File -Force | Where-Object { $_.Extension -in '.bat', '.cmd' })) { foreach ($m in $rx.Matches([IO.File]::ReadAllText($b.FullName))) { Anota $m.Groups[1].Value $b.LastWriteTime 'acceso .bat' } }
$fal = @($nom.Values | Where-Object { -not $hoy.ContainsKey($_.n.ToLower()) } | Sort-Object f -Descending)
T ''; T '1. NOMBRADAS EN TU PC, PERO QUE HOY NO ESTAN EN MIS-HERRAMIENTAS' 'Yellow'
foreach ($i in ($fal | Select-Object -First 60)) { T ("   {0}   (ultima vez {1:dd-MM-yyyy HH:mm}, {2} veces, {3})" -f $i.n, $i.f, $i.c, $i.de) 'Red' }; if (-not $fal.Count) { T '   Ninguna.' 'Green' }
# 2. donde podrian estar
T ''; T '2. ALGUNA DE ESAS ESTA EN OTRO LUGAR' 'Yellow'; $k = 0
$sit = @($(if ($prueba) { Join-Path $prueba 'otro' } else { 'G:\', 'G:\Nueva carpeta', 'G:\Nueva carpeta\herramientas', 'C:\', (Join-Path $casa 'Downloads'), (Join-Path $casa 'Downloads\Mis-Herramientas'), (Join-Path $casa 'Documents'), (Join-Path $casa 'OneDrive\Desktop'), (Join-Path $casa 'OneDrive\Documents'), (Join-Path $casa 'Desktop') }))
foreach ($s in $sit) { foreach ($d in (Get-ChildItem -LiteralPath $s -Force)) { foreach ($i in $fal) { $x = [IO.Path]::GetFileNameWithoutExtension($i.n); if ($d.Name -eq $i.n -or ($x.Length -gt 5 -and $d.Name -like "$([Management.Automation.WildcardPattern]::Escape($x))*")) { $k++; if ($k -le 40) { T ("   {0}   ({1:dd-MM-yyyy HH:mm})" -f $d.FullName, $d.LastWriteTime) 'Green' }; break } } } }; if (-not $k) { T '   No las vi en los lugares habituales.' }
# 3. copias de trabajo que hizo Claude
T ''; T '3. COPIAS GUARDADAS EN LA CARPETA TEMPORAL DE CLAUDE (pueden servir para recuperar)' 'Yellow'; $k = 0
foreach ($d in (Get-ChildItem (Join-Path $temp 'claude') -Recurse -Depth 5 -Directory -Force | Where-Object { $_.Name -match 'copia|respaldo|backup|vibe|lote|lector' -and $_.FullName -notmatch 'node_modules' } | Select-Object -First 25)) { $k++; T ("   {0}   ({1:dd-MM-yyyy HH:mm})" -f $d.FullName, $d.LastWriteTime) 'Green' }; if (-not $k) { T '   Ninguna.' }
T ''; T '4. LO QUE SI ESTA HOY (no lo toco)' 'Yellow'
foreach ($d in ($hoy.Values | Sort-Object Name)) { $e = ''; if ($d.PSIsContainer) { $q = @(Get-ChildItem -LiteralPath $d.FullName -Force); if (-not $q.Count) { $e = '   VACIA' } elseif (@($q | Where-Object { $_.Extension -eq '.bat' }).Count) { $e = '   con boton .bat' } }; T "   $($d.Name)$e" }
if (-not $prueba) { try { Set-Clipboard ($sal -join "`r`n"); $cp = $true } catch { } }
Write-Host ''; Write-Host 'LISTO. No cambie nada.' -ForegroundColor Cyan; if ($cp) { Write-Host 'El resultado ya esta copiado: ve al chat y presiona Ctrl + V.' -ForegroundColor Cyan }
