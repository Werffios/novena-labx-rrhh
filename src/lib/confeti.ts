import confetti from "canvas-confetti"

/** canvas-confetti solo entiende hex: se lee el token ya pintado. */
function tintaHex(token: string): string {
  const lienzo = document.createElement("canvas")
  lienzo.width = lienzo.height = 1
  const ctx = lienzo.getContext("2d", { willReadFrequently: true })
  if (!ctx) return ""
  ctx.fillStyle = getComputedStyle(document.documentElement)
    .getPropertyValue(token)
    .trim()
  ctx.fillRect(0, 0, 1, 1)
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data
  return `#${[r, g, b].map((n) => n.toString(16).padStart(2, "0")).join("")}`
}

let formas: confetti.Shape[] | null = null
function formasPropias() {
  formas ??= [
    // Estrella de cinco puntas
    confetti.shapeFromPath({
      path: "M10 0 L12.9 6.6 L20 7.3 L14.6 12 L16.2 19 L10 15.3 L3.8 19 L5.4 12 L0 7.3 L7.1 6.6 Z",
    }),
    // Hojita
    confetti.shapeFromPath({
      path: "M0 10 C5 0 15 0 22 10 C15 20 5 20 0 10 Z",
    }),
  ]
  return formas
}

/** Una sola ráfaga, en las tintas del proyecto. */
export function rafaga(x = 0.5, y = 0.45) {
  void confetti({
    particleCount: 80,
    spread: 100,
    startVelocity: 42,
    gravity: 1.1,
    ticks: 150,
    scalar: 1.7,
    origin: { x, y },
    shapes: formasPropias(),
    colors: ["--carmin", "--tinta", "--papel-sombra"].map(tintaHex),
    disableForReducedMotion: true,
  })
}
