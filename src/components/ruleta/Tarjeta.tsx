import { motion, useReducedMotion } from "motion/react"
import { CURVA, DUR, RESORTE } from "@/lib/movimiento"
import { cn } from "@/lib/utils"

/**
 * Papel que cae sobre la escena: la estampita de quien lee y la boleta de los
 * aguinaldos. Se separa del fondo con una hoja debajo, no con sombra.
 */
export function Tarjeta({
  titulo,
  className,
  children,
}: {
  titulo: string
  className?: string
  children: React.ReactNode
}) {
  const reducido = useReducedMotion()
  return (
    <motion.div
      className="absolute inset-0 z-10 grid place-items-center bg-tinta/25"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: DUR.base }}
    >
      <motion.div
        role="dialog"
        aria-label={titulo}
        className="relative"
        initial={reducido ? { opacity: 0 } : { y: -1250, rotate: -11 }}
        animate={reducido ? { opacity: 1 } : { y: 0, rotate: -1.5 }}
        exit={
          reducido
            ? { opacity: 0 }
            : {
                y: 1250,
                rotate: 7,
                transition: { duration: DUR.caida, ease: CURVA.caida },
              }
        }
        transition={reducido ? { duration: DUR.fundido } : RESORTE.tarjeta}
      >
        <div className="absolute inset-0 translate-x-1 translate-y-1 border-3 border-tinta bg-papel-sombra" />
        <div
          className={cn("relative border-3 border-tinta bg-papel", className)}
          aria-live="polite"
        >
          {children}
        </div>
      </motion.div>
    </motion.div>
  )
}
