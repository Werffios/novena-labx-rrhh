import { useState } from "react"
import { AnimatePresence, useIsPresent } from "motion/react"
import { Estrella } from "@/components/imprenta/Grabados"
import { Filete, Manicula, Orla } from "@/components/imprenta/Ornamentos"
import { comoOpciones, Sorteo } from "@/components/ruleta/Sorteo"
import { Tarjeta } from "@/components/ruleta/Tarjeta"
import { useSorteo } from "@/components/ruleta/useSorteo"
import { Button } from "@/components/ui/button"
import { efecto, hablar } from "@/lib/audio"
import { reloj } from "@/lib/reloj"
import { rafaga } from "@/lib/confeti"
import { useControles } from "@/lib/controles"
import { disponibles, nombreCorto } from "@/lib/nombres"
import type { Parte } from "@/lib/texto"
import { cn } from "@/lib/utils"
import { useJuego } from "@/store/juego"

const CUANTAS = ["", "una", "dos", "tres", "cuatro", "cinco", "seis", "siete"]

export function Lectores({ partes }: { partes: Parte[] }) {
  const presente = useIsPresent()
  const nombres = useJuego((s) => s.lectores)
  const asignaciones = useJuego((s) => s.asignaciones)
  const { asignar, liberar, irA, irAParte } = useJuego.getState()

  const enJuego = () =>
    comoOpciones(disponibles(nombres, useJuego.getState().usados))
  // La ruleta no cambia mientras la estampita está a la vista.
  const { ref, opciones, setOpciones, girando, sortear } = useSorteo(enJuego)
  const [elegido, setElegido] = useState<{
    nombre: string
    parte: Parte
  } | null>(null)

  const conLector = partes.filter((p) => p.lector)
  const pendientes = conLector.filter((p) => !asignaciones[p.id])
  const turno = elegido?.parte ?? pendientes[0]

  const girar = (parte: Parte | undefined = pendientes[0]) => {
    if (girando || !parte) return
    setElegido(null)
    void sortear(enJuego(), async ({ etiqueta: nombre }, signal) => {
      const sono = await hablar("elegido")
      if (!(await reloj.esperar(sono ? 0 : 350, signal))) return
      asignar(parte.id, nombre)
      setElegido({ nombre, parte })
      efecto("campanitas")
      efecto("aplausos", 0.6)
      rafaga(0.5, 0.35)
    })
  }

  const cerrar = () => {
    if (!elegido) return false
    setElegido(null)
    setOpciones(enJuego())
  }

  const otraVez = () => {
    if (!elegido) return
    liberar(elegido.parte.id)
    girar(elegido.parte)
  }

  // Con la ruleta en marcha ninguna tecla hace nada; si no, primero se cierra
  // la estampita, luego se gira, y al final se pasa a la novena.
  const paso = () => {
    if (girando) return
    if (elegido) return cerrar()
    if (pendientes.length === 0 || nombres.length === 0) return false
    girar()
  }
  useControles(
    {
      accion: () => {
        if (paso() === false) irAParte(0, 1)
      },
      siguiente: paso,
      anterior: () => (elegido ? cerrar() : girando ? undefined : false),
      cerrar,
    },
    presente
  )

  if (nombres.length === 0) {
    return (
      <section className="absolute inset-0 flex flex-col justify-center gap-12 px-40">
        <Filete tipo="triple" className="w-75 text-carmin" />
        <h1 className="max-w-300 font-titulo text-titulo">
          Todavía no hay lectores voluntarios
        </h1>
        <div className="flex gap-8">
          <Button onClick={() => irA("inscripcion")}>Elegir lectores</Button>
          <Button variant="outline" onClick={() => irAParte(0, 1)}>
            Continuar sin sorteo
          </Button>
        </div>
      </section>
    )
  }

  return (
    <section className="absolute inset-0 overflow-clip">
      <div className="absolute inset-y-22 left-25 flex w-176 flex-col">
        <h1 className="font-titulo text-titulo">¿Quién lee?</h1>
        <Filete className="mt-6 text-carmin" />

        <ol className="mt-6">
          {partes.map((parte) => {
            const actual = parte.id === turno?.id
            const lector = asignaciones[parte.id]
            return (
              <li
                key={parte.id}
                className={cn(
                  "relative flex h-21 items-baseline gap-3 pt-5 text-nota",
                  actual && "text-carmin"
                )}
              >
                {actual && (
                  <Manicula className="absolute top-7 -left-18 h-8 text-carmin" />
                )}
                <span className="whitespace-nowrap">{parte.corto}</span>
                <span
                  aria-hidden
                  className="mx-1 flex-1 border-b-4 border-dotted border-current"
                />
                <span className="min-w-0 truncate font-titulo italic">
                  {!parte.lector
                    ? "todos"
                    : lector
                      ? nombreCorto(lector, 17)
                      : actual
                        ? "¿quién?"
                        : ""}
                </span>
              </li>
            )
          })}
        </ol>

        <div className="mt-auto flex items-center gap-8">
          {pendientes.length > 0 ? (
            <>
              <Button disabled={girando || !!elegido} onClick={() => girar()}>
                {girando
                  ? "Sorteando…"
                  : opciones.length > 16
                    ? "Gira la tómbola"
                    : "Gira la ruleta"}
              </Button>
              <p className="text-rotulo-lg italic">
                {pendientes.length === 1
                  ? "Falta una lectura"
                  : `Faltan ${CUANTAS[pendientes.length] ?? pendientes.length} lecturas`}
              </p>
            </>
          ) : (
            <Button onClick={() => irAParte(0, 1)}>Empezar la novena</Button>
          )}
        </div>
      </div>

      <Sorteo ref={ref} opciones={opciones} girando={girando} />

      <AnimatePresence>
        {elegido && (
          <Estampita
            key={`${elegido.parte.id}-${elegido.nombre}`}
            nombre={elegido.nombre}
            parte={elegido.parte.titulo}
            ultima={pendientes.length === 0}
            alSeguir={cerrar}
            alRepetir={otraVez}
          />
        )}
      </AnimatePresence>
    </section>
  )
}

function Estampita({
  nombre,
  parte,
  ultima,
  alSeguir,
  alRepetir,
}: {
  nombre: string
  parte: string
  ultima: boolean
  alSeguir: () => void
  alRepetir: () => void
}) {
  return (
    <Tarjeta titulo={`${nombre} lee: ${parte}`} className="w-260 p-8">
      <div className="flex flex-col items-center border-3 border-carmin px-12 pt-7 pb-11 text-center">
        <Orla className="w-full text-carmin" />
        <Estrella className="mt-4 h-44 text-tinta" />
        <p
          className={cn(
            "mt-5 font-titulo-sc text-balance",
            nombre.length > 28
              ? "text-subtitulo break-words"
              : nombre.length > 15
                ? "text-titulo break-words"
                : "text-titulo-lg"
          )}
        >
          {nombre}
        </p>
        <Filete tipo="triple" className="mt-8 w-75 text-carmin" />
        <p className="mt-7 text-nota italic">lee</p>
        <p className="font-titulo text-lectura leading-none">{parte}</p>
        <div className="mt-10 flex gap-6">
          <Button onClick={alSeguir}>
            {ultima ? "Ya están todas" : "Siguiente parte"}
          </Button>
          <Button variant="outline" onClick={alRepetir}>
            Volver a girar
          </Button>
        </div>
      </div>
    </Tarjeta>
  )
}
