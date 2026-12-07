<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import GuideStepScene from '@/app/components/Admin/GuideStepScene.vue'
import type { useProductTour } from '@/app/composables/useProductTour'

/**
 * Tour guiado: ilumina el elemento de cada paso y explica qué hacer, con una mini
 * animación. Se cierra fácil: "Saltar", la ✕, Esc o un clic fuera.
 */
const props = defineProps<{
  controller: ReturnType<typeof useProductTour>
  /** Acción principal del último paso (p. ej. "Generar mi primer pase"). */
  finalActionLabel?: string
}>()
const emit = defineEmits<{ action: [] }>()

/** Medidas en px. */
const SPOT_PADDING = 8
const POPOVER_GAP = 14
const VIEWPORT_MARGIN = 12
const POPOVER_MAX_WIDTH = 340

const tour = props.controller
const popover = ref<HTMLElement | null>(null)
const rect = ref<DOMRect | null>(null)
const popoverHeight = ref(0)
const viewport = ref({ width: window.innerWidth, height: window.innerHeight })
let frame = 0

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Primer candidato visible del paso (menú lateral en escritorio, barra en móvil…). */
function findTarget(): HTMLElement | null {
  for (const selector of tour.step.value.targets) {
    for (const el of document.querySelectorAll<HTMLElement>(selector)) {
      const r = el.getBoundingClientRect()
      if (r.width > 0 && r.height > 0) return el
    }
  }
  return null
}

/** Sigue al elemento mientras el tour está abierto (scroll suave, cambios de tamaño). */
function track() {
  const el = findTarget()
  rect.value = el ? el.getBoundingClientRect() : null
  viewport.value = { width: window.innerWidth, height: window.innerHeight }
  popoverHeight.value = popover.value?.offsetHeight ?? 0
  frame = requestAnimationFrame(track)
}

async function focusStep() {
  await nextTick()
  findTarget()?.scrollIntoView({ block: 'center', behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
  popover.value?.focus()
}

function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') tour.close()
  else if (e.key === 'ArrowRight') tour.next()
  else if (e.key === 'ArrowLeft') tour.back()
}

watch(tour.active, (active) => {
  cancelAnimationFrame(frame)
  if (active) {
    window.addEventListener('keydown', onKey)
    frame = requestAnimationFrame(track)
    void focusStep()
  } else {
    window.removeEventListener('keydown', onKey)
  }
}, { immediate: true })
watch(tour.index, () => { void focusStep() })

onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  window.removeEventListener('keydown', onKey)
})

const spotStyle = computed(() => {
  const r = rect.value
  if (!r) return null
  return {
    top: `${r.top - SPOT_PADDING}px`,
    left: `${r.left - SPOT_PADDING}px`,
    width: `${r.width + SPOT_PADDING * 2}px`,
    height: `${r.height + SPOT_PADDING * 2}px`,
  }
})

/** Debajo del elemento si cabe; si no, arriba. Sin elemento visible: centrado. */
const popoverStyle = computed(() => {
  const r = rect.value
  const { width: vw, height: vh } = viewport.value
  const width = Math.min(POPOVER_MAX_WIDTH, vw - VIEWPORT_MARGIN * 2)
  if (!r) return { width: `${width}px`, top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }

  const below = r.bottom + SPOT_PADDING + POPOVER_GAP
  const fitsBelow = below + popoverHeight.value <= vh - VIEWPORT_MARGIN
  const top = fitsBelow ? below : Math.max(VIEWPORT_MARGIN, r.top - SPOT_PADDING - POPOVER_GAP - popoverHeight.value)
  const centered = r.left + r.width / 2 - width / 2
  const left = Math.min(vw - width - VIEWPORT_MARGIN, Math.max(VIEWPORT_MARGIN, centered))
  return { width: `${width}px`, top: `${top}px`, left: `${left}px` }
})

function primary() {
  if (tour.isLast.value && props.finalActionLabel) emit('action')
  tour.next()
}
</script>

<template>
  <Teleport to="body">
    <Transition name="pt-fade">
      <div v-if="tour.active.value" class="pt">
        <!-- Clic fuera = cerrar -->
        <div class="pt-catcher" :class="{ 'pt-catcher--dim': !spotStyle }" @click="tour.close()" />
        <div v-if="spotStyle" class="pt-spot" :style="spotStyle" aria-hidden="true" />

        <div
          ref="popover"
          class="pt-pop"
          :style="popoverStyle"
          role="dialog"
          aria-modal="false"
          aria-labelledby="pt-title"
          tabindex="-1"
        >
          <header class="pt-head">
            <span class="pt-count">Paso {{ tour.index.value + 1 }} de {{ tour.tour.steps.length }}</span>
            <button type="button" class="pt-x" aria-label="Cerrar tour" @click="tour.close()">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12" /></svg>
            </button>
          </header>

          <Transition name="pt-swap" mode="out-in">
            <div :key="tour.index.value" class="pt-body">
              <GuideStepScene :step-id="tour.step.value.scene" class="pt-scene" />
              <h3 id="pt-title" class="pt-title">{{ tour.step.value.title }}</h3>
              <p class="pt-text">{{ tour.step.value.body }}</p>
            </div>
          </Transition>

          <footer class="pt-foot">
            <button type="button" class="pt-skip" @click="tour.close()">Saltar tour</button>
            <button v-if="!tour.isFirst.value" type="button" class="pt-btn pt-btn--ghost" @click="tour.back()">Atrás</button>
            <button type="button" class="pt-btn" @click="primary">
              {{ tour.isLast.value ? (finalActionLabel ?? 'Listo') : 'Siguiente' }}
            </button>
          </footer>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.pt { position: fixed; inset: 0; z-index: 300; }
.pt-catcher { position: absolute; inset: 0; }
.pt-catcher--dim { background: rgba(10, 15, 12, 0.55); }
.pt-spot {
  position: fixed;
  border-radius: 14px;
  box-shadow: 0 0 0 9999px rgba(10, 15, 12, 0.55);
  pointer-events: none;
  transition: top 0.3s ease, left 0.3s ease, width 0.3s ease, height 0.3s ease;
}
.pt-spot::after { content: ''; position: absolute; inset: -4px; border-radius: 18px; border: 2px solid var(--amber); animation: pt-pulse 1.6s ease-out infinite; }

.pt-pop {
  position: fixed;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px 16px 14px;
  border-radius: 18px;
  background: var(--bg-surface);
  border: 1px solid var(--border);
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.3);
  outline: none;
  transition: top 0.3s ease, left 0.3s ease;
}
.pt-head { display: flex; align-items: center; justify-content: space-between; }
.pt-count { font-size: 11.5px; font-weight: 800; letter-spacing: 0.05em; text-transform: uppercase; color: var(--primary-text); }
.pt-x { width: 28px; height: 28px; display: grid; place-items: center; border: none; border-radius: 8px; background: none; color: var(--text-muted); cursor: pointer; }
.pt-x:hover { background: var(--bg-subtle); color: var(--text-ink); }
.pt-body { display: flex; flex-direction: column; gap: 6px; }
.pt-scene { width: 100%; margin-bottom: 4px; }
.pt-title { margin: 0; font-size: 16px; font-weight: 800; color: var(--text-ink); letter-spacing: -0.01em; }
.pt-text { margin: 0; font-size: 13.5px; line-height: 1.5; color: var(--text-medium); }
.pt-foot { display: flex; align-items: center; gap: 8px; margin-top: 4px; }
.pt-skip { white-space: nowrap; margin-right: auto; padding: 0; border: none; background: none; font: inherit; font-size: 12.5px; font-weight: 600; color: var(--text-muted); cursor: pointer; }
.pt-skip:hover { color: var(--text-ink); text-decoration: underline; }
.pt-btn { white-space: nowrap; padding: 8px 14px; border: none; border-radius: 10px; background: var(--primary); color: #fff; font: inherit; font-size: 13px; font-weight: 700; cursor: pointer; }
.pt-btn--ghost { background: var(--bg-subtle); color: var(--text-medium); }

.pt-fade-enter-active, .pt-fade-leave-active { transition: opacity 0.2s ease; }
.pt-fade-enter-from, .pt-fade-leave-to { opacity: 0; }
.pt-swap-enter-active, .pt-swap-leave-active { transition: opacity 0.15s ease, transform 0.15s ease; }
.pt-swap-enter-from { opacity: 0; transform: translateX(10px); }
.pt-swap-leave-to { opacity: 0; transform: translateX(-10px); }
@keyframes pt-pulse { from { opacity: 1; transform: scale(1); } to { opacity: 0; transform: scale(1.08); } }

@media (prefers-reduced-motion: reduce) {
  .pt-spot, .pt-pop { transition: none; }
  .pt-spot::after { animation: none; }
}
</style>
