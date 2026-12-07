import type { WalletThemeBack, WalletThemeOverrides } from '@/domain/wallet/entities/WalletTheme'

/**
 * Modelo de diseño simplificado de una wallet.
 *
 * La UI solo expone: logo, Fondo (`primaryColor`), Acento (`accentColor`), color del
 * texto (automático o personalizado), el texto del QR y los datos de contacto; en
 * niveles, Fondo y Acento del nivel.
 *
 * REGLA: ocultar no es borrar. Las wallets y niveles existentes pueden tener opciones
 * avanzadas que la UI ya no muestra (degradado, tipografía, imagen
 * de franja, logo de override, otro tipo de código de barras). Al editar:
 *   - todo lo que el usuario no toca se envía exactamente igual;
 *   - un override de logo/fondo/acento solo se reemplaza si el usuario cambia ese campo;
 *   - las opciones avanzadas solo se quitan si el usuario lo pide explícitamente
 *     (`withoutAdvancedDesign`).
 * Así ningún pase en producción cambia de aspecto por abrir y guardar el formulario.
 */

// ── Helpers ──────────────────────────────────────────────────────────────────

function clone<T>(value: T): T {
  return value == null ? value : (JSON.parse(JSON.stringify(value)) as T)
}

function isEmptyValue(value: unknown): boolean {
  return value === undefined || value === '' ||
    (typeof value === 'object' && value !== null && Object.keys(value).length === 0)
}

/** Quita claves vacías (`undefined`, `''`, `{}`) en los dos niveles del theme. `null` se conserva: es un valor explícito. */
export function pruneTheme(theme: WalletThemeOverrides | null | undefined): WalletThemeOverrides | null {
  if (!theme) return null
  const out: Record<string, unknown> = {}
  for (const [section, value] of Object.entries(theme)) {
    if (value && typeof value === 'object') {
      const inner = Object.fromEntries(Object.entries(value).filter(([, v]) => !isEmptyValue(v)))
      if (Object.keys(inner).length > 0) out[section] = inner
    } else if (!isEmptyValue(value)) {
      out[section] = value
    }
  }
  return Object.keys(out).length > 0 ? (out as WalletThemeOverrides) : null
}

// ── Opciones avanzadas (ocultas en la UI, conservadas) ───────────────────────

/** Etiquetas de las opciones avanzadas que tiene un theme, para avisar al usuario. */
export function advancedDesignFeatures(theme: WalletThemeOverrides | null | undefined): string[] {
  if (!theme) return []
  const features: string[] = []
  if (theme.colors?.gradientTo) features.push('degradado')
  if (theme.typography?.fontKey && theme.typography.fontKey !== 'system') features.push('tipografía')
  if (theme.assets?.stripImageUrl) features.push('imagen de franja')
  if (theme.barcode?.format && theme.barcode.format !== 'qr') features.push('código de barras')
  return features
}

/** Quita las opciones avanzadas (acción explícita del usuario). */
export function withoutAdvancedDesign(theme: WalletThemeOverrides): WalletThemeOverrides {
  const next = clone(theme)
  // El color del texto ya es una opción visible (TextColorField): no se quita aquí.
  if (next.colors) delete next.colors.gradientTo
  delete next.typography
  if (next.assets) delete next.assets.stripImageUrl
  if (next.barcode?.format && next.barcode.format !== 'qr') next.barcode = { ...next.barcode, format: 'qr' }
  return next
}

// ── Crear ────────────────────────────────────────────────────────────────────

const BACK_FIELDS: (keyof WalletThemeBack)[] = ['website', 'phone', 'address', 'instagram', 'facebook', 'tiktok']

/** Theme de una wallet NUEVA: siempre QR + color de texto elegido + texto alterno + contacto. */
export function buildNewWalletTheme(theme: WalletThemeOverrides | null | undefined): WalletThemeOverrides {
  const altText = theme?.barcode?.altText?.trim()
  const { foreground, label } = theme?.colors ?? {}
  const textColors = { ...(foreground ? { foreground } : {}), ...(label ? { label } : {}) }
  const back: WalletThemeBack = {}
  for (const key of BACK_FIELDS) {
    const value = theme?.back?.[key]?.trim()
    if (value) back[key] = value
  }
  return {
    ...(Object.keys(textColors).length > 0 ? { colors: textColors } : {}),
    barcode: { format: 'qr', ...(altText ? { altText } : {}) },
    ...(Object.keys(back).length > 0 ? { back } : {}),
  }
}

// ── Editar wallet ────────────────────────────────────────────────────────────

export interface WalletDesignSource {
  logoUrl: string | null
  primaryColor: string
  accentColor: string
  theme?: WalletThemeOverrides | null
}

export interface EditableWalletDesign {
  logoUrl: string
  primaryColor: string
  accentColor: string
  theme: WalletThemeOverrides
}

/**
 * Valores que el cliente ve hoy (un override del theme gana sobre el campo de la wallet).
 * Misma semántica que `resolveWalletTheme` de la API: un override `null` NO oculta el
 * logo, cae al de la wallet (`??`).
 */
function effectiveDesign(wallet: WalletDesignSource) {
  const t = wallet.theme
  return {
    logoUrl: t?.assets?.logoUrl ?? wallet.logoUrl ?? '',
    primaryColor: t?.colors?.background || wallet.primaryColor,
    accentColor: t?.colors?.accent || wallet.accentColor,
  }
}

/** Carga el formulario con lo que el cliente ve y una copia íntegra del theme. */
export function toEditableWalletDesign(wallet: WalletDesignSource): EditableWalletDesign {
  return { ...effectiveDesign(wallet), theme: clone(wallet.theme) ?? {} }
}

export interface WalletDesignUpdate {
  logoUrl: string | null
  primaryColor: string
  accentColor: string
  theme: WalletThemeOverrides | null
}

/**
 * Construye el update conservando todo lo que el usuario no cambió.
 * Si cambió el logo/fondo/acento, el nuevo valor va al campo de la wallet y se quita
 * el override correspondiente (si no, el cambio no se vería). Si no lo cambió, campo
 * y override se envían tal como estaban.
 */
export function buildWalletDesignUpdate(original: WalletDesignSource, edited: EditableWalletDesign): WalletDesignUpdate {
  const before = effectiveDesign(original)
  const theme = clone(edited.theme)

  const logoChanged = edited.logoUrl.trim() !== before.logoUrl
  const bgChanged = edited.primaryColor !== before.primaryColor
  const accentChanged = edited.accentColor !== before.accentColor

  if (logoChanged && theme.assets) delete theme.assets.logoUrl
  if (bgChanged && theme.colors) delete theme.colors.background
  if (accentChanged && theme.colors) delete theme.colors.accent

  return {
    logoUrl: logoChanged ? (edited.logoUrl.trim() || null) : original.logoUrl,
    primaryColor: bgChanged ? edited.primaryColor : original.primaryColor,
    accentColor: accentChanged ? edited.accentColor : original.accentColor,
    theme: pruneTheme(theme),
  }
}

// ── Niveles (tiers) ──────────────────────────────────────────────────────────

/** Copia íntegra del config del nivel: la UI solo edita Fondo y Acento. */
export function toEditableTierTheme(config: WalletThemeOverrides | null | undefined): WalletThemeOverrides {
  return clone(config) ?? {}
}

/** `null` = el nivel hereda el diseño de la wallet. */
export function buildTierConfig(theme: WalletThemeOverrides): WalletThemeOverrides | null {
  return pruneTheme(theme)
}
