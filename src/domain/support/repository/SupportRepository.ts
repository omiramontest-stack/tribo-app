import type {
  CustomerSearchResult,
  OrganizationSupportAccess,
  SupportAccessMode,
  SupportContext,
  SupportSession,
} from '../entities/SupportSession'

export interface UpdateOrganizationSupportAccessDto {
  organizationId: string
  allowed: boolean
}

export interface StartSupportSessionDto {
  targetAdminId: string
  organizationId: string
  reason: string
  mode: SupportAccessMode
}

export interface SupportRepository {
  getContext(): Promise<SupportContext>
  searchCustomers(query: string): Promise<CustomerSearchResult[]>
  startSession(dto: StartSupportSessionDto): Promise<SupportSession>
  endSession(): Promise<void>
  /** Durante una sesión: pasar a otro negocio del mismo cliente. */
  switchOrganization(organizationId: string): Promise<SupportSession>
  getOrganizationAccess(organizationId: string): Promise<OrganizationSupportAccess>
  updateOrganizationAccess(organizationId: string, allowed: boolean): Promise<boolean>
}
