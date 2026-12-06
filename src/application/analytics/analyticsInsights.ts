import type { ComparisonSection, HeatmapSection } from '@/domain/analytics/entities/AnalyticsSections'
import { compareValues, formatNumber, formatPercent } from '@/application/analytics/analyticsFormat'

/**
 * Resumen en lenguaje natural del periodo, a partir de la comparación y del mapa de
 * calor. Puro y determinista: fácil de probar y de traducir.
 */
export type InsightTone = 'positive' | 'negative' | 'neutral'

export interface Insight {
  id: string
  tone: InsightTone
  text: string
}

const WEEKDAYS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'] as const
const HOURS_PER_DAY = 24
const NOON = 12

function hourLabel(hour: number): string {
  const display = hour % NOON === 0 ? NOON : hour % NOON
  return `${display} ${hour < NOON ? 'a.m.' : 'p.m.'}`
}

function plural(count: number, singular: string, pluralForm: string): string {
  return `${formatNumber(count)} ${count === 1 ? singular : pluralForm}`
}

function trendInsight(id: string, label: string, current: number, previous: number): Insight | null {
  const delta = compareValues(current, previous)
  switch (delta.kind) {
    case 'up':   return { id, tone: 'positive', text: `${label} subieron ${formatPercent(delta.percent ?? 0)} vs el periodo anterior (${formatNumber(current)} vs ${formatNumber(previous)}).` }
    case 'down': return { id, tone: 'negative', text: `${label} bajaron ${formatPercent(delta.percent ?? 0)} vs el periodo anterior (${formatNumber(current)} vs ${formatNumber(previous)}).` }
    case 'new':  return { id, tone: 'positive', text: `${label}: ${formatNumber(current)} en este periodo; en el anterior no hubo.` }
    case 'same': return { id, tone: 'neutral', text: `${label} se mantuvieron igual que el periodo anterior (${formatNumber(current)}).` }
    default:     return null
  }
}

function bestTimeInsight(heatmap: HeatmapSection): Insight | null {
  if (heatmap.total === 0) return null
  let best = { day: 0, hour: 0, count: 0 }
  heatmap.cells.forEach((hours, day) => hours.forEach((count, hour) => {
    if (count > best.count) best = { day, hour, count }
  }))
  const nextHour = (best.hour + 1) % HOURS_PER_DAY
  return {
    id: 'best-time',
    tone: 'neutral',
    text: `Tu momento más fuerte es el ${WEEKDAYS[best.day]} de ${hourLabel(best.hour)} a ${hourLabel(nextHour)}: ideal para tener personal y enviar campañas.`,
  }
}

export function buildInsights(comparison?: ComparisonSection, heatmap?: HeatmapSection): Insight[] {
  if (!comparison) return heatmap ? [bestTimeInsight(heatmap)].filter((i): i is Insight => !!i) : []
  const { current, previous } = comparison

  if (current.scans === 0 && current.newPasses === 0 && current.redemptions === 0) {
    const hadActivity = previous.scans > 0
    return [{
      id: 'no-activity',
      tone: hadActivity ? 'negative' : 'neutral',
      text: hadActivity
        ? `No hubo visitas en este periodo; en el anterior hubo ${plural(previous.scans, 'visita', 'visitas')}.`
        : 'Aún no hay actividad en este periodo.',
    }]
  }

  const insights = [
    trendInsight('scans', 'Las visitas', current.scans, previous.scans),
    trendInsight('new-passes', 'Los clientes nuevos', current.newPasses, previous.newPasses),
    current.redemptions > 0
      ? { id: 'redemptions', tone: 'positive' as const, text: `Entregaste ${plural(current.redemptions, 'premio', 'premios')} en este periodo.` }
      : null,
    current.activeCustomers > 0
      ? { id: 'retention', tone: 'neutral' as const, text: `${formatPercent(current.retentionRate)} de tus clientes con pase te visitó en este periodo (${plural(current.activeCustomers, 'cliente', 'clientes')}).` }
      : null,
    heatmap ? bestTimeInsight(heatmap) : null,
  ]
  return insights.filter((i): i is Insight => !!i)
}
