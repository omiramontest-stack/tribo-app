/**
 * Giros del negocio. `value` es lo que se guarda (no cambia); el resto ayuda a armar
 * la primera tarjeta con un premio e ícono que tengan sentido para ese giro.
 */
export interface IndustryDef {
  value: string
  label: string
  emoji: string
  suggestedReward: string
  stampIcon: string
}

export const INDUSTRIES: readonly IndustryDef[] = [
  { value: 'Food & Beverage', label: 'Café o restaurante', emoji: '☕', suggestedReward: 'Una bebida gratis', stampIcon: 'coffee' },
  { value: 'Retail', label: 'Tienda', emoji: '🛍️', suggestedReward: 'Un producto gratis', stampIcon: 'gift' },
  { value: 'Beauty', label: 'Belleza', emoji: '💇', suggestedReward: 'Un servicio gratis', stampIcon: 'flower' },
  { value: 'Health & Wellness', label: 'Salud y bienestar', emoji: '🧘', suggestedReward: 'Una sesión gratis', stampIcon: 'leaf' },
  { value: 'Sports', label: 'Gimnasio y deporte', emoji: '🏋️', suggestedReward: 'Una clase gratis', stampIcon: 'bolt' },
  { value: 'Entertainment', label: 'Entretenimiento', emoji: '🎬', suggestedReward: 'Una entrada gratis', stampIcon: 'star' },
  { value: 'Education', label: 'Educación', emoji: '📚', suggestedReward: 'Una clase gratis', stampIcon: 'crown' },
  { value: 'Other', label: 'Otro', emoji: '✨', suggestedReward: 'Un regalo sorpresa', stampIcon: 'check' },
]

export function findIndustry(value: string): IndustryDef | undefined {
  return INDUSTRIES.find(i => i.value === value)
}
