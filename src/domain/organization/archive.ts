/**
 * Archivar un negocio (soft delete; espejo de las reglas de la API). Nada se borra:
 * durante {@link ARCHIVE_GRACE_DAYS} días el dueño lo restaura tal como estaba.
 */
export const ARCHIVE_GRACE_DAYS = 30
export const MAX_ARCHIVE_REASON_LENGTH = 500

function normalizeName(name: string): string {
  return name.normalize('NFC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('es')
}

/** El dueño confirma escribiendo el nombre del negocio (sin importar mayúsculas ni espacios). */
export function matchesConfirmationName(organizationName: string, typed: string): boolean {
  return normalizeName(organizationName) === normalizeName(typed)
}
