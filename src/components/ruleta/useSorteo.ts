import { useRef, useState } from "react"
import { flushSync } from "react-dom"
import type { ManejoSorteo, Opcion } from "@/components/ruleta/Sorteo"
import { detenerEfecto, efecto } from "@/lib/audio"
import { enteroAzar } from "@/lib/azar"

export function useSorteo(iniciales: () => Opcion[]) {
  const ref = useRef<ManejoSorteo>(null)
  const [opciones, setOpciones] = useState(iniciales)
  const [girando, setGirando] = useState(false)

  /**
   * Elige primero, con crypto, y después anima. `alCaer` corre antes de volver
   * a aceptar giros.
   */
  const sortear = async (
    lista: Opcion[],
    alCaer: (elegida: Opcion) => void | Promise<void>
  ) => {
    if (girando || lista.length === 0) return
    const indice = enteroAzar(lista.length)
    flushSync(() => {
      setOpciones(lista)
      setGirando(true)
    })
    efecto("redoble", 0.6)
    await ref.current?.girar(indice)
    detenerEfecto("redoble")
    await alCaer(lista[indice])
    setGirando(false)
  }

  return { ref, opciones, setOpciones, girando, sortear }
}
