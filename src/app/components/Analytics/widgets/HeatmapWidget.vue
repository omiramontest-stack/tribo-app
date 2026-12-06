<script setup lang="ts">
import { computed } from 'vue'
import { formatNumber } from '@/application/analytics/analyticsFormat'
import type { HeatmapSection } from '@/domain/analytics/entities/AnalyticsSections'

/** Visitas por día de la semana y hora: cuanto más oscuro, más clientes. */
const props = defineProps<{ data: HeatmapSection }>()

const DAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'] as const
const HOURS_PER_DAY = 24
/** Se rotula una de cada N horas para no saturar el eje. */
const HOUR_LABEL_EVERY = 3
const NOON = 12
/** Intensidad mínima de una celda con al menos una visita (para que se distinga del vacío). */
const MIN_INTENSITY = 0.15
const FULL_INTENSITY = 1
const PERCENT = 100

const hours = Array.from({ length: HOURS_PER_DAY }, (_, h) => h)
const max = computed(() => Math.max(0, ...props.data.cells.flat()))

function hourLabel(hour: number): string {
  if (hour === 0) return '12a'
  if (hour === NOON) return '12p'
  return hour < NOON ? `${hour}a` : `${hour - NOON}p`
}

function cellStyle(count: number) {
  if (count === 0 || max.value === 0) return {}
  const intensity = MIN_INTENSITY + (FULL_INTENSITY - MIN_INTENSITY) * (count / max.value)
  return { background: `color-mix(in srgb, var(--primary) ${Math.round(intensity * PERCENT)}%, transparent)` }
}
</script>

<template>
  <div v-if="data.total > 0" class="hm">
    <div class="hm-scroll">
      <div class="hm-grid" :style="{ '--hours': HOURS_PER_DAY }">
        <span />
        <span v-for="h in hours" :key="`h${h}`" class="hm-hour">{{ h % HOUR_LABEL_EVERY === 0 ? hourLabel(h) : '' }}</span>
        <template v-for="(day, d) in DAYS" :key="day">
          <span class="hm-day">{{ day }}</span>
          <span
            v-for="h in hours"
            :key="`${day}-${h}`"
            class="hm-cell"
            :style="cellStyle(data.cells[d][h])"
            :title="`${day} ${hourLabel(h)}: ${formatNumber(data.cells[d][h])} visitas`"
          />
        </template>
      </div>
    </div>
    <div class="hm-legend">
      <span>Menos</span>
      <span class="hm-legend-bar" />
      <span>Más ({{ formatNumber(max) }} por hora)</span>
    </div>
  </div>
  <p v-else class="hm-empty">Sin visitas en este periodo.</p>
</template>

<style scoped>
.hm-scroll { overflow-x: auto; }
.hm-grid {
  display: grid;
  grid-template-columns: 34px repeat(var(--hours), minmax(14px, 1fr));
  gap: 3px;
  min-width: 480px;
  align-items: center;
}
.hm-hour { font-size: 10px; color: var(--text-faint); text-align: left; }
.hm-day { font-size: 11px; font-weight: 600; color: var(--text-muted); }
.hm-cell { aspect-ratio: 1; border-radius: 4px; background: var(--bg-subtle); }
.hm-legend { display: flex; align-items: center; gap: 8px; margin-top: 12px; font-size: 11.5px; color: var(--text-faint); }
.hm-legend-bar { width: 80px; height: 8px; border-radius: 999px; background: linear-gradient(90deg, var(--bg-subtle), var(--primary)); }
.hm-empty { margin: 0; padding: 24px 8px; text-align: center; font-size: 13px; color: var(--text-muted); }
</style>
