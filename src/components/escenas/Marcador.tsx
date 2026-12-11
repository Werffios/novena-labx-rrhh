import { useIsPresent } from "motion/react"
import { Filete } from "@/components/imprenta/Ornamentos"
import { useControles } from "@/lib/controles"
import { nombreCorto } from "@/lib/nombres"
import { cn } from "@/lib/utils"
import { contarPuntos, resumirMarcador, useJuego } from "@/store/juego"

/** Dos columnas de ocho renglones: lo que se lee a 6 m. */
const VISIBLES = 16

export function Marcador() {
  const presente = useIsPresent()
  const puntos = useJuego((s) => s.puntos)
  const tabla = contarPuntos(puntos)
  useControles({ accion: useJuego.getState().avanzar }, presente)

  // Puesto de competencia: los empatados comparten número (1, 1, 3).
  const puesto = (i: number) =>
    tabla.findIndex((f) => f.puntos === tabla[i].puntos) + 1

  return (
    <section className="absolute inset-0 flex flex-col px-30 pt-22 pb-22">
      <div className="flex items-end justify-between gap-12">
        <h1 className="font-titulo text-titulo whitespace-nowrap">
          El marcador
        </h1>
        <p className="pb-2 text-right text-lectura leading-none italic">
          {resumirMarcador(tabla)}
        </p>
      </div>
      <Filete className="mt-8 text-tinta" />
      <ol className="mt-10 grid min-h-0 flex-1 grid-flow-col grid-cols-2 grid-rows-8 gap-x-20">
        {tabla.slice(0, VISIBLES).map((fila, i) => (
          <li
            key={fila.nombre}
            className={cn(
              "flex items-center gap-6 border-b-2 border-papel-sombra",
              puesto(i) === 1 && "text-carmin"
            )}
          >
            <span className="w-14 shrink-0 font-titulo text-lectura lining-nums">
              {puesto(i)}.
            </span>
            <span
              className="min-w-0 truncate font-titulo text-lectura"
              title={fila.nombre}
            >
              {nombreCorto(fila.nombre, 18)}
            </span>
            <span
              aria-hidden
              className="min-w-8 flex-1 border-b-6 border-dotted border-current"
            />
            <Palotes total={fila.puntos} />
            <span className="w-14 shrink-0 text-right font-titulo text-titulo lining-nums">
              {fila.puntos}
            </span>
          </li>
        ))}
      </ol>
      {tabla.length > VISIBLES && (
        <p className="mt-6 text-nota italic">
          Y {tabla.length - VISIBLES} personas más con puntos
        </p>
      )}
    </section>
  )
}

/** Cuenta de tendero: grupos de cinco, el quinto cruzado. */
function Palotes({ total }: { total: number }) {
  const grupos = Array.from({ length: Math.ceil(total / 5) }, (_, g) =>
    Math.min(5, total - g * 5)
  )
  return (
    <div aria-hidden className="flex h-12 shrink-0 gap-3 text-carmin">
      {grupos.map((cuantos, g) => (
        <svg key={g} viewBox="0 0 150 120" className="h-full">
          <g
            fill="none"
            stroke="currentColor"
            strokeWidth="11"
            strokeLinecap="round"
          >
            {Array.from({ length: Math.min(cuantos, 4) }, (_, i) => (
              <path
                key={i}
                d={`M${30 + i * 30} 12q${i % 2 ? 4 : -4} 48 1 96`}
              />
            ))}
            {cuantos === 5 && <path d="M8 96 142 26" />}
          </g>
        </svg>
      ))}
    </div>
  )
}
