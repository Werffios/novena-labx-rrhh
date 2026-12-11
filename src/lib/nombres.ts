const LARGO_MAXIMO = 48

/** Quita viñetas o números de una lista pegada, y espacios de más. */
export function limpiarNombre(crudo: string): string {
  return crudo
    .replace(/^\s*(?:[-–—•*·]+|\d+\s*[.)-])\s*/, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, LARGO_MAXIMO)
    .trim()
}

/** Clave para comparar: sin mayúsculas ni tildes. La ñ sí distingue. */
export function claveNombre(nombre: string): string {
  return nombre
    .normalize("NFD")
    .replace(/[̀-̂̄-ͯ]/g, "")
    .normalize("NFC")
    .toLocaleLowerCase("es")
}

export function separarLista(texto: string): string[] {
  return texto.split(/\r?\n/).map(limpiarNombre).filter(Boolean)
}

/** Versión para espacios angostos: «Ana María Restrepo» → «Ana María R.» */
export function nombreCorto(nombre: string, maximo: number): string {
  if (nombre.length <= maximo) return nombre
  const partes = nombre.split(" ")
  for (let i = partes.length - 1; i > 0; i--) {
    const corto = `${partes.slice(0, i).join(" ")} ${partes[i][0]}.`
    if (corto.length <= maximo) return corto
  }
  if (partes[0].length <= maximo) return partes[0]
  return `${partes[0].slice(0, maximo - 1)}…`
}

/** Quienes faltan por salir. Si ya salieron todos, vuelven a entrar. */
export function disponibles(nombres: string[], usados: string[]): string[] {
  const faltan = nombres.filter((n) => !usados.includes(n))
  return faltan.length > 0 ? faltan : nombres
}

const ordenar = new Intl.Collator("es", { sensitivity: "base" })
export function alfabetico(nombres: string[]): string[] {
  return [...nombres].sort(ordenar.compare)
}
