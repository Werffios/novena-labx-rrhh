/**
 * Convierte el Markdown de src/content/novena en páginas del tamaño de la
 * columna de lectura. La letra nunca se encoge: si no cabe, pasa la página.
 */
export interface Parte {
  id: string
  orden: number
  titulo: string
  /** Para la lista de lectores, que es angosta. */
  corto: string
  tipo: "oracion" | "gozos" | "villancico"
  /** `false` si la parte la dicen o cantan todos. */
  lector: boolean
  cuerpo: string
  archivo: string
}

export interface Bloque {
  clase: "parrafo" | "rubrica"
  texto: string
  capitular?: boolean
  /** Viene cortado de la página anterior: no lleva sangría. */
  continua?: boolean
}

export type Pagina =
  | { clase: "pendiente" }
  | { clase: "lectura"; bloques: Bloque[] }
  | { clase: "gozos"; estrofa: string[]; coro: string[] }
  | { clase: "villancico"; versos: string[] }

export const ANCHO_LECTURA = 1010
const ALTO_LECTURA = 790
const ANCHO_ESTROFA = 860
const ALTO_ESTROFA = 780

/** Pendiente es que no haya texto: los comentarios no cuentan. */
export const faltaTexto = (parte: Parte) => limpiar(parte.cuerpo) === ""

/** Quita los comentarios HTML, incluido el de «PEGAR TEXTO OFICIAL AQUÍ». */
function limpiar(cuerpo: string) {
  return cuerpo
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/\r\n/g, "\n")
    .trim()
}

/* ---------- Marcas dentro del texto ---------- */

export interface Trozo {
  texto: string
  cursiva: boolean
}

/** `*así*` va en cursiva. Es la única marca que se interpreta. */
export function trozos(texto: string): Trozo[] {
  return texto
    .replaceAll("**", "*")
    .split("*")
    .map((t, i) => ({ texto: t, cursiva: i % 2 === 1 }))
    .filter((t) => t.texto !== "")
}

/** La capitular arrastra el signo de apertura: «¡Oh…» → «¡O». */
export function separarCapitular(texto: string): [string, string] {
  const inicio = /^[*«¡¿—"“]*\p{L}/u.exec(texto)?.[0] ?? ""
  return [inicio.replaceAll("*", ""), texto.slice(inicio.length)]
}

/** Corta por frases, sin partir una cursiva en dos. */
function frases(texto: string): string[] {
  const crudas = texto.match(/[^.!?…]+[.!?…]+[»”")\]]*\s*|[^.!?…]+$/g) ?? [
    texto,
  ]
  const salida: string[] = []
  let abierta = false
  for (const frase of crudas) {
    if (abierta) salida[salida.length - 1] += frase
    else salida.push(frase)
    const marcas = salida[salida.length - 1].split("*").length - 1
    abierta = marcas % 2 === 1
  }
  return salida
}

/* ---------- Medición ---------- */

function crearMedidor(ancho: number) {
  const caja = document.createElement("div")
  caja.lang = "es"
  Object.assign(caja.style, {
    position: "absolute",
    visibility: "hidden",
    display: "flow-root",
    width: `${ancho}px`,
  })
  document.body.append(caja)
  return caja
}

function nodoBloque(bloque: Bloque): HTMLElement {
  const p = document.createElement("p")
  p.className = claseBloque(bloque)
  let texto = bloque.texto
  if (bloque.capitular) {
    const [letra, resto] = separarCapitular(texto)
    const capitular = document.createElement("span")
    capitular.className = "capitular"
    capitular.textContent = letra
    p.append(capitular)
    texto = resto
  }
  for (const trozo of trozos(texto)) {
    const nodo = document.createElement(trozo.cursiva ? "em" : "span")
    nodo.textContent = trozo.texto
    p.append(nodo)
  }
  return p
}

export function claseBloque(bloque: Bloque) {
  if (bloque.clase === "rubrica") return "rubrica"
  return bloque.capitular ? "parrafo con-capitular" : "parrafo"
}

/* ---------- Paginación ---------- */

function leerBloques(cuerpo: string): Bloque[] {
  let faltaCapitular = true
  return limpiar(cuerpo)
    .split(/\n\s*\n/)
    .map((crudo): Bloque => {
      const esRubrica = /^\s*(>|#)/.test(crudo)
      const texto = crudo
        .replace(/^\s*(>|#+)\s?/gm, "")
        .replace(/\s*\n\s*/g, " ")
        .trim()
      if (esRubrica) return { clase: "rubrica", texto }
      const capitular = faltaCapitular
      faltaCapitular = false
      return { clase: "parrafo", texto, capitular }
    })
    .filter((b) => b.texto !== "")
}

function repartir(
  bloques: Bloque[],
  cabe: (pagina: Bloque[]) => boolean
): Bloque[][] {
  const paginas: Bloque[][] = [[]]

  for (const bloque of bloques) {
    let resto =
      bloque.clase === "parrafo" ? frases(bloque.texto) : [bloque.texto]
    let primero = true

    while (resto.length > 0) {
      const pagina = paginas[paginas.length - 1]
      const conFrases = (n: number): Bloque => ({
        ...bloque,
        texto: resto.slice(0, n).join("").trimEnd(),
        capitular: bloque.capitular && primero,
        continua: !primero,
      })

      let n = 0
      while (n < resto.length && cabe([...pagina, conFrases(n + 1)])) n++

      if (n === 0 && pagina.length > 0) {
        paginas.push([])
        continue
      }
      if (n === 0) {
        // Una sola frase más alta que la página: se corta entre palabras.
        const palabras = resto[0].split(" ")
        if (palabras.length < 2) {
          n = 1
        } else {
          let k = palabras.length - 1
          const prueba = (hasta: number): Bloque => ({
            ...conFrases(1),
            texto: palabras.slice(0, hasta).join(" "),
          })
          while (k > 1 && !cabe([prueba(k)])) k--
          resto = [
            palabras.slice(0, k).join(" "),
            palabras.slice(k).join(" "),
            ...resto.slice(1),
          ]
          n = 1
        }
      }

      pagina.push(conFrases(n))
      resto = resto.slice(n)
      primero = false
      if (resto.length > 0) paginas.push([])
    }
  }
  return paginas.filter((p) => p.length > 0)
}

function paginarLectura(cuerpo: string): Pagina[] {
  const caja = crearMedidor(ANCHO_LECTURA)
  try {
    const bloques = leerBloques(cuerpo)
    const conAlto = (maximo: number) =>
      repartir(bloques, (pagina) => {
        caja.replaceChildren(...pagina.map(nodoBloque))
        return caja.offsetHeight <= maximo
      })

    let mejor = conAlto(ALTO_LECTURA)
    // Reparte parejo: evita una última página con una sola línea suelta.
    if (mejor.length > 1) {
      let bajo = ALTO_LECTURA * 0.5
      let alto = ALTO_LECTURA
      for (let i = 0; i < 6; i++) {
        const medio = (bajo + alto) / 2
        const intento = conAlto(medio)
        if (intento.length <= mejor.length) {
          mejor = intento
          alto = medio
        } else bajo = medio
      }
    }
    return mejor.map((b) => ({ clase: "lectura", bloques: b }))
  } finally {
    caja.remove()
  }
}

/** Estrofas y coro. Cada `## Coro` o `## Estrofa` abre una sección. */
function leerVersos(cuerpo: string): { coro: string[]; estrofas: string[][] } {
  const texto = limpiar(cuerpo)
  let coro: string[] = []
  const estrofas: string[][] = []
  const versos = (t: string) =>
    t
      .split("\n")
      .map((v) => v.trim())
      .filter(Boolean)

  if (/^#/m.test(texto)) {
    for (const seccion of texto.split(/^#+\s*/m).filter((s) => s.trim())) {
      const [titulo, ...resto] = seccion.split("\n")
      const lineas = versos(resto.join("\n"))
      if (/^coro/i.test(titulo)) coro = lineas
      else if (lineas.length) estrofas.push(lineas)
    }
  } else {
    estrofas.push(...texto.split(/\n\s*\n/).map(versos))
  }
  return { coro, estrofas }
}

function partirEstrofa(versos: string[], caja: HTMLElement): string[][] {
  const cabe = (v: string[]) => {
    caja.replaceChildren(
      ...v.map((texto) => {
        const p = document.createElement("p")
        p.className = "verso"
        p.textContent = texto.replaceAll("*", "")
        return p
      })
    )
    return caja.offsetHeight <= ALTO_ESTROFA
  }
  if (versos.length < 2 || cabe(versos)) return [versos]
  const mitad = Math.ceil(versos.length / 2)
  return [
    ...partirEstrofa(versos.slice(0, mitad), caja),
    ...partirEstrofa(versos.slice(mitad), caja),
  ]
}

function paginarVersos(parte: Parte): Pagina[] {
  const caja = crearMedidor(ANCHO_ESTROFA)
  try {
    const { coro, estrofas } = leerVersos(parte.cuerpo)
    if (parte.tipo === "villancico") {
      return [...(coro.length ? [coro] : []), ...estrofas]
        .flatMap((e) => partirEstrofa(e, caja))
        .map((versos) => ({ clase: "villancico", versos }))
    }
    return estrofas.flatMap((estrofa) => {
      const pedazos = partirEstrofa(estrofa, caja)
      return pedazos.map((versos, i): Pagina => ({
        clase: "gozos",
        estrofa: versos,
        // Si la estrofa quedó en dos páginas, el coro responde al final.
        coro: i === pedazos.length - 1 ? coro : [],
      }))
    })
  } finally {
    caja.remove()
  }
}

/** Necesita el DOM y las fuentes ya cargadas. */
export function paginar(parte: Parte): Pagina[] {
  if (faltaTexto(parte)) return [{ clase: "pendiente" }]
  const paginas =
    parte.tipo === "oracion"
      ? paginarLectura(parte.cuerpo)
      : paginarVersos(parte)
  return paginas.length > 0 ? paginas : [{ clase: "pendiente" }]
}

/** Un emoji puede ser varios caracteres: se cuentan los que se ven. */
export function contarDibujos(texto: string): number {
  return [...new Intl.Segmenter("es").segment(texto)].length
}
