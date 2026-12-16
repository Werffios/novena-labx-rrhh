import { useEffect, useEffectEvent, useLayoutEffect, useState } from "react"
import {
  AnimatePresence,
  motion,
  MotionConfig,
  useReducedMotion,
} from "motion/react"
import { BarraControles } from "@/components/app/BarraControles"
import { Indice } from "@/components/app/Indice"
import { reloj } from "@/lib/reloj"
import { Lienzo } from "@/components/app/Lienzo"
import { Pausa } from "@/components/app/Pausa"
import { PanelReinicio } from "@/components/app/PanelReinicio"
import { Aguinaldos } from "@/components/escenas/Aguinaldos"
import { Cierre } from "@/components/escenas/Cierre"
import { Inscripcion } from "@/components/escenas/Inscripcion"
import { Intro } from "@/components/escenas/Intro"
import { Lectores } from "@/components/escenas/Lectores"
import { Marcador } from "@/components/escenas/Marcador"
import { Menu } from "@/components/escenas/Menu"
import { Novena } from "@/components/escenas/Novena"
import { Portada } from "@/components/escenas/Portada"
import { Trivia } from "@/components/escenas/Trivia"
import { Villancicos } from "@/components/escenas/Villancicos"
import {
  atenuarPorLectura,
  empezarMusica,
  precargarAudios,
  registrarAudios,
  silenciar,
} from "@/lib/audio"
import { despachar } from "@/lib/controles"
import { CURVA, DUR } from "@/lib/movimiento"
import { alternarPantallaCompleta, pedirPantallaCompleta } from "@/lib/pantalla"
import type { Parte } from "@/lib/texto"
import { useJuego } from "@/store/juego"

interface Props {
  partes: Parte[]
  audios: string[]
}

const FUENTES = [
  '56px "Alegreya Variable"',
  'italic 56px "Alegreya Variable"',
  '500 32px "Alegreya Sans SC"',
  '700 32px "Alegreya Sans SC"',
  '96px "IM Fell English"',
  'italic 96px "IM Fell English"',
  '96px "IM Fell English SC"',
]

/** Las páginas se miden con la letra puesta: sin fuentes no se dibuja nada. */
function useFuentesListas() {
  const [listas, setListas] = useState(false)
  useEffect(() => {
    const cargar = Promise.all(
      FUENTES.map((f) => document.fonts.load(f, "ñá¿"))
    )
    const tope = new Promise((listo) => setTimeout(listo, 2000))
    void Promise.race([cargar, tope]).finally(() => setListas(true))
  }, [])
  return listas
}

export default function App({ partes, audios }: Props) {
  const fuentesListas = useFuentesListas()
  const escena = useJuego((s) => s.escena)
  const parteGuardada = useJuego((s) => s.parte)
  const direccion = useJuego((s) => s.direccion)
  const silencio = useJuego((s) => s.silencio)
  const { irA, irAParte, avanzar, retroceder, alternarSilencio, reiniciar } =
    useJuego.getState()

  // Al cargar siempre se ve la portada: el audio necesita un primer gesto.
  const [abierta, setAbierta] = useState(false)
  const [enPausa, setEnPausa] = useState(false)
  const [indiceAbierto, setIndiceAbierto] = useState(false)
  const [reiniciando, setReiniciando] = useState(false)
  const [lienzo, setLienzo] = useState<HTMLElement | null>(null)

  const parte = Math.min(parteGuardada, partes.length - 1)
  const visible = abierta ? escena : "portada"
  const clave = visible === "novena" ? `novena-${parte}` : visible

  const detenido = enPausa || indiceAbierto || reiniciando
  useLayoutEffect(() => {
    reloj.pausar(detenido)
    return () => reloj.pausar(false)
  }, [detenido])

  useEffect(() => registrarAudios(audios), [audios])
  useEffect(() => silenciar(silencio), [silencio])
  useEffect(() => {
    if (visible !== "portada" && visible !== "intro") empezarMusica()
    atenuarPorLectura(
      visible === "novena",
      visible === "novena" && partes[parte]?.tipo === "villancico"
    )
  }, [visible, parte, partes])

  const comenzar = () => {
    precargarAudios()
    silenciar(silencio)
    void pedirPantallaCompleta()
    setAbierta(true)
    if (escena === "portada") irA("intro")
  }

  const siguiente = () => {
    if (despachar("siguiente")) return
    if (visible === "lectores") irAParte(0, 1)
    else if (visible === "novena" && parte < partes.length - 1)
      irAParte(parte + 1, 1)
    else avanzar()
  }

  const anterior = () => {
    if (despachar("anterior")) return
    if (visible === "menu") irAParte(partes.length - 1, -1)
    else if (visible === "novena" && parte > 0) irAParte(parte - 1, -1)
    else retroceder()
  }

  const alTeclear = useEffectEvent((e: KeyboardEvent) => {
    // Varios controles de presentaciones mandan F5 con el botón de iniciar.
    if (e.key === "F5" && !e.ctrlKey) {
      e.preventDefault()
      return
    }
    if (e.ctrlKey || e.altKey || e.metaKey || reiniciando) return

    if (indiceAbierto) {
      if (!e.repeat && e.key.toLowerCase() === "i") setIndiceAbierto(false)
      return
    }
    if (enPausa) {
      if (
        [
          "ArrowRight",
          "PageDown",
          "ArrowLeft",
          "PageUp",
          " ",
          "Enter",
          "Escape",
          "b",
          "B",
          ".",
        ].includes(e.key)
      ) {
        e.preventDefault()
        if (!e.repeat) setEnPausa(false)
      }
      return
    }

    const donde = e.target instanceof Element ? e.target : null
    const escribiendo = donde?.closest('input:not([type="checkbox"]), textarea')
    if (escribiendo) {
      if (e.key === "Escape") (escribiendo as HTMLElement).blur()
      const pasaPagina = e.key === "PageDown" || e.key === "PageUp"
      if (!pasaPagina) return
    }

    switch (e.key) {
      case "ArrowRight":
      case "PageDown":
        e.preventDefault()
        if (!e.repeat) siguiente()
        return
      case "ArrowLeft":
      case "PageUp":
        e.preventDefault()
        if (!e.repeat) anterior()
        return
      case " ":
      case "Enter":
        // Si el foco está en un botón, el navegador ya lo oprime.
        if (donde?.closest("button, a, input")) return
        e.preventDefault()
        if (!e.repeat) despachar("accion")
        return
      case "Escape":
        despachar("cerrar")
        return
    }
    if (e.repeat) return
    switch (e.key.toLowerCase()) {
      case "i":
        if (visible !== "portada") setIndiceAbierto(true)
        return
      case "b":
      case ".":
        setEnPausa((p) => !p)
        return
      case "m":
        alternarSilencio()
        return
      case "f":
        void alternarPantallaCompleta()
        return
      case "r":
        if (e.shiftKey) setReiniciando(true)
    }
  })

  useEffect(() => {
    const manejar = (e: KeyboardEvent) => alTeclear(e)
    window.addEventListener("keydown", manejar)
    return () => window.removeEventListener("keydown", manejar)
  }, [])

  if (!fuentesListas) return null

  return (
    <MotionConfig reducedMotion="user">
      <Lienzo ref={setLienzo}>
        <div inert={detenido}>
          <AnimatePresence initial={false} custom={direccion}>
            <Hoja key={clave} direccion={direccion}>
              {visible === "portada" && (
                <Portada
                  alComenzar={comenzar}
                  continua={escena !== "portada" && escena !== "intro"}
                />
              )}
              {visible === "intro" && <Intro />}
              {visible === "inscripcion" && <Inscripcion />}
              {visible === "lectores" && <Lectores partes={partes} />}
              {visible === "novena" && (
                <Novena partes={partes} indice={parte} />
              )}
              {visible === "menu" && <Menu />}
              {visible === "aguinaldos" && <Aguinaldos />}
              {visible === "villancicos" && <Villancicos />}
              {visible === "trivia" && <Trivia />}
              {visible === "marcador" && <Marcador />}
              {visible === "cierre" && <Cierre />}
            </Hoja>
          </AnimatePresence>
        </div>
        <Indice
          partes={partes}
          abierto={indiceAbierto}
          contenedor={lienzo}
          cerrar={() => setIndiceAbierto(false)}
        />
        <AnimatePresence>
          {enPausa && <Pausa key="pausa" alCerrar={() => setEnPausa(false)} />}
        </AnimatePresence>

        <PanelReinicio
          abierto={reiniciando}
          contenedor={lienzo}
          alCerrar={() => setReiniciando(false)}
          alConfirmar={() => {
            setReiniciando(false)
            setEnPausa(false)
            setAbierta(false)
            reiniciar()
          }}
        />

        {visible !== "portada" && !detenido && (
          <BarraControles
            silencio={silencio}
            alIndice={() => setIndiceAbierto(true)}
            alPausar={() => setEnPausa(true)}
            alAnterior={anterior}
            alSiguiente={siguiente}
            alSilenciar={alternarSilencio}
          />
        )}
      </Lienzo>
    </MotionConfig>
  )
}

/* ---------- Pasar la página ---------- */

// El recorte sobra por los lados para no cortar una tarjeta que cae.
const ABIERTA = "inset(-500px -500px -500px -500px)"
const cerrada = (direccion: number) =>
  direccion > 0
    ? "inset(-500px -500px -500px 1920px)"
    : "inset(-500px 1920px -500px -500px)"

function Hoja({
  direccion,
  children,
}: {
  direccion: number
  children: React.ReactNode
}) {
  const reducido = useReducedMotion()

  if (reducido) {
    return (
      <motion.div
        className="absolute inset-0 bg-papel"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: DUR.fundido }}
      >
        {children}
      </motion.div>
    )
  }

  const paso = { duration: DUR.escena, ease: CURVA.papel }
  return (
    <>
      <motion.div
        className="absolute inset-0 bg-papel"
        custom={direccion}
        variants={{
          entra: (d: number) => ({ clipPath: cerrada(d), zIndex: 2 }),
          queda: { clipPath: ABIERTA, zIndex: 2, x: 0 },
          sale: (d: number) => ({ zIndex: 1, x: d * -90 }),
        }}
        initial="entra"
        animate="queda"
        exit="sale"
        transition={{ ...paso, zIndex: { duration: 0 } }}
      >
        {children}
      </motion.div>
      {/* El canto de la hoja, que va delante del barrido. */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute -inset-y-125 left-0 z-3 w-10 border-x-2 border-tinta bg-papel-sombra"
        initial={{ x: direccion > 0 ? 1920 : -40 }}
        animate={{ x: direccion > 0 ? -540 : 2420 }}
        exit={{ opacity: 0, transition: { duration: 0 } }}
        transition={paso}
      />
    </>
  )
}
