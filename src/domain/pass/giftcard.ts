import type { GiftcardData } from '@/domain/pass/entities/PassData'
import { MAX_MONEY_AMOUNT } from '@/domain/wallet/entities/WalletSettings'

/**
 * Gift card recargable: el saldo sube con cada recarga y baja con cada canje. En cero
 * el pase sigue activo para volver a recargarse (la API no lo completa ni lo borra).
 */
export type GiftcardAction = 'add_giftcard' | 'subtract_giftcard'

/** Por qué un monto capturado no se puede enviar. */
export type GiftcardAmountIssue = 'invalid' | 'too_large' | 'insufficient_balance'

/** Montos de recarga sugeridos además del valor de la tarjeta. */
export const GIFTCARD_RELOAD_PRESETS: readonly number[] = [100, 200, 500, 1000]

/** Atajos de recarga mostrados a la vez (el valor de la tarjeta va primero). */
const MAX_RELOAD_SHORTCUTS = 4
const CENTS = 100
const DAY_MS = 86_400_000

export function roundCents(value: number): number {
  return Math.round(value * CENTS) / CENTS
}

/**
 * Convierte lo que se escribió en el campo a un monto: acepta "1,250.50" y "$ 80",
 * redondea a centavos y devuelve `null` si no es un número.
 */
export function parseMoneyInput(raw: string): number | null {
  const cleaned = raw.replace(/[$,\s]/g, '')
  if (!cleaned) return null
  const value = Number(cleaned)
  return Number.isFinite(value) ? roundCents(value) : null
}

export function giftcardAmountIssue(
  action: GiftcardAction,
  amount: number | null,
  balance: number,
): GiftcardAmountIssue | null {
  if (amount === null || amount <= 0) return 'invalid'
  if (amount > MAX_MONEY_AMOUNT) return 'too_large'
  if (action === 'subtract_giftcard' && amount > balance) return 'insufficient_balance'
  return null
}

export function giftcardBalanceAfter(action: GiftcardAction, balance: number, amount: number): number {
  return roundCents(action === 'add_giftcard' ? balance + amount : balance - amount)
}

/** Lo que falta cubrir por otro medio cuando la compra supera el saldo. */
export function giftcardShortfall(balance: number, amount: number): number {
  return roundCents(Math.max(0, amount - balance))
}

/** Atajos de recarga: el valor de la tarjeta primero y luego los sugeridos, sin repetir. */
export function giftcardReloadShortcuts(initialBalance: number): number[] {
  const values = [initialBalance, ...GIFTCARD_RELOAD_PRESETS].filter(v => v > 0)
  return [...new Set(values)].slice(0, MAX_RELOAD_SHORTCUTS)
}

/**
 * Proporción (0–1) del saldo para la barra de la tarjeta. Tras recargas el saldo puede
 * superar el inicial: entonces la referencia es el saldo actual y la barra queda llena.
 */
export function giftcardBalanceRatio(data: Pick<GiftcardData, 'initialBalance' | 'currentBalance'>): number {
  const reference = Math.max(data.initialBalance, data.currentBalance)
  return reference > 0 ? data.currentBalance / reference : 0
}

/**
 * Vigencia que tendrá la tarjeta tras recargarla (espejo de la API): hoy + días de la
 * wallet, sin acortar una fecha más lejana. `null` si la recarga no la cambia (tarjeta
 * emitida sin vencimiento o wallet sin días de vigencia).
 */
export function expiryAfterReload(
  currentExpiresAt: string | null,
  validityDays: number | null,
  now: number = Date.now(),
): string | null {
  if (!currentExpiresAt || !validityDays) return null
  const renewed = now + validityDays * DAY_MS
  return renewed > new Date(currentExpiresAt).getTime() ? new Date(renewed).toISOString() : null
}
