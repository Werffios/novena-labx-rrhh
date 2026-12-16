import { useEffect, useState } from "react"
import { AnimatePresence, motion, useIsPresent } from "motion/react"
import { Estrella, Velitas } from "@/components/imprenta/Grabados"
import { Filete, Orla, Vineta } from "@/components/imprenta/Ornamentos"
import { Button } from "@/components/ui/button"
import { callarVoz, efecto, hablar } from "@/lib/audio"
import { rafaga } from "@/lib/confeti"
import { useControles } from "@/lib/controles"
import { CURVA, DUR } from "@/lib/movimiento"

import { reloj } from "@/lib/reloj"

const CUENTA = 10

type Paso = "gracias" | "foto" | "creditos"
const PASOS: Paso[] = ["gracias", "foto", "creditos"]

export function Cierre() {
  const presente = useIsPresent()
  const [paso, setPaso] = useState<Paso>("gracias")
  // `null`: el marco está listo, pero la cuenta no ha empezado.
  const [cuenta, setCuenta] = useState<number | null>(null)
  const i = PASOS.indexOf(paso)

  useEffect(() => {
    if (!presente || cuenta === null || cuenta === 0) return
    const espera = new AbortController()
    void reloj.esperar(1000, espera.signal).then((listo) => {
      if (!listo) return
      setCuenta(cuenta - 1)
      if (cuenta === 1) {
        efecto("campanitas")
        rafaga(0.5, 0.3)
      } else if (cuenta <= 6) efecto("reloj")
    })
    return () => espera.abort()
  }, [cuenta, presente])

  useEffect(() => {
    if (paso !== "creditos") return
    void hablar("despedida")
    return () => callarVoz("despedida")
  }, [paso])

  const seguir = () => {
    if (paso === "foto" && cuenta === null) setCuenta(CUENTA)
    else if (paso === "foto" && cuenta !== 0) return
    else if (i < PASOS.length - 1) setPaso(PASOS[i + 1])
    else return false
  }

  useControles(
    {
      siguiente: seguir,
      accion: seguir,
      anterior: () => {
        if (i === 0) return false
        setCuenta(null)
        setPaso(PASOS[i - 1])
      },
    },
    presente
  )

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.section
        key={paso}
        className="absolute inset-0"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: DUR.base }}
      >
        {paso === "gracias" && (
          <div className="flex h-full items-center gap-25 px-30">
            <Velitas className="h-190 shrink-0 text-tinta" />
            <div>
              <h1 className="font-titulo text-portada">Gracias</h1>
              <Filete tipo="triple" className="mt-10 w-130 text-carmin" />
              <p className="mt-12 max-w-200 text-lectura">
                por rezar, por cantar y por jugar con nosotros. Quédense un
                momento, que falta la foto.
              </p>
              <Button className="mt-14" onClick={seguir}>
                Vamos a la foto
              </Button>
            </div>
          </div>
        )}

        {paso === "foto" && <Foto cuenta={cuenta} seguir={seguir} />}

        {paso === "creditos" && (
          <div className="flex h-full items-center justify-between px-30">
            <div>
              <h1 className="font-titulo-sc text-portada">
                LabX <span className="font-titulo italic">&amp;</span> RRHH
              </h1>
              <Filete tipo="triple" className="mt-10 w-130 text-carmin" />
              <p className="mt-12 font-titulo text-subtitulo italic">
                Novena de Aguinaldos, día tercero
              </p>
              <p className="mt-4 text-lectura">
                Viernes 18 de diciembre de 2026
              </p>
              <Vineta className="mt-14 h-20" />
            </div>
            <Estrella className="h-180 shrink-0 text-carmin" />
          </div>
        )}
      </motion.section>
    </AnimatePresence>
  )
}

function Foto({
  cuenta,
  seguir,
}: {
  cuenta: number | null
  seguir: () => void
}) {
  return (
    <div className="absolute inset-11 grid place-items-center border-3 border-tinta text-carmin">
      <Orla className="absolute inset-x-12 top-6" />
      <Orla className="absolute inset-x-12 bottom-6" />
      <Orla vertical className="absolute inset-y-18 left-6" />
      <Orla vertical className="absolute inset-y-18 right-6" />

      {cuenta === null ? (
        <div className="text-center text-tinta">
          <h1 className="font-titulo text-portada">Todos a la foto</h1>
          <p className="mt-10 text-lectura italic">
            Los de atrás, de pie. Los de adelante, sentados.
          </p>
          <Button className="mt-12" onClick={seguir}>
            Iniciar cuenta de 10 segundos
          </Button>
        </div>
      ) : cuenta > 0 ? (
        <motion.p
          key={cuenta}
          role="timer"
          className="font-titulo text-cuenta text-tinta"
          initial={{ opacity: 0, scale: 1.25 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: DUR.base, ease: CURVA.sello }}
        >
          {cuenta}
        </motion.p>
      ) : (
        <h1 className="font-titulo text-portada text-tinta">Quietos ahí</h1>
      )}
    </div>
  )
}
