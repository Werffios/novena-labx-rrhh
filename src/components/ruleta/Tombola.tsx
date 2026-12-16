import { useImperativeHandle, useRef, useState } from "react"
import { flushSync } from "react-dom"
import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
} from "motion/react"
import { Manicula } from "@/components/imprenta/Ornamentos"
import type { SorteoProps } from "@/components/ruleta/Sorteo"
import { reloj } from "@/lib/reloj"
import { efecto } from "@/lib/audio"
import { enteroAzar } from "@/lib/azar"
import { CURVA, DUR, RESORTE } from "@/lib/movimiento"
import { nombreCorto } from "@/lib/nombres"
import { cn } from "@/lib/utils"

const ALTO_TIPO = 190
const PASADAS = 42

/** Nombres al azar, sin repetir dos seguidos. */
function mezclar(etiquetas: string[], cuantos: number, antes?: string) {
  const tira: string[] = []
  while (tira.length < cuantos) {
    const candidato = etiquetas[enteroAzar(etiquetas.length)]
    if (candidato !== (tira.at(-1) ?? antes)) tira.push(candidato)
  }
  return tira
}

/**
 * Con muchos nombres la ruleta no se lee de lejos: aquí pasan como líneas de
 * tipos en un componedor y se detienen en la elegida.
 */
export function Tombola({ ref, opciones }: SorteoProps) {
  const etiquetas = opciones.map((o) => o.etiqueta)
  const [tira, setTira] = useState(() => mezclar(etiquetas, 3))
  // La línea 1 es la del centro de la ventana.
  const y = useMotionValue(0)
  const marca = useRef(0)
  const reducido = useReducedMotion()

  useMotionValueEvent(y, "change", (valor) => {
    const paso = Math.round(-valor / ALTO_TIPO)
    if (paso === marca.current) return
    marca.current = paso
    if (!reducido) efecto("tic", 0.7)
  })

  useImperativeHandle(ref, () => ({
    async girar(indice, signal) {
      const elegido = etiquetas[indice]
      const visibles = tira.slice(-3)
      const medio = mezclar(
        etiquetas.filter((e) => e !== elegido),
        PASADAS,
        visibles.at(-1)
      )
      const cola = mezclar(
        etiquetas.filter((e) => e !== elegido),
        1
      )
      const nueva = [...visibles, ...medio, elegido, ...cola]
      flushSync(() => setTira(nueva))
      y.jump(0)
      marca.current = 0

      const destino = -(nueva.length - 3) * ALTO_TIPO
      if (reducido) {
        y.jump(destino)
        return
      }
      await reloj.animar(
        animate(y, destino - ALTO_TIPO * 0.18, {
          duration: DUR.giro,
          ease: CURVA.giro,
        }),
        signal
      )
      if (signal.aborted) return
      await reloj.animar(
        animate(y, destino, {
          ...RESORTE.rebote,
          restDelta: 0.5,
          restSpeed: 10,
        }),
        signal
      )
    },
  }))

  return (
    <div
      className="relative flex size-260 items-center"
      role="img"
      aria-label={`Tómbola con ${opciones.length} nombres`}
    >
      <div
        className="relative w-210 shrink-0 overflow-clip border-8 border-tinta bg-papel-sombra"
        style={{ height: ALTO_TIPO * 3 + 16 }}
      >
        <motion.div className="will-change-transform" style={{ y }}>
          {tira.map((nombre, i) => (
            <p
              key={i}
              className={cn(
                "flex items-center border-b-3 border-tinta bg-papel pl-12 font-titulo text-titulo whitespace-nowrap",
                i % 2 === 1 && "bg-papel-sombra"
              )}
              style={{ height: ALTO_TIPO }}
            >
              {nombreCorto(nombre, 17)}
            </p>
          ))}
        </motion.div>
        {/* Regletas que enmarcan la línea elegida */}
        <div
          className="absolute inset-x-0 border-y-10 border-carmin"
          style={{ top: ALTO_TIPO - 8, height: ALTO_TIPO + 14 }}
        />
      </div>
      {/* Talón y tornillo del componedor */}
      <div className="w-8 bg-tinta" style={{ height: ALTO_TIPO * 3 + 90 }} />
      <div className="h-25 w-8 border-y-8 border-r-8 border-tinta" />
      <Manicula className="absolute top-1/2 -left-34 h-26 -translate-y-1/2 text-tinta" />
    </div>
  )
}
