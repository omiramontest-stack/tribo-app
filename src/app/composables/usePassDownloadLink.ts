import { computed, onScopeDispose, ref } from 'vue'
import { usePassStore } from '@/app/stores/pass/PassStore'
import { ApiError } from '@/infrastructure/http/ApiClient'
import { parseApiError } from '@/app/composables/useApiError'
import type { PassDownloadLink } from '@/domain/pass/entities/PassDownloadLink'
import { EXPIRING_SOON_SECONDS, secondsUntil } from '@/application/pass/utils/downloadLinkCountdown'
import { MS_PER_SECOND } from '@/application/common/time'

/**
 * Ciclo de vida del QR de descarga:
 *
 *   loading ─► ready ─┬─► downloaded   (el cliente agregó el pase)
 *      ▲              ├─► expired      (se acabó el tiempo)
 *      │              └─► replaced     (otro QR/WhatsApp generó un link más nuevo)
 *      └──── regenerate() desde cualquier estado, incluido error
 */
export type DownloadLinkPhase = 'idle' | 'loading' | 'ready' | 'downloaded' | 'expired' | 'replaced' | 'error'

/** Cada cuánto se consulta si el cliente ya descargó el pase. */
const POLL_INTERVAL_MS = 4 * MS_PER_SECOND
/** La cuenta regresiva se refresca cada segundo. */
const TICK_INTERVAL_MS = MS_PER_SECOND

const HTTP_NOT_FOUND = 404
const HTTP_TOO_MANY_REQUESTS = 429

export function usePassDownloadLink() {
  const passStore = usePassStore()

  const phase = ref<DownloadLinkPhase>('idle')
  const link = ref<PassDownloadLink | null>(null)
  const secondsLeft = ref(0)
  const totalSeconds = ref(0)
  const errorMessage = ref('')

  let passToken: string | null = null
  // Vencimiento en reloj local (Date.now + expiresInSeconds): un equipo con la hora mal
  // puesta no debe mostrar el QR como vencido (o vigente) por error.
  let deadline = 0
  let tickTimer: ReturnType<typeof setInterval> | null = null
  let pollTimer: ReturnType<typeof setInterval> | null = null
  let polling = false
  // Evita que la respuesta de un link viejo pise el estado de uno recién generado.
  let generation = 0

  const isExpiringSoon = computed(() => phase.value === 'ready' && secondsLeft.value <= EXPIRING_SOON_SECONDS)
  const progress = computed(() => (totalSeconds.value ? secondsLeft.value / totalSeconds.value : 0))

  function stopTimers() {
    if (tickTimer) clearInterval(tickTimer)
    if (pollTimer) clearInterval(pollTimer)
    tickTimer = pollTimer = null
    document.removeEventListener('visibilitychange', onVisibilityChange)
  }

  function finish(next: DownloadLinkPhase) {
    phase.value = next
    stopTimers()
  }

  function tick() {
    if (!link.value) return
    secondsLeft.value = secondsUntil(deadline)
    if (secondsLeft.value === 0) finish('expired')
  }

  async function poll() {
    if (polling || phase.value !== 'ready' || !link.value || !passToken) return
    if (document.visibilityState !== 'visible') return
    polling = true
    const current = generation
    try {
      const status = await passStore.getDownloadLinkStatus(passToken, link.value.token)
      if (current !== generation || phase.value !== 'ready') return
      if (status !== 'pending') finish(status)
    } catch (e) {
      // Un 404 significa que el link ya no existe para este pase: tratarlo como reemplazado.
      // Fallas de red puntuales se ignoran; el siguiente sondeo lo vuelve a intentar.
      if (current === generation && e instanceof ApiError && e.status === HTTP_NOT_FOUND) finish('replaced')
    } finally {
      polling = false
    }
  }

  function onVisibilityChange() {
    if (document.visibilityState === 'visible') {
      tick()
      void poll()
    }
  }

  async function generate(token: string) {
    passToken = token
    const current = ++generation
    stopTimers()
    phase.value = 'loading'
    errorMessage.value = ''

    try {
      const created = await passStore.createDownloadLink(token)
      if (current !== generation) return
      link.value = created
      deadline = Date.now() + created.expiresInSeconds * MS_PER_SECOND
      totalSeconds.value = created.expiresInSeconds
      phase.value = 'ready'
      tick()
      tickTimer = setInterval(tick, TICK_INTERVAL_MS)
      pollTimer = setInterval(() => void poll(), POLL_INTERVAL_MS)
      document.addEventListener('visibilitychange', onVisibilityChange)
    } catch (e) {
      if (current !== generation) return
      link.value = null
      errorMessage.value = e instanceof ApiError && e.status === HTTP_TOO_MANY_REQUESTS
        ? 'Generaste demasiados códigos seguidos. Espera un minuto e inténtalo de nuevo.'
        : parseApiError(e)
      phase.value = 'error'
    }
  }

  function regenerate() {
    if (passToken) void generate(passToken)
  }

  function reset() {
    generation++
    stopTimers()
    phase.value = 'idle'
    link.value = null
    passToken = null
    errorMessage.value = ''
  }

  onScopeDispose(reset)

  return {
    phase,
    link,
    secondsLeft,
    progress,
    isExpiringSoon,
    errorMessage,
    generate,
    regenerate,
    reset,
  }
}
