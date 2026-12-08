import { ApiError } from '@/infrastructure/http/ApiClient'
import { SHARED_PLAN_ERRORS } from '@/domain/billing/entities/SharedPlan'

/**
 * Traduce un error de la API a un mensaje legible para el usuario.
 *
 * @example
 * catch (e) { errorMsg.value = parseApiError(e) }
 */
export function parseApiError(e: unknown): string {
  if (e instanceof ApiError) {
    const body = e.body as { error?: string; message?: string } | null

    // Wallets con color de texto personalizado (opción avanzada heredada) cuyo nuevo
    // fondo ya no contrasta: la API rechaza el guardado para no generar pases ilegibles.
    if (body?.error === 'LOW_CONTRAST') {
      return 'El color del texto no contrasta con el fondo. ' +
        'En Branding cambia "Color del texto" a Automático, elige otro color de texto o un fondo distinto.'
    }

    switch (e.status) {
      case 403: return 'No tienes permiso para realizar esta acción.'
      case 404: return 'El recurso solicitado no fue encontrado.'
      case 400: return body?.message ?? body?.error ?? 'Datos inválidos. Revisa los campos.'
      default:  return `Error inesperado (${e.status}). Intenta de nuevo.`
    }
  }
  return 'Error de conexión. Verifica tu red e intenta de nuevo.'
}

/** La API rechazó el alta de un negocio porque el plan compartido ya está lleno. */
export function isSharedPlanLimitError(e: unknown): boolean {
  return e instanceof ApiError && (e.body as { error?: string } | null)?.error === SHARED_PLAN_ERRORS.limitReached
}
