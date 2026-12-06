<script setup lang="ts">
import { ACTIVITY_FILTER_GROUPS, type ActivityFilterGroupId } from '@/app/config/activityKinds'
import type { ActivityFilterState } from '@/app/composables/useActivityFeed'

/** Filtros del historial: búsqueda por cliente, wallet y tipo de evento (multi-selección). */
const filters = defineModel<ActivityFilterState>('filters', { required: true })
defineProps<{
  wallets: readonly { id: string; businessName: string }[]
  hasActiveFilters: boolean
}>()
const emit = defineEmits<{ reset: [] }>()

function toggleGroup(id: ActivityFilterGroupId) {
  const groups = filters.value.groups
  filters.value.groups = groups.includes(id) ? groups.filter(g => g !== id) : [...groups, id]
}
</script>

<template>
  <div class="afb">
    <div class="afb-row">
      <label class="afb-search">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
          <circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>
        </svg>
        <span class="sr-only">Buscar cliente</span>
        <input
          v-model="filters.search"
          type="search"
          placeholder="Buscar cliente…"
          autocomplete="off"
          spellcheck="false"
        />
      </label>
      <select v-if="wallets.length > 1" v-model="filters.walletId" class="afb-select" aria-label="Filtrar por wallet">
        <option value="">Todas las wallets</option>
        <option v-for="w in wallets" :key="w.id" :value="w.id">{{ w.businessName }}</option>
      </select>
    </div>

    <div class="afb-chips" role="group" aria-label="Tipo de evento">
      <button
        v-for="group in ACTIVITY_FILTER_GROUPS"
        :key="group.id"
        type="button"
        class="afb-chip"
        :class="{ 'afb-chip--on': filters.groups.includes(group.id) }"
        :aria-pressed="filters.groups.includes(group.id)"
        @click="toggleGroup(group.id)"
      >{{ group.label }}</button>
      <button v-if="hasActiveFilters" type="button" class="afb-clear" @click="emit('reset')">Limpiar</button>
    </div>
  </div>
</template>

<style scoped>
.afb { display: flex; flex-direction: column; gap: 10px; }
.afb-row { display: flex; gap: 8px; flex-wrap: wrap; }
.afb-search {
  flex: 1;
  min-width: 160px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 10px;
  height: 36px;
  border: 1px solid var(--border);
  border-radius: 9px;
  background: var(--bg-surface);
  color: var(--text-faint);
}
.afb-search:focus-within { border-color: var(--primary-mid); }
.afb-search input { flex: 1; border: none; outline: none; background: transparent; font: inherit; font-size: 13px; color: var(--text-ink); min-width: 0; }
.afb-select {
  height: 36px;
  padding: 0 10px;
  border: 1px solid var(--border);
  border-radius: 9px;
  background: var(--bg-surface);
  color: var(--text-ink);
  font: inherit;
  font-size: 13px;
  max-width: 100%;
}
.afb-chips { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; }
.afb-chip {
  padding: 5px 11px;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: var(--bg-surface);
  color: var(--text-medium);
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}
.afb-chip--on { background: var(--primary); border-color: var(--primary); color: #fff; }
.afb-clear { border: none; background: none; padding: 5px 6px; font: inherit; font-size: 12px; font-weight: 600; color: var(--text-muted); cursor: pointer; text-decoration: underline; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
</style>
