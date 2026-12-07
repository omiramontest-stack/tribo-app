import 'reflect-metadata'
import { injectable } from 'inversify'

import type { OnboardingProgress, OnboardingRepository } from '@/domain/onboarding/OnboardingProgress'
import { apiClient } from '@/infrastructure/http/ApiClient'

@injectable()
export class OnboardingHttpRepository implements OnboardingRepository {
  getProgress(organizationId: string): Promise<OnboardingProgress> {
    return apiClient.get<OnboardingProgress>(`/organizations/${organizationId}/onboarding-progress`)
  }
}
