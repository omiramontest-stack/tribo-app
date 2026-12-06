import 'reflect-metadata'
import { injectable } from 'inversify'

import type { ActivityQuery, ActivityRepository } from '@/domain/analytics/repository/ActivityRepository'
import type { ActivityFilters, ActivityPage } from '@/domain/analytics/entities/ActivityItem'
import { apiClient } from '@/infrastructure/http/ApiClient'

const LIST_SEPARATOR = ','

function filtersToParams(filters: ActivityFilters): URLSearchParams {
  const params = new URLSearchParams()
  if (filters.types?.length) params.set('types', filters.types.join(LIST_SEPARATOR))
  if (filters.walletId) params.set('walletId', filters.walletId)
  const search = filters.search?.trim()
  if (search) params.set('q', search)
  return params
}

@injectable()
export class ActivityHttpRepository implements ActivityRepository {
  list({ organizationId, filters, cursor, limit }: ActivityQuery): Promise<ActivityPage> {
    const params = filtersToParams(filters)
    if (cursor) params.set('cursor', cursor)
    if (limit) params.set('limit', String(limit))
    return apiClient.get<ActivityPage>(`/organizations/${organizationId}/analytics/activity?${params}`)
  }
}
