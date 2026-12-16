import { motion, useReducedMotion } from "motion/react"
import { DUR, CURVA } from "@/lib/movimiento"
import { useCuenta } from "@/lib/reloj"
import type { Ref } from "react"
import { Ruleta } from "@/components/ruleta/Ruleta"
import { Tombola } from "@/components/ruleta/Tombola"

export interface Opcion {
  id: string
  etiqueta: string
}

export interface ManejoSorteo {
  /** Gira hasta la opción que ya se eligió. Termina cuando se detiene. */
  girar: (indice: number, signal: AbortSignal) => Promise<void>
}

export interface SorteoProps {
  ref: Ref<ManejoSorteo>
  opciones: Opcion[]
}

/** Con más nombres que estos, la ruleta deja de leerse desde la sala. */
export const MAXIMO_RULETA = 16

export function Sorteo({
  girando,
  ...props
}: SorteoProps & { girando: boolean }) {
  const tombola = props.opciones.length > MAXIMO_RULETA
  const reducido = useReducedMotion()
  return (
    <div
      className={
        tombola
          ? "absolute top-5 left-245"
          : "absolute top-5 right-12 origin-right scale-[0.86]"
      }
    >
      {tombola ? <Tombola {...props} /> : <Ruleta {...props} />}
      {girando && !reducido && <CuentaGiro tombola={tombola} />}
    </div>
  )
}

function CuentaGiro({ tombola }: { tombola: boolean }) {
  const cuenta = Math.ceil(useCuenta(DUR.giro, true))
  if (cuenta > 3 || cuenta < 1) return null
  return (
    <div
      aria-hidden
      className={
        tombola
          ? "pointer-events-none absolute top-9 left-87"
          : "pointer-events-none absolute inset-0 grid place-items-center"
      }
    >
      <motion.span
        key={cuenta}
        className="grid size-36 place-items-center rounded-full border-4 border-carmin bg-papel font-titulo text-titulo text-carmin"
        initial={{ opacity: 0, scale: 1.4, rotate: -8 }}
        animate={{ opacity: 1, scale: 1, rotate: 0 }}
        transition={{ duration: DUR.base, ease: CURVA.sello }}
      >
        {cuenta}
      </motion.span>
    </div>
  )
}

export const comoOpciones = (nombres: string[]): Opcion[] =>
  nombres.map((nombre) => ({ id: nombre, etiqueta: nombre }))
