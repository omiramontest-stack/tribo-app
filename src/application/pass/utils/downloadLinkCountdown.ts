/** Segundos que faltan para `deadline` (ISO o epoch ms); nunca negativo. */
export function secondsUntil(deadline: string | number, now: number = Date.now()): number {
  const target = typeof deadline === 'number' ? deadline : new Date(deadline).getTime()
  return Math.max(0, Math.ceil((target - now) / 1000))
}

/** 542 → "9:02" */
export function formatCountdown(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/** Último minuto: se avisa visualmente que el QR está por vencer. */
export const EXPIRING_SOON_SECONDS = 60
