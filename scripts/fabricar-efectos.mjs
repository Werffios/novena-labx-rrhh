// Fabrica 5 efectos de public/audio con ffmpeg, sin descargar nada: cada sonido
// sale de una fórmula (clics y campanas). El redoble y los aplausos no se
// fabrican: sintéticos no sonaban bien y van grabados.
//
//   node scripts/fabricar-efectos.mjs            todos
//   node scripts/fabricar-efectos.mjs tic reloj  solo esos
//
// Si ffmpeg no está en el PATH, se puede indicar con la variable FFMPEG.
// Si después se consigue una grabación mejor (Pixabay, por ejemplo), basta con
// reemplazar el mp3: la app no distingue de dónde salió.

import { spawnSync } from "node:child_process"
import { mkdirSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const ffmpeg = process.env.FFMPEG || "ffmpeg"
const destino = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "audio")

/** Ruido blanco entre -1 y 1. */
const ruido = "(random(0)*2-1)"

/** Una nota de marimba: fundamental y el parcial a 4x, con caída exponencial. */
const marimba = (f, desde, caida, volumen) =>
  `if(gte(t,${desde}),${volumen}*(sin(2*PI*${f}*(t-${desde}))+0.25*sin(2*PI*${f * 4}*(t-${desde})))*exp(-(t-${desde})*${caida}),0)`

/** Una campanita: parciales inarmónicos de campana de mano. */
const campana = (f, desde, volumen) =>
  `if(gte(t,${desde}),${volumen}*(sin(2*PI*${f}*(t-${desde}))*exp(-(t-${desde})*3)+0.5*sin(2*PI*${f * 2.76}*(t-${desde}))*exp(-(t-${desde})*6)+0.25*sin(2*PI*${f * 5.4}*(t-${desde}))*exp(-(t-${desde})*11)),0)`

const EFECTOS = {
  // Clic seco de madera: suena cada vez que un segmento pasa por la manito.
  tic: {
    duracion: 0.07,
    formula: `(0.55*sin(2*PI*1250*t)+0.35*sin(2*PI*2900*t)+0.25*${ruido})*exp(-t*95)`,
    filtros: "highpass=f=500",
  },
  // Tic de reloj de cuerda: más agudo y metálico que el de la ruleta.
  reloj: {
    duracion: 0.12,
    formula: `(0.5*${ruido}+0.5*sin(2*PI*3400*t)+0.3*sin(2*PI*5100*t))*exp(-t*140)+if(gte(t,0.045),0.35*sin(2*PI*1900*(t-0.045))*exp(-(t-0.045)*120),0)`,
    filtros: "highpass=f=900",
  },
  // Dos notas que suben: la respuesta es correcta.
  acierto: {
    duracion: 1,
    formula: `${marimba(880, 0, 6, 0.5)}+${marimba(1318.5, 0.12, 5, 0.5)}`,
    filtros: "aecho=0.8:0.5:40:0.2",
  },
  // Dos notas que bajan, suaves: se acabó el tiempo.
  error: {
    duracion: 1.1,
    formula: `${marimba(523.25, 0, 5, 0.5)}+${marimba(392, 0.18, 4, 0.5)}`,
    filtros: "lowpass=f=3000,aecho=0.8:0.5:40:0.2",
  },
  // Cuatro campanitas en arpegio, como las de un pesebre.
  campanitas: {
    duracion: 2.2,
    formula: [
      campana(1568, 0, 0.3),
      campana(1976, 0.11, 0.27),
      campana(2349.3, 0.22, 0.25),
      campana(3136, 0.33, 0.22),
    ].join("+"),
    filtros: "aecho=0.8:0.6:60|110:0.25|0.15",
  },
}

mkdirSync(destino, { recursive: true })
const pedidos = process.argv.slice(2)
const nombres = pedidos.length ? pedidos : Object.keys(EFECTOS)
let fallos = 0

for (const nombre of nombres) {
  const efecto = EFECTOS[nombre]
  if (!efecto) {
    console.error(`No existe el efecto «${nombre}». Hay: ${Object.keys(EFECTOS).join(", ")}`)
    fallos++
    continue
  }
  const salida = join(destino, `${nombre}.mp3`)
  const fuente = `aevalsrc=exprs='${efecto.formula}':s=44100:d=${efecto.duracion}`
  // Pico a -1 dBFS para que todos queden parejos; el volumen fino lo pone la app.
  const filtros = `${efecto.filtros},alimiter=limit=0.89:level=false,loudnorm=I=-16:TP=-1:LRA=11:linear=true,aresample=44100`
  const r = spawnSync(
    ffmpeg,
    ["-hide_banner", "-loglevel", "error", "-y", "-f", "lavfi", "-i", fuente,
      "-af", filtros, "-ac", "1", "-c:a", "libmp3lame", "-b:a", "128k", salida],
    { encoding: "utf8" }
  )
  if (r.error || r.status !== 0) {
    console.error(`${nombre}: falló\n${r.error?.message ?? r.stderr}`)
    fallos++
  } else console.log(`${nombre.padEnd(12)} listo`)
}

process.exit(fallos ? 1 : 0)
