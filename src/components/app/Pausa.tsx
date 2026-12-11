import { motion } from "motion/react"
import { Farol } from "@/components/imprenta/Grabados"
import { Orla } from "@/components/imprenta/Ornamentos"
import { useControles } from "@/lib/controles"
import { DUR } from "@/lib/movimiento"

/** Papel con ornamento, para cuando la sala debe mirar a otro lado. */
export function Pausa({ alCerrar }: { alCerrar: () => void }) {
  useControles({
    siguiente: alCerrar,
    anterior: alCerrar,
    accion: alCerrar,
    cerrar: alCerrar,
  })

  return (
    <motion.div
      className="absolute inset-0 z-20 grid place-items-center bg-papel"
      onClick={alCerrar}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: DUR.base }}
    >
      <Orla className="absolute inset-x-25 top-15 text-carmin" />
      <Orla className="absolute inset-x-25 bottom-15 text-carmin" />
      <Farol className="h-180 text-tinta" />
      <span className="sr-only">Pausa</span>
    </motion.div>
  )
}
