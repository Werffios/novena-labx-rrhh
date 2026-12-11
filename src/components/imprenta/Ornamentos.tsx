import { useId } from "react"
import { cn } from "@/lib/utils"

/** Línea de imprenta: gruesa y fina, o fina-gruesa-fina. */
export function Filete({
  tipo = "doble",
  vertical = false,
  className,
}: {
  tipo?: "doble" | "triple"
  vertical?: boolean
  className?: string
}) {
  const lineas = tipo === "doble" ? [6, 2] : [2, 6, 2]
  return (
    <div
      aria-hidden
      className={cn("flex gap-1", vertical ? "h-full" : "flex-col", className)}
    >
      {lineas.map((grosor, i) => (
        <span
          key={i}
          className="shrink-0 bg-current"
          style={vertical ? { width: grosor } : { height: grosor }}
        />
      ))}
    </div>
  )
}

/** Hoja de hiedra, la viñeta clásica de los devocionarios. */
export function Vineta({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 120 112"
      className={cn("h-14 text-carmin", className)}
    >
      <path
        fill="currentColor"
        d="M60 110C22 88 4 64 8 42 12 22 42 18 58 42c12-26 46-24 52-2 5 22-12 48-50 70Z"
      />
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="6"
        strokeLinecap="round"
        d="M59 44C54 24 62 6 80 5c14-1 18 14 7 17-6 2-10-3-8-7"
      />
      <path
        fill="none"
        stroke="var(--papel)"
        strokeWidth="3.5"
        strokeLinecap="round"
        d="M59 52c2 16 2 30 1 44M60 70c-9-4-18-10-24-18M61 82c9-5 19-13 25-22"
      />
    </svg>
  )
}

/** Orla de tipos repetidos, como las que arma un cajista pieza por pieza. */
export function Orla({
  vertical = false,
  className,
}: {
  vertical?: boolean
  className?: string
}) {
  const id = useId()
  return (
    <div aria-hidden className={cn(vertical ? "w-8" : "h-8", className)}>
      <svg className="size-full">
        <defs>
          <pattern
            id={id}
            width="60"
            height="32"
            patternUnits="userSpaceOnUse"
            patternTransform={vertical ? "matrix(0 1 1 0 0 0)" : undefined}
          >
            <g fill="currentColor">
              <path d="M30 16C24 6 14 5 8 16c6 11 16 10 22 0Z" />
              <path d="M30 16c6-10 16-11 22 0-6 11-16 10-22 0Z" />
              <circle cx="0" cy="16" r="3.4" />
              <circle cx="60" cy="16" r="3.4" />
              <circle cx="30" cy="4" r="2.4" />
              <circle cx="30" cy="28" r="2.4" />
            </g>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${id})`} />
      </svg>
    </div>
  )
}

/** La manita de imprenta ☞. Apunta a la derecha. */
export function Manicula({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 264 150" className={className}>
      <g
        fill="var(--papel)"
        stroke="currentColor"
        strokeWidth="5"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <path d="M62 44C84 40 94 22 116 14c16-6 28 6 18 18-6 8-16 12-20 20h122c18 0 18 24 0 24h-78c14 2 14 20-2 21 11 2 10 19-6 19 8 3 5 17-10 17H104c-18 0-28-8-42-12Z" />
        <path d="M158 76h-40M156 97h-36M150 116h-30" fill="none" />
        <path d="M226 58c6 0 8 4 8 8" fill="none" strokeWidth="3.5" />
        <path d="M4 34l52-6 8 102-60 6Z" fill="currentColor" />
        <path
          d="M18 46l3 76M34 44l4 76"
          fill="none"
          stroke="var(--papel)"
          strokeWidth="4"
        />
      </g>
    </svg>
  )
}
