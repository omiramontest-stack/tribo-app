import { reactive, computed } from 'vue'
import { defineStore } from 'pinia'

import { container } from '@/container'
import supportTypes from '@/infrastructure/support/di/types'
import type UseCase from '@/application/common/useCase/UseCase'
import type { StartSupportSessionDto, UpdateOrganizationSupportAccessDto } from '@/domain/support/repository/SupportRepository'
import type {
  CustomerSearchResult,
  OrganizationSupportAccess,
  StaffRole,
  SupportContext,
  SupportSession,
} from '@/domain/support/entities/SupportSession'

export const useSupportStore = defineStore('SupportStore', () => {
  const getContextUseCase = container.get<UseCase<void, SupportContext>>(supportTypes.getSupportContextUseCase)
  const searchCustomersUseCase = container.get<UseCase<string, CustomerSearchResult[]>>(supportTypes.searchCustomersUseCase)
  const startSessionUseCase = container.get<UseCase<StartSupportSessionDto, SupportSession>>(supportTypes.startSupportSessionUseCase)
  const endSessionUseCase = container.get<UseCase<void, void>>(supportTypes.endSupportSessionUseCase)
  const switchOrganizationUseCase = container.get<UseCase<string, SupportSession>>(supportTypes.switchSupportOrganizationUseCase)
  const getOrgAccessUseCase = container.get<UseCase<string, OrganizationSupportAccess>>(supportTypes.getOrganizationSupportAccessUseCase)
  const updateOrgAccessUseCase = container.get<UseCase<UpdateOrganizationSupportAccessDto, boolean>>(supportTypes.updateOrganizationSupportAccessUseCase)

  const state = reactive<{ _staffRole: StaffRole | null; _session: SupportSession | null; _loaded: boolean }>({
    _staffRole: null,
    _session: null,
    _loaded: false,
  })

  const loaded = computed(() => state._loaded)
  const session = computed(() => state._session)
  const isStaff = computed(() => state._staffRole !== null)
  const isSuperadmin = computed(() => state._staffRole === 'superadmin')
  /** El empleado está viendo la plataforma como un cliente. */
  const isActive = computed(() => state._session !== null)
  const isReadOnly = computed(() => state._session?.mode === 'read_only')

  async function load(): Promise<void> {
    try {
      const ctx = await getContextUseCase.run()
      state._staffRole = ctx.staffRole
      state._session = ctx.session
    } catch {
      state._staffRole = null
      state._session = null
    } finally {
      state._loaded = true
    }
  }

  function searchCustomers(query: string): Promise<CustomerSearchResult[]> {
    return searchCustomersUseCase.run(query) as Promise<CustomerSearchResult[]>
  }

  async function start(dto: StartSupportSessionDto): Promise<SupportSession> {
    const created = await startSessionUseCase.run(dto)
    state._session = created
    return created
  }

  async function end(): Promise<void> {
    try {
      await endSessionUseCase.run()
    } finally {
      state._session = null
    }
  }

  /** Pasa a otro negocio del cliente; la sesión anterior termina y la nueva conserva su vigencia. */
  async function switchOrganization(organizationId: string): Promise<SupportSession> {
    const next = await switchOrganizationUseCase.run(organizationId)
    state._session = next
    return next
  }

  function reset() {
    state._staffRole = null
    state._session = null
    state._loaded = false
  }

  // ── Lado del cliente: permiso e historial de accesos del equipo de Tribo ──

  function getOrganizationAccess(organizationId: string): Promise<OrganizationSupportAccess> {
    return getOrgAccessUseCase.run(organizationId) as Promise<OrganizationSupportAccess>
  }

  function updateOrganizationAccess(organizationId: string, allowed: boolean): Promise<boolean> {
    return updateOrgAccessUseCase.run({ organizationId, allowed }) as Promise<boolean>
  }

  return {
    loaded, session, isStaff, isSuperadmin, isActive, isReadOnly,
    load, searchCustomers, start, end, switchOrganization, reset,
    getOrganizationAccess, updateOrganizationAccess,
  }
})
