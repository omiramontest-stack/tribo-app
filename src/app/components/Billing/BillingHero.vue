<script setup lang="ts">
import { computed } from 'vue'
import type { BillingStatus } from '@/app/stores/billing/BillingStore'
import { formatPrice, formatLongDate } from '@/app/components/Billing/billingFormat'

/**
 * Cabecera de facturación: el plan del negocio, su estado en lenguaje claro (prueba,
 * renovación, gracia) y la acción principal. Un negocio incluido en el plan de otro ve
 * quién lo administra en lugar de botones.
 */
const props = defineProps<{
  status: BillingStatus
  includedInSharedPlan: boolean
  managedByLabel: string
  primaryLabel: string
  /** Hay suscripción en Stripe: se puede abrir el portal (facturas, tarjeta, cancelar). */
  canManage: boolean
  busy: boolean
}>()
const emit = defineEmits<{ primary: []; manage: [] }>()

/** Duración de la prueba, para la barra de días restantes. */
const TRIAL_DAYS = 14
const PERCENT = 100

type Tone = 'active' | 'trial' | 'warning' | 'danger' | 'idle'

const state = computed<{ label: string; tone: Tone }>(() => {
  const s = props.status
  if (s.gracePeriod) return { label: 'Pago pendiente', tone: 'warning' }
  switch (s.subscription?.status) {
    case 'active': return { label: 'Activo', tone: 'active' }
    case 'trialing': return { label: 'Prueba gratis', tone: 'trial' }
    case 'past_due':
    case 'unpaid': return { label: 'Pago vencido', tone: 'danger' }
    case 'cancelled': return { label: 'Cancelado', tone: 'idle' }
    default: return { label: 'Sin plan', tone: 'idle' }
  }
})

const detail = computed(() => {
  const s = props.status
  if (s.gracePeriod) return `Tu acceso sigue hasta el ${formatLongDate(s.gracePeriod.expiresAt)}. Reactiva para no perder tus wallets.`
  if (s.trialInfo) return `Tu prueba termina el ${formatLongDate(s.trialInfo.endsAt)}. Elige un plan para no interrumpir tu programa.`
  if (s.isActive && s.subscription?.currentPeriodEnd) return `Se renueva el ${formatLongDate(s.subscription.currentPeriodEnd)}.`
  if (!s.plan) return 'Elige un plan para empezar a emitir pases.'
  return 'Tu suscripción no está activa.'
})

const trialProgress = computed(() => {
  const days = props.status.trialInfo?.daysRemaining
  return days == null ? null : Math.max(0, Math.min(PERCENT, ((TRIAL_DAYS - days) / TRIAL_DAYS) * PERCENT))
})
</script>

<template>
  <section class="bh" :class="`bh--${state.tone}`" aria-labelledby="bh-plan">
    <div class="bh-main">
      <div class="bh-head">
        <span class="bh-eyebrow">Tu plan</span>
        <span class="bh-pill">{{ state.label }}</span>
      </div>
      <h2 id="bh-plan" class="bh-plan">{{ status.plan?.name ?? 'Sin plan' }}</h2>
      <p v-if="status.plan && status.plan.price > 0" class="bh-price">
        <strong>{{ formatPrice(status.plan.price, status.plan.currency) }}</strong> al mes
      </p>
      <p class="bh-detail">{{ detail }}</p>

      <div v-if="trialProgress !== null" class="bh-trial">
        <div class="bh-trial-bar" role="progressbar" :aria-valuenow="status.trialInfo?.daysRemaining" aria-valuemin="0" :aria-valuemax="TRIAL_DAYS">
          <span :style="{ width: `${trialProgress}%` }" />
        </div>
        <span class="bh-trial-text">
          {{ status.trialInfo?.daysRemaining }} {{ status.trialInfo?.daysRemaining === 1 ? 'día restante' : 'días restantes' }}
        </span>
      </div>
    </div>

    <div class="bh-actions">
      <p v-if="includedInSharedPlan" class="bh-managed">{{ managedByLabel }}</p>
      <template v-else>
        <button type="button" class="bh-btn bh-btn--primary" :disabled="busy" @click="emit('primary')">
          <svg v-if="busy" class="bh-spin" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M21 12a9 9 0 11-6.219-8.56" /></svg>
          {{ busy ? 'Redirigiendo…' : primaryLabel }}
        </button>
        <button v-if="canManage" type="button" class="bh-btn bh-btn--ghost" :disabled="busy" @click="emit('manage')">
          Facturas y método de pago
        </button>
      </template>
    </div>
  </section>
</template>

<style scoped>
.bh {
  --bh-accent: var(--amber);
  position: relative;
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 24px;
  flex-wrap: wrap;
  padding: 26px 28px;
  border-radius: 18px;
  background: radial-gradient(120% 140% at 100% 0%, var(--primary-mid) 0%, var(--primary) 55%);
  color: #fff;
  overflow: hidden;
}
.bh--warning { --bh-accent: #FBBF24; }
.bh--danger  { --bh-accent: #F87171; }
.bh--idle    { --bh-accent: rgba(255, 255, 255, 0.6); }
.bh--active  { --bh-accent: #6EE7B7; }

.bh-main { display: flex; flex-direction: column; gap: 6px; min-width: 0; flex: 1 1 320px; }
.bh-head { display: flex; align-items: center; gap: 10px; }
.bh-eyebrow { font-size: 11px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: rgba(255, 255, 255, 0.6); }
.bh-pill {
  padding: 3px 10px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--bh-accent) 22%, transparent);
  color: var(--bh-accent);
  font-size: 11px;
  font-weight: 700;
}
.bh-plan { margin: 2px 0 0; font-size: 30px; font-weight: 800; letter-spacing: -0.02em; line-height: 1.1; }
.bh-price { margin: 0; font-size: 14px; color: rgba(255, 255, 255, 0.75); }
.bh-price strong { font-size: 18px; color: #fff; }
.bh-detail { margin: 4px 0 0; font-size: 13px; line-height: 1.5; color: rgba(255, 255, 255, 0.8); max-width: 520px; }

.bh-trial { display: flex; align-items: center; gap: 10px; margin-top: 8px; max-width: 360px; }
.bh-trial-bar { flex: 1; height: 6px; border-radius: 999px; background: rgba(255, 255, 255, 0.15); overflow: hidden; }
.bh-trial-bar span { display: block; height: 100%; border-radius: inherit; background: var(--bh-accent); transition: width 0.4s ease; }
.bh-trial-text { font-size: 12px; font-weight: 700; color: var(--bh-accent); white-space: nowrap; }

.bh-actions { display: flex; flex-direction: column; align-items: stretch; gap: 8px; min-width: 220px; }
.bh-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 11px 18px;
  border-radius: 10px;
  font: inherit;
  font-size: 13.5px;
  font-weight: 700;
  cursor: pointer;
  transition: transform 0.15s, opacity 0.15s, background 0.15s;
}
.bh-btn:disabled { opacity: 0.6; cursor: not-allowed; }
.bh-btn:not(:disabled):hover { transform: translateY(-1px); }
.bh-btn--primary { border: none; background: var(--amber); color: var(--primary); }
.bh-btn--ghost { border: 1px solid rgba(255, 255, 255, 0.25); background: rgba(255, 255, 255, 0.06); color: #fff; }
.bh-btn--ghost:not(:disabled):hover { background: rgba(255, 255, 255, 0.12); }
.bh-managed {
  margin: 0;
  padding: 10px 14px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.08);
  font-size: 12.5px;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.85);
}
.bh-spin { animation: bh-spin 0.8s linear infinite; }
@keyframes bh-spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) {
  .bh-btn, .bh-trial-bar span { transition: none; }
  .bh-spin { animation: none; }
}
</style>
