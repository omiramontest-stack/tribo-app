<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useBillingStore } from '@/app/stores/billing/BillingStore'
import { useOrganizationStore } from '@/app/stores/organization/OrganizationStore'
import { useAuthStore } from '@/app/stores/auth/AuthStore'
import { useToast } from '@/app/composables/useToast'
import { ApiError } from '@/infrastructure/http/ApiClient'
import type { SmsPack } from '@/app/stores/billing/BillingStore'
import { SHARED_PLAN_ERRORS } from '@/domain/billing/entities/SharedPlan'
import BillingHero from '@/app/components/Billing/BillingHero.vue'
import PlanUsagePanel from '@/app/components/Billing/PlanUsagePanel.vue'
import PlanComparison from '@/app/components/Billing/PlanComparison.vue'
import SmsPacksSection from '@/app/components/Billing/SmsPacksSection.vue'
import BillingFaq from '@/app/components/Billing/BillingFaq.vue'

const billingStore = useBillingStore()
const orgStore = useOrganizationStore()
const authStore = useAuthStore()
const toast = useToast()
const { activeOrgId } = storeToRefs(orgStore)

const fetching = ref(false)
const redirecting = ref<string | null>(null)
const showEmailVerifyModal = ref(false)
const resendingVerification = ref(false)

// ── Error guards ──────────────────────────────────────────────────────────────

function isEmailNotVerified(e: unknown): boolean {
  return e instanceof ApiError && e.status === 403 && (e.body as { error?: string })?.error === 'EMAIL_NOT_VERIFIED'
}
function isAlreadySubscribed(e: unknown): boolean {
  return e instanceof ApiError && e.status === 409 && (e.body as { error?: string })?.error === 'ALREADY_SUBSCRIBED'
}
function isNoCustomer(e: unknown): boolean {
  return e instanceof ApiError && e.status === 404 && (e.body as { error?: string })?.error === 'NO_CUSTOMER'
}
function isIncludedInOtherPlan(e: unknown): boolean {
  return e instanceof ApiError && e.status === 409 && (e.body as { error?: string })?.error === SHARED_PLAN_ERRORS.includedInSharedPlan
}
function handleBillingError(e: unknown): void {
  if (isEmailNotVerified(e)) { showEmailVerifyModal.value = true; return }
  if (isIncludedInOtherPlan(e)) { toast.show(managedByLabel.value, 'error'); return }
  toast.show('Error al procesar. Intenta de nuevo.', 'error')
}

// ── Return from Stripe ────────────────────────────────────────────────────────

onMounted(async () => {
  const params = new URLSearchParams(window.location.search)
  const hasSuccess = params.get('success') === 'true'
  const hasCancelled = params.get('cancelled') === 'true'

  // Clean query params without triggering a navigation/reload
  if (hasSuccess || hasCancelled) {
    window.history.replaceState({}, '', window.location.pathname)
  }

  if (hasSuccess) {
    // Give Stripe's webhook up to 2 s to land before refreshing
    await new Promise<void>(resolve => setTimeout(resolve, 2000))
    try { await billingStore.fetchStatus() } catch { /* best-effort */ }
    toast.show('¡Plan actualizado exitosamente!', 'success')
  } else if (hasCancelled) {
    toast.show('Pago cancelado. Tu plan no cambió.', 'error')
  }
})

// ── Load data when org changes ────────────────────────────────────────────────

watch(
  activeOrgId,
  async (id) => {
    if (!id) return
    fetching.value = true
    try {
      await Promise.all([
        billingStore.fetchStatus(),
        billingStore.fetchPlans(),
        billingStore.fetchSmsPacks(),
      ])
    } catch {
      toast.show('Error al cargar datos de facturación.', 'error')
    } finally {
      fetching.value = false
    }
  },
  { immediate: true },
)

// ── Core redirect helpers (with cascade error handling) ───────────────────────

async function redirectToCheckout(planSlug: string): Promise<void> {
  try {
    const url = await billingStore.checkout(planSlug)
    window.location.href = url
  } catch (e) {
    // 409 ALREADY_SUBSCRIBED → cascade to portal
    if (isAlreadySubscribed(e)) return redirectToPortal()
    throw e
  }
}

async function redirectToPortal(): Promise<void> {
  try {
    const url = await billingStore.openPortal()
    window.location.href = url
  } catch (e) {
    // 404 NO_CUSTOMER → cascade to checkout (base plan)
    if (isNoCustomer(e)) return redirectToCheckout('base')
    throw e
  }
}

// ── Central plan action (the decision function) ───────────────────────────────

/**
 * Main entry point for any plan CTA.
 * 1. Fetches fresh status
 * 2. isActive → portal (Stripe handles proration / upgrade / cancel)
 * 3. !isActive → checkout with targetPlanSlug
 */
async function handlePlanAction(targetPlanSlug: string): Promise<void> {
  if (redirecting.value || billingStore.isIncludedInSharedPlan) return
  redirecting.value = targetPlanSlug
  try {
    await billingStore.fetchStatus()                   // fresh status
    if (billingStore.status?.isActive) {
      await redirectToPortal()
    } else {
      await redirectToCheckout(targetPlanSlug)
    }
  } catch (e) {
    redirecting.value = null
    handleBillingError(e)
  }
}

// ── Plan compartido ───────────────────────────────────────────────────────────

/** Un negocio incluido en el plan de otro no contrata ni administra su plan. */
const managedByLabel = computed(() => `Lo administra ${billingStore.sharedPlan?.payerName ?? 'el negocio principal'}`)

// ── Acción principal del hero ─────────────────────────────────────────────────

const PLANS_SECTION_ID = 'plans'
const SMS_SECTION_ID = 'sms-credits'
const UPGRADE_PLAN_SLUG = 'pro'
const REACTIVATE_PLAN_SLUG = 'base'

function scrollToSection(id: string): void {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

type PrimaryAction =
  | { kind: 'checkout'; label: string; slug: string }
  | { kind: 'portal'; label: string }
  | { kind: 'scroll'; label: string; target: string }

const primaryAction = computed<PrimaryAction>(() => {
  const s = billingStore.status
  if (s?.gracePeriod) return { kind: 'checkout', label: 'Reactivar suscripción', slug: REACTIVATE_PLAN_SLUG }
  if (s?.isActive && !s.trialInfo) {
    return s.plan?.slug === UPGRADE_PLAN_SLUG
      ? { kind: 'portal', label: 'Facturas y método de pago' }
      : { kind: 'checkout', label: 'Subir a Pro', slug: UPGRADE_PLAN_SLUG }
  }
  return { kind: 'scroll', label: 'Elegir un plan', target: PLANS_SECTION_ID }
})

const canManage = computed(() => Boolean(billingStore.status?.isActive || billingStore.status?.gracePeriod))
/** El portal ya es la acción principal: no repetirlo como secundaria. */
const showManage = computed(() => canManage.value && primaryAction.value.kind !== 'portal')

async function openPortal(): Promise<void> {
  if (redirecting.value) return
  redirecting.value = 'portal'
  try {
    await redirectToPortal()
  } catch (e) {
    redirecting.value = null
    handleBillingError(e)
  }
}

function handlePrimary(): void {
  const action = primaryAction.value
  if (action.kind === 'scroll') scrollToSection(action.target)
  else if (action.kind === 'portal') void openPortal()
  else void handlePlanAction(action.slug)
}

/** Plan que permite varios negocios, para sugerirlo desde el panel de uso. */
const multiBusinessPlanName = computed(
  () => billingStore.plans.find(p => (p.maxOrganizations ?? 0) > 1)?.name ?? null,
)

// ── SMS credits buy ───────────────────────────────────────────────────────────

async function handleBuyCredits(pack: SmsPack): Promise<void> {
  if (redirecting.value) return
  redirecting.value = pack.id
  try {
    const url = await billingStore.buyCredits(pack.id)
    window.location.href = url
  } catch (e) {
    redirecting.value = null
    if (isEmailNotVerified(e)) { showEmailVerifyModal.value = true; return }
    toast.show('Error al procesar el pago. Intenta de nuevo.', 'error')
  }
}

// ── Email verification ────────────────────────────────────────────────────────

async function handleResendVerification(): Promise<void> {
  resendingVerification.value = true
  try {
    await authStore.resendVerification()
    toast.show('Email de verificación reenviado. Revisa tu bandeja.', 'success')
    showEmailVerifyModal.value = false
  } catch {
    toast.show('No se pudo reenviar. Intenta de nuevo.', 'error')
  } finally {
    resendingVerification.value = false
  }
}
</script>

<template>
  <div class="billing">
    <!-- Cabecera: plan actual y acción principal -->
    <div v-if="fetching" class="sk sk-hero" />
    <BillingHero
      v-else-if="billingStore.status"
      :status="billingStore.status"
      :included-in-shared-plan="billingStore.isIncludedInSharedPlan"
      :managed-by-label="managedByLabel"
      :primary-label="primaryAction.label"
      :can-manage="showManage"
      :busy="redirecting !== null"
      @primary="handlePrimary"
      @manage="openPortal"
    />

    <!-- Uso: wallets compartidas entre negocios, negocios y SMS -->
    <div v-if="fetching" class="sk-row">
      <div v-for="i in 3" :key="i" class="sk sk-card" />
    </div>
    <PlanUsagePanel
      v-else-if="billingStore.status"
      :usage="billingStore.usage"
      :shared-plan="billingStore.sharedPlan"
      :active-organization-id="activeOrgId"
      :sms-credits="billingStore.status.smsCredits"
      :multi-business-plan-name="multiBusinessPlanName"
      @buy-sms="scrollToSection(SMS_SECTION_ID)"
      @upgrade="handlePlanAction(UPGRADE_PLAN_SLUG)"
    />

    <!-- Planes -->
    <section :id="PLANS_SECTION_ID" class="anchor">
      <div v-if="fetching" class="sk-row">
        <div v-for="i in 2" :key="i" class="sk sk-plan" />
      </div>
      <PlanComparison
        v-else-if="billingStore.plans.length"
        :plans="billingStore.plans"
        :status="billingStore.status"
        :usage="billingStore.usage"
        :shared-plan="billingStore.sharedPlan"
        :included-in-shared-plan="billingStore.isIncludedInSharedPlan"
        :busy-slug="redirecting"
        @select="handlePlanAction"
      />
      <div v-else class="empty">No hay planes disponibles en este momento.</div>
    </section>

    <!-- Créditos SMS -->
    <div v-if="fetching" class="sk-row">
      <div v-for="i in 3" :key="i" class="sk sk-card" />
    </div>
    <SmsPacksSection
      v-else-if="billingStore.smsPacks.length"
      class="anchor"
      :packs="billingStore.smsPacks"
      :busy-id="redirecting"
      @buy="handleBuyCredits"
    />

    <BillingFaq v-if="!fetching" />
  </div>

  <!-- ── Modal: email no verificado ────────────────────────────────────────── -->
  <Teleport to="body">
    <div
      v-if="showEmailVerifyModal"
      style="position: fixed; inset: 0; background: var(--overlay); display: flex; align-items: center; justify-content: center; z-index: 9999; padding: 16px;"
      @click.self="showEmailVerifyModal = false"
    >
      <div style="background: var(--bg-surface); border-radius: 16px; padding: 28px 28px 24px; max-width: 400px; width: 100%; box-shadow: 0 20px 60px var(--overlay);">
        <div style="display: flex; align-items: flex-start; gap: 14px; margin-bottom: 18px;">
          <div style="flex-shrink: 0; width: 40px; height: 40px; border-radius: 10px; background: var(--warning-bg); display: flex; align-items: center; justify-content: center;">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--warning)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
              <polyline points="22,6 12,13 2,6"/>
            </svg>
          </div>
          <div>
            <p style="font-size: 15px; font-weight: 700; color: var(--text-ink); margin: 0 0 4px;">Verifica tu correo</p>
            <p style="font-size: 13px; color: var(--text-muted); margin: 0; line-height: 1.5;">
              Debes verificar tu correo electrónico antes de realizar pagos.
              Revisa tu bandeja de entrada o reenvía el email de verificación.
            </p>
          </div>
        </div>
        <div style="display: flex; gap: 8px; justify-content: flex-end;">
          <button
            style="padding: 9px 16px; border-radius: 8px; border: 1.5px solid var(--border); background: var(--bg-surface); font-size: 13px; font-weight: 600; color: var(--text-muted); cursor: pointer; font-family: inherit;"
            @click="showEmailVerifyModal = false"
          >
            Cerrar
          </button>
          <button
            :disabled="resendingVerification"
            style="padding: 9px 18px; border-radius: 8px; border: none; background: var(--primary); font-size: 13px; font-weight: 700; color: var(--bg-surface); cursor: pointer; transition: opacity 0.15s; font-family: inherit;"
            :style="resendingVerification ? { opacity: '0.6', cursor: 'not-allowed' } : {}"
            @click="handleResendVerification"
          >
            {{ resendingVerification ? 'Enviando…' : 'Reenviar verificación' }}
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.billing {
  display: flex;
  flex-direction: column;
  gap: 32px;
  max-width: 1040px;
}
/* Que el scroll a una sección no quede debajo de la barra superior. */
.anchor { scroll-margin-top: 24px; }

.sk-row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 14px;
}
.sk {
  border-radius: 16px;
  border: 1px solid var(--border);
  background: var(--bg-surface);
  animation: pulse 1.5s infinite;
}
.sk-hero { height: 168px; background: var(--bg-field); }
.sk-card { height: 132px; }
.sk-plan { height: 380px; }

.empty {
  padding: 32px;
  border-radius: 14px;
  border: 1px solid var(--border);
  background: var(--bg-surface);
  text-align: center;
  font-size: 13px;
  color: var(--text-muted);
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50%      { opacity: 0.5; }
}
</style>
