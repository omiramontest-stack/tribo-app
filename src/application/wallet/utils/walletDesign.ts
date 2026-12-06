import type { WalletThemeBack, WalletThemeOverrides } from '@/domain/wallet/entities/WalletTheme'

/**
 * Modelo de diseño simplificado de una wallet.
 *
 * Lo que el usuario puede personalizar:
 *  - Wallet: logo, Fondo (`primaryColor`) y Acento (`accentColor`) como campos propios,
 *    más el texto alterno del QR y los datos de contacto del reverso (`theme`).
 *  - Nivel (tier): solo Fondo y Acento (`theme.colors.background/accent`).
 *
 * Fuera del modelo (no funcionaban bien o confundían): tipografía, degradado,
 * colores de texto/etiquetas, logo de override e imagen de franja. El código de
 * barras siempre es QR. El texto del pase lo mantiene legible la API
 * (`ensureWcagContrast`), así que no se expone como opción.
 *
 * Estas funciones se aplican al cargar y al guardar, de modo que editar una wallet
 * antigua limpia también los overrides que ya no se usan.
 */

const BACK_FIELDS: (keyof WalletThemeBack)[] = ['website', 'phone', 'address', 'instagram']

function cleanBack(back: WalletThemeBack | undefined): WalletThemeBack | undefined {
  if (!back) return undefined
  const out: WalletThemeBack = {}
  for (const key of BACK_FIELDS) {
    const value = back[key]?.trim()
    if (value) out[key] = value
  }
  return Object.keys(out).length > 0 ? out : undefined
}

/** Theme de una wallet: QR (siempre) + texto alterno + datos de contacto. */
export function sanitizeWalletTheme(theme: WalletThemeOverrides | null | undefined): WalletThemeOverrides {
  const altText = theme?.barcode?.altText?.trim()
  const back = cleanBack(theme?.back)
  return {
    barcode: { format: 'qr', ...(altText ? { altText } : {}) },
    ...(back ? { back } : {}),
  }
}

/** Theme de un nivel: solo Fondo y Acento. `null` = hereda el diseño de la wallet. */
export function sanitizeTierTheme(theme: WalletThemeOverrides | null | undefined): WalletThemeOverrides | null {
  const background = theme?.colors?.background
  const accent = theme?.colors?.accent
  if (!background && !accent) return null
  return {
    colors: {
      ...(background ? { background } : {}),
      ...(accent ? { accent } : {}),
    },
  }
}

export interface EditableWalletDesign {
  logoUrl: string
  primaryColor: string
  accentColor: string
  theme: WalletThemeOverrides
}

interface WalletDesignSource {
  logoUrl: string | null
  primaryColor: string
  accentColor: string
  theme?: WalletThemeOverrides | null
}

/**
 * Convierte una wallet (posiblemente con overrides antiguos) al modelo simplificado
 * sin cambiar lo que el cliente ve hoy: un logo o color de override tenía prioridad
 * sobre el de la wallet, así que pasa a ser el valor del campo correspondiente.
 */
export function toEditableWalletDesign(wallet: WalletDesignSource): EditableWalletDesign {
  const legacy = wallet.theme ?? {}
  return {
    logoUrl: legacy.assets?.logoUrl || wallet.logoUrl || '',
    primaryColor: legacy.colors?.background || wallet.primaryColor,
    accentColor: legacy.colors?.accent || wallet.accentColor,
    theme: sanitizeWalletTheme(legacy),
  }
}
