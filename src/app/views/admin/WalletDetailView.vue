<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useInfiniteScroll } from '@/app/composables/useInfiniteScroll'
import { useDebounce } from '@/app/composables/useDebounce'
import { useRoute, useRouter } from 'vue-router'
import { useWalletStore } from '@/app/stores/wallet/WalletStore'
import { usePassStore } from '@/app/stores/pass/PassStore'
import { useAuthStore } from '@/app/stores/auth/AuthStore'
import { useOrganizationStore } from '@/app/stores/organization/OrganizationStore'
import { walletTypeConfig } from '@/app/config/walletTypeConfig'
import PassTable from '@/app/components/Admin/PassTable.vue'
import GeneratePassModal from '@/app/components/Admin/GeneratePassModal.vue'
import PassDownloadQRModal from '@/app/components/Admin/PassDownloadQRModal.vue'
import WalletEditModal from '@/app/components/Wallet/WalletEditModal.vue'
import WalletTiersPanel from '@/app/components/Wallet/WalletTiersPanel.vue'
import ProductTour from '@/app/components/Shared/ProductTour.vue'
import { useProductTour } from '@/app/composables/useProductTour'
import { ADD_CUSTOMER_TOUR, TOUR_QUERY_PARAM } from '@/app/config/tours'
import type { Pass, PassStatus } from '@/domain/pass/entities/Pass'
import type { PassStatusFilter } from '@/domain/pass/repository/PassRepository'

const route = useRoute()
const router = useRouter()
const walletStore   = useWalletStore()
const passStore     = usePassStore()
const authStore     = useAuthStore()
const orgStore      = useOrganizationStore()

const id = route.params.id as string

// Modals
const showModal       = ref(false)
const showEditModal   = ref(false)
const showDeleteModal = ref(false)
const deleting = ref(false)

// Role gate: only owners and admins can edit wallets
const canEdit = computed(() => {
  const myMember = orgStore.members.find(m => m.adminId === authStore.admin?.id)
  return myMember?.role === 'owner' || myMember?.role === 'admin'
})

// Daypass tabs (Activos / Canjeados)
const activeTab = ref<'pases' | 'canjeados'>('pases')
const scannedPasses = ref<Pass[]>([])
const loadingScanned = ref(false)
const scannedPage = ref(1)

// Status tabs for non-daypass wallets (Activos / Completados / Archivados)
const statusTab = ref<PassStatus>('active')

const passesPage = ref(1)
const displayPasses = ref<Pass[]>([])
const loadingMore   = ref(false)
const searching     = ref(false)
const passesSentinelRef = ref<HTMLElement | null>(null)
const isMobile = ref(window.matchMedia('(max-width: 767px)').matches)
// `?q=` permite llegar con un cliente ya buscado (p. ej. desde el historial de actividad).
const searchQuery = ref(typeof route.query.q === 'string' ? route.query.q : '')
const debouncedSearch = useDebounce(searchQuery, 350)

// Con texto de búsqueda se buscan TODOS los pases (activos, completados y archivados):
// el negocio busca a un cliente, no un estado. Sin texto se lista la pestaña actual.
const isSearching = computed(() => !!debouncedSearch.value.trim())
const listStatus = computed<PassStatusFilter>(() => {
  if (isDaypass.value) return 'active'
  return isSearching.value ? 'all' : statusTab.value
})

watch(debouncedSearch, async (query) => {
  passesPage.value = 1
  searching.value = true
  try {
    await passStore.fetchPassesByWallet(id, 1, query, listStatus.value)
    displayPasses.value = [...passStore.passes]
  } finally {
    searching.value = false
  }
})

const EMPTY_BY_STATUS: Record<PassStatus, string> = {
  active:    'No hay pases generados aún.',
  completed: 'Ningún pase completado aún.',
  archived:  'No hay pases archivados.',
}

const searchEmptyMessage = computed(() => {
  if (debouncedSearch.value.trim()) {
    return `Sin resultados para "${debouncedSearch.value.trim()}"`
  }
  return isDaypass.value ? EMPTY_BY_STATUS.active : EMPTY_BY_STATUS[statusTab.value]
})

const isDaypass = computed(() => walletStore.currentWallet?.type === 'daypass')

const wt = computed(() => {
  const found = walletTypeConfig.find(c => c.value === walletStore.currentWallet?.type)
  return found
    ? { label: found.label, accent: found.iconColor, bg: found.iconBg, iconPath: found.iconPath }
    : { label: '—', accent: 'var(--text-muted)', bg: 'var(--bg-field)', iconPath: '' }
})

const initials = computed(() =>
  (walletStore.currentWallet?.businessName ?? '')
    .split(' ')
    .slice(0, 2)
    .map((w: string) => w[0])
    .join('')
    .toUpperCase()
)

const stats = computed(() => [
  {
    label: 'Emitidos',
    value: passStore.passes.length,
    color: 'var(--amber)',
    bg: 'var(--amber-bg)',
    icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2',
  },
  {
    label: 'Activos',
    value: passStore.passes.length,
    color: 'var(--primary-text)',
    bg: 'var(--primary-light)',
    icon: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z',
  },
])

onMounted(async () => {
  const walletLoaded = walletStore.fetchWalletById(id)
  // Con búsqueda inicial hace falta conocer el tipo de wallet para elegir el filtro de estado.
  const passesLoaded = isSearching.value
    ? walletLoaded.then(() => passStore.fetchPassesByWallet(id, 1, debouncedSearch.value, listStatus.value))
    : passStore.fetchPassesByWallet(id, 1, '', 'active')
  await Promise.all([
    walletLoaded,
    passesLoaded,
    orgStore.members.length === 0 && orgStore.activeOrgId
      ? orgStore.fetchMembers(orgStore.activeOrgId)
      : Promise.resolve(),
  ])
  displayPasses.value = [...passStore.passes]
  offerTourFromLink()
})

// ── Tour "agrega a tu cliente": llega con ?tour=add-customer (tras crear la wallet) ──
const addCustomerTour = useProductTour(ADD_CUSTOMER_TOUR)

function offerTourFromLink() {
  if (route.query[TOUR_QUERY_PARAM] !== ADD_CUSTOMER_TOUR.id) return
  // Se quita de la URL para que recargar o compartir el enlace no lo repita.
  const { [TOUR_QUERY_PARAM]: _tour, ...query } = route.query
  void router.replace({ query })
  addCustomerTour.offer()
}

async function goToPassesPage(page: number) {
  passesPage.value = page
  await passStore.fetchPassesByWallet(id, page, debouncedSearch.value, listStatus.value)
  displayPasses.value = [...passStore.passes]
}

async function loadMorePasses() {
  if (!isMobile.value || loadingMore.value) return
  if (passesPage.value >= passStore.passesMeta.totalPages) return
  loadingMore.value = true
  passesPage.value++
  try {
    await passStore.fetchPassesByWallet(id, passesPage.value, debouncedSearch.value, listStatus.value)
    displayPasses.value = [...displayPasses.value, ...passStore.passes]
  } finally {
    loadingMore.value = false
  }
}

useInfiniteScroll(passesSentinelRef, loadMorePasses)

async function switchTab(tab: 'pases' | 'canjeados') {
  activeTab.value = tab
  if (tab === 'canjeados' && scannedPasses.value.length === 0) {
    loadingScanned.value = true
    try {
      scannedPasses.value = await passStore.fetchScannedPasses(id, 1)
      scannedPage.value = 1
    } finally {
      loadingScanned.value = false
    }
  }
}

async function goToScannedPage(page: number) {
  scannedPage.value = page
  loadingScanned.value = true
  try {
    scannedPasses.value = await passStore.fetchScannedPasses(id, page)
  } finally {
    loadingScanned.value = false
  }
}

function handleDelete() { showDeleteModal.value = true }

async function confirmDelete() {
  deleting.value = true
  try {
    await walletStore.deleteWallet(id)
    router.push({ name: 'Wallets' })
  } finally {
    deleting.value = false
  }
}

// Flujo de mostrador: al crear el pase se muestra de inmediato el QR para que el
// cliente lo descargue ahí mismo (se puede cerrar y enviar por WhatsApp si se prefiere).
const newPassForQr = ref<Pass | null>(null)

async function onPassGenerated(pass: Pass) {
  newPassForQr.value = pass
  passesPage.value = 1
  await passStore.fetchPassesByWallet(id, 1, '', 'active')
  displayPasses.value = [...passStore.passes]
}

async function onPassRenewed() {
  statusTab.value = 'active'
  passesPage.value = 1
  searchQuery.value = ''
  await passStore.fetchPassesByWallet(id, 1, '', 'active')
  displayPasses.value = [...passStore.passes]
}

async function onPassUnarchived() {
  statusTab.value = 'completed'
  passesPage.value = 1
  searchQuery.value = ''
  await passStore.fetchPassesByWallet(id, 1, '', 'completed')
  displayPasses.value = [...passStore.passes]
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString('es-MX', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
}
</script>

<template>
  <div class="detail-page">

    <!-- Page header -->
    <div class="page-header">
      <button class="btn-back-nav" @click="router.back()">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
          <path d="M19 12H5M12 5l-7 7 7 7"/>
        </svg>
        Volver
      </button>

      <div class="header-actions">
        <button
          class="btn-action"
          @click="router.push({ name: 'WalletGeofences', params: { id } })"
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 22s-8-4.5-8-11.8A8 8 0 0112 2a8 8 0 018 8.2c0 7.3-8 11.8-8 11.8z"/><circle cx="12" cy="10" r="3"/>
          </svg>
          Ubicaciones
        </button>
        <button
          class="btn-action"
          @click="router.push({ name: 'WalletAnalytics', params: { id } })"
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M3 21V5M3 21h18"/><path d="M7 17v-5M11 17V9M15 17v-3M19 17V7"/>
          </svg>
          Ver analytics
        </button>
        <button
          v-if="canEdit"
          class="btn-action btn-action--edit"
          @click="showEditModal = true"
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
            <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
          </svg>
          Editar
        </button>
        <button
          v-if="canEdit"
          class="btn-danger-outline"
          :disabled="deleting"
          v-write @click="handleDelete"
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/>
            <path d="M10 11v6M14 11v6"/>
          </svg>
          Eliminar
        </button>
      </div>
    </div>

    <!-- Wallet identity card -->
    <div v-if="walletStore.currentWallet" class="identity-card">
      <div class="identity-strip" :style="{ background: walletStore.currentWallet.primaryColor }" />
      <div class="identity-body">
        <div
          class="identity-avatar"
          :style="walletStore.currentWallet.logoUrl ? {} : { background: walletStore.currentWallet.primaryColor }"
        >
          <img
            v-if="walletStore.currentWallet.logoUrl"
            :src="walletStore.currentWallet.logoUrl"
            :alt="walletStore.currentWallet.businessName"
            class="identity-avatar-img"
          />
          <span v-else class="identity-avatar-initials">{{ initials }}</span>
        </div>

        <div class="identity-info">
          <h2 class="identity-name">{{ walletStore.currentWallet.businessName }}</h2>
          <div class="identity-meta">
            <span class="type-badge" :style="{ color: wt.accent, background: wt.bg }">
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" :stroke="wt.accent" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path :d="wt.iconPath" />
              </svg>
              {{ wt.label }}
            </span>
            <span v-if="walletStore.currentWallet.description" class="identity-desc">
              {{ walletStore.currentWallet.description }}
            </span>
          </div>
        </div>

        <div class="identity-colors">
          <span class="color-chip" :style="{ background: walletStore.currentWallet.primaryColor }" :title="walletStore.currentWallet.primaryColor" />
          <span class="color-chip" :style="{ background: walletStore.currentWallet.accentColor, opacity: 0.75 }" :title="walletStore.currentWallet.accentColor" />
        </div>
      </div>

      <!-- Términos y condiciones: siempre presentes (propios o estándar) -->
      <div v-if="walletStore.currentWallet.terms || walletStore.currentWallet.businessRules" class="business-rules-section">
        <div class="business-rules-header">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/>
            <line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/>
          </svg>
          <span class="business-rules-title">Términos y condiciones</span>
          <span v-if="!walletStore.currentWallet.businessRules?.trim()" class="business-rules-badge">Estándar</span>
        </div>
        <p class="business-rules-text">{{ walletStore.currentWallet.terms ?? walletStore.currentWallet.businessRules }}</p>
      </div>
    </div>

    <!-- Tiers panel -->
    <WalletTiersPanel
      v-if="walletStore.currentWallet"
      :wallet="walletStore.currentWallet"
      :can-edit="canEdit"
    />

    <!-- Stats grid -->
    <div class="stats-grid">
      <div
        v-for="stat in stats"
        :key="stat.label"
        class="stat-card"
      >
        <div class="stat-icon-wrap" :style="{ background: stat.bg }">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" :stroke="stat.color" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path :d="stat.icon" />
          </svg>
        </div>
        <div class="stat-body">
          <p class="stat-label">{{ stat.label }}</p>
          <p class="stat-value" :style="{ color: stat.color }">{{ stat.value }}</p>
        </div>
      </div>
    </div>

    <!-- Passes section -->
    <div class="passes-section">

      <!-- Tab bar / header -->
      <div class="passes-header">
        <!-- Daypass: Activos / Canjeados -->
        <div v-if="isDaypass" class="tab-group">
          <button
            v-for="tab in [
              { id: 'pases', label: `Activos (${passStore.passesMetaByStatus.active.total})` },
              { id: 'canjeados', label: 'Canjeados' },
            ]"
            :key="tab.id"
            class="tab-btn"
            :class="{ 'tab-btn--active': activeTab === tab.id }"
            @click="switchTab(tab.id as 'pases' | 'canjeados')"
          >
            {{ tab.label }}
          </button>
        </div>


        <button
          v-if="isDaypass ? activeTab === 'pases' : statusTab === 'active'"
          type="button"
          class="btn-tour"
          title="¿Cómo agrego a un cliente?"
          aria-label="Ver cómo agregar a un cliente"
          @click="addCustomerTour.start()"
        >?</button>
        <button
          v-if="isDaypass ? activeTab === 'pases' : statusTab === 'active'"
          data-tour="generate-pass"
          class="btn-generate"
          @click="showModal = true"
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
            <path d="M12 5v14M5 12h14"/>
          </svg>
          Generar pase
        </button>
      </div>

      <!-- Search bar (always visible for non-daypass; solo tab pases para daypass) -->
      <div v-if="isDaypass ? activeTab === 'pases' : true" class="passes-search">
        <div class="search-wrap">
          <svg class="search-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>
          </svg>
          <input
            v-model="searchQuery"
            class="search-input"
            type="search"
            placeholder="Buscar por nombre, teléfono o correo…"
            autocomplete="off"
            spellcheck="false"
          />
          <svg v-if="searching" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" class="spin search-spinner">
            <circle cx="12" cy="12" r="9" stroke-opacity="0.25"/><path d="M12 3a9 9 0 019 9"/>
          </svg>
          <button v-else-if="searchQuery" class="search-clear" title="Limpiar búsqueda" @click="searchQuery = ''">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
              <path d="M18 6L6 18M6 6l12 12"/>
            </svg>
          </button>
        </div>
        <p v-if="isSearching && !isDaypass" class="search-scope" aria-live="polite">
          {{ passStore.passesMeta.total }} {{ passStore.passesMeta.total === 1 ? 'resultado' : 'resultados' }}
          en todos los pases: activos, completados, archivados y caducados
        </p>
      </div>

      <!-- Active passes -->
      <template v-if="isDaypass ? activeTab === 'pases' : true">
        <div data-tour="passes-list">
        <PassTable
          :passes="displayPasses"
          :wallet="walletStore.currentWallet!"
          :empty-message="searchEmptyMessage"
          :active-tab="isDaypass ? 'active' : statusTab"
          @renewed="onPassRenewed"
          @unarchived="onPassUnarchived"
        />
        </div>
        <!-- Sentinel: IntersectionObserver lo detecta en mobile para infinite scroll -->
        <div ref="passesSentinelRef" class="scroll-sentinel" />
        <div v-if="isMobile && loadingMore" class="loading-more">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" class="spin">
            <circle cx="12" cy="12" r="9" stroke-opacity="0.25"/><path d="M12 3a9 9 0 019 9"/>
          </svg>
          Cargando más…
        </div>
        <!-- Paginación solo en desktop -->
        <div v-if="!isMobile && passStore.passesMeta.totalPages > 1" class="pagination">
          <button
            class="page-btn"
            :disabled="passesPage <= 1"
            @click="goToPassesPage(passesPage - 1)"
          >← Anterior</button>
          <span class="page-info">Página {{ passesPage }} de {{ passStore.passesMeta.totalPages }}</span>
          <button
            class="page-btn"
            :disabled="passesPage >= passStore.passesMeta.totalPages"
            @click="goToPassesPage(passesPage + 1)"
          >Siguiente →</button>
        </div>
      </template>

      <!-- Scanned passes (daypass) -->
      <div v-else-if="activeTab === 'canjeados'">
        <div v-if="loadingScanned" class="passes-loading">Cargando…</div>
        <div v-else-if="!scannedPasses.length" class="passes-empty">
          Aún no se han canjeado pases para este evento.
        </div>
        <div v-else>
          <div
            v-for="pass in scannedPasses"
            :key="pass.id"
            class="scanned-row"
          >
            <div class="scanned-info">
              <p class="scanned-name">{{ pass.firstName }} {{ pass.lastName }}</p>
              <p v-if="pass.phone" class="scanned-sub">{{ pass.phone }}</p>
              <p class="scanned-sub">Escaneado: {{ pass.scannedAt ? formatDate(pass.scannedAt) : '—' }}</p>
            </div>
            <span class="scanned-badge">Canjeado</span>
          </div>
          <div v-if="passStore.scannedMeta.totalPages > 1" class="pagination">
            <button class="page-btn" :disabled="scannedPage <= 1" @click="goToScannedPage(scannedPage - 1)">← Anterior</button>
            <span class="page-info">Página {{ scannedPage }} de {{ passStore.scannedMeta.totalPages }}</span>
            <button class="page-btn" :disabled="scannedPage >= passStore.scannedMeta.totalPages" @click="goToScannedPage(scannedPage + 1)">Siguiente →</button>
          </div>
        </div>
      </div>
    </div>

    <GeneratePassModal
      v-model="showModal"
      :wallet-id="id"
      :wallet-type="walletStore.currentWallet?.type ?? ''"
      :wallet-rules="walletStore.currentWallet?.rules"
      @generated="onPassGenerated"
    />

    <ProductTour :controller="addCustomerTour" final-action-label="Generar un pase" @action="showModal = true" />

    <PassDownloadQRModal
      v-if="walletStore.currentWallet"
      :pass="newPassForQr"
      :wallet="walletStore.currentWallet"
      @close="newPassForQr = null"
    />
  </div>

  <!-- Edit wallet drawer -->
  <WalletEditModal
    v-if="walletStore.currentWallet"
    v-model="showEditModal"
    :wallet="walletStore.currentWallet"
  />

  <!-- Delete confirmation modal -->
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="showDeleteModal" class="modal-backdrop" @click.self="showDeleteModal = false">
        <div class="modal-card">
          <div class="modal-icon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--danger)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/>
              <path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2"/>
            </svg>
          </div>
          <div>
            <p class="modal-title">Eliminar wallet</p>
            <p class="modal-body">
              ¿Eliminar <strong>{{ walletStore.currentWallet?.businessName }}</strong> y todos sus pases?
              Esta acción no se puede deshacer.
            </p>
          </div>
          <div class="modal-actions">
            <button class="modal-btn-cancel" :disabled="deleting" @click="showDeleteModal = false">Cancelar</button>
            <button class="modal-btn-confirm" :disabled="deleting" v-write @click="confirmDelete">
              <svg v-if="deleting" class="spin" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
                <circle cx="12" cy="12" r="9" stroke-opacity="0.25"/><path d="M12 3a9 9 0 019 9"/>
              </svg>
              {{ deleting ? 'Eliminando…' : 'Eliminar' }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.detail-page {
  display: flex;
  flex-direction: column;
  gap: 20px;
  max-width: 900px;
}

/* Header */
.page-header {
  display: flex;
  align-items: center;
  gap: 12px;
}

.btn-back-nav {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 13px;
  color: var(--text-muted);
  background: none;
  border: none;
  cursor: pointer;
  font-family: inherit;
  padding: 0;
  transition: color 0.15s;
}
.btn-back-nav:hover { color: var(--text-ink); }

.header-actions {
  margin-left: auto;
  display: flex;
  gap: 8px;
}

.btn-action {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--primary-text);
  border: 1px solid var(--border);
  padding: 7px 13px;
  border-radius: 8px;
  background: var(--bg-surface);
  cursor: pointer;
  font-weight: 600;
  font-family: inherit;
  transition: background 0.12s, border-color 0.12s;
}
.btn-action:hover { background: var(--bg-page); border-color: var(--border); }
.btn-action--edit { color: var(--amber); border-color: var(--amber-bg); }
.btn-action--edit:hover { background: var(--amber-bg); }

.btn-danger-outline {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--danger);
  border: 1px solid var(--danger-bg);
  padding: 7px 13px;
  border-radius: 8px;
  background: var(--bg-surface);
  cursor: pointer;
  font-weight: 600;
  font-family: inherit;
  transition: background 0.12s;
}
.btn-danger-outline:hover { background: var(--danger-bg); }
.btn-danger-outline:disabled { opacity: 0.5; cursor: not-allowed; }

/* Identity card */
.identity-card {
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: 14px;
  overflow: hidden;
  box-shadow: 0 1px 0 var(--shadow-card);
}

.identity-strip { height: 3px; }

.identity-body {
  padding: 18px;
  display: flex;
  align-items: center;
  gap: 14px;
}

.identity-avatar {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.identity-avatar-img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  padding: 4px;
  background: var(--bg-field);
}

.identity-avatar-initials {
  font-size: 17px;
  font-weight: 700;
  color: var(--bg-surface);
  letter-spacing: -0.5px;
}

.identity-info { flex: 1; min-width: 0; }

.identity-name {
  font-size: 17px;
  font-weight: 700;
  color: var(--text-ink);
  margin: 0 0 6px;
}

.identity-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.type-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  font-weight: 600;
  padding: 3px 8px;
  border-radius: 999px;
}

.identity-desc {
  font-size: 12px;
  color: var(--text-muted);
}

.identity-colors {
  display: flex;
  gap: 5px;
  flex-shrink: 0;
}

.color-chip {
  display: block;
  width: 16px;
  height: 16px;
  border-radius: 4px;
  border: 1px solid rgba(0, 0, 0, 0.08);
}

/* Business rules section */
.business-rules-section {
  padding: 14px 18px;
  border-top: 1px solid var(--border);
}

.business-rules-header {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 8px;
  color: var(--text-muted);
}

.business-rules-title {
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.business-rules-text {
  font-size: 12.5px;
  color: var(--text-muted);
  line-height: 1.6;
  margin: 0;
  white-space: pre-wrap;
}
.business-rules-badge {
  margin-left: auto;
  padding: 1px 8px;
  border-radius: 999px;
  background: var(--bg-subtle);
  font-size: 10.5px;
  font-weight: 700;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

/* Stats */
.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: 12px;
}

.stat-card {
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 14px;
  display: flex;
  align-items: center;
  gap: 12px;
  box-shadow: 0 1px 0 var(--shadow-card);
}

.stat-icon-wrap {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.stat-body { min-width: 0; }

.stat-label {
  font-size: 10px;
  color: var(--text-muted);
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  margin: 0 0 4px;
}

.stat-value {
  font-size: 22px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  margin: 0;
  line-height: 1;
}

/* Passes section */
.passes-section {
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: 14px;
  overflow: hidden;
  box-shadow: 0 1px 0 var(--shadow-card);
}

.passes-header {
  padding: 14px 20px;
  border-bottom: 1px solid var(--border);
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.tab-group {
  display: flex;
  gap: 2px;
  padding: 3px;
  background: var(--bg-subtle);
  border-radius: 8px;
}

.tab-btn {
  padding: 6px 16px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
  border: none;
  cursor: pointer;
  background: transparent;
  color: var(--text-muted);
  font-family: inherit;
  transition: all 0.12s;
}
.tab-btn--active {
  background: var(--bg-surface);
  color: var(--text-ink);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
}

.passes-title {
  font-size: 14px;
  font-weight: 700;
  color: var(--text-ink);
  margin: 0;
  display: flex;
  align-items: center;
  gap: 7px;
}

.passes-count {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-muted);
  background: var(--bg-subtle);
  padding: 2px 7px;
  border-radius: 999px;
}

.btn-generate {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 7px 13px;
  border-radius: 8px;
  background: var(--amber);
  color: var(--primary);
  font-weight: 700;
  font-size: 12px;
  border: none;
  cursor: pointer;
  font-family: inherit;
  transition: background 0.15s;
}
.btn-generate:hover { background: #E8920A; }
.btn-tour {
  width: 30px;
  height: 30px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  border-radius: 50%;
  border: 1px solid var(--border);
  background: var(--bg-surface);
  color: var(--text-muted);
  font: inherit;
  font-size: 13px;
  font-weight: 800;
  cursor: pointer;
  transition: border-color 0.15s, color 0.15s;
}
.btn-tour:hover { border-color: var(--amber); color: var(--text-ink); }

/* Pagination */
.pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 14px 20px;
  border-top: 1px solid var(--border);
}

.page-btn {
  padding: 5px 12px;
  border-radius: 7px;
  border: 1px solid var(--border);
  background: var(--bg-surface);
  font-size: 12px;
  cursor: pointer;
  color: var(--text-medium);
  font-family: inherit;
  transition: background 0.12s;
}
.page-btn:hover:not(:disabled) { background: var(--bg-page); }
.page-btn:disabled { opacity: 0.4; cursor: default; }

.page-info {
  font-size: 12px;
  color: var(--text-muted);
}

/* Scanned rows */
.passes-loading,
.passes-empty {
  padding: 48px 20px;
  text-align: center;
  color: var(--text-muted);
  font-size: 13px;
}

.scanned-row {
  padding: 12px 20px;
  border-bottom: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.scanned-row:last-child { border-bottom: none; }

.scanned-name {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-ink);
  margin: 0 0 2px;
}

.scanned-sub {
  font-size: 11px;
  color: var(--text-muted);
  margin: 0 0 1px;
}

.scanned-badge {
  font-size: 11px;
  font-weight: 600;
  padding: 3px 9px;
  border-radius: 999px;
  background: var(--bg-subtle);
  color: var(--text-muted);
  white-space: nowrap;
}

/* Delete modal */
.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 9100;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background: var(--overlay);
  backdrop-filter: blur(2px);
}

.modal-card {
  background: var(--bg-surface);
  border-radius: 18px;
  box-shadow: 0 20px 60px var(--shadow-card);
  width: 100%;
  max-width: 380px;
  padding: 28px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.modal-icon {
  width: 44px;
  height: 44px;
  border-radius: 12px;
  background: var(--danger-bg);
  display: grid;
  place-items: center;
}

.modal-title {
  font-size: 15px;
  font-weight: 700;
  color: var(--text-ink);
  margin: 0 0 6px;
}

.modal-body {
  font-size: 13px;
  color: var(--text-muted);
  margin: 0;
  line-height: 1.55;
}

.modal-actions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
}

.modal-btn-cancel {
  padding: 9px 18px;
  border-radius: 9px;
  border: 1px solid var(--border);
  background: var(--bg-surface);
  font-size: 13px;
  font-weight: 600;
  color: var(--text-medium);
  cursor: pointer;
  font-family: inherit;
  transition: background 0.15s;
}
.modal-btn-cancel:hover:not(:disabled) { background: var(--bg-page); }

.modal-btn-confirm {
  padding: 9px 18px;
  border-radius: 9px;
  border: none;
  background: var(--danger);
  font-size: 13px;
  font-weight: 700;
  color: var(--bg-surface);
  cursor: pointer;
  font-family: inherit;
  display: flex;
  align-items: center;
  gap: 6px;
  transition: opacity 0.15s;
}
.modal-btn-confirm:hover:not(:disabled) { opacity: 0.88; }
.modal-btn-confirm:disabled { opacity: 0.6; cursor: not-allowed; }

.modal-enter-active, .modal-leave-active { transition: opacity 0.2s ease; }
.modal-enter-from, .modal-leave-to { opacity: 0; }
.modal-enter-active .modal-card,
.modal-leave-active .modal-card { transition: transform 0.2s ease; }
.modal-enter-from .modal-card,
.modal-leave-to .modal-card { transform: scale(0.96); }

@keyframes spin { to { transform: rotate(360deg); } }
.spin { animation: spin 0.8s linear infinite; }

/* Search bar */
.passes-search {
  padding: 10px 16px;
  border-bottom: 1px solid var(--border);
}

.search-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
  background: var(--bg-page);
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 0 12px;
  height: 38px;
  transition: border-color 0.15s, box-shadow 0.15s;
}
.search-wrap:focus-within {
  border-color: var(--primary-text);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--primary-text) 12%, transparent);
}

.search-icon {
  color: var(--text-muted);
  flex-shrink: 0;
}

.search-input {
  flex: 1;
  border: none;
  background: transparent;
  font-size: 13px;
  color: var(--text-ink);
  font-family: inherit;
  outline: none;
  min-width: 0;
}
.search-input::placeholder { color: var(--text-faint); }
.search-input::-webkit-search-cancel-button { display: none; }

.search-spinner {
  color: var(--text-muted);
  flex-shrink: 0;
}

.search-clear {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  border: none;
  background: var(--bg-subtle);
  color: var(--text-muted);
  cursor: pointer;
  flex-shrink: 0;
  padding: 0;
  transition: background 0.12s, color 0.12s;
}
.search-clear:hover { background: var(--border); color: var(--text-ink); }

.scroll-sentinel { height: 1px; }

.loading-more {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 14px 20px;
  font-size: 12px;
  color: var(--text-muted);
  border-top: 1px solid var(--border);
}
.search-scope {
  margin: 6px 2px 0;
  font-size: 11.5px;
  color: var(--text-muted);
}
</style>
