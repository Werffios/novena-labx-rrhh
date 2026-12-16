import { useEffect, useState } from "react"
import { Expand, Volume2, VolumeX, List, Pause } from "lucide-react"
import { Button } from "@/components/ui/button"
import { alternarPantallaCompleta } from "@/lib/pantalla"
import { cn } from "@/lib/utils"

const ESPERA = 2500

/** `true` mientras se mueve el mouse; quieto, desaparecen barra y cursor. */
function useMouseActivo() {
  const [activo, setActivo] = useState(true)
  useEffect(() => {
    let reloj = window.setTimeout(() => setActivo(false), ESPERA)
    const despertar = () => {
      setActivo(true)
      window.clearTimeout(reloj)
      reloj = window.setTimeout(() => setActivo(false), ESPERA)
    }
    window.addEventListener("pointermove", despertar)
    window.addEventListener("pointerdown", despertar)
    return () => {
      window.removeEventListener("pointermove", despertar)
      window.removeEventListener("pointerdown", despertar)
      window.clearTimeout(reloj)
    }
  }, [])
  return activo
}

export function BarraControles({
  silencio,
  alIndice,
  alPausar,
  alAnterior,
  alSiguiente,
  alSilenciar,
}: {
  silencio: boolean
  alIndice: () => void
  alPausar: () => void
  alAnterior: () => void
  alSiguiente: () => void
  alSilenciar: () => void
}) {
  const activo = useMouseActivo()

  useEffect(() => {
    document.documentElement.style.cursor = activo ? "" : "none"
    return () => {
      document.documentElement.style.cursor = ""
    }
  }, [activo])

  return (
    <nav
      aria-label="Controles de la presentación"
      className={cn(
        "absolute right-6 bottom-4 z-30 flex items-center gap-2 border-2 border-tinta bg-papel px-3 transition-opacity duration-(--dur-base) focus-within:pointer-events-auto focus-within:opacity-100",
        activo ? "opacity-100" : "pointer-events-none opacity-0"
      )}
    >
      <Button
        variant="icon"
        size="sm"
        className="gap-2 text-carmin"
        title="Índice (I)"
        aria-keyshortcuts="i"
        onClick={alIndice}
      >
        <List size={30} />
        Índice
      </Button>
      <Button
        variant="icon"
        size="icon"
        aria-label="Pausa"
        title="Pausa (B)"
        aria-keyshortcuts="b"
        onClick={alPausar}
      >
        <Pause />
      </Button>
      <Button variant="icon" size="sm" onClick={alAnterior}>
        Anterior
      </Button>
      <Button variant="icon" size="sm" onClick={alSiguiente}>
        Siguiente
      </Button>
      <Button
        variant="icon"
        size="icon"
        aria-label={silencio ? "Activar el sonido" : "Silenciar"}
        onClick={alSilenciar}
      >
        {silencio ? <VolumeX /> : <Volume2 />}
      </Button>
      <Button
        variant="icon"
        size="icon"
        aria-label="Pantalla completa"
        onClick={() => void alternarPantallaCompleta()}
      >
        <Expand />
      </Button>
    </nav>
  )
}
