import { computed, onScopeDispose, reactive, ref, watch, type Ref } from 'vue'
import { container } from '@/container'
import analyticsTypes from '@/infrastructure/analytics/di/types'
import { useOrganizationStore } from '@/app/stores/organization/OrganizationStore'
import { parseApiError } from '@/app/composables/useApiError'
import { typesForGroups, type ActivityFilterGroupId } from '@/app/config/activityKinds'
import { MS_PER_SECOND } from '@/application/common/time'
import type UseCase from '@/application/common/useCase/UseCase'
import type { ActivityQuery } from '@/domain/analytics/repository/ActivityRepository'
import type { ActivityExport, ActivityFilters, ActivityItem, ActivityPage } from '@/domain/analytics/entities/ActivityItem'
import type { ExportActivityDto } from '@/application/analytics/useCase/ExportActivityUseCase'

/** Cada cuánto se buscan eventos nuevos mientras el feed está visible. */
const NEW_EVENTS_POLL_MS = 30 * MS_PER_SECOND
/** Espera tras teclear en la búsqueda antes de consultar. */
const SEARCH_DEBOUNCE_MS = 350
/** Margen para que el navegador inicie la descarga antes de liberar el blob. */
const OBJECT_URL_REVOKE_DELAY_MS = MS_PER_SECOND

export interface ActivityFeedOptions {
  pageSize: number
  /** El feed solo consulta (y busca nuevos) mientras está activo, p. ej. con el drawer abierto. */
  active: Ref<boolean>
}

export interface ActivityFilterState {
  groups: ActivityFilterGroupId[]
  walletId: string
  search: string
}

/**
 * Estado del historial de actividad: paginación por cursor (scroll infinito), filtros,
 * aviso de eventos nuevos y exportación CSV. Las respuestas de consultas viejas se
 * descartan (contador de generación) para que un filtro rápido no muestre datos mezclados.
 */
export function useActivityFeed({ pageSize, active }: ActivityFeedOptions) {
  const orgStore = useOrganizationStore()
  const listUseCase = container.get<UseCase<ActivityQuery, ActivityPage>>(analyticsTypes.listActivityUseCase)
  const exportUseCase = container.get<UseCase<ExportActivityDto, ActivityExport>>(analyticsTypes.exportActivityUseCase)

  const items = ref<ActivityItem[]>([])
  const nextCursor = ref<string | null>(null)
  const loading = ref(false)
  const loadingMore = ref(false)
  const exporting = ref(false)
  const error = ref('')
  /** Eventos nuevos desde la última carga; `pageSize` o más se muestra como "N+". */
  const newCount = ref(0)
  const filters = reactive<ActivityFilterState>({ groups: [], walletId: '', search: '' })

  let generation = 0
  let pollTimer: ReturnType<typeof setInterval> | null = null
  let searchTimer: ReturnType<typeof setTimeout> | null = null

  const hasMore = computed(() => nextCursor.value !== null)
  const hasActiveFilters = computed(() => filters.groups.length > 0 || !!filters.walletId || !!filters.search.trim())

  function currentFilters(): ActivityFilters {
    return {
      types: filters.groups.length ? typesForGroups(filters.groups) : undefined,
      walletId: filters.walletId || undefined,
      search: filters.search.trim() || undefined,
    }
  }

  function query(cursor: string | null = null): ActivityQuery | null {
    const organizationId = orgStore.activeOrgId
    return organizationId ? { organizationId, filters: currentFilters(), cursor, limit: pageSize } : null
  }

  async function reload() {
    const q = query()
    if (!q) return
    const current = ++generation
    loading.value = true
    error.value = ''
    try {
      const page = await listUseCase.run(q)
      if (current !== generation) return
      items.value = page.items
      nextCursor.value = page.nextCursor
      newCount.value = 0
    } catch (e) {
      if (current === generation) error.value = parseApiError(e)
    } finally {
      if (current === generation) loading.value = false
    }
  }

  async function loadMore() {
    if (!nextCursor.value || loading.value || loadingMore.value) return
    const q = query(nextCursor.value)
    if (!q) return
    const current = generation
    loadingMore.value = true
    try {
      const page = await listUseCase.run(q)
      if (current !== generation) return
      const known = new Set(items.value.map(i => i.id))
      items.value = [...items.value, ...page.items.filter(i => !known.has(i.id))]
      nextCursor.value = page.nextCursor
    } catch (e) {
      if (current === generation) error.value = parseApiError(e)
    } finally {
      loadingMore.value = false
    }
  }

  /** Cuenta eventos más recientes que el primero mostrado, sin alterar la lista. */
  async function checkForNew() {
    if (document.visibilityState !== 'visible' || loading.value) return
    const q = query()
    if (!q) return
    const current = generation
    try {
      const page = await listUseCase.run(q)
      if (current !== generation) return
      const firstId = items.value[0]?.id
      const index = firstId ? page.items.findIndex(i => i.id === firstId) : page.items.length
      newCount.value = index === -1 ? page.items.length : index
    } catch {
      // Silencioso: es un aviso; el próximo ciclo lo reintenta.
    }
  }

  async function exportCsv(): Promise<{ truncated: boolean } | null> {
    const organizationId = orgStore.activeOrgId
    if (!organizationId || exporting.value) return null
    exporting.value = true
    try {
      const result = await exportUseCase.run({ organizationId, filters: currentFilters() })
      saveFile(result.file, result.filename)
      return { truncated: result.truncated }
    } finally {
      exporting.value = false
    }
  }

  function resetFilters() {
    filters.groups = []
    filters.walletId = ''
    filters.search = ''
  }

  function startPolling() {
    stopPolling()
    pollTimer = setInterval(() => void checkForNew(), NEW_EVENTS_POLL_MS)
  }

  function stopPolling() {
    if (pollTimer) clearInterval(pollTimer)
    pollTimer = null
  }

  watch(() => [filters.groups.slice(), filters.walletId], () => { if (active.value) void reload() })
  watch(() => filters.search, () => {
    if (searchTimer) clearTimeout(searchTimer)
    searchTimer = setTimeout(() => { if (active.value) void reload() }, SEARCH_DEBOUNCE_MS)
  })
  watch(active, (isActive) => {
    if (isActive) {
      void reload()
      startPolling()
    } else {
      stopPolling()
    }
  }, { immediate: true })
  watch(() => orgStore.activeOrgId, () => { if (active.value) void reload() })

  onScopeDispose(() => {
    stopPolling()
    if (searchTimer) clearTimeout(searchTimer)
  })

  return {
    items, loading, loadingMore, exporting, error, newCount, filters,
    hasMore, hasActiveFilters,
    reload, loadMore, exportCsv, resetFilters,
  }
}

function saveFile(file: Blob, filename: string) {
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), OBJECT_URL_REVOKE_DELAY_MS)
}
