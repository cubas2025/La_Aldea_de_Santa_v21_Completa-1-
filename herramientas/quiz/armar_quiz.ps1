# Arma quiz-data.js a partir del banco original (base-original.js) y de las preguntas nuevas (nuevas\*.json).
#  - Quita las plantillas repetitivas (comparaciones de animales, frutas, instrumentos, países, «qué animal pesa más»…).
#  - Deja solo una parte de las cuentas que se repiten con otros números.
#  - Agrega las preguntas nuevas y descarta las que tengan el mismo texto.
# Uso (desde la carpeta de la página):  powershell -ExecutionPolicy Bypass -File herramientas\quiz\armar_quiz.ps1
# Formato de cada pregunta nueva: ["categoria","pregunta","respuesta correcta","incorrecta 1","incorrecta 2","explicación"]
$ErrorActionPreference = 'Stop'
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$root = Resolve-Path (Join-Path $here '..\..')
$utf8 = New-Object Text.UTF8Encoding $false

function Read-Bank($file) {
  $raw = [IO.File]::ReadAllText($file, [Text.Encoding]::UTF8)
  $i = $raw.IndexOf('['); $j = $raw.LastIndexOf(']')
  return $raw.Substring($i, $j - $i + 1) | ConvertFrom-Json
}
function Get-Norm($s) { return (($s.ToLowerInvariant() -replace '[^\p{L}\p{N}]+', ' ').Trim()) }
function Get-Num($id) { $d = ($id -replace '\D', ''); if ($d) { return [int64]$d } else { return 0 } }

$base = Read-Bank (Join-Path $here 'base-original.js')

# correcciones.json: { "id": ["incorrecta 1","incorrecta 2"] } reemplaza opciones incorrectas absurdas del banco original
$fixFile = Join-Path $here 'correcciones.json'
if (Test-Path $fixFile) {
  $fix = [IO.File]::ReadAllText($fixFile, [Text.Encoding]::UTF8) | ConvertFrom-Json
  $fixed = 0
  foreach ($q in $base) { $w = $fix.($q.id); if ($w) { $q.wrong = @($w); $fixed++ } }
  Write-Host "Opciones corregidas: $fixed"
}

# Plantillas que se quitan del todo
$drop = @(
  '^¿Qué animal pesa (más|menos)', '^Según lo que come', '^¿Qué tipo de animal es',
  '^¿A qué familia de instrumentos pertenece', '^¿Qué grupo animal incluye'
)
# «Entre X, Y y Z, ¿cuál NO…?»: se quitan todas salvo 1 de cada 8 de geografía
# Plantillas de cuentas y datos repetidos: se queda 1 de cada 3 (o 1 de cada 4)
$keepSome = @(
  @{ p = '^Hay \d+ cajas'; n = 3 }, @{ p = '^Compras \d+ adornos'; n = 3 }, @{ p = '^En el establo hay'; n = 3 },
  @{ p = '^Un rectángulo mide'; n = 3 }, @{ p = '^¿Cuál es el área'; n = 3 }, @{ p = '^¿Cuál es el (doble|triple)'; n = 4 },
  @{ p = '^¿Cuánto es la mitad'; n = 4 }, @{ p = '^¿Cómo se escribe \d+ en números romanos'; n = 4 },
  @{ p = 'en números romanos\?$'; n = 4 }, @{ p = '^¿Qué número sigue en'; n = 3 }, @{ p = '^¿Cuánto es el \d+'; n = 3 },
  @{ p = '^¿Cómo se llama a una persona nacida en'; n = 4 }, @{ p = '^¿De qué país es capital'; n = 3 },
  @{ p = '^¿Cuál es la capital'; n = 2 }, @{ p = '^¿En qué continente está'; n = 3 }, @{ p = '^En el mapa político'; n = 3 },
  @{ p = '^Si son las \d+'; n = 3 }, @{ p = '^¿Cuántas horas hay en'; n = 3 }
)

$kept = New-Object System.Collections.Generic.List[object]
$seen = New-Object 'System.Collections.Generic.HashSet[string]'
$removed = 0
$sigCount = @{}
foreach ($q in $base) {
  $t = $q.question; $n = Get-Num $q.id; $out = $false
  foreach ($p in $drop) { if ($t -match $p) { $out = $true; break } }
  if (-not $out -and $t -match '^Entre .+, ¿cuál NO') { $out = -not ($q.category -eq 'geografia' -and ($n % 8) -eq 0) }
  if (-not $out) { foreach ($k in $keepSome) { if ($t -match $k.p) { $out = ($n % $k.n) -ne 0; break } } }
  if (-not $out) {
    # Ninguna plantilla (mismas primeras palabras, otros números) se repite más de 18 veces en todo el banco
    $sig = (($t -replace '\d+', 'N') -split '\s+' | Select-Object -First 4) -join ' '
    $sigCount[$sig] = 1 + [int]$sigCount[$sig]
    $cap = 18; if ($q.category -eq 'matematico') { $cap = 7 }
    if ($sigCount[$sig] -gt $cap) { $out = $true }
  }
  if ($out) { $removed++; continue }
  if ($seen.Add((Get-Norm $t))) { $kept.Add($q) }
}

$added = 0; $dups = 0; $c = 0
foreach ($f in Get-ChildItem (Join-Path $here 'nuevas') -Filter *.json | Sort-Object Name) {
  $rows = [IO.File]::ReadAllText($f.FullName, [Text.Encoding]::UTF8) | ConvertFrom-Json
  foreach ($r in $rows) {
    if ($r.Count -lt 6) { throw "Fila incompleta en $($f.Name): $($r -join ' | ')" }
    if ($r[2] -eq $r[3] -or $r[2] -eq $r[4] -or $r[3] -eq $r[4]) { throw "Opciones repetidas en $($f.Name): $($r[1])" }
    if (-not $seen.Add((Get-Norm $r[1]))) { $dups++; continue }
    $c++
    # Nivel para el quiz de la página principal (1 fácil · 2 medio · 3 difícil), según el tema
    $lvl = 2; if ($r[0] -in 'peliculas','entretenimiento','curiosidades') { $lvl = 1 } elseif ($r[0] -in 'historia','literatura','efemerides') { $lvl = 3 }
    $kept.Add([pscustomobject][ordered]@{ category = $r[0]; question = $r[1]; answer = $r[2]; wrong = @($r[3], $r[4]); explanation = $r[5]; level = $lvl; id = ('n2-{0:d5}' -f $c) })
    $added++
  }
}

# Preguntas que preguntan LO MISMO con otras palabras (misma respuesta y casi las mismas palabras clave):
# se deja solo la primera, para que en el en vivo no parezca que se repiten.
$stop = @('que','de','la','el','en','los','las','un','una','es','se','del','al','por','con','para','cual','como','quien','cuantos','cuantas','cuanto','donde','fue','son','su','sus','lo','le','mas','muy','esta','este','tiene','hay','llama','nombre','recibe','palabra','estos','estas','esto')
function Get-Toks($s) {
  $n = ($s.ToLowerInvariant().Normalize([Text.NormalizationForm]::FormD) -replace '\p{Mn}', '' -replace '[^a-z ]', ' ')
  return @($n -split '\s+' | Where-Object { $_.Length -gt 2 -and $stop -notcontains $_ } | Select-Object -Unique)
}
$byAns = @{}; $final = New-Object System.Collections.Generic.List[object]; $similar = 0
foreach ($q in $kept) {
  $k = ($q.answer.ToLowerInvariant() -replace '[^\p{L}\p{N}]', ''); $t = Get-Toks $q.question; $dup = $false
  if (-not $byAns.ContainsKey($k)) { $byAns[$k] = New-Object System.Collections.Generic.List[object] }
  if ($t.Count -gt 0) {
    foreach ($o in $byAns[$k]) { $inter = @($t | Where-Object { $o -contains $_ }).Count; if ($inter / [math]::Min($t.Count, $o.Count) -ge 0.6) { $dup = $true; break } }
  }
  if ($dup) { $similar++; continue }
  if ($t.Count -gt 0) { $byAns[$k].Add($t) }
  $final.Add($q)
}
$kept = $final

$json = $kept | ConvertTo-Json -Compress -Depth 4
[IO.File]::WriteAllText((Join-Path $root 'quiz-data.js'), "window.SANTA_QUIZ = $json;", $utf8)
"Banco original: $($base.Count) · quitadas: $removed · nuevas: $added · repetidas descartadas: $dups · parecidas descartadas: $similar · TOTAL: $($kept.Count)"
$kept | Group-Object category | Sort-Object Count -Descending | ForEach-Object { "  {0,-14} {1}" -f $_.Name, $_.Count }
