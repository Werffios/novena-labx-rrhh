import { defineCollection } from "astro:content"
import { glob } from "astro/loaders"
import { z } from "astro/zod"

const novena = defineCollection({
  loader: glob({ pattern: "*.md", base: "./src/content/novena" }),
  schema: z.object({
    titulo: z.string(),
    corto: z.string(),
    orden: z.number().int().min(1).max(7),
    tipo: z.enum(["oracion", "gozos", "villancico"]),
    lector: z.boolean(),
  }),
})

export const collections = { novena }
