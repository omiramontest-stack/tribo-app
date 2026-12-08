import type { GiftcardData } from '@/domain/pass/entities/PassData'
import type { GiftcardRules } from '@/domain/wallet/entities/WalletRules'
import { MAX_MONEY_AMOUNT } from '@/domain/wallet/entities/WalletSettings'

/**
 * Gift card recargable: el saldo sube con cada recarga y baja con cada canje. En cero
 * el pase sigue activo para volver a recargarse (la API no lo completa ni lo borra).
 */
export type GiftcardAction = 'add_giftcard' | 'subtract_giftcard'

/** Por qué un monto capturado no se puede enviar. */
export type GiftcardAmountIssue = 'invalid' | 'too_large' | 'insufficient_balance'

/** Montos rápidos por defecto cuando la wallet no define los suyos. */
export const GIFTCARD_DEFAULT_PRESETS: readonly number[] = [100, 200, 500, 1000]

/** Montos rápidos que puede definir una wallet (igual que la API). */
export const MAX_GIFTCARD_PRESETS = 6

/** Saldo de ejemplo para la vista previa cuando la wallet no sugiere un monto. */
export const GIFTCARD_SAMPLE_BALANCE = 500

/** Atajos mostrados a la vez cuando se usan los montos por defecto. */
const MAX_AMOUNT_SHORTCUTS = 4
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

/** Montos rápidos sin duplicados, positivos y en orden ascendente. */
export function normalizePresetAmounts(amounts: readonly number[]): number[] {
  return [...new Set(amounts.filter(a => a > 0).map(roundCents))].sort((a, b) => a - b)
}

/**
 * Atajos de monto para emitir o recargar: los montos rápidos de la wallet si los tiene;
 * si no, la carga sugerida primero y luego los montos por defecto, sin repetir.
 */
export function giftcardAmountShortcuts(rules: Pick<GiftcardRules, 'initialBalance' | 'presetAmounts'>): number[] {
  if (rules.presetAmounts?.length) return normalizePresetAmounts(rules.presetAmounts).slice(0, MAX_GIFTCARD_PRESETS)
  const values = [rules.initialBalance ?? 0, ...GIFTCARD_DEFAULT_PRESETS].filter(v => v > 0)
  return [...new Set(values)].slice(0, MAX_AMOUNT_SHORTCUTS)
}

/** Carga inicial de una tarjeta nueva: la elegida al emitir o, si no, la sugerida. */
export function resolveInitialBalance(chosen: number | null, rules: Pick<GiftcardRules, 'initialBalance'>): number | null {
  const amount = chosen ?? rules.initialBalance
  return amount === null ? null : roundCents(amount)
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
