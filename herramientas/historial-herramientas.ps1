# Solo mira: que se movio o se borro de G:\Mis-Herramientas, cuando, y donde esta ahora. No cambia, no mueve y no borra nada.
$cuerpo = {
$ErrorActionPreference = 'SilentlyContinue'
$sal = New-Object Collections.ArrayList; $mock = $env:HIST_MOCK
function T($x, $c = 'Gray') { [void]$sal.Add("$x"); Write-Host $x -ForegroundColor $c }
$cab = 'usn', 'nombre', 'largo', 'rn', 'razon', 'hora', 'an', 'atr', 'id', 'padre', 'x1', 'x2', 'x3', 'x4', 'x5', 'x6'
function Diario($que) { # lineas del historial de G: que contienen alguno de esos textos
  if ($mock) { $l = @(Get-Content $mock | Where-Object { $a = $_; @($que | Where-Object { $a -match [regex]::Escape($_) }).Count }) }
  else { $q = ($que | ForEach-Object { "/c:`"$_`"" }) -join ' '; $l = @(cmd /c "fsutil usn readjournal G: csv 2>nul | findstr /i $q") }
  @($l | ConvertFrom-Csv -Header $cab) }
function Num($h) { try { [Convert]::ToInt64(("$h" -replace '^0x', ''), 16) } catch { 0 } }
function Hex($h) { "$h" -replace '^0x', '' }
function Ruta($id) { if ($mock) { return "ruta-de-$id" }; $r = "$(fsutil file queryFileNameById G:\ 0x$id 2>&1)"; if ($r -match '(G:\\.*)$') { $Matches[1].Trim() } else { '' } }
T 'HISTORIAL DE TUS HERRAMIENTAS (solo miro, no cambio nada). Puede tardar unos minutos...' 'Cyan'
T ''; T '1. QUE SALIO DE G:\Mis-Herramientas (movido, renombrado o borrado)' 'Yellow'
$mh = '000000000000000000aa00000000aaaa'; if (-not $mock) { $mh = ''; if ("$(fsutil file queryFileID G:\Mis-Herramientas 2>&1)" -match '0x([0-9a-fA-F]{32})') { $mh = $Matches[1] } }
if (-not $mh) { T '   No pude leer el disco G:.' 'Red' } else {
  $e = @(Diario @($mh, 'Lector-Voz')); $dentro = @($e | Where-Object { (Hex $_.padre) -eq $mh }); $ids = @($e | Where-Object { ((Num $_.rn) -band 0x3200) -and (((Hex $_.padre) -eq $mh -and ((Num $_.an) -band 0x10)) -or $_.nombre -match 'Lector-Voz') } | ForEach-Object { Hex $_.id } | Select-Object -Unique)
  $rel = @(); if ($ids.Count) { for ($i = 0; $i -lt $ids.Count; $i += 40) { $rel += @(Diario @($ids[$i..([Math]::Min($i + 39, $ids.Count - 1))])) } }
  $n = 0
  foreach ($id in $ids) { $h = @($rel | Where-Object { (Hex $_.id) -eq $id }); if (-not $h.Count) { continue }
    $ul = ''; foreach ($x in $h) { $r = Num $x.rn; $q = ''; if ($r -band 0x200) { $q = 'SE BORRO' } elseif ($r -band 0x2000) { $q = 'paso a llamarse/estar en' } elseif ($r -band 0x1000) { $q = 'estaba como' } elseif ($r -band 0x100) { $q = 'se creo' }
      if (-not $q) { continue }; $p = Ruta (Hex $x.padre); if (-not $p) { $p = '(carpeta que ya no existe)' }; $k = "$q $p\$($x.nombre)"; if ($k -eq $ul) { continue }; $ul = $k; if (++$n -gt 90) { continue }
      $c = 'Gray'; if ($q -eq 'SE BORRO') { $c = 'Red' } elseif ($r -band 0x2000) { $c = 'Green' }; T "   $($x.hora)  $k" $c }
    $a = Ruta $id; if ($a -and $n -le 90) { T "      AHORA ESTA EN: $a" 'Green' } }
  if (-not $n) { T '   El historial no muestra ninguna carpeta movida ni borrada desde ahi.' 'Red' } }
if (-not $mock) {
  $j = @(fsutil usn queryjournal G: 2>&1); T ''; T '2. HASTA DONDE LLEGA EL HISTORIAL' 'Yellow'
  $p = cmd /c 'fsutil usn readjournal G: csv 2>nul' | Select-Object -Skip 1 | Where-Object { $_ -match '^\d+,' } | Select-Object -First 1; $p1 = @($p | ConvertFrom-Csv -Header $cab); if ($p1.Count -and $p1[0].hora) { T "   Empieza el: $($p1[0].hora)" } else { T '   El disco no tiene historial guardado.' 'Red'; $j | Select-Object -First 2 | ForEach-Object { T "   $_" } }
  T ''; T '3. OTRAS CARPETAS DE HERRAMIENTAS EN G:' 'Yellow'
  Get-ChildItem 'G:\' -Directory -Force | Where-Object { $_.Name -notmatch '^\$|System Volume' } | Sort-Object LastWriteTime -Descending | Select-Object -First 30 | ForEach-Object { T ("   {0:dd-MM-yyyy HH:mm}  {1}" -f $_.LastWriteTime, $_.FullName) }
  Get-ChildItem 'G:\Nueva carpeta\herramientas' -Force | Sort-Object LastWriteTime -Descending | Select-Object -First 30 | ForEach-Object { T ("   {0:dd-MM-yyyy HH:mm}  {1}" -f $_.LastWriteTime, $_.FullName) }
  T ''; T '4. PROGRAMA DEL LECTOR EN TODO EL DISCO' 'Yellow'; $r = @(); foreach ($d in 'G:', 'C:') { Write-Host "   mirando $d ..."; $r += @(cmd /c "dir /s /b /a-d $d\regalos-capa.js 2>nul") }
  if ($r.Count) { $r | ForEach-Object { T ("   {0:dd-MM-yyyy HH:mm}  {1}" -f (Get-Item -LiteralPath $_ -Force).LastWriteTime, $_) 'Green' } } else { T '   No esta.' 'Red' }
  try { Set-Clipboard ($sal -join "`r`n") } catch { } }
Write-Host ''; Write-Host 'LISTO. No cambie nada. El resultado ya esta copiado: ve al chat y presiona Ctrl + V.' -ForegroundColor Cyan
}
$adm = $true; if (-not $env:HIST_MOCK) { $adm = (New-Object Security.Principal.WindowsPrincipal([Security.Principal.WindowsIdentity]::GetCurrent())).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator) }
if ($adm) { & $cuerpo } else {
  $f = Join-Path $env:TEMP 'historial-herramientas.ps1'; [IO.File]::WriteAllText($f, $cuerpo.ToString())
  Write-Host 'Windows va a preguntar si permites los cambios. Elige SI: solo es para poder leer el historial del disco.' -ForegroundColor Yellow
  try { Start-Process powershell -Verb RunAs -ArgumentList "-NoExit -NoProfile -ExecutionPolicy Bypass -File `"$f`"" -ErrorAction Stop; Write-Host 'Se abrio otra ventana. Espera ahi hasta que diga LISTO.' -ForegroundColor Cyan } catch { Write-Host 'Elegiste NO, asi que no pude leer el historial. Pega otra vez la linea y elige SI.' -ForegroundColor Red } }
