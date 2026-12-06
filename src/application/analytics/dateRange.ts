/**
 * Rango de fechas de la analítica elegido en el panel. Siempre se envía a la API como
 * `from`/`to` (AAAA-MM-DD, ambos inclusivos) para que presets y rangos personalizados se
 * comporten igual.
 */
export type DateRangePresetId = 'today' | '7d' | '30d' | 'thisMonth' | 'lastMonth'
export type DateRangeKind = DateRangePresetId | 'custom'

export interface DateRangeSelection {
  kind: DateRangeKind
  /** AAAA-MM-DD inclusivo. */
  from: string
  /** AAAA-MM-DD inclusivo. */
  to: string
}

export const DATE_RANGE_PRESETS: readonly { id: DateRangePresetId; label: string }[] = [
  { id: 'today', label: 'Hoy' },
  { id: '7d', label: 'Últimos 7 días' },
  { id: '30d', label: 'Últimos 30 días' },
  { id: 'thisMonth', label: 'Este mes' },
  { id: 'lastMonth', label: 'Mes pasado' },
]

export const DEFAULT_DATE_RANGE_PRESET: DateRangePresetId = '7d'
/** Igual que `MAX_CUSTOM_RANGE_DAYS` de la API. */
export const MAX_RANGE_DAYS = 366

const LOCALE = 'es-MX'
const WEEK_DAYS = 7
const MONTH_DAYS = 30
const MONTH_OFFSET = 1
const DATE_KEY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/

// ── Fechas en días calendario locales ─────────────────────────────────────────

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)
}

export function toDateKey(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + MONTH_OFFSET)}-${pad(date.getDate())}`
}

export function parseDateKey(key: string): Date | null {
  const match = DATE_KEY_PATTERN.exec(key)
  if (!match) return null
  const [, y, m, d] = match.map(Number)
  const date = new Date(y, m - MONTH_OFFSET, d)
  return date.getMonth() === m - MONTH_OFFSET && date.getDate() === d ? date : null
}

/** Días incluidos en el rango (ambos extremos cuentan). */
export function selectionDayCount(selection: DateRangeSelection): number {
  const from = parseDateKey(selection.from)
  const to = parseDateKey(selection.to)
  if (!from || !to) return 0
  let count = 0
  for (let day = from; day <= to; day = addDays(day, 1)) count++
  return count
}

// ── Construcción ──────────────────────────────────────────────────────────────

export function presetSelection(id: DateRangePresetId, now: Date = new Date()): DateRangeSelection {
  const today = startOfDay(now)
  const range = (from: Date, to: Date): DateRangeSelection => ({ kind: id, from: toDateKey(from), to: toDateKey(to) })
  switch (id) {
    case 'today':     return range(today, today)
    case '7d':        return range(addDays(today, 1 - WEEK_DAYS), today)
    case '30d':       return range(addDays(today, 1 - MONTH_DAYS), today)
    case 'thisMonth': return range(new Date(today.getFullYear(), today.getMonth(), 1), today)
    case 'lastMonth': {
      const firstOfThisMonth = new Date(today.getFullYear(), today.getMonth(), 1)
      return range(new Date(today.getFullYear(), today.getMonth() - 1, 1), addDays(firstOfThisMonth, -1))
    }
  }
}

/** Mensaje de error para un rango personalizado, o `null` si es válido. */
export function validateCustomRange(from: string, to: string, now: Date = new Date()): string | null {
  const fromDate = parseDateKey(from)
  const toDate = parseDateKey(to)
  if (!fromDate || !toDate) return 'Elige la fecha inicial y la final.'
  if (fromDate > toDate) return 'La fecha inicial debe ser anterior a la final.'
  if (fromDate > startOfDay(now)) return 'El rango no puede empezar en el futuro.'
  if (selectionDayCount({ kind: 'custom', from, to }) > MAX_RANGE_DAYS) return `El rango máximo es de ${MAX_RANGE_DAYS} días.`
  return null
}

// ── Presentación y consulta ───────────────────────────────────────────────────

function shortDate(key: string, withYear: boolean): string {
  const date = parseDateKey(key)
  if (!date) return key
  return date.toLocaleDateString(LOCALE, { day: 'numeric', month: 'short', ...(withYear ? { year: 'numeric' } : {}) })
}

/** "Últimos 7 días" o "1 nov – 15 dic 2026". */
export function selectionLabel(selection: DateRangeSelection): string {
  if (selection.kind !== 'custom') {
    return DATE_RANGE_PRESETS.find(p => p.id === selection.kind)?.label ?? selection.kind
  }
  if (selection.from === selection.to) return shortDate(selection.from, true)
  const sameYear = selection.from.slice(0, 4) === selection.to.slice(0, 4)
  return `${shortDate(selection.from, !sameYear)} – ${shortDate(selection.to, true)}`
}

export function selectionQuery(selection: DateRangeSelection): string {
  return new URLSearchParams({ from: selection.from, to: selection.to }).toString()
}

/** Identificador para nombres de archivo: "2026-11-30_2026-12-06". */
export function selectionSlug(selection: DateRangeSelection): string {
  return `${selection.from}_${selection.to}`
}
