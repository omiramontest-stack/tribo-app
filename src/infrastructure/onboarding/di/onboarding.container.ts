import { ContainerModule } from 'inversify'
import type { interfaces } from 'inversify'

import onboardingTypes from './types'
import type { OnboardingRepository } from '@/domain/onboarding/OnboardingProgress'
import { OnboardingHttpRepository } from '@/infrastructure/onboarding/repository/OnboardingHttpRepository'
import GetOnboardingProgressUseCase from '@/application/onboarding/useCase/GetOnboardingProgressUseCase'

export default new ContainerModule((bind: interfaces.Bind) => {
  bind<OnboardingRepository>(onboardingTypes.onboardingRepository).to(OnboardingHttpRepository)
  bind(onboardingTypes.getOnboardingProgressUseCase).to(GetOnboardingProgressUseCase)
})
