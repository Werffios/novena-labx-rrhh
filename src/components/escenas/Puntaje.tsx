import { useEffect, useEffectEvent, useState } from "react"
import { motion, useIsPresent } from "motion/react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { detenerEfecto, efecto } from "@/lib/audio"
import { CURVA, DUR } from "@/lib/movimiento"
import { claveNombre, limpiarNombre, nombreCorto } from "@/lib/nombres"
import { useCuenta } from "@/lib/reloj"
import { cn } from "@/lib/utils"
import { useJuego } from "@/store/juego"

const ALTO_VELA = 330

/**
 * Temporizador: una velita que se consume. Al cambiar de tarjeta se monta de
 * nuevo (con `key`), así que siempre arranca entera.
 */
export function Vela({
  id,
  segundos,
  corriendo,
}: {
  id: string
  segundos: number
  corriendo: boolean
}) {
  const presente = useIsPresent()
  const [inicial] = useState(() => {
    const t = useJuego.getState().tarjetas[id]
    return typeof t === "number" ? Math.min(segundos, t) : segundos
  })
  const resta = useCuenta(inicial, corriendo && presente)
  const entero = Math.ceil(resta)
  const apagada = resta <= 0

  useEffect(() => () => detenerEfecto("reloj"), [])

  const alCambiar = useEffectEvent((valor: number) => {
    if (!corriendo || !presente) return
    useJuego.getState().guardarTarjeta(id, valor)
    if (valor === 0) efecto("error", 0.7)
    else if (valor <= 5) efecto("reloj", 0.8)
  })
  useEffect(() => alCambiar(entero), [entero])

  const baja = (1 - resta / segundos) * ALTO_VELA

  return (
    <div className="flex items-end gap-8">
      <svg aria-hidden viewBox="0 0 220 520" className="h-105 text-tinta">
        <defs>
          <clipPath id="vela-sobre-plato">
            <path d="M0-40h220v486H0Z" />
          </clipPath>
          <pattern
            id="vela-rayado"
            width="9"
            height="9"
            patternUnits="userSpaceOnUse"
          >
            <rect width="9" height="4" fill="currentColor" />
          </pattern>
        </defs>
        <g
          stroke="currentColor"
          strokeWidth="6"
          strokeLinejoin="round"
          strokeLinecap="round"
        >
          <g clipPath="url(#vela-sobre-plato)">
            <g transform={`translate(110 ${104 + baja})`}>
              <path d={`M-36 0v${ALTO_VELA + 20}h72V0Z`} fill="var(--papel)" />
              <path
                d={`M8 14v${ALTO_VELA}h28V14Z`}
                fill="url(#vela-rayado)"
                stroke="none"
              />
              <path
                d="M-36 0c0-12 72-12 72 0v46c0 12-15 12-15 0V30c0-9-12-9-12 0v58c0 12-16 12-16 0V28c0-9-13-9-13 0v30c0 10-16 10-16 0Z"
                fill="var(--papel)"
              />
              <path d="M0-5v-20" />
              {apagada ? (
                <path d="M0-34c-12-12 10-20 0-34s8-18 2-30" fill="none" />
              ) : (
                <>
                  <path
                    d="M0-20C-24-36-28-64 0-100 28-64 24-36 0-20Z"
                    fill="var(--papel)"
                  />
                  <path
                    d="M0-26C-10-36-12-50 0-70 12-50 10-36 0-26Z"
                    fill="var(--carmin)"
                    stroke="none"
                  />
                </>
              )}
            </g>
          </g>
          <path
            d="M14 446h192c0 40-40 54-96 54s-96-14-96-54Z"
            fill="var(--papel)"
          />
          <path d="M110 446h96c0 40-40 54-96 54Z" fill="url(#vela-rayado)" />
        </g>
      </svg>
      <p
        role="timer"
        aria-label={`${entero} segundos`}
        className="pb-2 font-titulo text-portada leading-none lining-nums tabular-nums"
      >
        {entero}
      </p>
    </div>
  )
}

/** Sello de goma: cae una vez y se queda torcido. */
export function Sello({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <motion.span
      className={className}
      initial={{ opacity: 0, scale: 1.7, rotate: -16 }}
      animate={{ opacity: 1, scale: 1, rotate: -6 }}
      transition={{ duration: DUR.base, ease: CURVA.sello }}
    >
      <span className="inline-block border-6 border-carmin px-6 py-2 font-titulo-sc text-lectura leading-none whitespace-nowrap text-carmin">
        {children}
      </span>
    </motion.span>
  )
}

/**
 * Quién se lleva el punto: cualquiera de los que vinieron, sea del área que
 * sea. Se busca por nombre; si llegó tarde y no está en la lista, se anota ahí
 * mismo. Tocar otra vez a quien ya lo tenía se lo quita.
 */
export function PuntoPara({ id }: { id: string }) {
  const ganador = useJuego((s) => s.puntos[id])
  const nombres = useJuego((s) => s.jugadores)
  const { darPunto, inscribir, participar } = useJuego.getState()
  const asistentes = useJuego((s) => s.nombres)
  const [busca, setBusca] = useState("")

  const limpio = limpiarNombre(busca)
  const clave = claveNombre(limpio)
  const lista = clave
    ? nombres.filter((n) => claveNombre(n).includes(clave))
    : nombres
  const registrado = asistentes.find((n) => claveNombre(n) === clave)
  const nuevo = limpio !== "" && !registrado
  const inactivo = registrado && !nombres.includes(registrado)

  const elegir = (nombre: string) => {
    if (ganador !== nombre) efecto("acierto")
    darPunto(id, nombre)
    setBusca("")
  }
  const anotar = () => {
    const [anotado] = inscribir([limpio]).nuevos
    if (anotado) elegir(anotado)
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col py-8">
      <p className="text-nota italic">
        {ganador
          ? `Punto para ${nombreCorto(ganador, 20)}`
          : "¿Quién se lleva el punto?"}
      </p>
      <form
        className="mt-4 flex flex-col"
        onSubmit={(e) => {
          e.preventDefault()
          if (inactivo) return
          if (registrado) elegir(registrado)
          else if (lista.length === 1) elegir(lista[0])
          else if (nuevo) anotar()
        }}
      >
        <label htmlFor={`punto-${id}`} className="rotulo">
          Buscar por nombre
        </label>
        <Input
          id={`punto-${id}`}
          autoComplete="off"
          spellCheck={false}
          maxLength={48}
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />
      </form>
      <ul className="mt-4 min-h-0 flex-1 overflow-y-auto">
        {lista.map((nombre) => (
          <li key={nombre}>
            <button
              type="button"
              aria-pressed={ganador === nombre}
              onClick={() => elegir(nombre)}
              className={cn(
                "flex h-19.5 w-full items-center border-b-2 border-papel-sombra text-left text-nota outline-none hover:text-carmin focus-visible:text-carmin focus-visible:underline",
                ganador === nombre && "text-carmin"
              )}
            >
              <span className="truncate" title={nombre}>
                {ganador === nombre && <span aria-hidden>☞ </span>}
                {nombreCorto(nombre, 20)}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {inactivo && (
        <Button
          variant="link"
          size="texto"
          className="mt-4 text-left whitespace-normal"
          onClick={() => {
            participar("jugadores", [registrado], true)
            elegir(registrado)
          }}
        >
          Incluir en juegos y darle el punto
        </Button>
      )}
      {nuevo && (
        <Button
          variant="link"
          size="texto"
          className="mt-4 self-start text-left whitespace-normal"
          onClick={anotar}
        >
          Anotar y darle el punto
        </Button>
      )}
    </div>
  )
}
