/**
 * Radio de la notificación por ubicación (espejo de la API). Solo dentro del
 * establecimiento: máximo 20 m; por debajo de ~10 m el GPS no es lo bastante preciso.
 */
export const GEOFENCE_MIN_RADIUS_METERS = 10
export const GEOFENCE_MAX_RADIUS_METERS = 20
export const GEOFENCE_DEFAULT_RADIUS_METERS = GEOFENCE_MAX_RADIUS_METERS

/** Ubicaciones guardadas antes del límite pueden traer un radio mayor: se ajusta al rango válido. */
export function clampGeofenceRadius(radius: number | null | undefined): number {
  if (!radius) return GEOFENCE_DEFAULT_RADIUS_METERS
  return Math.min(GEOFENCE_MAX_RADIUS_METERS, Math.max(GEOFENCE_MIN_RADIUS_METERS, radius))
}

export interface GeofenceWindow {
  days: number[]      // 0=Dom 1=Lun 2=Mar 3=Mié 4=Jue 5=Vie 6=Sáb
  startTime: string   // "HH:mm"
  endTime: string     // "HH:mm", must be > startTime
}

export interface Geofence {
  id: string
  walletId: string
  label: string
  latitude: number
  longitude: number
  radiusMeters: number
  message: string
  isActive: boolean
  scheduleEnabled: boolean
  schedule: GeofenceWindow[]
  timezone: string
  createdAt: string
  updatedAt: string
}
