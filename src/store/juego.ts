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

export type Grupo = "lectores" | "jugadores"
export type Preferencias = Record<Grupo, boolean>

interface Datos {
  escena: Escena
  /** Parte de la novena que está en pantalla. */
  parte: number
  pagina: number
  nombres: string[]
  lectores: string[]
  jugadores: string[]
  pareja: string[]
  /** Quienes ya salieron en la vuelta actual de la ruleta de lectores. */
  usados: string[]
  /** id de la parte → quien lee. */
  asignaciones: Record<string, string>
  boletas: Boleta[]
  /** id del acertijo o la pregunta → quien se llevó el punto. El marcador sale de aquí. */
  puntos: Record<string, string>
  /** Segundos restantes o respuesta ya mostrada, por tarjeta. */
  tarjetas: Record<string, number | "resuelta">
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
  irAPagina: (pagina: number) => void
  inscribir: (
    crudos: string[],
    preferencias?: Preferencias
  ) => { nuevos: string[]; repetidos: string[] }
  participar: (grupo: Grupo, nombres: string[], activar: boolean) => void
  quitar: (nombre: string) => void
  asignar: (parte: string, nombre: string) => void
  liberar: (parte: string) => void
  elegirPareja: (personas: string[]) => void
  guardarBoleta: (boleta: Boleta) => void
  darPunto: (id: string, nombre: string) => void
  guardarTarjeta: (id: string, estado: number | "resuelta") => void
  irAVillancico: (indice: number) => void
  irAPregunta: (indice: number) => void
  alternarSilencio: () => void
  reiniciar: () => void
}

const INICIAL: Datos = {
  escena: "portada",
  parte: 0,
  pagina: 0,
  nombres: [],
  lectores: [],
  jugadores: [],
  pareja: [],
  usados: [],
  asignaciones: {},
  boletas: [],
  puntos: {},
  tarjetas: {},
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

export const PREFERENCIAS_INICIALES: Preferencias = {
  lectores: false,
  jugadores: true,
}

// Un cambio de preferencias retira los turnos pendientes, sin tocar los
// puntos obtenidos ni las boletas que ya se entregaron.
function turnos(
  s: Pick<Datos, "usados" | "asignaciones" | "pareja">,
  lectores: string[],
  jugadores: string[]
) {
  return {
    lectores,
    jugadores,
    usados: s.usados.filter((n) => lectores.includes(n)),
    asignaciones: Object.fromEntries(
      Object.entries(s.asignaciones).filter(([, n]) => lectores.includes(n))
    ),
    pareja: s.pareja.filter((n) => jugadores.includes(n)),
  }
}

/** Lo guardado puede venir dañado: se rescata lo que sirva. */
function sanear(g: unknown): Datos {
  if (!esObjeto(g)) return INICIAL
  const nombres = [...new Set(textos(g.nombres))]
  // Antes de la versión 3 todos participaban en ambas actividades.
  const grupo = (valor: unknown) =>
    Array.isArray(valor) ? nombres.filter((n) => valor.includes(n)) : nombres
  const asignaciones = esObjeto(g.asignaciones)
    ? Object.fromEntries(
        Object.entries(g.asignaciones).filter(
          (par): par is [string, string] => typeof par[1] === "string"
        )
      )
    : {}
  return {
    escena: ESCENAS.find((e) => e === g.escena) ?? "portada",
    parte: indice(g.parte),
    pagina: indice(g.pagina),
    tarjetas: esObjeto(g.tarjetas)
      ? Object.fromEntries(
          Object.entries(g.tarjetas).filter(
            (par): par is [string, number | "resuelta"] =>
              par[1] === "resuelta" ||
              (typeof par[1] === "number" &&
                par[1] >= 0 &&
                Number.isFinite(par[1]))
          )
        )
      : {},
    nombres,
    ...turnos(
      {
        asignaciones,
        usados: textos(g.usados),
        pareja: [...new Set(textos(g.pareja))].slice(0, 2),
      },
      grupo(g.lectores),
      grupo(g.jugadores)
    ),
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
        set({
          escena: "novena",
          parte,
          direccion,
          pagina: direccion === 1 ? 0 : Number.MAX_SAFE_INTEGER,
        }),
      irAPagina: (pagina) => set({ pagina }),
      avanzar: () => {
        const i = ESCENAS.indexOf(get().escena)
        if (i < ESCENAS.length - 1)
          set({ escena: ESCENAS[i + 1], direccion: 1 })
      },
      retroceder: () => {
        const i = ESCENAS.indexOf(get().escena)
        if (i > 0) set({ escena: ESCENAS[i - 1], direccion: -1 })
      },

      inscribir: (crudos, preferencias = PREFERENCIAS_INICIALES) => {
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
        if (nuevos.length)
          set((s) => ({
            nombres: [...s.nombres, ...nuevos],
            lectores: preferencias.lectores
              ? [...s.lectores, ...nuevos]
              : s.lectores,
            jugadores: preferencias.jugadores
              ? [...s.jugadores, ...nuevos]
              : s.jugadores,
          }))
        return { nuevos, repetidos }
      },
      participar: (grupo, nombres, activar) =>
        set((s) => {
          const cambio = new Set(nombres)
          const lista = s.nombres.filter((n) =>
            cambio.has(n) ? activar : s[grupo].includes(n)
          )
          return turnos(
            s,
            grupo === "lectores" ? lista : s.lectores,
            grupo === "jugadores" ? lista : s.jugadores
          )
        }),
      quitar: (nombre) =>
        set((s) => ({
          nombres: s.nombres.filter((n) => n !== nombre),
          ...turnos(
            s,
            s.lectores.filter((n) => n !== nombre),
            s.jugadores.filter((n) => n !== nombre)
          ),
        })),

      asignar: (parte, nombre) =>
        set((s) => {
          const opciones = disponibles(s.lectores, s.usados)
          if (!opciones.includes(nombre)) return s
          const vueltaNueva = opciones.length === s.lectores.length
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

      elegirPareja: (pareja) => set({ pareja }),
      guardarBoleta: (boleta) =>
        set((s) =>
          boleta.personas.every((n) => s.jugadores.includes(n)) &&
          boleta.personas[0] !== boleta.personas[1]
            ? { boletas: [...s.boletas, boleta], pareja: [] }
            : s
        ),

      // Tocar a quien ya tenía el punto se lo quita.
      darPunto: (id, nombre) =>
        set((s) => {
          if (!s.jugadores.includes(nombre)) return s
          const puntos = { ...s.puntos }
          if (puntos[id] === nombre) delete puntos[id]
          else puntos[id] = nombre
          return { puntos }
        }),
      guardarTarjeta: (id, estado) =>
        set((s) => ({ tarjetas: { ...s.tarjetas, [id]: estado } })),
      irAVillancico: (villancico) => set({ villancico }),
      irAPregunta: (pregunta) => set({ pregunta }),

      alternarSilencio: () => set((s) => ({ silencio: !s.silencio })),
      reiniciar: () => set({ ...INICIAL, direccion: -1 }),
    }),
    {
      name: "novena-labx-2026",
      version: 3,
      storage: createJSONStorage(() => localStorage),
      migrate: (guardado) => sanear(guardado),
      merge: (guardado, actual) => ({ ...actual, ...sanear(guardado) }),
      partialize: (s): Datos => ({
        escena: s.escena,
        parte: s.parte,
        pagina: s.pagina,
        nombres: s.nombres,
        lectores: s.lectores,
        jugadores: s.jugadores,
        pareja: s.pareja,
        usados: s.usados,
        asignaciones: s.asignaciones,
        boletas: s.boletas,
        puntos: s.puntos,
        tarjetas: s.tarjetas,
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
