<script setup lang="ts">
/** Dudas frecuentes de facturación, respondidas junto a donde surgen. */
const FAQ: readonly { question: string; answer: string }[] = [
  {
    question: '¿Cómo funcionan las wallets con varios negocios?',
    answer: 'El cupo de wallets de tu plan se comparte entre todos tus negocios. Por ejemplo, con 10 wallets puedes tener 4 en un negocio y 6 en otro; al llegar a 10 entre todos ya no se pueden crear más. Archivar un negocio libera sus wallets.',
  },
  {
    question: '¿Qué pasa si bajo de plan?',
    answer: 'No se borra nada: tus wallets, pases y negocios siguen funcionando. Si tienes más de lo que incluye el nuevo plan, solo no podrás crear o agregar más hasta liberar espacio o volver a subir.',
  },
  {
    question: '¿Cuándo se cobra un cambio de plan?',
    answer: 'El cambio se ajusta de forma proporcional al periodo en curso. Verás el detalle en tu siguiente factura, en "Facturas y método de pago".',
  },
  {
    question: '¿Puedo cancelar cuando quiera?',
    answer: 'Sí. Desde "Facturas y método de pago" administras o cancelas tu suscripción, sin llamadas ni trámites.',
  },
]
</script>

<template>
  <section class="bf" aria-labelledby="bf-title">
    <h3 id="bf-title" class="bf-title">Preguntas frecuentes</h3>
    <details v-for="item in FAQ" :key="item.question" class="bf-item">
      <summary class="bf-q">
        {{ item.question }}
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
      </summary>
      <p class="bf-a">{{ item.answer }}</p>
    </details>
  </section>
</template>

<style scoped>
.bf { display: flex; flex-direction: column; gap: 8px; }
.bf-title { margin: 0 0 4px; font-size: 11px; font-weight: 700; letter-spacing: 0.07em; text-transform: uppercase; color: var(--text-muted); }
.bf-item { border-radius: 12px; border: 1px solid var(--border); background: var(--bg-surface); padding: 0 16px; }
.bf-q {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 0;
  list-style: none;
  cursor: pointer;
  font-size: 13.5px;
  font-weight: 600;
  color: var(--text-ink);
}
.bf-q::-webkit-details-marker { display: none; }
.bf-q svg { flex-shrink: 0; color: var(--text-muted); transition: transform 0.2s; }
.bf-item[open] .bf-q svg { transform: rotate(180deg); }
.bf-a { margin: 0 0 14px; font-size: 13px; line-height: 1.6; color: var(--text-medium); }
@media (prefers-reduced-motion: reduce) { .bf-q svg { transition: none; } }
</style>
