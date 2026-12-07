<script setup lang="ts">
import { computed } from 'vue'
import { ACTIVITY_KIND_STYLES, ACTIVITY_TYPE_LABELS, isActivityEventType } from '@/app/config/activityKinds'
import { formatNumber, formatPercent } from '@/application/analytics/analyticsFormat'
import type { EventBreakdownItem } from '@/domain/analytics/entities/AnalyticsOverview'

/** Eventos del periodo por tipo, como barras horizontales (más legibles que una dona). */
const props = defineProps<{ breakdown: readonly EventBreakdownItem[] }>()

const PERCENT = 100
const FALLBACK_COLOR = 'var(--text-faint)'

const total = computed(() => props.breakdown.reduce((sum, e) => sum + e.count, 0))
const top = computed(() => Math.max(1, ...props.breakdown.map(e => e.count)))
const rows = computed(() => [...props.breakdown]
  .sort((a, b) => b.count - a.count)
  .map(e => ({
    ...e,
    label: isActivityEventType(e.type) ? ACTIVITY_TYPE_LABELS[e.type] : e.type,
    color: isActivityEventType(e.type) ? ACTIVITY_KIND_STYLES[e.type].color : FALLBACK_COLOR,
    width: (e.count / top.value) * PERCENT,
  })))
</script>

<template>
  <div class="ew">
    <p class="ew-total"><strong>{{ formatNumber(total) }}</strong> eventos en el periodo</p>
    <ul class="ew-list">
      <li v-for="row in rows" :key="row.type" class="ew-row">
        <div class="ew-head">
          <span class="ew-dot" :style="{ background: row.color }" aria-hidden="true" />
          <span class="ew-label">{{ row.label }}</span>
          <span class="ew-count">{{ formatNumber(row.count) }}</span>
          <span class="ew-pct">{{ formatPercent(row.percent) }}</span>
        </div>
        <div class="ew-track"><div class="ew-bar" :style="{ width: `${row.width}%`, background: row.color }" /></div>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.ew { display: flex; flex-direction: column; gap: 14px; }
.ew-total { margin: 0; font-size: 13px; color: var(--text-muted); }
.ew-total strong { font-size: 22px; color: var(--text-ink); margin-right: 4px; }
.ew-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
.ew-head { display: flex; align-items: center; gap: 8px; font-size: 13px; }
.ew-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
.ew-label { flex: 1; color: var(--text-medium); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ew-count { font-weight: 700; color: var(--text-ink); font-variant-numeric: tabular-nums; }
.ew-pct { width: 52px; text-align: right; font-size: 12px; color: var(--text-faint); font-variant-numeric: tabular-nums; }
.ew-track { height: 8px; margin-top: 6px; border-radius: 999px; background: var(--bg-subtle); overflow: hidden; }
.ew-bar { height: 100%; border-radius: 999px; opacity: 0.85; transition: width 0.4s ease; }
</style>
