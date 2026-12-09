<script setup lang="ts">
import type { SmsPack } from '@/app/stores/billing/BillingStore'
import { formatPrice } from '@/app/components/Billing/billingFormat'

/** Paquetes de créditos SMS, con el precio por mensaje para comparar fácil. */
const props = defineProps<{ packs: readonly SmsPack[]; busyId: string | null }>()
const emit = defineEmits<{ buy: [pack: SmsPack] }>()

/** El paquete del medio se marca como el más elegido. */
function isPopular(index: number): boolean {
  return props.packs.length > 2 && index === Math.floor(props.packs.length / 2)
}
</script>

<template>
  <section id="sms-credits" class="sp" aria-labelledby="sp-title">
    <header class="sp-header">
      <h3 id="sp-title" class="sp-title">Créditos SMS</h3>
      <p class="sp-sub">Pago único · No caducan · Se suman al saldo de este negocio</p>
    </header>

    <div v-if="packs.length" class="sp-grid">
      <article v-for="(pack, index) in packs" :key="pack.id" class="sp-card" :class="{ 'sp-card--popular': isPopular(index) }">
        <span v-if="isPopular(index)" class="sp-ribbon">Más elegido</span>
        <p class="sp-name">{{ pack.name }}</p>
        <p class="sp-credits"><strong>{{ pack.credits.toLocaleString('es-MX') }}</strong> SMS</p>
        <p class="sp-price">{{ formatPrice(pack.price, pack.currency) }} <span>· {{ formatPrice(pack.price / pack.credits, pack.currency) }} c/u</span></p>
        <button type="button" class="sp-cta" :disabled="busyId !== null" @click="emit('buy', pack)">
          {{ busyId === pack.id ? 'Redirigiendo…' : 'Comprar' }}
        </button>
      </article>
    </div>
    <p v-else class="sp-empty">No hay paquetes disponibles en este momento.</p>
  </section>
</template>

<style scoped>
.sp { display: flex; flex-direction: column; gap: 14px; }
.sp-header { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.sp-title { margin: 0; font-size: 11px; font-weight: 700; letter-spacing: 0.07em; text-transform: uppercase; color: var(--text-muted); }
.sp-sub { margin: 0; font-size: 12px; color: var(--text-faint); }
.sp-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px; }
.sp-card {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 18px;
  border-radius: 14px;
  border: 1px solid var(--border);
  background: var(--bg-surface);
}
.sp-card--popular { border: 2px solid var(--amber); }
.sp-ribbon {
  position: absolute;
  top: -10px;
  right: 14px;
  padding: 2px 9px;
  border-radius: 999px;
  background: var(--amber);
  color: var(--primary);
  font-size: 10.5px;
  font-weight: 800;
}
.sp-name { margin: 0; font-size: 12px; font-weight: 700; color: var(--text-muted); }
.sp-credits { margin: 0; font-size: 13px; color: var(--text-muted); }
.sp-credits strong { font-size: 26px; font-weight: 800; letter-spacing: -0.02em; color: var(--text-ink); }
.sp-price { margin: 0 0 10px; font-size: 14px; font-weight: 700; color: var(--text-ink); }
.sp-price span { font-size: 12px; font-weight: 500; color: var(--text-muted); }
.sp-cta {
  margin-top: auto;
  padding: 10px 14px;
  border-radius: 9px;
  border: 1.5px solid var(--border);
  background: var(--bg-surface);
  font: inherit;
  font-size: 13px;
  font-weight: 700;
  color: var(--text-ink);
  cursor: pointer;
  transition: background 0.15s, border-color 0.15s;
}
.sp-card--popular .sp-cta { border-color: var(--amber); background: var(--amber); color: var(--primary); }
.sp-cta:not(:disabled):hover { border-color: var(--primary-mid); }
.sp-cta:disabled { opacity: 0.6; cursor: not-allowed; }
.sp-empty { margin: 0; padding: 28px; border-radius: 14px; border: 1px dashed var(--border); text-align: center; font-size: 13px; color: var(--text-muted); }
</style>
