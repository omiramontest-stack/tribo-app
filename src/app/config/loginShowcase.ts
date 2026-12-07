import type { WalletRules } from '@/domain/wallet/entities/WalletRules'
import type { HexColor } from '@/application/wallet/utils/colorContrast'

/**
 * Contenido de la vitrina animada del login: pases de ejemplo y actividad simulada.
 * Son ejemplos ilustrativos, no datos de clientes reales.
 */
export interface ShowcasePass {
  businessName: string
  background: HexColor
  accent: HexColor
  rules: WalletRules
}

export const SHOWCASE_PASSES: readonly ShowcasePass[] = [
  {
    businessName: 'Café Luna',
    background: '#1B3A2D',
    accent: '#F5A623',
    rules: { type: 'stamps', totalStamps: 8, reward: 'Una bebida gratis', stampIcon: 'coffee', expiresInDays: null },
  },
  {
    businessName: 'Studio Fit',
    background: '#3B1F5C',
    accent: '#F472B6',
    rules: { type: 'points', pointsLabel: 'puntos', reward: 'Una clase gratis', rewardThreshold: 200, expiresInDays: null },
  },
  {
    businessName: 'Mercado Verde',
    background: '#0B3D5C',
    accent: '#5EEAD4',
    rules: { type: 'cashback', cashbackPercent: 5, currency: 'MXN', expiresInDays: null },
  },
]

export const SHOWCASE_ACTIVITY: readonly { emoji: string; text: string }[] = [
  { emoji: '☕', text: 'Ana ganó su sello 7 de 8' },
  { emoji: '🎁', text: 'Luis canjeó su bebida gratis' },
  { emoji: '⭐', text: 'Sofía sumó 40 puntos' },
  { emoji: '💸', text: 'Diego recibió $12 de cashback' },
  { emoji: '📍', text: '3 clientes cerca de tu local' },
]

export const SHOWCASE_HEADLINE_WORDS: readonly string[] = ['clientes fieles', 'ventas reales', 'visitas que regresan']

/** Ritmo de la vitrina (ms). */
export const SHOWCASE_TIMING = {
  passRotation: 3600,
  activityRotation: 2400,
  headlineRotation: 2800,
} as const
