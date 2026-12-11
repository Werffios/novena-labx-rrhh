import type { Ref } from "react"
import { Ruleta } from "@/components/ruleta/Ruleta"
import { Tombola } from "@/components/ruleta/Tombola"

export interface Opcion {
  id: string
  etiqueta: string
}

export interface ManejoSorteo {
  /** Gira hasta la opción que ya se eligió. Termina cuando se detiene. */
  girar: (indice: number) => Promise<void>
}

export interface SorteoProps {
  ref: Ref<ManejoSorteo>
  opciones: Opcion[]
}

/** Con más nombres que estos, la ruleta deja de leerse desde la sala. */
export const MAXIMO_RULETA = 16

export function Sorteo(props: SorteoProps) {
  return props.opciones.length > MAXIMO_RULETA ? (
    <Tombola {...props} />
  ) : (
    <Ruleta {...props} />
  )
}

export const comoOpciones = (nombres: string[]): Opcion[] =>
  nombres.map((nombre) => ({ id: nombre, etiqueta: nombre }))
