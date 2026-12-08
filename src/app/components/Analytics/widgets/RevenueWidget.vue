<script setup lang="ts">
import { computed } from 'vue'
import DeltaBadge from '@/app/components/Analytics/DeltaBadge.vue'
import { formatMoney, formatNumber } from '@/application/analytics/analyticsFormat'
import type { RevenueSection, RevenueTotals } from '@/domain/analytics/entities/AnalyticsSections'

/**
 * Ganancias del periodo: lo registrado (montos al escanear, cashback, gift cards), lo
 * estimado con el ticket promedio y lo que cuesta el programa. Sin configuración no se
 * inventan cifras: se invita a configurarlas por wallet.
 */
const props = defineProps<{ data: RevenueSection }>()

const PERCENT = 100
const money = (value: number) => formatMoney(value, props.data.currency)
/** Lo que regresa por cada unidad invertida en premios: ROI 300% → 4. */
const returnPerUnit = computed(() => c.value.roiPercent === null ? null : (c.value.roiPercent + PERCENT) / PERCENT)
const c = computed(() => props.data.current)
const hasEstimates = computed(() => props.data.setup.walletsWithEstimate > 0)
const hasCosts = computed(() => props.data.setup.walletsWithRewardCost > 0 || c.value.cashbackRedeemed > 0)
const needsSetup = computed(() =>
  props.data.setup.walletsWithEstimate === 0 && props.data.setup.walletsAskingAmount === 0 && c.value.totalRevenue === 0)

/** Dinero real registrado: compras con monto más saldo vendido en gift cards. */
const recordedWithGiftcards = (t: Pick<RevenueTotals, 'recordedSales' | 'giftcardsSold'>) => t.recordedSales + t.giftcardsSold
const recordedHint = computed(() => {
  const purchases = `${formatNumber(c.value.recordedVisits)} ${c.value.recordedVisits === 1 ? 'compra' : 'compras'} con monto`
  return c.value.giftcardsSold > 0 ? `${purchases} + ${money(c.value.giftcardsSold)} en gift cards` : purchases
})

const tiles = computed(() => [
  {
    id: 'total',
    label: 'Ingresos del programa',
    value: money(c.value.totalRevenue),
    hint: hasEstimates.value ? 'Registrados + estimados' : 'Registrados',
    current: c.value.totalRevenue,
    previous: props.data.previous.totalRevenue,
    emphasis: true,
  },
  {
    id: 'recorded',
    label: 'Ventas registradas',
    value: money(recordedWithGiftcards(c.value)),
    hint: recordedHint.value,
    current: recordedWithGiftcards(c.value),
    previous: recordedWithGiftcards(props.data.previous),
    emphasis: false,
  },
  {
    id: 'ticket',
    label: 'Ticket promedio real',
    value: c.value.averageTicket === null ? '—' : money(c.value.averageTicket),
    hint: 'Según los montos registrados',
    current: null,
    previous: null,
    emphasis: false,
  },
  {
    id: 'estimated',
    label: 'Ingresos estimados',
    value: c.value.estimatedSales === null ? '—' : money(c.value.estimatedSales),
    hint: hasEstimates.value ? `${formatNumber(c.value.unrecordedVisits)} visitas sin monto × ticket promedio` : 'Configura el ticket promedio',
    current: null,
    previous: null,
    emphasis: false,
  },
])
</script>

<template>
  <div class="rw">
    <div v-if="needsSetup" class="rw-setup">
      <p class="rw-setup-title">Configura tus ganancias</p>
      <p>
        En <strong>Wallets → Editar → Escaneo y ganancias</strong> puedes pedir el monto de la compra al escanear
        y definir tu ticket promedio y el costo de cada premio. Todo es opcional y por wallet.
      </p>
      <RouterLink :to="{ name: 'Wallets' }" class="rw-link">Ir a mis wallets →</RouterLink>
    </div>

    <template v-else>
      <p v-if="data.mixedCurrencies" class="rw-warn">Tus wallets usan distintas monedas; los totales las suman sin convertir.</p>

      <div class="rw-tiles">
        <div v-for="tile in tiles" :key="tile.id" class="rw-tile" :class="{ 'rw-tile--hl': tile.emphasis }">
          <div class="rw-tile-top">
            <span class="rw-tile-label">{{ tile.label }}</span>
            <DeltaBadge v-if="tile.current !== null && tile.previous !== null" :current="tile.current" :previous="tile.previous" />
          </div>
          <span class="rw-tile-value">{{ tile.value }}</span>
          <span class="rw-tile-hint">{{ tile.hint }}</span>
        </div>
      </div>

      <div class="rw-lines">
        <div v-if="hasCosts" class="rw-line">
          <span>Costo del programa</span>
          <strong>{{ money(c.programCost) }}</strong>
          <span class="rw-muted">
            {{ formatNumber(c.rewards) }} premios<template v-if="c.cashbackRedeemed"> + {{ money(c.cashbackRedeemed) }} de cashback canjeado</template>
          </span>
        </div>
        <div v-if="c.roiPercent !== null" class="rw-line">
          <span>Retorno del programa</span>
          <strong :class="c.roiPercent >= 0 ? 'rw-pos' : 'rw-neg'">{{ formatNumber(c.roiPercent) }}%</strong>
          <span v-if="returnPerUnit !== null" class="rw-muted">Por cada {{ money(1) }} invertido en premios regresan {{ money(returnPerUnit) }}</span>
        </div>
        <div v-if="c.giftcardsSold || c.giftcardsUsed" class="rw-line">
          <span>Gift cards</span>
          <strong>{{ money(c.giftcardsSold) }}</strong>
          <span class="rw-muted">vendidas · {{ money(c.giftcardsUsed) }} consumidas</span>
        </div>
        <div v-if="c.cashbackGiven" class="rw-line">
          <span>Cashback otorgado</span>
          <strong>{{ money(c.cashbackGiven) }}</strong>
          <span class="rw-muted">acumulado por tus clientes</span>
        </div>
      </div>

      <div v-if="data.byWallet.length > 1" class="rw-table-wrap">
        <table class="rw-table">
          <thead>
            <tr><th>Wallet</th><th>Registrado</th><th>Estimado</th><th>Total</th></tr>
          </thead>
          <tbody>
            <tr v-for="w in data.byWallet" :key="w.walletId">
              <td>
                {{ w.walletName }}
                <span v-if="w.deleted" class="rw-tag" title="Se muestran sus ingresos de este periodo">Eliminada</span>
              </td>
              <td>{{ formatMoney(w.recordedSales + w.giftcardsSold, w.currency) }}</td>
              <td>{{ w.estimatedSales === null ? '—' : formatMoney(w.estimatedSales, w.currency) }}</td>
              <td><strong>{{ formatMoney(w.totalRevenue, w.currency) }}</strong></td>
            </tr>
          </tbody>
        </table>
      </div>

      <p class="rw-note">
        Los estimados usan el ticket promedio de cada wallet solo en visitas sin monto registrado, así nada se cuenta dos veces.
      </p>
    </template>
  </div>
</template>

<style scoped>
.rw { display: flex; flex-direction: column; gap: 16px; }
.rw-setup { padding: 18px; border-radius: 14px; background: var(--bg-page); border: 1px dashed var(--border); font-size: 13.5px; color: var(--text-medium); line-height: 1.5; }
.rw-setup p { margin: 0 0 8px; }
.rw-setup-title { font-size: 15px; font-weight: 700; color: var(--text-ink); }
.rw-link { font-weight: 700; color: var(--primary-text); text-decoration: none; }
.rw-warn { margin: 0; padding: 8px 12px; border-radius: 10px; background: var(--amber-bg); font-size: 12.5px; color: var(--text-medium); }
.rw-tiles { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; }
.rw-tile { display: flex; flex-direction: column; gap: 4px; padding: 14px 16px; border-radius: 14px; border: 1px solid var(--border); background: var(--bg-page); min-width: 0; }
.rw-tile--hl { background: var(--primary); border-color: var(--primary); }
.rw-tile--hl .rw-tile-label, .rw-tile--hl .rw-tile-hint { color: rgba(255, 255, 255, 0.8); }
.rw-tile--hl .rw-tile-value { color: #fff; }
.rw-tile-top { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.rw-tile-label { font-size: 12px; font-weight: 600; color: var(--text-muted); }
.rw-tile-value { font-size: 24px; font-weight: 800; letter-spacing: -0.02em; color: var(--text-ink); font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
.rw-tile-hint { font-size: 11.5px; color: var(--text-faint); }
.rw-lines { display: flex; flex-direction: column; gap: 8px; }
.rw-line { display: grid; grid-template-columns: 170px auto 1fr; gap: 12px; align-items: baseline; font-size: 13.5px; color: var(--text-medium); }
.rw-line strong { color: var(--text-ink); font-variant-numeric: tabular-nums; }
.rw-muted { font-size: 12.5px; color: var(--text-faint); }
.rw-tag {
  margin-left: 6px;
  padding: 1px 7px;
  border-radius: 999px;
  background: var(--bg-subtle);
  font-size: 11px;
  font-weight: 600;
  color: var(--text-muted);
  vertical-align: 1px;
}
.rw-pos { color: var(--success) !important; }
.rw-neg { color: var(--danger) !important; }
.rw-table-wrap { overflow-x: auto; }
.rw-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.rw-table th { text-align: left; padding: 8px 10px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: var(--text-muted); border-bottom: 1px solid var(--border); }
.rw-table td { padding: 10px; border-bottom: 1px solid var(--bg-subtle); color: var(--text-medium); font-variant-numeric: tabular-nums; }
.rw-note { margin: 0; font-size: 11.5px; color: var(--text-faint); }
@media (max-width: 600px) { .rw-line { grid-template-columns: 1fr auto; } .rw-muted { grid-column: 1 / -1; } }
</style>
