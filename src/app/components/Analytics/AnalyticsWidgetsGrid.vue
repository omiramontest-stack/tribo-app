<script setup lang="ts">
import WidgetCard from '@/app/components/Analytics/widgets/WidgetCard.vue'
import InsightsWidget from '@/app/components/Analytics/widgets/InsightsWidget.vue'
import OpportunitiesWidget from '@/app/components/Analytics/widgets/OpportunitiesWidget.vue'
import FunnelWidget from '@/app/components/Analytics/widgets/FunnelWidget.vue'
import HeatmapWidget from '@/app/components/Analytics/widgets/HeatmapWidget.vue'
import TopCustomersWidget from '@/app/components/Analytics/widgets/TopCustomersWidget.vue'
import TiersWidget from '@/app/components/Analytics/widgets/TiersWidget.vue'
import RevenueWidget from '@/app/components/Analytics/widgets/RevenueWidget.vue'
import { findAnalyticsWidget, type AnalyticsWidgetId } from '@/app/config/analyticsWidgets'
import type { AnalyticsSectionsData } from '@/domain/analytics/entities/AnalyticsSections'

/** Secciones que el usuario agregó a su tablero, en su orden. */
const props = defineProps<{
  widgets: readonly AnalyticsWidgetId[]
  sections: AnalyticsSectionsData
  loading: boolean
  error: string
}>()
const emit = defineEmits<{ remove: [id: AnalyticsWidgetId]; retry: [] }>()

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
      v-for="id in widgets"
      :key="id"
      :class="{ 'awg-wide': findAnalyticsWidget(id).wide }"
      :title="findAnalyticsWidget(id).title"
      :icon="findAnalyticsWidget(id).icon"
      :loading="isLoading(id)"
      :empty-message="emptyMessage(id)"
      @remove="emit('remove', id)"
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
