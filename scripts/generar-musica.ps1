# Genera las piezas de musica de fondo con ElevenLabs Music (modelo music_v2_5) a partir
# de scripts/musica.json y las deja en audio-crudo/musica. Pide la API key al empezar;
# no la guarda ni la muestra. Despues se unen con:  node scripts/unir-musica.mjs
#
#   powershell -ExecutionPolicy Bypass -File .\scripts\generar-musica.ps1
#   ... -Solo pieza-2            regenera solo esa pieza (sale distinta cada vez)
#   ... -Prueba                  muestra lo que enviaria, sin llamar a la API
#
# La API de musica es solo para planes pagos. Este archivo va en ASCII a proposito.

param(
  [string[]]$Solo,
  [switch]$Prueba
)

$ErrorActionPreference = 'Stop'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$modelo = 'music_v2_5'
$url = 'https://api.elevenlabs.io/v1/music?output_format=mp3_44100_128'

$raiz = Split-Path -Parent $PSScriptRoot
$destino = Join-Path $raiz 'audio-crudo\musica'
# En PowerShell 5.1, ConvertFrom-Json entrega la lista como un solo objeto: ForEach la desenvuelve.
$piezas = @(Get-Content -Raw -Encoding UTF8 (Join-Path $PSScriptRoot 'musica.json') | ConvertFrom-Json | ForEach-Object { $_ })

if ($Solo) {
  $Solo = @($Solo | ForEach-Object { $_ -split ',' } | ForEach-Object { $_.Trim() } | Where-Object { $_ })
  $desconocidas = @($Solo | Where-Object { $piezas.archivo -notcontains $_ })
  if ($desconocidas.Count) {
    throw "No estan en musica.json: $($desconocidas -join ', '). Validas: $($piezas.archivo -join ', ')"
  }
  $piezas = @($piezas | Where-Object { $Solo -contains $_.archivo })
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
Write-Host "Modelo $modelo -> $destino"
Write-Host 'Cada pieza puede tardar uno o dos minutos.'
Write-Host ''

$hechas = 0
$fallos = 0
foreach ($p in $piezas) {
  $cuerpo = [ordered]@{
    prompt             = $p.prompt
    model_id           = $modelo
    music_length_ms    = [int]$p.segundos * 1000
    force_instrumental = $true
  } | ConvertTo-Json -Compress

  $archivo = Join-Path $destino ($p.archivo + '.mp3')

  if ($Prueba) {
    Write-Host ('{0,-8} {1} s  {2}' -f $p.archivo, $p.segundos, $p.prompt)
    continue
  }

  Write-Host -NoNewline ('{0,-8} ' -f $p.archivo)
  $parcial = "$archivo.parcial"
  try {
    Invoke-RestMethod -Method Post -Uri $url -TimeoutSec 600 `
      -Headers @{ 'xi-api-key' = $clave; 'Accept' = 'audio/mpeg' } `
      -ContentType 'application/json; charset=utf-8' `
      -Body ([Text.Encoding]::UTF8.GetBytes($cuerpo)) `
      -OutFile $parcial
    Move-Item -Force $parcial $archivo
    $kb = [math]::Round((Get-Item $archivo).Length / 1KB)
    Write-Host "lista ($kb KB)" -ForegroundColor Green
    $hechas++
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
  Write-Host "$hechas generadas, $fallos con error."
  if ($hechas) { Write-Host 'Siguiente paso: node scripts/unir-musica.mjs' }
}
