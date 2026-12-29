# Solo mira: busca donde esta la carpeta del Lector. No cambia, no mueve y no borra nada.
$ErrorActionPreference = 'SilentlyContinue'
$prueba = $env:BUSCAR_EN
function T($x, $c = 'Gray') { Write-Host $x -ForegroundColor $c }
T 'BUSCANDO TU LECTOR (solo miro, no cambio nada). Puede tardar 1 o 2 minutos...' 'Cyan'
T ''; T '1. TUS DISCOS' 'Yellow'
$discos = @()
if ($prueba) { $discos = @($prueba) } else {
  foreach ($d in [IO.DriveInfo]::GetDrives()) { if ($d.IsReady) { $discos += $d.Name; T ("   {0}  {1}  ({2})" -f $d.Name, $d.VolumeLabel, $d.DriveType) } else { T ("   {0}  no esta listo" -f $d.Name) 'Red' } }
  if (-not (Test-Path 'G:\')) { T '   OJO: el disco G: no aparece conectado en este momento.' 'Red' } }
T ''; T '2. QUE HAY EN G:\Mis-Herramientas' 'Yellow'
$mh = 'G:\Mis-Herramientas'; if ($prueba) { $mh = Join-Path $prueba 'Mis-Herramientas' }
if (Test-Path $mh) { Get-ChildItem $mh -Force | Sort-Object LastWriteTime -Descending | Select-Object -First 40 | ForEach-Object { T ("   {0:dd-MM-yyyy HH:mm}  {1}" -f $_.LastWriteTime, $_.Name) } } else { T '   Esa carpeta no aparece.' 'Red' }
T ''; T '3. CARPETAS QUE PARECEN EL LECTOR' 'Yellow'
$hay = New-Object Collections.ArrayList
$salta = 'Windows|Program Files|Program Files \(x86\)|ProgramData|node_modules|\.git|AppData|System Volume Information|\$Recycle\.Bin|\$RECYCLE\.BIN'
function Busca($p, $n) {
  foreach ($c in [IO.Directory]::GetDirectories($p)) {
    $a = [IO.Path]::GetFileName($c); if ($a -match "^($salta)$") { continue }
    if (($a -match 'lector' -and $a -match 'voz|tiktok|tik') -or ((Test-Path -LiteralPath (Join-Path $c 'server.js')) -and (Test-Path -LiteralPath (Join-Path $c 'public/regalos-capa.js')))) { [void]$hay.Add($c); continue }
    if ($n -gt 1) { try { Busca $c ($n - 1) } catch { } } } }
foreach ($d in $discos) { try { Busca $d 6 } catch { } }
foreach ($c in $hay) {
  $i = Join-Path $c 'public/index.html'; $e = 'INCOMPLETA: no tiene public\index.html'; $k = 'Red'
  if (Test-Path -LiteralPath $i) { $t = [IO.File]::ReadAllText($i); $z = [regex]::Matches($t, 'nombres-v(\d+)'); $v = 'sin arreglo'; if ($z.Count) { $v = 'arreglo ' + $z[$z.Count - 1].Groups[1].Value }; $e = "completa, $v, cambiada el {0:dd-MM-yyyy HH:mm}" -f (Get-Item -LiteralPath $i).LastWriteTime; $k = 'Green' }
  T "   $c" 'White'; T "      $e" $k
  if (Test-Path -LiteralPath (Join-Path $c '_respaldos')) { T '      tiene copia de respaldo del original' 'Green' } }
if (-not $hay.Count) { T '   No encontre ninguna.' 'Red' }
if (-not $prueba) {
  T ''; T '4. EN LA PAPELERA' 'Yellow'; $n = 0
  try { $sh = New-Object -ComObject Shell.Application; $b = $sh.Namespace(10); foreach ($x in $b.Items()) { $o = $b.GetDetailsOf($x, 1); if ("$($x.Name) $o" -match 'lector|Mis-Herramientas') { $n++; if ($n -le 15) { T ("   {0}   estaba en: {1}   borrada: {2}" -f $x.Name, $o, $b.GetDetailsOf($x, 2)) 'Green' } } } } catch { }
  if (-not $n) { T '   Nada del Lector.' }
  T ''; T '5. EL LECTOR ABIERTO AHORA' 'Yellow'
  $p = @(Get-CimInstance Win32_Process -Filter "Name='node.exe'" | ForEach-Object { $_.ExecutablePath } | Select-Object -Unique); if ($p.Count) { $p | ForEach-Object { T "   Programa: $_" } } else { T '   No esta abierto.' } }
T ''; T 'LISTO. No cambie nada. Mandame una captura de esta ventana completa.' 'Cyan'
