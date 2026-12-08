import { computed, reactive, ref, watch } from 'vue'
import { useOrganizationStore } from '@/app/stores/organization/OrganizationStore'
import { useWalletStore } from '@/app/stores/wallet/WalletStore'
import { useAuthStore } from '@/app/stores/auth/AuthStore'
import type { Organization } from '@/domain/organization/entities/Organization'
import type { OnboardingDto } from '@/domain/organization/repository/OrganizationRepository'
import { isSharedPlanLimitError } from '@/app/composables/useApiError'
import { COUNTRIES, currencyForCountry } from '@/app/config/countries'
import { findIndustry, INDUSTRIES } from '@/app/config/industries'
import { DEFAULT_BRAND_PALETTE } from '@/app/config/brandPalettes'
import { STAMP_ICONS } from '@/app/config/stampIcons'
import type { SocialNetwork } from '@/domain/wallet/socialProfiles'
import {
  buildFirstWalletDto, buildFirstWalletRules, cycleItem, firstWalletNeedsReward,
  FIRST_CARD_DEFAULT_STAMPS, FIRST_CASHBACK_DEFAULT_PERCENT, FIRST_POINTS_DEFAULT_THRESHOLD, FIRST_WALLET_TYPES,
  type FirstWalletInput, type FirstWalletType,
} from '@/application/onboarding/firstWallet'

export const WIZARD_STEPS = ['business', 'brand', 'card'] as const
export type WizardStep = typeof WIZARD_STEPS[number] | 'done'

const LEADING_ZEROS = /^0+/
const DEFAULT_STAMP_ICON = 'check'
/** Íconos elegibles en el onboarding ("personalizado" pide subir un SVG: se hace desde el panel). */
export const ONBOARDING_STAMP_ICON_IDS: readonly string[] = STAMP_ICONS.filter(i => i.category !== 'custom').map(i => i.id)

export interface OnboardingWizardOptions {
  /** Negocio adicional (desde el selector): entra al plan compartido en vez de crear un trial. */
  addBusiness?: boolean
}

const CREATE_ERROR = 'No pudimos crear tu negocio. Revisa tu conexión e inténtalo de nuevo.'
const LIMIT_ERROR = 'Tu plan ya está lleno. Sube de plan para agregar otro negocio.'

/**
 * Asistente de bienvenida: negocio → marca → primera tarjeta (opcional) → listo.
 * La organización se crea al final, así el usuario puede ir y volver entre pasos.
 */
export function useOnboardingWizard({ addBusiness = false }: OnboardingWizardOptions = {}) {
  const orgStore = useOrganizationStore()
  const walletStore = useWalletStore()
  const authStore = useAuthStore()

  const step = ref<WizardStep>('business')
  const submitting = ref(false)
  const error = ref('')
  const createdWalletId = ref<string | null>(null)
  const cardError = ref('')

  const form = reactive({
    organizationName: '',
    industry: '',
    countryCode: COUNTRIES[0].code,
    phone: '',
    logoUrl: '',
    primaryColor: DEFAULT_BRAND_PALETTE.primary,
    accentColor: DEFAULT_BRAND_PALETTE.accent,
    createCard: true,
    walletType: 'stamps' as FirstWalletType,
    reward: INDUSTRIES[0].suggestedReward,
    totalStamps: FIRST_CARD_DEFAULT_STAMPS,
    stampIcon: DEFAULT_STAMP_ICON,
    pointsThreshold: FIRST_POINTS_DEFAULT_THRESHOLD,
    cashbackPercent: FIRST_CASHBACK_DEFAULT_PERCENT,
    socials: { instagram: '', facebook: '', tiktok: '' } as Record<SocialNetwork, string>,
  })

  const industry = computed(() => findIndustry(form.industry))
  const country = computed(() => COUNTRIES.find(c => c.code === form.countryCode) ?? COUNTRIES[0])
  const stepIndex = computed(() => (step.value === 'done' ? WIZARD_STEPS.length : WIZARD_STEPS.indexOf(step.value)))

  // Al elegir giro se sugieren premio e ícono acordes, salvo que el usuario ya los haya cambiado.
  let rewardTouched = false
  let iconTouched = false
  watch(industry, (def) => {
    if (!def) return
    if (!rewardTouched) form.reward = def.suggestedReward
    if (!iconTouched) form.stampIcon = def.stampIcon
  })
  function setReward(value: string) {
    rewardTouched = true
    form.reward = value
  }
  function setStampIcon(id: string) {
    iconTouched = true
    form.stampIcon = id
  }

  /** Flechas: tipo de wallet y ícono de sello, dando la vuelta en los extremos. */
  function cycleWalletType(delta: number) {
    form.walletType = cycleItem(FIRST_WALLET_TYPES, form.walletType, delta)
  }
  function cycleStampIcon(delta: number) {
    setStampIcon(cycleItem(ONBOARDING_STAMP_ICON_IDS, form.stampIcon, delta))
  }

  const walletInput = computed<FirstWalletInput>(() => ({
    type: form.walletType,
    businessName: form.organizationName,
    logoUrl: form.logoUrl,
    primaryColor: form.primaryColor,
    accentColor: form.accentColor,
    reward: form.reward,
    totalStamps: form.totalStamps,
    stampIcon: form.stampIcon,
    pointsThreshold: form.pointsThreshold,
    cashbackPercent: form.cashbackPercent,
    currency: currencyForCountry(form.countryCode),
    socials: form.socials,
  }))
  /** Reglas de la wallet tal como se crearán (alimentan la vista previa en vivo). */
  const walletRules = computed(() => buildFirstWalletRules(walletInput.value))
  const needsReward = computed(() => firstWalletNeedsReward(form.walletType))

  const canContinue = computed(() => {
    if (step.value === 'business') return form.organizationName.trim().length > 0
    if (step.value === 'card') return !form.createCard || !needsReward.value || form.reward.trim().length > 0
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

  function organizationDto(): OnboardingDto {
    const phone = form.phone.trim()
    return {
      organizationName: form.organizationName.trim(),
      industry: form.industry || undefined,
      country: country.value.name,
      phone: phone ? `${country.value.dial}${phone.replace(LEADING_ZEROS, '')}` : undefined,
      logoUrl: form.logoUrl || undefined,
    }
  }

  /**
   * Primer negocio: alta con trial. Negocio adicional: entra al plan compartido y la
   * sesión cambia a él de inmediato (también si no se crea wallet).
   */
  async function createOrganization(dto: OnboardingDto): Promise<Organization> {
    if (!addBusiness) return orgStore.onboarding(dto)
    const organization = await orgStore.createOrg(dto)
    await authStore.switchOrg(organization)
    return organization
  }

  /** Crea la organización y, si el usuario quiso, su primera wallet. */
  async function finish() {
    if (submitting.value || !canContinue.value) return
    submitting.value = true
    error.value = ''
    let organization: Organization
    try {
      organization = await createOrganization(organizationDto())
    } catch (e) {
      error.value = isSharedPlanLimitError(e) ? LIMIT_ERROR : CREATE_ERROR
      submitting.value = false
      return
    }

    if (form.createCard) {
      try {
        // La sesión debe llevar la organización nueva para poder crear la wallet en ella.
        if (!addBusiness) await authStore.switchOrg(organization)
        const wallet = await walletStore.createWallet(buildFirstWalletDto(walletInput.value))
        createdWalletId.value = wallet.id
      } catch {
        // El negocio ya existe: no se bloquea el acceso, se ofrece crearla desde el panel.
        cardError.value = 'Tu negocio quedó listo, pero no pudimos crear tu wallet. Créala desde el panel en un clic.'
      }
    }
    submitting.value = false
    step.value = 'done'
  }

  return {
    step, stepIndex, form, industry, country, submitting, error, cardError, createdWalletId, canContinue,
    walletRules, needsReward,
    next, back, finish, setReward, setStampIcon, cycleWalletType, cycleStampIcon,
  }
}
