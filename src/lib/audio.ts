import { Howl, Howler } from "howler"
import type { NombreAudio } from "@/data/audio"

/**
 * Solo se cargan los mp3 que existían en public/audio al compilar, así que un
 * archivo que falta nunca produce un error: simplemente no suena.
 */
let existentes = new Set<string>()
const sonidos = new Map<string, Howl>()

const VOLUMEN_MUSICA = 0.5
const ATENUADA = 0.2

let vozActual: {
  nombre: NombreAudio
  howl: Howl
  terminar: () => void
} | null = null
let musicaActiva = false
let lecturaEnVivo = false
let cantoEnVivo = false
let cancion: { howl: Howl; terminar: () => void } | null = null

export function registrarAudios(nombres: string[]) {
  existentes = new Set(nombres)
}

export const hayAudio = (nombre: NombreAudio) => existentes.has(nombre)

function sonido(nombre: NombreAudio): Howl | null {
  if (!existentes.has(nombre)) return null
  let howl = sonidos.get(nombre)
  if (!howl) {
    howl = new Howl({
      src: [`${import.meta.env.BASE_URL}audio/${nombre}.mp3`],
      loop: nombre === "musica-fondo",
      // Varios minutos decodificados de una vez pesan cientos de MB en memoria:
      // la música se reproduce por partes desde el archivo.
      html5: nombre === "musica-fondo",
      volume: nombre === "musica-fondo" ? 0 : 1,
      onloaderror: () => existentes.delete(nombre),
    })
    sonidos.set(nombre, howl)
  }
  return howl
}

/** Se llama con el primer clic: antes de un gesto no se crea ningún audio. */
export function precargarAudios() {
  for (const nombre of existentes) sonido(nombre as NombreAudio)
}

function ajustarMusica(ms = 700) {
  const musica = sonidos.get("musica-fondo")
  if (!musica || !musicaActiva) return
  const meta =
    cantoEnVivo || cancion
      ? 0
      : VOLUMEN_MUSICA * (vozActual || lecturaEnVivo ? ATENUADA : 1)
  musica.fade(musica.volume(), meta, ms)
}

export function empezarMusica() {
  const musica = sonido("musica-fondo")
  if (!musica || musicaActiva) return
  musicaActiva = true
  musica.play()
  ajustarMusica(1600)
}

/**
 * Mientras alguien lee en la sala, la música queda de fondo; mientras todos
 * cantan el villancico, se calla para no chocar con el canto.
 */
export function atenuarPorLectura(activa: boolean, canto = false) {
  lecturaEnVivo = activa
  cantoEnVivo = canto
  ajustarMusica()
}

/** Con `nombre`, solo calla esa voz: la escena siguiente ya pudo empezar otra. */
export function callarVoz(nombre?: NombreAudio) {
  const voz = vozActual
  if (!voz || (nombre && voz.nombre !== nombre)) return
  voz.terminar()
  voz.howl.stop()
}

/** Suena una voz. Devuelve `false` de inmediato si el archivo no existe. */
export function hablar(nombre: NombreAudio): Promise<boolean> {
  callarVoz()
  const howl = sonido(nombre)
  if (!howl) return Promise.resolve(false)

  return new Promise((resolver) => {
    const terminar = () => {
      if (vozActual?.terminar !== terminar) return
      vozActual = null
      howl.off("end", terminar)
      howl.off("playerror", terminar)
      howl.off("loaderror", terminar)
      ajustarMusica()
      resolver(true)
    }
    vozActual = { nombre, howl, terminar }
    howl.on("end", terminar)
    howl.on("playerror", terminar)
    howl.on("loaderror", terminar)
    howl.play()
    ajustarMusica(300)
  })
}

/**
 * Una canción que la sala canta encima (el coro de los gozos). Calla la voz y
 * la música mientras suena; `alTerminar` avisa cuando acaba o se detiene.
 */
export function cantar(nombre: NombreAudio, alTerminar: () => void): boolean {
  callarCancion()
  const howl = sonido(nombre)
  if (!howl) return false
  callarVoz()
  const terminar = () => {
    if (cancion?.terminar !== terminar) return
    cancion = null
    howl.off("end", terminar)
    howl.off("playerror", terminar)
    ajustarMusica()
    alTerminar()
  }
  cancion = { howl, terminar }
  howl.on("end", terminar)
  howl.on("playerror", terminar)
  howl.play()
  ajustarMusica(300)
  return true
}

export function callarCancion() {
  const actual = cancion
  if (!actual) return
  actual.terminar()
  actual.howl.stop()
}

export const esperar = (ms: number) =>
  new Promise<void>((listo) => setTimeout(listo, ms))

/** Habla y espera a que termine; si no hay archivo, espera `ms`. */
export async function hablarOEsperar(nombre: NombreAudio, ms: number) {
  const sono = await hablar(nombre)
  if (!sono) await esperar(ms)
}

export function efecto(nombre: NombreAudio, volumen = 1) {
  const howl = sonido(nombre)
  if (!howl) return
  howl.volume(volumen)
  howl.play()
}

export function detenerEfecto(nombre: NombreAudio) {
  sonidos.get(nombre)?.stop()
}

export function silenciar(si: boolean) {
  // Howler.mute crea el contexto de audio: antes del primer gesto no se toca.
  if (sonidos.size === 0 && !si) return
  Howler.mute(si)
}
