import { isSameColor, type HexColor } from '@/application/wallet/utils/colorContrast'

/**
 * Paletas sugeridas para el pase. Todas tienen fondo oscuro, legible con texto blanco
 * (contraste WCAG ≥ 4.5), así el fondo no se oscurece de forma automática.
 *
 * - `gradient`: la franja va del fondo al acento.
 * - `solid`: acento = fondo, la franja sale del mismo color que el pase.
 */
export type BrandPaletteStyle = 'gradient' | 'solid'

export interface BrandPalette {
  name: string
  primary: HexColor
  accent: HexColor
  style: BrandPaletteStyle
}

function gradient(name: string, primary: HexColor, accent: HexColor): BrandPalette {
  return { name, primary, accent, style: 'gradient' }
}

function solid(name: string, color: HexColor): BrandPalette {
  return { name, primary: color, accent: color, style: 'solid' }
}

export const GRADIENT_PALETTES: readonly BrandPalette[] = [
  gradient('Bosque', '#1B3A2D', '#F5A623'),
  gradient('Noche', '#111827', '#22D3EE'),
  gradient('Vino', '#5B1A2E', '#F4B860'),
  gradient('Océano', '#0B3D5C', '#5EEAD4'),
  gradient('Cacao', '#3E2723', '#FFB74D'),
  gradient('Ciruela', '#3B1F5C', '#F472B6'),
]

export const SOLID_PALETTES: readonly BrandPalette[] = [
  solid('Grafito', '#1F2937'),
  solid('Marino', '#1E3A8A'),
  solid('Esmeralda', '#065F46'),
  solid('Borgoña', '#7F1D1D'),
  solid('Espresso', '#4E342E'),
  solid('Índigo', '#4C1D95'),
]

export const DEFAULT_BRAND_PALETTE: BrandPalette = GRADIENT_PALETTES[0]

/** Franja del mismo color que el fondo (sin degradado). */
export function isSolidColorPair(primary: HexColor, accent: HexColor): boolean {
  return isSameColor(primary, accent)
}

export function isPaletteSelected(palette: BrandPalette, primary: HexColor, accent: HexColor): boolean {
  return isSameColor(palette.primary, primary) && isSameColor(palette.accent, accent)
}
