import { useState, type ClipboardEvent, type SyntheticEvent } from "react"
import { useIsPresent } from "motion/react"
import { Filete } from "@/components/imprenta/Ornamentos"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useControles } from "@/lib/controles"
import { alfabetico, nombreCorto, separarLista } from "@/lib/nombres"
import { cn } from "@/lib/utils"
import { useJuego } from "@/store/juego"

const POR_PAGINA = 36

export function Inscripcion() {
  const presente = useIsPresent()
  const nombres = useJuego((s) => s.nombres)
  const { inscribir, quitar, avanzar } = useJuego.getState()

  const [texto, setTexto] = useState("")
  const [lista, setLista] = useState("")
  const [pegando, setPegando] = useState(false)
  const [aviso, setAviso] = useState("")
  const [recientes, setRecientes] = useState<string[]>([])
  const [pagina, setPagina] = useState(0)

  useControles(
    {
      accion: () => document.getElementById("nombre")?.focus(),
      cerrar: () => (pegando ? setPegando(false) : false),
    },
    presente
  )

  const ordenados = alfabetico(nombres)
  const paginas = Math.max(1, Math.ceil(ordenados.length / POR_PAGINA))
  const actual = Math.min(pagina, paginas - 1)
  const visibles = ordenados.slice(
    actual * POR_PAGINA,
    (actual + 1) * POR_PAGINA
  )
  const apretado = ordenados.length > 18

  const agregar = (crudos: string[]) => {
    const { nuevos, repetidos } = inscribir(crudos)
    if (nuevos.length) {
      setRecientes(nuevos)
      const todos = alfabetico(useJuego.getState().nombres)
      setPagina(Math.floor(todos.indexOf(nuevos[0]) / POR_PAGINA))
    }
    if (repetidos.length === 1) setAviso(`${repetidos[0]} ya está en la lista.`)
    else if (repetidos.length > 1)
      setAviso(`${repetidos.length} nombres ya estaban en la lista.`)
    else setAviso("")
  }

  const enviar = (e: SyntheticEvent) => {
    e.preventDefault()
    agregar([texto])
    setTexto("")
  }

  // Pegar varias líneas en el campo de un solo nombre también funciona.
  const alPegar = (e: ClipboardEvent) => {
    const pegado = e.clipboardData.getData("text")
    if (!pegado.trim().includes("\n")) return
    e.preventDefault()
    agregar(separarLista(pegado))
  }

  return (
    <section className="absolute inset-0 flex gap-25 px-30 pt-25 pb-22">
      <div className="flex w-180 shrink-0 flex-col">
        <h1 className="font-titulo text-titulo">¿Quién vino hoy?</h1>
        <Filete className="mt-8 text-carmin" />

        {pegando ? (
          <form
            className="mt-12 flex min-h-0 flex-1 flex-col"
            onSubmit={(e) => {
              e.preventDefault()
              agregar(separarLista(lista))
              setLista("")
              setPegando(false)
            }}
          >
            <label htmlFor="lista" className="rotulo">
              Un nombre por línea
            </label>
            <textarea
              id="lista"
              autoFocus
              value={lista}
              onChange={(e) => setLista(e.target.value)}
              className="mt-4 min-h-0 flex-1 resize-none border-3 border-tinta bg-papel p-5 text-nota caret-carmin outline-none focus-visible:border-carmin"
            />
            <div className="mt-8 flex items-center gap-10">
              <Button type="submit">Agregar la lista</Button>
              <Button
                variant="link"
                size="texto"
                onClick={() => setPegando(false)}
              >
                Volver
              </Button>
            </div>
          </form>
        ) : (
          <form className="mt-12 flex flex-col" onSubmit={enviar}>
            <label htmlFor="nombre" className="rotulo">
              Nombre
            </label>
            <Input
              id="nombre"
              autoFocus
              autoComplete="off"
              spellCheck={false}
              maxLength={48}
              value={texto}
              onChange={(e) => {
                setTexto(e.target.value)
                setAviso("")
              }}
              onPaste={alPegar}
              aria-describedby="aviso"
            />
            <div className="mt-8 flex items-center gap-10">
              <Button type="submit" variant="outline">
                Agregar
              </Button>
              <Button
                variant="link"
                size="texto"
                onClick={() => setPegando(true)}
              >
                Pegar una lista
              </Button>
            </div>
          </form>
        )}

        <p
          id="aviso"
          role="status"
          className="mt-8 min-h-14 text-nota text-carmin italic"
        >
          {aviso}
        </p>

        {!pegando && nombres.length > 0 && (
          <Button className="mt-auto self-start" onClick={avanzar}>
            Pasar a la ruleta
          </Button>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col border-l-2 border-tinta pl-20">
        <div className="flex h-25 shrink-0 items-end justify-between">
          <p className="font-titulo text-subtitulo italic">
            {nombres.length === 0
              ? "Nadie todavía"
              : nombres.length === 1
                ? "Va una persona"
                : `Van ${nombres.length} personas`}
          </p>
          {paginas > 1 && (
            <Button
              variant="link"
              size="texto"
              onClick={() => setPagina((actual + 1) % paginas)}
            >
              Hoja {actual + 1} de {paginas}
            </Button>
          )}
        </div>
        <Filete className="mt-8" />

        <ul
          className={cn(
            "mt-8 grid grid-flow-col grid-cols-2 gap-x-14",
            apretado ? "grid-rows-18" : "grid-rows-9"
          )}
        >
          {visibles.map((nombre) => (
            <li
              key={nombre}
              className={cn(
                "group relative flex items-center border-b-2 border-papel-sombra",
                apretado ? "h-9.75 text-rotulo-lg" : "h-19.5 text-nota",
                recientes.includes(nombre) && "text-carmin"
              )}
            >
              <span className="truncate" title={nombre}>
                {nombreCorto(nombre, apretado ? 24 : 20)}
              </span>
              <Button
                variant="link"
                size="texto"
                aria-label={`Quitar a ${nombre}`}
                className="absolute right-0 bg-papel pl-4 text-rotulo opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                onClick={() => quitar(nombre)}
              >
                Quitar
              </Button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
