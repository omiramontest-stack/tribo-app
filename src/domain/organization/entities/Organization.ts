import type { MemberRole } from './OrganizationMember'

export interface Organization {
  id: string
  name: string
  logoUrl?: string | null
  industry?: string
  country?: string
  phone?: string
  whatsappMessageTemplate?: string | null
  /** Rol del usuario en este negocio (lo envía `GET /organizations`). */
  role?: MemberRole
  createdAt: string
}

/**
 * ¿Puede agregar otro negocio? Solo el dueño. Si el rol no se conoce (API anterior),
 * se muestra la opción y la API decide: así nunca queda escondida por error.
 */
export function canAddBusiness(org: Organization | null | undefined): boolean {
  return org?.role === undefined || org.role === 'owner'
}
