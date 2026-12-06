<script setup lang="ts">
import { computed, onMounted, ref, toRef } from 'vue'
import { useRouter } from 'vue-router'
import ActivityRow from '@/app/components/Analytics/ActivityRow.vue'
import ActivityFilterBar from '@/app/components/Analytics/ActivityFilterBar.vue'
import { useActivityFeed } from '@/app/composables/useActivityFeed'
import { useInfiniteScroll } from '@/app/composables/useInfiniteScroll'
import { useToast } from '@/app/composables/useToast'
import { parseApiError } from '@/app/composables/useApiError'
import { useWalletStore } from '@/app/stores/wallet/WalletStore'
import { groupByDay } from '@/app/utils/activityDates'
import type { ActivityItem } from '@/domain/analytics/entities/ActivityItem'

/**
 * Historial completo de actividad (contenido del drawer): filtros, scroll infinito,
 * aviso de eventos nuevos y exportación CSV.
 */
const props = defineProps<{ active: boolean }>()
const emit = defineEmits<{ navigate: [] }>()

const PAGE_SIZE = 30
const SKELETON_ROWS = 6
const TOAST_LONG_MS = 6000

const router = useRouter()
const toast = useToast()
const walletStore = useWalletStore()
const feed = useActivityFeed({ pageSize: PAGE_SIZE, active: toRef(props, 'active') })

const sentinel = ref<HTMLElement | null>(null)
useInfiniteScroll(sentinel, () => void feed.loadMore())

const groups = computed(() => groupByDay(feed.items.value))
const newLabel = computed(() => {
  const n = feed.newCount.value
  const shown = n >= PAGE_SIZE ? `${PAGE_SIZE}+` : String(n)
  return `${shown} ${n === 1 ? 'evento nuevo' : 'eventos nuevos'}`
})

onMounted(() => {
  if (!walletStore.wallets.length) void walletStore.fetchWallets().catch(() => undefined)
})

function openPass(item: ActivityItem) {
  emit('navigate')
  router.push({
    name: 'WalletDetail',
    params: { id: item.walletId },
    query: { q: `${item.customerFirstName} ${item.customerLastName}`.trim() },
  })
}

async function exportCsv() {
  try {
    const result = await feed.exportCsv()
    if (result?.truncated) {
      toast.show('Se exportaron los eventos más recientes (límite alcanzado). Usa filtros para acotar.', 'success', TOAST_LONG_MS)
    }
  } catch (e) {
    toast.show(parseApiError(e), 'error')
  }
}
</script>

<template>
  <div class="afp">
    <ActivityFilterBar
      v-model:filters="feed.filters"
      :wallets="walletStore.wallets"
      :has-active-filters="feed.hasActiveFilters.value"
      @reset="feed.resetFilters"
    />

    <Transition name="afp-pill">
      <button v-if="feed.newCount.value > 0" type="button" class="afp-new" @click="feed.reload">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>
        {{ newLabel }}
      </button>
    </Transition>

    <!-- Cargando -->
    <div v-if="feed.loading.value && !feed.items.value.length" class="afp-skeletons" aria-busy="true">
      <div v-for="i in SKELETON_ROWS" :key="i" class="afp-skeleton" />
    </div>

    <!-- Error -->
    <div v-else-if="feed.error.value && !feed.items.value.length" class="afp-state">
      <p>{{ feed.error.value }}</p>
      <button type="button" class="afp-btn" @click="feed.reload">Reintentar</button>
    </div>

    <!-- Vacío -->
    <div v-else-if="!feed.items.value.length" class="afp-state">
      <p v-if="feed.hasActiveFilters.value">No hay eventos con estos filtros.</p>
      <p v-else>Aún no hay actividad. Aparecerá aquí cuando registres visitas o crees pases.</p>
      <button v-if="feed.hasActiveFilters.value" type="button" class="afp-btn" @click="feed.resetFilters">Limpiar filtros</button>
    </div>

    <!-- Lista -->
    <div v-else class="afp-list" :class="{ 'afp-list--refreshing': feed.loading.value }">
      <section v-for="group in groups" :key="group.key" class="afp-group">
        <h4 class="afp-day">{{ group.label }}</h4>
        <ActivityRow v-for="item in group.items" :key="item.id" :item="item" @open="openPass" />
      </section>

      <div ref="sentinel" class="afp-sentinel" />
      <p v-if="feed.loadingMore.value" class="afp-more">Cargando más…</p>
      <p v-else-if="!feed.hasMore.value" class="afp-end">No hay más eventos.</p>
    </div>

    <footer class="afp-footer">
      <span class="afp-count">{{ feed.items.value.length }} eventos cargados</span>
      <button type="button" class="afp-btn" :disabled="feed.exporting.value" @click="exportCsv">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>
        {{ feed.exporting.value ? 'Exportando…' : 'Exportar CSV' }}
      </button>
    </footer>
  </div>
</template>

<style scoped>
.afp { display: flex; flex-direction: column; gap: 12px; min-height: 100%; }

.afp-new {
  align-self: center;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  border-radius: 999px;
  border: none;
  background: var(--primary);
  color: #fff;
  font: inherit;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  box-shadow: 0 4px 14px rgba(15, 27, 20, 0.2);
}

.afp-list { display: flex; flex-direction: column; gap: 14px; transition: opacity 0.15s; }
.afp-list--refreshing { opacity: 0.55; }
.afp-group { display: flex; flex-direction: column; gap: 2px; }
.afp-day {
  margin: 0 0 4px;
  padding: 0 12px;
  font-size: 11px;
  font-weight: 700;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}
.afp-day::first-letter { text-transform: uppercase; }
.afp-sentinel { height: 1px; }
.afp-more, .afp-end { text-align: center; font-size: 12px; color: var(--text-faint); margin: 4px 0; }

.afp-skeletons { display: flex; flex-direction: column; gap: 10px; }
.afp-skeleton {
  height: 48px;
  border-radius: 10px;
  background: linear-gradient(90deg, var(--bg-page) 0%, var(--bg-subtle) 50%, var(--bg-page) 100%);
  background-size: 200% 100%;
  animation: afp-shimmer 1.2s linear infinite;
}

.afp-state { text-align: center; padding: 32px 12px; color: var(--text-muted); font-size: 13px; display: flex; flex-direction: column; align-items: center; gap: 10px; }
.afp-state p { margin: 0; max-width: 300px; line-height: 1.5; }

.afp-footer {
  position: sticky;
  bottom: 0;
  margin-top: auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 0 calc(4px + env(safe-area-inset-bottom, 0px));
  background: var(--bg-surface);
  border-top: 1px solid var(--border);
}
.afp-count { font-size: 12px; color: var(--text-faint); }
.afp-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  border-radius: 9px;
  border: 1px solid var(--border);
  background: var(--bg-surface);
  color: var(--text-medium);
  font: inherit;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
}
.afp-btn:hover:not(:disabled) { background: var(--bg-page); color: var(--text-ink); }
.afp-btn:disabled { opacity: 0.6; cursor: not-allowed; }

.afp-pill-enter-active, .afp-pill-leave-active { transition: opacity 0.2s, transform 0.2s; }
.afp-pill-enter-from, .afp-pill-leave-to { opacity: 0; transform: translateY(-6px); }

@keyframes afp-shimmer { to { background-position: -200% 0; } }
@media (prefers-reduced-motion: reduce) { .afp-skeleton { animation: none; } }
</style>
