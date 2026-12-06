/**
 * Datos legales de Tribo usados en Términos y Aviso de Privacidad.
 *
 * ⚠️ Los valores entre corchetes son DUMMIES: deben reemplazarse por los datos reales
 * (y el texto revisarse con un abogado) antes de depender de estos documentos.
 */
export interface LegalEntity {
  /** Nombre comercial. */
  brand: string
  /** Persona física o moral que opera Tribo. */
  legalName: string
  rfc: string
  address: string
  privacyEmail: string
  supportEmail: string
  website: string
  /** Ciudad cuyos tribunales resuelven controversias. */
  jurisdiction: string
}

export const LEGAL_ENTITY: LegalEntity = {
  brand: 'Tribo',
  legalName: '[RAZÓN SOCIAL O NOMBRE DEL TITULAR]',
  rfc: '[RFC]',
  address: '[DOMICILIO COMPLETO: CALLE, NÚMERO, COLONIA, C.P., CIUDAD, ESTADO]',
  privacyEmail: '[CORREO DE PRIVACIDAD]',
  supportEmail: '[CORREO DE SOPORTE]',
  website: 'https://tribowallet.me',
  jurisdiction: '[CIUDAD, ESTADO]',
}

/**
 * Versión vigente (fecha de publicación). Debe coincidir con `CURRENT_LEGAL_VERSION` de
 * la API: se guarda como evidencia de lo que aceptó cada cuenta.
 */
export const LEGAL_VERSION = '2026-12-06'

/** Días de prueba gratuita (coherente con el plan de prueba). */
export const TRIAL_DAYS = 14
/** Días que se conservan los datos tras cancelar, para que el negocio los exporte. */
export const DATA_RETENTION_AFTER_CANCEL_DAYS = 30
/** Anticipación mínima para avisar un cambio de precio. */
export const PRICE_CHANGE_NOTICE_DAYS = 30
/** La responsabilidad máxima equivale a lo pagado en estos meses. */
export const LIABILITY_CAP_MONTHS = 12
/** Plazo legal de respuesta a solicitudes ARCO (días hábiles). */
export const ARCO_RESPONSE_BUSINESS_DAYS = 20
/** Plazo legal para hacer efectiva una solicitud ARCO procedente (días hábiles). */
export const ARCO_EFFECTIVE_BUSINESS_DAYS = 15

const PLACEHOLDER_PATTERN = /\[[^\]]+\]/

/** true mientras algún dato legal siga siendo un dummy. */
export const LEGAL_HAS_PLACEHOLDERS = Object.values(LEGAL_ENTITY).some(v => PLACEHOLDER_PATTERN.test(v))

export function formatLegalDate(version: string = LEGAL_VERSION): string {
  return new Date(`${version}T12:00:00`).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' })
}
