<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import WalletPassPreview from '@/app/components/Wallet/WalletPassPreview.vue'
import ImageUploadField from '@/app/components/Shared/ImageUploadField.vue'
import { ONBOARDING_STAMP_ICON_IDS, useOnboardingWizard, WIZARD_STEPS, type WizardStep } from '@/app/composables/useOnboardingWizard'
import { useWalletCreateModal } from '@/app/composables/useWalletCreateModal'
import { COUNTRIES } from '@/app/config/countries'
import { INDUSTRIES } from '@/app/config/industries'
import BrandPalettePicker from '@/app/components/Wallet/BrandPalettePicker.vue'
import ArchivedOrganizationsPanel from '@/app/components/Admin/ArchivedOrganizationsPanel.vue'
import { getStampIcon } from '@/app/config/stampIcons'
import { SOCIAL_NETWORKS } from '@/app/config/socialNetworks'
import { ADD_CUSTOMER_TOUR, TOUR_QUERY_PARAM } from '@/app/config/tours'
import { isAddBusinessQuery } from '@/app/config/onboardingMode'
import { useBillingStore } from '@/app/stores/billing/BillingStore'
import { newBusinessPlanNote } from '@/domain/billing/entities/SharedPlan'
import { MAX_SOCIAL_HANDLE_LENGTH, normalizeSocialHandle, socialDisplayName } from '@/domain/wallet/socialProfiles'
import { walletTypeConfig } from '@/app/config/walletTypeConfig'
import {
  FIRST_CARD_MAX_STAMPS, FIRST_CARD_MIN_STAMPS, FIRST_CASHBACK_MAX_PERCENT, FIRST_CASHBACK_MIN_PERCENT,
  FIRST_POINTS_THRESHOLDS, FIRST_WALLET_TYPES, type FirstWalletRules, type FirstWalletType,
} from '@/application/onboarding/firstWallet'

/**
 * Bienvenida a Tribo: en 3 pasos el negocio ve su tarjeta armarse en vivo y termina con
 * su programa de lealtad listo para usar.
 */
const router = useRouter()
const billingStore = useBillingStore()
/** Negocio adicional desde el selector: mismo asistente, dentro del plan compartido. */
const addBusiness = isAddBusinessQuery(useRoute().query)
const wizard = useOnboardingWizard({ addBusiness })
const { open: openCreateWallet } = useWalletCreateModal()

type StepLabel = { title: string; subtitle: string; short: string }

const BASE_STEP_LABELS: Record<typeof WIZARD_STEPS[number], StepLabel> = {
  business: { title: 'Cuéntanos de tu negocio', subtitle: 'Así personalizamos tu programa de lealtad.', short: 'Tu negocio' },
  brand: { title: 'Dale tu estilo', subtitle: 'Tu logo y tus colores aparecen en la tarjeta de tus clientes.', short: 'Tu marca' },
  card: { title: 'Tu primera wallet', subtitle: 'Elige cómo premiar a tus clientes. Podrás cambiar todo después.', short: 'Tu wallet' },
}

const STEP_LABELS = computed<Record<typeof WIZARD_STEPS[number], StepLabel>>(() => addBusiness
  ? { ...BASE_STEP_LABELS, business: { ...BASE_STEP_LABELS.business, title: 'Agrega un negocio', subtitle: newBusinessPlanNote(billingStore.sharedPlan) } }
  : BASE_STEP_LABELS)

/** Por qué elegir cada tipo, en una línea (el resto viene de la config de tipos). */
const TYPE_PITCH: Record<FirstWalletType, string> = {
  stamps: 'Cada visita suma un sello. El favorito de cafés y restaurantes.',
  points: 'Cada compra suma puntos que se canjean por premios.',
  cashback: 'Regresa un % de cada compra como saldo para la próxima.',
}
const TYPE_OPTIONS = FIRST_WALLET_TYPES.map((value) => {
  const config = walletTypeConfig.find(t => t.value === value)
  return {
    value,
    label: config?.label ?? value,
    iconPath: config?.iconPath ?? '',
    iconBg: config?.iconBg ?? 'var(--bg-subtle)',
    iconColor: config?.iconColor ?? 'var(--text-ink)',
    pitch: TYPE_PITCH[value],
  }
})

/** Compra de ejemplo para explicar el cashback con números. */
const CASHBACK_EXAMPLE_PURCHASE = 200
/** Distancia mínima de un deslizamiento horizontal para cambiar de tipo. */
const SWIPE_THRESHOLD_PX = 40
const REWARD_PLACEHOLDER = 'Tu premio'

const nameInput = ref<HTMLInputElement | null>(null)
const heading = ref<HTMLHeadingElement | null>(null)

/** Reglas para la vista previa: si aún no hay premio escrito, se muestra un texto de ejemplo. */
const previewRules = computed<FirstWalletRules>(() => {
  const rules = wizard.walletRules.value
  return rules.type !== 'cashback' && !rules.reward ? { ...rules, reward: REWARD_PLACEHOLDER } : rules
})
const currentType = computed(() => TYPE_OPTIONS.find(t => t.value === wizard.form.walletType) ?? TYPE_OPTIONS[0])
const currentIcon = computed(() => getStampIcon(wizard.form.stampIcon))

/** Redes ya escritas: se muestran bajo la vista previa ("en el reverso"). */
const filledSocials = computed(() => SOCIAL_NETWORKS.flatMap((n) => {
  const handle = normalizeSocialHandle(wizard.form.socials[n.id])
  return handle ? [{ id: n.id, icon: n.icon, name: socialDisplayName(handle) }] : []
}))

const cashbackExample = computed(() => {
  const currency = wizard.walletRules.value.type === 'cashback' ? wizard.walletRules.value.currency : 'MXN'
  const format = (n: number) => n.toLocaleString('es-MX', { style: 'currency', currency, maximumFractionDigits: 2 })
  return `En una compra de ${format(CASHBACK_EXAMPLE_PURCHASE)}, tu cliente recibe ${format(CASHBACK_EXAMPLE_PURCHASE * wizard.form.cashbackPercent / 100)} de saldo.`
})

// ── Carrusel de tipos (flechas, teclado y deslizar) ──────────────────────────
const slideDirection = ref<'next' | 'prev'>('next')

function cycleType(delta: number) {
  slideDirection.value = delta > 0 ? 'next' : 'prev'
  wizard.cycleWalletType(delta)
}

function selectType(type: FirstWalletType) {
  const from = FIRST_WALLET_TYPES.indexOf(wizard.form.walletType)
  slideDirection.value = FIRST_WALLET_TYPES.indexOf(type) >= from ? 'next' : 'prev'
  wizard.form.walletType = type
}

let swipeStartX: number | null = null
function onSwipeStart(e: PointerEvent) { swipeStartX = e.clientX }
function onSwipeEnd(e: PointerEvent) {
  if (swipeStartX === null) return
  const dx = e.clientX - swipeStartX
  swipeStartX = null
  if (Math.abs(dx) >= SWIPE_THRESHOLD_PX) cycleType(dx < 0 ? 1 : -1)
}

// ── Íconos de sello: el elegido se mantiene visible en la tira ───────────────
const iconStrip = ref<HTMLElement | null>(null)
// Al aparecer la tira (p. ej. ícono sugerido por el giro) y al cambiar de ícono.
watch([() => wizard.form.stampIcon, iconStrip], async ([id], [prevId]) => {
  await nextTick()
  const behavior: ScrollBehavior = id === prevId ? 'auto' : 'smooth'
  iconStrip.value?.querySelector(`[data-icon="${id}"]`)?.scrollIntoView({ inline: 'center', block: 'nearest', behavior })
})

function changeCashback(delta: number) {
  wizard.form.cashbackPercent = Math.min(FIRST_CASHBACK_MAX_PERCENT, Math.max(FIRST_CASHBACK_MIN_PERCENT, wizard.form.cashbackPercent + delta))
}
const previewName = computed(() => wizard.form.organizationName.trim() || 'Tu negocio')
const isLastStep = computed(() => wizard.step.value === 'card')

onMounted(() => {
  nameInput.value?.focus()
  // El aviso del plan compartido necesita el estado de facturación (best-effort).
  if (addBusiness && !billingStore.status) billingStore.fetchStatus().catch(() => { /* sin aviso */ })
})

// Al cambiar de paso, el foco va al título (lectores de pantalla y teclado).
watch(wizard.step, async () => {
  await nextTick()
  heading.value?.focus()
})

function changeStamps(delta: number) {
  wizard.form.totalStamps = Math.min(FIRST_CARD_MAX_STAMPS, Math.max(FIRST_CARD_MIN_STAMPS, wizard.form.totalStamps + delta))
}

function primaryAction() {
  if (isLastStep.value) void wizard.finish()
  else wizard.next()
}

function goToPanel(createWallet = false) {
  router.push({ name: 'Dashboard' })
  if (createWallet) openCreateWallet()
}

function goToFirstWallet() {
  if (!wizard.createdWalletId.value) return
  router.push({ name: 'WalletDetail', params: { id: wizard.createdWalletId.value }, query: { [TOUR_QUERY_PARAM]: ADD_CUSTOMER_TOUR.id } })
}

function isCurrent(step: WizardStep) {
  return wizard.step.value === step
}
</script>

<template>
  <div class="ob" :style="{ '--ob-brand': wizard.form.primaryColor, '--ob-accent': wizard.form.accentColor }">
    <!-- ── Formulario ─────────────────────────────────────────────────── -->
    <main class="ob-main">
      <div class="ob-logo">
        <svg width="26" height="26" viewBox="0 0 40 40" fill="none" aria-hidden="true">
          <line x1="10" y1="28" x2="30" y2="28" stroke="var(--amber)" stroke-width="2"/>
          <line x1="10" y1="28" x2="20" y2="10" stroke="var(--amber)" stroke-width="2"/>
          <line x1="20" y1="10" x2="30" y2="28" stroke="var(--amber)" stroke-width="2"/>
          <circle cx="20" cy="10" r="3.5" fill="var(--amber)"/><circle cx="10" cy="28" r="3.5" fill="var(--amber)"/><circle cx="30" cy="28" r="3.5" fill="var(--amber)"/>
        </svg>
        <span>trib<span class="ob-logo-o">o</span></span>
        <button v-if="addBusiness && wizard.step.value !== 'done'" type="button" class="ob-exit" @click="goToPanel()">
          ← Volver al panel
        </button>
      </div>

      <!-- Pantalla final -->
      <section v-if="wizard.step.value === 'done'" class="ob-done" aria-live="polite">
        <div class="ob-done-badge" aria-hidden="true">
          <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>
        </div>
        <h1 ref="heading" tabindex="-1" class="ob-title">¡{{ previewName }} ya está en Tribo!</h1>
        <p class="ob-subtitle">
          <template v-if="wizard.createdWalletId.value">Tu wallet de {{ currentType.label.toLowerCase() }} está lista. Siguiente paso: dale el pase a tu primer cliente (puedes probar contigo).</template>
          <template v-else>Tu negocio está listo. En tu panel te guiamos paso a paso para lanzar tu programa.</template>
        </p>
        <p v-if="wizard.cardError.value" class="ob-warn" role="alert">{{ wizard.cardError.value }}</p>
        <div class="ob-done-actions">
          <button v-if="wizard.createdWalletId.value" type="button" class="ob-btn ob-btn--primary" @click="goToFirstWallet">
            Dar el pase a mi primer cliente →
          </button>
          <button v-else type="button" class="ob-btn ob-btn--primary" @click="goToPanel(true)">Crear mi primera wallet →</button>
          <button type="button" class="ob-btn ob-btn--ghost" @click="goToPanel()">Ir a mi panel</button>
        </div>
      </section>

      <!-- Pasos -->
      <form v-else class="ob-form" novalidate @submit.prevent="primaryAction">
        <!-- Quien archivó su único negocio llega aquí: puede restaurarlo en vez de crear otro. -->
        <ArchivedOrganizationsPanel v-if="isCurrent('business')" />

        <ol class="ob-steps" aria-label="Pasos">
          <li
            v-for="(s, i) in WIZARD_STEPS"
            :key="s"
            class="ob-step"
            :class="{ 'ob-step--on': isCurrent(s), 'ob-step--done': i < wizard.stepIndex.value }"
            :aria-current="isCurrent(s) ? 'step' : undefined"
          >
            <span class="ob-step-dot">{{ i < wizard.stepIndex.value ? '✓' : i + 1 }}</span>
            <span class="ob-step-label">{{ STEP_LABELS[s].short }}</span>
          </li>
        </ol>

        <header class="ob-head">
          <h1 ref="heading" tabindex="-1" class="ob-title">{{ STEP_LABELS[wizard.step.value as typeof WIZARD_STEPS[number]].title }}</h1>
          <p class="ob-subtitle">{{ STEP_LABELS[wizard.step.value as typeof WIZARD_STEPS[number]].subtitle }}</p>
        </header>

        <Transition name="ob-fade" mode="out-in">
          <!-- 1. Negocio -->
          <div v-if="isCurrent('business')" key="business" class="ob-fields">
            <label class="ob-field">
              <span class="ob-label">Nombre de tu negocio</span>
              <input ref="nameInput" v-model="wizard.form.organizationName" class="ob-input" type="text" placeholder="Ej. Café La Estrella" autocomplete="organization" required />
            </label>

            <fieldset class="ob-field">
              <legend class="ob-label">¿A qué se dedica?</legend>
              <div class="ob-chips">
                <button
                  v-for="ind in INDUSTRIES"
                  :key="ind.value"
                  type="button"
                  class="ob-chip"
                  :class="{ 'ob-chip--on': wizard.form.industry === ind.value }"
                  :aria-pressed="wizard.form.industry === ind.value"
                  @click="wizard.form.industry = ind.value"
                >
                  <span aria-hidden="true">{{ ind.emoji }}</span> {{ ind.label }}
                </button>
              </div>
            </fieldset>

            <div class="ob-row">
              <label class="ob-field">
                <span class="ob-label">País</span>
                <select v-model="wizard.form.countryCode" class="ob-input">
                  <option v-for="c in COUNTRIES" :key="c.code" :value="c.code">{{ c.flag }} {{ c.name }}</option>
                </select>
              </label>
              <label class="ob-field">
                <span class="ob-label">Teléfono <span class="ob-optional">(opcional)</span></span>
                <span class="ob-phone">
                  <span class="ob-dial">{{ wizard.country.value.dial }}</span>
                  <input v-model="wizard.form.phone" class="ob-input ob-input--phone" type="tel" inputmode="tel" placeholder="33 1234 5678" autocomplete="tel-national" />
                </span>
              </label>
            </div>
          </div>

          <!-- 2. Marca -->
          <div v-else-if="isCurrent('brand')" key="brand" class="ob-fields">
            <ImageUploadField v-model="wizard.form.logoUrl" label="Logo" hint="PNG o JPG con fondo transparente se ve mejor" />

            <fieldset class="ob-field">
              <legend class="ob-label">Colores</legend>
              <BrandPalettePicker v-model:primary="wizard.form.primaryColor" v-model:accent="wizard.form.accentColor" />
              <div class="ob-custom-colors">
                <label class="ob-color"><input v-model="wizard.form.primaryColor" type="color" /> Fondo</label>
                <label class="ob-color"><input v-model="wizard.form.accentColor" type="color" /> Acento</label>
              </div>
            </fieldset>

            <fieldset class="ob-field">
              <legend class="ob-label">Redes sociales <span class="ob-optional">(opcional)</span></legend>
              <span class="ob-hint">Aparecen en el reverso de tu wallet para que tus clientes te sigan.</span>
              <div class="ob-socials">
                <label v-for="network in SOCIAL_NETWORKS" :key="network.id" class="ob-social">
                  <svg class="ob-social-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" v-html="network.icon" />
                  <span class="sr-only">{{ network.label }}</span>
                  <input
                    v-model="wizard.form.socials[network.id]"
                    class="ob-input ob-input--social"
                    type="text"
                    :maxlength="MAX_SOCIAL_HANDLE_LENGTH"
                    :placeholder="`${network.label}: ${network.placeholder}`"
                    autocapitalize="none"
                    autocorrect="off"
                    spellcheck="false"
                  />
                </label>
              </div>
            </fieldset>
          </div>

          <!-- 3. Primera wallet -->
          <div v-else key="card" class="ob-fields">
            <label class="ob-toggle">
              <input v-model="wizard.form.createCard" type="checkbox" />
              <span>
                <strong>Crear mi primera wallet ahora</strong>
                <span class="ob-toggle-hint">Después puedes crear más, y otros tipos (membresías, paquetes…) desde tu panel.</span>
              </span>
            </label>

            <template v-if="wizard.form.createCard">
              <fieldset class="ob-field">
                <legend class="ob-label">¿Cómo quieres premiar a tus clientes?</legend>
                <div class="ob-types" role="radiogroup" aria-label="Tipo de wallet">
                  <button
                    v-for="t in TYPE_OPTIONS"
                    :key="t.value"
                    type="button"
                    role="radio"
                    class="ob-type"
                    :class="{ 'ob-type--on': wizard.form.walletType === t.value }"
                    :aria-checked="wizard.form.walletType === t.value"
                    @click="selectType(t.value)"
                  >
                    <span class="ob-type-icon" :style="{ background: t.iconBg, color: t.iconColor }" aria-hidden="true">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path :d="t.iconPath" /></svg>
                    </span>
                    <span class="ob-type-name">{{ t.label }}</span>
                    <span class="ob-type-desc">{{ t.pitch }}</span>
                  </button>
                </div>
              </fieldset>

              <Transition name="ob-fade" mode="out-in">
                <!-- Sellos -->
                <div v-if="wizard.form.walletType === 'stamps'" key="stamps" class="ob-fields">
                  <label class="ob-field">
                    <span class="ob-label">Premio al completar la tarjeta</span>
                    <input :value="wizard.form.reward" class="ob-input" type="text" maxlength="60" placeholder="Ej. Una bebida gratis" @input="wizard.setReward(($event.target as HTMLInputElement).value)" />
                  </label>
                  <div class="ob-field">
                    <span class="ob-label">Sellos para ganarlo</span>
                    <div class="ob-stepper">
                      <button type="button" :disabled="wizard.form.totalStamps <= FIRST_CARD_MIN_STAMPS" aria-label="Menos sellos" @click="changeStamps(-1)">−</button>
                      <span aria-live="polite">{{ wizard.form.totalStamps }} sellos</span>
                      <button type="button" :disabled="wizard.form.totalStamps >= FIRST_CARD_MAX_STAMPS" aria-label="Más sellos" @click="changeStamps(1)">+</button>
                    </div>
                  </div>
                  <div class="ob-field">
                    <span class="ob-label">Ícono de los sellos · <span class="ob-optional">{{ currentIcon.label }}</span></span>
                    <div class="ob-icon-picker">
                      <button type="button" class="ob-arrow" aria-label="Ícono anterior" @click="wizard.cycleStampIcon(-1)">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
                      </button>
                      <div ref="iconStrip" class="ob-icon-strip" role="radiogroup" aria-label="Ícono de los sellos">
                        <button
                          v-for="id in ONBOARDING_STAMP_ICON_IDS"
                          :key="id"
                          type="button"
                          role="radio"
                          class="ob-icon"
                          :class="{ 'ob-icon--on': wizard.form.stampIcon === id }"
                          :data-icon="id"
                          :aria-checked="wizard.form.stampIcon === id"
                          :aria-label="getStampIcon(id).label"
                          @click="wizard.setStampIcon(id)"
                        >
                          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" v-html="getStampIcon(id).svg" />
                        </button>
                      </div>
                      <button type="button" class="ob-arrow" aria-label="Ícono siguiente" @click="wizard.cycleStampIcon(1)">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18l6-6-6-6" /></svg>
                      </button>
                    </div>
                  </div>
                </div>

                <!-- Puntos -->
                <div v-else-if="wizard.form.walletType === 'points'" key="points" class="ob-fields">
                  <label class="ob-field">
                    <span class="ob-label">Premio para canjear</span>
                    <input :value="wizard.form.reward" class="ob-input" type="text" maxlength="60" placeholder="Ej. Una bebida gratis" @input="wizard.setReward(($event.target as HTMLInputElement).value)" />
                  </label>
                  <fieldset class="ob-field">
                    <legend class="ob-label">Puntos para ganarlo</legend>
                    <div class="ob-chips">
                      <button
                        v-for="n in FIRST_POINTS_THRESHOLDS"
                        :key="n"
                        type="button"
                        class="ob-chip"
                        :class="{ 'ob-chip--on': wizard.form.pointsThreshold === n }"
                        :aria-pressed="wizard.form.pointsThreshold === n"
                        @click="wizard.form.pointsThreshold = n"
                      >{{ n }} puntos</button>
                    </div>
                    <span class="ob-hint">En cada escaneo decides cuántos puntos sumar.</span>
                  </fieldset>
                </div>

                <!-- Cashback -->
                <div v-else key="cashback" class="ob-fields">
                  <div class="ob-field">
                    <span class="ob-label">Porcentaje de cada compra</span>
                    <div class="ob-stepper">
                      <button type="button" :disabled="wizard.form.cashbackPercent <= FIRST_CASHBACK_MIN_PERCENT" aria-label="Menos porcentaje" @click="changeCashback(-1)">−</button>
                      <span aria-live="polite">{{ wizard.form.cashbackPercent }}%</span>
                      <button type="button" :disabled="wizard.form.cashbackPercent >= FIRST_CASHBACK_MAX_PERCENT" aria-label="Más porcentaje" @click="changeCashback(1)">+</button>
                    </div>
                    <span class="ob-hint">{{ cashbackExample }}</span>
                  </div>
                </div>
              </Transition>
            </template>
          </div>
        </Transition>

        <p v-if="wizard.error.value" class="ob-error" role="alert">{{ wizard.error.value }}</p>

        <footer class="ob-actions">
          <button v-if="wizard.stepIndex.value > 0" type="button" class="ob-btn ob-btn--ghost" :disabled="wizard.submitting.value" @click="wizard.back">Atrás</button>
          <button type="submit" class="ob-btn ob-btn--primary" :disabled="!wizard.canContinue.value || wizard.submitting.value">
            <span v-if="wizard.submitting.value" class="ob-spinner" aria-hidden="true" />
            {{ wizard.submitting.value ? 'Creando tu programa…' : isLastStep ? (wizard.form.createCard ? 'Crear mi programa' : 'Terminar') : 'Continuar' }}
          </button>
        </footer>

        <p class="ob-legal">
          Al continuar aceptas los
          <RouterLink :to="{ name: 'Terms' }" target="_blank">Términos</RouterLink> y el
          <RouterLink :to="{ name: 'Privacy' }" target="_blank">Aviso de Privacidad</RouterLink>.
        </p>
      </form>
    </main>

    <!-- ── Vitrina: la tarjeta se arma en vivo ───────────────────────── -->
    <aside class="ob-showcase" aria-label="Vista previa de tu tarjeta">
      <div class="ob-showcase-inner">
        <p class="ob-kicker">Así la verán tus clientes</p>
        <div
          class="ob-carousel"
          role="group"
          aria-roledescription="carrusel"
          :aria-label="`Tipo de wallet: ${currentType.label}`"
          tabindex="0"
          @keydown.left.prevent="cycleType(-1)"
          @keydown.right.prevent="cycleType(1)"
          @pointerdown="onSwipeStart"
          @pointerup="onSwipeEnd"
        >
          <button type="button" class="ob-carousel-arrow" aria-label="Tipo de wallet anterior" @click="cycleType(-1)">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
          </button>
          <div class="ob-card-float">
            <Transition :name="`ob-slide-${slideDirection}`" mode="out-in">
              <WalletPassPreview
                :key="wizard.form.walletType"
                :rules="previewRules"
                :business-name="previewName"
                :logo-url="wizard.form.logoUrl || null"
                :background="wizard.form.primaryColor"
                :accent="wizard.form.accentColor"
              />
            </Transition>
          </div>
          <button type="button" class="ob-carousel-arrow" aria-label="Tipo de wallet siguiente" @click="cycleType(1)">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18l6-6-6-6" /></svg>
          </button>
        </div>
        <div class="ob-carousel-meta">
          <span class="ob-carousel-label" aria-live="polite">{{ currentType.label }}</span>
          <div class="ob-dots">
            <button
              v-for="t in TYPE_OPTIONS"
              :key="t.value"
              type="button"
              class="ob-dot"
              :class="{ 'ob-dot--on': wizard.form.walletType === t.value }"
              :aria-label="`Ver ${t.label}`"
              :aria-current="wizard.form.walletType === t.value ? 'true' : undefined"
              @click="selectType(t.value)"
            />
          </div>
        </div>
        <TransitionGroup v-if="filledSocials.length" name="ob-pop-list" tag="ul" class="ob-back-socials" aria-label="En el reverso de tu wallet">
          <li v-for="social in filledSocials" :key="social.id" class="ob-back-social">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" v-html="social.icon" />
            {{ social.name }}
          </li>
        </TransitionGroup>
        <ul class="ob-perks">
          <li>📱 En Apple Wallet y Google Wallet</li>
          <li>⚡ Sin descargar ninguna app</li>
          <li>🔔 Avisos cuando están cerca de tu local</li>
        </ul>
      </div>
    </aside>
  </div>
</template>

<style scoped>
.ob {
  min-height: 100dvh;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  background: var(--bg-page);
  font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
}

/* Formulario */
.ob-main { display: flex; flex-direction: column; gap: 28px; padding: calc(32px + env(safe-area-inset-top, 0px)) clamp(20px, 6vw, 72px) 40px; }
.ob-logo { display: flex; align-items: center; gap: 8px; font-size: 21px; font-weight: 800; letter-spacing: -0.02em; color: var(--text-ink); }
.ob-logo-o { color: var(--amber); }
.ob-form { display: flex; flex-direction: column; gap: 22px; max-width: 520px; width: 100%; }

.ob-steps { list-style: none; margin: 0; padding: 0; display: flex; gap: 8px; }
.ob-step { flex: 1; display: flex; align-items: center; gap: 8px; padding-bottom: 10px; border-bottom: 3px solid var(--border); color: var(--text-faint); font-size: 12.5px; font-weight: 600; transition: border-color 0.3s, color 0.3s; }
.ob-step--on { border-color: var(--primary-mid); color: var(--text-ink); }
.ob-step--done { border-color: var(--success); color: var(--text-muted); }
.ob-step-dot { width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center; background: var(--bg-subtle); font-size: 11px; font-weight: 800; flex-shrink: 0; }
.ob-step--on .ob-step-dot { background: var(--primary); color: #fff; }
.ob-step--done .ob-step-dot { background: var(--success); color: #fff; }

.ob-head { display: flex; flex-direction: column; gap: 6px; }
.ob-title { margin: 0; font-size: clamp(24px, 3vw, 32px); font-weight: 800; letter-spacing: -0.03em; line-height: 1.15; color: var(--text-ink); outline: none; }
.ob-subtitle { margin: 0; font-size: 15px; line-height: 1.5; color: var(--text-muted); }

.ob-fields { display: flex; flex-direction: column; gap: 18px; }
.ob-field { display: flex; flex-direction: column; gap: 8px; border: none; padding: 0; margin: 0; min-width: 0; }
.ob-label { font-size: 13px; font-weight: 700; color: var(--text-ink); padding: 0; }
.ob-optional { font-weight: 500; color: var(--text-faint); }
.ob-input {
  height: 46px;
  padding: 0 14px;
  border-radius: 12px;
  border: 1.5px solid var(--border);
  background: var(--bg-surface);
  color: var(--text-ink);
  font: inherit;
  font-size: 15px;
  transition: border-color 0.15s, box-shadow 0.15s;
  min-width: 0;
}
.ob-input:focus { outline: none; border-color: var(--primary-mid); box-shadow: 0 0 0 4px var(--primary-light); }
.ob-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.ob-phone { display: flex; }
.ob-dial { display: grid; place-items: center; padding: 0 12px; border: 1.5px solid var(--border); border-right: none; border-radius: 12px 0 0 12px; background: var(--bg-subtle); font-size: 14px; font-weight: 700; color: var(--text-muted); }
.ob-input--phone { flex: 1; border-radius: 0 12px 12px 0; }

.ob-chips { display: flex; flex-wrap: wrap; gap: 8px; }
.ob-chip { padding: 9px 14px; border-radius: 999px; border: 1.5px solid var(--border); background: var(--bg-surface); font: inherit; font-size: 13.5px; font-weight: 600; color: var(--text-medium); cursor: pointer; transition: all 0.15s; }
.ob-chip:hover { border-color: var(--primary-mid); }
.ob-chip--on { border-color: var(--primary); background: var(--primary); color: #fff; }

.ob-exit { margin-left: auto; padding: 6px 10px; border: none; border-radius: 8px; background: none; font: inherit; font-size: 13px; font-weight: 600; color: var(--text-muted); cursor: pointer; }
.ob-exit:hover { background: var(--bg-subtle); color: var(--text-ink); }
.ob-custom-colors { display: flex; gap: 16px; margin-top: 12px; }
.ob-color { display: flex; align-items: center; gap: 8px; font-size: 13px; color: var(--text-muted); cursor: pointer; }
.ob-color input { width: 34px; height: 28px; padding: 2px; border: 1px solid var(--border); border-radius: 7px; background: var(--bg-surface); cursor: pointer; }

.ob-toggle { display: flex; gap: 12px; align-items: flex-start; padding: 16px; border-radius: 14px; border: 1.5px solid var(--border); background: var(--bg-surface); cursor: pointer; }
.ob-toggle input { width: 18px; height: 18px; margin-top: 2px; accent-color: var(--primary); }
.ob-toggle strong { display: block; font-size: 14.5px; color: var(--text-ink); }
.ob-toggle-hint { display: block; margin-top: 2px; font-size: 12.5px; color: var(--text-muted); }
.ob-stepper { display: inline-flex; align-items: center; align-self: flex-start; border: 1.5px solid var(--border); border-radius: 12px; overflow: hidden; background: var(--bg-surface); }
.ob-stepper button { width: 44px; height: 44px; border: none; background: var(--bg-subtle); font-size: 18px; color: var(--text-ink); cursor: pointer; }
.ob-stepper button:disabled { opacity: 0.35; cursor: not-allowed; }
.ob-stepper span { min-width: 96px; text-align: center; font-size: 15px; font-weight: 700; color: var(--text-ink); }

.ob-hint { font-size: 12.5px; color: var(--text-muted); line-height: 1.45; }

/* Redes sociales */
.ob-socials { display: grid; grid-template-columns: 1fr; gap: 8px; }
.ob-social { position: relative; display: flex; align-items: center; }
.ob-social-icon { position: absolute; left: 13px; color: var(--text-faint); pointer-events: none; transition: color 0.15s; }
.ob-social:focus-within .ob-social-icon { color: var(--primary-mid); }
.ob-input--social { width: 100%; padding-left: 40px; font-size: 14px; }
.ob-back-socials { list-style: none; margin: -8px 0 0; padding: 0; display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; }
.ob-back-social { display: inline-flex; align-items: center; gap: 5px; padding: 5px 10px; border-radius: 999px; background: rgba(255, 255, 255, 0.14); border: 1px solid rgba(255, 255, 255, 0.2); color: #fff; font-size: 12px; font-weight: 600; max-width: 220px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ob-pop-list-enter-active { transition: opacity 0.25s ease, transform 0.25s cubic-bezier(0.2, 1.3, 0.4, 1); }
.ob-pop-list-enter-from { opacity: 0; transform: scale(0.8); }

/* Tipo de wallet */
.ob-types { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
.ob-type { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; padding: 14px; border-radius: 14px; border: 1.5px solid var(--border); background: var(--bg-surface); font: inherit; text-align: left; cursor: pointer; transition: border-color 0.15s, box-shadow 0.15s, transform 0.15s; }
.ob-type:hover { transform: translateY(-2px); border-color: var(--primary-mid); }
.ob-type--on { border-color: var(--primary); box-shadow: 0 0 0 4px var(--primary-light); }
.ob-type-icon { width: 36px; height: 36px; border-radius: 10px; display: grid; place-items: center; }
.ob-type-name { font-size: 14.5px; font-weight: 800; color: var(--text-ink); }
.ob-type-desc { font-size: 12px; line-height: 1.4; color: var(--text-muted); }

/* Íconos de sello */
.ob-icon-picker { display: flex; align-items: center; gap: 8px; min-width: 0; }
.ob-arrow { width: 36px; height: 36px; flex-shrink: 0; display: grid; place-items: center; border-radius: 50%; border: 1.5px solid var(--border); background: var(--bg-surface); color: var(--text-ink); cursor: pointer; transition: border-color 0.15s, transform 0.15s; }
.ob-arrow:hover { border-color: var(--primary-mid); transform: scale(1.06); }
.ob-icon-strip { flex: 1; min-width: 0; display: flex; gap: 6px; overflow-x: auto; padding: 4px 2px; scroll-snap-type: x mandatory; scrollbar-width: none; }
.ob-icon-strip::-webkit-scrollbar { display: none; }
.ob-icon { width: 44px; height: 44px; flex-shrink: 0; display: grid; place-items: center; border-radius: 12px; border: 1.5px solid var(--border); background: var(--bg-surface); color: var(--text-medium); cursor: pointer; scroll-snap-align: center; transition: all 0.15s; }
.ob-icon--on { background: var(--ob-brand); border-color: var(--ob-brand); color: var(--ob-accent); transform: scale(1.08); }

.ob-error, .ob-warn { margin: 0; padding: 10px 14px; border-radius: 10px; font-size: 13px; }
.ob-error { background: var(--danger-bg); color: var(--danger); }
.ob-warn { background: var(--amber-bg); color: var(--text-medium); }

.ob-actions { display: flex; justify-content: flex-end; gap: 10px; }
.ob-btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; height: 48px; padding: 0 22px; border-radius: 12px; font: inherit; font-size: 15px; font-weight: 700; cursor: pointer; transition: opacity 0.15s, transform 0.15s; }
.ob-btn:disabled { opacity: 0.5; cursor: not-allowed; }
.ob-btn--primary { border: none; background: var(--primary); color: #fff; box-shadow: 0 8px 20px color-mix(in srgb, var(--primary) 30%, transparent); }
.ob-btn--primary:hover:not(:disabled) { transform: translateY(-1px); }
.ob-btn--ghost { border: 1.5px solid var(--border); background: var(--bg-surface); color: var(--text-medium); }
.ob-spinner { width: 16px; height: 16px; border-radius: 50%; border: 2.5px solid rgba(255, 255, 255, 0.35); border-top-color: #fff; animation: ob-spin 0.8s linear infinite; }
.ob-legal { margin: 0; font-size: 12px; color: var(--text-faint); }
.ob-legal a { color: var(--primary-text); font-weight: 600; text-decoration: none; }

/* Pantalla final */
.ob-done { display: flex; flex-direction: column; gap: 16px; max-width: 520px; margin-top: 4vh; }
.ob-done-badge { width: 72px; height: 72px; border-radius: 22px; display: grid; place-items: center; background: var(--success); color: #fff; box-shadow: 0 16px 36px color-mix(in srgb, var(--success) 35%, transparent); animation: ob-pop 0.5s cubic-bezier(0.2, 1.4, 0.4, 1); }
.ob-done-actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 8px; }

/* Vitrina */
.ob-showcase {
  position: sticky;
  top: 0;
  height: 100dvh;
  display: grid;
  place-items: center;
  padding: 32px;
  overflow: hidden;
  background:
    radial-gradient(circle at 80% 15%, color-mix(in srgb, var(--ob-accent) 55%, transparent) 0%, transparent 45%),
    radial-gradient(circle at 10% 90%, color-mix(in srgb, var(--ob-accent) 30%, transparent) 0%, transparent 40%),
    var(--ob-brand);
  transition: background 0.4s ease;
}
.ob-showcase-inner { display: flex; flex-direction: column; align-items: center; gap: 22px; width: 100%; max-width: 440px; }
.ob-carousel { width: 100%; display: flex; align-items: center; gap: 12px; outline: none; touch-action: pan-y; }
.ob-carousel:focus-visible { border-radius: 24px; box-shadow: 0 0 0 3px rgba(255, 255, 255, 0.5); }
.ob-carousel .ob-card-float { flex: 1; min-width: 0; }
.ob-carousel-arrow { width: 40px; height: 40px; flex-shrink: 0; display: grid; place-items: center; border-radius: 50%; border: 1px solid rgba(255, 255, 255, 0.3); background: rgba(255, 255, 255, 0.14); color: #fff; cursor: pointer; backdrop-filter: blur(6px); transition: background 0.15s, transform 0.15s; }
.ob-carousel-arrow:hover { background: rgba(255, 255, 255, 0.26); transform: scale(1.08); }
.ob-carousel-meta { display: flex; flex-direction: column; align-items: center; gap: 8px; margin-top: -6px; }
.ob-carousel-label { font-size: 14px; font-weight: 800; color: #fff; }
.ob-dots { display: flex; gap: 6px; }
.ob-dot { width: 8px; height: 8px; padding: 0; border: none; border-radius: 999px; background: rgba(255, 255, 255, 0.4); cursor: pointer; transition: width 0.25s, background 0.25s; }
.ob-dot--on { width: 22px; background: #fff; }
.ob-kicker { margin: 0; font-size: 13px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: rgba(255, 255, 255, 0.8); }
.ob-card-float { width: 100%; display: flex; justify-content: center; filter: drop-shadow(0 30px 50px rgba(0, 0, 0, 0.35)); animation: ob-float 6s ease-in-out infinite; }
.ob-perks { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; font-size: 13.5px; color: rgba(255, 255, 255, 0.88); }

.ob-fade-enter-active, .ob-fade-leave-active { transition: opacity 0.2s ease, transform 0.2s ease; }
.ob-slide-next-enter-active, .ob-slide-next-leave-active,
.ob-slide-prev-enter-active, .ob-slide-prev-leave-active { transition: opacity 0.22s ease, transform 0.22s cubic-bezier(0.3, 0.9, 0.4, 1); }
.ob-slide-next-enter-from, .ob-slide-prev-leave-to { opacity: 0; transform: translateX(36px) rotate(2deg) scale(0.96); }
.ob-slide-next-leave-to, .ob-slide-prev-enter-from { opacity: 0; transform: translateX(-36px) rotate(-2deg) scale(0.96); }
.ob-fade-enter-from { opacity: 0; transform: translateX(12px); }
.ob-fade-leave-to { opacity: 0; transform: translateX(-12px); }

@keyframes ob-float { 0%, 100% { transform: translateY(0) rotate(-1.5deg); } 50% { transform: translateY(-10px) rotate(1deg); } }
@keyframes ob-pop { from { transform: scale(0.5); opacity: 0; } to { transform: scale(1); opacity: 1; } }
@keyframes ob-spin { to { transform: rotate(360deg); } }

@media (max-width: 900px) {
  .ob { grid-template-columns: 1fr; }
  .ob-showcase { position: relative; height: auto; order: -1; padding: 28px 20px 36px; }
  .ob-showcase-inner { max-width: 380px; }
  .ob-perks { display: none; }
}
@media (max-width: 520px) {
  .ob-row { grid-template-columns: 1fr; }
  .ob-types { grid-template-columns: 1fr; }
  .ob-type { flex-direction: row; flex-wrap: wrap; align-items: center; column-gap: 10px; }
  .ob-type-desc { flex-basis: 100%; }
  .ob-actions { flex-direction: column-reverse; }
  .ob-btn { width: 100%; }
}
@media (prefers-reduced-motion: reduce) {
  .ob-card-float, .ob-done-badge, .ob-spinner { animation: none; }
  .ob-fade-enter-active, .ob-fade-leave-active,
  .ob-slide-next-enter-active, .ob-slide-next-leave-active,
  .ob-slide-prev-enter-active, .ob-slide-prev-leave-active { transition: none; }
}
</style>
