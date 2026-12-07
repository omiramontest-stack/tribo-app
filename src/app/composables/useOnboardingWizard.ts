import { computed, reactive, ref, watch } from 'vue'
import { useOrganizationStore } from '@/app/stores/organization/OrganizationStore'
import { useWalletStore } from '@/app/stores/wallet/WalletStore'
import { useAuthStore } from '@/app/stores/auth/AuthStore'
import type { Organization } from '@/domain/organization/entities/Organization'
import { COUNTRIES } from '@/app/config/countries'
import { BRAND_PALETTES, findIndustry, INDUSTRIES } from '@/app/config/industries'
import { buildFirstWalletDto, FIRST_CARD_DEFAULT_STAMPS } from '@/application/onboarding/firstWallet'

export const WIZARD_STEPS = ['business', 'brand', 'card'] as const
export type WizardStep = typeof WIZARD_STEPS[number] | 'done'

const LEADING_ZEROS = /^0+/

/**
 * Asistente de bienvenida: negocio → marca → primera tarjeta (opcional) → listo.
 * La organización se crea al final, así el usuario puede ir y volver entre pasos.
 */
export function useOnboardingWizard() {
  const orgStore = useOrganizationStore()
  const walletStore = useWalletStore()
  const authStore = useAuthStore()

  const step = ref<WizardStep>('business')
  const submitting = ref(false)
  const error = ref('')
  const createdWalletId = ref<string | null>(null)
  const cardError = ref('')

  const [defaultPalette] = BRAND_PALETTES
  const form = reactive({
    organizationName: '',
    industry: '',
    countryCode: COUNTRIES[0].code,
    phone: '',
    logoUrl: '',
    primaryColor: defaultPalette.primary,
    accentColor: defaultPalette.accent,
    createCard: true,
    reward: INDUSTRIES[0].suggestedReward,
    totalStamps: FIRST_CARD_DEFAULT_STAMPS,
  })

  const industry = computed(() => findIndustry(form.industry))
  const country = computed(() => COUNTRIES.find(c => c.code === form.countryCode) ?? COUNTRIES[0])
  const stepIndex = computed(() => (step.value === 'done' ? WIZARD_STEPS.length : WIZARD_STEPS.indexOf(step.value)))

  // Al elegir giro se sugiere un premio acorde, salvo que el usuario ya lo haya cambiado.
  let rewardTouched = false
  watch(industry, (def) => { if (def && !rewardTouched) form.reward = def.suggestedReward })
  function setReward(value: string) {
    rewardTouched = true
    form.reward = value
  }

  const canContinue = computed(() => {
    if (step.value === 'business') return form.organizationName.trim().length > 0
    if (step.value === 'card') return !form.createCard || form.reward.trim().length > 0
    return true
  })

  function next() {
    error.value = ''
    if (!canContinue.value) return
    const i = WIZARD_STEPS.indexOf(step.value as typeof WIZARD_STEPS[number])
    if (i >= 0 && i < WIZARD_STEPS.length - 1) step.value = WIZARD_STEPS[i + 1]
  }

  function back() {
    const i = WIZARD_STEPS.indexOf(step.value as typeof WIZARD_STEPS[number])
    if (i > 0) step.value = WIZARD_STEPS[i - 1]
  }

  /** Crea la organización y, si el usuario quiso, su primera tarjeta de sellos. */
  async function finish() {
    if (submitting.value || !canContinue.value) return
    submitting.value = true
    error.value = ''
    let organization: Organization
    try {
      const phone = form.phone.trim()
      organization = await orgStore.onboarding({
        organizationName: form.organizationName.trim(),
        industry: form.industry || undefined,
        country: country.value.name,
        phone: phone ? `${country.value.dial}${phone.replace(LEADING_ZEROS, '')}` : undefined,
        logoUrl: form.logoUrl || undefined,
      })
    } catch {
      error.value = 'No pudimos crear tu negocio. Revisa tu conexión e inténtalo de nuevo.'
      submitting.value = false
      return
    }

    if (form.createCard) {
      try {
        // La sesión debe llevar la organización nueva para poder crear la wallet en ella.
        await authStore.switchOrg(organization)
        const wallet = await walletStore.createWallet(buildFirstWalletDto({
          businessName: form.organizationName,
          logoUrl: form.logoUrl,
          primaryColor: form.primaryColor,
          accentColor: form.accentColor,
          reward: form.reward,
          totalStamps: form.totalStamps,
          stampIcon: industry.value?.stampIcon ?? 'check',
        }))
        createdWalletId.value = wallet.id
      } catch {
        // El negocio ya existe: no se bloquea el acceso, se ofrece crearla desde el panel.
        cardError.value = 'Tu negocio quedó listo, pero no pudimos crear tu tarjeta. Créala desde el panel en un clic.'
      }
    }
    submitting.value = false
    step.value = 'done'
  }

  return {
    step, stepIndex, form, industry, country, submitting, error, cardError, createdWalletId, canContinue,
    next, back, finish, setReward,
  }
}
