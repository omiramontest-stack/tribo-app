<script setup lang="ts">
import { computed } from 'vue'
import { formatBusinessCount, type SharedPlan } from '@/domain/billing/entities/SharedPlan'

/**
 * Negocios incluidos en el plan: cupo usado, lista y avisos (incluido en otro plan,
 * plan lleno o excedido tras bajar de plan).
 */
const props = defineProps<{
  sharedPlan: SharedPlan
  activeOrganizationId: string | null
  planName: string | null
}>()

const PERCENT = 100

const usedPercent = computed(() =>
  Math.min(PERCENT, (props.sharedPlan.used / Math.max(1, props.sharedPlan.maxOrganizations)) * PERCENT),
)

const statusText = computed(() => {
  const { used, maxOrganizations, available, overLimit } = props.sharedPlan
  if (overLimit) return `Tienes ${formatBusinessCount(used)} y tu plan incluye ${maxOrganizations}. Los actuales siguen funcionando, pero no puedes agregar más hasta subir de plan.`
  if (available === 0) return 'Tu plan está lleno. Sube de plan para agregar otro negocio.'
  return `Puedes agregar ${formatBusinessCount(available)} más sin pagar otro plan, desde el selector de negocios.`
})
</script>

<template>
  <section class="spc" aria-labelledby="spc-title">
    <header class="spc-head">
      <div>
        <h3 id="spc-title" class="spc-title">Negocios en tu plan</h3>
        <p class="spc-sub">
          <template v-if="sharedPlan.isPayer">
            Un solo pago{{ planName ? ` (${planName})` : '' }} para todos tus negocios. Cada uno conserva sus propias wallets, pases y créditos.
          </template>
          <template v-else>
            Este negocio está incluido en el plan de <strong>{{ sharedPlan.payerName }}</strong>. El plan se administra desde ese negocio.
          </template>
        </p>
      </div>
      <span class="spc-count" :class="{ 'spc-count--over': sharedPlan.overLimit }">
        {{ sharedPlan.used }} / {{ sharedPlan.maxOrganizations }}
      </span>
    </header>

    <div
      class="spc-bar"
      role="progressbar"
      :aria-valuenow="sharedPlan.used"
      aria-valuemin="0"
      :aria-valuemax="sharedPlan.maxOrganizations"
      :aria-label="`${sharedPlan.used} de ${sharedPlan.maxOrganizations} negocios`"
    >
      <span class="spc-bar-fill" :class="{ 'spc-bar-fill--over': sharedPlan.overLimit }" :style="{ width: `${usedPercent}%` }" />
    </div>

    <ul class="spc-list">
      <li v-for="org in sharedPlan.organizations" :key="org.id" class="spc-item">
        <span class="spc-avatar" aria-hidden="true">{{ org.name.charAt(0).toUpperCase() }}</span>
        <span class="spc-name">{{ org.name }}</span>
        <span v-if="org.id === activeOrganizationId" class="spc-tag">Actual</span>
        <span v-if="org.isPayer" class="spc-tag spc-tag--payer">Paga el plan</span>
      </li>
    </ul>

    <p v-if="sharedPlan.isPayer" class="spc-note" :class="{ 'spc-note--warn': sharedPlan.overLimit || sharedPlan.available === 0 }">
      {{ statusText }}
    </p>
  </section>
</template>

<style scoped>
.spc { display: flex; flex-direction: column; gap: 14px; padding: 22px; border-radius: 14px; border: 1px solid var(--border); background: var(--bg-surface); }
.spc-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; }
.spc-title { margin: 0; font-size: 15px; font-weight: 700; color: var(--text-ink); }
.spc-sub { margin: 4px 0 0; font-size: 12.5px; color: var(--text-muted); line-height: 1.45; }
.spc-count { flex-shrink: 0; font-size: 18px; font-weight: 800; color: var(--primary-text); font-variant-numeric: tabular-nums; }
.spc-count--over { color: var(--danger); }
.spc-bar { height: 6px; border-radius: 999px; background: var(--bg-field); overflow: hidden; }
.spc-bar-fill { display: block; height: 100%; border-radius: inherit; background: var(--primary-mid); transition: width 0.4s ease; }
.spc-bar-fill--over { background: var(--danger); }
.spc-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
.spc-item { display: flex; align-items: center; gap: 10px; padding: 8px 10px; border-radius: 10px; background: var(--bg-page); }
.spc-avatar { width: 26px; height: 26px; border-radius: 7px; display: grid; place-items: center; flex-shrink: 0; background: var(--primary-light); color: var(--primary-text); font-size: 12px; font-weight: 800; }
.spc-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13px; font-weight: 600; color: var(--text-ink); }
.spc-tag { font-size: 10.5px; font-weight: 700; padding: 2px 8px; border-radius: 999px; background: var(--bg-subtle); color: var(--text-muted); }
.spc-tag--payer { background: var(--success-bg); color: var(--success); }
.spc-note { margin: 0; font-size: 12.5px; color: var(--text-muted); }
.spc-note--warn { color: var(--warning, #f59e0b); font-weight: 600; }
@media (prefers-reduced-motion: reduce) { .spc-bar-fill { transition: none; } }
</style>
