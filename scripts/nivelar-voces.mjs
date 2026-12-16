// Deja las voces de public/audio a -16 LUFS (pico -1.5 dBTP), en dos pasadas de
// loudnorm para no deformarlas. Antes de tocar un archivo guarda el original en
// audio-crudo/voces/ (si ya hay uno guardado, no lo pisa).
//
//   node scripts/nivelar-voces.mjs              todas las de scripts/voces.json
//   node scripts/nivelar-voces.mjs intro elegido
//
// Úsalo después de cada `generar-voces.ps1`. Si ffmpeg no está en el PATH, se
// indica con la variable FFMPEG.

import { spawnSync } from "node:child_process"
import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const ffmpeg = process.env.FFMPEG || "ffmpeg"
const raiz = join(dirname(fileURLToPath(import.meta.url)), "..")
const audio = join(raiz, "public", "audio")
const respaldo = join(raiz, "audio-crudo", "voces")
const META = "I=-16:TP=-1.5:LRA=11"

const todas = JSON.parse(readFileSync(join(raiz, "scripts", "voces.json"), "utf8")).map((v) => v.archivo)
const nombres = process.argv.length > 2 ? process.argv.slice(2) : todas
mkdirSync(respaldo, { recursive: true })

const correr = (args) => spawnSync(ffmpeg, ["-hide_banner", "-nostats", ...args], { encoding: "utf8" })
let fallos = 0

for (const nombre of nombres) {
  const archivo = join(audio, `${nombre}.mp3`)
  if (!existsSync(archivo)) {
    console.error(`${nombre}: no está en public/audio`)
    fallos++
    continue
  }
  const original = join(respaldo, `${nombre}.mp3`)
  if (!existsSync(original)) copyFileSync(archivo, original)

  // Primera pasada: medir el original.
  const medida = correr(["-i", original, "-af", `loudnorm=${META}:print_format=json`, "-f", "null", "-"])
  const json = medida.stderr.match(/\{[\s\S]*?\}/)
  if (!json) {
    console.error(`${nombre}: no se pudo medir\n${medida.stderr}`)
    fallos++
    continue
  }
  const m = JSON.parse(json[0])

  // Segunda pasada: aplicar con lo medido, siempre a partir del original.
  const temporal = join(audio, `${nombre}.nivelando.mp3`)
  const filtro =
    `loudnorm=${META}:measured_I=${m.input_i}:measured_TP=${m.input_tp}` +
    `:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}` +
    `:offset=${m.target_offset}:linear=true,aresample=44100`
  const r = correr(["-loglevel", "error", "-y", "-i", original, "-af", filtro,
    "-ac", "1", "-c:a", "libmp3lame", "-b:a", "128k", temporal])
  if (r.status !== 0) {
    console.error(`${nombre}: falló\n${r.stderr}`)
    fallos++
    continue
  }
  renameSync(temporal, archivo)
  console.log(`${nombre.padEnd(18)} ${m.input_i} → -16 LUFS`)
}

process.exit(fallos ? 1 : 0)
