<script setup lang="ts">
import { ref } from 'vue'
import DateRangePicker from '@/app/components/Shared/DateRangePicker.vue'
import ActivityHistoryDrawer from '@/app/components/Analytics/ActivityHistoryDrawer.vue'
import AnalyticsWidgetsGrid from '@/app/components/Analytics/AnalyticsWidgetsGrid.vue'
import AnalyticsCustomizePanel from '@/app/components/Analytics/AnalyticsCustomizePanel.vue'
import { useAnalyticsDashboard } from '@/app/composables/useAnalyticsDashboard'
import { useAnalyticsOverview } from '@/app/composables/useAnalyticsOverview'
import { useOrganizationStore } from '@/app/stores/organization/OrganizationStore'
import { analyticsOverviewCsv, downloadCsv } from '@/app/utils/analyticsCsv'
import {
  DEFAULT_DATE_RANGE_PRESET, presetSelection, selectionLabel, selectionSlug, type DateRangeSelection,
} from '@/application/analytics/dateRange'

/**
 * Analítica de la organización: todas las secciones (clásicas y agregadas) se pueden
 * arrastrar; el orden y las secciones agregadas se guardan por usuario.
 */
const orgStore = useOrganizationStore()
const range = ref<DateRangeSelection>(presetSelection(DEFAULT_DATE_RANGE_PRESET))
const overview = useAnalyticsOverview(range)
const dashboard = useAnalyticsDashboard({ range })
const customizeOpen = ref(false)
const historyOpen = ref(false)

const WORD_SEPARATOR = /\s+/g

function exportCsv() {
  if (!overview.data.value) return
  const org = (orgStore.activeOrg?.name ?? 'organizacion').toLowerCase().replace(WORD_SEPARATOR, '-')
  downloadCsv(
    analyticsOverviewCsv(overview.data.value, selectionLabel(range.value)),
    `analitica-${org}-${selectionSlug(range.value)}.csv`,
  )
}
</script>

<template>
  <div class="an">
    <div class="an-controls">
      <DateRangePicker v-model="range" />
      <div class="an-actions">
        <button type="button" class="an-btn" :class="{ 'an-btn--on': dashboard.isCustomized.value }" @click="customizeOpen = true">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>
          </svg>
          Personalizar
        </button>
        <button type="button" class="an-btn" :disabled="!overview.data.value" @click="exportCsv">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/>
          </svg>
          Exportar
        </button>
      </div>
    </div>

    <p class="an-tip">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/>
      </svg>
      Arrastra cualquier sección desde su asa para acomodar tu tablero.
    </p>

    <div v-if="overview.error.value && !overview.data.value" class="an-error" role="alert">
      {{ overview.error.value }}
      <button type="button" @click="overview.reload">Reintentar</button>
    </div>

    <AnalyticsWidgetsGrid
      :widgets="dashboard.widgets.value"
      :sections="dashboard.sections.value"
      :loading="dashboard.loading.value"
      :error="dashboard.error.value"
      :overview="overview.data.value"
      :overview-loading="overview.loading.value"
      :compare="dashboard.compareWithPrevious.value"
      @remove="dashboard.removeWidget"
      @retry="dashboard.reload"
      @reorder="dashboard.reorderWidget"
      @open-history="historyOpen = true"
    />

    <button v-if="!dashboard.optionalWidgets.value.length" type="button" class="an-discover" @click="customizeOpen = true">
      <span class="an-discover-icon" aria-hidden="true">+</span>
      <span>
        <strong>Agrega más análisis a tu tablero</strong>
        <span class="an-discover-sub">Ganancias, oportunidades de venta, embudo de clientes, horarios de visita y más.</span>
      </span>
    </button>

    <ActivityHistoryDrawer v-model="historyOpen" />
    <AnalyticsCustomizePanel
      v-model="customizeOpen"
      :widgets="dashboard.widgets.value"
      :compare-with-previous="dashboard.compareWithPrevious.value"
      @add="dashboard.addWidget"
      @remove="dashboard.removeWidget"
      @move="dashboard.moveWidget"
      @compare="dashboard.setCompareWithPrevious"
      @reset="dashboard.resetToClassic"
    />
  </div>
</template>

<style scoped>
.an { display: flex; flex-direction: column; gap: 16px; }
.an-controls { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.an-actions { display: flex; gap: 8px; flex-wrap: wrap; }
.an-btn {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 38px;
  padding: 0 14px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--bg-surface);
  color: var(--text-medium);
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: border-color 0.15s, color 0.15s;
}
.an-btn:hover:not(:disabled) { border-color: var(--primary-mid); color: var(--text-ink); }
.an-btn:disabled { opacity: 0.5; cursor: not-allowed; }
.an-btn--on { border-color: var(--primary-mid); color: var(--primary-text); }
.an-tip { display: flex; align-items: center; gap: 6px; margin: -4px 0 0; font-size: 12px; color: var(--text-faint); }
.an-error { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 16px; border-radius: 12px; background: var(--danger-bg); color: var(--danger); font-size: 13px; }
.an-error button { border: none; background: none; font: inherit; font-weight: 700; color: inherit; cursor: pointer; text-decoration: underline; }
.an-discover {
  display: flex;
  align-items: center;
  gap: 14px;
  width: 100%;
  padding: 18px 20px;
  border-radius: 16px;
  border: 1.5px dashed var(--border);
  background: transparent;
  font: inherit;
  text-align: left;
  color: var(--text-medium);
  cursor: pointer;
  transition: border-color 0.15s, background 0.15s;
}
.an-discover:hover { border-color: var(--primary-mid); background: var(--bg-surface); }
.an-discover strong { display: block; font-size: 14px; color: var(--text-ink); }
.an-discover-sub { display: block; margin-top: 2px; font-size: 12.5px; color: var(--text-muted); }
.an-discover-icon { width: 36px; height: 36px; border-radius: 10px; display: grid; place-items: center; flex-shrink: 0; background: var(--primary-light); color: var(--primary-text); font-size: 20px; font-weight: 700; }
</style>
