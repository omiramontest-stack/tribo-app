import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { container } from '@/container'
import onboardingTypes from '@/infrastructure/onboarding/di/types'
import { useOrganizationStore } from '@/app/stores/organization/OrganizationStore'
import { ONBOARDING_STEPS } from '@/app/config/onboardingSteps'
import type UseCase from '@/application/common/useCase/UseCase'
import type { OnboardingProgress } from '@/domain/onboarding/OnboardingProgress'

const HIDDEN_KEY_PREFIX = 'tribo.guide.hidden.'

/** Ocultar la guía es una preferencia de este navegador (si falla el storage, solo no se recuerda). */
function readHidden(orgId: string): boolean {
  try {
    return localStorage.getItem(HIDDEN_KEY_PREFIX + orgId) === '1'
  } catch {
    return false
  }
}

function writeHidden(orgId: string, hidden: boolean): void {
  try {
    if (hidden) localStorage.setItem(HIDDEN_KEY_PREFIX + orgId, '1')
    else localStorage.removeItem(HIDDEN_KEY_PREFIX + orgId)
  } catch {
    // Sin storage disponible (modo privado): la guía vuelve a mostrarse, no es crítico.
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
    if (orgStore.activeOrgId) writeHidden(orgStore.activeOrgId, value)
  }

  function onVisibility() {
    if (document.visibilityState === 'visible') void refresh()
  }

  watch(() => orgStore.activeOrgId, (orgId) => {
    hidden.value = orgId ? readHidden(orgId) : false
    void refresh()
  }, { immediate: true })

  onMounted(() => document.addEventListener('visibilitychange', onVisibility))
  onBeforeUnmount(() => document.removeEventListener('visibilitychange', onVisibility))

  return { progress, steps, nextStep, isComplete, hidden, setHidden, refresh }
}
