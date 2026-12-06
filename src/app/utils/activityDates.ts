/** Formatos de fecha del historial de actividad (zona horaria local del navegador). */
const LOCALE = 'es-MX'
const MS_PER_DAY = 86_400_000

function isSameDay(a: Date, b: Date): boolean {
  return a.toDateString() === b.toDateString()
}

function yesterday(now: Date): Date {
  return new Date(now.getTime() - MS_PER_DAY)
}

/** "9:08 p.m." */
export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' })
}

/** "Hoy", "Ayer" o "lunes, 1 de diciembre". */
export function formatDayLabel(iso: string, now: Date = new Date()): string {
  const date = new Date(iso)
  if (isSameDay(date, now)) return 'Hoy'
  if (isSameDay(date, yesterday(now))) return 'Ayer'
  return date.toLocaleDateString(LOCALE, { weekday: 'long', day: 'numeric', month: 'long' })
}

/** Fecha y hora completas para el tooltip. */
export function formatFullDateTime(iso: string): string {
  return new Date(iso).toLocaleString(LOCALE, { dateStyle: 'medium', timeStyle: 'short' })
}

export interface DayGroup<T> {
  key: string
  label: string
  items: T[]
}

/** Agrupa elementos ya ordenados por fecha en bloques por día local. */
export function groupByDay<T extends { createdAt: string }>(items: readonly T[], now: Date = new Date()): DayGroup<T>[] {
  const groups = new Map<string, DayGroup<T>>()
  for (const item of items) {
    const key = new Date(item.createdAt).toDateString()
    let group = groups.get(key)
    if (!group) {
      group = { key, label: formatDayLabel(item.createdAt, now), items: [] }
      groups.set(key, group)
    }
    group.items.push(item)
  }
  return [...groups.values()]
}
