/** Secciones opcionales de la analítica (espejo de la API). */
export const ANALYTICS_SECTION_IDS = ['comparison', 'opportunities', 'funnel', 'heatmap', 'topCustomers', 'tiers'] as const
export type AnalyticsSectionId = typeof ANALYTICS_SECTION_IDS[number]

export type ChartGranularity = 'hour' | 'day' | 'week'

export interface PeriodTotals {
  scans: number
  redemptions: number
  newPasses: number
  activeCustomers: number
  retentionRate: number
}

export interface ComparisonSection {
  granularity: ChartGranularity
  current: PeriodTotals
  previous: PeriodTotals
  previousRange: { from: string; to: string }
  series: { key: string; current: number; previous: number }[]
}

export interface CustomerRef {
  passToken: string
  walletId: string
  walletName: string
  name: string
}

export interface Opportunity {
  count: number
  sample: CustomerRef[]
}

export interface OpportunitiesSection {
  nearReward: Opportunity
  inactive: Opportunity
  neverUsed: Opportunity
}

export interface FunnelSection {
  issued: number
  visited: number
  returning: number
  redeemed: number
}

/** cells[díaDeLaSemana][hora]: 0 = lunes, horas 0–23. */
export interface HeatmapSection {
  cells: number[][]
  total: number
}

export interface TopCustomer extends CustomerRef {
  visits: number
  redemptions: number
  lastVisitAt: string
}

export interface TiersSection {
  distribution: { level: number; activeCount: number }[]
  upgradesInPeriod: number
}

export interface AnalyticsSectionsData {
  comparison?: ComparisonSection
  opportunities?: OpportunitiesSection
  funnel?: FunnelSection
  heatmap?: HeatmapSection
  topCustomers?: TopCustomer[]
  tiers?: TiersSection | null
}

/** Tablero del miembro: secciones agregadas (en orden) y comparación con el periodo anterior. */
export interface AnalyticsLayout {
  widgets: string[]
  compareWithPrevious: boolean
}

export const CLASSIC_ANALYTICS_LAYOUT: AnalyticsLayout = { widgets: [], compareWithPrevious: false }
