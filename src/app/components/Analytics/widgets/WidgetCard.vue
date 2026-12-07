<script setup lang="ts">
/** Contenedor común de las secciones del tablero. */
withDefaults(defineProps<{
  title: string
  subtitle?: string
  icon: string
  loading?: boolean
  /** Mensaje cuando la sección no tiene datos en el periodo. */
  emptyMessage?: string | null
  /** Muestra el asa para reordenar arrastrando (o con flechas del teclado). */
  draggable?: boolean
  /** id del asa, para devolverle el foco después de moverla con el teclado. */
  handleId?: string
  /** Las secciones clásicas se pueden mover pero no quitar. */
  removable?: boolean
}>(), { removable: true })
const emit = defineEmits<{
  remove: []
  dragStart: [event: PointerEvent]
  dragKey: [event: KeyboardEvent]
}>()

const SKELETON_LINES = 3
</script>

<template>
  <section class="wc">
    <header class="wc-head">
      <button
        v-if="draggable"
        :id="handleId"
        type="button"
        class="wc-handle"
        :title="`Arrastra para mover ${title}`"
        :aria-label="`Mover ${title}. Usa las flechas para cambiar su posición.`"
        @pointerdown="emit('dragStart', $event)"
        @keydown="emit('dragKey', $event)"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/>
          <circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/>
          <circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/>
        </svg>
      </button>
      <span class="wc-icon" aria-hidden="true">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" v-html="icon" />
      </span>
      <div class="wc-titles">
        <h3 class="wc-title">{{ title }}</h3>
        <p v-if="subtitle" class="wc-sub">{{ subtitle }}</p>
      </div>
      <slot name="actions" />
      <button v-if="removable" type="button" class="wc-remove" :title="`Quitar ${title}`" :aria-label="`Quitar ${title}`" @click="emit('remove')">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>
      </button>
    </header>

    <div v-if="loading" class="wc-skeleton" aria-busy="true">
      <div v-for="i in SKELETON_LINES" :key="i" class="wc-skeleton-line" />
    </div>
    <p v-else-if="emptyMessage" class="wc-empty">{{ emptyMessage }}</p>
    <slot v-else />
  </section>
</template>

<style scoped>
.wc {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 20px;
  border-radius: 16px;
  border: 1px solid var(--border);
  background: var(--bg-surface);
  min-width: 0;
}
.wc-head { display: flex; align-items: flex-start; gap: 12px; }
.wc-handle {
  width: 24px;
  height: 34px;
  margin-left: -8px;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: var(--text-faint);
  display: grid;
  place-items: center;
  cursor: grab;
  flex-shrink: 0;
  /* Sin esto, en pantallas táctiles el gesto haría scroll en vez de arrastrar. */
  touch-action: none;
}
.wc-handle:hover, .wc-handle:focus-visible { color: var(--text-ink); background: var(--bg-page); outline: none; }
.wc-handle:active { cursor: grabbing; }
.wc-icon {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  display: grid;
  place-items: center;
  background: var(--primary-light);
  color: var(--primary-text);
  flex-shrink: 0;
}
.wc-titles { flex: 1; min-width: 0; }
.wc-title { margin: 0; font-size: 15px; font-weight: 700; color: var(--text-ink); }
.wc-sub { margin: 2px 0 0; font-size: 12.5px; color: var(--text-muted); }
.wc-remove {
  width: 30px;
  height: 30px;
  border-radius: 8px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--text-faint);
  display: grid;
  place-items: center;
  cursor: pointer;
}
.wc-remove:hover { border-color: var(--border); color: var(--text-ink); }
.wc-empty { margin: 0; padding: 24px 8px; text-align: center; font-size: 13px; color: var(--text-muted); }
.wc-skeleton { display: flex; flex-direction: column; gap: 10px; }
.wc-skeleton-line {
  height: 18px;
  border-radius: 8px;
  background: linear-gradient(90deg, var(--bg-page) 0%, var(--bg-subtle) 50%, var(--bg-page) 100%);
  background-size: 200% 100%;
  animation: wc-shimmer 1.2s linear infinite;
}
.wc-skeleton-line:last-child { width: 60%; }
@keyframes wc-shimmer { to { background-position: -200% 0; } }
@media (prefers-reduced-motion: reduce) { .wc-skeleton-line { animation: none; } }
</style>
