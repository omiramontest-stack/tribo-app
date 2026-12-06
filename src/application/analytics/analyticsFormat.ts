import type { ChartGranularity } from '@/domain/analytics/entities/AnalyticsSections'

const LOCALE = 'es-MX'
const PERCENT = 100
const DELTA_DECIMALS_FACTOR = 10
const MONTH_OFFSET = 1
const HALF = 2
/** A partir de este máximo el eje muestra también la marca intermedia. */
const MIN_MAX_FOR_MIDPOINT = 2

// ── Comparación entre periodos ────────────────────────────────────────────────

export type DeltaKind = 'up' | 'down' | 'same' | 'new' | 'none'

export interface Delta {
  kind: DeltaKind
  /** Variación porcentual redondeada a un decimal (solo up/down). */
  percent: number | null
}

/**
 * Variación contra el periodo anterior. Sin actividad en ambos → `none` (no se muestra);
 * de 0 a algo → `new` (un porcentaje sería infinito).
 */
export function compareValues(current: number, previous: number): Delta {
  if (current === 0 && previous === 0) return { kind: 'none', percent: null }
  if (previous === 0) return { kind: 'new', percent: null }
  if (current === previous) return { kind: 'same', percent: 0 }
  const percent = Math.round(((current - previous) / previous) * PERCENT * DELTA_DECIMALS_FACTOR) / DELTA_DECIMALS_FACTOR
  return { kind: current > previous ? 'up' : 'down', percent: Math.abs(percent) }
}

// ── Gráfica ───────────────────────────────────────────────────────────────────

function parseKey(key: string): Date {
  const [datePart, hourPart] = key.split('T')
  const [y, m, d] = datePart.split('-').map(Number)
  return new Date(y, m - MONTH_OFFSET, d, hourPart ? Number(hourPart) : 0)
}

/** Etiqueta corta del eje X: "9 p.m.", "6 dic" o "sem. 1 dic". */
export function bucketLabel(key: string, granularity: ChartGranularity): string {
  const date = parseKey(key)
  if (granularity === 'hour') return date.toLocaleTimeString(LOCALE, { hour: 'numeric' })
  const day = date.toLocaleDateString(LOCALE, { day: 'numeric', month: 'short' })
  return granularity === 'week' ? `sem. ${day}` : day
}

/** Etiqueta completa para el tooltip: "sáb 6 dic, 9 p.m." / "sáb 6 dic" / "semana del 1 dic". */
export function bucketTooltip(key: string, granularity: ChartGranularity): string {
  const date = parseKey(key)
  const day = date.toLocaleDateString(LOCALE, { weekday: 'short', day: 'numeric', month: 'short' })
  if (granularity === 'hour') return `${day}, ${date.toLocaleTimeString(LOCALE, { hour: 'numeric' })}`
  return granularity === 'week' ? `Semana del ${date.toLocaleDateString(LOCALE, { day: 'numeric', month: 'short' })}` : day
}

/** Marcas del eje Y sin repetidos: 0 → [0]; 1 → [1, 0]; 9 → [9, 5, 0]. */
export function axisTicks(max: number): number[] {
  if (max <= 0) return [0]
  if (max < MIN_MAX_FOR_MIDPOINT) return [max, 0]
  return [...new Set([max, Math.round(max / HALF), 0])]
}

export function formatNumber(value: number): string {
  return value.toLocaleString(LOCALE)
}

export function formatPercent(value: number): string {
  return `${value.toLocaleString(LOCALE, { maximumFractionDigits: 1 })}%`
}

/** "$1,250.00" en la moneda indicada (MXN por defecto). */
export function formatMoney(value: number, currency: string): string {
  try {
    return value.toLocaleString(LOCALE, { style: 'currency', currency, maximumFractionDigits: 2 })
  } catch {
    return `${currency} ${value.toLocaleString(LOCALE, { maximumFractionDigits: 2 })}`
  }
}
