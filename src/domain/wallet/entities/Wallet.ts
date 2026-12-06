import type { WalletRules } from './WalletRules'
import type { WalletThemeOverrides } from './WalletTheme'
import type { WalletSettings } from './WalletSettings'

export type WalletType = 'stamps' | 'membership' | 'points' | 'cashback' | 'daypass' | 'bundle' | 'giftcard' | 'coupon'

export interface Wallet {
  id: string
  organizationId?: string
  type: WalletType
  businessName: string
  logoUrl: string | null
  primaryColor: string
  accentColor: string
  description: string
  businessRules?: string | null
  rules: WalletRules
  theme?: WalletThemeOverrides | null
  /** Escaneo y ganancias. Usar `walletSettingsOf` (las versiones previas de la API no lo envían). */
  settings?: WalletSettings
  createdAt: string
  deletedAt?: string | null
}
