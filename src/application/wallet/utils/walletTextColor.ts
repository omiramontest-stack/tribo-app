import type { WalletThemeOverrides } from '@/domain/wallet/entities/WalletTheme'
import { MIN_TEXT_CONTRAST, WHITE, contrastRatio, isHexColor, type HexColor } from '@/application/wallet/utils/colorContrast'

/**
 * Color del texto del pase (Apple Wallet: `foregroundColor` y `labelColor`).
 *
 *  - auto:   sin override. El texto es blanco y, si el fondo es claro, la API lo
 *            oscurece para que se lea (comportamiento histórico, no se toca).
 *  - custom: el negocio elige el color del texto y de las etiquetas.
 *
 * Google Wallet decide el color del texto por su cuenta según el fondo.
 */
export type TextColorMode = 'auto' | 'custom'

export interface TextColorState {
  mode: TextColorMode
  text: HexColor
  label: HexColor
}

export type TextColorField = 'text' | 'label'
const TEXT_COLOR_FIELDS: readonly TextColorField[] = ['text', 'label']

/** Lo que ve hoy el cliente: un override ausente equivale a blanco (default de la API). */
export function readTextColors(theme: WalletThemeOverrides | null | undefined): TextColorState {
  const fg = theme?.colors?.foreground
  const lb = theme?.colors?.label
  return {
    mode: fg || lb ? 'custom' : 'auto',
    text: fg || WHITE,
    label: lb || WHITE,
  }
}

/** Aplica la elección al theme sin tocar el resto de sus valores. */
export function withTextColors(theme: WalletThemeOverrides, state: TextColorState): WalletThemeOverrides {
  const colors = { ...(theme.colors ?? {}) }
  if (state.mode === 'auto') {
    delete colors.foreground
    delete colors.label
  } else {
    colors.foreground = state.text
    colors.label = state.label
  }
  const next: WalletThemeOverrides = { ...theme, colors }
  if (Object.keys(colors).length === 0) delete next.colors
  return next
}

export interface TextContrastIssue {
  field: TextColorField
  ratio: number
}

/** Colores personalizados que no alcanzan el contraste mínimo (la API los rechaza con LOW_CONTRAST). */
export function textContrastIssues(state: TextColorState, background: HexColor): TextContrastIssue[] {
  if (state.mode !== 'custom' || !isHexColor(background)) return []
  return TEXT_COLOR_FIELDS
    .filter(field => isHexColor(state[field]))
    .map(field => ({ field, ratio: contrastRatio(state[field], background) }))
    .filter(issue => issue.ratio < MIN_TEXT_CONTRAST)
}
