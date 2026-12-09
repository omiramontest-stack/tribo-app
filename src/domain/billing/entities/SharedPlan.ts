/**
 * Plan compartido: un negocio paga y otros negocios del mismo dueño se incluyen en su
 * plan (prueba y Base 1, Pro 3). Comparten el pago y el cupo de wallets; los créditos
 * SMS son de cada negocio.
 */
export interface SharedPlanOrganization {
  id: string
  name: string
  isPayer: boolean
}

export interface SharedPlan {
  payerOrganizationId: string
  payerName: string
  /** El negocio activo es el que paga. */
  isPayer: boolean
  maxOrganizations: number
  used: number
  available: number
  /** Más negocios de los que incluye el plan actual (p. ej. tras bajar de plan). */
  overLimit: boolean
  organizations: SharedPlanOrganization[]
}

/** Códigos de error de la API relacionados con el plan compartido. */
export const SHARED_PLAN_ERRORS = {
  limitReached: 'ORGANIZATION_LIMIT_REACHED',
  onlyOwner: 'ONLY_OWNER_CAN_ADD_BUSINESS',
  includedInSharedPlan: 'INCLUDED_IN_SHARED_PLAN',
} as const

export function canAddOrganization(plan: SharedPlan | null | undefined): boolean {
  // Sin datos (API anterior) no se bloquea: la API tiene la última palabra.
  return plan == null || plan.available > 0
}

/** "1 negocio" / "3 negocios". */
export function formatBusinessCount(count: number): string {
  return `${count} ${count === 1 ? 'negocio' : 'negocios'}`
}

/** Aviso al agregar un negocio: con plan compartido entra sin pago extra; si no, inicia un trial. */
export function newBusinessPlanNote(plan: SharedPlan | null | undefined): string {
  if (!plan) return 'Serás el owner y tendrás un trial de 14 días.'
  return `Serás el owner. Se incluye en el plan de ${plan.payerName}, sin pago extra (${plan.used + 1} de ${formatBusinessCount(plan.maxOrganizations)}).`
}
