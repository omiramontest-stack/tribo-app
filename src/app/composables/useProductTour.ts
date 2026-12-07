import { computed, ref } from 'vue'
import type { TourDef } from '@/app/config/tours'

const SEEN_KEY_PREFIX = 'tribo.tour.seen.'

function readSeen(id: string): boolean {
  try {
    return localStorage.getItem(SEEN_KEY_PREFIX + id) === '1'
  } catch {
    return false
  }
}

function writeSeen(id: string): void {
  try {
    localStorage.setItem(SEEN_KEY_PREFIX + id, '1')
  } catch {
    // Sin storage (modo privado): el tour podría volver a ofrecerse; no es crítico.
  }
}

/**
 * Estado de un tour guiado. Se ofrece solo una vez por navegador: al cerrarlo o
 * terminarlo queda como visto. Siempre se puede volver a ver a mano con `start()`.
 */
export function useProductTour(tour: TourDef) {
  const active = ref(false)
  const index = ref(0)

  const step = computed(() => tour.steps[index.value])
  const isFirst = computed(() => index.value === 0)
  const isLast = computed(() => index.value === tour.steps.length - 1)

  function start() {
    index.value = 0
    active.value = true
  }

  /** Arranca solo si el usuario no lo ha visto (para la llegada automática). */
  function offer() {
    if (!readSeen(tour.id)) start()
  }

  function close() {
    active.value = false
    writeSeen(tour.id)
  }

  function next() {
    if (isLast.value) close()
    else index.value++
  }

  function back() {
    if (!isFirst.value) index.value--
  }

  return { tour, active, index, step, isFirst, isLast, start, offer, close, next, back }
}
