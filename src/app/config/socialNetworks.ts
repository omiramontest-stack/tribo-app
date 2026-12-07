import type { SocialNetwork } from '@/domain/wallet/socialProfiles'

/** Presentación de cada red social (etiqueta, ejemplo e ícono SVG de 24×24 con trazo). */
export interface SocialNetworkDef {
  id: SocialNetwork
  label: string
  placeholder: string
  emptyText: string
  icon: string
}

export const SOCIAL_NETWORKS: readonly SocialNetworkDef[] = [
  {
    id: 'instagram',
    label: 'Instagram',
    placeholder: '@tunegocio',
    emptyText: 'Agrega tu Instagram',
    icon: '<rect x="2" y="2" width="20" height="20" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/>',
  },
  {
    id: 'facebook',
    label: 'Facebook',
    placeholder: 'tunegocio',
    emptyText: 'Agrega tu Facebook',
    icon: '<path d="M18 2h-3a5 5 0 00-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 011-1h3z"/>',
  },
  {
    id: 'tiktok',
    label: 'TikTok',
    placeholder: '@tunegocio',
    emptyText: 'Agrega tu TikTok',
    icon: '<path d="M9 12a4 4 0 104 4V2h3.5a4.5 4.5 0 004.5 4.5"/>',
  },
]
