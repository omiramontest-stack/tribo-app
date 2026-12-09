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
  /** Términos escritos por el negocio; `null` = usa los estándar de su tipo. */
  businessRules?: string | null
  /** Términos que ve el cliente (los del negocio o los estándar), calculados por la API. */
  terms?: string
  /** Términos estándar del tipo de wallet, armados con sus reglas (para el editor). */
  standardTerms?: string
  rules: WalletRules
  theme?: WalletThemeOverrides | null
  /** Escaneo y ganancias. Usar `walletSettingsOf` (las versiones previas de la API no lo envían). */
  settings?: WalletSettings
  createdAt: string
  deletedAt?: string | null
}
