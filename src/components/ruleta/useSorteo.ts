import { useLayoutEffect, useRef, useState } from "react"
import { useIsPresent } from "motion/react"
import { flushSync } from "react-dom"
import type { ManejoSorteo, Opcion } from "@/components/ruleta/Sorteo"
import { detenerEfecto, efecto } from "@/lib/audio"
import { enteroAzar } from "@/lib/azar"

export function useSorteo(iniciales: () => Opcion[]) {
  const ref = useRef<ManejoSorteo>(null)
  const [opciones, setOpciones] = useState(iniciales)
  const [girando, setGirando] = useState(false)

  const presente = useIsPresent()
  const enCurso = useRef<AbortController | null>(null)
  useLayoutEffect(() => {
    if (!presente) return
    return () => {
      if (enCurso.current) {
        enCurso.current.abort()
        detenerEfecto("redoble")
      }
    }
  }, [presente])

  /**
   * Elige primero, con crypto, y después anima. `alCaer` corre antes de volver
   * a aceptar giros.
   */
  const sortear = async (
    lista: Opcion[],
    alCaer: (elegida: Opcion, signal: AbortSignal) => void | Promise<void>
  ) => {
    if (!presente || enCurso.current || lista.length === 0) return
    const control = new AbortController()
    enCurso.current = control
    const { signal } = control
    const indice = enteroAzar(lista.length)
    flushSync(() => {
      setOpciones(lista)
      setGirando(true)
    })
    efecto("redoble", 0.6)
    try {
      await ref.current?.girar(indice, signal)
      if (signal.aborted) return
      detenerEfecto("redoble")
      await alCaer(lista[indice], signal)
    } finally {
      enCurso.current = null
      if (!signal.aborted) setGirando(false)
    }
  }

  return { ref, opciones, setOpciones, girando, sortear }
}
