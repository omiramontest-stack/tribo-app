<script setup lang="ts">
import { computed } from 'vue'
import { formatNumber } from '@/application/analytics/analyticsFormat'
import type { TiersSection } from '@/domain/analytics/entities/AnalyticsSections'

/** Clientes por nivel (hoy) y upgrades en el periodo. */
const props = defineProps<{ data: TiersSection }>()

const PERCENT = 100
const total = computed(() => props.data.distribution.reduce((sum, d) => sum + d.activeCount, 0))
const levels = computed(() => props.data.distribution.map(d => ({
  ...d,
  share: total.value === 0 ? 0 : (d.activeCount / total.value) * PERCENT,
})))
</script>

<template>
  <div class="tw">
    <p class="tw-kpi"><strong>{{ formatNumber(data.upgradesInPeriod) }}</strong> {{ data.upgradesInPeriod === 1 ? 'cliente subió' : 'clientes subieron' }} de nivel en el periodo</p>
    <ul class="tw-levels">
      <li v-for="level in levels" :key="level.level" class="tw-level">
        <span class="tw-name">Nivel {{ level.level }}</span>
        <span class="tw-track"><span class="tw-bar" :style="{ width: `${level.share}%` }" /></span>
        <span class="tw-count">{{ formatNumber(level.activeCount) }}</span>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.tw-kpi { margin: 0 0 14px; font-size: 14px; color: var(--text-medium); }
.tw-kpi strong { font-size: 22px; color: var(--text-ink); margin-right: 4px; }
.tw-levels { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
.tw-level { display: grid; grid-template-columns: 70px 1fr 48px; align-items: center; gap: 10px; font-size: 13px; }
.tw-name { color: var(--text-medium); font-weight: 600; }
.tw-track { height: 10px; border-radius: 999px; background: var(--bg-subtle); overflow: hidden; }
.tw-bar { display: block; height: 100%; border-radius: 999px; background: var(--primary); }
.tw-count { text-align: right; font-weight: 700; color: var(--text-ink); font-variant-numeric: tabular-nums; }
</style>
