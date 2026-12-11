import { Filete } from "@/components/imprenta/Ornamentos"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"

export function PanelReinicio({
  abierto,
  contenedor,
  alCerrar,
  alConfirmar,
}: {
  abierto: boolean
  contenedor: HTMLElement | null
  alCerrar: () => void
  alConfirmar: () => void
}) {
  return (
    <Dialog open={abierto} onOpenChange={(si) => !si && alCerrar()}>
      <DialogContent
        container={contenedor}
        className="flex flex-col justify-center gap-10 px-40 transition-opacity duration-(--dur-base) starting:opacity-0"
      >
        <Filete tipo="triple" className="w-75 text-carmin" />
        <DialogTitle>¿Empezar de cero?</DialogTitle>
        <DialogDescription className="max-w-250">
          Se borran los nombres, los lectores, las boletas y el marcador. No se
          puede deshacer.
        </DialogDescription>
        <div className="mt-6 flex gap-8">
          <Button autoFocus variant="outline" onClick={alCerrar}>
            No, seguir
          </Button>
          <Button onClick={alConfirmar}>Sí, borrar todo</Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
