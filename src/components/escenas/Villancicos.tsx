import { useEffect, useState } from "react"
import { AnimatePresence, motion, useIsPresent } from "motion/react"
import { PuntoPara, Vela } from "@/components/escenas/Puntaje"
import { Filete, Orla, Vineta } from "@/components/imprenta/Ornamentos"
import { Button } from "@/components/ui/button"
import villancicos from "@/data/villancicos.json"
import { callarVoz, efecto, hablar } from "@/lib/audio"
import { useControles } from "@/lib/controles"
import { CURVA, DUR } from "@/lib/movimiento"
import { contarDibujos } from "@/lib/texto"
import { cn } from "@/lib/utils"
import { useJuego } from "@/store/juego"

const SEGUNDOS = 30

export function Villancicos() {
  const indice = useJuego((s) => Math.min(s.villancico, villancicos.length - 1))

  useEffect(() => {
    void hablar("juego-villancicos")
    return () => callarVoz("juego-villancicos")
  }, [])

  return <Acertijo key={indice} indice={indice} />
}

/** tapada → emojis y velita corriendo → título */
type Cara = "tapada" | "emojis" | "titulo"

function Acertijo({ indice }: { indice: number }) {
  const presente = useIsPresent()
  const { irAVillancico } = useJuego.getState()
  const { id, emojis, titulo } = villancicos[indice]
  const id_ = `villancico-${id}`
  const ultimo = indice === villancicos.length - 1
  // Si ya tenía punto, se vuelve a ver resuelto y se puede corregir.
  const [cara, setCara] = useState<Cara>(() => {
    const { puntos, tarjetas } = useJuego.getState()
    if (puntos[id_] || tarjetas[id_] === "resuelta") return "titulo"
    return typeof tarjetas[id_] === "number" ? "emojis" : "tapada"
  })

  const paso = () => {
    if (cara === "tapada") {
      useJuego.getState().guardarTarjeta(id_, SEGUNDOS)
      setCara("emojis")
    } else if (cara === "emojis") {
      useJuego.getState().guardarTarjeta(id_, "resuelta")
      setCara("titulo")
      efecto("campanitas")
    } else if (!ultimo) irAVillancico(indice + 1)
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
        irAVillancico(indice - 1)
      },
    },
    presente
  )

  return (
    <section className="absolute inset-0 flex flex-col px-30 pt-22 pb-22">
      <div className="flex items-end justify-between">
        <h1 className="font-titulo text-titulo">Adivina el villancico</h1>
        <p className="text-nota italic">
          {indice + 1} de {villancicos.length}
        </p>
      </div>
      <Filete className="mt-6 text-carmin" />

      <div className="mt-14 flex min-h-0 flex-1 gap-20">
        <div className="relative flex-1 [perspective:2400px]">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={cara}
              className="absolute inset-0 flex flex-col items-center justify-center border-4 border-tinta bg-papel p-10 text-center"
              initial={{ rotateY: 90 }}
              animate={{ rotateY: 0 }}
              exit={{ rotateY: -90 }}
              transition={{ duration: DUR.base, ease: CURVA.sello }}
            >
              {cara === "tapada" && <Dorso />}
              {cara === "emojis" && (
                <p
                  role="img"
                  aria-label="Acertijo en emojis"
                  className={cn(
                    "font-emoji whitespace-nowrap",
                    contarDibujos(emojis) > 4 ? "text-portada" : "text-acertijo"
                  )}
                >
                  {emojis}
                </p>
              )}
              {cara === "titulo" && (
                <>
                  <p className="font-emoji text-titulo">{emojis}</p>
                  <p className="mt-10 max-w-250 font-titulo text-titulo-lg text-balance text-carmin">
                    {titulo}
                  </p>
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        <aside className="flex w-100 shrink-0 flex-col justify-between">
          {cara === "titulo" ? (
            <PuntoPara id={id_} />
          ) : (
            <Vela id={id_} segundos={SEGUNDOS} corriendo={cara === "emojis"} />
          )}
          <Button
            variant={cara === "titulo" ? "link" : "default"}
            size={cara === "titulo" ? "texto" : "default"}
            className={cara === "titulo" ? "self-start" : "w-full"}
            onClick={() => {
              if (paso() === false) useJuego.getState().irA("menu")
            }}
          >
            {cara === "tapada"
              ? "Voltear"
              : cara === "emojis"
                ? "Mostrar cuál es"
                : ultimo
                  ? "Volver a los juegos"
                  : "El que sigue"}
          </Button>
        </aside>
      </div>
    </section>
  )
}

function Dorso() {
  return (
    <div className="absolute inset-8 flex flex-col items-center justify-between border-3 border-carmin py-8 text-carmin">
      <Orla className="w-full px-8" />
      <Vineta className="h-50" />
      <Orla className="w-full px-8" />
    </div>
  )
}
