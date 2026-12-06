<script setup lang="ts">
import { useRouter } from 'vue-router'
import { customerPassRoute } from '@/app/utils/customerRoute'
import { formatNumber } from '@/application/analytics/analyticsFormat'
import { formatFullDateTime } from '@/app/utils/activityDates'
import type { TopCustomer } from '@/domain/analytics/entities/AnalyticsSections'

/** Clientes con más visitas en el periodo; clic → su pase. */
defineProps<{ customers: TopCustomer[] }>()
const router = useRouter()

const PODIUM = ['🥇', '🥈', '🥉'] as const
</script>

<template>
  <ol class="tc">
    <li v-for="(c, i) in customers" :key="c.passToken">
      <button type="button" class="tc-row" @click="router.push(customerPassRoute(c))">
        <span class="tc-rank">{{ PODIUM[i] ?? i + 1 }}</span>
        <span class="tc-who">
          <span class="tc-name">{{ c.name }}</span>
          <span class="tc-meta">{{ c.walletName }} · última visita {{ formatFullDateTime(c.lastVisitAt) }}</span>
        </span>
        <span class="tc-stats">
          <strong>{{ formatNumber(c.visits) }}</strong> {{ c.visits === 1 ? 'visita' : 'visitas' }}
          <span v-if="c.redemptions" class="tc-prize">{{ formatNumber(c.redemptions) }} 🎁</span>
        </span>
      </button>
    </li>
  </ol>
</template>

<style scoped>
.tc { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 2px; }
.tc-row {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px;
  border: none;
  border-radius: 10px;
  background: transparent;
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.tc-row:hover { background: var(--bg-page); }
.tc-rank { width: 26px; text-align: center; font-size: 15px; font-weight: 700; color: var(--text-muted); }
.tc-who { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.tc-name { font-size: 14px; font-weight: 600; color: var(--text-ink); }
.tc-meta { font-size: 12px; color: var(--text-faint); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.tc-stats { font-size: 13px; color: var(--text-medium); white-space: nowrap; display: flex; gap: 8px; align-items: center; }
.tc-stats strong { color: var(--text-ink); }
.tc-prize { padding: 1px 7px; border-radius: 999px; background: var(--amber-bg); font-size: 11.5px; }
</style>
