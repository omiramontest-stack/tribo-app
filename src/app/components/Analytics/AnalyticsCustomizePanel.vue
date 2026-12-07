<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import { computed } from 'vue'
import { ANALYTICS_WIDGETS, type AnalyticsWidgetDef, type AnalyticsWidgetId } from '@/app/config/analyticsWidgets'
import type { MoveDirection } from '@/app/composables/useAnalyticsDashboard'

/**
 * "Personalizar analítica": agrega o quita secciones, cambia su orden y activa la
 * comparación con el periodo anterior. La vista clásica siempre se conserva arriba.
 */
const open = defineModel<boolean>({ required: true })
const props = defineProps<{ widgets: readonly AnalyticsWidgetId[]; compareWithPrevious: boolean }>()

/** Secciones de siempre visibles en esta vista (en su orden actual); en la de wallet no hay. */
const classicWidgets = computed<AnalyticsWidgetDef[]>(() => props.widgets
  .map(id => ANALYTICS_WIDGETS.find(w => w.id === id))
  .filter((w): w is AnalyticsWidgetDef => !!w && w.kind === 'classic'))
const optionalWidgets = computed(() => ANALYTICS_WIDGETS.filter(w => w.kind === 'optional'))
const emit = defineEmits<{
  add: [id: AnalyticsWidgetId]
  remove: [id: AnalyticsWidgetId]
  move: [id: AnalyticsWidgetId, direction: MoveDirection]
  compare: [enabled: boolean]
  reset: []
}>()

const closeButton = ref<HTMLButtonElement | null>(null)
const UP: MoveDirection = -1
const DOWN: MoveDirection = 1

watch(open, async (isOpen) => {
  if (!isOpen) return
  await nextTick()
  closeButton.value?.focus()
})

function isAdded(id: AnalyticsWidgetId) {
  return props.widgets.includes(id)
}

function toggle(id: AnalyticsWidgetId) {
  if (isAdded(id)) emit('remove', id)
  else emit('add', id)
}
</script>

<template>
  <Teleport to="body">
    <Transition name="acp-fade">
      <div v-if="open" class="acp-backdrop" @click="open = false" />
    </Transition>
    <Transition name="acp-slide">
      <aside v-if="open" class="acp" role="dialog" aria-modal="true" aria-labelledby="acp-title" @keydown.esc="open = false">
        <header class="acp-head">
          <div>
            <h2 id="acp-title" class="acp-title">Personalizar analítica</h2>
            <p class="acp-sub">Agrega secciones y acomódalas como quieras (también arrastrándolas en el tablero). Solo lo ves tú.</p>
          </div>
          <button ref="closeButton" type="button" class="acp-close" aria-label="Cerrar" @click="open = false">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>
        </header>

        <div class="acp-body">
          <label class="acp-option acp-option--compare">
            <span class="acp-option-text">
              <span class="acp-option-title">Comparar con el periodo anterior</span>
              <span class="acp-option-desc">Muestra ↑↓ en cada indicador y el periodo anterior en la gráfica.</span>
            </span>
            <input type="checkbox" class="acp-switch" :checked="compareWithPrevious" @change="emit('compare', ($event.target as HTMLInputElement).checked)" />
          </label>

          <template v-if="classicWidgets.length">
            <p class="acp-section">Secciones de siempre</p>
            <ul class="acp-list">
              <li v-for="widget in classicWidgets" :key="widget.id" class="acp-option acp-option--classic">
                <span class="acp-icon" aria-hidden="true">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" v-html="widget.icon" />
                </span>
                <span class="acp-option-text">
                  <span class="acp-option-title">{{ widget.title }}</span>
                  <span class="acp-option-desc">{{ widget.description }}</span>
                </span>
                <span class="acp-order">
                  <button type="button" :disabled="widgets.indexOf(widget.id) === 0" :aria-label="`Subir ${widget.title}`" @click="emit('move', widget.id, UP)">↑</button>
                  <button type="button" :disabled="widgets.indexOf(widget.id) === widgets.length - 1" :aria-label="`Bajar ${widget.title}`" @click="emit('move', widget.id, DOWN)">↓</button>
                </span>
              </li>
            </ul>
          </template>

          <p class="acp-section">Secciones que puedes agregar</p>
          <ul class="acp-list">
            <li v-for="widget in optionalWidgets" :key="widget.id" class="acp-option" :class="{ 'acp-option--on': isAdded(widget.id) }">
              <span class="acp-icon" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" v-html="widget.icon" />
              </span>
              <span class="acp-option-text">
                <span class="acp-option-title">{{ widget.title }}</span>
                <span class="acp-option-desc">{{ widget.description }}</span>
              </span>
              <span v-if="isAdded(widget.id)" class="acp-order">
                <button type="button" :disabled="widgets.indexOf(widget.id) === 0" :aria-label="`Subir ${widget.title}`" @click="emit('move', widget.id, UP)">↑</button>
                <button type="button" :disabled="widgets.indexOf(widget.id) === widgets.length - 1" :aria-label="`Bajar ${widget.title}`" @click="emit('move', widget.id, DOWN)">↓</button>
              </span>
              <button
                type="button"
                class="acp-toggle"
                :class="{ 'acp-toggle--on': isAdded(widget.id) }"
                :aria-pressed="isAdded(widget.id)"
                @click="toggle(widget.id)"
              >{{ isAdded(widget.id) ? 'Quitar' : 'Agregar' }}</button>
            </li>
          </ul>
        </div>

        <footer class="acp-foot">
          <button type="button" class="acp-reset" @click="emit('reset')">Volver a la vista clásica</button>
          <button type="button" class="acp-done" @click="open = false">Listo</button>
        </footer>
      </aside>
    </Transition>
  </Teleport>
</template>

<style scoped>
.acp-backdrop { position: fixed; inset: 0; z-index: 60; background: var(--overlay); backdrop-filter: blur(2px); }
.acp {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  z-index: 61;
  width: min(520px, 100vw);
  display: flex;
  flex-direction: column;
  background: var(--bg-page);
  box-shadow: -24px 0 60px rgba(15, 27, 20, 0.18);
}
.acp-head {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  padding: calc(20px + env(safe-area-inset-top, 0px)) 24px 16px;
  background: var(--bg-surface);
  border-bottom: 1px solid var(--border);
}
.acp-title { margin: 0; font-size: 19px; font-weight: 800; color: var(--text-ink); }
.acp-sub { margin: 4px 0 0; font-size: 13px; color: var(--text-muted); }
.acp-close { width: 36px; height: 36px; border-radius: 10px; border: 1px solid var(--border); background: var(--bg-page); color: var(--text-muted); display: grid; place-items: center; cursor: pointer; flex-shrink: 0; }
.acp-body { flex: 1; overflow-y: auto; padding: 20px 24px; display: flex; flex-direction: column; gap: 12px; }
.acp-section { margin: 8px 0 0; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-muted); }
.acp-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
.acp-option {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px;
  border-radius: 14px;
  border: 1px solid var(--border);
  background: var(--bg-surface);
}
.acp-option--on { border-color: var(--primary-mid); box-shadow: 0 0 0 1px var(--primary-mid) inset; }
.acp-option--compare { cursor: pointer; }
.acp-option--classic { background: var(--bg-page); }
.acp-icon { width: 34px; height: 34px; border-radius: 10px; display: grid; place-items: center; background: var(--primary-light); color: var(--primary-text); flex-shrink: 0; }
.acp-option-text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.acp-option-title { font-size: 14px; font-weight: 700; color: var(--text-ink); }
.acp-option-desc { font-size: 12.5px; color: var(--text-muted); line-height: 1.4; }
.acp-order { display: flex; gap: 2px; }
.acp-order button { width: 26px; height: 26px; border-radius: 7px; border: 1px solid var(--border); background: var(--bg-page); color: var(--text-medium); cursor: pointer; }
.acp-order button:disabled { opacity: 0.35; cursor: not-allowed; }
.acp-toggle { padding: 7px 12px; border-radius: 9px; border: 1px solid var(--primary); background: var(--primary); color: #fff; font: inherit; font-size: 12.5px; font-weight: 700; cursor: pointer; white-space: nowrap; }
.acp-toggle--on { background: var(--bg-surface); color: var(--text-medium); border-color: var(--border); }
.acp-switch { width: 40px; height: 22px; accent-color: var(--primary); cursor: pointer; flex-shrink: 0; }
.acp-foot { display: flex; justify-content: space-between; gap: 12px; padding: 14px 24px calc(14px + env(safe-area-inset-bottom, 0px)); background: var(--bg-surface); border-top: 1px solid var(--border); }
.acp-reset { border: none; background: none; font: inherit; font-size: 13px; font-weight: 600; color: var(--text-muted); cursor: pointer; text-decoration: underline; }
.acp-reset:disabled { opacity: 0.4; cursor: not-allowed; text-decoration: none; }
.acp-done { padding: 9px 18px; border: none; border-radius: 10px; background: var(--primary); color: #fff; font: inherit; font-size: 13px; font-weight: 700; cursor: pointer; }
.acp-fade-enter-active, .acp-fade-leave-active { transition: opacity 0.25s; }
.acp-fade-enter-from, .acp-fade-leave-to { opacity: 0; }
.acp-slide-enter-active, .acp-slide-leave-active { transition: transform 0.28s cubic-bezier(0.2, 0.8, 0.2, 1); }
.acp-slide-enter-from, .acp-slide-leave-to { transform: translateX(100%); }
@media (prefers-reduced-motion: reduce) { .acp-slide-enter-active, .acp-slide-leave-active { transition: none; } }
</style>
