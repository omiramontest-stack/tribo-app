import type { ActivityFilters, ActivityPage } from '@/domain/analytics/entities/ActivityItem'

export interface ActivityQuery {
  organizationId: string
  filters: ActivityFilters
  cursor?: string | null
  limit?: number
}

export interface ActivityRepository {
  list(query: ActivityQuery): Promise<ActivityPage>
}
