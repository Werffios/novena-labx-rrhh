import { useImperativeHandle, useRef } from "react"
import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
} from "motion/react"
import { Manicula } from "@/components/imprenta/Ornamentos"
import type { Opcion, SorteoProps } from "@/components/ruleta/Sorteo"
import { reloj } from "@/lib/reloj"
import { efecto } from "@/lib/audio"
import { decimalAzar } from "@/lib/azar"
import { CURVA, DUR, RESORTE } from "@/lib/movimiento"
import { nombreCorto } from "@/lib/nombres"

const R = 440
const EJE = 108
const VUELTAS = 6

const enAngulo = (radio: number, grados: number) => {
  const a = (grados * Math.PI) / 180
  return `${(radio * Math.cos(a)).toFixed(2)} ${(radio * Math.sin(a)).toFixed(2)}`
}

/** Segmento centrado en las 9 en punto, que es donde señala la manícula. */
function segmento(i: number, ancho: number) {
  const desde = 180 + i * ancho - ancho / 2
  const hasta = desde + ancho
  const grande = ancho > 180 ? 1 : 0
  return `M0 0L${enAngulo(R, desde)}A${R} ${R} 0 ${grande} 1 ${enAngulo(R, hasta)}Z`
}

/** Pocas opciones dejan espacio para partir en dos renglones. */
function renglones(etiqueta: string, total: number): string[] {
  if (total > 8 || etiqueta.length <= 15) {
    return [nombreCorto(etiqueta, total > 12 ? 17 : 16)]
  }
  const palabras = etiqueta.split(" ")
  if (palabras.length === 1) return [nombreCorto(etiqueta, 16)]
  let mejor = 1
  let menor = Infinity
  for (let k = 1; k < palabras.length; k++) {
    const largo = Math.max(
      palabras.slice(0, k).join(" ").length,
      palabras.slice(k).join(" ").length
    )
    if (largo < menor) {
      menor = largo
      mejor = k
    }
  }
  return [
    nombreCorto(palabras.slice(0, mejor).join(" "), 17),
    nombreCorto(palabras.slice(mejor).join(" "), 17),
  ]
}

/**
 * Rosetón impreso. El ganador llega decidido en `girar(indice)`; la animación
 * solo lo lleva hasta la manícula.
 */
export function Ruleta({ ref, opciones }: SorteoProps) {
  const total = opciones.length
  const ancho = 360 / total
  const giro = useMotionValue(0)
  const golpe = useMotionValue(0)
  const marca = useRef(0)
  const reducido = useReducedMotion()

  // Cada borde que pasa suena y empuja la manícula.
  useMotionValueEvent(giro, "change", (valor) => {
    const paso = Math.floor((valor + ancho / 2) / ancho)
    if (paso === marca.current) return
    marca.current = paso
    if (total < 2 || reducido) return
    efecto("tic", 0.7)
    golpe.set(7)
    void animate(golpe, 0, RESORTE.golpe)
  })

  useImperativeHandle(ref, () => ({
    async girar(indice, signal) {
      const dentro = decimalAzar(-0.25, 0.25) * ancho
      const reposo = -indice * ancho + dentro
      if (reducido) {
        giro.set(reposo)
        return
      }
      const minimo = giro.get() + VUELTAS * 360
      const destino = reposo + Math.ceil((minimo - reposo) / 360) * 360
      // Se pasa un poco, sin salir del segmento, y se devuelve.
      const rebote = Math.min(ancho * 0.2, 5)
      await reloj.animar(
        animate(giro, destino + rebote, {
          duration: DUR.giro,
          ease: CURVA.giro,
        }),
        signal
      )
      if (signal.aborted) return
      await reloj.animar(animate(giro, destino, RESORTE.rebote), signal)
    },
  }))

  return (
    <div className="relative size-260">
      <motion.svg
        viewBox="-520 -520 1040 1040"
        className="absolute inset-0 text-tinta will-change-transform"
        style={{ rotate: giro }}
        role="img"
        aria-label={`Ruleta con ${opciones.map((o) => o.etiqueta).join(", ")}`}
      >
        <circle
          r="512"
          fill="var(--papel)"
          stroke="currentColor"
          strokeWidth="8"
        />
        <circle r="498" fill="none" stroke="currentColor" strokeWidth="2" />
        <Corona />
        {opciones.map((opcion, i) => (
          <Casilla
            key={opcion.id}
            opcion={opcion}
            indice={i}
            total={total}
            ancho={ancho}
          />
        ))}
        <circle r={R} fill="none" stroke="currentColor" strokeWidth="6" />
        <circle
          r={EJE}
          fill="var(--papel)"
          stroke="currentColor"
          strokeWidth="6"
        />
        <circle
          r={EJE - 12}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        />
        <Roseta />
      </motion.svg>
      <motion.div
        className="absolute top-1/2 -left-34 -mt-13 origin-left text-tinta"
        style={{ rotate: golpe }}
      >
        <Manicula className="h-26" />
      </motion.div>
    </div>
  )
}

function Casilla({
  opcion,
  indice,
  total,
  ancho,
}: {
  opcion: Opcion
  indice: number
  total: number
  ancho: number
}) {
  const roja = indice % 2 === 1
  // Con un número impar, la última quedaría pegada a otra del mismo color.
  const suelta = total % 2 === 1 && total > 1 && indice === total - 1
  const fondo = roja
    ? "var(--carmin)"
    : suelta
      ? "var(--papel-sombra)"
      : "var(--papel)"
  const lineas = renglones(opcion.etiqueta, total)
  // Sorteo la dibuja al 86 %: 31 px quedan en 26,7 px, el mínimo legible.
  const letra = total > 12 ? 31 : 36

  return (
    <g>
      {total === 1 ? (
        <circle r={R} fill={fondo} />
      ) : (
        <path
          d={segmento(indice, ancho)}
          fill={fondo}
          stroke="currentColor"
          strokeWidth="3"
        />
      )}
      <text
        transform={`rotate(${indice * ancho}) translate(${-R + 22} 0)`}
        className="font-rotulo font-bold"
        fill={roja ? "var(--papel)" : "var(--tinta)"}
        fontSize={letra}
        letterSpacing="0.04em"
        dominantBaseline="central"
      >
        {lineas.map((linea, i) => (
          <tspan key={i} x="0" y={(i - (lineas.length - 1) / 2) * letra * 1.05}>
            {linea}
          </tspan>
        ))}
      </text>
    </g>
  )
}

/** Anillo de tipos entre el borde y los segmentos. */
function Corona() {
  return (
    <g fill="currentColor">
      {Array.from({ length: 48 }, (_, i) => (
        <g key={i} transform={`rotate(${i * 7.5}) translate(0 -470)`}>
          {i % 2 ? (
            <circle r="5" />
          ) : (
            <path d="M-17 0C-10-11 10-11 17 0 10 11-10 11-17 0Z" />
          )}
        </g>
      ))}
    </g>
  )
}

function Roseta() {
  return (
    <g fill="var(--carmin)">
      {Array.from({ length: 8 }, (_, i) => (
        <path
          key={i}
          transform={`rotate(${i * 45})`}
          d="M0-16C-20-34-18-64 0-82 18-64 20-34 0-16Z"
        />
      ))}
      <circle r="11" fill="currentColor" />
    </g>
  )
}
