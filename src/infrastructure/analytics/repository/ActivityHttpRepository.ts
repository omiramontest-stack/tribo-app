import 'reflect-metadata'
import { injectable } from 'inversify'

import type { ActivityQuery, ActivityRepository } from '@/domain/analytics/repository/ActivityRepository'
import type { ActivityExport, ActivityFilters, ActivityPage } from '@/domain/analytics/entities/ActivityItem'
import { apiClient } from '@/infrastructure/http/ApiClient'

const LIST_SEPARATOR = ','
const DEFAULT_EXPORT_FILENAME = 'actividad.csv'
const TRUNCATED_HEADER = 'x-export-truncated'
const FILENAME_PATTERN = /filename="?([^";]+)"?/i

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

  async exportCsv(organizationId: string, filters: ActivityFilters): Promise<ActivityExport> {
    const response = await apiClient.download(`/organizations/${organizationId}/analytics/activity/export?${filtersToParams(filters)}`)
    const disposition = response.headers.get('content-disposition') ?? ''
    return {
      file: await response.blob(),
      filename: FILENAME_PATTERN.exec(disposition)?.[1] ?? DEFAULT_EXPORT_FILENAME,
      truncated: response.headers.get(TRUNCATED_HEADER) === 'true',
    }
  }
}
