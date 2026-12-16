import { useEffect, useState } from "react"
import { motion, useIsPresent, useReducedMotion } from "motion/react"
import { Filete, Vineta } from "@/components/imprenta/Ornamentos"
import { Button } from "@/components/ui/button"
import { useControles } from "@/lib/controles"
import { rafaga } from "@/lib/confeti"
import { CURVA } from "@/lib/movimiento"
import { reloj } from "@/lib/reloj"
import { nombreCorto } from "@/lib/nombres"
import { cn } from "@/lib/utils"
import {
  contarPuntos,
  resumirMarcador,
  useJuego,
  type Fila,
} from "@/store/juego"

const VISIBLES = 16

export function Marcador() {
  const presente = useIsPresent()
  const puntos = useJuego((s) => s.puntos)
  const tabla = contarPuntos(puntos)
  const [lista, setLista] = useState(false)
  useControles({ accion: useJuego.getState().avanzar }, presente)
  return (
    <section className="absolute inset-0 flex flex-col px-30 pt-18 pb-25">
      <header className="flex items-center justify-between gap-10">
        <h1 className="font-titulo text-titulo">El marcador</h1>
        {tabla.length > 0 && (
          <Button variant="outline" onClick={() => setLista(!lista)}>
            {lista ? "Ver podio" : "Ver clasificación"}
          </Button>
        )}
      </header>
      <Filete className="mt-7" />
      {!tabla.length ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-10">
          <Vineta className="h-22" />
          <p className="font-titulo text-subtitulo italic">
            {resumirMarcador(tabla)}
          </p>
          <Button onClick={() => useJuego.getState().irA("menu")}>
            Ir a los juegos
          </Button>
        </div>
      ) : lista ? (
        <Tabla tabla={tabla} />
      ) : (
        <Podio tabla={tabla} />
      )}
    </section>
  )
}

function Podio({ tabla }: { tabla: Fila[] }) {
  const reducido = useReducedMotion()
  const presente = useIsPresent()
  useEffect(() => {
    if (!presente || reducido) return
    const control = new AbortController()
    void reloj.esperar(850, control.signal).then((listo) => {
      if (listo) rafaga(0.5, 0.38)
    })
    return () => control.abort()
  }, [presente, reducido])
  // Se comparte el escalón en los empates. El puesto siguiente es 1, 1, 3.
  const grupos = [2, 1, 3].flatMap((puesto) => {
    const fila = tabla[puesto - 1]
    if (!fila || fila.puntos === tabla[puesto - 2]?.puntos) return []
    return [
      {
        puesto,
        puntos: fila.puntos,
        personas: tabla.filter((f) => f.puntos === fila.puntos),
      },
    ]
  })
  return (
    <>
      <p className="mt-7 text-center text-lectura italic">
        {resumirMarcador(tabla)}
      </p>
      <div className="flex flex-1 items-end justify-center gap-4 border-b-6 border-tinta">
        {grupos.map(({ puesto, puntos, personas }) => {
          const primero = puesto === 1
          const varios = personas.length > 1
          return (
            <motion.div
              key={puesto}
              className="flex w-133 min-w-0 flex-col items-center text-center"
              initial={{ opacity: 0, y: reducido ? 0 : 65 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: reducido ? 0 : 0.5,
                delay: reducido ? 0 : (3 - puesto) * 0.18,
                ease: CURVA.sello,
              }}
            >
              <Medalla puesto={puesto} />
              <div className="mt-5 w-full px-2">
                {personas.slice(0, 3).map((f) => (
                  <p
                    key={f.nombre}
                    title={f.nombre}
                    className={cn(
                      "truncate font-titulo",
                      varios || f.nombre.length > 14
                        ? "text-nota"
                        : "text-lectura",
                      primero && "text-carmin"
                    )}
                  >
                    {nombreCorto(f.nombre, 22)}
                  </p>
                ))}
                {personas.length > 3 && (
                  <p className="text-rotulo-lg italic">
                    y {personas.length - 3} más
                  </p>
                )}
              </div>
              <div
                className={cn(
                  "mt-7 w-full border-x-4 border-t-4 border-tinta p-3 pb-0",
                  primero ? "bg-carmin text-papel" : "bg-papel-sombra"
                )}
                style={{ height: 320 - puesto * 58 }}
              >
                <div className="flex h-full flex-col items-center justify-center border-x-2 border-t-2 border-current">
                  <p className="font-titulo-sc text-lectura">
                    {puntos === 1 ? "1 punto" : `${puntos} puntos`}
                    {varios ? " c/u" : ""}
                  </p>
                  {primero && <Vineta className="mt-5 h-14 text-papel" />}
                </div>
              </div>
            </motion.div>
          )
        })}
      </div>
    </>
  )
}

function Medalla({ puesto }: { puesto: number }) {
  return (
    <div
      className={cn(
        "relative grid size-32 place-items-center",
        puesto === 1 ? "text-carmin" : "text-tinta"
      )}
    >
      <svg
        aria-hidden
        viewBox="-70 -70 140 140"
        className="absolute inset-0 size-full"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
      >
        {Array.from({ length: 24 }, (_, i) => (
          <path
            key={i}
            transform={`rotate(${i * 15})`}
            d="M-7 -51 Q0 -83 7 -51Z"
            fill="currentColor"
          />
        ))}
        <circle r="51" />
        <circle r="44" strokeWidth="1.5" />
      </svg>
      <span
        aria-label={`Puesto ${puesto}`}
        className="font-titulo text-subtitulo lining-nums"
      >
        {puesto}
      </span>
    </div>
  )
}

function Tabla({ tabla }: { tabla: Fila[] }) {
  const puesto = (i: number) =>
    tabla.findIndex((f) => f.puntos === tabla[i].puntos) + 1
  return (
    <>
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
    </>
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
