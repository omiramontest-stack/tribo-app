<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { customerPassRoute } from '@/app/utils/customerRoute'
import ActivityRow from '@/app/components/Analytics/ActivityRow.vue'
import ActivityFilterBar from '@/app/components/Analytics/ActivityFilterBar.vue'
import { useActivityFeed } from '@/app/composables/useActivityFeed'
import { useInfiniteScroll } from '@/app/composables/useInfiniteScroll'
import { useWalletStore } from '@/app/stores/wallet/WalletStore'
import { groupByDay } from '@/app/utils/activityDates'
import type { ActivityItem } from '@/domain/analytics/entities/ActivityItem'

/**
 * Historial completo de actividad en un panel lateral: filtros fijos arriba, eventos
 * agrupados por día, scroll infinito con indicador de carga y aviso de eventos nuevos.
 */
const open = defineModel<boolean>({ required: true })

const PAGE_SIZE = 30
const SKELETON_DAYS = 2
const SKELETON_ROWS_PER_DAY = 4

const router = useRouter()
const walletStore = useWalletStore()
const feed = useActivityFeed({ pageSize: PAGE_SIZE, active: open })

const scroller = ref<HTMLElement | null>(null)
const sentinel = ref<HTMLElement | null>(null)
const closeButton = ref<HTMLButtonElement | null>(null)
useInfiniteScroll(sentinel, () => void feed.loadMore())

const groups = computed(() => groupByDay(feed.items.value))
const isFirstLoad = computed(() => feed.loading.value && !feed.items.value.length)
const resultsLabel = computed(() => {
  const count = feed.items.value.length
  const more = feed.hasMore.value ? '+' : ''
  return `${count}${more} ${count === 1 ? 'evento' : 'eventos'}`
})
const newLabel = computed(() => {
  const n = feed.newCount.value
  const shown = n >= PAGE_SIZE ? `${PAGE_SIZE}+` : String(n)
  return `${shown} ${n === 1 ? 'evento nuevo' : 'eventos nuevos'}`
})

watch(open, async (isOpen) => {
  document.body.style.overflow = isOpen ? 'hidden' : ''
  if (!isOpen) return
  await nextTick()
  closeButton.value?.focus()
})

onMounted(() => {
  if (!walletStore.wallets.length) void walletStore.fetchWallets().catch(() => undefined)
})

onBeforeUnmount(() => { document.body.style.overflow = '' })

function close() {
  open.value = false
}

function showNewEvents() {
  scroller.value?.scrollTo({ top: 0, behavior: 'smooth' })
  void feed.reload()
}

function openPass(item: ActivityItem) {
  close()
  router.push(customerPassRoute({ walletId: item.walletId, name: `${item.customerFirstName} ${item.customerLastName}`.trim() }))
}
</script>

<template>
  <Teleport to="body">
    <Transition name="ahd-fade">
      <div v-if="open" class="ahd-backdrop" @click="close" />
    </Transition>

    <Transition name="ahd-slide">
      <aside
        v-if="open"
        class="ahd"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ahd-title"
        @keydown.esc="close"
      >
        <!-- Encabezado -->
        <header class="ahd-header">
          <div class="ahd-heading">
            <h2 id="ahd-title" class="ahd-title">Historial de actividad</h2>
            <p class="ahd-subtitle">
              <span class="ahd-live" aria-hidden="true" />
              Todo lo que pasa en tus wallets, en tiempo real
            </p>
          </div>
          <button ref="closeButton" type="button" class="ahd-close" aria-label="Cerrar" @click="close">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>
        </header>

        <div ref="scroller" class="ahd-scroll">
          <!-- Filtros (fijos al hacer scroll) -->
          <div class="ahd-filters">
            <ActivityFilterBar
              v-model:filters="feed.filters"
              :wallets="walletStore.wallets"
              :has-active-filters="feed.hasActiveFilters.value"
              @reset="feed.resetFilters"
            />
            <p v-if="feed.items.value.length" class="ahd-results" aria-live="polite">{{ resultsLabel }}</p>

            <Transition name="ahd-pill">
              <button v-if="feed.newCount.value > 0" type="button" class="ahd-new" @click="showNewEvents">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>
                {{ newLabel }}
              </button>
            </Transition>
          </div>

          <div class="ahd-body">
            <!-- Primera carga -->
            <div v-if="isFirstLoad" class="ahd-days" aria-busy="true" aria-label="Cargando actividad">
              <div v-for="d in SKELETON_DAYS" :key="d" class="ahd-day">
                <div class="ahd-skeleton ahd-skeleton--label" />
                <div class="ahd-card">
                  <div v-for="r in SKELETON_ROWS_PER_DAY" :key="r" class="ahd-skeleton ahd-skeleton--row" />
                </div>
              </div>
            </div>

            <!-- Error -->
            <div v-else-if="feed.error.value && !feed.items.value.length" class="ahd-state">
              <p class="ahd-state-title">No pudimos cargar la actividad</p>
              <p>{{ feed.error.value }}</p>
              <button type="button" class="ahd-btn" @click="feed.reload">Reintentar</button>
            </div>

            <!-- Vacío -->
            <div v-else-if="!feed.items.value.length" class="ahd-state">
              <div class="ahd-state-icon" aria-hidden="true">
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
              </div>
              <template v-if="feed.hasActiveFilters.value">
                <p class="ahd-state-title">Sin resultados</p>
                <p>No hay eventos con estos filtros.</p>
                <button type="button" class="ahd-btn" @click="feed.resetFilters">Limpiar filtros</button>
              </template>
              <template v-else>
                <p class="ahd-state-title">Aún no hay actividad</p>
                <p>Aparecerá aquí cuando registres visitas o crees pases.</p>
              </template>
            </div>

            <!-- Eventos por día -->
            <div v-else class="ahd-days" :class="{ 'ahd-days--refreshing': feed.loading.value }">
              <section v-for="group in groups" :key="group.key" class="ahd-day">
                <h3 class="ahd-day-label">
                  {{ group.label }}
                  <span class="ahd-day-count">{{ group.items.length }}</span>
                </h3>
                <div class="ahd-card">
                  <ActivityRow v-for="item in group.items" :key="item.id" :item="item" @open="openPass" />
                </div>
              </section>

              <div ref="sentinel" class="ahd-sentinel" />

              <div v-if="feed.loadingMore.value" class="ahd-loader" role="status">
                <span class="ahd-spinner" aria-hidden="true" />
                Cargando más eventos…
              </div>
              <p v-else-if="!feed.hasMore.value" class="ahd-end">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>
                Llegaste al inicio del historial
              </p>
            </div>
          </div>
        </div>
      </aside>
    </Transition>
  </Teleport>
</template>

<style scoped>
.ahd-backdrop {
  position: fixed;
  inset: 0;
  z-index: 60;
  background: var(--overlay);
  backdrop-filter: blur(2px);
}

.ahd {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  z-index: 61;
  width: min(720px, 100vw);
  display: flex;
  flex-direction: column;
  background: var(--bg-page);
  box-shadow: -24px 0 60px rgba(15, 27, 20, 0.18);
}

/* Encabezado */
.ahd-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding: calc(20px + env(safe-area-inset-top, 0px)) 28px 16px;
  background: var(--bg-surface);
  border-bottom: 1px solid var(--border);
}
.ahd-title { margin: 0; font-size: 20px; font-weight: 800; letter-spacing: -0.02em; color: var(--text-ink); }
.ahd-subtitle { display: flex; align-items: center; gap: 8px; margin: 4px 0 0; font-size: 13px; color: var(--text-muted); }
.ahd-live {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--success);
  box-shadow: 0 0 0 3px var(--success-bg);
  animation: ahd-pulse 2s ease-in-out infinite;
}
.ahd-close {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--bg-page);
  color: var(--text-muted);
  display: grid;
  place-items: center;
  cursor: pointer;
  flex-shrink: 0;
}
.ahd-close:hover { color: var(--text-ink); }

/* Scroll + filtros fijos */
.ahd-scroll { flex: 1; overflow-y: auto; overscroll-behavior: contain; }
.ahd-filters {
  position: sticky;
  top: 0;
  z-index: 2;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 16px 28px 14px;
  background: color-mix(in srgb, var(--bg-page) 92%, transparent);
  backdrop-filter: blur(8px);
  border-bottom: 1px solid var(--border);
}
.ahd-results { margin: 0; font-size: 12px; color: var(--text-faint); }
.ahd-new {
  position: absolute;
  left: 50%;
  bottom: -18px;
  transform: translateX(-50%);
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 16px;
  border: none;
  border-radius: 999px;
  background: var(--primary);
  color: #fff;
  font: inherit;
  font-size: 12.5px;
  font-weight: 700;
  cursor: pointer;
  box-shadow: 0 6px 18px rgba(15, 27, 20, 0.25);
}

.ahd-body { padding: 20px 28px calc(28px + env(safe-area-inset-bottom, 0px)); }

/* Días */
.ahd-days { display: flex; flex-direction: column; gap: 22px; transition: opacity 0.15s; }
.ahd-days--refreshing { opacity: 0.55; }
.ahd-day { display: flex; flex-direction: column; gap: 8px; }
.ahd-day-label {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  font-size: 12px;
  font-weight: 700;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}
.ahd-day-count {
  padding: 1px 8px;
  border-radius: 999px;
  background: var(--bg-subtle);
  font-size: 11px;
  letter-spacing: 0;
  color: var(--text-muted);
}
.ahd-card {
  display: flex;
  flex-direction: column;
  padding: 6px;
  border-radius: 14px;
  background: var(--bg-surface);
  border: 1px solid var(--border);
}
.ahd-card > :deep(.ar + .ar) { border-top: 1px solid var(--bg-subtle); border-radius: 0; }

/* Carga */
.ahd-sentinel { height: 1px; }
.ahd-loader {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 16px;
  font-size: 13px;
  font-weight: 600;
  color: var(--text-muted);
}
.ahd-spinner {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  border: 2.5px solid var(--border);
  border-top-color: var(--primary-mid);
  animation: ahd-spin 0.8s linear infinite;
}
.ahd-end {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  margin: 4px 0 0;
  font-size: 12.5px;
  color: var(--text-faint);
}
.ahd-skeleton {
  border-radius: 10px;
  background: linear-gradient(90deg, var(--bg-page) 0%, var(--bg-subtle) 50%, var(--bg-page) 100%);
  background-size: 200% 100%;
  animation: ahd-shimmer 1.2s linear infinite;
}
.ahd-skeleton--label { width: 90px; height: 12px; }
.ahd-skeleton--row { height: 58px; margin: 4px; }

/* Estados */
.ahd-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 56px 16px;
  text-align: center;
  color: var(--text-muted);
  font-size: 13.5px;
}
.ahd-state p { margin: 0; max-width: 340px; line-height: 1.5; }
.ahd-state-title { font-size: 15px; font-weight: 700; color: var(--text-ink); }
.ahd-state-icon {
  width: 52px;
  height: 52px;
  border-radius: 16px;
  display: grid;
  place-items: center;
  margin-bottom: 6px;
  background: var(--bg-surface);
  border: 1px solid var(--border);
  color: var(--text-faint);
}
.ahd-btn {
  margin-top: 10px;
  padding: 9px 16px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--bg-surface);
  color: var(--text-ink);
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}
.ahd-btn:hover { background: var(--bg-subtle); }

/* Transiciones */
.ahd-fade-enter-active, .ahd-fade-leave-active { transition: opacity 0.25s ease; }
.ahd-fade-enter-from, .ahd-fade-leave-to { opacity: 0; }
.ahd-slide-enter-active, .ahd-slide-leave-active { transition: transform 0.28s cubic-bezier(0.2, 0.8, 0.2, 1); }
.ahd-slide-enter-from, .ahd-slide-leave-to { transform: translateX(100%); }
.ahd-pill-enter-active, .ahd-pill-leave-active { transition: opacity 0.2s, transform 0.2s; }
.ahd-pill-enter-from, .ahd-pill-leave-to { opacity: 0; transform: translate(-50%, -6px); }

@keyframes ahd-spin { to { transform: rotate(360deg); } }
@keyframes ahd-shimmer { to { background-position: -200% 0; } }
@keyframes ahd-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }

@media (max-width: 600px) {
  .ahd-header { padding-left: 16px; padding-right: 16px; }
  .ahd-filters { padding-left: 16px; padding-right: 16px; }
  .ahd-body { padding-left: 16px; padding-right: 16px; }
}
@media (prefers-reduced-motion: reduce) {
  .ahd-live, .ahd-spinner, .ahd-skeleton { animation: none; }
  .ahd-slide-enter-active, .ahd-slide-leave-active { transition: none; }
}
</style>
