<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { formatMoney } from '@/application/analytics/analyticsFormat'
import type { GiftcardRules } from '@/domain/wallet/entities/WalletRules'
import {
  expiryAfterReload,
  giftcardAmountIssue,
  giftcardBalanceAfter,
  giftcardAmountShortcuts,
  giftcardShortfall,
  parseMoneyInput,
  type GiftcardAction,
} from '@/domain/pass/giftcard'

/**
 * Monto a recargar o canjear en una gift card, con el saldo a la vista: atajos de
 * recarga, "todo el saldo" al canjear, el saldo con el que quedará y, si la compra
 * supera el saldo, cuánto cobrar por otro medio. Enter confirma.
 */
const amount = defineModel<number | null>({ required: true })
const props = defineProps<{
  action: GiftcardAction
  currency: string
  balance: number
  /** Reglas de la wallet: dan los atajos de recarga. */
  rules: Pick<GiftcardRules, 'initialBalance' | 'presetAmounts'>
  /** Vencimiento actual del pase y días de vigencia de la wallet (la recarga la renueva). */
  expiresAt: string | null
  validityDays: number | null
}>()
const emit = defineEmits<{ submit: [] }>()

const text = ref('')
const input = ref<HTMLInputElement | null>(null)
watch(text, value => { amount.value = parseMoneyInput(value) })
onMounted(() => input.value?.focus())

const isReload = computed(() => props.action === 'add_giftcard')
const issue = computed(() => giftcardAmountIssue(props.action, amount.value, props.balance))
/** "Monto inválido" solo tras escribir algo: un campo vacío no es un error todavía. */
const showInvalid = computed(() => issue.value === 'invalid' && text.value.trim() !== '')
const after = computed(() =>
  amount.value !== null && !issue.value ? giftcardBalanceAfter(props.action, props.balance, amount.value) : null)
const shortfall = computed(() =>
  issue.value === 'insufficient_balance' && amount.value !== null ? giftcardShortfall(props.balance, amount.value) : 0)
const shortcuts = computed(() => (isReload.value ? giftcardAmountShortcuts(props.rules) : []))
const renewedExpiry = computed(() => (isReload.value ? expiryAfterReload(props.expiresAt, props.validityDays) : null))

const money = (value: number) => formatMoney(value, props.currency)
const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' })

function pick(value: number) {
  text.value = String(value)
  input.value?.focus()
}
</script>

<template>
  <section class="gap" :aria-label="isReload ? 'Monto a recargar' : 'Monto a canjear'">
    <p class="gap-balance">
      <span>Saldo actual</span>
      <strong>{{ money(balance) }}</strong>
    </p>

    <label class="gap-field">
      <span class="gap-label">{{ isReload ? 'Monto a recargar' : 'Monto de la compra' }}</span>
      <span class="gap-input-wrap" :class="{ 'gap-input-wrap--error': showInvalid || issue === 'too_large' }">
        <input
          ref="input"
          v-model="text"
          class="gap-input"
          type="text"
          inputmode="decimal"
          autocomplete="off"
          placeholder="0.00"
          :aria-invalid="showInvalid || issue === 'too_large'"
          aria-describedby="gap-feedback"
          @keydown.enter.prevent="emit('submit')"
        />
        <span class="gap-currency">{{ currency }}</span>
      </span>
    </label>

    <div v-if="shortcuts.length" class="gap-chips">
      <button
        v-for="value in shortcuts"
        :key="value"
        type="button"
        class="gap-chip"
        :class="{ 'gap-chip--on': amount === value }"
        :aria-pressed="amount === value"
        @click="pick(value)"
      >+{{ money(value) }}</button>
    </div>
    <div v-else-if="balance > 0" class="gap-chips">
      <button
        type="button"
        class="gap-chip"
        :class="{ 'gap-chip--on': amount === balance }"
        :aria-pressed="amount === balance"
        @click="pick(balance)"
      >Todo el saldo · {{ money(balance) }}</button>
    </div>

    <div id="gap-feedback" aria-live="polite">
      <p v-if="after !== null" class="gap-after">
        Quedará con <strong>{{ money(after) }}</strong>
      </p>
      <div v-else-if="issue === 'insufficient_balance'" class="gap-warn">
        <p>La compra supera el saldo por <strong>{{ money(shortfall) }}</strong>.</p>
        <button type="button" class="gap-link" @click="pick(balance)">
          Usar todo el saldo ({{ money(balance) }})
        </button>
        <span> y cobrar la diferencia por otro medio.</span>
      </div>
      <p v-else-if="issue === 'too_large'" class="gap-error">El monto es demasiado alto.</p>
      <p v-else-if="showInvalid" class="gap-error">Escribe un monto mayor a cero.</p>
    </div>

    <p v-if="renewedExpiry" class="gap-hint">
      La recarga renueva la vigencia hasta el <strong>{{ fmtDate(renewedExpiry) }}</strong>.
    </p>
  </section>
</template>

<style scoped>
.gap { display: flex; flex-direction: column; gap: 12px; }

.gap-balance {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  margin: 0;
  padding: 10px 14px;
  border-radius: 12px;
  background: var(--bg-page);
  font-size: 12px;
  color: var(--text-muted);
}
.gap-balance strong { font-size: 16px; color: var(--text-ink); }

.gap-field { display: flex; flex-direction: column; gap: 6px; }
.gap-label {
  font-size: 11px;
  font-weight: 700;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.06em;
}
.gap-input-wrap {
  display: flex;
  align-items: center;
  border-radius: 12px;
  border: 1.5px solid var(--border);
  background: var(--bg-surface);
  transition: border-color 0.2s, box-shadow 0.2s;
}
.gap-input-wrap:focus-within { border-color: var(--amber); box-shadow: 0 0 0 3px var(--amber-bg); }
.gap-input-wrap--error,
.gap-input-wrap--error:focus-within { border-color: var(--danger); box-shadow: 0 0 0 3px var(--danger-bg); }
.gap-input {
  flex: 1;
  min-width: 0;
  padding: 12px 14px;
  border: none;
  background: transparent;
  outline: none;
  font: inherit;
  font-size: 22px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--text-ink);
}
.gap-input::placeholder { color: var(--text-faint); }
.gap-currency { padding-right: 14px; font-size: 13px; font-weight: 700; color: var(--text-muted); }

.gap-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.gap-chip {
  height: 34px;
  padding: 0 12px;
  border-radius: 999px;
  border: 1.5px solid var(--border);
  background: var(--bg-surface);
  font: inherit;
  font-size: 13px;
  font-weight: 700;
  color: var(--text-medium);
  cursor: pointer;
  transition: background 0.15s, border-color 0.15s, color 0.15s;
}
.gap-chip:hover { border-color: var(--primary); }
.gap-chip--on { border-color: var(--primary); background: var(--primary); color: #fff; }

.gap-after { margin: 0; font-size: 13px; color: var(--text-medium); }
.gap-after strong { color: var(--text-ink); }
.gap-warn {
  padding: 10px 12px;
  border-radius: 10px;
  background: var(--amber-bg);
  font-size: 12.5px;
  line-height: 1.5;
  color: var(--text-medium);
}
.gap-warn p { margin: 0 0 2px; }
.gap-link {
  padding: 0;
  border: none;
  background: none;
  font: inherit;
  font-weight: 700;
  color: var(--primary);
  text-decoration: underline;
  cursor: pointer;
}
.gap-error { margin: 0; font-size: 12px; color: var(--danger); }
.gap-hint { margin: 0; font-size: 12px; color: var(--text-muted); line-height: 1.45; }
.gap-hint strong { color: var(--text-medium); }
</style>
