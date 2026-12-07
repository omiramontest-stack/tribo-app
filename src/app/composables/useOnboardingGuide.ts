import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { container } from '@/container'
import onboardingTypes from '@/infrastructure/onboarding/di/types'
import { useOrganizationStore } from '@/app/stores/organization/OrganizationStore'
import { ONBOARDING_STEPS } from '@/app/config/onboardingSteps'
import type UseCase from '@/application/common/useCase/UseCase'
import type { OnboardingProgress } from '@/domain/onboarding/OnboardingProgress'

const HIDDEN_KEY_PREFIX = 'tribo.guide.hidden.'
const EXPANDED_KEY_PREFIX = 'tribo.guide.expanded.'

/**
 * Preferencias de la guía en este navegador, por organización. Si el storage falla
 * (modo privado), solo no se recuerdan: no es crítico.
 */
function readFlag(prefix: string, orgId: string): boolean {
  try {
    return localStorage.getItem(prefix + orgId) === '1'
  } catch {
    return false
  }
}

function writeFlag(prefix: string, orgId: string, value: boolean): void {
  try {
    if (value) localStorage.setItem(prefix + orgId, '1')
    else localStorage.removeItem(prefix + orgId)
  } catch {
    // Sin storage disponible: se usa el valor por defecto la próxima vez.
  }
}

/**
 * Guía "Primeros pasos": el progreso viene de la API (datos reales) y se refresca al
 * volver a la pestaña, para que un paso recién hecho aparezca marcado sin recargar.
 */
export function useOnboardingGuide() {
  const orgStore = useOrganizationStore()
  const getProgress = container.get<UseCase<string, OnboardingProgress>>(onboardingTypes.getOnboardingProgressUseCase)

  const progress = ref<OnboardingProgress | null>(null)
  const hidden = ref(false)
  /** La guía arranca cerrada (solo el resumen); se recuerda si el usuario la abre. */
  const expanded = ref(false)

  const steps = computed(() => ONBOARDING_STEPS.map(step => ({
    ...step,
    done: progress.value?.steps[step.id] ?? false,
  })))
  const nextStep = computed(() => steps.value.find(s => !s.done) ?? null)
  const isComplete = computed(() => !!progress.value && progress.value.completed === progress.value.total)

  async function refresh() {
    const orgId = orgStore.activeOrgId
    if (!orgId) return
    try {
      progress.value = await getProgress.run(orgId)
    } catch {
      // La guía es ayuda opcional: si falla, simplemente no se muestra.
    }
  }

  function setHidden(value: boolean) {
    hidden.value = value
    if (orgStore.activeOrgId) writeFlag(HIDDEN_KEY_PREFIX, orgStore.activeOrgId, value)
  }

  function setExpanded(value: boolean) {
    expanded.value = value
    if (orgStore.activeOrgId) writeFlag(EXPANDED_KEY_PREFIX, orgStore.activeOrgId, value)
  }

  function onVisibility() {
    if (document.visibilityState === 'visible') void refresh()
  }

  watch(() => orgStore.activeOrgId, (orgId) => {
    hidden.value = orgId ? readFlag(HIDDEN_KEY_PREFIX, orgId) : false
    expanded.value = orgId ? readFlag(EXPANDED_KEY_PREFIX, orgId) : false
    void refresh()
  }, { immediate: true })

  onMounted(() => document.addEventListener('visibilitychange', onVisibility))
  onBeforeUnmount(() => document.removeEventListener('visibilitychange', onVisibility))

  return { progress, steps, nextStep, isComplete, hidden, setHidden, expanded, setExpanded, refresh }
}
