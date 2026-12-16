import { useEffect, useState } from "react"
import { useIsPresent } from "motion/react"
import { PuntoPara, Sello, Vela } from "@/components/escenas/Puntaje"
import { Filete } from "@/components/imprenta/Ornamentos"
import { Button } from "@/components/ui/button"
import preguntas from "@/data/trivia.json"
import { callarVoz, efecto, hablar } from "@/lib/audio"
import { useControles } from "@/lib/controles"
import { cn } from "@/lib/utils"
import { useJuego } from "@/store/juego"

const SEGUNDOS = 20

export function Trivia() {
  const indice = useJuego((s) => Math.min(s.pregunta, preguntas.length - 1))

  useEffect(() => {
    void hablar("juego-trivia")
    return () => callarVoz("juego-trivia")
  }, [])

  return <Pregunta key={indice} indice={indice} />
}

/** leyendo → velita corriendo → respuesta sellada */
type Fase = "leyendo" | "pensando" | "respuesta"

function Pregunta({ indice }: { indice: number }) {
  const presente = useIsPresent()
  const { irAPregunta } = useJuego.getState()
  const { id, pregunta, opciones, correcta } = preguntas[indice]
  const id_ = `trivia-${id}`
  const ultima = indice === preguntas.length - 1
  const [fase, setFase] = useState<Fase>(() => {
    const { puntos, tarjetas } = useJuego.getState()
    if (puntos[id_] || tarjetas[id_] === "resuelta") return "respuesta"
    return typeof tarjetas[id_] === "number" ? "pensando" : "leyendo"
  })

  const paso = () => {
    if (fase === "leyendo") {
      useJuego.getState().guardarTarjeta(id_, SEGUNDOS)
      setFase("pensando")
    } else if (fase === "pensando") {
      useJuego.getState().guardarTarjeta(id_, "resuelta")
      setFase("respuesta")
      efecto("campanitas")
    } else if (!ultima) irAPregunta(indice + 1)
    else return false
  }

  useControles(
    {
      siguiente: paso,
      accion: () => {
        if (paso() === false) useJuego.getState().avanzar()
      },
      anterior: () => {
        if (indice === 0) return false
        irAPregunta(indice - 1)
      },
    },
    presente
  )

  return (
    <section className="absolute inset-0 flex flex-col px-30 pt-22 pb-22">
      <div className="flex min-h-0 flex-1 gap-20">
        <div className="flex min-w-0 flex-1 flex-col">
          <h1 className="min-h-52 font-titulo text-titulo text-balance">
            {pregunta}
          </h1>
          <Filete className="mt-8 text-carmin" />
          <ol className="mt-4 flex flex-1 flex-col">
            {opciones.map((opcion, i) => {
              const esta = fase === "respuesta" && i === correcta
              return (
                <li
                  key={opcion}
                  className={cn(
                    "relative flex flex-1 items-center gap-10 border-b-2 border-tinta px-6 text-lectura",
                    esta && "bg-carmin-suave"
                  )}
                >
                  <span className="w-14 font-titulo text-subtitulo text-carmin">
                    {"abcd"[i]}.
                  </span>
                  {opcion}
                  {esta && <Sello className="absolute right-6">Correcta</Sello>}
                </li>
              )
            })}
          </ol>
        </div>

        <aside className="flex w-100 shrink-0 flex-col justify-between">
          <p className="text-right text-nota italic">
            {indice + 1} de {preguntas.length}
          </p>
          {fase === "respuesta" ? (
            <PuntoPara id={id_} />
          ) : (
            <Vela
              id={id_}
              segundos={SEGUNDOS}
              corriendo={fase === "pensando"}
            />
          )}
          <Button
            variant={fase === "respuesta" ? "link" : "default"}
            size={fase === "respuesta" ? "texto" : "default"}
            className={fase === "respuesta" ? "self-start" : "w-full"}
            onClick={() => {
              if (paso() === false) useJuego.getState().irA("menu")
            }}
          >
            {fase === "leyendo"
              ? "Prender la vela"
              : fase === "pensando"
                ? "Ver la respuesta"
                : ultima
                  ? "Volver a los juegos"
                  : "La que sigue"}
          </Button>
        </aside>
      </div>
    </section>
  )
}
