<script setup lang="ts">
import { computed } from 'vue'
import type { PlanUsage } from '@/domain/billing/entities/PlanUsage'
import { usageLevel, usagePercent, type UsageLevel } from '@/domain/billing/entities/PlanUsage'
import { formatBusinessCount, type SharedPlan } from '@/domain/billing/entities/SharedPlan'

/**
 * Uso del plan de un vistazo: wallets (cupo compartido, repartido por negocio),
 * negocios incluidos y créditos SMS, con avisos cuando algo está por llenarse.
 */
const props = defineProps<{
  usage: PlanUsage | null
  sharedPlan: SharedPlan | null
  activeOrganizationId: string | null
  smsCredits: number
  /** Plan con varios negocios disponible para subir (p. ej. "Pro"). */
  multiBusinessPlanName: string | null
}>()
const emit = defineEmits<{ buySms: []; upgrade: [] }>()

/** Colores de cada negocio en la barra de wallets (en orden del plan). */
const SEGMENT_COLORS = ['var(--primary-mid)', 'var(--amber)', '#6366F1', '#EC4899', '#0EA5E9'] as const

const wallets = computed(() => props.usage?.wallets ?? null)
const walletLevel = computed<UsageLevel>(() => (wallets.value ? usageLevel(wallets.value.used, wallets.value.max) : 'ok'))
const showBreakdown = computed(() => (wallets.value?.byOrganization.length ?? 0) > 1)

const segments = computed(() => {
  const w = wallets.value
  if (!w) return []
  const total = Math.max(w.max, w.used)
  return w.byOrganization.map((org, i) => ({
    ...org,
    color: SEGMENT_COLORS[i % SEGMENT_COLORS.length],
    width: usagePercent(org.wallets, total),
  }))
})

const walletNote = computed(() => {
  const w = wallets.value
  if (!w) return ''
  const scope = props.usage?.sharedAcrossBusinesses ? ' entre todos tus negocios' : ''
  switch (walletLevel.value) {
    case 'over': return `Tienes más wallets que las de tu plan. Siguen funcionando, pero no puedes crear más${scope}.`
    case 'full': return `Usaste todas tus wallets${scope}. Sube de plan o elimina una para crear otra.`
    case 'near': return `Te ${w.available === 1 ? 'queda 1 wallet' : `quedan ${w.available} wallets`}${scope}.`
    default: return `Puedes crear ${w.available} ${w.available === 1 ? 'wallet más' : 'wallets más'}${scope}.`
  }
})

const businesses = computed(() => props.sharedPlan)
const businessLevel = computed<UsageLevel>(() =>
  businesses.value ? usageLevel(businesses.value.used, businesses.value.maxOrganizations) : 'ok')
const singleBusinessPlan = computed(() => (businesses.value?.maxOrganizations ?? 1) <= 1)

const businessNote = computed(() => {
  const b = businesses.value
  if (!b) return ''
  if (!b.isPayer) return `Incluido en el plan de ${b.payerName}.`
  if (b.overLimit) return `Tu plan incluye ${formatBusinessCount(b.maxOrganizations)}. Los actuales siguen activos, pero no puedes agregar más.`
  if (singleBusinessPlan.value) return 'Tu plan incluye un negocio.'
  if (b.available === 0) return 'Tu plan está lleno. Archiva un negocio o sube de plan para agregar otro.'
  return `Puedes agregar ${formatBusinessCount(b.available)} más desde el selector de negocios, sin pagar otro plan.`
})
</script>

<template>
  <section class="pu" aria-labelledby="pu-title">
    <h3 id="pu-title" class="pu-title">Uso del plan</h3>

    <div class="pu-grid">
      <!-- Wallets: cupo compartido -->
      <article v-if="wallets" class="pu-card" :class="`pu-card--${walletLevel}`">
        <header class="pu-head">
          <span class="pu-label">Wallets</span>
          <span v-if="usage?.sharedAcrossBusinesses" class="pu-chip">Compartidas</span>
        </header>
        <p class="pu-value"><strong>{{ wallets.used }}</strong> <span>de {{ wallets.max }}</span></p>

        <div
          class="pu-bar"
          role="progressbar"
          :aria-valuenow="wallets.used"
          aria-valuemin="0"
          :aria-valuemax="wallets.max"
          :aria-label="`${wallets.used} de ${wallets.max} wallets`"
        >
          <template v-if="showBreakdown">
            <span v-for="seg in segments" :key="seg.organizationId" class="pu-seg" :style="{ width: `${seg.width}%`, background: seg.color }" />
          </template>
          <span v-else class="pu-seg pu-seg--single" :style="{ width: `${usagePercent(wallets.used, wallets.max)}%` }" />
        </div>

        <ul v-if="showBreakdown" class="pu-legend">
          <li v-for="seg in segments" :key="seg.organizationId">
            <span class="pu-dot" :style="{ background: seg.color }" aria-hidden="true" />
            <span class="pu-legend-name">{{ seg.name }}</span>
            <span v-if="seg.organizationId === activeOrganizationId" class="pu-tag">Actual</span>
            <strong>{{ seg.wallets }}</strong>
          </li>
        </ul>

        <p class="pu-note">{{ walletNote }}</p>
      </article>

      <!-- Negocios -->
      <article v-if="businesses" class="pu-card" :class="`pu-card--${singleBusinessPlan ? 'ok' : businessLevel}`">
        <header class="pu-head">
          <span class="pu-label">Negocios</span>
        </header>
        <p class="pu-value"><strong>{{ businesses.used }}</strong> <span>de {{ businesses.maxOrganizations }}</span></p>
        <ul class="pu-orgs">
          <li v-for="org in businesses.organizations" :key="org.id">
            <span class="pu-avatar" aria-hidden="true">{{ org.name.charAt(0).toUpperCase() }}</span>
            <span class="pu-legend-name">{{ org.name }}</span>
            <span v-if="org.isPayer" class="pu-tag pu-tag--payer">Paga el plan</span>
          </li>
        </ul>
        <p class="pu-note">{{ businessNote }}</p>
        <button
          v-if="businesses.isPayer && singleBusinessPlan && multiBusinessPlanName"
          type="button"
          class="pu-link"
          @click="emit('upgrade')"
        >¿Tienes más negocios? Con {{ multiBusinessPlanName }} los administras con un solo pago →</button>
      </article>

      <!-- SMS -->
      <article class="pu-card pu-card--sms">
        <header class="pu-head">
          <span class="pu-label">Créditos SMS</span>
        </header>
        <p class="pu-value"><strong>{{ smsCredits.toLocaleString('es-MX') }}</strong> <span>disponibles</span></p>
        <p class="pu-note">1 crédito = 1 SMS. No caducan y son de este negocio.</p>
        <button type="button" class="pu-link" @click="emit('buySms')">Comprar créditos →</button>
      </article>
    </div>
  </section>
</template>

<style scoped>
.pu { display: flex; flex-direction: column; gap: 12px; }
.pu-title { margin: 0; font-size: 11px; font-weight: 700; letter-spacing: 0.07em; text-transform: uppercase; color: var(--text-muted); }
.pu-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 14px; }

.pu-card {
  --pu-tone: var(--primary-mid);
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 18px 20px;
  border-radius: 14px;
  border: 1px solid var(--border);
  background: var(--bg-surface);
}
.pu-card--near { --pu-tone: var(--warning); border-color: color-mix(in srgb, var(--warning) 35%, var(--border)); }
.pu-card--full,
.pu-card--over { --pu-tone: var(--danger); border-color: color-mix(in srgb, var(--danger) 35%, var(--border)); }

.pu-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.pu-label { font-size: 12px; font-weight: 700; color: var(--text-muted); }
.pu-chip { padding: 2px 8px; border-radius: 999px; background: var(--primary-light); color: var(--primary-text); font-size: 10.5px; font-weight: 700; }
.pu-value { margin: 0; font-variant-numeric: tabular-nums; color: var(--text-muted); font-size: 13px; }
.pu-value strong { font-size: 28px; font-weight: 800; letter-spacing: -0.02em; color: var(--text-ink); margin-right: 2px; }

.pu-bar { display: flex; gap: 2px; height: 8px; border-radius: 999px; background: var(--bg-field); overflow: hidden; }
.pu-seg { display: block; height: 100%; transition: width 0.4s ease; }
.pu-seg--single { border-radius: inherit; background: var(--pu-tone); }

.pu-legend, .pu-orgs { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
.pu-legend li, .pu-orgs li { display: flex; align-items: center; gap: 8px; font-size: 12.5px; color: var(--text-medium); }
.pu-legend strong { margin-left: auto; color: var(--text-ink); font-variant-numeric: tabular-nums; }
.pu-legend-name { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pu-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
.pu-avatar {
  width: 22px;
  height: 22px;
  border-radius: 6px;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  background: var(--primary-light);
  color: var(--primary-text);
  font-size: 11px;
  font-weight: 800;
}
.pu-tag { padding: 1px 7px; border-radius: 999px; background: var(--bg-subtle); color: var(--text-muted); font-size: 10px; font-weight: 700; }
.pu-tag--payer { background: var(--success-bg); color: var(--success); margin-left: auto; }

.pu-note { margin: 0; font-size: 12px; line-height: 1.45; color: var(--text-muted); }
.pu-card--near .pu-note { color: var(--warning); font-weight: 600; }
.pu-card--full .pu-note,
.pu-card--over .pu-note { color: var(--danger); font-weight: 600; }

.pu-link {
  align-self: flex-start;
  margin-top: auto;
  padding: 0;
  border: none;
  background: none;
  font: inherit;
  font-size: 12.5px;
  font-weight: 700;
  color: var(--primary-text);
  cursor: pointer;
  text-align: left;
}
.pu-link:hover { text-decoration: underline; }
@media (prefers-reduced-motion: reduce) { .pu-seg { transition: none; } }
</style>
