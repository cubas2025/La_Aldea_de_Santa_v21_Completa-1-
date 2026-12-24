# Revisa la conexion entre el Lector y la ventana de Santa. No cambia archivos: envia un saludo y una imagen de prueba, y anota que pasa.
$ErrorActionPreference = 'Continue'
$dir = $env:LECTOR_DIR; if (-not $dir) { $dir = 'G:\Mis-Herramientas\Lector-Voz-TikTok-YouTube' }
$u = 'http://localhost:3000'; $sal = New-Object System.Collections.Generic.List[string]; $tmp = [IO.Path]::GetTempPath()
$curl = 'curl.exe'; if ($env:LECTOR_DIR) { $curl = 'curl' }
Write-Host ''; Write-Host 'Mira la ventana de Santa: debe salir "Feliz Navidad" en dorado y luego una imagen. Espera 1 minuto...' -ForegroundColor Cyan
$ev = Join-Path $tmp 'lector-eventos.txt'; if (Test-Path $ev) { Remove-Item $ev -Force }
$pr = $null; try { $pr = Start-Process $curl -ArgumentList '-s', '-N', '-m', '70', '-o', $ev, "$u/eventos" -PassThru -WindowStyle Hidden -ErrorAction Stop } catch { try { $pr = Start-Process $curl -ArgumentList '-s', '-N', '-m', '70', '-o', $ev, "$u/eventos" -PassThru } catch { $sal.Add("no pude escuchar: $_") } }
Start-Sleep 2
function Manda($n, $j) { $t = [DateTime]::Now.ToString('HH:mm:ss'); try { $r = Invoke-WebRequest "$u/escena" -Method Post -ContentType 'application/json; charset=utf-8' -Body ([Text.Encoding]::UTF8.GetBytes($j)) -UseBasicParsing -TimeoutSec 8; $sal.Add("$t $n -> $($r.StatusCode) $($r.Content)") } catch { $sal.Add("$t $n -> ERROR $($_.Exception.Message)") } }
$sal.Add('=== PRUEBA')
Manda 'nombre' '{"tipo":"magia","nombre":"Feliz Navidad","pais":"","abajo":"","seg":8}'
Start-Sleep 11
$svg = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes('<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300"><rect width="300" height="300" fill="#7a1420"/><circle cx="150" cy="150" r="90" fill="#e9b949"/></svg>'))
Manda 'imagen' ('{"tipo":"regalosPostal","url":"data:image/svg+xml;base64,' + $svg + '","clase":"imagen","titulo":"Feliz Navidad","para":"Para todos","mensaje":"","desde":"","seg":6}')
Start-Sleep 45
if ($pr -and -not $pr.HasExited) { try { Stop-Process -Id $pr.Id -Force } catch {} }
$sal.Add('=== EVENTOS'); if (Test-Path $ev) { $n = 0; foreach ($l in [IO.File]::ReadAllLines($ev, [Text.Encoding]::UTF8)) { if ($l -match '"tipo"' -and $l -notmatch '"comentario"|"like"|"entrada"|"boca"') { if ($n++ -gt 60) { break }; $sal.Add($l.Substring(0, [Math]::Min(200, $l.Length))) } } } else { $sal.Add('sin archivo de eventos') }
$sal.Add('=== CONEXIONES'); try { Get-NetTCPConnection -RemotePort 3000 -State Established -ErrorAction Stop | Group-Object OwningProcess | ForEach-Object { $p = Get-Process -Id $_.Name -ErrorAction SilentlyContinue; $sal.Add("$($p.ProcessName) $($_.Name): $($_.Count)") } } catch { $sal.Add('no disponible') }
$sal.Add('=== VENTANAS'); try { Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" -ErrorAction Stop | Where-Object { $_.CommandLine -match '--app=|localhost|entrega-de-regalos' -and $_.CommandLine -notmatch '--type=' } | ForEach-Object { $m = [regex]::Matches($_.CommandLine, '--app=\S+|--user-data-dir=("[^"]*"|\S+)|https?://\S+'); $sal.Add(($m | ForEach-Object { $_.Value }) -join ' ') } } catch { $sal.Add('no disponible') }
function Ver($rel, $re, $mas, $max) { $r = Join-Path $dir $rel; if (-not (Test-Path $r)) { $sal.Add("falta $rel"); return }; $l = [IO.File]::ReadAllLines($r, [Text.Encoding]::UTF8); $ver = @{}
  for ($i = 0; $i -lt $l.Length; $i++) { if ($l[$i] -match $re) { for ($j = [Math]::Max(0, $i - $mas); $j -le [Math]::Min($l.Length - 1, $i + $mas); $j++) { $ver[$j] = 1 } } }
  $sal.Add("=== $rel ($($l.Length) lineas)")
  foreach ($j in ($ver.Keys | Sort-Object)) { $t = $l[$j].TrimEnd()
    if ($t -match '(?i)(clave|api_?key|token|secret|password|sessionid|buzonPin)\s*["'']?\s*[:=]\s*["''][^"'']+["'']') { $t = '(linea con clave: oculta)' }
    if ($t.Length -gt $max) { $t = $t.Substring(0, $max) + '...' }; $sal.Add("$($j + 1): $t") } }
Ver 'server.js' "/escena|/eventos|'/app|regalos-capa|function send\b|const send\b|entrega-de-regalos|express\.json|limit" 6 500
Ver 'public\regalos-capa.js' '#mg|\bmg\b|const L\b|\bL =|/eventos|/escena|manda|cola\.shift|function (brilla|magia|sale|sig)|ARREGLO|requestAnimationFrame' 1 1500
$txt = $sal -join "`n"; $f = Join-Path $tmp 'PARA-CLAUDE-2.txt'; [IO.File]::WriteAllText($f, $txt, (New-Object Text.UTF8Encoding $true))
Write-Host ''; Write-Host 'LISTO. Se abre el Bloc de notas: haz clic en el texto, presiona Ctrl + A, Ctrl + C, y pegalo en el chat.' -ForegroundColor Green
if (-not $env:LECTOR_DIR) { try { Set-Clipboard -Value $txt } catch {}; Start-Process notepad.exe $f }
