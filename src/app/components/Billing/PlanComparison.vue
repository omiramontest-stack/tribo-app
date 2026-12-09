<script setup lang="ts">
import { computed } from 'vue'
import type { BillingPlan, BillingStatus } from '@/app/stores/billing/BillingStore'
import type { PlanUsage } from '@/domain/billing/entities/PlanUsage'
import type { SharedPlan } from '@/domain/billing/entities/SharedPlan'
import {
  RECOMMENDED_PLAN_SLUG,
  downgradeImpact,
  planCta,
  planFeatures,
  planTagline,
} from '@/app/config/planPresentation'
import { formatPrice } from '@/app/components/Billing/billingFormat'

/**
 * Comparación de planes: qué incluye cada uno, cuál es el actual y qué pasaría al
 * cambiar (al bajar se avisa si el uso actual no cabe en el plan nuevo).
 */
const props = defineProps<{
  plans: readonly BillingPlan[]
  status: BillingStatus | null
  usage: PlanUsage | null
  sharedPlan: SharedPlan | null
  includedInSharedPlan: boolean
  busySlug: string | null
}>()
const emit = defineEmits<{ select: [slug: string] }>()

/** La prueba no se contrata: no se compara. */
const TRIAL_SLUG = 'trial'

const cards = computed(() => props.plans
  .filter(plan => plan.slug !== TRIAL_SLUG)
  .map(plan => {
    const cta = planCta(plan, props.status, props.includedInSharedPlan)
    return {
      plan,
      cta,
      tagline: planTagline(plan),
      features: planFeatures(plan),
      recommended: plan.slug === RECOMMENDED_PLAN_SLUG && cta.kind !== 'current',
      impact: cta.kind === 'downgrade' ? downgradeImpact(plan, props.usage ?? undefined, props.sharedPlan) : null,
    }
  }))
</script>

<template>
  <section class="pc" aria-labelledby="pc-title">
    <header class="pc-header">
      <h3 id="pc-title" class="pc-title">Planes</h3>
      <p class="pc-sub">Cambia de plan o cancela cuando quieras. Al bajar de plan no se borra nada.</p>
    </header>

    <div class="pc-grid">
      <article
        v-for="card in cards"
        :key="card.plan.id"
        class="pc-card"
        :class="{ 'pc-card--current': card.cta.kind === 'current', 'pc-card--recommended': card.recommended }"
      >
        <span v-if="card.cta.kind === 'current'" class="pc-ribbon pc-ribbon--current">Tu plan</span>
        <span v-else-if="card.recommended" class="pc-ribbon">Recomendado</span>

        <h4 class="pc-name">{{ card.plan.name }}</h4>
        <p class="pc-tagline">{{ card.tagline }}</p>
        <p class="pc-price">
          <strong>{{ formatPrice(card.plan.price, card.plan.currency) }}</strong>
          <span>/ mes</span>
        </p>

        <ul class="pc-features">
          <li
            v-for="feature in card.features"
            :key="feature.label"
            :class="{ 'pc-feature--off': !feature.included, 'pc-feature--highlight': feature.highlight && feature.included }"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path v-if="feature.included" d="M5 12l5 5L20 7" />
              <path v-else d="M18 6L6 18M6 6l12 12" />
            </svg>
            <span>{{ feature.label }}</span>
            <span class="sr-only">{{ feature.included ? 'incluido' : 'no incluido' }}</span>
          </li>
        </ul>

        <p v-if="card.impact" class="pc-impact" role="note">{{ card.impact }}</p>

        <button
          type="button"
          class="pc-cta"
          :class="`pc-cta--${card.cta.kind}`"
          :disabled="card.cta.disabled || busySlug !== null"
          @click="emit('select', card.plan.slug)"
        >
          {{ busySlug === card.plan.slug ? 'Redirigiendo…' : card.cta.label }}
        </button>
      </article>
    </div>
  </section>
</template>

<style scoped>
.pc { display: flex; flex-direction: column; gap: 14px; }
.pc-header { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.pc-title { margin: 0; font-size: 11px; font-weight: 700; letter-spacing: 0.07em; text-transform: uppercase; color: var(--text-muted); }
.pc-sub { margin: 0; font-size: 12px; color: var(--text-faint); }
.pc-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 16px; }

.pc-card {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 24px;
  border-radius: 16px;
  border: 1px solid var(--border);
  background: var(--bg-surface);
  transition: border-color 0.2s, box-shadow 0.2s;
}
.pc-card:hover { box-shadow: 0 8px 24px rgba(15, 27, 20, 0.06); }
.pc-card--recommended { border: 2px solid var(--amber); box-shadow: 0 10px 30px rgba(245, 166, 35, 0.12); }
.pc-card--current { border: 2px solid var(--primary-mid); }

.pc-ribbon {
  position: absolute;
  top: -11px;
  right: 18px;
  padding: 3px 11px;
  border-radius: 999px;
  background: var(--amber);
  color: var(--primary);
  font-size: 11px;
  font-weight: 800;
}
.pc-ribbon--current { background: var(--primary-mid); color: #fff; }

.pc-name { margin: 0; font-size: 18px; font-weight: 800; color: var(--text-ink); }
.pc-tagline { margin: 0; font-size: 12.5px; line-height: 1.45; color: var(--text-muted); min-height: 36px; }
.pc-price { margin: 4px 0 8px; display: flex; align-items: baseline; gap: 4px; }
.pc-price strong { font-size: 32px; font-weight: 800; letter-spacing: -0.03em; color: var(--text-ink); }
.pc-price span { font-size: 13px; color: var(--text-muted); }

.pc-features { list-style: none; margin: 0 0 8px; padding: 0; display: flex; flex-direction: column; gap: 9px; flex: 1; }
.pc-features li { display: flex; align-items: flex-start; gap: 9px; font-size: 13px; line-height: 1.4; color: var(--text-ink); }
.pc-features svg { flex-shrink: 0; margin-top: 2px; color: var(--success); }
.pc-feature--off { color: var(--text-faint) !important; }
.pc-feature--off svg { color: var(--text-faint); }
.pc-feature--highlight { font-weight: 700; }

.pc-impact {
  margin: 0;
  padding: 9px 11px;
  border-radius: 9px;
  background: var(--warning-bg);
  color: var(--warning);
  font-size: 12px;
  line-height: 1.45;
}

.pc-cta {
  width: 100%;
  padding: 12px 16px;
  border-radius: 10px;
  border: none;
  font: inherit;
  font-size: 13.5px;
  font-weight: 700;
  cursor: pointer;
  transition: transform 0.15s, opacity 0.15s;
}
.pc-cta:disabled { cursor: not-allowed; }
.pc-cta:not(:disabled):hover { transform: translateY(-1px); }
.pc-cta--upgrade,
.pc-cta--choose { background: var(--amber); color: var(--primary); }
.pc-cta--downgrade { background: var(--bg-surface); color: var(--text-medium); border: 1.5px solid var(--border); }
.pc-cta--current,
.pc-cta--managed { background: var(--bg-subtle); color: var(--text-muted); }
.pc-cta:disabled:not(.pc-cta--current):not(.pc-cta--managed) { opacity: 0.6; }

.sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); border: 0; }
@media (prefers-reduced-motion: reduce) { .pc-card, .pc-cta { transition: none; } }
</style>
