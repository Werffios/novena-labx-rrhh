/** Tiempos en segundos, para Motion. Los de CSS están en global.css. */
export const DUR = {
  rapido: 0.12,
  base: 0.22,
  escena: 0.6,
  fundido: 0.15,
  caida: 0.42,
  giro: 5.6,
} as const

type Curva = [number, number, number, number]

export const CURVA = {
  papel: [0.22, 0.8, 0.24, 1] as Curva,
  sello: [0.16, 1, 0.3, 1] as Curva,
  /** Un papel que resbala de la mesa: empieza lento y se va. */
  caida: [0.5, 0, 0.85, 0.35] as Curva,
  /** Arranca con fuerza y frena largo, como una ruleta pesada. */
  giro: [0.13, 0.62, 0.16, 1] as Curva,
}

export const RESORTE = {
  tarjeta: { type: "spring", stiffness: 150, damping: 17, mass: 1.1 },
  rebote: {
    type: "spring",
    stiffness: 90,
    damping: 9,
    restDelta: 0.1,
    restSpeed: 1,
  },
  golpe: { type: "spring", stiffness: 700, damping: 16 },
} as const
