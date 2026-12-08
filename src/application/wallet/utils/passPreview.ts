import { formatMoney } from '@/application/analytics/analyticsFormat'
import { GIFTCARD_SAMPLE_BALANCE } from '@/domain/pass/giftcard'
import type {
  WalletRules, StampsRules, PointsRules, CashbackRules, MembershipRules,
  BundleRules, GiftcardRules, CouponRules, DaypassRules,
} from '@/domain/wallet/entities/WalletRules'
import {
  WHITE, ensureWcagContrast, iconColorOnWhite, isSameColor, type HexColor,
} from '@/application/wallet/utils/colorContrast'

/**
 * Modelo de la vista previa del pase tal como lo arma Apple Wallet (espejo de los
 * `*PassBuilder` y generadores de franja de la API). Es un estimado: Apple y Google
 * ajustan tipografía y espaciado según el dispositivo.
 */

export interface PreviewField {
  label: string
  value: string
}

export interface PreviewStamps {
  total: number
  filled: number
  iconId: string | undefined
  customSvg: string | undefined
}

/** Datos de ejemplo del cliente y del progreso que muestra la vista previa. */
export const PREVIEW_SAMPLE = {
  customerName: 'Oscar Raygoza',
  /** Fracción de sellos/puntos "ganados" para que se vean ambos estados. */
  progressRatio: 0.25,
  memberSince: 'ene 2026',
  expiresAt: '16/9/2027',
} as const

export interface PassPreviewModel {
  /** Campo del encabezado, a la derecha del logo. */
  header: PreviewField | null
  /** Valor grande sobre la franja (los sellos no lo usan: van dentro de la franja). */
  primary: PreviewField | null
  stamps: PreviewStamps | null
  /** Tipos con franja de color (storeCard). Membresía/cupón/evento no la tienen. */
  hasStrip: boolean
  /** Franja del color del fondo, sin degradado (cashback: Apple no le pone imagen). */
  solidStrip: boolean
  secondary: PreviewField[]
}

const NO_EXPIRY_LABEL = 'Sin vencimiento'
const EXPIRES_LABEL = 'VENCIMIENTO'
const HOLDER_LABEL = 'NOMBRE'

function expiryValue(rules: { expiresInDays: number | null }): string {
  return rules.expiresInDays ? PREVIEW_SAMPLE.expiresAt : NO_EXPIRY_LABEL
}

/** Mismo formato que la API en los pases: "$200.00" en MXN, "USD 200.00" en otras monedas. */
function money(amount: number, currency: string): string {
  return formatMoney(amount, currency)
}

function sampleProgress(total: number): number {
  return Math.max(1, Math.round(total * PREVIEW_SAMPLE.progressRatio))
}

type PreviewBuilder<R extends WalletRules> = (rules: R, holder: string) => PassPreviewModel

const PREVIEW_BUILDERS: { [K in WalletRules['type']]: PreviewBuilder<Extract<WalletRules, { type: K }>> } = {
  stamps: (r: StampsRules, holder) => ({
    header: { label: EXPIRES_LABEL, value: expiryValue(r) },
    primary: null,
    stamps: { total: r.totalStamps, filled: sampleProgress(r.totalStamps), iconId: r.stampIcon, customSvg: r.stampCustomSvg },
    hasStrip: true,
    solidStrip: false,
    secondary: [{ label: HOLDER_LABEL, value: holder }, { label: 'RECOMPENSA', value: r.reward }],
  }),
  points: (r: PointsRules, holder) => ({
    header: { label: 'META', value: `${r.rewardThreshold} pts` },
    primary: { label: r.pointsLabel.toUpperCase(), value: String(sampleProgress(r.rewardThreshold)) },
    stamps: null,
    hasStrip: true,
    solidStrip: false,
    secondary: [{ label: HOLDER_LABEL, value: holder }, { label: 'RECOMPENSA', value: r.reward }],
  }),
  cashback: (r: CashbackRules, holder) => ({
    header: { label: 'CASHBACK', value: `${r.cashbackPercent}%` },
    primary: { label: 'SALDO CASHBACK', value: money(0, r.currency) },
    stamps: null,
    hasStrip: true,
    solidStrip: true,
    secondary: [{ label: 'TITULAR', value: holder }, { label: EXPIRES_LABEL, value: expiryValue(r) }],
  }),
  membership: (r: MembershipRules, holder) => ({
    header: null,
    primary: { label: 'NIVEL', value: r.level },
    stamps: null,
    hasStrip: false,
    solidStrip: false,
    secondary: [{ label: 'MIEMBRO DESDE', value: PREVIEW_SAMPLE.memberSince }, { label: HOLDER_LABEL, value: holder }],
  }),
  bundle: (r: BundleRules, holder) => ({
    header: { label: r.label.toUpperCase(), value: String(r.totalUses) },
    primary: { label: 'De un total de', value: `${r.totalUses} ${r.label}` },
    stamps: null,
    hasStrip: true,
    solidStrip: false,
    secondary: [{ label: 'TITULAR', value: holder }, { label: EXPIRES_LABEL, value: expiryValue(r) }],
  }),
  // Igual que el pase real: el saldo una sola vez; el encabezado solo con vencimiento.
  giftcard: (r: GiftcardRules, holder) => ({
    header: r.expiresInDays ? { label: 'VENCE', value: PREVIEW_SAMPLE.expiresAt } : null,
    primary: { label: 'Saldo disponible', value: money(r.initialBalance ?? GIFTCARD_SAMPLE_BALANCE, r.currency) },
    stamps: null,
    hasStrip: true,
    solidStrip: false,
    secondary: [{ label: 'TITULAR', value: holder }],
  }),
  coupon: (r: CouponRules, holder) => ({
    header: null,
    primary: {
      label: 'DESCUENTO',
      value: r.discountType === 'percent' ? `${r.discount}%` : money(r.discount, r.currency ?? 'MXN'),
    },
    stamps: null,
    hasStrip: false,
    solidStrip: false,
    secondary: [{ label: 'TITULAR', value: holder }, { label: 'ESTADO', value: 'Disponible' }],
  }),
  daypass: (r: DaypassRules, holder) => ({
    header: null,
    primary: { label: 'EVENTO', value: r.eventName || 'Tu evento' },
    stamps: null,
    hasStrip: false,
    solidStrip: false,
    secondary: [{ label: 'ASISTENTE', value: holder }, { label: 'LUGAR', value: r.venue || '—' }],
  }),
}

export function buildPassPreview(rules: WalletRules, holder: string = PREVIEW_SAMPLE.customerName): PassPreviewModel {
  const build = PREVIEW_BUILDERS[rules.type] as PreviewBuilder<WalletRules>
  return build(rules, holder)
}

// ── Colores ─────────────────────────────────────────────────────────────────

export interface PreviewColorInput {
  background: HexColor
  accent: HexColor
  /** `null` = automático (texto blanco). */
  text: HexColor | null
  label: HexColor | null
  /** Franja sólida aunque el acento sea distinto (tipos sin imagen de franja). */
  solidStrip?: boolean
}

export interface PreviewColors {
  /** Fondo que realmente usa el pase (oscurecido si el texto automático es blanco y el fondo es claro). */
  background: HexColor
  accent: HexColor
  text: HexColor
  label: HexColor
  /**
   * Franja: degradado diagonal del fondo al acento (como `GradientStripGenerator`);
   * sólida si acento = fondo o el tipo no lleva franja.
   */
  stripGradient: string
  /** Ícono de los sellos activos (dentro del círculo blanco). */
  stampIcon: HexColor
  /** true si el fondo se oscureció para que el texto blanco se lea. */
  backgroundDarkened: boolean
}

const STRIP_GRADIENT_ANGLE_DEG = 135

export function resolvePreviewColors(input: PreviewColorInput): PreviewColors {
  const text = input.text ?? WHITE
  const isWhiteText = text.toUpperCase() === WHITE
  const background = isWhiteText ? ensureWcagContrast(input.background) : input.background
  // Comparar con el fondo original: si se oscureció, la franja sigue siendo de un solo color.
  const isSolid = !!input.solidStrip || isSameColor(input.accent, input.background)
  return {
    background,
    accent: input.accent,
    text,
    label: input.label ?? WHITE,
    stripGradient: isSolid ? background : `linear-gradient(${STRIP_GRADIENT_ANGLE_DEG}deg, ${background} 0%, ${input.accent} 100%)`,
    stampIcon: iconColorOnWhite(background),
    backgroundDarkened: background.toUpperCase() !== input.background.toUpperCase(),
  }
}

// ── Cuadrícula de sellos (mismo criterio que `computeGrid` de la API) ───────

/** Máximo de sellos por fila en la franja. */
export const MAX_STAMPS_PER_ROW = 5
/** Hasta este total los sellos se reparten en dos filas balanceadas. */
const TWO_ROW_LIMIT = MAX_STAMPS_PER_ROW * 2
const TWO_ROWS = 2

export function stampGridColumns(total: number): number {
  if (total <= MAX_STAMPS_PER_ROW) return total
  if (total <= TWO_ROW_LIMIT) return Math.ceil(total / TWO_ROWS)
  return MAX_STAMPS_PER_ROW
}
