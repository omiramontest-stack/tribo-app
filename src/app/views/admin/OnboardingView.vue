<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import WalletPassPreview from '@/app/components/Wallet/WalletPassPreview.vue'
import ImageUploadField from '@/app/components/Shared/ImageUploadField.vue'
import { useOnboardingWizard, WIZARD_STEPS, type WizardStep } from '@/app/composables/useOnboardingWizard'
import { useWalletCreateModal } from '@/app/composables/useWalletCreateModal'
import { COUNTRIES } from '@/app/config/countries'
import { BRAND_PALETTES, INDUSTRIES } from '@/app/config/industries'
import { FIRST_CARD_MAX_STAMPS, FIRST_CARD_MIN_STAMPS } from '@/application/onboarding/firstWallet'
import type { StampsRules } from '@/domain/wallet/entities/WalletRules'

/**
 * Bienvenida a Tribo: en 3 pasos el negocio ve su tarjeta armarse en vivo y termina con
 * su programa de lealtad listo para usar.
 */
const router = useRouter()
const wizard = useOnboardingWizard()
const { open: openCreateWallet } = useWalletCreateModal()

const STEP_LABELS: Record<typeof WIZARD_STEPS[number], { title: string; subtitle: string; short: string }> = {
  business: { title: 'Cuéntanos de tu negocio', subtitle: 'Así personalizamos tu programa de lealtad.', short: 'Tu negocio' },
  brand: { title: 'Dale tu estilo', subtitle: 'Tu logo y tus colores aparecen en la tarjeta de tus clientes.', short: 'Tu marca' },
  card: { title: 'Tu primera tarjeta de sellos', subtitle: 'Lista en un clic. Podrás cambiar todo después.', short: 'Tu tarjeta' },
}

const nameInput = ref<HTMLInputElement | null>(null)
const heading = ref<HTMLHeadingElement | null>(null)

const previewRules = computed<StampsRules>(() => ({
  type: 'stamps',
  totalStamps: wizard.form.totalStamps,
  reward: wizard.form.reward || 'Tu premio',
  stampIcon: wizard.industry.value?.stampIcon ?? 'check',
  expiresInDays: null,
}))
const previewName = computed(() => wizard.form.organizationName.trim() || 'Tu negocio')
const isLastStep = computed(() => wizard.step.value === 'card')

onMounted(() => nameInput.value?.focus())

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
  if (wizard.createdWalletId.value) router.push({ name: 'WalletDetail', params: { id: wizard.createdWalletId.value } })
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
      </div>

      <!-- Pantalla final -->
      <section v-if="wizard.step.value === 'done'" class="ob-done" aria-live="polite">
        <div class="ob-done-badge" aria-hidden="true">
          <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>
        </div>
        <h1 ref="heading" tabindex="-1" class="ob-title">¡{{ previewName }} ya está en Tribo!</h1>
        <p class="ob-subtitle">
          <template v-if="wizard.createdWalletId.value">Tu tarjeta de sellos está lista. Siguiente paso: dale el pase a tu primer cliente (puedes probar contigo).</template>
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
              <div class="ob-palettes">
                <button
                  v-for="p in BRAND_PALETTES"
                  :key="p.name"
                  type="button"
                  class="ob-palette"
                  :class="{ 'ob-palette--on': wizard.form.primaryColor === p.primary && wizard.form.accentColor === p.accent }"
                  :aria-label="`Paleta ${p.name}`"
                  @click="wizard.form.primaryColor = p.primary; wizard.form.accentColor = p.accent"
                >
                  <span class="ob-palette-swatch" :style="{ background: `linear-gradient(135deg, ${p.primary} 55%, ${p.accent} 55%)` }" />
                  <span class="ob-palette-name">{{ p.name }}</span>
                </button>
              </div>
              <div class="ob-custom-colors">
                <label class="ob-color"><input v-model="wizard.form.primaryColor" type="color" /> Fondo</label>
                <label class="ob-color"><input v-model="wizard.form.accentColor" type="color" /> Acento</label>
              </div>
            </fieldset>
          </div>

          <!-- 3. Tarjeta -->
          <div v-else key="card" class="ob-fields">
            <label class="ob-toggle">
              <input v-model="wizard.form.createCard" type="checkbox" />
              <span>
                <strong>Crear mi tarjeta de sellos ahora</strong>
                <span class="ob-toggle-hint">Puedes crear otros tipos (puntos, cashback, membresías…) desde tu panel.</span>
              </span>
            </label>

            <template v-if="wizard.form.createCard">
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
        <div class="ob-card-float">
          <WalletPassPreview
            :rules="previewRules"
            :business-name="previewName"
            :logo-url="wizard.form.logoUrl || null"
            :background="wizard.form.primaryColor"
            :accent="wizard.form.accentColor"
          />
        </div>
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

.ob-palettes { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
.ob-palette { display: flex; align-items: center; gap: 10px; padding: 8px; border-radius: 12px; border: 1.5px solid var(--border); background: var(--bg-surface); font: inherit; cursor: pointer; transition: border-color 0.15s, transform 0.15s; }
.ob-palette:hover { transform: translateY(-1px); }
.ob-palette--on { border-color: var(--primary-mid); box-shadow: 0 0 0 3px var(--primary-light); }
.ob-palette-swatch { width: 30px; height: 30px; border-radius: 8px; flex-shrink: 0; }
.ob-palette-name { font-size: 13px; font-weight: 600; color: var(--text-medium); }
.ob-custom-colors { display: flex; gap: 16px; margin-top: 4px; }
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
.ob-showcase-inner { display: flex; flex-direction: column; align-items: center; gap: 22px; width: 100%; max-width: 360px; }
.ob-kicker { margin: 0; font-size: 13px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: rgba(255, 255, 255, 0.8); }
.ob-card-float { width: 100%; display: flex; justify-content: center; filter: drop-shadow(0 30px 50px rgba(0, 0, 0, 0.35)); animation: ob-float 6s ease-in-out infinite; }
.ob-perks { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; font-size: 13.5px; color: rgba(255, 255, 255, 0.88); }

.ob-fade-enter-active, .ob-fade-leave-active { transition: opacity 0.2s ease, transform 0.2s ease; }
.ob-fade-enter-from { opacity: 0; transform: translateX(12px); }
.ob-fade-leave-to { opacity: 0; transform: translateX(-12px); }

@keyframes ob-float { 0%, 100% { transform: translateY(0) rotate(-1.5deg); } 50% { transform: translateY(-10px) rotate(1deg); } }
@keyframes ob-pop { from { transform: scale(0.5); opacity: 0; } to { transform: scale(1); opacity: 1; } }
@keyframes ob-spin { to { transform: rotate(360deg); } }

@media (max-width: 900px) {
  .ob { grid-template-columns: 1fr; }
  .ob-showcase { position: relative; height: auto; order: -1; padding: 28px 20px 36px; }
  .ob-showcase-inner { max-width: 300px; }
  .ob-perks { display: none; }
}
@media (max-width: 520px) {
  .ob-row { grid-template-columns: 1fr; }
  .ob-palettes { grid-template-columns: repeat(2, 1fr); }
  .ob-actions { flex-direction: column-reverse; }
  .ob-btn { width: 100%; }
}
@media (prefers-reduced-motion: reduce) {
  .ob-card-float, .ob-done-badge, .ob-spinner { animation: none; }
  .ob-fade-enter-active, .ob-fade-leave-active { transition: none; }
}
</style>
