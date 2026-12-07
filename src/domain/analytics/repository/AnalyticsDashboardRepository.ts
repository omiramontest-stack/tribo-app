import type { AnalyticsLayout, AnalyticsSectionId, AnalyticsSectionsData } from '@/domain/analytics/entities/AnalyticsSections'
import type { AnalyticsOverview } from '@/domain/analytics/entities/AnalyticsOverview'

export interface AnalyticsOverviewQuery {
  organizationId: string
  /** AAAA-MM-DD inclusivos. */
  from: string
  to: string
}

export interface AnalyticsSectionsQuery {
  organizationId: string
  sections: readonly AnalyticsSectionId[]
  /** AAAA-MM-DD inclusivos. */
  from: string
  to: string
  walletId?: string
}

export interface AnalyticsDashboardRepository {
  getOverview(query: AnalyticsOverviewQuery): Promise<AnalyticsOverview>
  getSections(query: AnalyticsSectionsQuery): Promise<AnalyticsSectionsData>
  getLayout(organizationId: string): Promise<AnalyticsLayout>
  saveLayout(organizationId: string, layout: AnalyticsLayout): Promise<AnalyticsLayout>
}
