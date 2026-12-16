// Une las piezas de audio-crudo/musica (pieza-1.mp3, pieza-2.mp3, …) en una sola
// pista de fondo: fundido cruzado entre piezas, entrada y salida suaves para que
// el bucle no dé un salto, y volumen a -16 LUFS. Deja public/audio/musica-fondo.mp3.
//
//   node scripts/unir-musica.mjs
//
// Si ffmpeg no está en el PATH, se indica con la variable FFMPEG (ffprobe se busca
// en la misma carpeta).

import { spawnSync } from "node:child_process"
import { readdirSync, rmSync } from "node:fs"
import { basename, dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const ffmpeg = process.env.FFMPEG || "ffmpeg"
const ffprobe = process.env.FFMPEG
  ? join(dirname(ffmpeg), basename(ffmpeg).replace("ffmpeg", "ffprobe"))
  : "ffprobe"
const raiz = join(dirname(fileURLToPath(import.meta.url)), "..")
const carpeta = join(raiz, "audio-crudo", "musica")
const salida = join(raiz, "public", "audio", "musica-fondo.mp3")
const CRUCE = 5 // segundos de fundido entre piezas
const BORDE = 4 // segundos de entrada y de salida
const META = "I=-16:TP=-1.5:LRA=11"

const correr = (programa, args) => {
  const r = spawnSync(programa, args, { encoding: "utf8", maxBuffer: 1 << 26 })
  if (r.error) throw new Error(`No se pudo ejecutar ${programa}: ${r.error.message}`)
  return r
}

const piezas = readdirSync(carpeta)
  .filter((f) => /^pieza-\d+\.mp3$/.test(f))
  .sort((a, b) => parseInt(a.slice(6)) - parseInt(b.slice(6)))
  .map((f) => join(carpeta, f))
if (!piezas.length) {
  console.error(`No hay piezas en ${carpeta}. Primero: generar-musica.ps1`)
  process.exit(1)
}

const duraciones = piezas.map((p) =>
  parseFloat(
    correr(ffprobe, ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p]).stdout
  )
)
const total = duraciones.reduce((a, b) => a + b, 0) - CRUCE * (piezas.length - 1)

// [0][1]acrossfade[c1];[c1][2]acrossfade[c2];… y luego entrada y salida suaves.
let cadena = ""
let anterior = "[0:a]"
for (let i = 1; i < piezas.length; i++) {
  cadena += `${anterior}[${i}:a]acrossfade=d=${CRUCE}:c1=tri:c2=tri[c${i}];`
  anterior = `[c${i}]`
}
cadena += `${anterior}afade=t=in:d=${BORDE},afade=t=out:st=${(total - BORDE).toFixed(2)}:d=${BORDE}[unida]`
const entradas = piezas.flatMap((p) => ["-i", p])

// Paso 1: unir en un wav intermedio, sin pérdida.
const intermedio = join(carpeta, "unida.wav")
let r = correr(ffmpeg, ["-hide_banner", "-loglevel", "error", "-y", ...entradas,
  "-filter_complex", cadena, "-map", "[unida]", "-ar", "44100", "-ac", "2", intermedio])
if (r.status !== 0) {
  console.error(r.stderr)
  process.exit(1)
}

// Paso 2: medir el volumen.
r = correr(ffmpeg, ["-hide_banner", "-nostats", "-i", intermedio,
  "-af", `loudnorm=${META}:print_format=json`, "-f", "null", "-"])
const m = JSON.parse(r.stderr.match(/\{[\s\S]*?\}/)[0])

// Paso 3: nivelar y codificar.
r = correr(ffmpeg, ["-hide_banner", "-loglevel", "error", "-y", "-i", intermedio,
  "-af",
  `loudnorm=${META}:measured_I=${m.input_i}:measured_TP=${m.input_tp}` +
    `:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}` +
    `:offset=${m.target_offset}:linear=true,aresample=44100`,
  "-ac", "2", "-c:a", "libmp3lame", "-b:a", "128k", salida])
rmSync(intermedio, { force: true })
if (r.status !== 0) {
  console.error(r.stderr)
  process.exit(1)
}

const min = Math.floor(total / 60)
const seg = Math.round(total % 60).toString().padStart(2, "0")
console.log(`${piezas.length} piezas → musica-fondo.mp3 (${min}:${seg}, ${m.input_i} → -16 LUFS)`)
console.log("Para oírla en la app hay que volver a construir: npm run build")
