import { ApiError } from '@/infrastructure/http/ApiClient'
import { MIN_REASON_LENGTH } from '@/application/support/useCase/StartSupportSessionUseCase'

/** Mensajes para los códigos de error del modo soporte que devuelve la API. */
const SUPPORT_ERROR_MESSAGES: Record<string, string> = {
  NOT_PLATFORM_STAFF: 'Tu cuenta no tiene acceso al modo soporte.',
  SUPPORT_REASON_REQUIRED: `Escribe un motivo de al menos ${MIN_REASON_LENGTH} caracteres.`,
  SUPPORT_MODE_NOT_ALLOWED: 'Solo un superadmin puede abrir sesiones con acceso completo.',
  INVALID_SUPPORT_TARGET: 'No puedes abrir una sesión de soporte con esta cuenta.',
  NOT_FOUND: 'El usuario ya no pertenece a esta organización.',
  SUPPORT_ACCESS_DISABLED: 'Este negocio no permite el acceso del equipo de soporte.',
  SUPPORT_SESSION_EXPIRED: 'La sesión de soporte terminó. Inicia una nueva desde Soporte.',
}

export function supportErrorMessage(e: unknown, fallback: string): string {
  if (e instanceof ApiError) {
    const code = (e.body as { error?: string } | null)?.error
    if (code && SUPPORT_ERROR_MESSAGES[code]) return SUPPORT_ERROR_MESSAGES[code]
  }
  return fallback
}
