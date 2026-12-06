export type StaffRole = 'support' | 'superadmin'
export type SupportAccessMode = 'read_only' | 'full'

/** Sesión en la que un empleado de Tribo ve la plataforma como un cliente. */
export interface SupportSession {
  id: string
  staffEmail: string
  targetAdminId: string
  targetEmail: string
  organizationId: string
  organizationName: string
  mode: SupportAccessMode
  reason: string
  startedAt: string
  expiresAt: string
}

export interface SupportContext {
  /** null si el usuario real no es empleado de Tribo. */
  staffRole: StaffRole | null
  session: SupportSession | null
}

/** Un acceso del equipo de Tribo a la organización, visto por el cliente. */
export interface SupportAccessLogEntry {
  id: string
  staffEmail: string
  targetEmail: string
  mode: SupportAccessMode
  reason: string
  startedAt: string
  expiresAt: string
  endedAt: string | null
  requestCount: number
}

export interface OrganizationSupportAccess {
  allowSupportAccess: boolean
  /** El usuario puede activar/desactivar el acceso (owner/admin). */
  canManage: boolean
  sessions: SupportAccessLogEntry[]
}

export interface CustomerSearchResult {
  adminId: string
  email: string
  organizationId: string
  organizationName: string
  role: string
}
