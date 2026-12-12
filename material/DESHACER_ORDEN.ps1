# Devuelve cada archivo a su lugar anterior. No borra ni sobrescribe nada.
$raiz = Split-Path $PSScriptRoot
$n = 0; $no = 0
Import-Csv -LiteralPath "$PSScriptRoot\REGISTRO_DE_MOVIMIENTOS.csv" -Delimiter ';' -Encoding UTF8 | ForEach-Object {
  $ahora = Join-Path $raiz $_.ahora; $antes = Join-Path $raiz $_.antes
  if ((Test-Path -LiteralPath $ahora) -and -not (Test-Path -LiteralPath $antes)) {
    [IO.Directory]::CreateDirectory((Split-Path $antes)) | Out-Null
    [IO.File]::Move($ahora, $antes); $n++
  } else { $no++ }
}
Write-Output "Devueltos: $n   No se tocaron: $no"