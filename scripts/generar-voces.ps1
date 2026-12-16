# Genera los mp3 de voz con ElevenLabs (modelo eleven_v4) a partir de scripts/voces.json
# y los deja en public/audio. Pide la API key al empezar; no la guarda ni la muestra.
#
#   powershell -ExecutionPolicy Bypass -File .\scripts\generar-voces.ps1
#   ... -Solo intro,elegido      regenera solo esos archivos
#   ... -Semilla 7               otra toma distinta de los mismos textos
#   ... -Prueba                  muestra lo que enviaria, sin llamar a la API
#
# Este archivo va en ASCII a proposito: los textos con tildes viven en voces.json (UTF-8).

param(
  [string[]]$Solo,
  [int]$Semilla = 20261218,
  [switch]$Prueba
)

$ErrorActionPreference = 'Stop'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$voz = 'JcWDFG8DiES2OzGhZJUJ'
$modelo = 'eleven_v4'
$url = "https://api.elevenlabs.io/v1/text-to-speech/${voz}?output_format=mp3_44100_128"

$raiz = Split-Path -Parent $PSScriptRoot
$destino = Join-Path $raiz 'public\audio'
# En PowerShell 5.1, ConvertFrom-Json entrega la lista como un solo objeto: ForEach la desenvuelve.
$libretos = @(Get-Content -Raw -Encoding UTF8 (Join-Path $PSScriptRoot 'voces.json') | ConvertFrom-Json | ForEach-Object { $_ })

if ($Solo) {
  $Solo = @($Solo | ForEach-Object { $_ -split ',' } | ForEach-Object { $_.Trim() } | Where-Object { $_ })
  $desconocidos = @($Solo | Where-Object { $libretos.archivo -notcontains $_ })
  if ($desconocidos.Count) {
    throw "No estan en voces.json: $($desconocidos -join ', '). Validos: $($libretos.archivo -join ', ')"
  }
  $libretos = @($libretos | Where-Object { $Solo -contains $_.archivo })
}

if (-not (Test-Path $destino)) { New-Item -ItemType Directory -Path $destino | Out-Null }

$clave = $null
if (-not $Prueba) {
  $segura = Read-Host 'API key de ElevenLabs (no se muestra ni se guarda)' -AsSecureString
  $bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($segura)
  try { $clave = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr) }
  finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr) }
  if ([string]::IsNullOrWhiteSpace($clave)) { throw 'No se escribio ninguna API key.' }
  $clave = $clave.Trim()
}

Write-Host ''
Write-Host "Voz $voz, modelo $modelo, semilla $Semilla -> $destino"
Write-Host ''

$hechos = 0
$fallos = 0
foreach ($l in $libretos) {
  $cuerpo = [ordered]@{
    text           = $l.texto
    model_id       = $modelo
    language_code  = 'es'
    seed           = $Semilla
    voice_settings = [ordered]@{ stability = 0.5; similarity_boost = 0.75 }
  } | ConvertTo-Json -Depth 3 -Compress

  $archivo = Join-Path $destino ($l.archivo + '.mp3')

  if ($Prueba) {
    Write-Host ('{0,-18} {1}' -f $l.archivo, $l.texto)
    continue
  }

  Write-Host -NoNewline ('{0,-18} ' -f $l.archivo)
  $parcial = "$archivo.parcial"
  try {
    Invoke-RestMethod -Method Post -Uri $url `
      -Headers @{ 'xi-api-key' = $clave; 'Accept' = 'audio/mpeg' } `
      -ContentType 'application/json; charset=utf-8' `
      -Body ([Text.Encoding]::UTF8.GetBytes($cuerpo)) `
      -OutFile $parcial
    Move-Item -Force $parcial $archivo
    $kb = [math]::Round((Get-Item $archivo).Length / 1KB)
    Write-Host "listo ($kb KB)" -ForegroundColor Green
    $hechos++
  }
  catch {
    Remove-Item $parcial -ErrorAction SilentlyContinue
    $codigo = $null
    if ($_.Exception.Response) { $codigo = [int]$_.Exception.Response.StatusCode }
    $detalle = if ($_.ErrorDetails -and $_.ErrorDetails.Message) { $_.ErrorDetails.Message } else { $_.Exception.Message }
    Write-Host "fallo ($codigo): $detalle" -ForegroundColor Red
    $fallos++
    if ($codigo -eq 401) { Write-Host 'La API key no sirve; se detiene aqui.' -ForegroundColor Red; break }
  }
}

$clave = $null
[GC]::Collect()

if (-not $Prueba) {
  Write-Host ''
  Write-Host "$hechos generados, $fallos con error."
  if ($hechos) { Write-Host 'Para escucharlos en la app hay que volver a construir: npm run build' }
}
