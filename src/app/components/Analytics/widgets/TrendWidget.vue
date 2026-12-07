<script setup lang="ts">
import { computed, ref } from 'vue'
import { axisTicks, bucketLabel, bucketTooltip, formatNumber } from '@/application/analytics/analyticsFormat'
import type { ChartPoint } from '@/domain/analytics/entities/AnalyticsOverview'
import type { ChartGranularity } from '@/domain/analytics/entities/AnalyticsSections'

/**
 * Escaneos por hora, día o semana. Con "Comparar" activo marca el valor del periodo
 * anterior en cada barra. Sin actividad muestra el eje en 0 y un mensaje claro.
 */
const props = defineProps<{
  points: readonly ChartPoint[]
  granularity: ChartGranularity
  /** Periodo anterior alineado por barra (vacío si no se compara). */
  previous: readonly number[]
}>()

const PERCENT = 100
/** Altura mínima visible de una barra con valor, en %. */
const MIN_BAR_PERCENT = 3
/** Máximo de etiquetas en el eje X: el paso se ajusta al largo del rango. */
const MAX_X_LABELS = 10
/** Hasta este número de barras se escribe el valor sobre cada una. */
const MAX_BARS_WITH_VALUES = 14

const hovered = ref<number | null>(null)

const max = computed(() => Math.max(0, ...props.points.map(p => p.count), ...props.previous))
const ticks = computed(() => axisTicks(max.value))
const total = computed(() => props.points.reduce((sum, p) => sum + p.count, 0))
const previousTotal = computed(() => props.previous.reduce((sum, v) => sum + v, 0))
const labelStep = computed(() => Math.max(1, Math.ceil(props.points.length / MAX_X_LABELS)))
const showValues = computed(() => props.points.length <= MAX_BARS_WITH_VALUES)
const active = computed(() => (hovered.value === null ? null : props.points[hovered.value]))

function height(value: number): number {
  if (!value || !max.value) return 0
  return Math.max(MIN_BAR_PERCENT, (value / max.value) * PERCENT)
}
</script>

<template>
  <div class="tw">
    <div class="tw-summary" aria-live="polite">
      <span class="tw-total">{{ formatNumber(active ? active.count : total) }}</span>
      <span class="tw-caption">
        {{ active ? bucketTooltip(active.date, granularity) : 'escaneos en el periodo' }}
        <template v-if="previous.length">
          · antes {{ formatNumber(active && hovered !== null ? previous[hovered] ?? 0 : previousTotal) }}
        </template>
      </span>
    </div>

    <div class="tw-chart">
      <div class="tw-y" aria-hidden="true">
        <span v-for="tick in ticks" :key="tick">{{ formatNumber(tick) }}</span>
      </div>

      <div class="tw-plot" @mouseleave="hovered = null">
        <div v-if="max > 0" class="tw-grid" aria-hidden="true">
          <span v-for="tick in ticks" :key="tick" />
        </div>
        <p v-else class="tw-empty">Sin escaneos en este periodo</p>

        <div class="tw-bars" role="list" aria-label="Escaneos por periodo">
          <div
            v-for="(point, i) in points"
            :key="point.date"
            class="tw-col"
            role="listitem"
            :aria-label="`${bucketTooltip(point.date, granularity)}: ${point.count}`"
            @mouseenter="hovered = i"
          >
            <span v-if="showValues && point.count" class="tw-val" :class="{ 'tw-val--on': hovered === i }">{{ point.count }}</span>
            <div class="tw-bar" :class="{ 'tw-bar--on': hovered === i, 'tw-bar--zero': !point.count }" :style="{ height: `${height(point.count)}%` }" />
            <div v-if="previous[i]" class="tw-prev" :style="{ bottom: `${height(previous[i])}%` }" aria-hidden="true" />
          </div>
        </div>
      </div>

      <span aria-hidden="true" />
      <div class="tw-x" aria-hidden="true">
        <span v-for="(point, i) in points" :key="point.date" :class="{ 'tw-x--on': hovered === i }">
          {{ i % labelStep === 0 || i === points.length - 1 ? bucketLabel(point.date, granularity) : '' }}
        </span>
      </div>
    </div>

    <p v-if="previous.length" class="tw-legend">
      <span class="tw-legend-prev" aria-hidden="true" /> Periodo anterior
    </p>
  </div>
</template>

<style scoped>
.tw { display: flex; flex-direction: column; gap: 14px; }
.tw-summary { display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; }
.tw-total { font-size: 30px; font-weight: 800; letter-spacing: -0.03em; color: var(--text-ink); font-variant-numeric: tabular-nums; }
.tw-caption { font-size: 13px; color: var(--text-muted); }

.tw-chart { display: grid; grid-template-columns: 32px 1fr; grid-template-rows: 220px auto; column-gap: 8px; row-gap: 6px; }
.tw-y { display: flex; flex-direction: column; justify-content: space-between; align-items: flex-end; font-size: 11px; color: var(--text-faint); font-variant-numeric: tabular-nums; }
.tw-plot { position: relative; border-bottom: 1px solid var(--border); }
.tw-grid { position: absolute; inset: 0; display: flex; flex-direction: column; justify-content: space-between; pointer-events: none; }
.tw-grid span { border-top: 1px dashed var(--border); }
.tw-grid span:last-child { border-top: none; }
.tw-empty { position: absolute; inset: 0; display: grid; place-items: center; margin: 0; font-size: 13px; color: var(--text-faint); }

.tw-bars { position: absolute; inset: 0; display: flex; align-items: flex-end; gap: 4px; }
.tw-col { position: relative; flex: 1; height: 100%; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; cursor: default; min-width: 0; }
.tw-bar {
  width: 100%;
  max-width: 44px;
  border-radius: 6px 6px 2px 2px;
  background: linear-gradient(180deg, var(--primary-mid), var(--primary));
  opacity: 0.85;
  transition: opacity 0.15s, transform 0.15s, height 0.4s ease;
}
.tw-bar--on { opacity: 1; transform: scaleX(1.06); }
.tw-bar--zero { height: 0; }
.tw-val { margin-bottom: 4px; font-size: 11px; font-weight: 700; color: var(--text-muted); }
.tw-val--on { color: var(--text-ink); }
.tw-prev { position: absolute; left: 15%; right: 15%; border-top: 2px dashed var(--text-faint); pointer-events: none; }

.tw-x { display: flex; gap: 4px; font-size: 11px; color: var(--text-faint); }
.tw-x span { flex: 1; text-align: center; white-space: nowrap; overflow: visible; min-width: 0; }
.tw-x--on { color: var(--text-ink); font-weight: 600; }

.tw-legend { display: flex; align-items: center; gap: 8px; margin: 0; font-size: 12px; color: var(--text-muted); }
.tw-legend-prev { width: 18px; border-top: 2px dashed var(--text-faint); }
@media (prefers-reduced-motion: reduce) { .tw-bar { transition: none; } }
</style>
