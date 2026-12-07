import { inject, injectable } from 'inversify'

import onboardingTypes from '@/infrastructure/onboarding/di/types'
import type { OnboardingProgress, OnboardingRepository } from '@/domain/onboarding/OnboardingProgress'
import type UseCase from '@/application/common/useCase/UseCase'

@injectable()
export default class GetOnboardingProgressUseCase implements UseCase<string, OnboardingProgress> {
  constructor(
    @inject(onboardingTypes.onboardingRepository)
    private readonly _repo: OnboardingRepository,
  ) {}

  run(organizationId: string): Promise<OnboardingProgress> {
    return this._repo.getProgress(organizationId)
  }
}
