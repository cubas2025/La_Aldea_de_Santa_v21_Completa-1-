# Rescata las herramientas perdidas a una carpeta nueva: C:\HERRAMIENTAS-RECUPERADAS. No borra, no mueve y no cambia nada de lo que ya existe.
$ErrorActionPreference = 'Stop'; $ProgressPreference = 'SilentlyContinue'
$nd = (Get-Command node -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1).Source; if (-not $nd -and (Test-Path "$env:ProgramFiles\nodejs\node.exe")) { $nd = "$env:ProgramFiles\nodejs\node.exe" }
if (-not $nd) { Write-Host 'No encuentro Node.js, el mismo programa que usa tu Lector. Mandame una captura.' -ForegroundColor Red; return }
$t = Join-Path $env:TEMP 'rescate-herramientas'; [void](New-Item -ItemType Directory -Path $t -Force)
Invoke-WebRequest -UseBasicParsing 'https://raw.githubusercontent.com/cubas2025/La_Aldea_de_Santa_v21_Completa-1-/0cbd7b2c6cd2e5befc0ee7b117d09c5d6cf61d9f/herramientas/recuperar-herramientas.mjs' -OutFile (Join-Path $t 'rescate.mjs')
$ErrorActionPreference = 'Continue'
Write-Host 'RESCATE DE TODAS TUS HERRAMIENTAS. Puede tardar entre 5 y 10 minutos: no cierres la ventana.' -ForegroundColor Cyan
$n = 'vibes-lotes', 'Organizador-Archivos', 'Mis-Archivos-Remoto', 'Transferir-Archivos', 'CUBAS-Transferencia', 'Puente-PC', 'Panel-Central', 'Subtitulos-TikTok', 'santa-live', 'Lector-Voz-TikTok-YouTube', 'Mis-Herramientas-TODO'
$l = @(); foreach ($d in 'G:', 'C:') { if (-not (Test-Path "$d\")) { continue }; Write-Host "   buscando copias en $d ..."; $q = ($n | ForEach-Object { "`"$d\*$_*`"" }) -join ' '; $l += @(cmd /c "dir /s /b /a $q 2>nul") }
$l = @($l | Where-Object { $_ -and $_ -notmatch '\\(node_modules|\$Recycle\.Bin|Windows|\.claude|\.codex|rescate-herramientas|HERRAMIENTAS-RECUPERADAS[^\\]*)\\' } | Select-Object -Unique)
$li = Join-Path $t 'lista.txt'; [IO.File]::WriteAllLines($li, [string[]]$l)
$s = 'C:\HERRAMIENTAS-RECUPERADAS'; $i = 1; while (Test-Path $s) { $i++; $s = "C:\HERRAMIENTAS-RECUPERADAS-$i" }
[Console]::OutputEncoding = [Text.Encoding]::UTF8; $inf = Join-Path $t 'informe.txt'
if (Test-Path $inf) { Remove-Item $inf }
Write-Host '   leyendo los registros de Claude y Codex...'; & $nd --max-old-space-size=4096 (Join-Path $t 'rescate.mjs') $s $li $inf
Write-Host ''
if (Test-Path $inf) { try { Set-Clipboard ([IO.File]::ReadAllText($inf)); Write-Host 'LISTO. El resultado ya esta copiado: ve al chat y presiona Ctrl + V.' -ForegroundColor Cyan } catch { Write-Host 'LISTO. Mandame una captura.' -ForegroundColor Cyan }; Start-Process explorer.exe $s } else { Write-Host 'No termino bien. Mandame una captura de esta ventana.' -ForegroundColor Red }
