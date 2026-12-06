/**
 * Configuración operativa de una wallet (espejo de la API). No cambia el diseño del pase:
 * define cómo se registra cada visita y cómo se calculan las ganancias.
 */
export const PURCHASE_AMOUNT_MODES = ['off', 'optional', 'required'] as const
export type PurchaseAmountMode = typeof PURCHASE_AMOUNT_MODES[number]

export interface WalletSettings {
  maxStampsPerScan: number
  purchaseAmount: PurchaseAmountMode
  averageTicket: number | null
  rewardCost: number | null
  currency: string
}

export const DEFAULT_CURRENCY = 'MXN'
export const MIN_STAMPS_PER_SCAN = 1
export const MAX_STAMPS_PER_SCAN = 20
export const MAX_MONEY_AMOUNT = 1_000_000

export const DEFAULT_WALLET_SETTINGS: WalletSettings = {
  maxStampsPerScan: MIN_STAMPS_PER_SCAN,
  purchaseAmount: 'off',
  averageTicket: null,
  rewardCost: null,
  currency: DEFAULT_CURRENCY,
}

/** Configuración efectiva: la API anterior no la envía → valores por defecto (comportamiento clásico). */
export function walletSettingsOf(wallet: { settings?: WalletSettings | null }): WalletSettings {
  return { ...DEFAULT_WALLET_SETTINGS, ...(wallet.settings ?? {}) }
}
