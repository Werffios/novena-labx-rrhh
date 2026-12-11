import { useLayoutEffect, useState, type Ref } from "react"

const ANCHO = 1920
const ALTO = 1080

const encajar = () => {
  const escala = Math.min(window.innerWidth / ANCHO, window.innerHeight / ALTO)
  const x = (window.innerWidth - ANCHO * escala) / 2
  const y = (window.innerHeight - ALTO * escala) / 2
  return `translate(${x}px, ${y}px) scale(${escala})`
}

/**
 * Hoja de 1920×1080 que se escala entera. Lo que sobra alrededor es papel,
 * del mismo color del fondo, así que nunca se ven barras.
 */
export function Lienzo({
  ref,
  children,
}: {
  ref: Ref<HTMLDivElement>
  children: React.ReactNode
}) {
  const [transform, setTransform] = useState(encajar)

  useLayoutEffect(() => {
    const ajustar = () => setTransform(encajar())
    window.addEventListener("resize", ajustar)
    return () => window.removeEventListener("resize", ajustar)
  }, [])

  // Con el mouse, el foco no se queda en el botón: si no, la barra espaciadora
  // repetiría ese botón en vez de la acción de la escena.
  const soltarFoco = (e: React.MouseEvent) => {
    if (e.detail === 0 || !(e.target instanceof Element)) return
    e.target.closest("button")?.blur()
  }

  return (
    // `clip` y no `hidden`: con hidden, enfocar un campo desplaza la hoja.
    <div className="fixed inset-0 overflow-clip">
      <main
        ref={ref}
        onClick={soltarFoco}
        className="absolute top-0 left-0 h-270 w-480 origin-top-left"
        style={{ transform }}
      >
        {children}
      </main>
    </div>
  )
}
