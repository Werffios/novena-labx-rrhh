interface TecladoBloqueable {
  keyboard?: { lock?: (teclas: string[]) => Promise<void> }
}

/**
 * En Chrome y Edge, además, se reserva Esc para la app: si no, cerrar una
 * estampita con Esc sacaría la proyección de pantalla completa.
 */
export async function pedirPantallaCompleta() {
  if (document.fullscreenElement || !document.fullscreenEnabled) return
  try {
    await document.documentElement.requestFullscreen()
    await (navigator as TecladoBloqueable).keyboard?.lock?.(["Escape"])
  } catch {
    // El navegador puede negarse; la app sigue igual en ventana.
  }
}

export async function alternarPantallaCompleta() {
  if (document.fullscreenElement) await document.exitFullscreen()
  else await pedirPantallaCompleta()
}
