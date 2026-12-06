<script setup lang="ts">
import { ref, watch } from 'vue'
import { useSupportStore } from '@/app/stores/support/SupportStore'
import { useToast } from '@/app/composables/useToast'
import type { OrganizationSupportAccess, SupportAccessLogEntry } from '@/domain/support/entities/SupportSession'

const props = defineProps<{ organizationId: string | null }>()

const supportStore = useSupportStore()
const toast = useToast()

const access = ref<OrganizationSupportAccess | null>(null)
const loading = ref(false)
const loadError = ref(false)
const saving = ref(false)

async function load(orgId: string | null) {
  if (!orgId) return
  loading.value = true
  loadError.value = false
  try {
    access.value = await supportStore.getOrganizationAccess(orgId)
  } catch {
    loadError.value = true
  } finally {
    loading.value = false
  }
}

watch(() => props.organizationId, load, { immediate: true })

async function toggle() {
  if (!access.value || !props.organizationId || saving.value) return
  const next = !access.value.allowSupportAccess
  saving.value = true
  try {
    access.value.allowSupportAccess = await supportStore.updateOrganizationAccess(props.organizationId, next)
    toast.show(next ? 'Acceso de soporte activado.' : 'Acceso de soporte desactivado.', 'success')
    if (!next) await load(props.organizationId)
  } catch {
    toast.show('No se pudo actualizar el acceso de soporte.', 'error')
  } finally {
    saving.value = false
  }
}

const dateFormat = new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium', timeStyle: 'short' })

function formatDate(iso: string) {
  return dateFormat.format(new Date(iso))
}

function durationLabel(entry: SupportAccessLogEntry): string {
  const end = entry.endedAt ?? (new Date(entry.expiresAt) < new Date() ? entry.expiresAt : null)
  if (!end) return 'En curso'
  const minutes = Math.max(1, Math.round((new Date(end).getTime() - new Date(entry.startedAt).getTime()) / 60_000))
  return `${minutes} min`
}
</script>

<template>
  <div class="sap">
    <section class="sap-card">
      <div class="sap-row">
        <div class="sap-copy">
          <h2 class="sap-title">Acceso del equipo de Tribo</h2>
          <p class="sap-sub">
            Permite que el equipo de soporte de Tribo vea tu cuenta para ayudarte. Cada acceso tiene un motivo,
            dura máximo 45 minutos y queda registrado abajo.
          </p>
        </div>
        <button
          v-if="access"
          type="button"
          role="switch"
          class="sap-switch"
          :class="{ 'is-on': access.allowSupportAccess }"
          :aria-checked="access.allowSupportAccess"
          :disabled="!access.canManage || saving"
          :title="access.canManage ? '' : 'Solo el dueño o un admin puede cambiar esto'"
          v-write
          @click="toggle"
        >
          <span class="sap-switch__knob" />
        </button>
      </div>
      <p v-if="access && !access.canManage" class="sap-note">Solo el dueño o un admin de la organización puede cambiar este ajuste.</p>
    </section>

    <section class="sap-card">
      <h3 class="sap-title sap-title--sm">Historial de accesos</h3>

      <p v-if="loading" class="sap-sub">Cargando…</p>
      <p v-else-if="loadError" class="sap-sub">No se pudo cargar el historial.</p>
      <p v-else-if="!access?.sessions.length" class="sap-sub">El equipo de Tribo no ha accedido a tu cuenta.</p>

      <div v-else class="sap-table-wrap">
        <table class="sap-table">
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Equipo Tribo</th>
              <th>Como usuario</th>
              <th>Motivo</th>
              <th>Acceso</th>
              <th>Duración</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="entry in access.sessions" :key="entry.id">
              <td class="nowrap">{{ formatDate(entry.startedAt) }}</td>
              <td>{{ entry.staffEmail }}</td>
              <td>{{ entry.targetEmail }}</td>
              <td class="sap-reason">{{ entry.reason }}</td>
              <td class="nowrap">
                <span class="sap-badge" :class="{ 'sap-badge--full': entry.mode === 'full' }">
                  {{ entry.mode === 'full' ? 'Completo' : 'Solo lectura' }}
                </span>
              </td>
              <td class="nowrap">{{ durationLabel(entry) }} · {{ entry.requestCount }} acciones</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>

<style scoped>
.sap { display: flex; flex-direction: column; gap: 16px; }
.sap-card {
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: 14px;
  padding: 20px;
}
.sap-row { display: flex; align-items: flex-start; gap: 16px; }
.sap-copy { flex: 1; min-width: 0; }
.sap-title { font-size: 15px; font-weight: 700; color: var(--text-ink); margin: 0 0 4px; }
.sap-title--sm { font-size: 14px; margin-bottom: 12px; }
.sap-sub { font-size: 13px; color: var(--text-muted); line-height: 1.6; margin: 0; }
.sap-note { font-size: 12px; color: var(--text-muted); margin: 12px 0 0; }

.sap-switch {
  flex-shrink: 0;
  width: 44px;
  height: 26px;
  border-radius: 999px;
  border: none;
  padding: 3px;
  background: var(--border);
  cursor: pointer;
  transition: background 0.15s;
}
.sap-switch.is-on { background: var(--primary); }
.sap-switch:disabled { cursor: not-allowed; opacity: 0.6; }
.sap-switch__knob {
  display: block;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.2);
  transition: transform 0.15s;
}
.sap-switch.is-on .sap-switch__knob { transform: translateX(18px); }

.sap-table-wrap { overflow-x: auto; }
.sap-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.sap-table th {
  text-align: left;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--text-muted);
  padding: 8px 10px;
  border-bottom: 1px solid var(--border);
}
.sap-table td {
  padding: 10px;
  border-bottom: 1px solid var(--border);
  color: var(--text-ink);
  vertical-align: top;
}
.sap-reason { min-width: 220px; color: var(--text-medium, var(--text-ink)); }
.nowrap { white-space: nowrap; }
.sap-badge {
  font-size: 11px;
  font-weight: 600;
  padding: 3px 8px;
  border-radius: 999px;
  background: var(--bg-subtle);
  color: var(--text-muted);
}
.sap-badge--full { background: var(--warning-bg); color: var(--warning); }
</style>
