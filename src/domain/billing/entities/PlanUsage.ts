/**
 * Uso del plan: las wallets son un cupo compartido entre todos los negocios del plan
 * (con Pro, hasta 3 negocios que juntos no pasan del límite de wallets).
 */
export interface OrganizationWalletCount {
  organizationId: string
  name: string
  wallets: number
}

export interface WalletUsage {
  used: number
  max: number
  available: number
  /** Más wallets que el cupo (p. ej. tras bajar de plan): no se pueden crear más. */
  overLimit: boolean
  byOrganization: OrganizationWalletCount[]
}

export interface PlanUsage {
  wallets: WalletUsage
  /** El cupo se reparte entre varios negocios. */
  sharedAcrossBusinesses: boolean
}

/** Desde qué proporción del cupo se avisa que se está por llenar. */
export const NEAR_LIMIT_RATIO = 0.8

export type UsageLevel = 'ok' | 'near' | 'full' | 'over'

export function usageLevel(used: number, max: number): UsageLevel {
  if (max <= 0) return used > 0 ? 'over' : 'ok'
  if (used > max) return 'over'
  if (used === max) return 'full'
  return used / max >= NEAR_LIMIT_RATIO ? 'near' : 'ok'
}

/** Porcentaje (0–100) para barras; nunca pasa de 100. */
export function usagePercent(used: number, max: number): number {
  const PERCENT = 100
  return max <= 0 ? 0 : Math.min(PERCENT, (used / max) * PERCENT)
}
