<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { formatMoney } from '@/application/analytics/analyticsFormat'
import type { GiftcardRules } from '@/domain/wallet/entities/WalletRules'
import { giftcardAmountIssue, giftcardAmountShortcuts, parseMoneyInput } from '@/domain/pass/giftcard'

/**
 * Carga inicial de una gift card al emitirla: el negocio elige el monto de cada tarjeta
 * (atajos con los montos rápidos de la wallet) y parte de la carga sugerida si la hay.
 */
const amount = defineModel<number | null>({ required: true })
const props = defineProps<{ rules: GiftcardRules }>()
defineEmits<{ submit: [] }>()

const text = ref(props.rules.initialBalance !== null ? String(props.rules.initialBalance) : '')
watch(text, value => { amount.value = parseMoneyInput(value) }, { immediate: true })

const shortcuts = computed(() => giftcardAmountShortcuts(props.rules))
const issue = computed(() => giftcardAmountIssue('add_giftcard', amount.value, 0))
/** "Monto inválido" solo tras escribir algo: un campo vacío no es un error todavía. */
const showInvalid = computed(() => issue.value === 'invalid' && text.value.trim() !== '')

const money = (value: number) => formatMoney(value, props.rules.currency)

function pick(value: number) {
  text.value = String(value)
}
</script>

<template>
  <section class="gia" aria-label="Saldo inicial de la gift card">
    <label class="gia-field">
      <span class="gia-label">Saldo inicial</span>
      <span class="gia-input-wrap" :class="{ 'gia-input-wrap--error': showInvalid || issue === 'too_large' }">
        <input
          v-model="text"
          class="gia-input"
          type="text"
          inputmode="decimal"
          autocomplete="off"
          placeholder="0.00"
          :aria-invalid="showInvalid || issue === 'too_large'"
          aria-describedby="gia-feedback"
          @keydown.enter.prevent="$emit('submit')"
        />
        <span class="gia-currency">{{ rules.currency }}</span>
      </span>
    </label>

    <div v-if="shortcuts.length" class="gia-chips">
      <button
        v-for="value in shortcuts"
        :key="value"
        type="button"
        class="gia-chip"
        :class="{ 'gia-chip--on': amount === value }"
        :aria-pressed="amount === value"
        @click="pick(value)"
      >{{ money(value) }}</button>
    </div>

    <p id="gia-feedback" aria-live="polite" class="gia-feedback">
      <span v-if="issue === 'too_large'" class="gia-error">El monto es demasiado alto.</span>
      <span v-else-if="showInvalid" class="gia-error">Escribe un monto mayor a cero.</span>
      <span v-else class="gia-hint">Se registra como venta de gift card.</span>
    </p>
  </section>
</template>

<style scoped>
.gia { display: flex; flex-direction: column; gap: 8px; }
.gia-field { display: flex; flex-direction: column; gap: 6px; }
.gia-label {
  font-size: 11px;
  font-weight: 700;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.06em;
}
.gia-input-wrap {
  display: flex;
  align-items: center;
  border-radius: 8px;
  border: 1.5px solid var(--border);
  background: var(--bg-field);
  transition: border-color 0.15s, box-shadow 0.15s;
}
.gia-input-wrap:focus-within { border-color: var(--amber); box-shadow: 0 0 0 3px var(--amber-bg); }
.gia-input-wrap--error,
.gia-input-wrap--error:focus-within { border-color: var(--danger); box-shadow: 0 0 0 3px var(--danger-bg); }
.gia-input {
  flex: 1;
  min-width: 0;
  padding: 10px 12px;
  border: none;
  background: transparent;
  outline: none;
  font: inherit;
  font-size: 18px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--text-ink);
}
.gia-input::placeholder { color: var(--text-faint); }
.gia-currency { padding-right: 12px; font-size: 12px; font-weight: 700; color: var(--text-muted); }

.gia-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.gia-chip {
  height: 30px;
  padding: 0 12px;
  border-radius: 999px;
  border: 1.5px solid var(--border);
  background: var(--bg-surface);
  font: inherit;
  font-size: 12.5px;
  font-weight: 700;
  color: var(--text-medium);
  cursor: pointer;
  transition: background 0.15s, border-color 0.15s, color 0.15s;
}
.gia-chip:hover { border-color: var(--primary); }
.gia-chip--on { border-color: var(--primary); background: var(--primary); color: #fff; }

.gia-feedback { margin: 0; font-size: 12px; }
.gia-error { color: var(--danger); }
.gia-hint { color: var(--text-muted); }
</style>
