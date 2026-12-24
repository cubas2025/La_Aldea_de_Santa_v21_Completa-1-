# Solo lee: copia al portapapeles y a un archivo del Escritorio las partes del Lector que reciben los comentarios y muestran fotos. No cambia nada.
$ErrorActionPreference = 'Stop'
$dir = $env:LECTOR_DIR; if (-not $dir) { $dir = 'G:\Mis-Herramientas\Lector-Voz-TikTok-YouTube' }
if (-not (Test-Path (Join-Path $dir 'server.js'))) { Write-Host "No encontre el Lector en $dir. Mandame una captura de esto." -ForegroundColor Red; return }
$sal = New-Object System.Collections.Generic.List[string]
function Partes($rel, $re, $mas, $max) {
  $r = Join-Path $dir $rel; if (-not (Test-Path $r)) { return }
  $l = [IO.File]::ReadAllLines($r, [Text.Encoding]::UTF8); $ver = @{}
  for ($i = 0; $i -lt $l.Length; $i++) { if ($l[$i] -match $re) { for ($j = [Math]::Max(0, $i - $mas); $j -le [Math]::Min($l.Length - 1, $i + $mas); $j++) { $ver[$j] = 1 } } }
  $sal.Add("=== $rel ($($l.Length) lineas)")
  foreach ($j in ($ver.Keys | Sort-Object)) { $t = $l[$j].TrimEnd()
    if ($t -match '(?i)(clave|api_?key|token|secret|password|sessionid|buzonPin)\s*["'']?\s*[:=]\s*["''][^"'']+["'']') { $t = '(linea con clave: oculta)' }
    $t = [regex]::Replace($t, '(?<![\w/.])(?=[A-Za-z_-]*\d)[A-Za-z0-9_-]{28,}(?![\w/.])', '(oculto)')
    if ($t.Length -gt $max) { $t = $t.Substring(0, $max) + '...' }; $sal.Add("$($j + 1): $t") } }
Partes 'server.js' 'WebcastEvent\.|profilePic|avatar|uniqueId|nickname|Content-Security|img-src' 5 420
Partes 'public\index.html' 'regCom\(|new EventSource|\.usuario\b.*\.texto|avatar|function escena\b|const escena\b|function regMagia|postales\.(push|shift)' 1 520
Partes 'public\regalos-capa.js' 'regalosPostal|function postal|const postal|=> postal|getElementById\(.po|#po\b|po\.id|tipo === .magia' 2 700
$txt = $sal -join "`n"; if ($txt.Length -gt 45000) { $txt = $txt.Substring(0, 45000) }
$esc = [Environment]::GetFolderPath('Desktop'); if (-not $esc -or $env:LECTOR_DIR) { $esc = [IO.Path]::GetTempPath() }
$f = Join-Path $esc 'PARA-CLAUDE.txt'; [IO.File]::WriteAllText($f, $txt, (New-Object Text.UTF8Encoding $true))
try { Set-Clipboard -Value $txt } catch {}
Write-Host ''; Write-Host 'LISTO: en tu Escritorio esta el archivo PARA-CLAUDE. Arrastralo al chat y envialo.' -ForegroundColor Green
Write-Host 'Tambien quedo copiado: puedes ir al chat y presionar Ctrl + V. No se cambio nada en tu Lector.'
if (-not $env:LECTOR_DIR) { Start-Process explorer.exe "/select,`"$f`"" }
