/** Tipos de evento de actividad (espejo de la API). */
export const ACTIVITY_EVENT_TYPES = [
  'pass_created',
  'pass_deleted',
  'link_sent',
  'stamp_added',
  'stamp_redeemed',
  'points_added',
  'points_redeemed',
  'cashback_added',
  'cashback_redeemed',
  'membership_renewed',
  'daypass_scanned',
  'bundle_used',
  'giftcard_credited',
  'giftcard_redeemed',
  'coupon_redeemed',
  'wallet_upgraded',
] as const

export type ActivityEventType = typeof ACTIVITY_EVENT_TYPES[number]

export type ActivityActor =
  | { kind: 'member'; email: string | null }
  | { kind: 'support'; email: string | null }
  | { kind: 'system' }

export interface ActivityItem {
  id: string
  type: ActivityEventType
  createdAt: string
  walletId: string
  walletName: string
  passToken: string
  customerFirstName: string
  customerLastName: string
  tierLevel: number | null
  metadata: Record<string, unknown> | null
  actor: ActivityActor
  /** Texto generado por la API (misma fuente que el CSV). */
  title: string
  detail: string | null
}

export interface ActivityFilters {
  types?: readonly ActivityEventType[]
  walletId?: string
  search?: string
}

export interface ActivityPage {
  items: ActivityItem[]
  nextCursor: string | null
}

export interface ActivityExport {
  file: Blob
  filename: string
  /** La API recortó el archivo al máximo de filas permitido. */
  truncated: boolean
}
