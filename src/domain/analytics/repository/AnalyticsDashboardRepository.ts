import type { AnalyticsLayout, AnalyticsSectionId, AnalyticsSectionsData } from '@/domain/analytics/entities/AnalyticsSections'

export interface AnalyticsSectionsQuery {
  organizationId: string
  sections: readonly AnalyticsSectionId[]
  /** AAAA-MM-DD inclusivos. */
  from: string
  to: string
  walletId?: string
}

export interface AnalyticsDashboardRepository {
  getSections(query: AnalyticsSectionsQuery): Promise<AnalyticsSectionsData>
  getLayout(organizationId: string): Promise<AnalyticsLayout>
  saveLayout(organizationId: string, layout: AnalyticsLayout): Promise<AnalyticsLayout>
}
