import { computed, ref, watch, type Ref } from 'vue'
import { container } from '@/container'
import analyticsTypes from '@/infrastructure/analytics/di/types'
import { useOrganizationStore } from '@/app/stores/organization/OrganizationStore'
import { useToast } from '@/app/composables/useToast'
import { parseApiError } from '@/app/composables/useApiError'
import { moveItem } from '@/application/common/reorder'
import { findAnalyticsWidget, isAnalyticsWidgetId, type AnalyticsWidgetId } from '@/app/config/analyticsWidgets'
import type UseCase from '@/application/common/useCase/UseCase'
import type { DateRangeSelection } from '@/application/analytics/dateRange'
import type { AnalyticsSectionsQuery } from '@/domain/analytics/repository/AnalyticsDashboardRepository'
import type { SaveAnalyticsLayoutDto } from '@/application/analytics/useCase/AnalyticsDashboardUseCases'
import {
  CLASSIC_ANALYTICS_LAYOUT,
  type AnalyticsLayout, type AnalyticsSectionId, type AnalyticsSectionsData,
} from '@/domain/analytics/entities/AnalyticsSections'

export type MoveDirection = -1 | 1

export interface AnalyticsDashboardOptions {
  range: Ref<DateRangeSelection>
  /** Limita las secciones a una wallet (analítica de wallet). */
  walletId?: string
}

/**
 * Tablero opcional de la analítica. La vista clásica no depende de esto: sin secciones
 * agregadas ni comparación no se hace ninguna consulta extra.
 */
export function useAnalyticsDashboard({ range, walletId }: AnalyticsDashboardOptions) {
  const orgStore = useOrganizationStore()
  const toast = useToast()
  const getSections = container.get<UseCase<AnalyticsSectionsQuery, AnalyticsSectionsData>>(analyticsTypes.getAnalyticsSectionsUseCase)
  const getLayout = container.get<UseCase<string, AnalyticsLayout>>(analyticsTypes.getAnalyticsLayoutUseCase)
  const saveLayout = container.get<UseCase<SaveAnalyticsLayoutDto, AnalyticsLayout>>(analyticsTypes.saveAnalyticsLayoutUseCase)

  const layout = ref<AnalyticsLayout>({ ...CLASSIC_ANALYTICS_LAYOUT })
  const sections = ref<AnalyticsSectionsData>({})
  const loading = ref(false)
  const error = ref('')
  let generation = 0

  /** Secciones agregadas que el panel conoce (ignora ids de versiones futuras). */
  const widgets = computed<AnalyticsWidgetId[]>(() => layout.value.widgets.filter(isAnalyticsWidgetId))
  const compareWithPrevious = computed(() => layout.value.compareWithPrevious)
  const isCustomized = computed(() => widgets.value.length > 0 || compareWithPrevious.value)

  const requiredSections = computed<AnalyticsSectionId[]>(() => {
    const needed = new Set<AnalyticsSectionId>(widgets.value.flatMap(id => [...findAnalyticsWidget(id).requires]))
    if (compareWithPrevious.value) needed.add('comparison')
    return [...needed].sort()
  })

  async function loadLayout() {
    const organizationId = orgStore.activeOrgId
    if (!organizationId) return
    try {
      layout.value = await getLayout.run(organizationId)
    } catch {
      layout.value = { ...CLASSIC_ANALYTICS_LAYOUT }
    }
  }

  async function loadSections() {
    const organizationId = orgStore.activeOrgId
    const current = ++generation
    if (!organizationId || !requiredSections.value.length) {
      sections.value = {}
      return
    }
    loading.value = true
    error.value = ''
    try {
      const data = await getSections.run({
        organizationId,
        sections: requiredSections.value,
        from: range.value.from,
        to: range.value.to,
        walletId,
      })
      if (current === generation) sections.value = data
    } catch (e) {
      if (current === generation) error.value = parseApiError(e)
    } finally {
      if (current === generation) loading.value = false
    }
  }

  /** Cambio optimista: se ve al instante y se revierte si no se pudo guardar. */
  async function updateLayout(next: AnalyticsLayout) {
    const organizationId = orgStore.activeOrgId
    if (!organizationId) return
    const previous = layout.value
    layout.value = next
    try {
      layout.value = await saveLayout.run({ organizationId, layout: next })
    } catch (e) {
      layout.value = previous
      toast.show(`No se pudo guardar tu tablero. ${parseApiError(e)}`, 'error')
    }
  }

  function addWidget(id: AnalyticsWidgetId) {
    if (widgets.value.includes(id)) return
    void updateLayout({ ...layout.value, widgets: [...layout.value.widgets, id] })
  }

  function removeWidget(id: AnalyticsWidgetId) {
    void updateLayout({ ...layout.value, widgets: layout.value.widgets.filter(w => w !== id) })
  }

  function persistOrder(widgetsInOrder: string[]) {
    if (widgetsInOrder.join() === layout.value.widgets.join()) return
    void updateLayout({ ...layout.value, widgets: widgetsInOrder })
  }

  function moveWidget(id: AnalyticsWidgetId, direction: MoveDirection) {
    const list = layout.value.widgets
    const from = list.indexOf(id)
    persistOrder(moveItem(list, from, from + direction))
  }

  /**
   * Coloca `id` en el lugar de `targetId` (arrastrar y soltar). Se usan ids y no índices
   * porque el layout guardado puede tener secciones que esta versión del panel no muestra.
   */
  function reorderWidget(id: AnalyticsWidgetId, targetId: AnalyticsWidgetId) {
    const list = layout.value.widgets
    persistOrder(moveItem(list, list.indexOf(id), list.indexOf(targetId)))
  }

  function setCompareWithPrevious(enabled: boolean) {
    void updateLayout({ ...layout.value, compareWithPrevious: enabled })
  }

  function resetToClassic() {
    void updateLayout({ ...CLASSIC_ANALYTICS_LAYOUT })
  }

  watch(() => orgStore.activeOrgId, () => void loadLayout(), { immediate: true })
  watch(
    () => [range.value.from, range.value.to, requiredSections.value.join(), orgStore.activeOrgId],
    () => void loadSections(),
    { immediate: true },
  )

  return {
    layout, widgets, compareWithPrevious, isCustomized, sections, loading, error,
    addWidget, removeWidget, moveWidget, reorderWidget, setCompareWithPrevious, resetToClassic, reload: loadSections,
  }
}
