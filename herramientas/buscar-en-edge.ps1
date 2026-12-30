# Solo mira: busca en el historial de Edge las herramientas del creador (localhost, archivos locales y los nombres pedidos)
# y luego sus carpetas en los discos. No muestra otras paginas. No cambia, no mueve y no borra nada.
$ErrorActionPreference = 'SilentlyContinue'
$sal = New-Object Collections.ArrayList; $prueba = $env:EDGE_EN
function T($x, $c = 'Gray') { [void]$sal.Add("$x"); Write-Host $x -ForegroundColor $c }
$lib = 'winsqlite3.dll'; if ($env:EDGE_LIB) { $lib = $env:EDGE_LIB }
Add-Type -TypeDefinition (@'
using System; using System.Collections.Generic; using System.Runtime.InteropServices; using System.Text;
public static class Hist {
  [DllImport("LIB")] static extern int sqlite3_open_v2(byte[] f, out IntPtr db, int fl, IntPtr v);
  [DllImport("LIB")] static extern int sqlite3_prepare_v2(IntPtr db, byte[] q, int n, out IntPtr st, IntPtr t);
  [DllImport("LIB")] static extern int sqlite3_step(IntPtr st);
  [DllImport("LIB")] static extern int sqlite3_column_count(IntPtr st);
  [DllImport("LIB")] static extern IntPtr sqlite3_column_text(IntPtr st, int i);
  [DllImport("LIB")] static extern int sqlite3_column_bytes(IntPtr st, int i);
  [DllImport("LIB")] static extern int sqlite3_finalize(IntPtr st);
  [DllImport("LIB")] static extern int sqlite3_close(IntPtr db);
  static byte[] Z(string s) { return Encoding.UTF8.GetBytes(s + "\0"); }
  public static List<string[]> Lee(string f, string q) {
    var r = new List<string[]>(); IntPtr db, st; if (sqlite3_open_v2(Z(f), out db, 1, IntPtr.Zero) != 0) return null;
    if (sqlite3_prepare_v2(db, Z(q), -1, out st, IntPtr.Zero) != 0) { sqlite3_close(db); return null; }
    int n = sqlite3_column_count(st);
    while (sqlite3_step(st) == 100) { var a = new string[n]; for (int i = 0; i < n; i++) { var p = sqlite3_column_text(st, i); int k = sqlite3_column_bytes(st, i); if (p == IntPtr.Zero) { a[i] = ""; continue; } var b = new byte[k]; Marshal.Copy(p, b, 0, k); a[i] = Encoding.UTF8.GetString(b); } r.Add(a); }
    sqlite3_finalize(st); sqlite3_close(db); return r; } }
'@.Replace('LIB', $lib))
function Hora($t) { try { [DateTime]::FromFileTimeUtc([long]$t * 10).ToLocalTime().ToString('dd-MM-yyyy HH:mm') } catch { '?' } }
T 'BUSCANDO TUS HERRAMIENTAS EN EDGE Y EN TUS DISCOS (solo miro, no cambio nada)' 'Cyan'
$base = Join-Path "$env:LOCALAPPDATA" 'Microsoft\Edge\User Data'; if ($prueba) { $base = Join-Path $prueba 'edge' }
$pal = 'lector', 'vibe', 'lote'; $lk = { param($c) ($pal | ForEach-Object { "lower($c) like '%$_%'" }) -join ' or ' }
$v = @(); $dl = @(); $np = 0
foreach ($p in (Get-ChildItem $base -Directory | Where-Object { Test-Path -LiteralPath (Join-Path $_.FullName 'History') })) {
  $tmp = Join-Path ([IO.Path]::GetTempPath()) "historial-copia-$PID.db"
  try { $a = New-Object IO.FileStream((Join-Path $p.FullName 'History'), [IO.FileMode]::Open, [IO.FileAccess]::Read, ([IO.FileShare]::ReadWrite -bor [IO.FileShare]::Delete)); $b = [IO.File]::Create($tmp); $a.CopyTo($b); $b.Close(); $a.Close() } catch { T "   No pude leer el perfil $($p.Name): cierra Edge y pega otra vez la linea." 'Red'; continue }
  $np++
  $x = [Hist]::Lee($tmp, "select url, title, last_visit_time, visit_count from urls where url like 'http://localhost%' or url like 'http://127.0.0.1%' or url like 'file:///%' or $(& $lk 'title') or $(& $lk 'url') order by last_visit_time desc")
  if ($null -eq $x) { T "   No pude leer el historial del perfil $($p.Name)." 'Red' } else { foreach ($i in $x) { $v += [pscustomobject]@{ u = (($i[0] -split '[?#]')[0]); t = $i[1]; h = [long]$i[2]; n = [int]$i[3]; p = $p.Name } } }
  $y = [Hist]::Lee($tmp, "select target_path, start_time from downloads where $(& $lk 'target_path') or lower(target_path) like '%herramient%' order by start_time desc"); if ($y) { foreach ($i in $y) { $dl += [pscustomobject]@{ f = $i[0]; h = [long]$i[1] } } }
  Remove-Item -LiteralPath $tmp -Force } # solo se borra la copia temporal que acabo de crear
T ''; T '1. HERRAMIENTAS QUE ABRISTE EN EDGE (localhost)' 'Yellow'
$g = @($v | Where-Object { $_.u -match '^http://(localhost|127\.0\.0\.1)' } | Group-Object { ($_.u -replace '^(http://[^/]+).*', '$1') + ' | ' + $_.t } | Sort-Object { ($_.Group | Measure-Object h -Maximum).Maximum } -Descending)
foreach ($i in ($g | Select-Object -First 40)) { $m = ($i.Group | Measure-Object h -Maximum).Maximum; T "   $(Hora $m)  $($i.Name)" 'Green' }; if (-not $g.Count) { T '   Ninguna.' }
T ''; T '2. ARCHIVOS DE TU PC ABIERTOS EN EDGE' 'Yellow'
$k = 0; foreach ($i in ($v | Where-Object { $_.u -match '^file:' -and $_.u -match '\.html?$' } | Group-Object u | ForEach-Object { $_.Group[0] } | Sort-Object h -Descending | Select-Object -First 40)) { $k++; $r = ([Uri]$i.u).LocalPath; if (Test-Path -LiteralPath $r) { T "   $(Hora $i.h)  EXISTE     $r" 'Green' } else { T "   $(Hora $i.h)  YA NO ESTA $r" 'Red' } }; if (-not $k) { T '   Ninguno.' }
T ''; T '3. PAGINAS CON LECTOR, VIBE O LOTE EN EL NOMBRE' 'Yellow'
$k = 0; foreach ($i in ($v | Where-Object { $_.u -match '^https?:' -and $_.u -notmatch '^http://(localhost|127\.0\.0\.1)' } | Select-Object -First 25)) { $k++; $u = $i.u; if ($u.Length -gt 90) { $u = $u.Substring(0, 90) + '...' }; T "   $(Hora $i.h)  $($i.t)  $u" }; if (-not $k) { T '   Ninguna.' }
T ''; T '4. DESCARGAS DE ESAS HERRAMIENTAS' 'Yellow'
foreach ($i in ($dl | Select-Object -First 30)) { if (Test-Path -LiteralPath $i.f) { T "   $(Hora $i.h)  EXISTE     $($i.f)" 'Green' } else { T "   $(Hora $i.h)  YA NO ESTA $($i.f)" 'Red' } }; if (-not $dl.Count) { T '   Ninguna.' }
T ''; T '5. CARPETAS EN TUS DISCOS CON ESOS NOMBRES' 'Yellow'
$c = @(); if ($prueba) { $c = @(Get-ChildItem $prueba -Recurse -Directory -Force | Where-Object { $_.Name -match 'lector|vibe|lote' } | ForEach-Object { $_.FullName }) } else { foreach ($d in 'G:', 'C:') { Write-Host "   mirando $d ..."; $c += @(cmd /c "dir /s /b /ad $d\*lector* $d\*vibe* $d\*lote* 2>nul") } }
$c = @($c | Where-Object { $_ -and $_ -notmatch '\\(node_modules|Windows|WindowsApps|Program Files|Program Files \(x86\)|ProgramData|\.git|site-packages|Microsoft)\\' } | Select-Object -Unique)
$k = 0; foreach ($i in $c) { if (@($c | Where-Object { $_ -ne $i -and $i.StartsWith($_ + [IO.Path]::DirectorySeparatorChar) }).Count) { continue }; if (++$k -gt 40) { break }
  $f = @(Get-ChildItem -LiteralPath $i -Recurse -Depth 2 -File -Force | Where-Object { $_.FullName -notmatch 'node_modules' }); $u = ($f | Sort-Object LastWriteTime -Descending | Select-Object -First 1).LastWriteTime
  if ($f.Count) { T ("   {0}   ({1} archivos, ultimo cambio {2:dd-MM-yyyy HH:mm})" -f $i, $f.Count, $u) 'Green' } else { T "   $i   (vacia)" 'Red' } }
if (-not $k) { T '   Ninguna.' 'Red' }
if (-not $np) { T ''; T 'No encontre ningun historial de Edge.' 'Red' }
if (-not $prueba) { try { Set-Clipboard ($sal -join "`r`n"); $cp = $true } catch { } }
Write-Host ''; Write-Host 'LISTO. No cambie nada.' -ForegroundColor Cyan; if ($cp) { Write-Host 'El resultado ya esta copiado: ve al chat y presiona Ctrl + V.' -ForegroundColor Cyan }
