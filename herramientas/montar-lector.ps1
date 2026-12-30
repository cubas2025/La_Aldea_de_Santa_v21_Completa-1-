# Pone a funcionar el Lector rescatado, en su carpeta de siempre: G:\Mis-Herramientas\Lector-Voz-TikTok-YouTube. No borra nada y no muestra ninguna clave.
$ErrorActionPreference = 'Continue'
$sal = New-Object Collections.ArrayList; $prueba = $env:MONTAR_EN
function T($x, $c = 'Gray') { [void]$sal.Add("$x"); Write-Host $x -ForegroundColor $c }
function Fin($ok) { if (-not $prueba) { try { Set-Clipboard ($sal -join "`r`n") } catch { } }; Write-Host ''; if ($ok) { Write-Host 'LISTO. Mandame una captura de esta ventana.' -ForegroundColor Cyan } else { Write-Host 'Me detuve aqui. Tu copia sigue a salvo. Mandame una captura.' -ForegroundColor Yellow } }
function MiLector { try { $w = New-Object Net.WebClient; $w.Encoding = [Text.Encoding]::UTF8; $w.Proxy = $null; $w.DownloadString('http://localhost:3000/') } catch { '' } }
$esc = [Environment]::GetFolderPath('Desktop'); $mh = 'G:\Mis-Herramientas'; $enc = 'C:\Lector-Voz-TikTok-YouTube'; if ($prueba) { $esc = Join-Path $prueba 'Desktop'; $mh = Join-Path $prueba 'Mis-Herramientas'; $enc = Join-Path $prueba 'enC' }; $dest = Join-Path $mh 'Lector-Voz-TikTok-YouTube'
T 'PONIENDO A FUNCIONAR TU LECTOR EN TU CARPETA MIS-HERRAMIENTAS (no borro nada)' 'Cyan'; T ''
if (-not (Test-Path -LiteralPath $mh)) { T 'No encuentro G:\Mis-Herramientas. Conecta el disco G: y pega otra vez la linea.' 'Red'; Fin $false; return }
if (MiLector) { T 'Ya hay un programa abierto en localhost:3000. Cierra su ventana negra y pega otra vez la linea.' 'Red'; Fin $false; return }
# 1. copiar
if (Test-Path -LiteralPath (Join-Path $dest 'server.js')) { T "1. Ya estaba copiado en $dest" 'Green' } else {
  $o = $null; if (Test-Path -LiteralPath (Join-Path $enc 'server.js')) { $o = Get-Item -LiteralPath $enc } # si ya se habia montado en C:, se usa esa (trae lo ultimo)
  if (-not $o) { $o = Get-ChildItem -LiteralPath $esc -Directory -Filter 'LECTOR-RECUPERADO*' | Where-Object { Test-Path -LiteralPath (Join-Path $_.FullName 'server.js') } | Sort-Object CreationTime | Select-Object -First 1 }
  if (-not $o) { T 'No encuentro la carpeta LECTOR-RECUPERADO en tu Escritorio.' 'Red'; Fin $false; return }
  [void](New-Item -ItemType Directory -Path $dest -Force)
  Get-ChildItem -LiteralPath $o.FullName -Force | Where-Object { $_.Name -ne '_otras-copias' } | ForEach-Object { Copy-Item -LiteralPath $_.FullName -Destination $dest -Recurse -Force }
  if (-not (Test-Path -LiteralPath (Join-Path $dest 'server.js'))) { T "No pude copiar a $dest" 'Red'; Fin $false; return }
  T "1. Copiado a $dest" 'Green' }
# 2. Node
$np = (Get-Command npm.cmd, npm -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1).Source
if (-not $np) { foreach ($q in "$env:ProgramFiles\nodejs\npm.cmd", "$env:LOCALAPPDATA\Programs\nodejs\npm.cmd") { if (Test-Path $q) { $np = $q; break } } }
if (-not $np) { T '2. Falta el programa Node.js en esta PC (se baja gratis de nodejs.org).' 'Red'; Fin $false; return }
$env:Path = (Split-Path $np) + [IO.Path]::PathSeparator + $env:Path; T "2. Node.js: $(& node --version)" 'Green'
# 3. piezas de internet
$pz = 'tiktok-live-connector', 'youtube-chat-next'; $falta = { @($pz | Where-Object { -not (Test-Path -LiteralPath (Join-Path $dest "node_modules/$_/package.json")) }) }
Push-Location -LiteralPath $dest
if (@(& $falta).Count) { Write-Host '3. Bajando las piezas que faltan. Puede tardar unos minutos...'; & $np install --no-audit --no-fund --loglevel=error 2>&1 | ForEach-Object { Write-Host "   $_" }; $f = @(& $falta); if ($f.Count) { & $np install @f --no-audit --no-fund --loglevel=error 2>&1 | ForEach-Object { Write-Host "   $_" } } }
Pop-Location; $f = @(& $falta); if ($f.Count) { T "3. No se pudieron bajar: $($f -join ', '). Revisa el internet y pega otra vez la linea." 'Red'; Fin $false; return }; T '3. Piezas completas' 'Green'
# 4. INICIAR.bat
$b = Join-Path $dest 'INICIAR.bat'; if (-not (Test-Path -LiteralPath $b)) { [IO.File]::WriteAllText($b, "@echo off`r`ntitle Lector de voz TikTok y YouTube - NO CERRAR`r`ncd /d `"%~dp0`"`r`nset `"PATH=%PATH%;%ProgramFiles%\nodejs`"`r`nstart `"`" /min cmd /c `"timeout /t 4 >nul & start msedge http://localhost:3000`"`r`nnode server.js`r`necho.`r`necho El Lector se cerro. Si ves un error, mandame una captura.`r`npause`r`n", [Text.Encoding]::ASCII) }; T '4. INICIAR.bat listo' 'Green'
# 5. claves: solo se dicen los nombres
T ''; T '5. CLAVES GUARDADAS EN LA COPIA (solo digo si hay, no las muestro)' 'Yellow'; $n = 0
function Mira($x, $r) { foreach ($p in $x.PSObject.Properties) { if ($p.Value -is [Management.Automation.PSCustomObject]) { Mira $p.Value "$r$($p.Name)." } elseif ($p.Value -is [string] -and "$r$($p.Name)" -match 'key|clave|api|token|secret|groq|fish|eleven|claude|openai|gemini|cartesia') { $script:n++; if ($p.Value.Length -ge 12) { T "   SI   $r$($p.Name)" 'Green' } else { T "   VACIA   $r$($p.Name)" 'Red' } } } }
try { $cf = [IO.File]::ReadAllText((Join-Path $dest 'config.json')); Mira ($cf | ConvertFrom-Json) ''; if ($cf -match 'Lector-Voz') { T '   (config.json menciona la carpeta antigua)' } } catch { T '   No pude leer config.json' 'Red' }
if (-not $n) { T '   En config.json no hay claves de IA: pueden estar guardadas en Edge.' }
# 6. abrir y arreglos
T ''; if ($prueba) { $env:MONTAR_PID = (Start-Process node -ArgumentList 'server.js' -WorkingDirectory $dest -PassThru).Id } else { Start-Process -FilePath $b -WorkingDirectory $dest }
$v = ''; for ($i = 0; $i -lt 40 -and -not $v; $i++) { Start-Sleep -Milliseconds 750; $v = MiLector }
if (-not $v) { T '6. El Lector no respondio. Mira que dice su ventana negra y mandame tambien esa captura.' 'Red'; Fin $false; return }
T '6. EL LECTOR ABRE Y RESPONDE' 'Green'
try { $a = $v; if ($a -notmatch 'nombres-v69') { $env:LECTOR_DIR = $dest; & { Invoke-RestMethod 'https://raw.githubusercontent.com/cubas2025/La_Aldea_de_Santa_v21_Completa-1-/5a1114e51d46d65239ec00b4edb0e3686c0253f8/herramientas/nombres.ps1' | Invoke-Expression } }; $env:LECTOR_DIR = $null } catch { T "   $_" 'Red' }
if ((MiLector) -match 'nombres-v69') { T '7. ARREGLO 69 PUESTO' 'Green' } else { T '7. El arreglo 69 no quedo puesto.' 'Red' }
T ''; T 'TU CARPETA:' 'Yellow'; T "   $dest" 'White'; T '   Para abrir el Lector: doble clic en INICIAR.bat' 'White'
if (-not $prueba) { Start-Process explorer.exe -ArgumentList "`"$dest`"" }
Fin $true
