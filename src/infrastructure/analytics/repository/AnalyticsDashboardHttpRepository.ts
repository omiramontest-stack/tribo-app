import 'reflect-metadata'
import { injectable } from 'inversify'

import type {
  AnalyticsDashboardRepository, AnalyticsOverviewQuery, AnalyticsSectionsQuery,
} from '@/domain/analytics/repository/AnalyticsDashboardRepository'
import type { AnalyticsOverview } from '@/domain/analytics/entities/AnalyticsOverview'
import type { AnalyticsLayout, AnalyticsSectionsData } from '@/domain/analytics/entities/AnalyticsSections'
import { apiClient } from '@/infrastructure/http/ApiClient'

const LIST_SEPARATOR = ','

@injectable()
export class AnalyticsDashboardHttpRepository implements AnalyticsDashboardRepository {
  getOverview({ organizationId, from, to }: AnalyticsOverviewQuery): Promise<AnalyticsOverview> {
    const params = new URLSearchParams({ from, to })
    return apiClient.get<AnalyticsOverview>(`/organizations/${organizationId}/analytics?${params}`)
  }

  getSections({ organizationId, sections, from, to, walletId }: AnalyticsSectionsQuery): Promise<AnalyticsSectionsData> {
    const params = new URLSearchParams({ sections: sections.join(LIST_SEPARATOR), from, to })
    if (walletId) params.set('walletId', walletId)
    return apiClient.get<AnalyticsSectionsData>(`/organizations/${organizationId}/analytics/sections?${params}`)
  }

  getLayout(organizationId: string): Promise<AnalyticsLayout> {
    return apiClient.get<AnalyticsLayout>(`/organizations/${organizationId}/analytics/layout`)
  }

  saveLayout(organizationId: string, layout: AnalyticsLayout): Promise<AnalyticsLayout> {
    return apiClient.put<AnalyticsLayout>(`/organizations/${organizationId}/analytics/layout`, layout)
  }
}
