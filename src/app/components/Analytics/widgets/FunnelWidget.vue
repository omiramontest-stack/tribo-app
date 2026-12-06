<script setup lang="ts">
import { computed } from 'vue'
import { formatNumber, formatPercent } from '@/application/analytics/analyticsFormat'
import type { FunnelSection } from '@/domain/analytics/entities/AnalyticsSections'

/** De pase emitido a premio: cada paso muestra cuántos llegan y la conversión desde el anterior. */
const props = defineProps<{ data: FunnelSection }>()

const PERCENT = 100
/** Ancho mínimo visible de una barra con valor (en %). */
const MIN_BAR_PERCENT = 2
/** Cada paso del embudo se pinta un poco más tenue que el anterior. */
const STEP_OPACITY_DECREMENT = 0.18
const FULL_OPACITY = 1

const steps = computed(() => {
  const { issued, visited, returning, redeemed } = props.data
  const list = [
    { label: 'Pases activos', value: issued },
    { label: 'Hicieron su primera visita', value: visited },
    { label: 'Volvieron (2+ visitas)', value: returning },
    { label: 'Canjearon un premio', value: redeemed },
  ]
  return list.map((step, i) => {
    const prev = i === 0 ? null : list[i - 1].value
    return {
      ...step,
      width: issued === 0 || step.value === 0 ? 0 : Math.max(MIN_BAR_PERCENT, (step.value / issued) * PERCENT),
      conversion: prev ? (step.value / prev) * PERCENT : null,
    }
  })
})
</script>

<template>
  <ol class="fw">
    <li v-for="(step, i) in steps" :key="step.label" class="fw-step">
      <div class="fw-row">
        <span class="fw-label">{{ step.label }}</span>
        <span class="fw-value">{{ formatNumber(step.value) }}</span>
      </div>
      <div class="fw-track"><div class="fw-bar" :style="{ width: `${step.width}%`, opacity: FULL_OPACITY - i * STEP_OPACITY_DECREMENT }" /></div>
      <p v-if="step.conversion !== null" class="fw-conv">{{ formatPercent(step.conversion) }} del paso anterior</p>
    </li>
  </ol>
  <p class="fw-note">Sobre todos tus pases activos (no depende del periodo).</p>
</template>

<style scoped>
.fw { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 14px; }
.fw-row { display: flex; justify-content: space-between; gap: 12px; font-size: 13.5px; }
.fw-label { color: var(--text-medium); }
.fw-value { font-weight: 700; color: var(--text-ink); font-variant-numeric: tabular-nums; }
.fw-track { height: 10px; margin-top: 6px; border-radius: 999px; background: var(--bg-subtle); overflow: hidden; }
.fw-bar { height: 100%; border-radius: 999px; background: var(--primary); transition: width 0.4s ease; }
.fw-conv { margin: 4px 0 0; font-size: 11.5px; color: var(--text-faint); }
.fw-note { margin: 12px 0 0; font-size: 11.5px; color: var(--text-faint); }
</style>
