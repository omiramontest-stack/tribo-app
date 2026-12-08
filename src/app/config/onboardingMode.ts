import type { LocationQuery, RouteLocationRaw } from 'vue-router'

/**
 * El onboarding se usa para el primer negocio y para agregar otro desde el selector de
 * negocios. Este parámetro de la URL distingue el segundo caso.
 */
export const ONBOARDING_MODE_PARAM = 'mode'
export const ADD_BUSINESS_MODE = 'add-business'

export const ADD_BUSINESS_ROUTE: RouteLocationRaw = {
  name: 'Onboarding',
  query: { [ONBOARDING_MODE_PARAM]: ADD_BUSINESS_MODE },
}

export function isAddBusinessQuery(query: LocationQuery): boolean {
  return query[ONBOARDING_MODE_PARAM] === ADD_BUSINESS_MODE
}
