<script setup lang="ts">
import WidgetCard from '@/app/components/Analytics/widgets/WidgetCard.vue'
import InsightsWidget from '@/app/components/Analytics/widgets/InsightsWidget.vue'
import OpportunitiesWidget from '@/app/components/Analytics/widgets/OpportunitiesWidget.vue'
import FunnelWidget from '@/app/components/Analytics/widgets/FunnelWidget.vue'
import HeatmapWidget from '@/app/components/Analytics/widgets/HeatmapWidget.vue'
import TopCustomersWidget from '@/app/components/Analytics/widgets/TopCustomersWidget.vue'
import TiersWidget from '@/app/components/Analytics/widgets/TiersWidget.vue'
import RevenueWidget from '@/app/components/Analytics/widgets/RevenueWidget.vue'
import { nextTick } from 'vue'
import { findAnalyticsWidget, type AnalyticsWidgetId } from '@/app/config/analyticsWidgets'
import { REORDER_INDEX_ATTR, useDragReorder } from '@/app/composables/useDragReorder'
import type { AnalyticsSectionsData } from '@/domain/analytics/entities/AnalyticsSections'

/** Secciones que el usuario agregó a su tablero, en su orden. */
const props = defineProps<{
  widgets: readonly AnalyticsWidgetId[]
  sections: AnalyticsSectionsData
  loading: boolean
  error: string
}>()
const emit = defineEmits<{
  remove: [id: AnalyticsWidgetId]
  retry: []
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

/** Mensaje de "sin datos" por sección, o `null` si hay algo que mostrar. */
function emptyMessage(id: AnalyticsWidgetId): string | null {
  const s = props.sections
  switch (id) {
    case 'funnel': return s.funnel && s.funnel.issued === 0 ? 'Aún no tienes pases activos.' : null
    case 'topCustomers': return s.topCustomers && !s.topCustomers.length ? 'Sin visitas en este periodo.' : null
    case 'tiers': return s.tiers === null ? 'No hay niveles (upgrades) configurados.' : null
    default: return null
  }
}

function isLoading(id: AnalyticsWidgetId): boolean {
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
      :class="[{ 'awg-wide': findAnalyticsWidget(id).wide }, cardState(index).class]"
      :style="cardState(index).style"
      :draggable="widgets.length > 1"
      :handle-id="handleId(id)"
      :title="findAnalyticsWidget(id).title"
      :icon="findAnalyticsWidget(id).icon"
      :loading="isLoading(id)"
      :empty-message="emptyMessage(id)"
      @remove="emit('remove', id)"
      @drag-start="startDrag(index, $event)"
      @drag-key="onHandleKey(index, $event)"
    >
      <InsightsWidget v-if="id === 'insights'" :comparison="sections.comparison" :heatmap="sections.heatmap" />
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
.awg { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
.awg-wide, .awg-error { grid-column: 1 / -1; }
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
@media (max-width: 900px) { .awg { grid-template-columns: 1fr; } }
</style>
