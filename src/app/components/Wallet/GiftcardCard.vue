<script setup lang="ts">
import { computed } from 'vue'
import type { Pass } from '@/domain/pass/entities/Pass'
import type { Wallet } from '@/domain/wallet/entities/Wallet'
import type { GiftcardData } from '@/domain/pass/entities/PassData'
import type { GiftcardRules } from '@/domain/wallet/entities/WalletRules'
import { usePassTheme } from '@/app/composables/usePassTheme'
import { formatMoney } from '@/application/analytics/analyticsFormat'
import { giftcardBalanceRatio } from '@/domain/pass/giftcard'
import { isPassExpired } from '@/domain/pass/passExpiry'

const props = defineProps<{ pass: Pass; wallet: Wallet }>()

const PERCENT = 100

const { bgStyle, logoUrl } = usePassTheme(props.wallet)
const rules = computed(() => props.wallet.rules as GiftcardRules)
const data = computed(() => props.pass.data as GiftcardData)

const money = (value: number) => formatMoney(value, rules.value.currency)
const progress = computed(() => giftcardBalanceRatio(data.value) * PERCENT)
const isEmpty = computed(() => data.value.currentBalance <= 0)
const isExpired = computed(() => isPassExpired(data.value))
const expiresOn = computed(() =>
  data.value.expiresAt
    ? new Date(data.value.expiresAt).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' })
    : null)
</script>

<template>
  <div
    class="w-full max-w-sm rounded-2xl overflow-hidden shadow-xl"
    :style="bgStyle"
  >
    <!-- Header -->
    <div class="px-5 pt-5 pb-3 flex items-center justify-between">
      <div>
        <p class="text-white font-bold text-lg leading-tight">{{ wallet.businessName }}</p>
        <p v-if="wallet.description" class="text-white/70 text-xs mt-0.5">{{ wallet.description }}</p>
      </div>
      <img v-if="logoUrl" :src="logoUrl" class="w-10 h-10 rounded-full object-cover" alt="" />
    </div>

    <!-- Balance -->
    <div class="mx-5 my-3 bg-white/10 rounded-xl p-4 text-center">
      <p class="text-white/70 text-xs uppercase tracking-widest">Saldo disponible</p>
      <p class="text-white font-bold text-4xl mt-1 tabular-nums">{{ money(data.currentBalance) }}</p>

      <div
        class="mt-3 bg-white/20 rounded-full h-1.5 overflow-hidden"
        role="progressbar"
        :aria-valuenow="Math.round(progress)"
        aria-valuemin="0"
        :aria-valuemax="PERCENT"
        aria-label="Saldo restante"
      >
        <div class="h-full bg-white rounded-full transition-all" :style="{ width: `${progress}%` }" />
      </div>

      <p v-if="isEmpty" class="mt-3 text-white/80 text-xs">
        Sin saldo por ahora. Pide una recarga en {{ wallet.businessName }} y sigue usándola.
      </p>
      <p v-else class="mt-2 text-white/50 text-xs">Valor de la tarjeta: {{ money(data.initialBalance) }}</p>
    </div>

    <!-- Footer -->
    <div class="px-5 pb-5 flex items-end justify-between gap-4">
      <div>
        <p class="text-white/60 text-xs uppercase tracking-wide">Titular</p>
        <p class="text-white font-semibold text-sm">{{ pass.firstName }} {{ pass.lastName }}</p>
      </div>
      <div v-if="expiresOn" class="text-right">
        <p class="text-white/60 text-xs uppercase tracking-wide">{{ isExpired ? 'Venció' : 'Vigente hasta' }}</p>
        <p class="text-white font-semibold text-sm">{{ expiresOn }}</p>
      </div>
    </div>
  </div>
</template>
