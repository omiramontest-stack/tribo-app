/** Pasos de la guía "Primeros pasos" (espejo de la API; se marcan con datos reales). */
export const ONBOARDING_STEP_IDS = [
  'createWallet',
  'issuePass',
  'sharePass',
  'firstScan',
  'locationAlerts',
  'firstCampaign',
  'inviteTeam',
] as const

export type OnboardingStepId = typeof ONBOARDING_STEP_IDS[number]

export interface OnboardingProgress {
  steps: Record<OnboardingStepId, boolean>
  completed: number
  total: number
  firstWalletId: string | null
}

export interface OnboardingRepository {
  getProgress(organizationId: string): Promise<OnboardingProgress>
}
