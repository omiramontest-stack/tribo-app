<script setup lang="ts">
/**
 * Términos y condiciones del pase para el cliente: plegados por defecto para no tapar
 * el QR, siempre disponibles (la API manda los del negocio o los estándar del tipo).
 */
defineProps<{ terms: string }>()
</script>

<template>
  <details class="w-full max-w-sm bg-neutral-800/60 rounded-2xl px-5 py-4 group">
    <summary class="flex items-center justify-between cursor-pointer list-none text-xs font-semibold text-neutral-400 uppercase tracking-wider">
      Términos y condiciones
      <svg class="w-4 h-4 transition-transform group-open:rotate-180" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <path d="M6 9l6 6 6-6" />
      </svg>
    </summary>
    <p class="mt-3 text-sm text-white/75 leading-relaxed whitespace-pre-line">{{ terms }}</p>
  </details>
</template>
