import { onBeforeUnmount, ref } from 'vue'

/** Atributo que marca cada elemento reordenable con su posición. */
export const REORDER_INDEX_ATTR = 'data-reorder-index'
/** Distancia mínima (px) antes de considerar que el usuario está arrastrando y no haciendo clic. */
const DRAG_THRESHOLD_PX = 4
/** Cerca de este margen (px) del borde visible, la página se desplaza sola mientras arrastras. */
const AUTO_SCROLL_EDGE_PX = 72
/** Desplazamiento por movimiento del puntero cuando está en el borde. */
const AUTO_SCROLL_STEP_PX = 18
const SCROLLABLE_OVERFLOW = /(auto|scroll)/

/** Contenedor que realmente hace scroll (el layout puede no usar el de la ventana). */
function scrollParentOf(element: Element | null): HTMLElement {
  for (let node = element?.parentElement; node; node = node.parentElement) {
    const { overflowY } = getComputedStyle(node)
    if (SCROLLABLE_OVERFLOW.test(overflowY) && node.scrollHeight > node.clientHeight) return node
  }
  return (document.scrollingElement as HTMLElement | null) ?? document.documentElement
}

export interface DragOffset {
  x: number
  y: number
}

/**
 * Reordenar arrastrando con Pointer Events (mouse, touch y lápiz). El elemento arrastrado
 * sigue al puntero; el destino es el elemento reordenable bajo el puntero. Al soltar se
 * llama `onDrop(from, to)`. También expone `moveByKeyboard` para accesibilidad.
 */
export function useDragReorder(onDrop: (from: number, to: number) => void, count: () => number) {
  const draggingIndex = ref<number | null>(null)
  const overIndex = ref<number | null>(null)
  const offset = ref<DragOffset>({ x: 0, y: 0 })

  let start: DragOffset = { x: 0, y: 0 }
  let pending: number | null = null
  let scroller: HTMLElement | null = null
  let startScroll = 0

  function autoScroll(clientY: number) {
    if (!scroller) return
    const rect = scroller === document.scrollingElement
      ? { top: 0, bottom: window.innerHeight }
      : scroller.getBoundingClientRect()
    if (clientY < rect.top + AUTO_SCROLL_EDGE_PX) scroller.scrollTop -= AUTO_SCROLL_STEP_PX
    else if (clientY > rect.bottom - AUTO_SCROLL_EDGE_PX) scroller.scrollTop += AUTO_SCROLL_STEP_PX
  }

  function indexAt(x: number, y: number): number | null {
    // El elemento arrastrado no recibe eventos (pointer-events: none), así se ve lo que hay debajo.
    const target = document.elementFromPoint(x, y)?.closest(`[${REORDER_INDEX_ATTR}]`)
    const raw = target?.getAttribute(REORDER_INDEX_ATTR)
    return raw === null || raw === undefined ? null : Number(raw)
  }

  function onPointerMove(event: PointerEvent) {
    if (pending === null) return
    const dx = event.clientX - start.x
    const dy = event.clientY - start.y
    if (draggingIndex.value === null) {
      if (Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return
      draggingIndex.value = pending
      overIndex.value = pending
    }
    event.preventDefault()
    autoScroll(event.clientY)
    // El desplazamiento de la página también mueve la tarjeta para que siga bajo el puntero.
    offset.value = { x: dx, y: dy + (scroller ? scroller.scrollTop - startScroll : 0) }
    const over = indexAt(event.clientX, event.clientY)
    if (over !== null) overIndex.value = over
  }

  function finish(commit: boolean) {
    const from = draggingIndex.value
    const to = overIndex.value
    draggingIndex.value = null
    overIndex.value = null
    offset.value = { x: 0, y: 0 }
    pending = null
    scroller = null
    window.removeEventListener('pointermove', onPointerMove)
    window.removeEventListener('pointerup', onPointerUp)
    window.removeEventListener('pointercancel', onPointerCancel)
    document.body.style.userSelect = ''
    if (commit && from !== null && to !== null && from !== to) onDrop(from, to)
  }

  function onPointerUp() { finish(true) }
  function onPointerCancel() { finish(false) }

  /** Conectar al `pointerdown` del asa de arrastre. */
  function startDrag(index: number, event: PointerEvent) {
    if (event.button !== 0) return
    pending = index
    start = { x: event.clientX, y: event.clientY }
    scroller = scrollParentOf(event.target as Element | null)
    startScroll = scroller.scrollTop
    document.body.style.userSelect = 'none'
    window.addEventListener('pointermove', onPointerMove, { passive: false })
    window.addEventListener('pointerup', onPointerUp)
    window.addEventListener('pointercancel', onPointerCancel)
  }

  /** Flechas ↑/↓ (o ←/→) sobre el asa mueven una posición. */
  function moveByKeyboard(index: number, event: KeyboardEvent) {
    const step = event.key === 'ArrowUp' || event.key === 'ArrowLeft' ? -1
      : event.key === 'ArrowDown' || event.key === 'ArrowRight' ? 1 : 0
    if (!step) return
    event.preventDefault()
    const to = index + step
    if (to >= 0 && to < count()) onDrop(index, to)
  }

  onBeforeUnmount(() => finish(false))

  return { draggingIndex, overIndex, offset, startDrag, moveByKeyboard }
}
