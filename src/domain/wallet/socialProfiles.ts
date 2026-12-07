/**
 * Redes sociales del reverso del pase (misma regla que la API): se guarda el usuario
 * ("cafeluna") y el enlace se arma al mostrarlo. Una URL completa se respeta tal cual.
 */
export const SOCIAL_NETWORK_IDS = ['instagram', 'facebook', 'tiktok'] as const
export type SocialNetwork = typeof SOCIAL_NETWORK_IDS[number]

export const SOCIAL_PROFILE_BASE_URLS: Readonly<Record<SocialNetwork, string>> = {
  instagram: 'https://instagram.com/',
  facebook: 'https://facebook.com/',
  tiktok: 'https://www.tiktok.com/@',
}

export const MAX_SOCIAL_HANDLE_LENGTH = 100

export type SocialHandles = Partial<Record<SocialNetwork, string | null>>

const URL_PATTERN = /^https?:\/\//i
const LEADING_AT = /^@+/

/** "@cafeluna", " cafeluna " → "cafeluna"; una URL se deja igual. Vacío → `null`. */
export function normalizeSocialHandle(raw: string | null | undefined): string | null {
  const value = raw?.trim()
  if (!value) return null
  return URL_PATTERN.test(value) ? value : value.replace(LEADING_AT, '')
}

export function socialProfileUrl(network: SocialNetwork, handleOrUrl: string): string {
  const value = normalizeSocialHandle(handleOrUrl) ?? ''
  return URL_PATTERN.test(value) ? value : `${SOCIAL_PROFILE_BASE_URLS[network]}${value}`
}

/** Cómo se muestra: "@cafeluna", o la URL si pegaron una. */
export function socialDisplayName(handleOrUrl: string): string {
  const value = normalizeSocialHandle(handleOrUrl) ?? ''
  return URL_PATTERN.test(value) ? value : `@${value}`
}

/** Solo las redes con valor, normalizadas (para guardar en el theme). */
export function compactSocialHandles(handles: SocialHandles): SocialHandles {
  const result: SocialHandles = {}
  for (const network of SOCIAL_NETWORK_IDS) {
    const value = normalizeSocialHandle(handles[network])
    if (value) result[network] = value.slice(0, MAX_SOCIAL_HANDLE_LENGTH)
  }
  return result
}
