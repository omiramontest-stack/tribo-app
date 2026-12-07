<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useOnboardingGuide } from '@/app/composables/useOnboardingGuide'
import { useWalletCreateModal } from '@/app/composables/useWalletCreateModal'
import type { OnboardingStepDef } from '@/app/config/onboardingSteps'
import GuideStepScene from '@/app/components/Admin/GuideStepScene.vue'
import type { OnboardingStepId } from '@/domain/onboarding/OnboardingProgress'

/**
 * Guía "Primeros pasos": qué puede hacer el negocio y cómo, con una mini animación de
 * cada paso y un botón que lleva al lugar exacto. Cada paso se marca solo cuando de
 * verdad se hizo. Arranca cerrada (solo el resumen y el siguiente paso).
 */
const router = useRouter()
const guide = useOnboardingGuide()
const { open: openCreateWallet } = useWalletCreateModal()

/** Anillo de progreso (SVG 44×44). */
const RING_RADIUS = 18
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS

/** Paso con el "¿cómo?" abierto; todos cerrados por defecto. */
const expanded = ref<OnboardingStepId | null>(null)

const ringOffset = computed(() => {
  const p = guide.progress.value
  return p ? RING_CIRCUMFERENCE * (1 - p.completed / p.total) : RING_CIRCUMFERENCE
})

function toggleGuide() {
  guide.setExpanded(!guide.expanded.value)
}

/** Desde el resumen cerrado: abre la guía directo en el siguiente paso. */
function openNextStep() {
  guide.setExpanded(true)
  expanded.value = guide.nextStep.value?.id ?? null
}

function toggle(id: OnboardingStepId) {
  expanded.value = expanded.value === id ? null : id
}

function go(step: OnboardingStepDef) {
  const target = step.target({ firstWalletId: guide.progress.value?.firstWalletId ?? null })
  if (target === 'createWallet') openCreateWallet()
  else router.push(target)
}
</script>

<template>
  <!-- Guía oculta: un acceso discreto para volver a verla -->
  <button v-if="guide.progress.value && guide.hidden.value && !guide.isComplete.value" type="button" class="gs-reopen" @click="guide.setHidden(false)">
    Primeros pasos · {{ guide.progress.value.completed }} de {{ guide.progress.value.total }}
  </button>

  <section v-else-if="guide.progress.value && !guide.hidden.value" class="gs" aria-labelledby="gs-title">
    <header class="gs-head">
      <svg class="gs-ring" width="44" height="44" viewBox="0 0 44 44" aria-hidden="true">
        <circle cx="22" cy="22" :r="RING_RADIUS" class="gs-ring-track" />
        <circle
          cx="22" cy="22" :r="RING_RADIUS"
          class="gs-ring-fill"
          :stroke-dasharray="RING_CIRCUMFERENCE"
          :stroke-dashoffset="ringOffset"
        />
      </svg>
      <div class="gs-titles">
        <h2 id="gs-title" class="gs-title">
          {{ guide.isComplete.value ? '¡Ya dominas Tribo! 🎉' : 'Primeros pasos' }}
        </h2>
        <p class="gs-sub">
          <template v-if="guide.isComplete.value">Completaste todos los pasos. Tu programa de lealtad está listo para crecer.</template>
          <template v-else-if="!guide.expanded.value && guide.nextStep.value">
            {{ guide.progress.value.completed }} de {{ guide.progress.value.total }} · Siguiente:
            <button type="button" class="gs-next-link" @click="openNextStep">{{ guide.nextStep.value.title }}</button>
          </template>
          <template v-else>{{ guide.progress.value.completed }} de {{ guide.progress.value.total }} completados · se marcan solos al hacerlos</template>
        </p>
      </div>
      <div class="gs-head-actions">
        <button
          v-if="!guide.isComplete.value"
          type="button"
          class="gs-toggle"
          :aria-expanded="guide.expanded.value"
          aria-controls="gs-steps"
          @click="toggleGuide"
        >
          {{ guide.expanded.value ? 'Cerrar guía' : 'Ver guía' }}
          <svg class="gs-chevron" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>
        </button>
        <button type="button" class="gs-hide" @click="guide.setHidden(true)">
          {{ guide.isComplete.value ? 'Cerrar' : 'Ocultar' }}
        </button>
      </div>
    </header>

    <ol v-if="!guide.isComplete.value && guide.expanded.value" id="gs-steps" class="gs-steps">
      <li
        v-for="step in guide.steps.value"
        :key="step.id"
        class="gs-step"
        :class="{ 'gs-step--done': step.done, 'gs-step--next': guide.nextStep.value?.id === step.id }"
      >
        <button
          type="button"
          class="gs-step-head"
          :aria-expanded="expanded === step.id"
          :aria-controls="`gs-how-${step.id}`"
          @click="toggle(step.id)"
        >
          <span class="gs-check" aria-hidden="true">
            <svg v-if="step.done" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>
          </span>
          <span class="gs-step-title">{{ step.title }}</span>
          <span v-if="step.done" class="gs-done-tag">Hecho</span>
          <svg class="gs-chevron" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>
        </button>

        <div v-if="expanded === step.id" :id="`gs-how-${step.id}`" class="gs-how">
          <GuideStepScene :step-id="step.id" />
          <div class="gs-how-text">
            <p class="gs-why">{{ step.why }}</p>
            <ol class="gs-how-list">
              <li v-for="line in step.how" :key="line">{{ line }}</li>
            </ol>
            <button type="button" class="gs-action" :class="{ 'gs-action--ghost': step.done }" v-write @click="go(step)">
              {{ step.done ? 'Ir de nuevo' : step.actionLabel }} →
            </button>
          </div>
        </div>
      </li>
    </ol>
  </section>
</template>

<style scoped>
.gs {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 20px;
  border-radius: 18px;
  border: 1px solid var(--border);
  background: linear-gradient(135deg, var(--bg-surface) 0%, color-mix(in srgb, var(--primary-light) 60%, var(--bg-surface)) 100%);
}
.gs-head { display: flex; align-items: center; gap: 14px; }
.gs-ring { flex-shrink: 0; transform: rotate(-90deg); }
.gs-ring-track { fill: none; stroke: var(--border); stroke-width: 4; }
.gs-ring-fill { fill: none; stroke: var(--primary-mid); stroke-width: 4; stroke-linecap: round; transition: stroke-dashoffset 0.6s ease; }
.gs-titles { flex: 1; min-width: 0; }
.gs-title { margin: 0; font-size: 17px; font-weight: 800; color: var(--text-ink); letter-spacing: -0.01em; }
.gs-sub { margin: 2px 0 0; font-size: 12.5px; color: var(--text-muted); }
.gs-head-actions { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
.gs-toggle { display: inline-flex; align-items: center; gap: 6px; padding: 7px 12px; border-radius: 999px; border: 1px solid var(--border); background: var(--bg-surface); font: inherit; font-size: 12.5px; font-weight: 700; color: var(--text-ink); cursor: pointer; transition: border-color 0.15s; }
.gs-toggle:hover { border-color: var(--primary-mid); }
.gs-toggle[aria-expanded="true"] .gs-chevron { transform: rotate(180deg); }
.gs-next-link { padding: 0; border: none; background: none; font: inherit; font-weight: 700; color: var(--primary-text); cursor: pointer; text-decoration: underline; text-underline-offset: 2px; }
.gs-hide { border: none; background: none; font: inherit; font-size: 12.5px; font-weight: 600; color: var(--text-muted); cursor: pointer; }
.gs-hide:hover { color: var(--text-ink); }

.gs-steps { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
.gs-step { border-radius: 12px; background: var(--bg-surface); border: 1px solid var(--border); overflow: hidden; }
.gs-step--next { border-color: var(--primary-mid); box-shadow: 0 0 0 3px var(--primary-light); }
.gs-step-head {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  border: none;
  background: none;
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.gs-check {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  border: 2px solid var(--border);
  display: grid;
  place-items: center;
  flex-shrink: 0;
  color: #fff;
}
.gs-step--done .gs-check { background: var(--success); border-color: var(--success); }
.gs-step-title { flex: 1; font-size: 14px; font-weight: 600; color: var(--text-ink); }
.gs-step--done .gs-step-title { color: var(--text-muted); text-decoration: line-through; text-decoration-color: var(--text-faint); }
.gs-done-tag { font-size: 11px; font-weight: 700; color: var(--success); }
.gs-chevron { color: var(--text-faint); transition: transform 0.15s; }
.gs-step-head[aria-expanded="true"] .gs-chevron { transform: rotate(180deg); }

.gs-how { padding: 0 14px 14px 48px; display: flex; align-items: center; gap: 18px; animation: gs-reveal 0.25s ease; }
.gs-how-text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 8px; }
@keyframes gs-reveal { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: none; } }
.gs-why { margin: 0; font-size: 13px; color: var(--text-medium); }
.gs-how-list { margin: 0; padding-left: 18px; display: flex; flex-direction: column; gap: 3px; font-size: 12.5px; color: var(--text-muted); line-height: 1.45; }
.gs-action {
  align-self: flex-start;
  margin-top: 4px;
  padding: 8px 14px;
  border: none;
  border-radius: 9px;
  background: var(--primary);
  color: #fff;
  font: inherit;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
}
.gs-action--ghost { background: var(--bg-page); color: var(--text-medium); border: 1px solid var(--border); }

.gs-reopen {
  align-self: flex-start;
  padding: 8px 14px;
  border-radius: 999px;
  border: 1px dashed var(--border);
  background: transparent;
  font: inherit;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--text-muted);
  cursor: pointer;
}
.gs-reopen:hover { border-color: var(--primary-mid); color: var(--primary-text); }

@media (max-width: 600px) {
  .gs-how { padding-left: 14px; flex-direction: column; align-items: stretch; }
  .gs-head { flex-wrap: wrap; }
}
@media (prefers-reduced-motion: reduce) { .gs-ring-fill { transition: none; } .gs-how { animation: none; } }
</style>
