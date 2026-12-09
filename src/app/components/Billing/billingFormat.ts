const LOCALE = 'es-MX'

export function formatPrice(price: number, currency = 'MXN'): string {
  return price.toLocaleString(LOCALE, { style: 'currency', currency })
}

/** "15 de enero de 2027". */
export function formatLongDate(iso: string): string {
  return new Date(iso).toLocaleDateString(LOCALE, { day: 'numeric', month: 'long', year: 'numeric' })
}
