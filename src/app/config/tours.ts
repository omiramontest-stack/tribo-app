import type { OnboardingStepId } from '@/domain/onboarding/OnboardingProgress'

/**
 * Tours guiados: cada paso señala un elemento de la pantalla (`data-tour`) y explica qué
 * hacer, con la misma mini animación de la guía "Primeros pasos".
 */
export interface TourStep {
  /** Selectores candidatos; se usa el primero visible (p. ej. menú lateral o barra móvil). */
  targets: readonly string[]
  title: string
  body: string
  scene: OnboardingStepId
}

export interface TourDef {
  id: string
  steps: readonly TourStep[]
}

/** Parámetro de la URL que abre un tour al llegar a una pantalla (`?tour=<id>`). */
export const TOUR_QUERY_PARAM = 'tour'

export const ADD_CUSTOMER_TOUR: TourDef = {
  id: 'add-customer',
  steps: [
    {
      targets: ['[data-tour="generate-pass"]'],
      title: 'Genera el pase de tu cliente',
      body: 'Toca "Generar pase" y escribe su nombre y teléfono. Puedes probar contigo primero.',
      scene: 'issuePass',
    },
    {
      targets: ['[data-tour="passes-list"]'],
      title: 'Tu cliente lo guarda en su celular',
      body: 'Al crearlo aparece un QR: lo escanea con la cámara y lo agrega a Apple o Google Wallet. Desde esta lista puedes volver a mostrarlo o enviarlo por WhatsApp.',
      scene: 'sharePass',
    },
    {
      targets: ['[data-tour="nav-scan"]', '[data-tour="tab-scan"]'],
      title: 'En cada visita, escanea',
      body: 'Abre "Escanear" y apunta al QR de su pase. El sello o los puntos se actualizan solos en su celular.',
      scene: 'firstScan',
    },
  ],
}
