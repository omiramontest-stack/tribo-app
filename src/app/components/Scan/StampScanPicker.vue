<script setup lang="ts">
import { computed } from 'vue'
import { getStampIcon } from '@/app/config/stampIcons'
import { clampStampsForScan, completesCard } from '@/domain/pass/stampsPerScan'

/**
 * Elegir cuántos sellos dar en un escaneo, viendo la tarjeta: los sellos que ya tiene,
 * los que se van a agregar (resaltados) y los que faltan. Tocar un espacio vacío elige
 * hasta ahí; también hay botones − / + y atajos.
 */
const quantity = defineModel<number>({ required: true })
const props = defineProps<{
  current: number
  total: number
  /** Máximo para este escaneo (configuración de la wallet, sin pasarse de la tarjeta). */
  max: number
  stampIcon?: string
  stampCustomSvg?: string
  accent: string
}>()

/** Con pocos sellos permitidos se muestran atajos ("+1", "+2"…); con muchos, solo el stepper. */
const MAX_SHORTCUTS = 5

const icon = computed(() => getStampIcon(props.stampIcon))
const isCustomIcon = computed(() => props.stampIcon === 'custom' && !!props.stampCustomSvg)
const shortcuts = computed(() =>
  props.max <= MAX_SHORTCUTS ? Array.from({ length: props.max }, (_, i) => i + 1) : [])
const after = computed(() => Math.min(props.total, props.current + quantity.value))
const willComplete = computed(() => completesCard(quantity.value, props.current, props.total))

type SlotState = 'filled' | 'adding' | 'reachable' | 'empty'

function slotState(slot: number): SlotState {
  if (slot <= props.current) return 'filled'
  if (slot <= props.current + quantity.value) return 'adding'
  if (slot <= props.current + props.max) return 'reachable'
  return 'empty'
}

function set(value: number) {
  quantity.value = clampStampsForScan(value, props.max)
}

/** Tocar un espacio: agrega hasta ese sello (si está al alcance de este escaneo). */
function pickSlot(slot: number) {
  const state = slotState(slot)
  if (state === 'adding' || state === 'reachable') set(slot - props.current)
}
</script>

<template>
  <section class="ssp" :style="{ '--ssp-accent': accent }" aria-label="Sellos a agregar">
    <div class="ssp-grid" :style="{ '--ssp-cols': Math.min(total, 5) }">
      <button
        v-for="slot in total"
        :key="slot"
        type="button"
        class="ssp-slot"
        :class="`ssp-slot--${slotState(slot)}`"
        :disabled="slotState(slot) === 'filled' || slotState(slot) === 'empty'"
        :aria-label="`Sello ${slot}`"
        :aria-pressed="slotState(slot) === 'adding'"
        @click="pickSlot(slot)"
      >
        <span v-if="isCustomIcon" class="ssp-icon" v-html="stampCustomSvg" />
        <svg v-else class="ssp-icon" viewBox="0 0 24 24" aria-hidden="true" v-html="icon.svg" />
      </button>
    </div>

    <div class="ssp-controls">
      <div class="ssp-stepper">
        <button type="button" :disabled="quantity <= 1" aria-label="Menos sellos" @click="set(quantity - 1)">−</button>
        <span class="ssp-count" aria-live="polite"><strong>+{{ quantity }}</strong> {{ quantity === 1 ? 'sello' : 'sellos' }}</span>
        <button type="button" :disabled="quantity >= max" aria-label="Más sellos" @click="set(quantity + 1)">+</button>
      </div>
      <div v-if="shortcuts.length > 1" class="ssp-chips">
        <button
          v-for="n in shortcuts"
          :key="n"
          type="button"
          class="ssp-chip"
          :class="{ 'ssp-chip--on': n === quantity }"
          :aria-pressed="n === quantity"
          @click="set(n)"
        >+{{ n }}</button>
      </div>
    </div>

    <p class="ssp-result" :class="{ 'ssp-result--done': willComplete }">
      <template v-if="willComplete">🎁 ¡Completa la tarjeta! Queda lista para el premio.</template>
      <template v-else>Quedará en {{ after }} de {{ total }}</template>
    </p>
  </section>
</template>

<style scoped>
.ssp { display: flex; flex-direction: column; gap: 14px; padding: 16px; border-radius: 16px; background: var(--bg-surface); border: 1px solid var(--border); }
.ssp-grid { display: grid; grid-template-columns: repeat(var(--ssp-cols), 1fr); gap: 10px; justify-items: center; }
.ssp-slot {
  width: 46px;
  height: 46px;
  display: grid;
  place-items: center;
  padding: 0;
  border-radius: 50%;
  border: 2px dashed var(--border);
  background: transparent;
  color: var(--text-faint);
  cursor: default;
  transition: transform 0.15s, background 0.2s, border-color 0.2s, color 0.2s;
}
.ssp-icon { width: 22px; height: 22px; display: grid; place-items: center; }
.ssp-icon :deep(svg) { width: 100%; height: 100%; }
.ssp-slot--filled { border: 2px solid var(--primary); background: var(--primary); color: #fff; }
.ssp-slot--adding {
  border: 2px solid var(--ssp-accent);
  background: var(--ssp-accent);
  color: #fff;
  cursor: pointer;
  animation: ssp-pop 0.35s cubic-bezier(0.2, 1.4, 0.4, 1);
  box-shadow: 0 0 0 4px color-mix(in srgb, var(--ssp-accent) 25%, transparent);
}
.ssp-slot--reachable { border-style: dashed; border-color: color-mix(in srgb, var(--ssp-accent) 55%, var(--border)); cursor: pointer; }
.ssp-slot--reachable:hover { transform: scale(1.08); color: var(--ssp-accent); }
.ssp-slot--empty { opacity: 0.45; }
.ssp-slot:disabled { cursor: default; }

.ssp-controls { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 10px; }
.ssp-stepper { display: inline-flex; align-items: center; border-radius: 12px; border: 1.5px solid var(--border); overflow: hidden; }
.ssp-stepper button { width: 44px; height: 44px; border: none; background: var(--bg-subtle); color: var(--text-ink); font-size: 20px; cursor: pointer; }
.ssp-stepper button:disabled { opacity: 0.35; cursor: not-allowed; }
.ssp-count { min-width: 104px; text-align: center; font-size: 14px; color: var(--text-medium); }
.ssp-count strong { font-size: 18px; color: var(--text-ink); }
.ssp-chips { display: flex; gap: 6px; }
.ssp-chip { min-width: 42px; height: 36px; padding: 0 10px; border-radius: 999px; border: 1.5px solid var(--border); background: var(--bg-surface); font: inherit; font-size: 13.5px; font-weight: 700; color: var(--text-medium); cursor: pointer; }
.ssp-chip--on { border-color: var(--primary); background: var(--primary); color: #fff; }

.ssp-result { margin: 0; text-align: center; font-size: 13px; font-weight: 600; color: var(--text-muted); }
.ssp-result--done { color: var(--success); }

@keyframes ssp-pop { from { transform: scale(0.6); } to { transform: scale(1); } }
@media (prefers-reduced-motion: reduce) { .ssp-slot--adding { animation: none; } }
</style>
