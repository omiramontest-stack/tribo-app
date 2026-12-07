import type { AnalyticsSectionId } from '@/domain/analytics/entities/AnalyticsSections'

/**
 * Catálogo de secciones opcionales del tablero. La vista clásica no cambia: el usuario
 * decide cuáles agregar desde "Personalizar". Cada widget declara qué datos necesita,
 * así la API calcula solo lo que se muestra.
 */
/** Secciones de siempre: se pueden mover pero no quitar (y no piden datos extra). */
export const CLASSIC_WIDGET_IDS = ['kpis', 'trend', 'activity', 'eventTypes', 'topWallets'] as const
export const OPTIONAL_WIDGET_IDS = ['insights', 'revenue', 'opportunities', 'funnel', 'heatmap', 'topCustomers', 'tiers'] as const
export const ANALYTICS_WIDGET_IDS = [...CLASSIC_WIDGET_IDS, ...OPTIONAL_WIDGET_IDS] as const
export type ClassicWidgetId = typeof CLASSIC_WIDGET_IDS[number]
export type AnalyticsWidgetId = typeof ANALYTICS_WIDGET_IDS[number]

/** Ancho en el tablero (grilla de 6 columnas en escritorio). */
export type WidgetSize = 'full' | 'wide' | 'half' | 'narrow'

export interface AnalyticsWidgetDef {
  id: AnalyticsWidgetId
  title: string
  description: string
  /** Contenido interno de un <svg> 24×24. */
  icon: string
  requires: readonly AnalyticsSectionId[]
  size: WidgetSize
  kind: 'classic' | 'optional'
}

export const ANALYTICS_WIDGETS: readonly AnalyticsWidgetDef[] = [
  {
    id: 'kpis',
    title: 'Indicadores',
    description: 'Escaneos, pases activos, nuevos pases, canjes y retención del periodo.',
    icon: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 6-6"/>',
    requires: [],
    size: 'full',
    kind: 'classic',
  },
  {
    id: 'trend',
    title: 'Escaneos en el tiempo',
    description: 'Visitas por hora, día o semana según el periodo.',
    icon: '<path d="M3 21h18"/><rect x="5" y="10" width="3" height="8" rx="1"/><rect x="10.5" y="6" width="3" height="12" rx="1"/><rect x="16" y="13" width="3" height="5" rx="1"/>',
    requires: [],
    size: 'wide',
    kind: 'classic',
  },
  {
    id: 'activity',
    title: 'Actividad reciente',
    description: 'Lo último que pasó en tus wallets, en vivo.',
    icon: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    requires: [],
    size: 'narrow',
    kind: 'classic',
  },
  {
    id: 'eventTypes',
    title: 'Actividad por tipo',
    description: 'Qué tipo de eventos ocurrieron en el periodo.',
    icon: '<path d="M4 6h16M4 12h10M4 18h6"/>',
    requires: [],
    size: 'half',
    kind: 'classic',
  },
  {
    id: 'topWallets',
    title: 'Wallets con más actividad',
    description: 'Ranking de tus wallets por escaneos en el periodo.',
    icon: '<rect x="2" y="6" width="20" height="14" rx="2"/><path d="M2 10h20"/>',
    requires: [],
    size: 'half',
    kind: 'classic',
  },
  {
    id: 'insights',
    title: 'Resumen del periodo',
    description: 'Lo más importante en frases claras: qué subió, qué bajó y tu mejor momento.',
    icon: '<path d="M9 18h6M10 22h4M12 2a7 7 0 00-4 12.7V17h8v-2.3A7 7 0 0012 2z"/>',
    requires: ['comparison', 'heatmap'],
    size: 'full',
    kind: 'optional',
  },
  {
    id: 'revenue',
    title: 'Ganancias',
    description: 'Ventas registradas, estimados con tu ticket promedio, costo de premios y retorno del programa.',
    icon: '<path d="M12 1v22M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/>',
    requires: ['revenue'],
    size: 'full',
    kind: 'optional',
  },
  {
    id: 'opportunities',
    title: 'Oportunidades',
    description: 'Clientes a punto de ganar su premio, inactivos o que nunca usaron su pase.',
    icon: '<path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/>',
    requires: ['opportunities'],
    size: 'full',
    kind: 'optional',
  },
  {
    id: 'funnel',
    title: 'Embudo de clientes',
    description: 'De pase emitido a cliente recurrente: dónde se quedan tus clientes.',
    icon: '<path d="M3 4h18l-7 8v6l-4 2v-8L3 4z"/>',
    requires: ['funnel'],
    size: 'half',
    kind: 'optional',
  },
  {
    id: 'heatmap',
    title: 'Horarios de visita',
    description: 'Mapa de calor por día y hora para planear personal y campañas.',
    icon: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    requires: ['heatmap'],
    size: 'half',
    kind: 'optional',
  },
  {
    id: 'topCustomers',
    title: 'Mejores clientes',
    description: 'Quién te visitó más en el periodo.',
    icon: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 01-10 0V4zM17 5h3v2a3 3 0 01-3 3M7 5H4v2a3 3 0 003 3"/>',
    requires: ['topCustomers'],
    size: 'half',
    kind: 'optional',
  },
  {
    id: 'tiers',
    title: 'Niveles',
    description: 'Clientes en cada nivel y cuántos subieron en el periodo (wallets con upgrades).',
    icon: '<path d="M12 19V5M5 12l7-7 7 7"/>',
    requires: ['tiers'],
    size: 'half',
    kind: 'optional',
  },
]

export function isClassicWidget(id: AnalyticsWidgetId): id is ClassicWidgetId {
  return (CLASSIC_WIDGET_IDS as readonly string[]).includes(id)
}

export function isAnalyticsWidgetId(value: string): value is AnalyticsWidgetId {
  return (ANALYTICS_WIDGET_IDS as readonly string[]).includes(value)
}

export function findAnalyticsWidget(id: AnalyticsWidgetId): AnalyticsWidgetDef {
  return ANALYTICS_WIDGETS.find(w => w.id === id)!
}
