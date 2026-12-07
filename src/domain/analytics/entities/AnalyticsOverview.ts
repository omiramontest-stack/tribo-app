import type { ChartGranularity } from '@/domain/analytics/entities/AnalyticsSections'

/** Datos de la vista clásica de la analítica (respuesta de `/organizations/:id/analytics`). */
export interface OverviewSummary {
  activeWallets: number
  totalPasses: number
  totalScans: number
  totalRedemptions: number
  retentionRate: number
  newPassesInPeriod: number
}

export interface ChartPoint {
  date: string
  count: number
}

export interface TopWallet {
  walletId: string
  walletName: string
  walletType: string
  activeCount: number
  totalScans: number
  delta7d: number
}

export interface EventBreakdownItem {
  type: string
  count: number
  percent: number
}

/** Últimos eventos que la API incluye en la respuesta (usados en la exportación CSV). */
export interface RecentActivityItem {
  type: string
  passFirstName: string
  passLastName: string
  walletName: string
  createdAt: string
}

export interface AnalyticsOverview {
  summary: OverviewSummary
  chartByDay: ChartPoint[]
  /** Serie con granularidad (hora/día/semana); versiones previas de la API no la envían. */
  chart?: { granularity: ChartGranularity; points: ChartPoint[] }
  topWallets: TopWallet[]
  eventBreakdown: EventBreakdownItem[]
  recentActivity?: RecentActivityItem[]
}
