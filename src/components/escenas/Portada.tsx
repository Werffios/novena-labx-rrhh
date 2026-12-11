import type { CSSProperties } from "react"
import { Estrella } from "@/components/imprenta/Grabados"
import { Filete, Orla } from "@/components/imprenta/Ornamentos"
import { Button } from "@/components/ui/button"
import { useControles } from "@/lib/controles"
import { useIsPresent } from "motion/react"

/** La tapa del librito: una plancha de carmín con el papel en reserva. */
export function Portada({
  alComenzar,
  continua,
}: {
  alComenzar: () => void
  /** Hay una novena empezada en este navegador. */
  continua: boolean
}) {
  const presente = useIsPresent()
  useControles({ siguiente: alComenzar, accion: alComenzar }, presente)

  return (
    <section
      onClick={alComenzar}
      className="absolute inset-11 cursor-pointer overflow-hidden bg-carmin text-papel"
      style={{ "--fondo-grabado": "var(--carmin)" } as CSSProperties}
    >
      <Estrella className="absolute right-2 bottom-22 h-195" />

      <div className="absolute inset-7 border-2 border-papel" />
      <Orla className="absolute inset-x-12 top-11" />
      <Orla className="absolute inset-x-12 bottom-11" />

      <div className="absolute inset-y-30 left-25 flex flex-col">
        <h1 className="mt-6 font-titulo text-portada">
          Novena <br />
          de Aguinaldos
        </h1>
        <Filete tipo="triple" className="mt-12 w-130" />
        <p className="mt-10 font-titulo text-subtitulo italic">Día tercero</p>
        <p className="mt-3 font-titulo-sc text-subtitulo">LabX &amp; RRHH</p>

        <Button
          variant="outline"
          className="mt-auto self-start border-papel text-carmin hover:border-tinta focus-visible:outline-papel"
        >
          {continua ? "Toca para seguir" : "Toca para comenzar"}
        </Button>
      </div>
    </section>
  )
}
