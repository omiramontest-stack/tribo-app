<script setup lang="ts">
import { computed } from 'vue'
import { compareValues, formatPercent } from '@/application/analytics/analyticsFormat'

/** Variación contra el periodo anterior: ↑ 12% · ↓ 8% · "Nuevo" · "Igual". Sin datos no se muestra. */
const props = defineProps<{ current: number; previous: number }>()

const delta = computed(() => compareValues(props.current, props.previous))
const label = computed(() => {
  switch (delta.value.kind) {
    case 'up':
    case 'down': return formatPercent(delta.value.percent ?? 0)
    case 'new':  return 'Nuevo'
    case 'same': return 'Igual'
    default:     return ''
  }
})
</script>

<template>
  <span
    v-if="delta.kind !== 'none'"
    class="db"
    :class="`db--${delta.kind}`"
    :title="`Periodo anterior: ${previous.toLocaleString('es-MX')}`"
  >
    <svg v-if="delta.kind === 'up' || delta.kind === 'down'" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true">
      <path :d="delta.kind === 'up' ? 'M18 15l-6-6-6 6' : 'M6 9l6 6 6-6'" />
    </svg>
    {{ label }}
  </span>
</template>

<style scoped>
.db {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  white-space: nowrap;
}
.db--up, .db--new { background: var(--success-bg); color: var(--success); }
.db--down { background: var(--danger-bg); color: var(--danger); }
.db--same { background: var(--bg-subtle); color: var(--text-muted); }
</style>
