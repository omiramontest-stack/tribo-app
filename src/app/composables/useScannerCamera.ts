import { nextTick, onBeforeUnmount, ref, type Ref } from 'vue'
import { BrowserMultiFormatReader, type IScannerControls } from '@zxing/browser'
import { BarcodeFormat, DecodeHintType } from '@zxing/library'

/** Formatos que puede traer un pase (QR por defecto; PDF417 y Code 128 en wallets antiguas). */
const SUPPORTED_FORMATS = [BarcodeFormat.QR_CODE, BarcodeFormat.PDF_417, BarcodeFormat.CODE_128]
/** Vibración corta al leer un código (en celulares que la soportan). */
const READ_VIBRATION_MS = 60
/** Etiquetas comunes de la cámara trasera, para empezar con ella. */
const BACK_CAMERA_LABEL = /back|rear|trasera|environment/i

export type CameraError = 'permission' | 'unavailable' | null

/**
 * Cámara del escáner: lee el código una vez y se detiene; permite linterna (si el
 * dispositivo la tiene), cambiar de cámara y reporta si no hay permiso o cámara.
 */
export function useScannerCamera(video: Ref<HTMLVideoElement | null>, onRead: (text: string) => void) {
  const cameras = ref<MediaDeviceInfo[]>([])
  /** `null` = la que elija el navegador (trasera en celulares), como siempre. */
  const cameraIndex = ref<number | null>(null)
  const torchAvailable = ref(false)
  const torchOn = ref(false)
  const error = ref<CameraError>(null)
  const starting = ref(false)

  let controls: IScannerControls | null = null

  function stop() {
    controls?.stop()
    controls = null
    torchOn.value = false
  }

  async function loadCameras() {
    if (cameras.value.length) return
    try {
      cameras.value = await BrowserMultiFormatReader.listVideoInputDevices()
      const back = cameras.value.findIndex(c => BACK_CAMERA_LABEL.test(c.label))
      if (back >= 0) cameraIndex.value = back
    } catch {
      cameras.value = []
    }
  }

  async function start() {
    stop()
    error.value = null
    await nextTick() // tras un error, el <video> vuelve a montarse
    if (!video.value) return
    starting.value = true
    const hints = new Map<DecodeHintType, unknown>([
      [DecodeHintType.POSSIBLE_FORMATS, SUPPORTED_FORMATS],
      [DecodeHintType.TRY_HARDER, true],
    ])
    const reader = new BrowserMultiFormatReader(hints)
    try {
      await loadCameras()
      const deviceId = cameraIndex.value === null ? undefined : cameras.value[cameraIndex.value]?.deviceId
      controls = await reader.decodeFromVideoDevice(deviceId, video.value, (result, _err, ctrl) => {
        if (!result) return
        ctrl.stop()
        navigator.vibrate?.(READ_VIBRATION_MS)
        onRead(result.getText())
      })
      torchAvailable.value = typeof controls.switchTorch === 'function'
    } catch (e) {
      const name = (e as { name?: string })?.name
      error.value = name === 'NotAllowedError' || name === 'SecurityError' ? 'permission' : 'unavailable'
    } finally {
      starting.value = false
    }
  }

  async function toggleTorch() {
    if (!controls?.switchTorch) return
    try {
      await controls.switchTorch(!torchOn.value)
      torchOn.value = !torchOn.value
    } catch {
      torchAvailable.value = false
    }
  }

  async function switchCamera() {
    if (cameras.value.length < 2) return
    cameraIndex.value = ((cameraIndex.value ?? 0) + 1) % cameras.value.length
    await start()
  }

  onBeforeUnmount(stop)

  return { cameras, torchAvailable, torchOn, error, starting, start, stop, toggleTorch, switchCamera }
}
