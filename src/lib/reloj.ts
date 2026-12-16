import { useEffect, useState } from "react"

interface Animacion {
  pause: () => void
  play: () => void
  stop: () => void
  finished: Promise<unknown>
}

/** Tiempo transcurrido del evento, excluyendo pausas y paneles del presentador. */
class Reloj {
  private desde: number | null = null
  private pausas = 0
  private animaciones = new Set<Animacion>()

  ahora() {
    return (this.desde ?? performance.now()) - this.pausas
  }

  pausar(pausa: boolean) {
    if (pausa === (this.desde !== null)) return
    if (pausa) this.desde = performance.now()
    else {
      this.pausas += performance.now() - (this.desde ?? performance.now())
      this.desde = null
    }
    for (const animacion of this.animaciones) {
      if (pausa) animacion.pause()
      else animacion.play()
    }
  }

  async animar(animacion: Animacion, signal: AbortSignal) {
    const cancelar = () => animacion.stop()
    if (signal.aborted) return cancelar()
    this.animaciones.add(animacion)
    if (this.desde !== null) animacion.pause()
    signal.addEventListener("abort", cancelar)
    try {
      await animacion.finished
    } finally {
      signal.removeEventListener("abort", cancelar)
      this.animaciones.delete(animacion)
    }
  }

  /** También espera a reanudar si acaba una narración con la pantalla tapada. */
  esperar(ms: number, signal: AbortSignal) {
    const fin = this.ahora() + ms
    return new Promise<boolean>((resolve) => {
      const comprobar = () => {
        if (signal.aborted) resolve(false)
        else if (this.desde === null && this.ahora() >= fin) resolve(true)
        else requestAnimationFrame(comprobar)
      }
      comprobar()
    })
  }
}

export const reloj = new Reloj()

/** Los contadores se montan de nuevo para cada pregunta, foto o giro. */
export function useCuenta(segundos: number, corriendo: boolean) {
  const [resta, setResta] = useState(segundos)
  useEffect(() => {
    if (!corriendo) return
    const fin = reloj.ahora() + segundos * 1000
    const intervalo = setInterval(() => {
      const falta = Math.max(0, (fin - reloj.ahora()) / 1000)
      setResta(falta)
      if (!falta) clearInterval(intervalo)
    }, 60)
    return () => clearInterval(intervalo)
  }, [corriendo, segundos])
  return resta
}
