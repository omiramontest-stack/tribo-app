import { isSameColor, needsDarkeningForWhiteText, type HexColor } from '@/application/wallet/utils/colorContrast'

/**
 * Paletas sugeridas para el pase. Todas tienen fondo oscuro, legible con texto blanco
 * (contraste WCAG ≥ 4.5), así el fondo no se oscurece de forma automática.
 *
 * - `gradient`: la franja va del fondo al acento.
 * - `solid`: acento = fondo, la franja sale del mismo color que el pase.
 *
 * Las primeras {@link FEATURED_PALETTES_COUNT} de cada grupo son las destacadas; el resto
 * se muestra con "Ver más". Para agregar una, añádela al final de su grupo: en desarrollo
 * se avisa si su fondo no es legible con texto blanco.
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
  gradient('Terracota', '#7C2D12', '#FDBA74'),
  gradient('Medianoche', '#0F172A', '#A78BFA'),
  gradient('Olivo', '#3F4A1F', '#D9F99D'),
  gradient('Rosa', '#831843', '#F9A8D4'),
  gradient('Menta', '#134E4A', '#99F6E4'),
  gradient('Fuego', '#991B1B', '#FBBF24'),
  gradient('Carbón', '#18181B', '#FACC15'),
  gradient('Cielo', '#075985', '#BAE6FD'),
  gradient('Oro', '#1C1917', '#D4AF37'),
  gradient('Lavanda', '#5B21B6', '#DDD6FE'),
  gradient('Lima', '#1A2E05', '#A3E635'),
  gradient('Pizarra', '#334155', '#FB923C'),
]

export const SOLID_PALETTES: readonly BrandPalette[] = [
  solid('Grafito', '#1F2937'),
  solid('Marino', '#1E3A8A'),
  solid('Esmeralda', '#065F46'),
  solid('Borgoña', '#7F1D1D'),
  solid('Espresso', '#4E342E'),
  solid('Índigo', '#4C1D95'),
  solid('Negro', '#0A0A0A'),
  solid('Petróleo', '#115E59'),
  solid('Azul rey', '#1D4ED8'),
  solid('Fucsia', '#A21CAF'),
  solid('Rojo', '#B91C1C'),
  solid('Cobre', '#9A3412'),
  solid('Oliva', '#4D5B1F'),
  solid('Uva', '#581C87'),
  solid('Naranja', '#C2410C'),
  solid('Frambuesa', '#BE185D'),
  solid('Acero', '#475569'),
  solid('Pino', '#14532D'),
]

/** Paletas visibles por grupo antes de "Ver más" (dos filas de la cuadrícula de 3). */
export const FEATURED_PALETTES_COUNT = 6

export const DEFAULT_BRAND_PALETTE: BrandPalette = GRADIENT_PALETTES[0]

/** Franja del mismo color que el fondo (sin degradado). */
export function isSolidColorPair(primary: HexColor, accent: HexColor): boolean {
  return isSameColor(primary, accent)
}

export function isPaletteSelected(palette: BrandPalette, primary: HexColor, accent: HexColor): boolean {
  return isSameColor(palette.primary, primary) && isSameColor(palette.accent, accent)
}

if (import.meta.env.DEV) {
  const unreadable = [...GRADIENT_PALETTES, ...SOLID_PALETTES].filter(p => needsDarkeningForWhiteText(p.primary))
  if (unreadable.length) console.warn('[brandPalettes] Fondo sin contraste AA con texto blanco:', unreadable.map(p => p.name))
}
