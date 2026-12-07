<script setup lang="ts">
import { computed } from 'vue'

/** Mini gráfica de línea (tendencia) para los indicadores. Con menos de 2 puntos no se dibuja. */
const props = withDefaults(defineProps<{ values: readonly number[]; width?: number; height?: number }>(), {
  width: 96,
  height: 32,
})

/** Margen vertical para que la línea y el punto final no se corten en los bordes. */
const VERTICAL_PADDING = 4
const MIN_POINTS = 2
const DECIMALS = 1

const path = computed(() => {
  if (props.values.length < MIN_POINTS) return null
  const max = Math.max(...props.values)
  const min = Math.min(...props.values)
  const span = max - min || 1
  const step = props.width / (props.values.length - 1)
  const usable = props.height - VERTICAL_PADDING * 2
  const points = props.values.map((v, i) => [i * step, props.height - VERTICAL_PADDING - ((v - min) / span) * usable] as const)
  const line = points.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(DECIMALS)},${y.toFixed(DECIMALS)}`).join(' ')
  return { line, area: `${line} L${props.width},${props.height} L0,${props.height} Z`, last: points[points.length - 1] }
})
</script>

<template>
  <svg v-if="path" :width="width" :height="height" :viewBox="`0 0 ${width} ${height}`" preserveAspectRatio="none" aria-hidden="true" class="spark">
    <path :d="path.area" class="spark-area" />
    <path :d="path.line" class="spark-line" />
    <circle :cx="path.last[0]" :cy="path.last[1]" r="2.5" class="spark-dot" />
  </svg>
</template>

<style scoped>
.spark { display: block; overflow: visible; }
.spark-area { fill: color-mix(in srgb, var(--primary-mid) 14%, transparent); }
.spark-line { fill: none; stroke: var(--primary-mid); stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.spark-dot { fill: var(--primary-mid); }
</style>
