<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  DATE_RANGE_PRESETS, presetSelection, selectionLabel, toDateKey, validateCustomRange,
  type DateRangePresetId, type DateRangeSelection,
} from '@/application/analytics/dateRange'

/** Selector de periodo: atajos frecuentes + rango personalizado con fechas. */
const selection = defineModel<DateRangeSelection>({ required: true })

const open = ref(false)
const root = ref<HTMLElement | null>(null)
const customFrom = ref(selection.value.from)
const customTo = ref(selection.value.to)
const today = toDateKey(new Date())

const label = computed(() => selectionLabel(selection.value))
const customError = computed(() => validateCustomRange(customFrom.value, customTo.value))

watch(open, (isOpen) => {
  if (!isOpen) return
  customFrom.value = selection.value.from
  customTo.value = selection.value.to
})

function choosePreset(id: DateRangePresetId) {
  selection.value = presetSelection(id)
  open.value = false
}

function applyCustom() {
  if (customError.value) return
  selection.value = { kind: 'custom', from: customFrom.value, to: customTo.value }
  open.value = false
}

function onDocumentClick(event: MouseEvent) {
  if (open.value && root.value && !root.value.contains(event.target as Node)) open.value = false
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') open.value = false
}

onMounted(() => document.addEventListener('mousedown', onDocumentClick))
onBeforeUnmount(() => document.removeEventListener('mousedown', onDocumentClick))
</script>

<template>
  <div ref="root" class="drp" @keydown="onKeydown">
    <button
      type="button"
      class="drp-trigger"
      :class="{ 'drp-trigger--open': open }"
      aria-haspopup="dialog"
      :aria-expanded="open"
      @click="open = !open"
    >
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>
      </svg>
      <span class="drp-label">{{ label }}</span>
      <svg class="drp-chevron" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true">
        <path d="M6 9l6 6 6-6"/>
      </svg>
    </button>

    <Transition name="drp-pop">
      <div v-if="open" class="drp-panel" role="dialog" aria-label="Elegir periodo">
        <ul class="drp-presets">
          <li v-for="preset in DATE_RANGE_PRESETS" :key="preset.id">
            <button
              type="button"
              class="drp-preset"
              :class="{ 'drp-preset--on': selection.kind === preset.id }"
              @click="choosePreset(preset.id)"
            >
              {{ preset.label }}
              <svg v-if="selection.kind === preset.id" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>
            </button>
          </li>
        </ul>

        <form class="drp-custom" @submit.prevent="applyCustom">
          <p class="drp-custom-title">Personalizado</p>
          <div class="drp-dates">
            <label class="drp-field">
              <span>Desde</span>
              <input v-model="customFrom" type="date" :max="today" required />
            </label>
            <label class="drp-field">
              <span>Hasta</span>
              <input v-model="customTo" type="date" :min="customFrom" :max="today" required />
            </label>
          </div>
          <p v-if="customError && customFrom && customTo" class="drp-error" role="alert">{{ customError }}</p>
          <button type="submit" class="drp-apply" :disabled="!!customError">Aplicar</button>
        </form>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.drp { position: relative; }

.drp-trigger {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 38px;
  padding: 0 12px 0 14px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--bg-surface);
  color: var(--text-ink);
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: border-color 0.15s, box-shadow 0.15s;
}
.drp-trigger:hover { border-color: var(--primary-mid); }
.drp-trigger--open { border-color: var(--primary-mid); box-shadow: 0 0 0 3px var(--primary-light); }
.drp-label { white-space: nowrap; }
.drp-chevron { color: var(--text-muted); transition: transform 0.15s; }
.drp-trigger--open .drp-chevron { transform: rotate(180deg); }

.drp-panel {
  position: absolute;
  top: calc(100% + 8px);
  left: 0;
  z-index: 40;
  display: grid;
  grid-template-columns: 180px 1fr;
  width: min(480px, calc(100vw - 32px));
  border-radius: 14px;
  border: 1px solid var(--border);
  background: var(--bg-surface);
  box-shadow: 0 18px 48px rgba(15, 27, 20, 0.16);
  overflow: hidden;
}

.drp-presets {
  list-style: none;
  margin: 0;
  padding: 8px;
  border-right: 1px solid var(--border);
  background: var(--bg-page);
}
.drp-preset {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 9px 10px;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: var(--text-medium);
  font: inherit;
  font-size: 13px;
  text-align: left;
  cursor: pointer;
}
.drp-preset:hover { background: var(--bg-surface); color: var(--text-ink); }
.drp-preset--on { background: var(--bg-surface); color: var(--primary-text); font-weight: 700; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06); }

.drp-custom { padding: 14px 16px; display: flex; flex-direction: column; gap: 10px; }
.drp-custom-title { margin: 0; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-muted); }
.drp-dates { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.drp-field { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: var(--text-muted); }
.drp-field input {
  height: 36px;
  padding: 0 8px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--bg-surface);
  color: var(--text-ink);
  font: inherit;
  font-size: 13px;
  min-width: 0;
}
.drp-field input:focus { outline: none; border-color: var(--primary-mid); }
.drp-error { margin: 0; font-size: 12px; color: var(--danger); }
.drp-apply {
  align-self: flex-end;
  height: 34px;
  padding: 0 16px;
  border: none;
  border-radius: 9px;
  background: var(--primary);
  color: #fff;
  font: inherit;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
}
.drp-apply:disabled { opacity: 0.5; cursor: not-allowed; }

.drp-pop-enter-active, .drp-pop-leave-active { transition: opacity 0.15s, transform 0.15s; }
.drp-pop-enter-from, .drp-pop-leave-to { opacity: 0; transform: translateY(-4px); }

@media (max-width: 520px) {
  .drp-panel { grid-template-columns: 1fr; }
  .drp-presets { border-right: none; border-bottom: 1px solid var(--border); display: flex; flex-wrap: wrap; gap: 4px; }
  .drp-presets li { flex: 0 0 auto; }
}
</style>
