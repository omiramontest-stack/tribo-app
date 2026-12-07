import type { CreateWalletDto } from '@/application/wallet/dto/CreateWalletDto'
import { buildNewWalletTheme } from '@/application/wallet/utils/walletDesign'
import type { CashbackRules, PointsRules, StampsRules } from '@/domain/wallet/entities/WalletRules'
import { compactSocialHandles, type SocialHandles } from '@/domain/wallet/socialProfiles'

/** Tipos de wallet que se pueden crear desde el onboarding (los más usados). */
export const FIRST_WALLET_TYPES = ['stamps', 'points', 'cashback'] as const
export type FirstWalletType = typeof FIRST_WALLET_TYPES[number]

/** Sellos: rango que se ofrece al crear la primera tarjeta. */
export const FIRST_CARD_MIN_STAMPS = 4
export const FIRST_CARD_MAX_STAMPS = 15
export const FIRST_CARD_DEFAULT_STAMPS = 8

/** Puntos: metas sugeridas para canjear el premio. */
export const FIRST_POINTS_THRESHOLDS = [50, 100, 200, 500] as const
export const FIRST_POINTS_DEFAULT_THRESHOLD = 100
export const FIRST_POINTS_LABEL = 'puntos'

/** Cashback: porcentaje que regresa de cada compra. */
export const FIRST_CASHBACK_MIN_PERCENT = 1
export const FIRST_CASHBACK_MAX_PERCENT = 20
export const FIRST_CASHBACK_DEFAULT_PERCENT = 5

export type FirstWalletRules = StampsRules | PointsRules | CashbackRules

export interface FirstWalletInput {
  type: FirstWalletType
  businessName: string
  logoUrl: string
  primaryColor: string
  accentColor: string
  reward: string
  totalStamps: number
  stampIcon: string
  pointsThreshold: number
  cashbackPercent: number
  currency: string
  /** Redes del negocio: van al reverso del pase para que los clientes lo sigan. */
  socials: SocialHandles
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(value)))
}

/** Reglas de la primera wallet; las usan tanto la vista previa como la creación. */
export function buildFirstWalletRules(input: FirstWalletInput): FirstWalletRules {
  switch (input.type) {
    case 'points':
      return {
        type: 'points',
        pointsLabel: FIRST_POINTS_LABEL,
        reward: input.reward.trim(),
        rewardThreshold: Math.max(1, Math.round(input.pointsThreshold)),
        expiresInDays: null,
      }
    case 'cashback':
      return {
        type: 'cashback',
        cashbackPercent: clamp(input.cashbackPercent, FIRST_CASHBACK_MIN_PERCENT, FIRST_CASHBACK_MAX_PERCENT),
        currency: input.currency,
        expiresInDays: null,
      }
    case 'stamps':
      return {
        type: 'stamps',
        totalStamps: clamp(input.totalStamps, FIRST_CARD_MIN_STAMPS, FIRST_CARD_MAX_STAMPS),
        reward: input.reward.trim(),
        stampIcon: input.stampIcon,
        expiresInDays: null,
      }
  }
}

/** ¿El tipo necesita un premio escrito? (cashback regresa saldo, no hay premio). */
export function firstWalletNeedsReward(type: FirstWalletType): boolean {
  return type !== 'cashback'
}

/** Wallet con lo que el negocio eligió en el onboarding. */
export function buildFirstWalletDto(input: FirstWalletInput): CreateWalletDto {
  return {
    type: input.type,
    businessName: input.businessName.trim(),
    logoUrl: input.logoUrl || null,
    primaryColor: input.primaryColor,
    accentColor: input.accentColor,
    description: '',
    rules: buildFirstWalletRules(input),
    theme: buildNewWalletTheme({ back: compactSocialHandles(input.socials) }),
  }
}

/** Elemento siguiente/anterior de una lista, dando la vuelta en los extremos (flechas de carrusel). */
export function cycleItem<T>(items: readonly T[], current: T, delta: number): T {
  if (items.length === 0) return current
  const index = Math.max(0, items.indexOf(current))
  return items[(index + delta + items.length) % items.length]
}
