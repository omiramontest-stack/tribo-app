<script setup lang="ts">
import { computed } from 'vue'
import type { WalletType } from '@/domain/wallet/entities/Wallet'
import {
  MAX_MONEY_AMOUNT, MAX_STAMPS_PER_SCAN, MIN_STAMPS_PER_SCAN,
  type PurchaseAmountMode, type WalletSettings,
} from '@/domain/wallet/entities/WalletSettings'

/**
 * Configuración de escaneo y ganancias de una wallet. Cada opción viene apagada por
 * defecto: el negocio decide qué activar sin cambiar cómo funciona hoy su wallet.
 */
const settings = defineModel<WalletSettings>({ required: true })
const props = defineProps<{ walletType: WalletType }>()

/** Tipos donde cada escaneo es una visita con posible compra. */
const VISIT_TYPES: readonly WalletType[] = ['stamps', 'points', 'bundle', 'membership']
/** Tipos cuyas visitas sin monto se pueden estimar con el ticket promedio. */
const ESTIMABLE_TYPES: readonly WalletType[] = ['stamps', 'points', 'bundle']
/** Tipos con un premio que le cuesta al negocio. */
const REWARD_TYPES: readonly WalletType[] = ['stamps', 'points', 'coupon']
/** Tipos que ya registran dinero por sí mismos. */
const MONEY_TYPES: readonly WalletType[] = ['cashback', 'giftcard']
const CURRENCIES = ['MXN', 'USD', 'COP', 'ARS', 'CLP', 'PEN', 'EUR'] as const

const PURCHASE_OPTIONS: readonly { value: PurchaseAmountMode; label: string; hint: string }[] = [
  { value: 'off', label: 'No pedir', hint: 'Como hasta ahora.' },
  { value: 'optional', label: 'Opcional', hint: 'El escáner muestra el campo; se puede dejar vacío.' },
  { value: 'required', label: 'Obligatorio', hint: 'No se registra la visita sin el monto.' },
]

const showStamps = computed(() => props.walletType === 'stamps')
const showPurchase = computed(() => VISIT_TYPES.includes(props.walletType))
const showTicket = computed(() => ESTIMABLE_TYPES.includes(props.walletType))
const showRewardCost = computed(() => REWARD_TYPES.includes(props.walletType))
const isMoneyType = computed(() => MONEY_TYPES.includes(props.walletType))

function update(changes: Partial<WalletSettings>) {
  settings.value = { ...settings.value, ...changes }
}

function parseMoney(raw: string): number | null {
  const value = Number(raw)
  return raw.trim() && Number.isFinite(value) && value > 0 ? Math.min(value, MAX_MONEY_AMOUNT) : null
}

function parseStamps(raw: string): number {
  const value = Math.round(Number(raw))
  return Number.isFinite(value) ? Math.min(MAX_STAMPS_PER_SCAN, Math.max(MIN_STAMPS_PER_SCAN, value)) : MIN_STAMPS_PER_SCAN
}
</script>

<template>
  <div class="wsf">
    <!-- Escaneo -->
    <section v-if="showStamps || showPurchase" class="wsf-group">
      <h4 class="wsf-title">Al escanear</h4>

      <div v-if="showStamps" class="wsf-field">
        <div class="wsf-row">
          <label class="wsf-label" for="wsf-stamps">Sellos por escaneo</label>
          <div class="wsf-stepper">
            <button type="button" :disabled="settings.maxStampsPerScan <= MIN_STAMPS_PER_SCAN" aria-label="Menos" @click="update({ maxStampsPerScan: settings.maxStampsPerScan - 1 })">−</button>
            <input id="wsf-stamps" type="number" :min="MIN_STAMPS_PER_SCAN" :max="MAX_STAMPS_PER_SCAN" :value="settings.maxStampsPerScan" @change="update({ maxStampsPerScan: parseStamps(($event.target as HTMLInputElement).value) })" />
            <button type="button" :disabled="settings.maxStampsPerScan >= MAX_STAMPS_PER_SCAN" aria-label="Más" @click="update({ maxStampsPerScan: settings.maxStampsPerScan + 1 })">+</button>
          </div>
        </div>
        <p class="wsf-hint">
          {{ settings.maxStampsPerScan === 1
            ? 'Un sello por escaneo (como siempre).'
            : `El escáner deja elegir de 1 a ${settings.maxStampsPerScan} sellos en una sola escaneada.` }}
        </p>
      </div>

      <div v-if="showPurchase" class="wsf-field">
        <span class="wsf-label">Monto de la compra</span>
        <div class="wsf-segment" role="radiogroup" aria-label="Monto de la compra">
          <button
            v-for="option in PURCHASE_OPTIONS"
            :key="option.value"
            type="button"
            role="radio"
            :aria-checked="settings.purchaseAmount === option.value"
            class="wsf-seg"
            :class="{ 'wsf-seg--on': settings.purchaseAmount === option.value }"
            @click="update({ purchaseAmount: option.value })"
          >{{ option.label }}</button>
        </div>
        <p class="wsf-hint">
          {{ PURCHASE_OPTIONS.find(o => o.value === settings.purchaseAmount)?.hint }}
          Registrar el monto te da ventas reales por cliente en Analítica → Ganancias.
        </p>
      </div>
    </section>

    <!-- Ganancias -->
    <section class="wsf-group">
      <h4 class="wsf-title">Ganancias (Analítica)</h4>
      <p v-if="isMoneyType" class="wsf-hint">Esta wallet ya registra montos reales; no necesitas estimados.</p>

      <div class="wsf-grid">
        <label v-if="showTicket" class="wsf-field">
          <span class="wsf-label">Ticket promedio por visita</span>
          <input
            type="number"
            min="0"
            step="0.01"
            inputmode="decimal"
            placeholder="Ej. 80"
            :value="settings.averageTicket ?? ''"
            @change="update({ averageTicket: parseMoney(($event.target as HTMLInputElement).value) })"
          />
          <span class="wsf-hint">Estima ingresos de las visitas sin monto registrado.</span>
        </label>

        <label v-if="showRewardCost" class="wsf-field">
          <span class="wsf-label">Costo de cada premio</span>
          <input
            type="number"
            min="0"
            step="0.01"
            inputmode="decimal"
            placeholder="Ej. 40"
            :value="settings.rewardCost ?? ''"
            @change="update({ rewardCost: parseMoney(($event.target as HTMLInputElement).value) })"
          />
          <span class="wsf-hint">Lo que te cuesta entregarlo; calcula el retorno del programa.</span>
        </label>

        <label v-if="!isMoneyType" class="wsf-field">
          <span class="wsf-label">Moneda</span>
          <select :value="settings.currency" @change="update({ currency: ($event.target as HTMLSelectElement).value })">
            <option v-for="c in CURRENCIES" :key="c" :value="c">{{ c }}</option>
          </select>
        </label>
      </div>
    </section>
  </div>
</template>

<style scoped>
.wsf { display: flex; flex-direction: column; gap: 22px; }
.wsf-group { display: flex; flex-direction: column; gap: 14px; }
.wsf-title { margin: 0; font-size: 12px; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: var(--text-muted); }
.wsf-field { display: flex; flex-direction: column; gap: 6px; }
.wsf-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.wsf-label { font-size: 13px; font-weight: 600; color: var(--text-ink); }
.wsf-hint { margin: 0; font-size: 12px; color: var(--text-muted); line-height: 1.45; }
.wsf-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 14px; }
.wsf-field input, .wsf-field select {
  height: 38px;
  padding: 0 10px;
  border-radius: 9px;
  border: 1px solid var(--border);
  background: var(--bg-surface);
  color: var(--text-ink);
  font: inherit;
  font-size: 13px;
}
.wsf-field input:focus, .wsf-field select:focus { outline: none; border-color: var(--primary-mid); }
.wsf-stepper { display: inline-flex; align-items: center; border: 1px solid var(--border); border-radius: 10px; overflow: hidden; }
.wsf-stepper button { width: 34px; height: 34px; border: none; background: var(--bg-page); color: var(--text-ink); font-size: 16px; cursor: pointer; }
.wsf-stepper button:disabled { opacity: 0.4; cursor: not-allowed; }
.wsf-stepper input { width: 52px; height: 34px; border: none; border-radius: 0; text-align: center; font-weight: 700; }
.wsf-segment { display: inline-flex; padding: 3px; border-radius: 10px; background: var(--bg-page); border: 1px solid var(--border); align-self: flex-start; }
.wsf-seg { padding: 6px 12px; border: none; border-radius: 7px; background: transparent; color: var(--text-muted); font: inherit; font-size: 12.5px; font-weight: 600; cursor: pointer; }
.wsf-seg--on { background: var(--bg-surface); color: var(--text-ink); box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08); }
</style>
