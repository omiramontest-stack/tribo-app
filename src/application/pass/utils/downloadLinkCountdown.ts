import { MS_PER_SECOND, SECONDS_PER_MINUTE } from '@/application/common/time'

const SECONDS_DIGITS = 2

/** Segundos que faltan para `deadline` (ISO o epoch ms); nunca negativo. */
export function secondsUntil(deadline: string | number, now: number = Date.now()): number {
  const target = typeof deadline === 'number' ? deadline : new Date(deadline).getTime()
  return Math.max(0, Math.ceil((target - now) / MS_PER_SECOND))
}

/** 542 → "9:02" */
export function formatCountdown(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds))
  const minutes = Math.floor(s / SECONDS_PER_MINUTE)
  const rest = String(s % SECONDS_PER_MINUTE).padStart(SECONDS_DIGITS, '0')
  return `${minutes}:${rest}`
}

/** Último minuto: se avisa visualmente que el QR está por vencer. */
export const EXPIRING_SOON_SECONDS = SECONDS_PER_MINUTE
