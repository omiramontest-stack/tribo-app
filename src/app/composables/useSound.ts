import { onBeforeUnmount } from 'vue'

/** Volumen por defecto: un aviso, no una alarma (0–1). */
const DEFAULT_VOLUME = 0.6

/**
 * Sonido corto de retroalimentación. Se precarga al usar el composable para que suene
 * sin retraso; si el navegador bloquea el audio (sin interacción previa) se ignora en
 * silencio: el sonido acompaña a la UI, nunca la reemplaza.
 */
export function useSound(src: string, volume: number = DEFAULT_VOLUME) {
  const audio = new Audio(src)
  audio.preload = 'auto'
  audio.volume = volume

  function play() {
    audio.currentTime = 0
    void audio.play().catch(() => {})
  }

  onBeforeUnmount(() => audio.pause())

  return { play }
}
