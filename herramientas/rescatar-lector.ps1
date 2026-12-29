# Rescata copias del Lector: las COPIA a una carpeta nueva del Escritorio. No mueve, no borra y no escribe nada en el disco G:.
$ErrorActionPreference = 'SilentlyContinue'
$sal = New-Object Collections.ArrayList; $prueba = $env:RESCATE_EN
function T($x, $c = 'Gray') { [void]$sal.Add("$x"); Write-Host $x -ForegroundColor $c }
$casa = $env:USERPROFILE; $esc = [Environment]::GetFolderPath('Desktop'); $tmp = Join-Path $casa 'AppData/Local/Temp/claude'; $mh = 'G:\Mis-Herramientas'
if ($prueba) { $casa = $prueba; $esc = Join-Path $prueba 'Desktop'; $tmp = Join-Path $prueba 'tmp'; $mh = Join-Path $prueba 'mh' }
T 'RESCATE DEL LECTOR (solo copio al Escritorio; no muevo ni borro nada)' 'Cyan'; T ''
# 1. carpetas completas
$c = @()
Get-ChildItem $tmp -Recurse -Force -Filter 'regalos-capa.js' -File | ForEach-Object { $d = $_.Directory.Parent.FullName; if (Test-Path -LiteralPath (Join-Path $d 'server.js')) { $c += Get-Item -LiteralPath $d -Force } }
$c = @($c | Sort-Object { (Get-Item -LiteralPath (Join-Path $_.FullName 'public/index.html') -Force).LastWriteTime } -Descending)
$dest = Join-Path $esc 'LECTOR-RECUPERADO'; $n = 1; while (Test-Path -LiteralPath $dest) { $n++; $dest = Join-Path $esc "LECTOR-RECUPERADO-$n" }
if ($c.Count) {
  $o = $c[0].FullName; T "Encontre $($c.Count) copia(s). Uso la mas nueva:" 'Green'; T "   $o"
  $enl = @(Get-ChildItem -LiteralPath $o -Force | Where-Object { $_.Attributes -band [IO.FileAttributes]::ReparsePoint } | ForEach-Object { $_.Name })
  [void](New-Item -ItemType Directory -Path $dest)
  Get-ChildItem -LiteralPath $o -Force | Where-Object { $enl -notcontains $_.Name } | ForEach-Object { Copy-Item -LiteralPath $_.FullName -Destination $dest -Recurse -Force }
  T "Copiada a: $dest" 'Green'; T ''; T 'QUE TRAE' 'Yellow'
  foreach ($x in 'server.js', 'public/index.html', 'public/regalos-capa.js', 'package.json', 'INICIAR.bat', 'node_modules', 'config.json', 'personajes', 'buzon', 'LEEME.txt') { if (Test-Path -LiteralPath (Join-Path $dest $x)) { T "   SI   $x" 'Green' } else { $m = ''; if ($enl -contains $x) { $m = ' (era solo un acceso a la carpeta perdida)' }; T "   NO   $x$m" 'Red' } }
  $mal = 0; foreach ($x in 'server.js', 'public/index.html', 'public/regalos-capa.js') { $a = Join-Path $o $x; $b = Join-Path $dest $x; if ((Test-Path -LiteralPath $a) -and (Get-FileHash -LiteralPath $a).Hash -ne (Get-FileHash -LiteralPath $b).Hash) { $mal++ } }
  if ($mal) { T '   OJO: la copia no salio igual.' 'Red' } else { T '   Copia comprobada: igual al archivo encontrado.' 'Green' }
  $t = [IO.File]::ReadAllText((Join-Path $dest 'public/index.html')); $z = [regex]::Matches($t, 'nombres-v(\d+)'); $v = 'sin mis arreglos (se vuelven a poner)'; if ($z.Count) { $v = 'arreglo ' + $z[$z.Count - 1].Groups[1].Value }
  T ("   Pantalla del Lector: {0}, fecha {1:dd-MM-yyyy HH:mm}" -f $v, (Get-Item -LiteralPath (Join-Path $o 'public/index.html')).LastWriteTime)
} else { T 'No encontre la copia completa en la carpeta temporal.' 'Red' }
# 2. archivos sueltos guardados por Claude en esta PC
$h = @(); foreach ($p in (Join-Path $casa '.claude/file-history'), (Join-Path $mh '.claude')) { $h += @(Get-ChildItem $p -Recurse -Force -File | Where-Object { $_.Length -gt 5000 -and $_.Length -lt 5MB }) }
$k = @(); foreach ($f in $h) { $t = [IO.File]::ReadAllText($f.FullName); $q = ''; if ($t.Contains('TikTokLiveConnection(')) { $q = 'server.js' } elseif ($t.Contains('function regMagia(')) { $q = 'index.html' } elseif ($t.Contains("'regalosPostal'") -and $t.Contains('SANTA_BOCA')) { $q = 'regalos-capa.js' }; if ($q) { $k += [pscustomobject]@{ q = $q; f = $f } } }
if ($k.Count) { if (-not (Test-Path -LiteralPath $dest)) { [void](New-Item -ItemType Directory -Path $dest) }; $s = Join-Path $dest '_otras-copias'; [void](New-Item -ItemType Directory -Path $s)
  foreach ($g in ($k | Group-Object q)) { $i = 0; $g.Group | Sort-Object { $_.f.LastWriteTime } -Descending | Select-Object -First 3 | ForEach-Object { $i++; Copy-Item -LiteralPath $_.f.FullName -Destination (Join-Path $s ("{0}-{1:yyyyMMdd-HHmm}-{2}" -f $i, $_.f.LastWriteTime, $g.Name)) } }
  T ''; T "Tambien guarde $(@(Get-ChildItem $s).Count) version(es) sueltas en _otras-copias." 'Green' }
if (-not $prueba) { try { Set-Clipboard ($sal -join "`r`n"); $cp = $true } catch { } }
Write-Host ''; Write-Host 'LISTO. No abras ni cambies nada todavia.' -ForegroundColor Cyan
if ($cp) { Write-Host 'El resultado ya esta copiado: ve al chat y presiona Ctrl + V.' -ForegroundColor Cyan }
