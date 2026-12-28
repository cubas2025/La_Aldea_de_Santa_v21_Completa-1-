# Sube la carpeta Invitaciones-Interactivas a GitHub por partes pequenas (se ejecuta en la PC del creador).
# No cambia ni borra archivos. Si se corta, se vuelve a ejecutar y sigue donde quedo.
$ErrorActionPreference = 'Continue'
$D = if ($env:SUBIR_DIR) { $env:SUBIR_DIR } else { 'G:\Mis-Herramientas\Invitaciones-Interactivas' }
$Lim = if ($env:SUBIR_MB) { [double]$env:SUBIR_MB * 1MB } else { 2MB }
$Trozo = if ($env:SUBIR_TROZO) { [int]$env:SUBIR_TROZO } else { 3MB }
$Esp = if ($env:SUBIR_ESPERA) { [int]$env:SUBIR_ESPERA } else { 15 }
# solo lo que usa la pagina: la carpeta web, los programas y los textos de la raiz ('' = todo)
$Solo = if ($null -ne $env:SUBIR_SOLO) { $env:SUBIR_SOLO } else { '^"?(web|app|convertir)/|^"?[^/]+$' }
function Fin($t, $c = 'Red') { Write-Host ''; Write-Host $t -ForegroundColor $c }
function Subir {
  if (-not (Test-Path (Join-Path $D '.git'))) { Fin "No encuentro el repositorio en $D"; return }
  # git: el de GitHub Desktop o el instalado en Windows, el primero que sepa iniciar sesion
  $L = @()
  if ($env:LOCALAPPDATA) { $L += @(Get-ChildItem (Join-Path $env:LOCALAPPDATA 'GitHubDesktop\app-*\resources\app\git\cmd\git.exe') -ErrorAction SilentlyContinue | Sort-Object LastWriteTime -Descending | ForEach-Object { $_.FullName }) }
  $L += @(Get-Command git -CommandType Application -ErrorAction SilentlyContinue | ForEach-Object { $_.Source })
  $git = $null
  foreach ($x in $L) { & $x credential-manager --version *> $null; if ($LASTEXITCODE -eq 0 -or $env:SUBIR_DIR) { $git = $x; break } }
  if (-not $git) { Fin 'Falta un componente de GitHub para iniciar sesion. Mandame una captura.'; return }
  $B = @('-C', $D, '-c', 'http.version=HTTP/1.1', '-c', 'http.postBuffer=52428800', '-c', 'gc.auto=0', '-c', 'maintenance.auto=false')
  if (-not $env:SUBIR_DIR) { $B += @('-c', 'credential.helper=', '-c', 'http.lowSpeedLimit=500', '-c', 'http.lowSpeedTime=90') }
  $url = "$(& $git @B config remote.origin.url)".Trim()
  if (-not $env:SUBIR_DIR -and $url -notmatch 'github\.com[:/]cubas2025/Invitaciones-Interactivas(\.git)?/?$') { Fin "El destino no es Invitaciones-Interactivas: '$url'. Mandame una captura."; return }
  $C = "$(& $git @B rev-parse --verify -q refs/heads/main)".Trim()
  if (-not $C) { Fin 'No encuentro el commit «invitaciones». Mandame una captura.'; return }
  $env:GIT_AUTHOR_NAME = $env:GIT_COMMITTER_NAME = "$(& $git @B log -1 --format=%an $C)"
  $env:GIT_AUTHOR_EMAIL = $env:GIT_COMMITTER_EMAIL = "$(& $git @B log -1 --format=%ae $C)"
  function Remoto { for ($i = 0; $i -lt 60; $i++) { $r = & $git @B ls-remote origin refs/heads/main 2>&1 | ForEach-Object { "$_" }; $sale = $LASTEXITCODE; if ($sale -ne 0 -and "$r" -match 'Authentication failed|could not read (Username|Password)|error: 403|not found') { Fin 'GitHub no acepto la cuenta cubas2025. Mandame una captura.'; return @('no', '') }; $r = "$(@($r | Where-Object { $_ -match '^[0-9a-f]{40}\s' }))"; if ($sale -eq 0) { return @('ok', ("$r" -split '\s')[0]) }; Write-Host "  Sin conexion con GitHub. Reintento en $Esp segundos..." -ForegroundColor Yellow; Start-Sleep $Esp }; return @('no', '') }
  # la cuenta se pide una sola vez, a Windows, y queda solo en la memoria de esta ventana (no se guarda ni se muestra)
  if (-not $env:SUBIR_DIR -or $env:SUBIR_AYUDA) {
    Write-Host 'Entrando con la cuenta cubas2025 (se pide una sola vez)...' -ForegroundColor Cyan
    $ay = if ($env:SUBIR_AYUDA) { $env:SUBIR_AYUDA } else { 'manager' }; $cl = ''
    for ($v = 1; $v -le 4 -and -not $cl; $v++) {
      $i = New-Object System.Diagnostics.ProcessStartInfo; $i.FileName = $git; $i.Arguments = "-c credential.helper= -c credential.helper=$ay credential fill"; $i.UseShellExecute = $false; $i.RedirectStandardInput = $true; $i.RedirectStandardOutput = $true
      $q = [System.Diagnostics.Process]::Start($i); $z = [System.Text.Encoding]::ASCII.GetBytes("protocol=https`nhost=github.com`nusername=cubas2025`n`n"); $q.StandardInput.BaseStream.Write($z, 0, $z.Length); $q.StandardInput.Close(); $o = $q.StandardOutput.ReadToEnd(); $q.WaitForExit()
      if ($q.ExitCode -eq 0 -and $o -match '(?m)^password=([^\r\n]+)') { $cl = $Matches[1] } else { Write-Host '  No se pudo entrar. Pruebo otra vez...' -ForegroundColor Yellow; Start-Sleep 5 }
    }
    if (-not $cl) { Fin 'No pude entrar con la cuenta cubas2025. Mandame una captura.'; return }
    $env:GIT_CONFIG_COUNT = '1'; $env:GIT_CONFIG_KEY_0 = 'http.https://github.com/.extraheader'
    $env:GIT_CONFIG_VALUE_0 = 'Authorization: Basic ' + [Convert]::ToBase64String([System.Text.Encoding]::UTF8.GetBytes("cubas2025:$cl")); $cl = $o = $null
    $env:GIT_TERMINAL_PROMPT = '0'
  }
  Write-Host 'Conectando con GitHub.' -ForegroundColor Cyan
  $R = Remoto; if ($R[0] -ne 'ok') { Fin 'No hay conexion con GitHub. Vuelve a ejecutar la misma linea mas tarde.'; return }
  $P = $R[1]; $ya = @{}
  if ($P) {
    & $git @B cat-file -e "$P^{commit}" 2> $null
    if ($LASTEXITCODE -ne 0) { & $git @B fetch -q origin refs/heads/main; if ($LASTEXITCODE -ne 0) { Fin 'No pude leer lo que ya esta subido. Ejecuta la misma linea otra vez.'; return } }
    foreach ($l in @(& $git @B ls-tree -r $P)) { $ya[$l] = 1 }
  }
  $Faltan = New-Object System.Collections.ArrayList; $G = @(); $fuera = 0
  foreach ($l in @(& $git @B ls-tree -r -l $C)) {
    if ($l -notmatch '^(\d+) (\w+) ([0-9a-f]+)\s+(\S+)\t(.*)$') { continue }
    $k = "$($Matches[1]) $($Matches[2]) $($Matches[3])`t$($Matches[5])"; $peso = [long]0; [void][long]::TryParse($Matches[4], [ref]$peso)
    if ($peso -ge 100MB) { $G += $Matches[5]; continue }
    if ($Solo -and $Matches[5] -notmatch $Solo) { $fuera++; continue }
    if ($ya.ContainsKey($k)) { continue }
    if ($peso -le $Trozo) { [void]$Faltan.Add(@($k, $peso)); continue }
    # archivo grande: sube en trozos (partes/<codigo>/000, 001...) que despues se vuelven a unir
    $id = (($k -split "`t")[0] -split ' ')[2]; $n = [int][math]::Ceiling($peso / $Trozo); $t = Join-Path $D '.git/trozo.bin'
    $van = @{}; foreach ($q in $ya.Keys) { if ($q -match "\tpartes/$id/(\d+)$") { $van[[int]$Matches[1]] = 1 } }
    if ($van.Count -ge $n) { continue }
    $i = New-Object System.Diagnostics.ProcessStartInfo; $i.FileName = $git; $i.Arguments = "-C `"$D`" cat-file blob $id"; $i.UseShellExecute = $false; $i.RedirectStandardOutput = $true
    $q = [System.Diagnostics.Process]::Start($i); $e = $q.StandardOutput.BaseStream; $bufer = New-Object byte[] $Trozo
    for ($x = 0; $x -lt $n; $x++) {
      $m = 0; while ($m -lt $Trozo) { $z = $e.Read($bufer, $m, $Trozo - $m); if ($z -le 0) { break }; $m += $z }
      if ($van.ContainsKey($x) -or $m -eq 0) { continue }
      $w = [System.IO.File]::Create($t); $w.Write($bufer, 0, $m); $w.Close()
      $h = "$(& $git @B hash-object -w --no-filters $t)".Trim(); [void]$Faltan.Add(@("100644 blob $h`tpartes/$id/$('{0:d3}' -f $x)", [long]$m))
    }
    $q.WaitForExit(); Remove-Item $t -ErrorAction SilentlyContinue
  }
  $fallos = 0
  $ix = Join-Path $D '.git/subir-partes.index'; Remove-Item $ix -ErrorAction SilentlyContinue; $env:GIT_INDEX_FILE = $ix
  # lista de archivos con su tamano, en una rama aparte: sirve para saber que hace falta
  if (-not "$(& $git @B rev-parse --verify -q refs/respaldo/inventario)") {
    $v = Join-Path $D '.git/inventario.txt'; [System.IO.File]::WriteAllLines($v, [string[]]@(& $git @B ls-tree -r -l $C)); $h = "$(& $git @B hash-object -w $v)".Trim(); Remove-Item $v
    & $git @B read-tree --empty; & $git @B update-index --add --cacheinfo "100644,$h,inventario.txt"
    $h = "$(& $git @B commit-tree "$(& $git @B write-tree)".Trim() -m inventario)".Trim()
    for ($v = 1; $v -le 5; $v++) { & $git @B push -q --force origin "${h}:refs/heads/inventario"; if ($LASTEXITCODE -eq 0) { & $git @B update-ref refs/respaldo/inventario $h; Write-Host 'Lista de archivos: enviada.' -ForegroundColor Green; break }; Start-Sleep $Esp }
  }
  # primero los programas y paginas; despues lo demas, de menor a mayor
  $cod = '\.(html?|js|mjs|css|py|json|txt|md|bat|ps1|svg|csv|webmanifest)"?$'
  $Orden = @($Faltan | Where-Object { $_[0] -match $cod -and $_[1] -lt 1MB } | Sort-Object { $_[1] }) + @($Faltan | Where-Object { -not ($_[0] -match $cod -and $_[1] -lt 1MB) } | Sort-Object { $_[1] })
  $total = [long]0; foreach ($f in $Faltan) { $total += $f[1] }; $hecho = [long]0
  Write-Host "Ya subidos: $($ya.Count). Faltan $($Faltan.Count) archivos ($([int]($total / 1MB)) MB)." -ForegroundColor Cyan
  if ($fuera) { Write-Host "Se quedan en tu PC $fuera archivos que la pagina no necesita (peliculas de prueba y originales)." -ForegroundColor DarkGray }
  $cola = New-Object System.Collections.Queue; foreach ($f in $Orden) { if ($f) { $cola.Enqueue($f) } }
  $luego = New-Object System.Collections.ArrayList; $parte = @(); $seguidos = 0; $vuelta = 1
  while ($true) {
    if (-not $parte.Count) {
      if (-not $cola.Count) {
        if ($luego.Count -and $vuelta -lt 4) { $vuelta++; Write-Host "Reintento los $($luego.Count) archivos mas pesados (vuelta $vuelta)..." -ForegroundColor Yellow; foreach ($f in $luego) { $cola.Enqueue($f) }; $luego.Clear(); continue }
        break
      }
      $a = New-Object System.Collections.ArrayList; $s = 0
      while ($cola.Count) { $f = $cola.Peek(); if ($a.Count -and ($s + $f[1] -gt $Lim -or $a.Count -ge 600)) { break }; [void]$a.Add($cola.Dequeue()); $s += $f[1] }
      $parte = $a.ToArray(); $seguidos = 0
    }
    $s = [long]0; foreach ($f in $parte) { $s += $f[1] }
    if ($P) { & $git @B read-tree $P } else { & $git @B read-tree --empty }
    $i = New-Object System.Diagnostics.ProcessStartInfo; $i.FileName = $git; $i.Arguments = "-C `"$D`" update-index --add --index-info"; $i.UseShellExecute = $false; $i.RedirectStandardInput = $true
    $i.EnvironmentVariables['GIT_INDEX_FILE'] = $ix
    $q = [System.Diagnostics.Process]::Start($i); $z = [System.Text.Encoding]::ASCII.GetBytes(((@($parte | ForEach-Object { $_[0] }) -join "`n") + "`n")); $q.StandardInput.BaseStream.Write($z, 0, $z.Length); $q.StandardInput.Close(); $q.WaitForExit()
    if ($q.ExitCode -ne 0) { Fin 'No pude preparar una parte. Mandame una captura.'; return }
    $arbol = "$(& $git @B write-tree)".Trim(); $m = "Invitaciones: $($parte.Count) archivos"
    if ($P) { $nuevo = "$(& $git @B commit-tree $arbol -p $P -m $m)".Trim() } else { $nuevo = "$(& $git @B commit-tree $arbol -m $m)".Trim() }
    if (-not $nuevo) { Fin 'No pude guardar una parte. Mandame una captura.'; return }
    Write-Host "[$([int][math]::Floor(100 * $hecho / [math]::Max(1, $total))) %]  Subiendo $($parte.Count) archivos, $([math]::Round($s / 1MB, 1)) MB.  Van $([int]($hecho / 1MB)) de $([int]($total / 1MB)) MB" -ForegroundColor White
    $reloj = [System.Diagnostics.Stopwatch]::StartNew()
    & $git @B push -q origin "${nuevo}:refs/heads/main"; $bien = $LASTEXITCODE -eq 0
    if (-not $bien) { $R = Remoto; if ($R[0] -ne 'ok') { break }; $bien = $R[1] -eq $nuevo }
    if ($bien) {
      $P = $nuevo; $hecho += $s; $parte = @(); $fallos = 0
      if ($reloj.Elapsed.TotalSeconds -lt 15) { $Lim = [math]::Min(6MB, $Lim * 1.5) } elseif ($reloj.Elapsed.TotalSeconds -gt 40) { $Lim = [math]::Max(300KB, $Lim / 1.5) }
      continue
    }
    $fallos++; $seguidos++
    if ($fallos -ge 60) { Fin 'Tu internet se corta demasiado. Lo subido queda guardado: ejecuta la misma linea mas tarde y sigue desde aqui.' 'Yellow'; return }
    if ($parte.Count -gt 1 -and $seguidos -ge 2) {   # la parte pesa mucho para esta conexion: se divide en dos
      $Lim = [math]::Max(300KB, $s / 2); $m = [math]::Ceiling($parte.Count / 2); $resto = @($parte[$m..($parte.Count - 1)]); $parte = @($parte[0..($m - 1)]); $seguidos = 0
      $nq = New-Object System.Collections.Queue; foreach ($f in $resto) { $nq.Enqueue($f) }; foreach ($f in $cola) { $nq.Enqueue($f) }; $cola = $nq
      Write-Host '  Hago la parte mas pequena...' -ForegroundColor Yellow
    } elseif ($parte.Count -eq 1 -and $seguidos -ge 4) { [void]$luego.Add($parte[0]); $parte = @(); Write-Host '  Este archivo pesa mucho: lo dejo para el final.' -ForegroundColor Yellow }
    else { Write-Host "  Se corto. Reintento en $Esp segundos..." -ForegroundColor Yellow; Start-Sleep $Esp }
  }
  if ($parte.Count) { Fin 'Se perdio la conexion. Lo subido queda guardado: ejecuta la misma linea mas tarde y sigue desde aqui.' 'Yellow'; return }
  if ($luego.Count) { Fin "Subi todo menos $($luego.Count) archivos pesados. Mandame una captura:" 'Yellow'; foreach ($f in $luego) { Write-Host "  $([math]::Round($f[1] / 1MB, 1)) MB  $(($f[0] -split "`t")[1])" }; return }
  Remove-Item Env:GIT_INDEX_FILE -ErrorAction SilentlyContinue
  # deja GitHub Desktop al dia: mismos archivos, y el commit original queda de respaldo
  if (-not $G.Count -and $P -and "$(& $git @B rev-parse "$P^{tree}")" -eq "$(& $git @B rev-parse "$C^{tree}")") {
    if ($P -ne $C) { & $git @B update-ref refs/respaldo/invitaciones $C; & $git @B update-ref refs/heads/main $P $C }
    & $git @B update-ref refs/remotes/origin/main $P; & $git @B config branch.main.remote origin; & $git @B config branch.main.merge refs/heads/main
  }
  if ($G.Count) { Fin "Subido, menos estos archivos de mas de 100 MB:`n$($G -join "`n")" 'Yellow' }
  Fin 'TERMINADO: LO NECESARIO YA ESTA EN GITHUB. Escribele a Claude: ya lo publique' 'Green'
}
try { Subir } finally { Remove-Item Env:GIT_INDEX_FILE -ErrorAction SilentlyContinue; foreach ($e in 'GIT_AUTHOR_NAME', 'GIT_COMMITTER_NAME', 'GIT_AUTHOR_EMAIL', 'GIT_COMMITTER_EMAIL', 'GIT_CONFIG_COUNT', 'GIT_CONFIG_KEY_0', 'GIT_CONFIG_VALUE_0', 'GIT_TERMINAL_PROMPT') { Remove-Item "Env:$e" -ErrorAction SilentlyContinue }; Remove-Item (Join-Path $D '.git/subir-partes.index') -ErrorAction SilentlyContinue }
