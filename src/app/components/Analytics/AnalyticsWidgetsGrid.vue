<script setup lang="ts">
import WidgetCard from '@/app/components/Analytics/widgets/WidgetCard.vue'
import InsightsWidget from '@/app/components/Analytics/widgets/InsightsWidget.vue'
import OpportunitiesWidget from '@/app/components/Analytics/widgets/OpportunitiesWidget.vue'
import FunnelWidget from '@/app/components/Analytics/widgets/FunnelWidget.vue'
import HeatmapWidget from '@/app/components/Analytics/widgets/HeatmapWidget.vue'
import TopCustomersWidget from '@/app/components/Analytics/widgets/TopCustomersWidget.vue'
import TiersWidget from '@/app/components/Analytics/widgets/TiersWidget.vue'
import RevenueWidget from '@/app/components/Analytics/widgets/RevenueWidget.vue'
import KpisWidget from '@/app/components/Analytics/widgets/KpisWidget.vue'
import TrendWidget from '@/app/components/Analytics/widgets/TrendWidget.vue'
import ActivityWidget from '@/app/components/Analytics/widgets/ActivityWidget.vue'
import EventTypesWidget from '@/app/components/Analytics/widgets/EventTypesWidget.vue'
import TopWalletsWidget from '@/app/components/Analytics/widgets/TopWalletsWidget.vue'
import type { AnalyticsOverview } from '@/domain/analytics/entities/AnalyticsOverview'
import { computed, nextTick } from 'vue'
import { findAnalyticsWidget, isClassicWidget, type AnalyticsWidgetId } from '@/app/config/analyticsWidgets'
import { REORDER_INDEX_ATTR, useDragReorder } from '@/app/composables/useDragReorder'
import type { AnalyticsSectionsData } from '@/domain/analytics/entities/AnalyticsSections'

/** Todas las secciones del tablero (clásicas y agregadas), en el orden del usuario. */
const props = withDefaults(defineProps<{
  widgets: readonly AnalyticsWidgetId[]
  sections: AnalyticsSectionsData
  loading: boolean
  error: string
  /** Datos de las secciones clásicas (solo en la analítica general). */
  overview?: AnalyticsOverview | null
  overviewLoading?: boolean
  /** Mostrar la comparación con el periodo anterior en indicadores y gráfica. */
  compare?: boolean
}>(), { overview: null, overviewLoading: false, compare: false })
const emit = defineEmits<{
  remove: [id: AnalyticsWidgetId]
  retry: []
  openHistory: []
  /** Mover `id` al lugar que ocupa `targetId`. */
  reorder: [id: AnalyticsWidgetId, targetId: AnalyticsWidgetId]
}>()

const { draggingIndex, overIndex, offset, startDrag, moveByKeyboard } = useDragReorder(
  (from, to) => emit('reorder', props.widgets[from], props.widgets[to]),
  () => props.widgets.length,
)

const handleId = (id: AnalyticsWidgetId) => `analytics-widget-handle-${id}`

/** Con teclado el foco vuelve al asa de la sección movida para seguir moviéndola. */
async function onHandleKey(index: number, event: KeyboardEvent) {
  const id = props.widgets[index]
  moveByKeyboard(index, event)
  await nextTick()
  document.getElementById(handleId(id))?.focus()
}

function cardState(index: number) {
  const dragging = draggingIndex.value === index
  return {
    class: {
      'awg-dragging': dragging,
      'awg-drop-target': draggingIndex.value !== null && overIndex.value === index && !dragging,
    },
    style: dragging ? { transform: `translate(${offset.value.x}px, ${offset.value.y}px)` } : undefined,
  }
}

const comparison = computed(() => (props.compare ? props.sections.comparison ?? null : null))
const chartPoints = computed(() => props.overview?.chart?.points ?? props.overview?.chartByDay ?? [])
const chartGranularity = computed(() => props.overview?.chart?.granularity ?? 'day')
/** Periodo anterior alineado barra por barra (solo con "Comparar" activo). */
const previousSeries = computed(() => comparison.value?.series.map(p => p.previous) ?? [])
const scanSeries = computed(() => chartPoints.value.map(p => p.count))

/** Mensaje de "sin datos" por sección, o `null` si hay algo que mostrar. */
function emptyMessage(id: AnalyticsWidgetId): string | null {
  const s = props.sections
  const o = props.overview
  switch (id) {
    case 'eventTypes': return o && !o.eventBreakdown.length ? 'Sin actividad en este periodo.' : null
    case 'topWallets': return o && !o.topWallets.length ? 'Aún no tienes wallets con actividad.' : null
    case 'funnel': return s.funnel && s.funnel.issued === 0 ? 'Aún no tienes pases activos.' : null
    case 'topCustomers': return s.topCustomers && !s.topCustomers.length ? 'Sin visitas en este periodo.' : null
    case 'tiers': return s.tiers === null ? 'No hay niveles (upgrades) configurados.' : null
    default: return null
  }
}

function isLoading(id: AnalyticsWidgetId): boolean {
  if (isClassicWidget(id)) return id !== 'activity' && props.overviewLoading && !props.overview
  return props.loading && !findAnalyticsWidget(id).requires.every(section => section in props.sections)
}
</script>

<template>
  <div class="awg">
    <div v-if="error" class="awg-error" role="alert">
      {{ error }}
      <button type="button" @click="emit('retry')">Reintentar</button>
    </div>

    <WidgetCard
      v-for="(id, index) in widgets"
      :key="id"
      :[REORDER_INDEX_ATTR]="index"
      :class="[`awg-size-${findAnalyticsWidget(id).size}`, cardState(index).class]"
      :style="cardState(index).style"
      :draggable="widgets.length > 1"
      :handle-id="handleId(id)"
      :removable="!isClassicWidget(id)"
      :title="findAnalyticsWidget(id).title"
      :icon="findAnalyticsWidget(id).icon"
      :loading="isLoading(id)"
      :empty-message="emptyMessage(id)"
      @remove="emit('remove', id)"
      @drag-start="startDrag(index, $event)"
      @drag-key="onHandleKey(index, $event)"
    >
      <KpisWidget v-if="id === 'kpis' && overview" :summary="overview.summary" :scan-series="scanSeries" :comparison="comparison" />
      <TrendWidget v-else-if="id === 'trend' && overview" :points="chartPoints" :granularity="chartGranularity" :previous="previousSeries" />
      <ActivityWidget v-else-if="id === 'activity'" @open-history="emit('openHistory')" />
      <EventTypesWidget v-else-if="id === 'eventTypes' && overview" :breakdown="overview.eventBreakdown" />
      <TopWalletsWidget v-else-if="id === 'topWallets' && overview" :wallets="overview.topWallets" />
      <InsightsWidget v-else-if="id === 'insights'" :comparison="sections.comparison" :heatmap="sections.heatmap" />
      <OpportunitiesWidget v-else-if="id === 'opportunities' && sections.opportunities" :data="sections.opportunities" />
      <FunnelWidget v-else-if="id === 'funnel' && sections.funnel" :data="sections.funnel" />
      <HeatmapWidget v-else-if="id === 'heatmap' && sections.heatmap" :data="sections.heatmap" />
      <TopCustomersWidget v-else-if="id === 'topCustomers' && sections.topCustomers" :customers="sections.topCustomers" />
      <TiersWidget v-else-if="id === 'tiers' && sections.tiers" :data="sections.tiers" />
      <RevenueWidget v-else-if="id === 'revenue' && sections.revenue" :data="sections.revenue" />
    </WidgetCard>
  </div>
</template>

<style scoped>
/* Grilla de 6 columnas: cada sección ocupa según su tamaño; `dense` rellena huecos al reordenar. */
.awg { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); grid-auto-flow: row dense; gap: 16px; }
.awg-size-full, .awg-error { grid-column: span 6; }
.awg-size-wide   { grid-column: span 4; }
.awg-size-half   { grid-column: span 3; }
.awg-size-narrow { grid-column: span 2; }
@media (max-width: 1100px) {
  .awg-size-wide { grid-column: span 6; }
  .awg-size-narrow { grid-column: span 3; }
}
/* Arrastre: la tarjeta sigue al puntero y no tapa la detección del destino. */
.awg-dragging {
  position: relative;
  z-index: 5;
  pointer-events: none;
  box-shadow: 0 24px 48px rgba(15, 27, 20, 0.22);
  opacity: 0.92;
}
.awg-drop-target { outline: 2px dashed var(--primary-mid); outline-offset: 4px; }
.awg-error {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 16px;
  border-radius: 12px;
  background: var(--danger-bg);
  color: var(--danger);
  font-size: 13px;
}
.awg-error button { border: none; background: none; font: inherit; font-weight: 700; color: inherit; cursor: pointer; text-decoration: underline; }
@media (max-width: 760px) {
  .awg-size-wide, .awg-size-half, .awg-size-narrow { grid-column: span 6; }
}
</style>
