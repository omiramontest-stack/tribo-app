export interface ArchivedOrganization {
  id: string
  name: string
  logoUrl: string | null
  archivedAt: string
  /** Hasta cuándo el dueño puede restaurarlo por su cuenta. */
  restoreDeadline: string
  daysLeftToRestore: number
  canRestore: boolean
}
