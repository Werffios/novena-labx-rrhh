import assert from "node:assert/strict"
import { registerHooks } from "node:module"
import { beforeEach, test } from "node:test"
import { disponibles } from "../src/lib/nombres.ts"
import { reloj } from "../src/lib/reloj.ts"

// Ejecutar con node --test. El navegador y el almacenamiento real no intervienen.
const memoria = new Map()
Object.defineProperty(globalThis, "localStorage", {
  value: {
    getItem: (clave) => memoria.get(clave) ?? null,
    setItem: (clave, valor) => memoria.set(clave, valor),
    removeItem: (clave) => memoria.delete(clave),
  },
})
const alias = registerHooks({
  resolve(nombre, contexto, siguiente) {
    return siguiente(
      nombre.startsWith("@/")
        ? new URL("../src/" + nombre.slice(2) + ".ts", import.meta.url).href
        : nombre,
      contexto
    )
  },
})
const { useJuego, contarPuntos } = await import("../src/store/juego.ts")
alias.deregister()
const estado = useJuego.getState
beforeEach(() => estado().reiniciar())

test("una sesión anterior conserva ambos grupos, los turnos y el marcador", async () => {
  memoria.set(
    useJuego.persist.getOptions().name,
    JSON.stringify({
      version: 2,
      state: {
        nombres: ["Ana", "Paz"],
        usados: ["Ana"],
        asignaciones: { gozos: "Ana" },
        puntos: { a: "Paz" },
      },
    })
  )
  await useJuego.persist.rehydrate()
  assert.deepEqual(estado().lectores, ["Ana", "Paz"])
  assert.deepEqual(estado().jugadores, ["Ana", "Paz"])
  assert.deepEqual(estado().asignaciones, { gozos: "Ana" })
  assert.equal(estado().puntos.a, "Paz")
})

test("las dos casillas son independientes y se respeta el grupo de cada actividad", () => {
  const { inscribir, participar, asignar, guardarBoleta, darPunto } = estado()
  inscribir(["Ana", "Luz", "Juan", "Leo", "ANA"])
  assert.deepEqual(estado().lectores, [])
  assert.deepEqual(estado().jugadores, ["Ana", "Luz", "Juan", "Leo"])
  participar("lectores", ["Ana", "Juan"], true)
  participar("jugadores", ["Ana", "Leo"], false)
  asignar("a", "Luz")
  darPunto("b", "Ana")
  guardarBoleta({ personas: ["Leo", "Juan"], aguinaldo: "estatua" })
  assert.deepEqual(estado().asignaciones, {})
  assert.deepEqual(estado().boletas, [])
  assert.deepEqual(estado().puntos, {})
  for (let i = 0; i < 6; i++) {
    const opciones = disponibles(estado().lectores, estado().usados)
    asignar("p" + i, opciones[0])
  }
  assert.deepEqual(Object.values(estado().asignaciones), [
    "Ana",
    "Juan",
    "Ana",
    "Juan",
    "Ana",
    "Juan",
  ])
  darPunto("b", "Luz")
  guardarBoleta({ personas: ["Luz", "Juan"], aguinaldo: "estatua" })
  participar("lectores", ["Ana"], false)
  participar("jugadores", ["Luz"], false)
  assert.deepEqual(Object.values(estado().asignaciones), [
    "Juan",
    "Juan",
    "Juan",
  ])
  assert.deepEqual(contarPuntos(estado().puntos), [
    { nombre: "Luz", puntos: 1 },
  ])
  assert.equal(estado().boletas.length, 1)
})

test("se puede volver desde el índice y recargar con grupos vacíos o una pareja parcial", async () => {
  const { inscribir, irAParte, irAPagina, irA, elegirPareja, guardarTarjeta } =
    estado()
  inscribir(["Paz", "Luz"])
  elegirPareja(["Paz"])
  irAParte(4, 1)
  irAPagina(6)
  guardarTarjeta("trivia-autor", 12)
  irA("inscripcion")
  irA("novena")
  await useJuego.persist.rehydrate()
  assert.deepEqual(estado().lectores, [])
  assert.deepEqual(estado().pareja, ["Paz"])
  assert.equal(estado().pagina, 6)
  assert.equal(estado().parte, 4)
  assert.equal(estado().tarjetas["trivia-autor"], 12)
  estado().quitar("Paz")
  assert.deepEqual(estado().pareja, [])
  estado().reiniciar()
  assert.deepEqual(estado().tarjetas, {})
  assert.deepEqual(estado().jugadores, [])
})

test("dos pausas consecutivas congelan el tiempo y el giro, salir lo cancela", async (t) => {
  let ahora = 1000
  t.mock.method(performance, "now", () => ahora)
  const inicio = reloj.ahora()
  const eventos = []
  const control = new AbortController()
  const animacion = reloj.animar(
    {
      pause: () => eventos.push("pausa"),
      play: () => eventos.push("seguir"),
      stop: () => eventos.push("salir"),
      finished: Promise.resolve(),
    },
    control.signal
  )
  for (let i = 0; i < 2; i++) {
    reloj.pausar(true)
    ahora += 7000
    assert.equal(reloj.ahora(), inicio)
    reloj.pausar(false)
  }
  ahora += 350
  assert.equal(reloj.ahora() - inicio, 350)
  control.abort()
  await animacion
  assert.deepEqual(eventos, ["pausa", "seguir", "pausa", "seguir", "salir"])
})
