import type { WalletType } from '@/domain/wallet/entities/Wallet'

/**
 * Plantillas de términos y condiciones para que los negocios partan de algo y lo
 * ajusten. Lo que va entre [corchetes] es para que el negocio lo complete. No son
 * asesoría legal: el texto final es responsabilidad de cada negocio.
 */

export interface TermsClause {
  id: string
  /** Texto corto del botón. */
  label: string
  text: string
  /** Tipos de wallet donde tiene sentido; sin `types` aplica a todos. */
  types?: readonly WalletType[]
}

export interface TermsTemplate {
  id: string
  label: string
  /** Cláusulas del giro que se agregan a los términos estándar de la wallet. */
  clauses: readonly string[]
}

/** Viñeta de cada línea: la misma que usan los términos estándar de la API. */
export const TERMS_BULLET = '• '

/** Marca de texto por completar: [sucursal], [24], etc. */
export const TERMS_PLACEHOLDER_PATTERN = /\[[^\]\n]+\]/g

/** Cláusulas frecuentes que se agregan con un clic. */
export const TERMS_CLAUSES: readonly TermsClause[] = [
  { id: 'branches', label: 'Sucursales', text: 'Válido solo en [sucursal o sucursales participantes].' },
  { id: 'no-stacking', label: 'No acumulable', text: 'No acumulable con otras promociones o descuentos.' },
  {
    id: 'one-per-visit',
    label: 'Un canje por visita',
    text: 'Máximo un canje por visita.',
    types: ['stamps', 'points', 'bundle', 'coupon', 'cashback'],
  },
  {
    id: 'reward-stock',
    label: 'Premio sujeto a existencia',
    text: 'Premios sujetos a disponibilidad; pueden sustituirse por uno de valor similar.',
    types: ['stamps', 'points'],
  },
  { id: 'id-required', label: 'Identificación', text: 'Puede solicitarse identificación oficial al usar el pase.' },
  { id: 'blackout', label: 'Fechas excluidas', text: 'No aplica en días festivos ni en [fechas especiales].' },
  { id: 'min-purchase', label: 'Compra mínima', text: 'Aplica en compras a partir de [monto mínimo].', types: ['coupon', 'cashback', 'stamps', 'points'] },
  { id: 'lost-pass', label: 'Pérdida del pase', text: 'Si pierdes tu teléfono, contáctanos para recuperar tu pase y su saldo.' },
  {
    id: 'privacy',
    label: 'Datos personales',
    text: 'Tus datos se usan solo para administrar este programa, conforme al aviso de privacidad de [nombre del negocio].',
  },
]

/** Plantillas por giro: estándar de la wallet + cláusulas típicas del negocio. */
export const TERMS_TEMPLATES: readonly TermsTemplate[] = [
  {
    id: 'food',
    label: 'Cafetería / restaurante',
    clauses: [
      'Válido en consumo dentro de [nombre de la sucursal].',
      'No aplica en combos, promociones del día ni bebidas de temporada.',
      'Máximo un canje por visita.',
    ],
  },
  {
    id: 'fitness',
    label: 'Gimnasio / estudio',
    clauses: [
      'Las clases están sujetas a cupo; reserva con [2] horas de anticipación.',
      'Cancelar con menos de [2] horas de anticipación cuenta como clase usada.',
      'Es necesario presentar el pase al ingresar.',
    ],
  },
  {
    id: 'beauty',
    label: 'Belleza / spa',
    clauses: [
      'Servicios sujetos a disponibilidad de agenda.',
      'Cancela o reagenda con al menos [24] horas de anticipación.',
      'No aplica en paquetes ni en venta de productos.',
    ],
  },
  {
    id: 'retail',
    label: 'Tienda',
    clauses: [
      'Válido en tienda física [y en línea].',
      'No aplica en artículos en liquidación.',
      'Cambios y devoluciones conforme a la política de la tienda.',
    ],
  },
  {
    id: 'events',
    label: 'Eventos',
    clauses: [
      'No reembolsable, salvo cancelación del evento.',
      'El acceso está sujeto a las reglas del recinto.',
      'Menores de edad deben ir acompañados de un adulto.',
    ],
  },
]

export function clausesForType(type: WalletType): TermsClause[] {
  return TERMS_CLAUSES.filter(clause => !clause.types || clause.types.includes(type))
}

/** Línea con viñeta, como el resto de los términos. */
export function bulletLine(text: string): string {
  return `${TERMS_BULLET}${text}`
}

/** Términos de una plantilla: los estándar de la wallet (si los hay) más las cláusulas del giro. */
export function buildTemplateTerms(template: TermsTemplate, standardTerms: string | undefined): string {
  return [standardTerms?.trim(), ...template.clauses.map(bulletLine)].filter(Boolean).join('\n')
}

/** Cuántos [espacios] quedan por completar. */
export function countPlaceholders(text: string): number {
  return text.match(TERMS_PLACEHOLDER_PATTERN)?.length ?? 0
}
