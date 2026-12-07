import type { RouteLocationRaw } from 'vue-router'
import type { OnboardingStepId } from '@/domain/onboarding/OnboardingProgress'
import { ADD_CUSTOMER_TOUR, TOUR_QUERY_PARAM } from '@/app/config/tours'

/**
 * Contenido de la guía "Primeros pasos": qué hacer, cómo hacerlo y a dónde llevar.
 * El orden es el recorrido recomendado para que un negocio empiece a ver resultados.
 */
export interface OnboardingStepDef {
  id: OnboardingStepId
  title: string
  /** Por qué importa, en una línea. */
  why: string
  /** Cómo hacerlo, en pasos cortos. */
  how: readonly string[]
  actionLabel: string
  /** Destino del botón; `createWallet` abre el asistente de creación en vez de navegar. */
  target: (ctx: { firstWalletId: string | null }) => RouteLocationRaw | 'createWallet'
}

const walletOrList = (id: string | null, name: string, query?: Record<string, string>): RouteLocationRaw =>
  id ? { name, params: { id }, query } : { name: 'Wallets' }

/** Abre la wallet con el tour de cómo agregar a un cliente. */
const ADD_CUSTOMER_TOUR_QUERY = { [TOUR_QUERY_PARAM]: ADD_CUSTOMER_TOUR.id }

export const ONBOARDING_STEPS: readonly OnboardingStepDef[] = [
  {
    id: 'createWallet',
    title: 'Crea tu primera wallet',
    why: 'Es la tarjeta de lealtad que tus clientes guardan en su celular.',
    how: ['Elige el tipo (sellos es el más popular).', 'Sube tu logo y elige tus colores.', 'Define el premio y cuántos sellos se necesitan.'],
    actionLabel: 'Crear wallet',
    target: () => 'createWallet',
  },
  {
    id: 'issuePass',
    title: 'Genera el pase de tu primer cliente',
    why: 'Cada cliente tiene su propio pase con su progreso.',
    how: ['Abre tu wallet.', 'Toca "Generar pase" y escribe su nombre y teléfono.', 'Puedes probar contigo mismo primero.'],
    actionLabel: 'Generar pase',
    target: ({ firstWalletId }) => walletOrList(firstWalletId, 'WalletDetail', ADD_CUSTOMER_TOUR_QUERY),
  },
  {
    id: 'sharePass',
    title: 'Entrégale el pase a tu cliente',
    why: 'Así lo agrega a Apple Wallet o Google Wallet en segundos.',
    how: ['En la lista de pases toca el botón QR.', 'Tu cliente escanea con la cámara y toca "Agregar".', 'También puedes enviarlo por WhatsApp.'],
    actionLabel: 'Ver mis pases',
    target: ({ firstWalletId }) => walletOrList(firstWalletId, 'WalletDetail'),
  },
  {
    id: 'firstScan',
    title: 'Registra la primera visita',
    why: 'Cada escaneo suma sellos o puntos y alimenta tu analítica.',
    how: ['Abre "Escanear" desde el menú.', 'Apunta la cámara al QR del pase de tu cliente.', 'Confirma el sello: el pase se actualiza solo en su celular.'],
    actionLabel: 'Abrir escáner',
    target: () => ({ name: 'Scan' }),
  },
  {
    id: 'locationAlerts',
    title: 'Avisa a tus clientes al llegar',
    why: 'Su pase aparece en la pantalla de bloqueo cuando están en tu local.',
    how: ['En tu wallet abre "Notificaciones por ubicación".', 'Coloca el pin en tu establecimiento (hasta 20 m).', 'Escribe el mensaje que verán.'],
    actionLabel: 'Configurar ubicación',
    target: ({ firstWalletId }) => walletOrList(firstWalletId, 'WalletGeofences'),
  },
  {
    id: 'firstCampaign',
    title: 'Envía tu primera campaña',
    why: 'Trae de vuelta a tus clientes con una promoción.',
    how: ['Abre "Campañas".', 'Elige a quién enviarla y el canal.', 'Escribe tu mensaje y prográmala.'],
    actionLabel: 'Crear campaña',
    target: () => ({ name: 'Campaigns' }),
  },
  {
    id: 'inviteTeam',
    title: 'Invita a tu equipo',
    why: 'Tus empleados pueden escanear y atender sin usar tu cuenta.',
    how: ['Abre "Equipo".', 'Escribe el correo de tu empleado y su rol.', 'Recibirá una invitación para entrar.'],
    actionLabel: 'Invitar',
    target: () => ({ name: 'Team' }),
  },
]
