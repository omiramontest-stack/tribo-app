import type { PassData } from '@/domain/pass/entities/PassData'

/**
 * Caducidad de un pase. No bloquea su uso: el panel solo la señala, una visita sobre
 * un pase de lealtad caducado le renueva la vigencia y una recarga de gift card la
 * reinicia (lo decide la API; mismo criterio).
 */
export interface PassExpiryExtension {
  previousExpiresAt: string
  expiresAt: string
}

/** Tipos cuya vigencia se renueva al registrar una visita (espejo de la API). */
const EXTENDS_ON_VISIT = new Set<PassData['type']>(['stamps', 'points', 'cashback'])

/** Tipos prepagados cuya vigencia se reinicia al recargar saldo (espejo de la API). */
const RENEWS_ON_RELOAD = new Set<PassData['type']>(['giftcard'])

export function passExpiresAt(data: PassData): string | null {
  return 'expiresAt' in data ? (data.expiresAt ?? null) : null
}

export function isPassExpired(data: PassData, now: number = Date.now()): boolean {
  const expiresAt = passExpiresAt(data)
  return !!expiresAt && new Date(expiresAt).getTime() <= now
}

export function extendsOnVisit(type: PassData['type']): boolean {
  return EXTENDS_ON_VISIT.has(type)
}

export function renewsOnReload(type: PassData['type']): boolean {
  return RENEWS_ON_RELOAD.has(type)
}
