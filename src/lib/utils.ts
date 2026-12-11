import { createCn } from "cn/config"

// Sin esto, `cn` toma `text-nota` por un color y lo borra al ver `text-tinta`.
// Los nombres son los de @theme en global.css.
export const cn = createCn({
  extend: {
    theme: {
      text: [
        "rotulo",
        "rotulo-lg",
        "nota",
        "lectura",
        "subtitulo",
        "titulo",
        "titulo-lg",
        "portada",
        "acertijo",
        "cifra",
        "cuenta",
      ],
      font: ["titulo", "titulo-sc", "texto", "rotulo", "emoji"],
      tracking: ["rotulo"],
      radius: ["papel"],
    },
  },
})
