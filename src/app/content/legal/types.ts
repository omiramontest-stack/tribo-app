/** Bloque de un documento legal: párrafo o lista con viñetas (sin HTML crudo). */
export type LegalBlock = string | { list: readonly string[] }

export interface LegalSection {
  /** Ancla para el índice (`#id`). */
  id: string
  title: string
  blocks: readonly LegalBlock[]
}

export interface LegalDocument {
  title: string
  summary: string
  sections: readonly LegalSection[]
}
