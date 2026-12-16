import { useEffect, useState } from "react"
import { AnimatePresence, motion, useIsPresent } from "motion/react"
import {
  Estrella,
  Farol,
  Pesebre,
  Velitas,
} from "@/components/imprenta/Grabados"
import { Filete, Vineta } from "@/components/imprenta/Ornamentos"
import type { NombreAudio } from "@/data/audio"
import { Button } from "@/components/ui/button"
import { callarCancion, callarVoz, cantar, hablar, hayAudio } from "@/lib/audio"
import { useControles } from "@/lib/controles"
import { DUR } from "@/lib/movimiento"
import {
  claseBloque,
  paginar,
  separarCapitular,
  trozos,
  type Bloque,
  type Pagina,
  type Parte,
} from "@/lib/texto"
import { useJuego } from "@/store/juego"

/** Un grabado por parte. Los gozos no llevan: el coro ocupa su lugar. */
const GRABADOS = [Velitas, Estrella, Farol, Velitas, null, Pesebre, Farol]

/** La canción del coro de los gozos, para cantar encima. */
const CANCION: NombreAudio = "coro-gozos"

export function Novena({
  partes,
  indice,
}: {
  partes: Parte[]
  indice: number
}) {
  const presente = useIsPresent()
  const parte = partes[indice]
  const lector = useJuego((s) => s.asignaciones[parte.id])
  const [paginas] = useState(() => paginar(parte))
  // Al devolverse desde la parte siguiente se llega a la última página.
  const [pagina, setPagina] = useState(() =>
    Math.min(useJuego.getState().pagina, paginas.length - 1)
  )

  useEffect(() => {
    const voz = `parte-${parte.orden}` as NombreAudio
    void hablar(voz)
    return () => callarVoz(voz)
  }, [parte.orden])

  const actual = paginas[pagina]
  const conCancion =
    actual.clase === "gozos" && actual.coro.length > 0 && hayAudio(CANCION)
  // La página en que ya sonó la canción: ahí Espacio vuelve a pasar la página.
  const [sonoEn, setSonoEn] = useState<number | null>(null)
  const [cantando, setCantando] = useState(false)

  // Al cambiar de página o de escena, la canción se calla.
  useEffect(() => callarCancion, [pagina])

  const alternarCancion = () => {
    if (cantando) return callarCancion()
    setSonoEn(pagina)
    if (cantar(CANCION, () => setCantando(false))) setCantando(true)
  }

  const pasar = (n: 1 | -1) => () => {
    if (pagina + n < 0 || pagina + n >= paginas.length) return false
    setPagina(pagina + n)
    useJuego.getState().irAPagina(pagina + n)
  }
  useControles(
    {
      siguiente: pasar(1),
      anterior: pasar(-1),
      accion: () => {
        // En el coro, Espacio primero pone la canción; la segunda vez avanza.
        if (conCancion && !cantando && sonoEn !== pagina)
          return alternarCancion()
        if (pasar(1)() !== false) return
        const { irAParte, avanzar } = useJuego.getState()
        if (indice < partes.length - 1) irAParte(indice + 1, 1)
        else avanzar()
      },
    },
    presente
  )

  const Grabado = GRABADOS[indice] ?? Estrella
  const enColumna = actual.clase === "lectura" || actual.clase === "pendiente"

  return (
    <section className="absolute inset-0 px-30">
      <header className="flex h-32 items-end justify-between pb-5">
        <h1 className="font-titulo-sc text-lectura leading-none">
          {parte.titulo}
        </h1>
        {lector && (
          <p className="text-nota leading-none">
            <span className="font-rotulo tracking-rotulo">Lee:</span>{" "}
            <span className="font-titulo text-lectura leading-none italic">
              {lector}
            </span>
          </p>
        )}
      </header>
      <Filete className="text-tinta" />

      {enColumna && (
        <Grabado className="absolute bottom-40 left-30 max-h-135 w-110 text-tinta" />
      )}

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={pagina}
          className="absolute inset-x-30 top-46"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: DUR.rapido }}
        >
          <Contenido
            pagina={actual}
            parte={parte}
            cancion={
              conCancion ? { cantando, alternar: alternarCancion } : undefined
            }
          />
        </motion.div>
      </AnimatePresence>

      <Avance
        partes={partes.length}
        indice={indice}
        pagina={pagina}
        paginas={paginas.length}
      />
    </section>
  )
}

function Contenido({
  pagina,
  parte,
  cancion,
}: {
  pagina: Pagina
  parte: Parte
  cancion?: { cantando: boolean; alternar: () => void }
}) {
  switch (pagina.clase) {
    case "lectura":
      return (
        <div className="ml-auto flow-root w-252.5">
          {pagina.bloques.map((bloque, i) => (
            <BloqueLectura key={i} bloque={bloque} />
          ))}
        </div>
      )

    case "gozos":
      return (
        <div className="flex gap-20">
          <div className="w-215 pt-4">
            {pagina.estrofa.map((verso, i) => (
              <Verso key={i}>{verso}</Verso>
            ))}
          </div>
          {pagina.coro.length > 0 && (
            <div className="flex-1 self-start border-3 border-carmin bg-carmin-suave px-12 pt-9 pb-12">
              <p className="rubrica">Ahora, todos: el coro</p>
              <div className="mt-6 font-medium">
                {pagina.coro.map((verso, i) => (
                  <Verso key={i}>{verso}</Verso>
                ))}
              </div>
              {cancion && (
                <Button
                  size="sm"
                  variant={cancion.cantando ? "outline" : "default"}
                  className="mt-10"
                  aria-pressed={cancion.cantando}
                  onClick={cancion.alternar}
                >
                  {cancion.cantando
                    ? "Detener la canción"
                    : "Cantar con la canción"}
                </Button>
              )}
            </div>
          )}
        </div>
      )

    case "villancico":
      return (
        <div className="flex items-start gap-25">
          <Farol className="h-190 shrink-0 text-tinta" />
          <div className="w-215 pt-4">
            {pagina.versos.map((verso, i) => (
              <Verso key={i}>{verso}</Verso>
            ))}
          </div>
        </div>
      )

    case "pendiente":
      return (
        <div className="ml-auto w-252.5 pt-35">
          <Vineta className="h-20" />
          {parte.tipo === "villancico" ? (
            <p className="mt-10 font-titulo text-titulo-lg">
              Ahora, todos a cantar
            </p>
          ) : (
            <>
              <p className="mt-10 font-titulo text-titulo">
                Falta el texto oficial
              </p>
              <p className="rubrica mt-8">
                Se pega en {parte.archivo.replace("src/content/", "")}
              </p>
            </>
          )}
        </div>
      )
  }
}

const Marcado = ({ texto }: { texto: string }) =>
  trozos(texto).map((t, i) =>
    t.cursiva ? <em key={i}>{t.texto}</em> : <span key={i}>{t.texto}</span>
  )

// Debe coincidir con nodoBloque() de lib/texto.ts, que es la que mide.
function BloqueLectura({ bloque }: { bloque: Bloque }) {
  const [letra, resto] = bloque.capitular
    ? separarCapitular(bloque.texto)
    : ["", bloque.texto]
  return (
    <p className={claseBloque(bloque)}>
      {letra && <span className="capitular">{letra}</span>}
      <Marcado texto={resto} />
    </p>
  )
}

const Verso = ({ children }: { children: string }) => (
  <p className="verso">
    <Marcado texto={children} />
  </p>
)

/** Filete con una marca por parte; el carmín avanza con las páginas. */
function Avance({
  partes,
  indice,
  pagina,
  paginas,
}: {
  partes: number
  indice: number
  pagina: number
  paginas: number
}) {
  const avance = (indice + (pagina + 1) / paginas) / partes
  return (
    <div className="absolute inset-x-30 bottom-14">
      {paginas > 1 && (
        <p className="mb-5 text-rotulo-lg italic">
          Página {pagina + 1} de {paginas}
        </p>
      )}
      <div
        role="progressbar"
        aria-label="Avance de la novena"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(avance * 100)}
        className="relative h-5"
      >
        <div className="absolute inset-x-0 top-2 h-0.5 bg-tinta" />
        <motion.div
          className="absolute inset-x-0 top-1.5 h-1.5 origin-left bg-carmin"
          initial={false}
          animate={{ scaleX: avance }}
          transition={{ duration: DUR.base }}
        />
        {Array.from({ length: partes + 1 }, (_, i) => (
          <span
            key={i}
            className="absolute top-0 h-5 w-0.5 bg-tinta"
            style={{ left: `${(i / partes) * 100}%` }}
          />
        ))}
      </div>
    </div>
  )
}
