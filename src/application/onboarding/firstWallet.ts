import type { CreateWalletDto } from '@/application/wallet/dto/CreateWalletDto'
import { buildNewWalletTheme } from '@/application/wallet/utils/walletDesign'

/** Rango de sellos que se ofrece al crear la primera tarjeta. */
export const FIRST_CARD_MIN_STAMPS = 4
export const FIRST_CARD_MAX_STAMPS = 15
export const FIRST_CARD_DEFAULT_STAMPS = 8

export interface FirstCardInput {
  businessName: string
  logoUrl: string
  primaryColor: string
  accentColor: string
  reward: string
  totalStamps: number
  stampIcon: string
}

/** Tarjeta de sellos con lo que el negocio eligió en el onboarding. */
export function buildFirstWalletDto(input: FirstCardInput): CreateWalletDto {
  const totalStamps = Math.min(FIRST_CARD_MAX_STAMPS, Math.max(FIRST_CARD_MIN_STAMPS, Math.round(input.totalStamps)))
  return {
    type: 'stamps',
    businessName: input.businessName.trim(),
    logoUrl: input.logoUrl || null,
    primaryColor: input.primaryColor,
    accentColor: input.accentColor,
    description: '',
    rules: {
      type: 'stamps',
      totalStamps,
      reward: input.reward.trim(),
      stampIcon: input.stampIcon,
      expiresInDays: null,
    },
    theme: buildNewWalletTheme(null),
  }
}
