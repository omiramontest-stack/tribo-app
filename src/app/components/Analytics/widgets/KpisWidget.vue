<script setup lang="ts">
import { computed } from 'vue'
import DeltaBadge from '@/app/components/Analytics/DeltaBadge.vue'
import TrendSparkline from '@/app/components/Analytics/TrendSparkline.vue'
import { formatNumber, formatPercent } from '@/application/analytics/analyticsFormat'
import type { OverviewSummary } from '@/domain/analytics/entities/AnalyticsOverview'
import type { ComparisonSection, PeriodTotals } from '@/domain/analytics/entities/AnalyticsSections'

/** Indicadores del periodo. Con "Comparar" activo muestran la variación contra el periodo anterior. */
const props = defineProps<{
  summary: OverviewSummary
  /** Escaneos por barra del periodo, para la mini gráfica. */
  scanSeries: readonly number[]
  comparison: ComparisonSection | null
}>()

interface Kpi {
  key: string
  label: string
  value: string
  hint: string
  icon: string
  compare: keyof PeriodTotals | null
  spark: readonly number[]
  highlight: boolean
}

const kpis = computed<Kpi[]>(() => {
  const s = props.summary
  return [
    { key: 'scans', label: 'Escaneos', value: formatNumber(s.totalScans), hint: 'Visitas registradas', compare: 'scans', spark: props.scanSeries, highlight: false,
      icon: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3M21 14v3M14 18v3M17 21h4"/>' },
    { key: 'passes', label: 'Pases activos', value: formatNumber(s.totalPasses), hint: `${formatNumber(s.activeWallets)} wallets activas`, compare: null, spark: [], highlight: false,
      icon: '<rect x="2" y="6" width="20" height="14" rx="2"/><path d="M2 10h20"/>' },
    { key: 'new', label: 'Nuevos pases', value: formatNumber(s.newPassesInPeriod), hint: 'Clientes que se unieron', compare: 'newPasses', spark: [], highlight: false,
      icon: '<path d="M12 5v14M5 12h14"/>' },
    { key: 'redeem', label: 'Canjes', value: formatNumber(s.totalRedemptions), hint: 'Premios entregados', compare: 'redemptions', spark: [], highlight: false,
      icon: '<path d="M20 12v9H4v-9M2 7h20v5H2zM12 22V7"/>' },
    { key: 'ret', label: 'Retención', value: formatPercent(s.retentionRate), hint: 'Clientes que volvieron', compare: 'retentionRate', spark: [], highlight: true,
      icon: '<path d="M23 4v6h-6"/><path d="M20.49 15a9 9 0 11-2.12-9.36L23 10"/>' },
  ]
})
</script>

<template>
  <div class="kw">
    <article v-for="kpi in kpis" :key="kpi.key" class="kw-tile" :class="{ 'kw-tile--hl': kpi.highlight }">
      <header class="kw-top">
        <span class="kw-icon" aria-hidden="true">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" v-html="kpi.icon" />
        </span>
        <span class="kw-label">{{ kpi.label }}</span>
        <DeltaBadge
          v-if="comparison && kpi.compare"
          class="kw-delta"
          :current="comparison.current[kpi.compare]"
          :previous="comparison.previous[kpi.compare]"
        />
      </header>
      <div class="kw-body">
        <span class="kw-value">{{ kpi.value }}</span>
        <TrendSparkline v-if="kpi.spark.length" :values="kpi.spark" />
      </div>
      <span class="kw-hint">{{ kpi.hint }}</span>
    </article>
  </div>
</template>

<style scoped>
.kw { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 12px; }
.kw-tile {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 16px;
  border-radius: 14px;
  background: var(--bg-page);
  border: 1px solid var(--border);
  min-width: 0;
}
.kw-tile--hl { background: var(--primary); border-color: var(--primary); }
.kw-tile--hl .kw-label, .kw-tile--hl .kw-hint { color: rgba(255, 255, 255, 0.78); }
.kw-tile--hl .kw-value { color: #fff; }
.kw-tile--hl .kw-icon { background: rgba(255, 255, 255, 0.16); color: #fff; }
.kw-top { display: flex; align-items: center; gap: 8px; }
.kw-icon { width: 28px; height: 28px; border-radius: 8px; display: grid; place-items: center; background: var(--bg-surface); color: var(--primary-text); flex-shrink: 0; }
.kw-label { flex: 1; font-size: 12.5px; font-weight: 600; color: var(--text-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.kw-delta { flex-shrink: 0; }
.kw-body { display: flex; align-items: flex-end; justify-content: space-between; gap: 8px; }
.kw-value { font-size: 30px; font-weight: 800; letter-spacing: -0.03em; line-height: 1; color: var(--text-ink); font-variant-numeric: tabular-nums; }
.kw-hint { font-size: 11.5px; color: var(--text-faint); }
</style>
