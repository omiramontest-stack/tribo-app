import 'reflect-metadata'
import { injectable } from 'inversify'

import type { StartSupportSessionDto, SupportRepository } from '@/domain/support/repository/SupportRepository'
import type {
  CustomerSearchResult,
  OrganizationSupportAccess,
  SupportContext,
  SupportSession,
} from '@/domain/support/entities/SupportSession'
import { apiClient } from '@/infrastructure/http/ApiClient'

/**
 * La sesión de soporte viaja en una cookie httpOnly (`support_session`) que pone la API;
 * el front nunca ve el token. El token propio del empleado no se toca.
 */
@injectable()
export class SupportHttpRepository implements SupportRepository {
  getContext(): Promise<SupportContext> {
    return apiClient.get<SupportContext>('/support/context')
  }

  searchCustomers(query: string): Promise<CustomerSearchResult[]> {
    return apiClient.get<CustomerSearchResult[]>(`/support/customers?q=${encodeURIComponent(query)}`)
  }

  async startSession(dto: StartSupportSessionDto): Promise<SupportSession> {
    const { session } = await apiClient.post<{ session: SupportSession }>('/support/sessions', dto)
    return session
  }

  endSession(): Promise<void> {
    return apiClient.delete('/support/sessions/current')
  }

  async switchOrganization(organizationId: string): Promise<SupportSession> {
    const { session } = await apiClient.post<{ session: SupportSession }>('/support/sessions/current/organization', { organizationId })
    return session
  }

  getOrganizationAccess(organizationId: string): Promise<OrganizationSupportAccess> {
    return apiClient.get<OrganizationSupportAccess>(`/organizations/${organizationId}/support-access`)
  }

  async updateOrganizationAccess(organizationId: string, allowed: boolean): Promise<boolean> {
    const { allowSupportAccess } = await apiClient.patch<{ allowSupportAccess: boolean }>(
      `/organizations/${organizationId}/support-access`,
      { allowed },
    )
    return allowSupportAccess
  }
}
