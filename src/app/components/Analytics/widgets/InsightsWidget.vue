<script setup lang="ts">
import { computed } from 'vue'
import { buildInsights, type InsightTone } from '@/application/analytics/analyticsInsights'
import type { ComparisonSection, HeatmapSection } from '@/domain/analytics/entities/AnalyticsSections'

const props = defineProps<{ comparison?: ComparisonSection; heatmap?: HeatmapSection }>()

const insights = computed(() => buildInsights(props.comparison, props.heatmap))

const TONE_ICON: Record<InsightTone, string> = {
  positive: 'M18 15l-6-6-6 6',
  negative: 'M6 9l6 6 6-6',
  neutral: 'M5 12h14',
}
</script>

<template>
  <ul class="iw">
    <li v-for="insight in insights" :key="insight.id" class="iw-item" :class="`iw-item--${insight.tone}`">
      <span class="iw-dot" aria-hidden="true">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path :d="TONE_ICON[insight.tone]" /></svg>
      </span>
      {{ insight.text }}
    </li>
  </ul>
</template>

<style scoped>
.iw { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
.iw-item { display: flex; gap: 10px; align-items: flex-start; font-size: 14px; line-height: 1.5; color: var(--text-ink); }
.iw-dot { width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center; flex-shrink: 0; margin-top: 1px; }
.iw-item--positive .iw-dot { background: var(--success-bg); color: var(--success); }
.iw-item--negative .iw-dot { background: var(--danger-bg); color: var(--danger); }
.iw-item--neutral .iw-dot { background: var(--bg-subtle); color: var(--text-muted); }
</style>
