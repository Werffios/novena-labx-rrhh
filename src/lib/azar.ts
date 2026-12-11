/** Entero uniforme en [0, max), sin el sesgo de un módulo simple. */
export function enteroAzar(max: number): number {
  if (max <= 1) return 0
  const tope = Math.floor(0x1_0000_0000 / max) * max
  const caja = new Uint32Array(1)
  do {
    crypto.getRandomValues(caja)
  } while (caja[0] >= tope)
  return caja[0] % max
}

/** Decimal uniforme en [min, max). */
export function decimalAzar(min: number, max: number): number {
  return min + (enteroAzar(1_000_000) / 1_000_000) * (max - min)
}
