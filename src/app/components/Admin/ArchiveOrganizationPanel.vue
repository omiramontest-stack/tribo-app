<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useOrganizationStore } from '@/app/stores/organization/OrganizationStore'
import { useBillingStore } from '@/app/stores/billing/BillingStore'
import { useToast } from '@/app/composables/useToast'
import { ARCHIVE_GRACE_DAYS, MAX_ARCHIVE_REASON_LENGTH, matchesConfirmationName } from '@/domain/organization/archive'
import { organizationArchiveErrorMessage } from '@/application/organization/error/OrganizationArchiveErrors'
import type { Organization } from '@/domain/organization/entities/Organization'

/**
 * Zona de peligro: archivar el negocio activo (solo el dueño). Explica qué pasa con el
 * equipo, la suscripción y los pases de los clientes, y pide escribir el nombre.
 */
const props = defineProps<{ organization: Pick<Organization, 'id' | 'name'> }>()

const router = useRouter()
const orgStore = useOrganizationStore()
const billingStore = useBillingStore()
const toast = useToast()

const open = ref(false)
const confirmation = ref('')
const reason = ref('')
const archiving = ref(false)
const error = ref('')
const confirmInput = ref<HTMLInputElement | null>(null)

const sharedPlan = computed(() => billingStore.sharedPlan)
/** Negocios cuyo plan paga este: hay que archivarlos antes (si no, se quedan sin servicio). */
const includedBusinesses = computed(() =>
  sharedPlan.value?.isPayer ? sharedPlan.value.organizations.filter(o => !o.isPayer).map(o => o.name) : [])
const isBlocked = computed(() => includedBusinesses.value.length > 0)
const isIncluded = computed(() => billingStore.isIncludedInSharedPlan)
const confirmed = computed(() => matchesConfirmationName(props.organization.name, confirmation.value))

async function openModal() {
  confirmation.value = ''
  reason.value = ''
  error.value = ''
  open.value = true
  // El plan compartido pudo cambiar; la API lo valida de todos modos al archivar.
  billingStore.fetchStatus().catch(() => {})
  await nextTick()
  confirmInput.value?.focus()
}

function close() {
  if (!archiving.value) open.value = false
}

async function archive() {
  if (!confirmed.value || isBlocked.value || archiving.value) return
  archiving.value = true
  error.value = ''
  try {
    await orgStore.archiveActiveOrg({ confirmationName: confirmation.value, reason: reason.value || null })
    open.value = false
    toast.show(`${props.organization.name} quedó archivado. Puedes restaurarlo durante ${ARCHIVE_GRACE_DAYS} días.`, 'success', 5000)
    await router.push({ name: 'Dashboard' })
  } catch (e) {
    error.value = organizationArchiveErrorMessage(e, 'No se pudo archivar el negocio. Intenta de nuevo.')
  } finally {
    archiving.value = false
  }
}
</script>

<template>
  <section class="aop" aria-labelledby="aop-title">
    <div class="aop-copy">
      <h2 id="aop-title" class="aop-title">Archivar negocio</h2>
      <p class="aop-sub">
        Deja de estar disponible para ti y tu equipo. No se borra nada: puedes restaurarlo durante
        {{ ARCHIVE_GRACE_DAYS }} días.
      </p>
    </div>
    <button type="button" class="aop-btn-outline" v-write @click="openModal">Archivar…</button>
  </section>

  <Teleport to="body">
    <Transition name="aop-fade">
      <div v-if="open" class="aop-backdrop" @click.self="close" @keydown.esc="close">
        <div class="aop-modal" role="dialog" aria-modal="true" aria-labelledby="aop-modal-title">
          <h3 id="aop-modal-title" class="aop-modal-title">Archivar {{ organization.name }}</h3>

          <div v-if="isBlocked" class="aop-blocked" role="alert">
            Este negocio paga el plan de <strong>{{ includedBusinesses.join(', ') }}</strong>.
            Archívalos primero para no dejarlos sin servicio.
          </div>

          <template v-else>
            <ul class="aop-list">
              <li>Tu equipo ya no podrá entrar ni escanear pases de este negocio.</li>
              <li v-if="isIncluded">Se libera su lugar en el plan de {{ sharedPlan?.payerName }}.</li>
              <li v-else>Tu suscripción no se renovará: sigue vigente hasta el final del periodo pagado y no habrá cargos nuevos.</li>
              <li>Se cancelan las campañas programadas y se desconecta WhatsApp.</li>
              <li>
                Los pases de tus clientes siguen en su teléfono {{ ARCHIVE_GRACE_DAYS }} días; después se marcan como
                anulados.
              </li>
              <li>Puedes restaurarlo tal como está desde Ajustes durante {{ ARCHIVE_GRACE_DAYS }} días.</li>
            </ul>

            <label class="aop-field">
              <span class="aop-label">¿Por qué lo archivas? <span class="aop-optional">(opcional)</span></span>
              <textarea v-model="reason" class="aop-input aop-textarea" rows="2" :maxlength="MAX_ARCHIVE_REASON_LENGTH" />
            </label>

            <label class="aop-field">
              <span class="aop-label">Escribe <strong>{{ organization.name }}</strong> para confirmar</span>
              <input
                ref="confirmInput"
                v-model="confirmation"
                class="aop-input"
                type="text"
                autocomplete="off"
                spellcheck="false"
                @keydown.enter.prevent="archive"
              />
            </label>
          </template>

          <p v-if="error" class="aop-error" role="alert">{{ error }}</p>

          <div class="aop-actions">
            <button type="button" class="aop-btn-cancel" :disabled="archiving" @click="close">Cancelar</button>
            <button
              v-if="!isBlocked"
              type="button"
              class="aop-btn-danger"
              :disabled="!confirmed || archiving"
              v-write
              @click="archive"
            >{{ archiving ? 'Archivando…' : 'Archivar negocio' }}</button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.aop {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 20px 24px;
  border-radius: 14px;
  border: 1px solid color-mix(in srgb, var(--danger) 35%, var(--border));
  background: var(--bg-surface);
}
.aop-title { margin: 0 0 3px; font-size: 15px; font-weight: 700; color: var(--text-ink); }
.aop-sub { margin: 0; font-size: 12.5px; color: var(--text-muted); line-height: 1.5; }
.aop-btn-outline {
  flex-shrink: 0;
  padding: 9px 16px;
  border-radius: 9px;
  border: 1.5px solid var(--danger);
  background: transparent;
  font: inherit;
  font-size: 13px;
  font-weight: 700;
  color: var(--danger);
  cursor: pointer;
  transition: background 0.15s;
}
.aop-btn-outline:hover { background: var(--danger-bg); }

.aop-backdrop {
  position: fixed;
  inset: 0;
  z-index: 9100;
  display: grid;
  place-items: center;
  padding: 16px;
  background: var(--overlay);
}
.aop-modal {
  width: 100%;
  max-width: 460px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 24px;
  border-radius: 18px;
  background: var(--bg-surface);
  box-shadow: 0 20px 60px rgb(15 27 20 / 0.2);
}
.aop-modal-title { margin: 0; font-size: 17px; font-weight: 700; color: var(--text-ink); }
.aop-list { margin: 0; padding-left: 18px; display: flex; flex-direction: column; gap: 6px; font-size: 13px; line-height: 1.5; color: var(--text-medium); }
.aop-blocked { padding: 12px 14px; border-radius: 10px; background: var(--warning-bg); font-size: 13px; line-height: 1.5; color: var(--text-medium); }

.aop-field { display: flex; flex-direction: column; gap: 6px; }
.aop-label { font-size: 12px; font-weight: 600; color: var(--text-medium); }
.aop-optional { font-weight: 400; color: var(--text-muted); }
.aop-input {
  width: 100%;
  box-sizing: border-box;
  padding: 10px 12px;
  border-radius: 9px;
  border: 1.5px solid var(--border);
  background: var(--bg-surface);
  font: inherit;
  font-size: 13.5px;
  color: var(--text-ink);
  outline: none;
}
.aop-input:focus { border-color: var(--danger); box-shadow: 0 0 0 3px var(--danger-bg); }
.aop-textarea { resize: vertical; min-height: 56px; }
.aop-error { margin: 0; font-size: 12.5px; color: var(--danger); }

.aop-actions { display: flex; gap: 10px; }
.aop-btn-cancel,
.aop-btn-danger {
  flex: 1;
  padding: 11px 16px;
  border-radius: 9px;
  font: inherit;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
}
.aop-btn-cancel { border: 1.5px solid var(--border); background: var(--bg-surface); color: var(--text-medium); }
.aop-btn-danger { border: none; background: var(--danger); color: var(--bg-surface); }
.aop-btn-danger:disabled,
.aop-btn-cancel:disabled { opacity: 0.5; cursor: not-allowed; }

.aop-fade-enter-active, .aop-fade-leave-active { transition: opacity 0.2s ease; }
.aop-fade-enter-from, .aop-fade-leave-to { opacity: 0; }
@media (max-width: 520px) { .aop { flex-direction: column; align-items: stretch; } }
@media (prefers-reduced-motion: reduce) { .aop-fade-enter-active, .aop-fade-leave-active { transition: none; } }
</style>
