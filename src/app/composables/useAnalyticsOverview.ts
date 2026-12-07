import { ref, watch, type Ref } from 'vue'
import { container } from '@/container'
import analyticsTypes from '@/infrastructure/analytics/di/types'
import { useOrganizationStore } from '@/app/stores/organization/OrganizationStore'
import { parseApiError } from '@/app/composables/useApiError'
import type UseCase from '@/application/common/useCase/UseCase'
import type { DateRangeSelection } from '@/application/analytics/dateRange'
import type { AnalyticsOverviewQuery } from '@/domain/analytics/repository/AnalyticsDashboardRepository'
import type { AnalyticsOverview } from '@/domain/analytics/entities/AnalyticsOverview'

/** Datos de las secciones clásicas de la analítica para el periodo elegido. */
export function useAnalyticsOverview(range: Ref<DateRangeSelection>) {
  const orgStore = useOrganizationStore()
  const getOverview = container.get<UseCase<AnalyticsOverviewQuery, AnalyticsOverview>>(analyticsTypes.getAnalyticsOverviewUseCase)

  const data = ref<AnalyticsOverview | null>(null)
  const loading = ref(false)
  const error = ref('')
  let generation = 0

  async function load() {
    const organizationId = orgStore.activeOrgId
    if (!organizationId) return
    const current = ++generation
    loading.value = true
    error.value = ''
    try {
      const result = await getOverview.run({ organizationId, from: range.value.from, to: range.value.to })
      if (current === generation) data.value = result
    } catch (e) {
      if (current === generation) {
        data.value = null
        error.value = parseApiError(e)
      }
    } finally {
      if (current === generation) loading.value = false
    }
  }

  watch(() => [range.value.from, range.value.to, orgStore.activeOrgId], () => void load(), { immediate: true })

  return { data, loading, error, reload: load }
}
