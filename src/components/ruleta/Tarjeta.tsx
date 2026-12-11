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
      role="dialog"
      aria-label={titulo}
      className="absolute z-10"
      style={{ left: "50%", top: "50%", translate: "-50% -50%" }}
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
  )
}
