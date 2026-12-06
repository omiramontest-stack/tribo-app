import type { Directive } from 'vue'
import { useSupportStore } from '@/app/stores/support/SupportStore'

const READ_ONLY_TITLE = 'No disponible en modo soporte (solo lectura)'

/**
 * `v-write`: marca un botón que modifica datos. En una sesión de soporte de solo
 * lectura lo desactiva. Es solo UX: la API bloquea igualmente cualquier escritura.
 *
 * Se re-aplica en `updated` porque los `:disabled` del componente se re-evalúan en cada render.
 */
function apply(el: HTMLElement) {
  if (!useSupportStore().isReadOnly) return
  if (el instanceof HTMLButtonElement || el instanceof HTMLInputElement) el.disabled = true
  el.setAttribute('aria-disabled', 'true')
  el.title = READ_ONLY_TITLE
  el.style.cursor = 'not-allowed'
  el.style.opacity = '0.5'
}

export const vWrite: Directive<HTMLElement> = {
  mounted: apply,
  updated: apply,
}

declare module 'vue' {
  interface GlobalDirectives {
    vWrite: typeof vWrite
  }
}
