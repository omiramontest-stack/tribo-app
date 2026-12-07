import { MIN_STAMPS_PER_SCAN } from '@/domain/wallet/entities/WalletSettings'

/**
 * Sellos en un escaneo: el máximo lo pone la configuración de la wallet, sin pasarse de
 * lo que le falta a la tarjeta. Por defecto se propone ese máximo (lo que el negocio
 * configuró) para no tener que escanear varias veces.
 */
export function maxStampsForScan(maxStampsPerScan: number, currentStamps: number, totalStamps: number): number {
  const remaining = totalStamps - currentStamps
  return Math.max(MIN_STAMPS_PER_SCAN, Math.min(maxStampsPerScan, remaining))
}

export function clampStampsForScan(quantity: number, max: number): number {
  return Math.min(max, Math.max(MIN_STAMPS_PER_SCAN, Math.round(quantity)))
}

/** ¿Con estos sellos se completa la tarjeta? */
export function completesCard(quantity: number, currentStamps: number, totalStamps: number): boolean {
  return currentStamps + quantity >= totalStamps
}
