import { ApiError } from '@/infrastructure/http/ApiClient'

/** Códigos de la API al archivar o restaurar un negocio. */
export enum OrganizationArchiveErrorCode {
  CONFIRMATION_MISMATCH = 'CONFIRMATION_MISMATCH',
  HAS_INCLUDED_ORGANIZATIONS = 'HAS_INCLUDED_ORGANIZATIONS',
  BILLING_UNAVAILABLE = 'BILLING_UNAVAILABLE',
  ARCHIVE_GRACE_EXPIRED = 'ARCHIVE_GRACE_EXPIRED',
  PAYER_ARCHIVED = 'PAYER_ARCHIVED',
  ORGANIZATION_LIMIT_REACHED = 'ORGANIZATION_LIMIT_REACHED',
  FORBIDDEN = 'FORBIDDEN',
}

/** Códigos cuyo mensaje de la API es específico del caso (nombres, cupo…) y se muestra tal cual. */
const SERVER_MESSAGE_CODES = new Set<string>([
  OrganizationArchiveErrorCode.HAS_INCLUDED_ORGANIZATIONS,
  OrganizationArchiveErrorCode.ORGANIZATION_LIMIT_REACHED,
])

const MESSAGES: Record<string, string> = {
  [OrganizationArchiveErrorCode.CONFIRMATION_MISMATCH]: 'El nombre no coincide con el del negocio.',
  [OrganizationArchiveErrorCode.BILLING_UNAVAILABLE]: 'No pudimos actualizar tu suscripción. Intenta de nuevo en unos minutos.',
  [OrganizationArchiveErrorCode.ARCHIVE_GRACE_EXPIRED]: 'Pasó el plazo para restaurarlo. Escríbenos y lo recuperamos por ti.',
  [OrganizationArchiveErrorCode.PAYER_ARCHIVED]: 'El negocio que paga tu plan está archivado. Restáuralo primero.',
  [OrganizationArchiveErrorCode.FORBIDDEN]: 'Solo el dueño puede hacer esto.',
}

export function organizationArchiveErrorMessage(error: unknown, fallback: string): string {
  if (!(error instanceof ApiError)) return fallback
  const { error: code, message } = (error.body ?? {}) as { error?: string; message?: string }
  if (code && SERVER_MESSAGE_CODES.has(code) && message) return message
  return (code && MESSAGES[code]) || fallback
}
