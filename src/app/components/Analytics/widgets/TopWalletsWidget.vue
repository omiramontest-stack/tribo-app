<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { walletTypeConfig } from '@/app/config/walletTypeConfig'
import { formatNumber } from '@/application/analytics/analyticsFormat'
import type { TopWallet } from '@/domain/analytics/entities/AnalyticsOverview'

/** Ranking de wallets por escaneos del periodo; clic → su analítica. */
const props = defineProps<{ wallets: readonly TopWallet[] }>()
const router = useRouter()

const PERCENT = 100

const top = computed(() => Math.max(1, ...props.wallets.map(w => w.totalScans)))
const rows = computed(() => props.wallets.map(w => ({
  ...w,
  typeLabel: walletTypeConfig.find(c => c.value === w.walletType)?.label ?? w.walletType,
  width: (w.totalScans / top.value) * PERCENT,
})))
</script>

<template>
  <ol class="tw">
    <li v-for="(w, i) in rows" :key="w.walletId">
      <button type="button" class="tw-row" @click="router.push({ name: 'WalletAnalytics', params: { id: w.walletId } })">
        <span class="tw-rank">{{ i + 1 }}</span>
        <span class="tw-body">
          <span class="tw-line">
            <span class="tw-name">{{ w.walletName }}</span>
            <span
              v-if="w.delta7d !== 0"
              class="tw-delta"
              :class="w.delta7d > 0 ? 'tw-delta--up' : 'tw-delta--down'"
              title="Escaneos de los últimos 7 días vs los 7 anteriores"
            >{{ w.delta7d > 0 ? '↑' : '↓' }} {{ Math.abs(w.delta7d) }}%</span>
          </span>
          <span class="tw-meta">{{ w.typeLabel }} · {{ formatNumber(w.activeCount) }} pases activos</span>
          <span class="tw-track"><span class="tw-bar" :style="{ width: `${w.width}%` }" /></span>
        </span>
        <span class="tw-scans"><strong>{{ formatNumber(w.totalScans) }}</strong> escaneos</span>
      </button>
    </li>
  </ol>
</template>

<style scoped>
.tw { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 2px; }
.tw-row { width: 100%; display: flex; align-items: center; gap: 12px; padding: 10px; border: none; border-radius: 10px; background: transparent; font: inherit; text-align: left; cursor: pointer; }
.tw-row:hover { background: var(--bg-page); }
.tw-rank { width: 24px; height: 24px; border-radius: 8px; display: grid; place-items: center; background: var(--bg-subtle); font-size: 12px; font-weight: 700; color: var(--text-muted); flex-shrink: 0; }
.tw-body { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
.tw-line { display: flex; align-items: center; gap: 8px; min-width: 0; }
.tw-name { font-size: 14px; font-weight: 600; color: var(--text-ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.tw-delta { padding: 1px 7px; border-radius: 999px; font-size: 11px; font-weight: 700; flex-shrink: 0; }
.tw-delta--up { background: var(--success-bg); color: var(--success); }
.tw-delta--down { background: var(--danger-bg); color: var(--danger); }
.tw-meta { font-size: 12px; color: var(--text-faint); }
.tw-track { height: 6px; margin-top: 3px; border-radius: 999px; background: var(--bg-subtle); overflow: hidden; }
.tw-bar { display: block; height: 100%; border-radius: 999px; background: var(--primary-mid); }
.tw-scans { font-size: 12.5px; color: var(--text-muted); white-space: nowrap; }
.tw-scans strong { font-size: 15px; color: var(--text-ink); }
</style>
