# Sube la carpeta Invitaciones-Interactivas a GitHub por partes pequenas (se ejecuta en la PC del creador).
# No cambia ni borra archivos. Si se corta, se vuelve a ejecutar y sigue donde quedo.
$ErrorActionPreference = 'Continue'
$D = if ($env:SUBIR_DIR) { $env:SUBIR_DIR } else { 'G:\Mis-Herramientas\Invitaciones-Interactivas' }
$Lim = if ($env:SUBIR_MB) { [double]$env:SUBIR_MB * 1MB } else { 12MB }
$Esp = if ($env:SUBIR_ESPERA) { [int]$env:SUBIR_ESPERA } else { 15 }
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
  if (-not $env:SUBIR_DIR) { $B += @('-c', 'credential.helper=', '-c', 'credential.helper=manager', '-c', 'credential.https://github.com.username=cubas2025', '-c', 'http.lowSpeedLimit=500', '-c', 'http.lowSpeedTime=90') }
  $url = "$(& $git @B config remote.origin.url)".Trim()
  if (-not $env:SUBIR_DIR -and $url -notmatch 'github\.com[:/]cubas2025/Invitaciones-Interactivas(\.git)?/?$') { Fin "El destino no es Invitaciones-Interactivas: '$url'. Mandame una captura."; return }
  $C = "$(& $git @B rev-parse --verify -q refs/heads/main)".Trim()
  if (-not $C) { Fin 'No encuentro el commit «invitaciones». Mandame una captura.'; return }
  $env:GIT_AUTHOR_NAME = $env:GIT_COMMITTER_NAME = "$(& $git @B log -1 --format=%an $C)"
  $env:GIT_AUTHOR_EMAIL = $env:GIT_COMMITTER_EMAIL = "$(& $git @B log -1 --format=%ae $C)"
  function Remoto { for ($i = 0; $i -lt 60; $i++) { $r = & $git @B ls-remote origin refs/heads/main; if ($LASTEXITCODE -eq 0) { return @('ok', ("$r" -split '\s')[0]) }; Write-Host "  Sin conexion con GitHub. Reintento en $Esp segundos..." -ForegroundColor Yellow; Start-Sleep $Esp }; return @('no', '') }
  Write-Host 'Conectando con GitHub. Si se abre una ventana, inicia sesion con cubas2025.' -ForegroundColor Cyan
  $R = Remoto; if ($R[0] -ne 'ok') { Fin 'No hay conexion con GitHub. Vuelve a ejecutar la misma linea mas tarde.'; return }
  $P = $R[1]; $ya = @{}
  if ($P) {
    & $git @B cat-file -e "$P^{commit}" 2> $null
    if ($LASTEXITCODE -ne 0) { & $git @B fetch -q origin refs/heads/main; if ($LASTEXITCODE -ne 0) { Fin 'No pude leer lo que ya esta subido. Ejecuta la misma linea otra vez.'; return } }
    foreach ($l in @(& $git @B ls-tree -r $P)) { $ya[$l] = 1 }
  }
  $Faltan = New-Object System.Collections.ArrayList; $G = @()
  foreach ($l in @(& $git @B ls-tree -r -l $C)) {
    if ($l -notmatch '^(\d+) (\w+) ([0-9a-f]+)\s+(\S+)\t(.*)$') { continue }
    $k = "$($Matches[1]) $($Matches[2]) $($Matches[3])`t$($Matches[5])"; $peso = [long]0; [void][long]::TryParse($Matches[4], [ref]$peso)
    if ($peso -ge 100MB) { $G += $Matches[5]; continue }
    if (-not $ya.ContainsKey($k)) { [void]$Faltan.Add(@($k, $peso)) }
  }
  $Partes = New-Object System.Collections.ArrayList; $a = New-Object System.Collections.ArrayList; $s = 0
  foreach ($f in $Faltan) { if ($a.Count -and ($s + $f[1] -gt $Lim -or $a.Count -ge 1500)) { [void]$Partes.Add($a); $a = New-Object System.Collections.ArrayList; $s = 0 }; [void]$a.Add($f[0]); $s += $f[1] }
  if ($a.Count) { [void]$Partes.Add($a) }
  Write-Host "Ya subidos: $($ya.Count). Faltan $($Faltan.Count) archivos en $($Partes.Count) partes." -ForegroundColor Cyan
  $ix = Join-Path $D '.git/subir-partes.index'; Remove-Item $ix -ErrorAction SilentlyContinue; $env:GIT_INDEX_FILE = $ix
  if ($P) { & $git @B read-tree $P } else { & $git @B read-tree --empty }
  $n = 0
  foreach ($a in $Partes) {
    $n++
    $i = New-Object System.Diagnostics.ProcessStartInfo; $i.FileName = $git; $i.Arguments = "-C `"$D`" update-index --add --index-info"; $i.UseShellExecute = $false; $i.RedirectStandardInput = $true
    $i.EnvironmentVariables['GIT_INDEX_FILE'] = $ix
    $q = [System.Diagnostics.Process]::Start($i); $z = [System.Text.Encoding]::ASCII.GetBytes((($a -join "`n") + "`n")); $q.StandardInput.BaseStream.Write($z, 0, $z.Length); $q.StandardInput.Close(); $q.WaitForExit()
    if ($q.ExitCode -ne 0) { Fin 'No pude preparar una parte. Mandame una captura.'; return }
    $arbol = "$(& $git @B write-tree)".Trim(); $m = "Invitaciones: parte $n de $($Partes.Count)"
    if ($P) { $nuevo = "$(& $git @B commit-tree $arbol -p $P -m $m)".Trim() } else { $nuevo = "$(& $git @B commit-tree $arbol -m $m)".Trim() }
    if (-not $nuevo) { Fin 'No pude guardar una parte. Mandame una captura.'; return }
    $bien = $false
    for ($v = 1; $v -le 40 -and -not $bien; $v++) {
      Write-Host "Parte $n de $($Partes.Count)  ($([int](100 * ($n - 1) / $Partes.Count)) %)" -ForegroundColor White
      & $git @B push --progress origin "${nuevo}:refs/heads/main"
      if ($LASTEXITCODE -eq 0) { $bien = $true; break }
      $R = Remoto; if ($R[0] -eq 'ok' -and $R[1] -eq $nuevo) { $bien = $true; break }
      Write-Host "  Se corto. Reintento $v de esta misma parte en $Esp segundos..." -ForegroundColor Yellow; Start-Sleep $Esp
    }
    if (-not $bien) { Fin 'Tu internet se corta demasiado. Lo subido queda guardado: ejecuta la misma linea mas tarde y sigue desde aqui.' 'Yellow'; return }
    $P = $nuevo
  }
  Remove-Item Env:GIT_INDEX_FILE -ErrorAction SilentlyContinue
  # deja GitHub Desktop al dia: mismos archivos, y el commit original queda de respaldo
  if (-not $G.Count -and "$(& $git @B rev-parse "$P^{tree}")" -eq "$(& $git @B rev-parse "$C^{tree}")") {
    if ($P -ne $C) { & $git @B update-ref refs/respaldo/invitaciones $C; & $git @B update-ref refs/heads/main $P $C }
    & $git @B update-ref refs/remotes/origin/main $P; & $git @B config branch.main.remote origin; & $git @B config branch.main.merge refs/heads/main
  }
  if ($G.Count) { Fin "Subido, menos estos archivos de mas de 100 MB:`n$($G -join "`n")" 'Yellow' }
  Fin 'TERMINADO: TODO ESTA EN GITHUB. Escribele a Claude: ya lo publique' 'Green'
}
try { Subir } finally { Remove-Item Env:GIT_INDEX_FILE -ErrorAction SilentlyContinue; foreach ($e in 'GIT_AUTHOR_NAME', 'GIT_COMMITTER_NAME', 'GIT_AUTHOR_EMAIL', 'GIT_COMMITTER_EMAIL') { Remove-Item "Env:$e" -ErrorAction SilentlyContinue }; Remove-Item (Join-Path $D '.git/subir-partes.index') -ErrorAction SilentlyContinue }
