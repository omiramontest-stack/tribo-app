/** Países con su lada (para el teléfono del negocio). México primero: es el mercado principal. */
export interface Country {
  name: string
  code: string
  dial: string
  flag: string
}

export const COUNTRIES: readonly Country[] = [
  { name: 'México',               code: 'MX', dial: '+52',   flag: '🇲🇽' },
  { name: 'Estados Unidos',       code: 'US', dial: '+1',    flag: '🇺🇸' },
  { name: 'Canada',               code: 'CA', dial: '+1',    flag: '🇨🇦' },
  { name: 'Argentina',            code: 'AR', dial: '+54',   flag: '🇦🇷' },
  { name: 'Brasil',               code: 'BR', dial: '+55',   flag: '🇧🇷' },
  { name: 'Chile',                code: 'CL', dial: '+56',   flag: '🇨🇱' },
  { name: 'Colombia',             code: 'CO', dial: '+57',   flag: '🇨🇴' },
  { name: 'Perú',                 code: 'PE', dial: '+51',   flag: '🇵🇪' },
  { name: 'Venezuela',            code: 'VE', dial: '+58',   flag: '🇻🇪' },
  { name: 'Ecuador',              code: 'EC', dial: '+593',  flag: '🇪🇨' },
  { name: 'Bolivia',              code: 'BO', dial: '+591',  flag: '🇧🇴' },
  { name: 'Paraguay',             code: 'PY', dial: '+595',  flag: '🇵🇾' },
  { name: 'Uruguay',              code: 'UY', dial: '+598',  flag: '🇺🇾' },
  { name: 'Guatemala',            code: 'GT', dial: '+502',  flag: '🇬🇹' },
  { name: 'Cuba',                 code: 'CU', dial: '+53',   flag: '🇨🇺' },
  { name: 'Honduras',             code: 'HN', dial: '+504',  flag: '🇭🇳' },
  { name: 'El Salvador',          code: 'SV', dial: '+503',  flag: '🇸🇻' },
  { name: 'Nicaragua',            code: 'NI', dial: '+505',  flag: '🇳🇮' },
  { name: 'Costa Rica',           code: 'CR', dial: '+506',  flag: '🇨🇷' },
  { name: 'Panamá',               code: 'PA', dial: '+507',  flag: '🇵🇦' },
  { name: 'República Dominicana', code: 'DO', dial: '+1809', flag: '🇩🇴' },
  { name: 'España',               code: 'ES', dial: '+34',   flag: '🇪🇸' },
  { name: 'Reino Unido',          code: 'GB', dial: '+44',   flag: '🇬🇧' },
  { name: 'Alemania',             code: 'DE', dial: '+49',   flag: '🇩🇪' },
  { name: 'Francia',              code: 'FR', dial: '+33',   flag: '🇫🇷' },
  { name: 'Italia',               code: 'IT', dial: '+39',   flag: '🇮🇹' },
  { name: 'Portugal',             code: 'PT', dial: '+351',  flag: '🇵🇹' },
  { name: 'Países Bajos',         code: 'NL', dial: '+31',   flag: '🇳🇱' },
  { name: 'Suiza',                code: 'CH', dial: '+41',   flag: '🇨🇭' },
  { name: 'Japón',                code: 'JP', dial: '+81',   flag: '🇯🇵' },
  { name: 'China',                code: 'CN', dial: '+86',   flag: '🇨🇳' },
  { name: 'India',                code: 'IN', dial: '+91',   flag: '🇮🇳' },
  { name: 'Australia',            code: 'AU', dial: '+61',   flag: '🇦🇺' },
]

/** Moneda por defecto para montos (cashback, ganancias) según el país del negocio. */
export const DEFAULT_CURRENCY = 'MXN'

const CURRENCY_BY_COUNTRY: Readonly<Record<string, string>> = {
  MX: 'MXN', US: 'USD', EC: 'USD', SV: 'USD', PA: 'USD',
  CO: 'COP', AR: 'ARS', CL: 'CLP', PE: 'PEN',
  ES: 'EUR', DE: 'EUR', FR: 'EUR', IT: 'EUR', PT: 'EUR', NL: 'EUR',
}

export function currencyForCountry(code: string): string {
  return CURRENCY_BY_COUNTRY[code] ?? DEFAULT_CURRENCY
}
