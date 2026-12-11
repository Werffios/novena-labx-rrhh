import { create } from "zustand"
import { createJSONStorage, persist } from "zustand/middleware"
import {
  claveNombre,
  disponibles,
  limpiarNombre,
  nombreCorto,
} from "@/lib/nombres"

export const ESCENAS = [
  "portada",
  "intro",
  "inscripcion",
  "lectores",
  "novena",
  "menu",
  "aguinaldos",
  "villancicos",
  "trivia",
  "marcador",
  "cierre",
] as const
export type Escena = (typeof ESCENAS)[number]

export interface Boleta {
  personas: [string, string]
  aguinaldo: string
}

interface Datos {
  escena: Escena
  /** Parte de la novena que está en pantalla. */
  parte: number
  nombres: string[]
  /** Quienes ya salieron en la vuelta actual de la ruleta de lectores. */
  usados: string[]
  /** id de la parte → quien lee. */
  asignaciones: Record<string, string>
  boletas: Boleta[]
  /** id del acertijo o la pregunta → quien se llevó el punto. El marcador sale de aquí. */
  puntos: Record<string, string>
  villancico: number
  pregunta: number
  silencio: boolean
}

interface Acciones {
  /** Hacia dónde pasa la página: 1 adelante, -1 atrás. */
  direccion: 1 | -1
  irA: (escena: Escena) => void
  irAParte: (parte: number, direccion: 1 | -1) => void
  avanzar: () => void
  retroceder: () => void
  inscribir: (crudos: string[]) => { nuevos: string[]; repetidos: string[] }
  quitar: (nombre: string) => void
  asignar: (parte: string, nombre: string) => void
  liberar: (parte: string) => void
  guardarBoleta: (boleta: Boleta) => void
  darPunto: (id: string, nombre: string) => void
  irAVillancico: (indice: number) => void
  irAPregunta: (indice: number) => void
  alternarSilencio: () => void
  reiniciar: () => void
}

const INICIAL: Datos = {
  escena: "portada",
  parte: 0,
  nombres: [],
  usados: [],
  asignaciones: {},
  boletas: [],
  puntos: {},
  villancico: 0,
  pregunta: 0,
  silencio: false,
}

const esObjeto = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v)
const textos = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x) => typeof x === "string") : []
const indice = (v: unknown): number =>
  typeof v === "number" && Number.isInteger(v) && v >= 0 ? v : 0

/** Lo guardado puede venir dañado: se rescata lo que sirva. */
function sanear(g: unknown): Datos {
  if (!esObjeto(g)) return INICIAL
  return {
    escena: ESCENAS.find((e) => e === g.escena) ?? "portada",
    parte: indice(g.parte),
    nombres: textos(g.nombres),
    usados: textos(g.usados),
    asignaciones: esObjeto(g.asignaciones)
      ? Object.fromEntries(
          Object.entries(g.asignaciones).filter(
            (par): par is [string, string] => typeof par[1] === "string"
          )
        )
      : {},
    boletas: Array.isArray(g.boletas)
      ? (g.boletas as unknown[]).filter((b): b is Boleta =>
          esObjeto(b)
            ? textos(b.personas).length === 2 && typeof b.aguinaldo === "string"
            : false
        )
      : [],
    puntos: esObjeto(g.puntos)
      ? Object.fromEntries(
          Object.entries(g.puntos).filter(
            // Antes el punto era de un área («labx» o «rrhh»); esos no son personas.
            (par): par is [string, string] =>
              typeof par[1] === "string" &&
              par[1] !== "" &&
              par[1] !== "labx" &&
              par[1] !== "rrhh"
          )
        )
      : {},
    villancico: indice(g.villancico),
    pregunta: indice(g.pregunta),
    silencio: g.silencio === true,
  }
}

export const useJuego = create<Datos & Acciones>()(
  persist(
    (set, get) => ({
      ...INICIAL,
      direccion: 1,

      irA: (escena) =>
        set((s) => ({
          escena,
          direccion:
            ESCENAS.indexOf(escena) >= ESCENAS.indexOf(s.escena) ? 1 : -1,
        })),
      irAParte: (parte, direccion) =>
        set({ escena: "novena", parte, direccion }),
      avanzar: () => {
        const i = ESCENAS.indexOf(get().escena)
        if (i < ESCENAS.length - 1)
          set({ escena: ESCENAS[i + 1], direccion: 1 })
      },
      retroceder: () => {
        const i = ESCENAS.indexOf(get().escena)
        if (i > 0) set({ escena: ESCENAS[i - 1], direccion: -1 })
      },

      inscribir: (crudos) => {
        // clave → nombre tal como ya está escrito en la lista
        const claves = new Map(get().nombres.map((n) => [claveNombre(n), n]))
        const nuevos: string[] = []
        const repetidos: string[] = []
        for (const crudo of crudos) {
          const nombre = limpiarNombre(crudo)
          if (!nombre) continue
          const clave = claveNombre(nombre)
          const anotado = claves.get(clave)
          if (anotado) repetidos.push(anotado)
          else {
            claves.set(clave, nombre)
            nuevos.push(nombre)
          }
        }
        if (nuevos.length) set((s) => ({ nombres: [...s.nombres, ...nuevos] }))
        return { nuevos, repetidos }
      },
      quitar: (nombre) =>
        set((s) => ({
          nombres: s.nombres.filter((n) => n !== nombre),
          usados: s.usados.filter((n) => n !== nombre),
        })),

      asignar: (parte, nombre) =>
        set((s) => {
          const vueltaNueva =
            disponibles(s.nombres, s.usados).length === s.nombres.length
          return {
            asignaciones: { ...s.asignaciones, [parte]: nombre },
            usados: vueltaNueva ? [nombre] : [...s.usados, nombre],
          }
        }),
      liberar: (parte) =>
        set((s) => ({
          asignaciones: Object.fromEntries(
            Object.entries(s.asignaciones).filter(([id]) => id !== parte)
          ),
        })),

      guardarBoleta: (boleta) =>
        set((s) => ({ boletas: [...s.boletas, boleta] })),

      // Tocar a quien ya tenía el punto se lo quita.
      darPunto: (id, nombre) =>
        set((s) => {
          const puntos = { ...s.puntos }
          if (puntos[id] === nombre) delete puntos[id]
          else puntos[id] = nombre
          return { puntos }
        }),
      irAVillancico: (villancico) => set({ villancico }),
      irAPregunta: (pregunta) => set({ pregunta }),

      alternarSilencio: () => set((s) => ({ silencio: !s.silencio })),
      reiniciar: () => set({ ...INICIAL, direccion: -1 }),
    }),
    {
      name: "novena-labx-2026",
      version: 2,
      storage: createJSONStorage(() => localStorage),
      migrate: (guardado) => sanear(guardado),
      merge: (guardado, actual) => ({ ...actual, ...sanear(guardado) }),
      partialize: (s): Datos => ({
        escena: s.escena,
        parte: s.parte,
        nombres: s.nombres,
        usados: s.usados,
        asignaciones: s.asignaciones,
        boletas: s.boletas,
        puntos: s.puntos,
        villancico: s.villancico,
        pregunta: s.pregunta,
        silencio: s.silencio,
      }),
    }
  )
)

export interface Fila {
  nombre: string
  puntos: number
}

/** La tabla del marcador: de más a menos puntos y, entre iguales, por nombre. */
export function contarPuntos(puntos: Record<string, string>): Fila[] {
  const total = new Map<string, number>()
  for (const nombre of Object.values(puntos))
    total.set(nombre, (total.get(nombre) ?? 0) + 1)
  return [...total]
    .map(([nombre, cuantos]) => ({ nombre, puntos: cuantos }))
    .sort(
      (a, b) => b.puntos - a.puntos || a.nombre.localeCompare(b.nombre, "es")
    )
}

const EN_LETRAS = [
  "",
  "uno",
  "dos",
  "tres",
  "cuatro",
  "cinco",
  "seis",
  "siete",
  "ocho",
  "nueve",
  "diez",
]
const enLetras = (n: number) => EN_LETRAS[n] ?? String(n)

/** Una línea para la sala: quién va adelante, o quiénes van empatados. */
export function resumirMarcador(tabla: Fila[]) {
  const [primero, segundo] = tabla
  if (!primero) return "Nadie ha hecho puntos todavía"
  if (segundo?.puntos === primero.puntos) {
    const empatados = tabla.filter((f) => f.puntos === primero.puntos).length
    if (empatados === 2)
      return `Van empatados ${nombreCorto(primero.nombre, 16)} y ${nombreCorto(segundo.nombre, 16)}`
    const cuantos = enLetras(empatados)
    return `${cuantos[0].toUpperCase()}${cuantos.slice(1)} van empatados adelante`
  }
  const puntos =
    primero.puntos === 1 ? "un punto" : `${enLetras(primero.puntos)} puntos`
  return `Va ganando ${nombreCorto(primero.nombre, 20)} con ${puntos}`
}
