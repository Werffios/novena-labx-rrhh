import { useState, type ClipboardEvent } from "react"
import { useIsPresent } from "motion/react"
import {
  Check,
  Minus,
  ChevronLeft,
  ChevronRight,
  Search,
  X,
} from "lucide-react"
import { Filete, Vineta } from "@/components/imprenta/Ornamentos"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useControles } from "@/lib/controles"
import { alfabetico, claveNombre, separarLista } from "@/lib/nombres"
import { cn } from "@/lib/utils"
import { PREFERENCIAS_INICIALES, useJuego, type Grupo } from "@/store/juego"

const POR_PAGINA = 11
const GRUPOS = ["lectores", "jugadores"] as const
const ETIQUETA = { lectores: "Lectura", jugadores: "Juegos" }

function Casilla({
  nombre,
  marcada,
  parcial = false,
  deshabilitada = false,
  cambiar,
}: {
  nombre: string
  marcada: boolean
  parcial?: boolean
  deshabilitada?: boolean
  cambiar: (valor: boolean) => void
}) {
  return (
    <label
      className={cn(
        "relative inline-grid size-12 shrink-0 place-items-center",
        deshabilitada ? "opacity-40" : "cursor-pointer"
      )}
    >
      <input
        type="checkbox"
        className="peer cursor-inherit absolute inset-0 size-full opacity-0"
        aria-label={nombre}
        checked={marcada}
        disabled={deshabilitada}
        ref={(el) => {
          if (el) el.indeterminate = parcial
        }}
        onChange={(e) => cambiar(e.currentTarget.checked)}
      />
      <span
        aria-hidden
        className={cn(
          "pointer-events-none grid size-8 place-items-center border-3 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-carmin",
          marcada || parcial
            ? "border-carmin bg-carmin text-papel"
            : "border-tinta peer-hover:border-carmin"
        )}
      >
        {parcial ? (
          <Minus size={26} strokeWidth={3} />
        ) : marcada ? (
          <Check size={26} strokeWidth={3} />
        ) : null}
      </span>
    </label>
  )
}

export function Inscripcion() {
  const presente = useIsPresent()
  const nombres = useJuego((s) => s.nombres)
  const lectores = useJuego((s) => s.lectores)
  const jugadores = useJuego((s) => s.jugadores)
  const { inscribir, participar, quitar, irA, irAParte } = useJuego.getState()
  const [preferencias, setPreferencias] = useState(PREFERENCIAS_INICIALES)
  const [texto, setTexto] = useState("")
  const [lista, setLista] = useState("")
  const [pegando, setPegando] = useState(false)
  const [aviso, setAviso] = useState("")
  const [busca, setBusca] = useState("")
  const [pagina, setPagina] = useState(0)

  const filtrar = (valor: string) => {
    setBusca(valor)
    setPagina(0)
  }
  const clave = claveNombre(busca.trim())
  const filtrados = alfabetico(
    nombres.filter((n) => claveNombre(n).includes(clave))
  )
  const paginas = Math.max(1, Math.ceil(filtrados.length / POR_PAGINA))
  const actual = Math.min(pagina, paginas - 1)
  const visibles = filtrados.slice(
    actual * POR_PAGINA,
    (actual + 1) * POR_PAGINA
  )
  const grupos = { lectores: new Set(lectores), jugadores: new Set(jugadores) }

  useControles(
    {
      accion: () =>
        document.getElementById(pegando ? "lista" : "nombre")?.focus(),
      cerrar: () => (pegando ? setPegando(false) : busca ? filtrar("") : false),
    },
    presente
  )

  const agregar = (crudos: string[]) => {
    const { nuevos, repetidos } = inscribir(crudos, preferencias)
    if (nuevos.length) {
      setBusca("")
      setPagina(
        Math.floor(
          alfabetico(useJuego.getState().nombres).indexOf(nuevos[0]) /
            POR_PAGINA
        )
      )
    }
    setAviso(
      repetidos.length === 1
        ? `${repetidos[0]} ya está en la lista.`
        : repetidos.length
          ? `${repetidos.length} nombres repetidos.`
          : nuevos.length
            ? `${nuevos.length} ${nuevos.length === 1 ? "persona agregada" : "personas agregadas"}.`
            : "Escribe un nombre para agregarlo."
    )
  }
  const alPegar = (e: ClipboardEvent) => {
    const pegado = e.clipboardData.getData("text")
    if (!pegado.trim().includes("\n")) return
    e.preventDefault()
    agregar(separarLista(pegado))
  }
  const actualizar = (grupo: Grupo, personas: string[], activar: boolean) => {
    const turnos =
      grupo === "lectores" && !activar
        ? Object.values(useJuego.getState().asignaciones).filter((n) =>
            personas.includes(n)
          ).length
        : 0
    participar(grupo, personas, activar)
    setAviso(
      turnos
        ? `Quedan ${turnos} ${turnos === 1 ? "lectura por reasignar" : "lecturas por reasignar"}.`
        : ""
    )
  }

  return (
    <section className="absolute inset-0 flex gap-14 px-20 pt-16 pb-24">
      <div className="flex w-134 shrink-0 flex-col">
        <h1 className="font-titulo text-[68px] leading-[1.1]">
          ¿Quién vino hoy?
        </h1>
        <Filete className="mt-5 text-carmin" />
        <form
          className="mt-10 flex flex-col"
          onSubmit={(e) => {
            e.preventDefault()
            if (pegando) {
              agregar(separarLista(lista))
              setLista("")
              setPegando(false)
            } else {
              agregar([texto])
              setTexto("")
            }
          }}
        >
          <label htmlFor={pegando ? "lista" : "nombre"} className="rotulo">
            {pegando ? "Un nombre por línea" : "Nombre"}
          </label>
          {pegando ? (
            <textarea
              id="lista"
              autoFocus
              value={lista}
              onChange={(e) => setLista(e.target.value)}
              className="mt-3 h-53 resize-none border-3 border-tinta p-4 text-rotulo-lg caret-carmin focus:border-carmin"
            />
          ) : (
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
              className="h-20 text-nota"
            />
          )}
          <fieldset className="mt-8">
            <legend className="rotulo">Al agregar, incluir en</legend>
            <div className="mt-2 flex gap-10">
              {GRUPOS.map((g) => (
                <div key={g} className="flex items-center gap-1 text-nota">
                  <Casilla
                    nombre={`Incluir en ${ETIQUETA[g]}`}
                    marcada={preferencias[g]}
                    cambiar={(v) =>
                      setPreferencias({ ...preferencias, [g]: v })
                    }
                  />
                  <button
                    tabIndex={-1}
                    type="button"
                    onClick={() =>
                      setPreferencias({
                        ...preferencias,
                        [g]: !preferencias[g],
                      })
                    }
                  >
                    {ETIQUETA[g]}
                  </button>
                </div>
              ))}
            </div>
          </fieldset>
          <div className="mt-8 flex items-center gap-6">
            <Button type="submit" variant="outline" className="px-6">
              {pegando ? "Agregar la lista" : "Agregar"}
            </Button>
            <Button
              variant="link"
              size="texto"
              onClick={() => setPegando(!pegando)}
            >
              {pegando ? "Volver" : "Pegar una lista"}
            </Button>
          </div>
        </form>
        <p
          id="aviso"
          role="status"
          className="mt-5 line-clamp-2 text-rotulo-lg break-words text-carmin italic"
        >
          {aviso}
        </p>
        <div className="mt-auto">
          {!pegando && (
            <p className="mb-8 max-w-128 text-rotulo-lg italic">
              {lectores.length === 0
                ? "Marca Lectura junto a los voluntarios o continúa sin sortear lectores."
                : "Las casillas del encabezado se aplican a todos los nombres de la búsqueda."}
            </p>
          )}
          <Button
            className="w-full"
            onClick={() => (lectores.length ? irA("lectores") : irAParte(0, 1))}
          >
            {lectores.length ? "Pasar a la ruleta" : "Continuar sin sorteo"}
          </Button>
        </div>
      </div>
      <div className="min-w-0 flex-1 border-l-2 border-tinta pl-14">
        <div
          className="flex h-19 items-center justify-between gap-6"
          aria-live="polite"
        >
          <p className="font-titulo text-[62px] italic">
            {nombres.length} {nombres.length === 1 ? "asistente" : "asistentes"}
          </p>
          <p className="text-nota">
            {lectores.length} {lectores.length === 1 ? "lector" : "lectores"}{" "}
            <span className="mx-3 text-carmin">✦</span> {jugadores.length}{" "}
            {jugadores.length === 1 ? "jugador" : "jugadores"}
          </p>
        </div>
        <Filete className="mt-5" />
        <div className="mt-5 flex h-17 items-center justify-between gap-8">
          <div className="flex min-w-0 flex-1 items-center gap-4 border-b-2 border-tinta focus-within:border-carmin">
            <Search aria-hidden size={32} />
            <input
              type="search"
              autoComplete="off"
              aria-label="Buscar asistente"
              placeholder="Buscar asistente"
              className="h-16 min-w-0 flex-1 text-nota placeholder:text-tinta/65 focus-visible:outline-none"
              value={busca}
              onChange={(e) => filtrar(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="icon"
              size="icon"
              aria-label="Hoja anterior"
              disabled={!actual}
              className="disabled:opacity-30"
              onClick={() => setPagina(actual - 1)}
            >
              <ChevronLeft />
            </Button>
            <p className="rotulo">
              Hoja {actual + 1} de {paginas}
            </p>
            <Button
              variant="icon"
              size="icon"
              aria-label="Hoja siguiente"
              disabled={actual === paginas - 1}
              className="disabled:opacity-30"
              onClick={() => setPagina(actual + 1)}
            >
              <ChevronRight />
            </Button>
          </div>
        </div>
        <table className="mt-5 w-full table-fixed">
          <thead className="rotulo border-b-2 border-tinta">
            <tr className="h-16">
              <th scope="col" className="text-left font-medium">
                Nombre {clave && `(${filtrados.length})`}
              </th>
              {GRUPOS.map((g) => {
                const cantidad = filtrados.filter((n) =>
                  grupos[g].has(n)
                ).length
                return (
                  <th key={g} scope="col" className="w-48 font-medium">
                    <div className="flex items-center justify-center gap-1">
                      <Casilla
                        nombre={`${ETIQUETA[g]} para ${clave ? "los resultados" : "todos"}`}
                        marcada={cantidad > 0 && cantidad === filtrados.length}
                        parcial={cantidad > 0 && cantidad < filtrados.length}
                        deshabilitada={!filtrados.length}
                        cambiar={(activar) => actualizar(g, filtrados, activar)}
                      />
                      {ETIQUETA[g]}
                    </div>
                  </th>
                )
              })}
              <th className="w-15">
                <span className="sr-only">Quitar</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {visibles.map((n) => (
              <tr
                key={n}
                className="h-14.5 border-b-2 border-papel-sombra focus-within:bg-carmin-suave/50 hover:bg-carmin-suave/50"
              >
                <th
                  scope="row"
                  title={n}
                  className="truncate pr-3 text-left text-nota font-normal"
                >
                  {n}
                </th>
                {GRUPOS.map((g) => (
                  <td key={g} className="text-center">
                    <Casilla
                      nombre={`${ETIQUETA[g]} de ${n}`}
                      marcada={grupos[g].has(n)}
                      cambiar={(activar) => actualizar(g, [n], activar)}
                    />
                  </td>
                ))}
                <td className="text-right">
                  <Button
                    variant="icon"
                    size="icon"
                    aria-label={`Quitar a ${n}`}
                    title="Quitar"
                    onClick={() => {
                      quitar(n)
                      setAviso("Se quitó a " + n + ".")
                    }}
                  >
                    <X />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!visibles.length && (
          <div className="mt-36 flex flex-col items-center gap-6">
            <Vineta className="h-20" />
            <p className="font-titulo text-lectura italic">
              {clave ? "Sin coincidencias" : "La lista está vacía"}
            </p>
          </div>
        )}
      </div>
    </section>
  )
}
