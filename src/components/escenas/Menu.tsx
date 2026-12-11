import { useIsPresent } from "motion/react"
import { Filete, Vineta } from "@/components/imprenta/Ornamentos"
import aguinaldos from "@/data/aguinaldos.json"
import trivia from "@/data/trivia.json"
import villancicos from "@/data/villancicos.json"
import { useControles } from "@/lib/controles"
import {
  contarPuntos,
  resumirMarcador,
  useJuego,
  type Escena,
} from "@/store/juego"

const ENTRADAS: { escena: Escena; nombre: string; nota: string }[] = [
  {
    escena: "aguinaldos",
    nombre: "Ruleta de aguinaldos",
    nota: `${aguinaldos.length} juegos`,
  },
  {
    escena: "villancicos",
    nombre: "Adivina el villancico",
    nota: `${villancicos.length} acertijos`,
  },
  {
    escena: "trivia",
    nombre: "Trivia navideña",
    nota: `${trivia.length} preguntas`,
  },
]

export function Menu() {
  const presente = useIsPresent()
  const puntos = useJuego((s) => s.puntos)
  const { irA, avanzar } = useJuego.getState()
  const tabla = contarPuntos(puntos)
  useControles({ accion: avanzar }, presente)

  return (
    <section className="absolute inset-0 flex flex-col px-30 pt-25 pb-25">
      <div className="flex items-end justify-between gap-12">
        <h1 className="font-titulo text-portada whitespace-nowrap">
          Los juegos
        </h1>
        <button
          type="button"
          onClick={() => irA("marcador")}
          className="flex flex-col items-end gap-2 pb-4 text-right hover:text-carmin"
        >
          <span className="font-titulo-sc text-subtitulo">El marcador</span>
          {tabla.length > 0 && (
            <span className="text-nota text-carmin italic">
              {resumirMarcador(tabla)}
            </span>
          )}
        </button>
      </div>
      <Filete className="mt-10 text-tinta" />

      <ol className="mt-12 flex flex-1 flex-col justify-evenly">
        {ENTRADAS.map(({ escena, nombre, nota }) => (
          <li key={escena}>
            <button
              type="button"
              onClick={() => irA(escena)}
              className="flex w-full items-baseline gap-6 text-left hover:text-carmin"
            >
              <span className="font-titulo text-titulo whitespace-nowrap">
                {nombre}
              </span>
              <span
                aria-hidden
                className="flex-1 border-b-6 border-dotted border-current"
              />
              <span className="text-lectura whitespace-nowrap italic">
                {nota}
              </span>
            </button>
          </li>
        ))}
      </ol>
      <Vineta className="mt-6 h-16 self-start" />
    </section>
  )
}
