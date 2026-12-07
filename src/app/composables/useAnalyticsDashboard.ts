import { computed, ref, watch, type Ref } from 'vue'
import { container } from '@/container'
import analyticsTypes from '@/infrastructure/analytics/di/types'
import { useOrganizationStore } from '@/app/stores/organization/OrganizationStore'
import { useToast } from '@/app/composables/useToast'
import { parseApiError } from '@/app/composables/useApiError'
import { moveItem } from '@/application/common/reorder'
import {
  CLASSIC_WIDGET_IDS, findAnalyticsWidget, isAnalyticsWidgetId, isClassicWidget, type AnalyticsWidgetId,
} from '@/app/config/analyticsWidgets'
import { effectiveWidgetOrder, replaceSubsetOrder } from '@/application/analytics/layoutOrder'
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
  /**
   * Limita las secciones a una wallet (analítica de wallet). Ahí no se muestran las
   * secciones clásicas, que son de toda la organización.
   */
  walletId?: string
}

/**
 * Tablero de la analítica: secciones clásicas (siempre visibles, se pueden mover) y
 * secciones opcionales que el usuario agrega. Sin personalizar se ve el orden de siempre
 * y no se hace ninguna consulta extra.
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

  const includeClassic = !walletId

  /** Orden completo guardable (clásicas + agregadas), sin ids de versiones futuras. */
  const fullOrder = computed<AnalyticsWidgetId[]>(() =>
    effectiveWidgetOrder(layout.value.widgets, CLASSIC_WIDGET_IDS, isAnalyticsWidgetId))

  /** Lo que se muestra en esta vista y en este orden. */
  const widgets = computed<AnalyticsWidgetId[]>(() =>
    includeClassic ? fullOrder.value : fullOrder.value.filter(id => !isClassicWidget(id)))

  const optionalWidgets = computed(() => fullOrder.value.filter(id => !isClassicWidget(id)))
  const compareWithPrevious = computed(() => layout.value.compareWithPrevious)
  const isCustomized = computed(() => optionalWidgets.value.length > 0 || compareWithPrevious.value)

  const requiredSections = computed<AnalyticsSectionId[]>(() => {
    const needed = new Set<AnalyticsSectionId>(optionalWidgets.value.flatMap(id => [...findAnalyticsWidget(id).requires]))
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

  /** Guarda siempre el orden completo (así el orden de las clásicas queda explícito). */
  function persistOrder(order: AnalyticsWidgetId[]) {
    if (order.join() === fullOrder.value.join()) return
    void updateLayout({ ...layout.value, widgets: order })
  }

  function addWidget(id: AnalyticsWidgetId) {
    if (fullOrder.value.includes(id)) return
    persistOrder([...fullOrder.value, id])
  }

  /** Solo las secciones opcionales se pueden quitar; las clásicas solo se mueven. */
  function removeWidget(id: AnalyticsWidgetId) {
    if (isClassicWidget(id)) return
    persistOrder(fullOrder.value.filter(w => w !== id))
  }

  /** Reordena lo visible; en la vista de wallet no desacomoda las clásicas del tablero general. */
  function reorderVisible(nextVisible: AnalyticsWidgetId[]) {
    persistOrder(includeClassic ? nextVisible : replaceSubsetOrder(fullOrder.value, nextVisible))
  }

  function moveWidget(id: AnalyticsWidgetId, direction: MoveDirection) {
    const from = widgets.value.indexOf(id)
    reorderVisible(moveItem(widgets.value, from, from + direction))
  }

  /** Coloca `id` en el lugar de `targetId` (arrastrar y soltar). */
  function reorderWidget(id: AnalyticsWidgetId, targetId: AnalyticsWidgetId) {
    reorderVisible(moveItem(widgets.value, widgets.value.indexOf(id), widgets.value.indexOf(targetId)))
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
    layout, widgets, optionalWidgets, compareWithPrevious, isCustomized, sections, loading, error,
    addWidget, removeWidget, moveWidget, reorderWidget, setCompareWithPrevious, resetToClassic, reload: loadSections,
  }
}
