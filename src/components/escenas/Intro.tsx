import { useEffect, useEffectEvent } from "react"
import { motion, useIsPresent } from "motion/react"
import { Pesebre } from "@/components/imprenta/Grabados"
import { Filete, Vineta } from "@/components/imprenta/Ornamentos"
import { callarVoz, hablar } from "@/lib/audio"
import { reloj } from "@/lib/reloj"
import { useControles } from "@/lib/controles"
import { CURVA } from "@/lib/movimiento"
import { cn } from "@/lib/utils"
import { useJuego } from "@/store/juego"

/** Sin intro.mp3, lo que dura la portadilla antes de pasar sola. */
const ESPERA_SIN_VOZ = 7000

type Tinta = "tinta" | "carmin"

/** La portadilla se imprime en dos pasadas: primero el negro, luego el rojo. */
export function Intro() {
  const presente = useIsPresent()
  const avanzar = useJuego((s) => s.avanzar)
  useControles({ accion: avanzar }, presente)

  const alTerminar = useEffectEvent(() => {
    if (useJuego.getState().escena === "intro") avanzar()
  })

  useEffect(() => {
    const espera = new AbortController()
    void hablar("intro")
      .then((sonó) => reloj.esperar(sonó ? 0 : ESPERA_SIN_VOZ, espera.signal))
      .then((listo) => {
        if (listo) alTerminar()
      })
    return () => {
      espera.abort()
      callarVoz("intro")
    }
  }, [])

  return (
    <section className="absolute inset-0">
      <Plancha tinta="tinta" espera={0.7} />
      <Plancha tinta="carmin" espera={1.6} />
    </section>
  )
}

function Plancha({ tinta, espera }: { tinta: Tinta; espera: number }) {
  const de = (t: Tinta) => cn(t !== tinta && "invisible")
  const roja = tinta === "carmin"
  return (
    <motion.div
      aria-hidden={roja}
      className={cn(
        "absolute inset-0 flex items-center gap-20 px-30",
        roja ? "text-carmin" : "text-tinta"
      )}
      initial={{ opacity: 0, scale: 1.035 }}
      // El rojo queda un pelo corrido, como en un pliego de verdad.
      animate={{ opacity: 1, scale: 1, x: roja ? 3 : 0, y: roja ? -2 : 0 }}
      transition={{ delay: espera, duration: 0.34, ease: CURVA.sello }}
    >
      <Pesebre className={cn("h-190 shrink-0", de("tinta"))} />
      <div className="flex flex-col">
        <p className="font-titulo text-portada">
          <span className={de("carmin")}>D</span>
          <span className={de("tinta")}>ía</span>
          <br />
          <span className={de("carmin")}>t</span>
          <span className={de("tinta")}>ercero</span>
        </p>
        <Filete tipo="triple" className={cn("mt-12 w-130", de("carmin"))} />
        <p
          className={cn("mt-10 font-titulo text-subtitulo italic", de("tinta"))}
        >
          de la Novena de Aguinaldos
        </p>
        <p className={cn("mt-8 font-titulo-sc text-subtitulo", de("tinta"))}>
          LabX <span className="font-titulo italic">&amp;</span> RRHH
        </p>
        <p className={cn("rotulo mt-4", de("tinta"))}>
          Viernes 18 de diciembre de 2026
        </p>
        <Vineta className={cn("mt-12 h-18 self-start", de("carmin"))} />
      </div>
    </motion.div>
  )
}
