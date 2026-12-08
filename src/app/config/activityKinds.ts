import type { ActivityEventType } from '@/domain/analytics/entities/ActivityItem'

/**
 * Presentación de los eventos de actividad: color, ícono y grupo de filtro.
 * Los textos (título y detalle) los genera la API para que coincidan con el CSV.
 */
export interface ActivityKindStyle {
  color: string
  /** Fondo del ícono (color con transparencia). */
  bg: string
  /** Contenido interno del <svg> 24×24. */
  icon: string
}

const ICON = {
  stamp:    '<path d="M9 12l2 2 4-4"/><circle cx="12" cy="12" r="9"/>',
  plus:     '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
  gift:     '<path d="M20 12v9H4v-9M2 7h20v5H2zM12 22V7M12 7H7.5a2.5 2.5 0 010-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 000-5C13 2 12 7 12 7z"/>',
  money:    '<path d="M12 1v22M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/>',
  card:     '<rect x="2" y="6" width="20" height="14" rx="2"/><path d="M2 10h20"/>',
  trash:    '<path d="M3 6h18M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6M10 11v6M14 11v6M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2"/>',
  send:     '<path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"/>',
  renew:    '<path d="M23 4v6h-6"/><path d="M20.49 15a9 9 0 11-2.12-9.36L23 10"/>',
  scan:     '<path d="M3 7V5a2 2 0 012-2h2M17 3h2a2 2 0 012 2v2M21 17v2a2 2 0 01-2 2h-2M7 21H5a2 2 0 01-2-2v-2M7 12h10"/>',
  levelUp:  '<path d="M12 19V5M5 12l7-7 7 7"/>',
} as const

const PALETTE = {
  green:  { color: '#22C55E', bg: 'rgba(34,197,94,0.13)' },
  amber:  { color: '#F59E0B', bg: 'rgba(245,158,11,0.13)' },
  violet: { color: '#A78BFA', bg: 'rgba(167,139,250,0.13)' },
  sky:    { color: '#0EA5E9', bg: 'rgba(14,165,233,0.13)' },
  red:    { color: '#EF4444', bg: 'rgba(239,68,68,0.13)' },
  teal:   { color: '#14B8A6', bg: 'rgba(20,184,166,0.13)' },
} as const

export const ACTIVITY_KIND_STYLES: Record<ActivityEventType, ActivityKindStyle> = {
  stamp_added:        { ...PALETTE.green,  icon: ICON.stamp },
  points_added:       { ...PALETTE.green,  icon: ICON.plus },
  cashback_added:     { ...PALETTE.teal,   icon: ICON.money },
  giftcard_issued:    { ...PALETTE.teal,   icon: ICON.money },
  giftcard_credited:  { ...PALETTE.teal,   icon: ICON.money },
  stamp_redeemed:     { ...PALETTE.amber,  icon: ICON.gift },
  points_redeemed:    { ...PALETTE.amber,  icon: ICON.gift },
  cashback_redeemed:  { ...PALETTE.amber,  icon: ICON.money },
  giftcard_redeemed:  { ...PALETTE.amber,  icon: ICON.money },
  coupon_redeemed:    { ...PALETTE.amber,  icon: ICON.gift },
  bundle_used:        { ...PALETTE.amber,  icon: ICON.stamp },
  daypass_scanned:    { ...PALETTE.amber,  icon: ICON.scan },
  pass_created:       { ...PALETTE.violet, icon: ICON.card },
  membership_renewed: { ...PALETTE.violet, icon: ICON.renew },
  wallet_upgraded:    { ...PALETTE.violet, icon: ICON.levelUp },
  link_sent:          { ...PALETTE.sky,    icon: ICON.send },
  pass_deleted:       { ...PALETTE.red,    icon: ICON.trash },
}

/** Grupos de filtro: el negocio piensa en "visitas", "premios"… no en 16 tipos técnicos. */
export interface ActivityFilterGroup {
  id: 'visits' | 'rewards' | 'balance' | 'passes' | 'links'
  label: string
  types: readonly ActivityEventType[]
}

export const ACTIVITY_FILTER_GROUPS: readonly ActivityFilterGroup[] = [
  { id: 'visits',  label: 'Visitas',          types: ['stamp_added', 'points_added', 'bundle_used', 'daypass_scanned'] },
  { id: 'rewards', label: 'Premios y canjes', types: ['stamp_redeemed', 'points_redeemed', 'coupon_redeemed', 'cashback_redeemed', 'giftcard_redeemed'] },
  { id: 'balance', label: 'Saldo',            types: ['cashback_added', 'giftcard_issued', 'giftcard_credited'] },
  { id: 'passes',  label: 'Pases',            types: ['pass_created', 'pass_deleted', 'membership_renewed', 'wallet_upgraded'] },
  { id: 'links',   label: 'Envíos',           types: ['link_sent'] },
]

export type ActivityFilterGroupId = ActivityFilterGroup['id']

export function typesForGroups(groupIds: readonly ActivityFilterGroupId[]): ActivityEventType[] {
  return ACTIVITY_FILTER_GROUPS.filter(g => groupIds.includes(g.id)).flatMap(g => [...g.types])
}

/** Nombre en plural de cada tipo de evento (para conteos: "12 sellos agregados"). */
export const ACTIVITY_TYPE_LABELS: Record<ActivityEventType, string> = {
  pass_created: 'Pases creados',
  pass_deleted: 'Pases eliminados',
  link_sent: 'Enlaces enviados',
  stamp_added: 'Sellos agregados',
  stamp_redeemed: 'Premios de sellos',
  points_added: 'Puntos agregados',
  points_redeemed: 'Premios de puntos',
  cashback_added: 'Cashback acumulado',
  cashback_redeemed: 'Cashback canjeado',
  membership_renewed: 'Membresías renovadas',
  daypass_scanned: 'Day Pass validados',
  bundle_used: 'Usos de paquete',
  giftcard_issued: 'Gift cards emitidas',
  giftcard_credited: 'Cargas a gift card',
  giftcard_redeemed: 'Consumos de gift card',
  coupon_redeemed: 'Cupones canjeados',
  wallet_upgraded: 'Subidas de nivel',
}

export function isActivityEventType(value: string): value is ActivityEventType {
  return value in ACTIVITY_TYPE_LABELS
}
