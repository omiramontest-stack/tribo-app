<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useSupportStore } from '@/app/stores/support/SupportStore'
import { useDebounce } from '@/app/composables/useDebounce'
import { MIN_REASON_LENGTH } from '@/application/support/useCase/StartSupportSessionUseCase'
import type { CustomerSearchResult, SupportAccessMode } from '@/domain/support/entities/SupportSession'
import { ApiError } from '@/infrastructure/http/ApiClient'

const router = useRouter()
const supportStore = useSupportStore()

const query = ref('')
const debouncedQuery = useDebounce(query, 300)
const results = ref<CustomerSearchResult[]>([])
const searching = ref(false)
const searchError = ref('')

const selected = ref<CustomerSearchResult | null>(null)
const reason = ref('')
const mode = ref<SupportAccessMode>('read_only')
const starting = ref(false)
const startError = ref('')
const ending = ref(false)

const canStart = computed(() => !!selected.value && reason.value.trim().length >= MIN_REASON_LENGTH && !starting.value)

const ERROR_MESSAGES: Record<string, string> = {
  NOT_PLATFORM_STAFF: 'Tu cuenta no tiene acceso al modo soporte.',
  SUPPORT_REASON_REQUIRED: `Escribe un motivo de al menos ${MIN_REASON_LENGTH} caracteres.`,
  SUPPORT_MODE_NOT_ALLOWED: 'Solo un superadmin puede abrir sesiones con acceso completo.',
  INVALID_SUPPORT_TARGET: 'No puedes abrir una sesión de soporte con esta cuenta.',
  NOT_FOUND: 'El usuario ya no pertenece a esta organización.',
}

function messageFor(e: unknown, fallback: string): string {
  if (e instanceof ApiError) {
    const code = (e.body as { error?: string } | null)?.error
    if (code && ERROR_MESSAGES[code]) return ERROR_MESSAGES[code]
  }
  return fallback
}

watch(debouncedQuery, async (q) => {
  selected.value = null
  searchError.value = ''
  if (q.trim().length < 2) {
    results.value = []
    return
  }
  searching.value = true
  try {
    results.value = await supportStore.searchCustomers(q)
  } catch (e) {
    results.value = []
    searchError.value = messageFor(e, 'No se pudo buscar. Intenta de nuevo.')
  } finally {
    searching.value = false
  }
})

function select(row: CustomerSearchResult) {
  const isSame = selected.value?.adminId === row.adminId && selected.value?.organizationId === row.organizationId
  selected.value = isSame ? null : row
  startError.value = ''
}

/** Recarga completa al cambiar de identidad para que ningún store arrastre datos de otra cuenta. */
function goTo(name: 'Dashboard' | 'Support') {
  window.location.assign(router.resolve({ name }).href)
}

async function startSession() {
  if (!selected.value || !canStart.value) return
  starting.value = true
  startError.value = ''
  try {
    await supportStore.start({
      targetAdminId: selected.value.adminId,
      organizationId: selected.value.organizationId,
      reason: reason.value,
      mode: mode.value,
    })
    goTo('Dashboard')
  } catch (e) {
    startError.value = messageFor(e, 'No se pudo iniciar la sesión de soporte.')
    starting.value = false
  }
}

async function endSession() {
  ending.value = true
  try {
    await supportStore.end()
  } finally {
    goTo('Support')
  }
}

const ROLE_LABELS: Record<string, string> = { owner: 'Dueño', admin: 'Admin', staff: 'Staff' }
</script>

<template>
  <div class="support-page">
    <div class="support-container">
      <header class="support-header">
        <div>
          <div class="eyebrow">Tribo · Interno</div>
          <h1>Modo soporte</h1>
          <p class="muted">Ve la plataforma exactamente como la ve un cliente. Cada acceso queda registrado.</p>
        </div>
        <button v-if="!supportStore.isActive" class="btn-ghost" @click="router.push({ name: 'Dashboard' })">
          Volver a mi cuenta
        </button>
      </header>

      <!-- Sesión activa -->
      <section v-if="supportStore.session" class="card active-card">
        <div class="active-title">Tienes una sesión de soporte activa</div>
        <div class="muted">
          {{ supportStore.session.targetEmail }} · {{ supportStore.session.organizationName }} ·
          {{ supportStore.isReadOnly ? 'Solo lectura' : 'Acceso completo' }}
        </div>
        <div class="row-actions">
          <button class="btn-primary" @click="goTo('Dashboard')">Ir a la cuenta</button>
          <button class="btn-ghost" :disabled="ending" @click="endSession">
            {{ ending ? 'Terminando…' : 'Terminar sesión' }}
          </button>
        </div>
      </section>

      <!-- Búsqueda -->
      <section v-else class="card">
        <label class="label" for="support-search">Buscar cliente</label>
        <input
          id="support-search"
          v-model="query"
          class="input"
          type="search"
          placeholder="Correo del usuario o nombre de la organización"
          autocomplete="off"
        />

        <div v-if="searching" class="muted hint">Buscando…</div>
        <div v-else-if="searchError" class="error hint">{{ searchError }}</div>
        <div v-else-if="debouncedQuery.trim().length >= 2 && !results.length" class="muted hint">Sin resultados.</div>

        <ul v-if="results.length" class="results">
          <li v-for="row in results" :key="`${row.adminId}-${row.organizationId}`">
            <button
              class="result"
              :class="{ 'result-selected': selected?.adminId === row.adminId && selected?.organizationId === row.organizationId }"
              @click="select(row)"
            >
              <span class="result-main">
                <span class="result-email">{{ row.email }}</span>
                <span class="muted">{{ row.organizationName }}</span>
              </span>
              <span class="badge">{{ ROLE_LABELS[row.role] ?? row.role }}</span>
            </button>

            <form
              v-if="selected?.adminId === row.adminId && selected?.organizationId === row.organizationId"
              class="start-form"
              @submit.prevent="startSession"
            >
              <label class="label" for="support-reason">Motivo (ticket o descripción)</label>
              <textarea
                id="support-reason"
                v-model="reason"
                class="input"
                rows="2"
                maxlength="500"
                placeholder="Ej. Ticket #123: el cliente no ve sus pases en Apple Wallet"
              />

              <div class="modes">
                <label class="mode">
                  <input v-model="mode" type="radio" value="read_only" />
                  Solo lectura
                </label>
                <label class="mode" :class="{ 'mode-disabled': !supportStore.isSuperadmin }">
                  <input v-model="mode" type="radio" value="full" :disabled="!supportStore.isSuperadmin" />
                  Acceso completo <span v-if="!supportStore.isSuperadmin" class="muted">(solo superadmin)</span>
                </label>
              </div>

              <div v-if="startError" class="error">{{ startError }}</div>

              <div class="row-actions">
                <button type="submit" class="btn-primary" :disabled="!canStart">
                  {{ starting ? 'Entrando…' : 'Entrar como este usuario' }}
                </button>
                <span class="muted small">La sesión dura 45 minutos.</span>
              </div>
            </form>
          </li>
        </ul>
      </section>
    </div>
  </div>
</template>

<style scoped>
.support-page {
  min-height: 100vh;
  background: var(--bg-page);
  padding: 32px 16px;
  color: var(--text-ink);
}
.support-container {
  max-width: 760px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.support-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}
.support-header h1 {
  font-size: 24px;
  font-weight: 800;
  letter-spacing: -0.01em;
  margin: 2px 0 6px;
}
.eyebrow {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #7c3aed;
}
.muted { color: var(--text-muted); font-size: 13px; }
.small { font-size: 12px; }
.error { color: var(--danger); font-size: 13px; }
.hint { margin-top: 10px; }

.card {
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: 14px;
  padding: 20px;
}
.active-card { border-color: #7c3aed; }
.active-title { font-weight: 700; margin-bottom: 4px; }

.label {
  display: block;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-muted);
  margin-bottom: 6px;
}
.input {
  width: 100%;
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--bg-field);
  color: var(--text-ink);
  font-size: 14px;
  font-family: inherit;
  resize: vertical;
}
.input:focus { outline: 2px solid #7c3aed; outline-offset: -1px; }

.results {
  list-style: none;
  margin: 14px 0 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.result {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: transparent;
  color: inherit;
  text-align: left;
  cursor: pointer;
  font-family: inherit;
}
.result:hover { background: var(--bg-subtle); }
.result-selected { border-color: #7c3aed; background: var(--bg-subtle); }
.result-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.result-email { font-weight: 600; font-size: 14px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.badge {
  flex-shrink: 0;
  font-size: 11px;
  font-weight: 600;
  padding: 3px 8px;
  border-radius: 999px;
  background: var(--bg-field);
  color: var(--text-muted);
}

.start-form {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 14px 12px 6px;
}
.modes { display: flex; gap: 16px; flex-wrap: wrap; font-size: 13px; }
.mode { display: flex; align-items: center; gap: 6px; cursor: pointer; }
.mode-disabled { opacity: 0.6; cursor: default; }

.row-actions { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; margin-top: 12px; }
.start-form .row-actions { margin-top: 0; }
.btn-primary, .btn-ghost {
  padding: 10px 16px;
  border-radius: 10px;
  font-size: 13px;
  font-weight: 700;
  font-family: inherit;
  cursor: pointer;
}
.btn-primary { background: #7c3aed; color: #fff; border: none; }
.btn-ghost { background: transparent; color: var(--text-ink); border: 1px solid var(--border); }
.btn-primary:disabled, .btn-ghost:disabled { opacity: 0.5; cursor: default; }
</style>
