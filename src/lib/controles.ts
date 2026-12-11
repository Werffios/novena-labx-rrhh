import { useEffect, useLayoutEffect, useRef, type RefObject } from "react"

/**
 * Cada escena o panel registra lo que hace con las teclas. Responde el último
 * en registrarse; si devuelve `false`, la tecla pasa al siguiente.
 */
export type Accion = "siguiente" | "anterior" | "accion" | "cerrar"
export type Controles = Partial<Record<Accion, () => boolean | void>>

const pila: RefObject<Controles>[] = []

export function useControles(controles: Controles, activo = true) {
  const ref = useRef(controles)

  useLayoutEffect(() => {
    ref.current = controles
  })

  useEffect(() => {
    if (!activo) return
    pila.push(ref)
    return () => {
      pila.splice(pila.indexOf(ref), 1)
    }
  }, [activo])
}

export function despachar(accion: Accion): boolean {
  for (let i = pila.length - 1; i >= 0; i--) {
    const manejar = pila[i].current[accion]
    if (manejar && manejar() !== false) return true
  }
  return false
}
