/**
 * Orden efectivo del tablero de analítica.
 *
 * - Las secciones clásicas siempre se muestran (se pueden mover, no quitar).
 * - Un layout guardado sin ninguna clásica es de antes de poder moverlas: se muestran
 *   las clásicas en su orden de siempre y después las agregadas (nada cambia).
 * - Un layout con clásicas ya fue reordenado por el usuario: se respeta; si falta alguna
 *   clásica (p. ej. una nueva en una versión futura) se agrega al inicio.
 */
export function effectiveWidgetOrder<T extends string>(
  stored: readonly string[],
  classicIds: readonly T[],
  isKnown: (id: string) => id is T,
): T[] {
  const known = [...new Set(stored.filter(isKnown))]
  const hasClassic = known.some(id => classicIds.includes(id))
  if (!hasClassic) return [...classicIds, ...known]
  const missing = classicIds.filter(id => !known.includes(id))
  return [...missing, ...known]
}

/**
 * Reordena solo un subconjunto dentro de la lista completa, dejando el resto en su lugar.
 * Ej.: en la analítica de una wallet (sin clásicas) mover las opcionales no desacomoda
 * las clásicas del tablero general.
 */
export function replaceSubsetOrder<T>(full: readonly T[], reorderedSubset: readonly T[]): T[] {
  const subset = new Set(reorderedSubset)
  let next = 0
  return full.map(item => (subset.has(item) ? reorderedSubset[next++] : item))
}
