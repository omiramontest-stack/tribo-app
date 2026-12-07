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

/** Combinaciones de colores probadas (fondo oscuro legible + acento). */
export const BRAND_PALETTES: readonly { name: string; primary: string; accent: string }[] = [
  { name: 'Bosque', primary: '#1B3A2D', accent: '#F5A623' },
  { name: 'Noche', primary: '#111827', accent: '#22D3EE' },
  { name: 'Vino', primary: '#5B1A2E', accent: '#F4B860' },
  { name: 'Océano', primary: '#0B3D5C', accent: '#5EEAD4' },
  { name: 'Cacao', primary: '#3E2723', accent: '#FFB74D' },
  { name: 'Ciruela', primary: '#3B1F5C', accent: '#F472B6' },
]
