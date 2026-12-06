import type { AnalyticsSectionId } from '@/domain/analytics/entities/AnalyticsSections'

/**
 * Catálogo de secciones opcionales del tablero. La vista clásica no cambia: el usuario
 * decide cuáles agregar desde "Personalizar". Cada widget declara qué datos necesita,
 * así la API calcula solo lo que se muestra.
 */
export const ANALYTICS_WIDGET_IDS = ['insights', 'revenue', 'opportunities', 'funnel', 'heatmap', 'topCustomers', 'tiers'] as const
export type AnalyticsWidgetId = typeof ANALYTICS_WIDGET_IDS[number]

export interface AnalyticsWidgetDef {
  id: AnalyticsWidgetId
  title: string
  description: string
  /** Contenido interno de un <svg> 24×24. */
  icon: string
  requires: readonly AnalyticsSectionId[]
  /** Ocupa todo el ancho del tablero (si no, media columna en escritorio). */
  wide: boolean
}

export const ANALYTICS_WIDGETS: readonly AnalyticsWidgetDef[] = [
  {
    id: 'insights',
    title: 'Resumen del periodo',
    description: 'Lo más importante en frases claras: qué subió, qué bajó y tu mejor momento.',
    icon: '<path d="M9 18h6M10 22h4M12 2a7 7 0 00-4 12.7V17h8v-2.3A7 7 0 0012 2z"/>',
    requires: ['comparison', 'heatmap'],
    wide: true,
  },
  {
    id: 'revenue',
    title: 'Ganancias',
    description: 'Ventas registradas, estimados con tu ticket promedio, costo de premios y retorno del programa.',
    icon: '<path d="M12 1v22M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/>',
    requires: ['revenue'],
    wide: true,
  },
  {
    id: 'opportunities',
    title: 'Oportunidades',
    description: 'Clientes a punto de ganar su premio, inactivos o que nunca usaron su pase.',
    icon: '<path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/>',
    requires: ['opportunities'],
    wide: true,
  },
  {
    id: 'funnel',
    title: 'Embudo de clientes',
    description: 'De pase emitido a cliente recurrente: dónde se quedan tus clientes.',
    icon: '<path d="M3 4h18l-7 8v6l-4 2v-8L3 4z"/>',
    requires: ['funnel'],
    wide: false,
  },
  {
    id: 'heatmap',
    title: 'Horarios de visita',
    description: 'Mapa de calor por día y hora para planear personal y campañas.',
    icon: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    requires: ['heatmap'],
    wide: false,
  },
  {
    id: 'topCustomers',
    title: 'Mejores clientes',
    description: 'Quién te visitó más en el periodo.',
    icon: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 01-10 0V4zM17 5h3v2a3 3 0 01-3 3M7 5H4v2a3 3 0 003 3"/>',
    requires: ['topCustomers'],
    wide: false,
  },
  {
    id: 'tiers',
    title: 'Niveles',
    description: 'Clientes en cada nivel y cuántos subieron en el periodo (wallets con upgrades).',
    icon: '<path d="M12 19V5M5 12l7-7 7 7"/>',
    requires: ['tiers'],
    wide: false,
  },
]

export function isAnalyticsWidgetId(value: string): value is AnalyticsWidgetId {
  return (ANALYTICS_WIDGET_IDS as readonly string[]).includes(value)
}

export function findAnalyticsWidget(id: AnalyticsWidgetId): AnalyticsWidgetDef {
  return ANALYTICS_WIDGETS.find(w => w.id === id)!
}
