/** Archivos que la app busca en public/audio (con extensión .mp3). */
export const AUDIOS = [
  // Voz
  "intro",
  "elegido",
  "parte-1",
  "parte-2",
  "parte-3",
  "parte-4",
  "parte-5",
  "parte-6",
  "parte-7",
  "juego-aguinaldos",
  "juego-villancicos",
  "juego-trivia",
  "despedida",
  // Efectos
  "tic",
  "redoble",
  "campanitas",
  "aplausos",
  "acierto",
  "error",
  "reloj",
  // Música
  "musica-fondo",
  // Canto
  "coro-gozos",
] as const

export type NombreAudio = (typeof AUDIOS)[number]
