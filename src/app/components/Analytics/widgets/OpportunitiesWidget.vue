<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { customerPassRoute } from '@/app/utils/customerRoute'
import { formatNumber } from '@/application/analytics/analyticsFormat'
import type { CustomerRef, Opportunity, OpportunitiesSection } from '@/domain/analytics/entities/AnalyticsSections'

/** Clientes con los que conviene actuar hoy, con acceso directo a su pase o a campañas. */
const props = defineProps<{ data: OpportunitiesSection }>()
const router = useRouter()

interface OpportunityCard {
  id: keyof OpportunitiesSection
  title: string
  hint: string
  action: { label: string; route: { name: string } }
  tone: 'success' | 'amber' | 'sky'
  data: Opportunity
}

const cards = computed<OpportunityCard[]>(() => [
  {
    id: 'nearReward',
    title: 'A punto de ganar su premio',
    hint: 'Una visita más y completan. Un recordatorio suele bastar.',
    action: { label: 'Enviar recordatorio', route: { name: 'Campaigns' } },
    tone: 'success',
    data: props.data.nearReward,
  },
  {
    id: 'inactive',
    title: 'No han vuelto en 30 días',
    hint: 'Ya te conocían. Una promoción puede traerlos de regreso.',
    action: { label: 'Crear campaña', route: { name: 'Campaigns' } },
    tone: 'amber',
    data: props.data.inactive,
  },
  {
    id: 'neverUsed',
    title: 'Nunca usaron su pase',
    hint: 'Quizá no lo descargaron: muéstrales el QR en su próxima visita.',
    action: { label: 'Ver wallets', route: { name: 'Wallets' } },
    tone: 'sky',
    data: props.data.neverUsed,
  },
])

function openCustomer(customer: CustomerRef) {
  router.push(customerPassRoute(customer))
}
</script>

<template>
  <div class="ow">
    <article v-for="card in cards" :key="card.id" class="ow-card" :class="`ow-card--${card.tone}`">
      <p class="ow-count">{{ formatNumber(card.data.count) }}</p>
      <h4 class="ow-title">{{ card.title }}</h4>
      <p class="ow-hint">{{ card.hint }}</p>
      <ul v-if="card.data.sample.length" class="ow-list">
        <li v-for="c in card.data.sample" :key="c.passToken">
          <button type="button" class="ow-customer" @click="openCustomer(c)">
            {{ c.name }} <span>· {{ c.walletName }}</span>
          </button>
        </li>
      </ul>
      <RouterLink v-if="card.data.count > 0" :to="card.action.route" class="ow-action">{{ card.action.label }} →</RouterLink>
      <p v-else class="ow-none">Nadie por ahora 🎉</p>
    </article>
  </div>
</template>

<style scoped>
.ow { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; }
.ow-card { display: flex; flex-direction: column; gap: 6px; padding: 16px; border-radius: 14px; border: 1px solid var(--border); background: var(--bg-page); }
.ow-count { margin: 0; font-size: 30px; font-weight: 800; letter-spacing: -0.02em; line-height: 1; }
.ow-card--success .ow-count { color: var(--success); }
.ow-card--amber .ow-count { color: var(--amber); }
.ow-card--sky .ow-count { color: #0EA5E9; }
.ow-title { margin: 4px 0 0; font-size: 14px; font-weight: 700; color: var(--text-ink); }
.ow-hint { margin: 0; font-size: 12.5px; color: var(--text-muted); line-height: 1.45; }
.ow-list { list-style: none; margin: 6px 0 0; padding: 0; display: flex; flex-direction: column; gap: 2px; }
.ow-customer { border: none; background: none; padding: 3px 0; font: inherit; font-size: 13px; font-weight: 600; color: var(--text-ink); cursor: pointer; text-align: left; }
.ow-customer span { font-weight: 400; color: var(--text-faint); }
.ow-customer:hover { color: var(--primary-text); text-decoration: underline; }
.ow-action { margin-top: auto; padding-top: 8px; font-size: 13px; font-weight: 700; color: var(--primary-text); text-decoration: none; }
.ow-action:hover { text-decoration: underline; }
.ow-none { margin: auto 0 0; padding-top: 8px; font-size: 12.5px; color: var(--text-faint); }
</style>
