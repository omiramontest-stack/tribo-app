<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/app/stores/auth/AuthStore'
import { useOrganizationStore } from '@/app/stores/organization/OrganizationStore'
import { useToast } from '@/app/composables/useToast'
import { organizationArchiveErrorMessage } from '@/application/organization/error/OrganizationArchiveErrors'
import type { Organization } from '@/domain/organization/entities/Organization'
import type { ArchivedOrganization } from '@/domain/organization/entities/ArchivedOrganization'

/**
 * Negocios archivados del dueño con el plazo que les queda. Restaurar los devuelve tal
 * como estaban; pasada la gracia solo el equipo de Tribo puede recuperarlos.
 */
const router = useRouter()
const authStore = useAuthStore()
const orgStore = useOrganizationStore()
const toast = useToast()

const restoringId = ref<string | null>(null)
const restored = ref<Organization | null>(null)

const dateFormat = new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium' })
const formatDate = (iso: string) => dateFormat.format(new Date(iso))

onMounted(() => { orgStore.fetchArchivedOrganizations().catch(() => {}) })

function daysLeftLabel(org: ArchivedOrganization): string {
  return org.daysLeftToRestore === 1 ? 'Queda 1 día para restaurarlo' : `Quedan ${org.daysLeftToRestore} días para restaurarlo`
}

async function restore(org: ArchivedOrganization) {
  if (restoringId.value) return
  restoringId.value = org.id
  try {
    restored.value = await orgStore.restoreOrganization(org.id)
    toast.show(`${org.name} está de vuelta.`, 'success')
  } catch (e) {
    toast.show(organizationArchiveErrorMessage(e, 'No se pudo restaurar el negocio. Intenta de nuevo.'), 'error', 5000)
  } finally {
    restoringId.value = null
  }
}

async function enter(org: Organization) {
  await authStore.switchOrg(org)
  await router.push({ name: 'Dashboard' })
}
</script>

<template>
  <section v-if="orgStore.archivedOrganizations.length || restored" class="arp" aria-labelledby="arp-title">
    <div>
      <h2 id="arp-title" class="arp-title">Negocios archivados</h2>
      <p class="arp-sub">Restáuralos tal como estaban: wallets, pases, equipo y saldos.</p>
    </div>

    <p v-if="restored" class="arp-restored" role="status">
      <span><strong>{{ restored.name }}</strong> se restauró. Vuelve a conectar WhatsApp si lo usabas.</span>
      <button type="button" class="arp-link" @click="enter(restored)">Entrar</button>
    </p>

    <ul class="arp-list">
      <li v-for="org in orgStore.archivedOrganizations" :key="org.id" class="arp-item">
        <div class="arp-item-copy">
          <p class="arp-name">{{ org.name }}</p>
          <p class="arp-meta">
            Archivado el {{ formatDate(org.archivedAt) }} ·
            <template v-if="org.canRestore">{{ daysLeftLabel(org) }}</template>
            <template v-else>El plazo terminó: escríbenos y lo recuperamos por ti</template>
          </p>
        </div>
        <button
          v-if="org.canRestore"
          type="button"
          class="arp-btn"
          :disabled="restoringId !== null"
          v-write
          @click="restore(org)"
        >{{ restoringId === org.id ? 'Restaurando…' : 'Restaurar' }}</button>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.arp {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 20px 24px;
  border-radius: 14px;
  border: 1px solid var(--border);
  background: var(--bg-surface);
}
.arp-title { margin: 0 0 3px; font-size: 15px; font-weight: 700; color: var(--text-ink); }
.arp-sub { margin: 0; font-size: 12.5px; color: var(--text-muted); }

.arp-restored {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin: 0;
  padding: 10px 12px;
  border-radius: 10px;
  background: var(--success-bg);
  font-size: 13px;
  color: var(--text-medium);
}
.arp-link {
  flex-shrink: 0;
  padding: 0;
  border: none;
  background: none;
  font: inherit;
  font-weight: 700;
  color: var(--primary);
  text-decoration: underline;
  cursor: pointer;
}

.arp-list { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; }
.arp-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 0;
  border-top: 1px solid var(--bg-subtle);
}
.arp-item-copy { min-width: 0; }
.arp-name { margin: 0; font-size: 14px; font-weight: 600; color: var(--text-ink); }
.arp-meta { margin: 2px 0 0; font-size: 12px; color: var(--text-muted); }
.arp-btn {
  flex-shrink: 0;
  padding: 8px 14px;
  border-radius: 9px;
  border: 1.5px solid var(--border);
  background: var(--bg-surface);
  font: inherit;
  font-size: 13px;
  font-weight: 700;
  color: var(--text-ink);
  cursor: pointer;
}
.arp-btn:hover:not(:disabled) { border-color: var(--primary); }
.arp-btn:disabled { opacity: 0.5; cursor: not-allowed; }
</style>
