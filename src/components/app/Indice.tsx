import { X } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Filete, Manicula } from "@/components/imprenta/Ornamentos"
import type { Parte } from "@/lib/texto"
import { cn } from "@/lib/utils"
import { useJuego, type Escena } from "@/store/juego"

const SECCIONES: [Escena, string][] = [
  ["portada", "Portada"],
  ["intro", "Introducción"],
  ["inscripcion", "Inscripción"],
  ["lectores", "Sorteo de lectores"],
  ["novena", "Retomar la novena"],
  ["menu", "Menú de juegos"],
  ["aguinaldos", "Ruleta de aguinaldos"],
  ["villancicos", "Adivina el villancico"],
  ["trivia", "Trivia navideña"],
  ["marcador", "Marcador y podio"],
  ["cierre", "Cierre y foto"],
]

export function Indice({
  partes,
  abierto,
  contenedor,
  cerrar,
}: {
  partes: Parte[]
  abierto: boolean
  contenedor: HTMLElement | null
  cerrar: () => void
}) {
  const escena = useJuego((s) => s.escena)
  const parte = useJuego((s) => s.parte)
  const { irA, irAParte } = useJuego.getState()
  const enlace = (etiqueta: string, actual: boolean, ir: () => void) => (
    <button
      key={etiqueta}
      type="button"
      aria-current={actual ? "location" : undefined}
      className={cn(
        "flex h-23 w-full items-center justify-between gap-3 border-b-2 border-tinta/30 px-4 text-left text-nota hover:bg-carmin-suave",
        actual && "bg-carmin-suave text-carmin"
      )}
      onClick={() => {
        if (!actual) ir()
        cerrar()
      }}
    >
      {etiqueta}
      {actual && <Manicula className="h-8 shrink-0" />}
    </button>
  )
  const columna = (desde: number, hasta: number) =>
    SECCIONES.slice(desde, hasta).map(([id, nombre]) =>
      enlace(nombre, id === escena, () => irA(id))
    )
  return (
    <Dialog
      open={abierto}
      onOpenChange={(valor) => {
        if (!valor) cerrar()
      }}
    >
      <DialogContent
        container={contenedor}
        className="flex flex-col px-25 pt-16 pb-14"
      >
        <div className="flex items-center justify-between">
          <DialogTitle>Índice</DialogTitle>
          <Button variant="outline" onClick={cerrar} className="gap-4">
            Cerrar <X aria-hidden size={38} />
          </Button>
        </div>
        <Filete className="mt-6 text-carmin" />
        <div className="mt-10 grid flex-1 grid-cols-[1fr_1.2fr_1fr] gap-16">
          <div>
            <h2 className="mb-3 font-titulo text-lectura italic">Encuentro</h2>
            {columna(0, 5)}
          </div>
          <div>
            <h2 className="mb-3 font-titulo text-lectura italic">Lecturas</h2>
            {partes.map((p, i) =>
              enlace(
                `${i + 1}. ${p.corto}`,
                escena === "novena" && parte === i,
                () => irAParte(i, 1)
              )
            )}
          </div>
          <div>
            <h2 className="mb-3 font-titulo text-lectura italic">
              Juegos y cierre
            </h2>
            {columna(5, 11)}
          </div>
        </div>
        <Filete />
        <DialogDescription className="mt-5 text-rotulo-lg">
          I abre y cierra el índice · B pausa la presentación · F cambia la
          pantalla completa · M silencia el audio
        </DialogDescription>
      </DialogContent>
    </Dialog>
  )
}
