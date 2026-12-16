import { useEffect, useState } from "react"
import { AnimatePresence, useIsPresent } from "motion/react"
import { Filete, Vineta } from "@/components/imprenta/Ornamentos"
import { comoOpciones, Sorteo } from "@/components/ruleta/Sorteo"
import { Tarjeta } from "@/components/ruleta/Tarjeta"
import { useSorteo } from "@/components/ruleta/useSorteo"
import { Button } from "@/components/ui/button"
import aguinaldos from "@/data/aguinaldos.json"
import { callarVoz, efecto, hablar } from "@/lib/audio"
import { reloj } from "@/lib/reloj"
import { rafaga } from "@/lib/confeti"
import { useControles } from "@/lib/controles"
import { disponibles, nombreCorto } from "@/lib/nombres"
import { cn } from "@/lib/utils"
import { useJuego, type Boleta } from "@/store/juego"

const JUEGOS = aguinaldos.map(({ id, nombre }) => ({ id, etiqueta: nombre }))

export function Aguinaldos() {
  const presente = useIsPresent()
  const nombres = useJuego((s) => s.jugadores)
  const boletas = useJuego((s) => s.boletas)
  const { guardarBoleta, irA } = useJuego.getState()

  const pareja = useJuego((s) => s.pareja)
  const setPersonas = useJuego((s) => s.elegirPareja)
  const [boleta, setBoleta] = useState<Boleta | null>(null)
  const personas = boleta?.personas ?? pareja
  // Tras una boleta, → pasa al juego siguiente y Espacio saca otra.
  const [hechas, setHechas] = useState(0)

  /** Primero quienes no han tenido boleta; nunca la misma persona dos veces. */
  const candidatos = (fuera: string[]) => {
    const otros = nombres.filter((n) => !fuera.includes(n))
    const { boletas: todas } = useJuego.getState()
    return comoOpciones(
      disponibles(
        otros,
        todas.flatMap((b) => b.personas)
      )
    )
  }
  const { ref, opciones, setOpciones, girando, sortear } = useSorteo(() =>
    personas.length === 2 ? JUEGOS : candidatos(personas)
  )

  useEffect(() => {
    void hablar("juego-aguinaldos")
    return () => callarVoz("juego-aguinaldos")
  }, [])

  const girar = () => {
    if (girando || boleta || nombres.length < 2) return
    if (personas.length < 2) {
      void sortear(candidatos(personas), async ({ etiqueta }, signal) => {
        const van = [...personas, etiqueta]
        setPersonas(van)
        efecto("campanitas")
        // Un momento para ver quién salió antes de cambiar la ruleta.
        if (!(await reloj.esperar(900, signal))) return
        setOpciones(van.length === 2 ? JUEGOS : candidatos(van))
      })
      return
    }
    void sortear(JUEGOS, async ({ id }, signal) => {
      const nueva: Boleta = {
        personas: [personas[0], personas[1]],
        aguinaldo: id,
      }
      if (!(await reloj.esperar(350, signal))) return
      guardarBoleta(nueva)
      setBoleta(nueva)
      efecto("aplausos", 0.6)
      rafaga(0.5, 0.35)
    })
  }

  const cerrar = () => {
    if (!boleta) return false
    setBoleta(null)
    setHechas((n) => n + 1)
    setOpciones(candidatos([]))
  }

  useControles(
    {
      accion: () => (boleta ? cerrar() : girar()),
      siguiente: () => {
        if (boleta) return cerrar()
        if (nombres.length < 2) return false
        if (hechas > 0 && personas.length === 0 && !girando) return false
        girar()
      },
      anterior: () => (boleta ? cerrar() : girando ? undefined : false),
      cerrar,
    },
    presente
  )

  if (nombres.length < 2) {
    return (
      <section className="absolute inset-0 flex flex-col justify-center gap-12 px-40">
        <Filete tipo="triple" className="w-75 text-carmin" />
        <h1 className="max-w-300 font-titulo text-titulo">
          Para un aguinaldo hacen falta dos personas con Juegos marcado
        </h1>
        <Button className="self-start" onClick={() => irA("inscripcion")}>
          Elegir jugadores
        </Button>
      </section>
    )
  }

  return (
    <section className="absolute inset-0 overflow-clip">
      <div className="absolute inset-y-22 left-25 flex w-176 flex-col">
        <h1 className="font-titulo text-titulo">Un aguinaldo para…</h1>
        <Filete className="mt-6 text-carmin" />

        <Renglon className="mt-20" texto={personas[0]} />
        <p className="py-4 font-titulo text-lectura italic">y</p>
        <Renglon texto={personas[1]} />
        <p className="mt-12 text-nota italic">
          {personas.length === 2
            ? "Ahora, a ver a qué juegan"
            : personas.length === 1
              ? "Falta la otra persona"
              : "Sale una persona, luego la otra, y al final el juego"}
        </p>

        <div className="mt-auto flex items-center gap-8">
          <Button disabled={girando || !!boleta} onClick={girar}>
            {girando
              ? "Sorteando…"
              : opciones.length > 16
                ? "Gira la tómbola"
                : "Gira la ruleta"}
          </Button>
          {boletas.length > 0 && (
            <p className="text-nota italic">
              {boletas.length === 1
                ? "Va una pareja"
                : `Van ${boletas.length} parejas`}
            </p>
          )}
        </div>
      </div>

      <Sorteo ref={ref} opciones={opciones} girando={girando} />

      <AnimatePresence>
        {boleta && (
          <BoletaImpresa
            key={boletas.length}
            boleta={boleta}
            numero={boletas.length}
            alCerrar={cerrar}
          />
        )}
      </AnimatePresence>
    </section>
  )
}

/** Línea de formulario: en blanco hasta que sale un nombre. */
function Renglon({ texto, className }: { texto?: string; className?: string }) {
  return (
    <p
      className={cn(
        "flex h-25 items-end border-b-4 border-tinta pb-2 font-titulo text-subtitulo whitespace-nowrap",
        texto && texto.length > 20 && "text-lectura",
        className
      )}
    >
      {texto && nombreCorto(texto, 26)}
    </p>
  )
}

function BoletaImpresa({
  boleta,
  numero,
  alCerrar,
}: {
  boleta: Boleta
  numero: number
  alCerrar: () => void
}) {
  const juego = aguinaldos.find((a) => a.id === boleta.aguinaldo)
  const largo = Math.max(...boleta.personas.map((p) => p.length))
  return (
    <Tarjeta titulo="Boleta de aguinaldo" className="flex w-380">
      {/* Talón */}
      <div className="flex w-75 shrink-0 flex-col items-center justify-between border-r-6 border-dotted border-tinta bg-carmin-suave py-14">
        <p className="rotulo">Boleta</p>
        <p className="font-titulo text-portada text-carmin">{numero}</p>
        <Vineta className="h-18" />
      </div>
      <div className="flex-1 px-18 py-14">
        <p className="text-nota italic">Un aguinaldo entre</p>
        <p
          className={cn(
            "mt-3 font-titulo-sc",
            largo > 32
              ? "text-lectura leading-none break-words"
              : largo > 22
                ? "text-subtitulo break-words"
                : "text-titulo"
          )}
        >
          {boleta.personas[0]}
          <span className="font-titulo text-lectura italic"> y </span>
          <br />
          {boleta.personas[1]}
        </p>
        <Filete className="mt-8 text-carmin" />
        <p className="mt-8 font-titulo text-titulo text-carmin">
          {juego?.nombre}
        </p>
        <p className="mt-4 max-w-270 text-nota">{juego?.regla}</p>
        <div className="mt-10 flex items-center justify-between">
          <p className="rotulo">Válido hasta el 24 de diciembre</p>
          <Button onClick={alCerrar}>Entregada</Button>
        </div>
      </div>
    </Tarjeta>
  )
}
