/**
 * Utilidades de contraste (WCAG 2.x). Espejo de las de la API (`colorUtils.ts` y
 * `WalletTheme.ts`) para que la vista previa y las validaciones del panel coincidan
 * con lo que realmente generan Apple/Google Wallet.
 */

export type HexColor = string

/** Contraste mínimo del texto sobre el fondo (WCAG AA, texto normal). Igual que la API. */
export const MIN_TEXT_CONTRAST = 4.5
/** Contraste mínimo de un ícono/gráfico sobre su fondo (WCAG AA, elementos no textuales). */
export const MIN_GRAPHIC_CONTRAST = 3

export const WHITE: HexColor = '#FFFFFF'
/** Tinta casi negra que usa la API cuando el color de marca no se ve sobre blanco. */
export const NEAR_BLACK: HexColor = '#1A1A1A'

// ── Fórmula de luminancia relativa (WCAG) ─────────────────────────────────────
const RGB_MAX = 255
const SRGB_LINEAR_THRESHOLD = 0.03928
const SRGB_LINEAR_DIVISOR = 12.92
const SRGB_GAMMA_OFFSET = 0.055
const SRGB_GAMMA_SCALE = 1.055
const SRGB_GAMMA = 2.4
const LUMINANCE_WEIGHTS = { r: 0.2126, g: 0.7152, b: 0.0722 } as const
/** Término de flare de la fórmula de contraste: (L1 + 0.05) / (L2 + 0.05). */
const CONTRAST_FLARE = 0.05

// ── Oscurecido del fondo (mismo algoritmo que `ensureWcagContrast` de la API) ─
const DARKEN_STEP = 0.07
const MAX_DARKEN_STEPS = 20

const HEX_PATTERN = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i
const SHORT_HEX_LENGTH = 3
const HEX_RADIX = 16
const CHANNEL_HEX_DIGITS = 2

interface Rgb { r: number; g: number; b: number }

export function isHexColor(value: string | null | undefined): value is HexColor {
  return !!value && HEX_PATTERN.test(value.trim())
}

function toRgb(hex: HexColor): Rgb {
  let clean = hex.trim().replace('#', '')
  if (clean.length === SHORT_HEX_LENGTH) clean = [...clean].map(c => c + c).join('')
  const channel = (index: number) =>
    parseInt(clean.substring(index * CHANNEL_HEX_DIGITS, (index + 1) * CHANNEL_HEX_DIGITS), HEX_RADIX)
  return { r: channel(0), g: channel(1), b: channel(2) }
}

function toHex({ r, g, b }: Rgb): HexColor {
  return `#${[r, g, b].map(c => c.toString(HEX_RADIX).padStart(CHANNEL_HEX_DIGITS, '0')).join('')}`
}

function linearize(channel: number): number {
  const c = channel / RGB_MAX
  return c <= SRGB_LINEAR_THRESHOLD
    ? c / SRGB_LINEAR_DIVISOR
    : ((c + SRGB_GAMMA_OFFSET) / SRGB_GAMMA_SCALE) ** SRGB_GAMMA
}

export function relativeLuminance(hex: HexColor): number {
  const { r, g, b } = toRgb(hex)
  return LUMINANCE_WEIGHTS.r * linearize(r) + LUMINANCE_WEIGHTS.g * linearize(g) + LUMINANCE_WEIGHTS.b * linearize(b)
}

export function contrastRatio(a: HexColor, b: HexColor): number {
  const [lighter, darker] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x)
  return (lighter + CONTRAST_FLARE) / (darker + CONTRAST_FLARE)
}

function darken(hex: HexColor, amount: number): HexColor {
  const { r, g, b } = toRgb(hex)
  const scale = (c: number) => Math.max(0, Math.round(c * (1 - amount)))
  return toHex({ r: scale(r), g: scale(g), b: scale(b) })
}

/**
 * Oscurece el fondo hasta que el texto BLANCO tenga contraste AA. Es lo que hace la API
 * al generar el pase de Apple cuando el texto es blanco (modo automático).
 */
export function ensureWcagContrast(hex: HexColor, minRatio = MIN_TEXT_CONTRAST): HexColor {
  let color = toHex(toRgb(hex))
  for (let step = 0; step < MAX_DARKEN_STEPS; step++) {
    if (contrastRatio(color, WHITE) >= minRatio) return color
    color = darken(color, DARKEN_STEP)
  }
  return color
}

/** Color del ícono dentro de un círculo blanco (sellos activos). Igual que la API. */
export function iconColorOnWhite(primaryColor: HexColor): HexColor {
  return contrastRatio(primaryColor, WHITE) >= MIN_GRAPHIC_CONTRAST ? primaryColor : NEAR_BLACK
}

/** true si el texto blanco no se lee sobre este fondo sin oscurecerlo. */
export function needsDarkeningForWhiteText(background: HexColor): boolean {
  return contrastRatio(background, WHITE) < MIN_TEXT_CONTRAST
}

/** Redondea un ratio para mostrarlo ("4.5:1"). */
const RATIO_DISPLAY_DECIMALS = 1
export function formatContrastRatio(ratio: number): string {
  return `${ratio.toFixed(RATIO_DISPLAY_DECIMALS)}:1`
}

/** Mismo color sin importar mayúsculas (`#1b3a2d` === `#1B3A2D`). */
export function isSameColor(a: HexColor, b: HexColor): boolean {
  return a.toUpperCase() === b.toUpperCase()
}
