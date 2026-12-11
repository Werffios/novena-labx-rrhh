import { useId } from "react"

/**
 * Grabados a una sola tinta (`currentColor`). La sombra se hace con rayado,
 * como en una xilografía: nunca con grises ni transparencias.
 */
interface Props {
  className?: string
}

function Rayado({
  id,
  angulo,
  paso = 10,
  grosor = 4,
}: {
  id: string
  angulo: number
  paso?: number
  grosor?: number
}) {
  return (
    <pattern
      id={id}
      width={paso}
      height={paso}
      patternUnits="userSpaceOnUse"
      patternTransform={`rotate(${angulo})`}
    >
      <rect width={paso} height={grosor} fill="currentColor" />
    </pattern>
  )
}

const punto = (radio: number, grados: number) => {
  const a = ((grados - 90) * Math.PI) / 180
  return `${(radio * Math.cos(a)).toFixed(1)} ${(radio * Math.sin(a)).toFixed(1)}`
}

/** Cinco puntas en facetas: media cara en blanco y media rayada. */
function FacetasEstrella({ r, trama }: { r: number; trama: string }) {
  const interior = r * 0.42
  return (
    <>
      {[0, 1, 2, 3, 4].map((i) => {
        const g = i * 72
        return (
          <g key={i} stroke="currentColor" strokeLinejoin="round">
            <path
              d={`M0 0L${punto(interior, g - 36)}L${punto(r, g)}Z`}
              fill="var(--fondo-grabado, var(--papel))"
              strokeWidth="5"
            />
            <path
              d={`M0 0L${punto(r, g)}L${punto(interior, g + 36)}Z`}
              fill={`url(#${trama})`}
              strokeWidth="5"
            />
          </g>
        )
      })}
    </>
  )
}

/** La estrella de Belén, con su cola. */
export function Estrella({ className }: Props) {
  const id = useId()
  const cola = Array.from({ length: 11 }, (_, i) => {
    const t = i / 10 - 0.5
    const largo = 400 - Math.abs(t) * 330 + (i % 2) * 46
    return `M${-70 + t * 120} ${80 + t * 110}q${-largo * 0.42} ${largo * 0.2} ${-largo * 0.86} ${largo * 0.72}`
  })
  return (
    <svg aria-hidden viewBox="-420 -230 650 620" className={className}>
      <defs>
        <Rayado id={id} angulo={-28} paso={11} grosor={5} />
      </defs>
      <g
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="5"
      >
        {cola.map((d, i) => (
          <path key={i} d={d} strokeWidth={i % 2 ? 4 : 7} />
        ))}
      </g>
      <FacetasEstrella r={210} trama={id} />
    </svg>
  )
}

const LLAMA = "M0 0C-19-13-22-35 0-76 22-35 19-13 0 0Z"
const LLAMA_DENTRO = "M0-5C-8-13-9-26 0-44 9-26 8-13 0-5Z"

/** Velitas del 7 de diciembre, pegadas en una tabla. */
export function Velitas({ className }: Props) {
  const id = useId()
  const velas = [
    { x: 60, alto: 170 },
    { x: 162, alto: 270 },
    { x: 268, alto: 210 },
    { x: 372, alto: 320 },
    { x: 474, alto: 150 },
  ]
  const piso = 470
  return (
    <svg aria-hidden viewBox="0 0 540 540" className={className}>
      <defs>
        <Rayado id={`${id}a`} angulo={0} paso={9} grosor={4} />
        <Rayado id={`${id}b`} angulo={-12} paso={13} grosor={4} />
      </defs>
      <g stroke="currentColor" strokeLinejoin="round" strokeLinecap="round">
        {velas.map(({ x, alto }) => {
          const y = piso - alto
          return (
            <g key={x} transform={`translate(${x} ${y})`} strokeWidth="5">
              <path
                d={`M-26 0v${alto}h52V0Z`}
                fill="var(--fondo-grabado, var(--papel))"
              />
              <path
                d={`M4 12v${alto - 12}h22V12Z`}
                fill={`url(#${id}a)`}
                stroke="none"
              />
              {/* Esperma chorreada */}
              <path
                d="M-26 0c0-9 52-9 52 0v34c0 9-11 9-11 0V22c0-7-9-7-9 0v44c0 9-12 9-12 0V20c0-7-9-7-9 0v22c0 8-11 8-11 0Z"
                fill="var(--fondo-grabado, var(--papel))"
              />
              <path d="M0-4v-16" strokeWidth="6" />
              <g transform="translate(0 -18)">
                <path
                  d={LLAMA}
                  fill="var(--fondo-grabado, var(--papel))"
                  strokeWidth="5"
                />
                <path d={LLAMA_DENTRO} fill="currentColor" stroke="none" />
                <path
                  d="M-40-20l-13 4M-40-48l-14-5M-27-76l-9-11M0-92v-14M27-76l9-11M40-48l14-5M40-20l13 4"
                  fill="none"
                  strokeWidth="4"
                />
              </g>
            </g>
          )
        })}
        <path
          d={`M4 ${piso}h532v34H4Z`}
          fill="var(--fondo-grabado, var(--papel))"
          strokeWidth="5"
        />
        <path d={`M4 ${piso}h532v34H4Z`} fill={`url(#${id}b)`} stroke="none" />
        <path d="M30 520h190M260 520h130M420 520h70" strokeWidth="4" />
      </g>
    </svg>
  )
}

/** Farol de zaguán. */
export function Farol({ className }: Props) {
  const id = useId()
  const claro = "var(--fondo-grabado, var(--papel))"
  return (
    <svg aria-hidden viewBox="0 0 460 640" className={className}>
      <defs>
        <Rayado id={`${id}a`} angulo={90} paso={10} grosor={5} />
        <Rayado id={`${id}b`} angulo={0} paso={10} grosor={4} />
      </defs>
      <g
        stroke="currentColor"
        strokeWidth="6"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <circle cx="230" cy="44" r="26" fill="none" />
        <path d="M216 70h28v26h-28Z" fill="currentColor" />
        {/* Techo */}
        <path d="M230 96 108 204h244Z" fill={claro} />
        <path d="M230 96 270 204h82Z" fill={`url(#${id}b)`} />
        <path d="M230 96 190 204M230 96l40 108" fill="none" />
        <path d="M92 204h276v24H92Z" fill="currentColor" />
        {/* Vidrios */}
        <path d="M108 228h244l-40 280H148Z" fill={claro} />
        <path d="M290 228h62l-40 280h-40Z" fill={`url(#${id}a)`} />
        <path d="M170 228l18 280M290 228l-18 280M128 366h204" fill="none" />
        {/* Vela */}
        <path d="M210 420h40v88h-40Z" fill={claro} />
        <path d="M232 424h16v84h-16Z" fill={`url(#${id}b)`} stroke="none" />
        <g transform="translate(230 410)">
          <path d="M0 8V-2" />
          <path d={LLAMA} fill={claro} transform="scale(1.25)" />
          <path
            d={LLAMA_DENTRO}
            fill="currentColor"
            stroke="none"
            transform="scale(1.25)"
          />
        </g>
        {/* Base */}
        <path d="M132 508h196v22H132Z" fill="currentColor" />
        <path d="M160 530h140l-26 40h-88Z" fill={claro} />
        <path d="M230 530h70l-26 40h-44Z" fill={`url(#${id}b)`} />
        <path d="M230 570v34" />
        <circle cx="230" cy="614" r="10" fill="currentColor" />
        {/* Resplandor en trazos, no en brillo */}
        <path
          d="M72 270l-46-12M74 330H22M82 392l-48 14M96 452l-40 26M388 270l46-12M386 330h52M378 392l48 14M364 452l40 26"
          fill="none"
          strokeWidth="5"
        />
      </g>
    </svg>
  )
}

/** El portal: techo de paja, la cuna y la estrella. */
export function Pesebre({ className }: Props) {
  const id = useId()
  const claro = "var(--fondo-grabado, var(--papel))"
  const paja = Array.from({ length: 23 }, (_, i) => {
    const t = i / 22
    const izquierda = t < 0.5
    const x = 60 + t * 680
    const cumbre = 150 + Math.abs(t - 0.5) * 2 * 150
    return `M${x} ${cumbre}l${izquierda ? -14 : 14} ${62 + (i % 3) * 12}`
  })
  return (
    <svg aria-hidden viewBox="0 0 800 700" className={className}>
      <defs>
        <Rayado id={`${id}a`} angulo={-28} paso={10} grosor={5} />
        <Rayado id={`${id}b`} angulo={90} paso={12} grosor={4} />
        <Rayado id={`${id}c`} angulo={45} paso={14} grosor={5} />
      </defs>
      <g
        stroke="currentColor"
        strokeWidth="6"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        {/* Fondo del establo, en sombra */}
        <path d="M150 300h500v300H150Z" fill={`url(#${id}c)`} stroke="none" />
        <path
          d="M400 596c-132 0-176-86-176-146 0-92 74-150 176-150s176 58 176 150c0 60-44 146-176 146Z"
          fill={claro}
          stroke="none"
        />
        {/* Postes */}
        <path d="M134 270h34v330h-34ZM632 270h34v330h-34Z" fill={claro} />
        <path
          d="M152 270h16v330h-16ZM650 270h16v330h-16Z"
          fill={`url(#${id}b)`}
          stroke="none"
        />
        {/* Techo */}
        <path d="M400 130 30 296l20 46 350-156 350 156 20-46Z" fill={claro} />
        <path d={paja.join("")} fill="none" strokeWidth="5" />
        {/* Cuna */}
        <path
          d="M300 420c16-30 40-12 52-26 18 12 34-12 50 2 18-14 36 8 54-2 8 14 34 2 44 26l-14 30H314Z"
          fill={claro}
        />
        <path
          d="M330 422l-10-22M362 416l4-24M398 418l-4-26M432 416l8-24M466 420l14-18"
          fill="none"
          strokeWidth="5"
        />
        <path d="M284 444h232l-34 78H318Z" fill={claro} />
        <path d="M400 444h116l-34 78h-82Z" fill={`url(#${id}a)`} />
        <path d="M301 483h198" fill="none" />
        <path
          d="M326 510l150 92M474 510 324 602"
          fill="none"
          strokeWidth="14"
        />
        {/* Suelo */}
        <path d="M40 604h720" strokeWidth="8" />
        <path
          d="M90 628h180M310 628h210M570 628h140M150 650h120M330 650h260"
          fill="none"
          strokeWidth="5"
        />
        <g transform="translate(400 92)">
          <FacetasEstrella r={84} trama={`${id}a`} />
        </g>
      </g>
    </svg>
  )
}
