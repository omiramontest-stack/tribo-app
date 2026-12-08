<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import WalletQR from '@/app/components/Wallet/WalletQR.vue'
import { usePassDownloadLink } from '@/app/composables/usePassDownloadLink'
import { useToast } from '@/app/composables/useToast'
import { useSound } from '@/app/composables/useSound'
import passAddedSound from '@/assets/sounds/pass-added.mp3'
import { formatCountdown } from '@/application/pass/utils/downloadLinkCountdown'
import type { Pass } from '@/domain/pass/entities/Pass'
import type { Wallet } from '@/domain/wallet/entities/Wallet'

/**
 * Muestra un QR de un solo uso para que el cliente descargue su pase escaneándolo con
 * su celular (alternativa a WhatsApp). El QR vence; se puede regenerar en cualquier
 * momento y el panel detecta cuando el cliente ya lo descargó.
 */
const props = defineProps<{ pass: Pass | null; wallet: Wallet }>()
const emit = defineEmits<{ close: [] }>()

const toast = useToast()
const {
  phase, link, secondsLeft, progress, isExpiringSoon, errorMessage,
  generate, regenerate, reset,
} = usePassDownloadLink()

// Aviso sonoro cuando el cliente agrega el pase (acompaña a la palomita).
const passAdded = useSound(passAddedSound)
watch(phase, (current, previous) => {
  if (current === 'downloaded' && previous !== 'downloaded') passAdded.play()
})

/** Tamaño del QR en pantalla: grande para escanearlo a ~30 cm desde el mostrador. */
const QR_SIZE_PX = 232
/** Margen blanco alrededor del QR (zona de silencio + marco). */
const QR_FRAME_PADDING_PX = 12
const QR_FRAME_SIZE_PX = QR_SIZE_PX + QR_FRAME_PADDING_PX * 2
const COPIED_FEEDBACK_MS = 2000
const copied = ref(false)
const closeBtn = ref<HTMLButtonElement | null>(null)
let copiedTimer: ReturnType<typeof setTimeout> | null = null

watch(() => props.pass?.token, async (token) => {
  if (!token) { reset(); return }
  copied.value = false
  void generate(token)
  await nextTick()
  closeBtn.value?.focus()
}, { immediate: true })

const customerName = computed(() =>
  props.pass ? `${props.pass.firstName} ${props.pass.lastName}`.trim() : '',
)
const initials = computed(() =>
  [props.pass?.firstName, props.pass?.lastName].filter(Boolean).map(s => s![0].toUpperCase()).join('').slice(0, 2),
)
const brandColor = computed(() => props.wallet.primaryColor || 'var(--primary)')
const showQr = computed(() => link.value && phase.value !== 'loading' && phase.value !== 'error')
const qrDimmed = computed(() => phase.value !== 'ready')

const statusLine = computed(() => {
  switch (phase.value) {
    case 'loading':    return 'Generando código…'
    case 'ready':      return isExpiringSoon.value ? 'El código está por expirar' : 'Esperando a que el cliente escanee'
    case 'downloaded': return `${props.pass?.firstName ?? 'El cliente'} ya agregó su pase`
    case 'expired':    return 'El código expiró'
    case 'replaced':   return 'Este código ya no es válido'
    case 'error':      return 'No se pudo generar el código'
    default:           return ''
  }
})

function close() {
  if (copiedTimer) clearTimeout(copiedTimer)
  emit('close')
}

async function copyLink() {
  if (!link.value || phase.value !== 'ready') return
  try {
    await navigator.clipboard.writeText(link.value.url)
    copied.value = true
    if (copiedTimer) clearTimeout(copiedTimer)
    copiedTimer = setTimeout(() => { copied.value = false }, COPIED_FEEDBACK_MS)
  } catch {
    toast.show('No se pudo copiar el enlace', 'error')
  }
}
</script>

<template>
  <Teleport to="body">
    <Transition name="qr-modal">
      <div
        v-if="pass"
        class="qr-backdrop"
        @click.self="close"
        @keydown.esc="close"
      >
        <div
          class="qr-card"
          role="dialog"
          aria-modal="true"
          aria-labelledby="qr-modal-title"
          aria-describedby="qr-modal-status"
        >
          <!-- Header -->
          <header class="qr-header">
            <div class="qr-avatar" :style="{ background: brandColor + '1A', color: brandColor }">{{ initials }}</div>
            <div class="qr-heading">
              <h3 id="qr-modal-title" class="qr-title">Descargar pase</h3>
              <p class="qr-subtitle">{{ customerName }} · {{ wallet.businessName }}</p>
            </div>
            <button ref="closeBtn" class="qr-close" aria-label="Cerrar" @click="close">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>
            </button>
          </header>

          <!-- QR stage -->
          <div class="qr-stage">
            <div
              class="qr-frame"
              :class="{ 'qr-frame--success': phase === 'downloaded' }"
              :style="{ '--brand': brandColor, width: `${QR_FRAME_SIZE_PX}px`, height: `${QR_FRAME_SIZE_PX}px` }"
            >
              <!-- QR -->
              <WalletQR
                v-if="showQr"
                :url="link!.url"
                :size="QR_SIZE_PX"
                class="qr-canvas"
                :class="{ 'qr-canvas--dimmed': qrDimmed }"
                aria-hidden="true"
              />

              <!-- Loading -->
              <div v-if="phase === 'loading'" class="qr-overlay qr-overlay--plain">
                <div class="qr-skeleton" />
                <svg class="spin qr-overlay-spinner" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
                  <circle cx="12" cy="12" r="9" stroke-opacity="0.2"/><path d="M12 3a9 9 0 019 9"/>
                </svg>
              </div>

              <!-- Downloaded -->
              <div v-else-if="phase === 'downloaded'" class="qr-overlay">
                <div class="qr-overlay-icon qr-overlay-icon--success">
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>
                </div>
                <p class="qr-overlay-title">¡Pase descargado!</p>
                <p class="qr-overlay-text">Ya puede usarlo desde su wallet.</p>
              </div>

              <!-- Expired / replaced -->
              <div v-else-if="phase === 'expired' || phase === 'replaced'" class="qr-overlay">
                <div class="qr-overlay-icon qr-overlay-icon--muted">
                  <svg v-if="phase === 'expired'" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
                  <svg v-else width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 4v6h-6"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>
                </div>
                <p class="qr-overlay-title">{{ phase === 'expired' ? 'El código expiró' : 'Código reemplazado' }}</p>
                <p class="qr-overlay-text">
                  {{ phase === 'expired'
                    ? 'Por seguridad, cada código dura 10 minutos.'
                    : 'Se generó un enlace más reciente (QR o WhatsApp).' }}
                </p>
                <button class="qr-btn qr-btn--primary" v-write @click="regenerate">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 4v6h-6"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>
                  Generar nuevo código
                </button>
              </div>

              <!-- Error -->
              <div v-else-if="phase === 'error'" class="qr-overlay qr-overlay--plain">
                <div class="qr-overlay-icon qr-overlay-icon--danger">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 8v4M12 16h.01"/></svg>
                </div>
                <p class="qr-overlay-title">No se pudo generar</p>
                <p class="qr-overlay-text">{{ errorMessage }}</p>
                <button class="qr-btn qr-btn--primary" v-write @click="regenerate">Reintentar</button>
              </div>
            </div>

            <!-- Status + countdown -->
            <div id="qr-modal-status" class="qr-status" aria-live="polite">
              <span
                class="qr-status-dot"
                :class="{
                  'qr-status-dot--live': phase === 'ready' && !isExpiringSoon,
                  'qr-status-dot--warn': isExpiringSoon,
                  'qr-status-dot--ok': phase === 'downloaded',
                }"
              />
              <span class="qr-status-text">{{ statusLine }}</span>
              <span
                v-if="phase === 'ready'"
                class="qr-timer"
                :class="{ 'qr-timer--warn': isExpiringSoon }"
                :aria-label="`Expira en ${formatCountdown(secondsLeft)}`"
              >{{ formatCountdown(secondsLeft) }}</span>
            </div>
            <div v-if="phase === 'ready'" class="qr-progress" aria-hidden="true">
              <div
                class="qr-progress-fill"
                :class="{ 'qr-progress-fill--warn': isExpiringSoon }"
                :style="{ transform: `scaleX(${progress})`, background: isExpiringSoon ? undefined : brandColor }"
              />
            </div>
          </div>

          <!-- Instructions -->
          <ol v-if="phase === 'ready' || phase === 'loading'" class="qr-steps">
            <li><span class="qr-step-n">1</span>Pide al cliente que abra la cámara de su celular y escanee el código.</li>
            <li><span class="qr-step-n">2</span>Toca <strong>Agregar a Apple Wallet</strong> o <strong>Google Wallet</strong>.</li>
          </ol>
          <p v-if="phase === 'ready'" class="qr-tip">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>
            ¿No lo detecta? Sube el brillo de tu pantalla.
          </p>

          <!-- Footer -->
          <footer class="qr-footer">
            <template v-if="phase === 'downloaded'">
              <button class="qr-btn qr-btn--ghost" v-write @click="regenerate">Generar otro código</button>
              <button class="qr-btn qr-btn--primary" @click="close">Listo</button>
            </template>
            <template v-else>
              <button
                class="qr-btn qr-btn--ghost"
                :class="{ 'qr-btn--copied': copied }"
                :disabled="phase !== 'ready'"
                @click="copyLink"
              >
                <svg v-if="!copied" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>
                <svg v-else width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>
                {{ copied ? '¡Copiado!' : 'Copiar enlace' }}
              </button>
              <button
                class="qr-btn qr-btn--ghost"
                :disabled="phase === 'loading'"
                title="Invalida el código actual y crea uno nuevo"
                v-write
                @click="regenerate"
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" :class="{ spin: phase === 'loading' }"><path d="M23 4v6h-6"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>
                Nuevo código
              </button>
            </template>
          </footer>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.qr-backdrop {
  position: fixed;
  inset: 0;
  z-index: 9100;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background: var(--overlay);
  backdrop-filter: blur(2px);
}

.qr-card {
  background: var(--bg-surface);
  border-radius: 20px;
  box-shadow: 0 24px 64px rgba(15, 27, 20, 0.22);
  width: 100%;
  max-width: 400px;
  max-height: calc(100dvh - 32px);
  overflow-y: auto;
  display: flex;
  flex-direction: column;
}

/* Header */
.qr-header {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 18px 20px 14px;
  border-bottom: 1px solid var(--border);
}
.qr-avatar {
  width: 38px;
  height: 38px;
  border-radius: 12px;
  display: grid;
  place-items: center;
  font-size: 13px;
  font-weight: 700;
  flex-shrink: 0;
}
.qr-heading { flex: 1; min-width: 0; }
.qr-title { font-size: 15px; font-weight: 700; color: var(--text-ink); margin: 0; }
.qr-subtitle {
  font-size: 12px;
  color: var(--text-muted);
  margin: 2px 0 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.qr-close {
  width: 30px;
  height: 30px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--bg-page);
  display: grid;
  place-items: center;
  cursor: pointer;
  color: var(--text-muted);
  flex-shrink: 0;
}
.qr-close:hover { color: var(--text-ink); }

/* Stage */
.qr-stage {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 22px 20px 6px;
}

.qr-frame {
  position: relative;
  max-width: 100%;
  aspect-ratio: 1;
  border-radius: 18px;
  background: #fff;
  display: grid;
  place-items: center;
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--brand) 35%, transparent), 0 8px 24px rgba(15, 27, 20, 0.08);
  transition: box-shadow 0.25s ease;
  overflow: hidden;
}
.qr-frame--success { box-shadow: 0 0 0 2px var(--success), 0 8px 24px rgba(15, 27, 20, 0.08); }

.qr-canvas {
  display: block;
  max-width: 100%;
  height: auto;
  transition: filter 0.25s ease, opacity 0.25s ease;
}
.qr-canvas--dimmed { filter: blur(6px); opacity: 0.35; }

.qr-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 20px;
  text-align: center;
  background: rgba(255, 255, 255, 0.55);
  animation: qr-fade 0.2s ease;
}
.qr-overlay--plain { background: #fff; }

.qr-skeleton {
  position: absolute;
  inset: 16px;
  border-radius: 10px;
  background: linear-gradient(90deg, #f1f1ef 0%, #f8f8f6 50%, #f1f1ef 100%);
  background-size: 200% 100%;
  animation: qr-shimmer 1.2s linear infinite;
}
.qr-overlay-spinner { position: relative; color: #6b7a72; }

.qr-overlay-icon {
  width: 48px;
  height: 48px;
  border-radius: 14px;
  display: grid;
  place-items: center;
  margin-bottom: 4px;
}
.qr-overlay-icon--success { background: #dcfce7; color: #15803d; animation: qr-pop 0.35s cubic-bezier(.2, 1.4, .4, 1); }
.qr-overlay-icon--muted   { background: #f1f1ef; color: #4b5a52; }
.qr-overlay-icon--danger  { background: #fee2e2; color: #dc2626; }

/* El QR siempre va sobre blanco (legibilidad del escáner), así que el texto del overlay es oscuro fijo. */
.qr-overlay-title { font-size: 14px; font-weight: 700; color: #0f1b14; margin: 0; }
.qr-overlay-text  { font-size: 12px; color: #4b5a52; margin: 0 0 8px; line-height: 1.5; max-width: 200px; }

/* Status */
.qr-status {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  max-width: 280px;
  min-height: 22px;
  margin-top: 6px;
}
.qr-status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--text-faint);
  flex-shrink: 0;
}
.qr-status-dot--live { background: var(--success); animation: qr-pulse 1.6s ease-in-out infinite; }
.qr-status-dot--warn { background: var(--amber); animation: qr-pulse 0.9s ease-in-out infinite; }
.qr-status-dot--ok   { background: var(--success); }
.qr-status-text { flex: 1; font-size: 12.5px; font-weight: 500; color: var(--text-medium); }
.qr-timer {
  font-size: 13px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--text-ink);
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--bg-page);
  border: 1px solid var(--border);
}
.qr-timer--warn { color: var(--amber); background: var(--amber-bg); border-color: var(--amber-bg); }

.qr-progress {
  width: 100%;
  max-width: 280px;
  height: 4px;
  border-radius: 999px;
  background: var(--border);
  overflow: hidden;
}
.qr-progress-fill {
  height: 100%;
  width: 100%;
  transform-origin: left;
  transition: transform 1s linear, background 0.2s;
}
.qr-progress-fill--warn { background: var(--amber); }

/* Steps */
.qr-steps {
  list-style: none;
  margin: 14px 20px 0;
  padding: 12px 14px;
  border-radius: 12px;
  background: var(--bg-page);
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.qr-steps li {
  display: flex;
  gap: 10px;
  align-items: flex-start;
  font-size: 12.5px;
  line-height: 1.5;
  color: var(--text-medium);
}
.qr-steps strong { color: var(--text-ink); font-weight: 600; }
.qr-step-n {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: var(--bg-surface);
  border: 1px solid var(--border);
  display: grid;
  place-items: center;
  font-size: 10.5px;
  font-weight: 700;
  color: var(--text-muted);
  flex-shrink: 0;
  margin-top: 1px;
}
.qr-tip {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 10px 20px 0;
  font-size: 11.5px;
  color: var(--text-faint);
}

/* Footer */
.qr-footer {
  display: flex;
  gap: 8px;
  padding: 16px 20px 20px;
}
.qr-footer > * { flex: 1; }

.qr-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 10px 14px;
  border-radius: 10px;
  font-size: 13px;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  transition: background 0.15s, border-color 0.15s, color 0.15s, opacity 0.15s;
  -webkit-tap-highlight-color: transparent;
}
.qr-btn:disabled { opacity: 0.5; cursor: not-allowed; }
.qr-btn--primary { border: none; background: var(--primary, #1b3a2d); color: #fff; }
.qr-btn--primary:hover:not(:disabled) { opacity: 0.9; }
.qr-btn--ghost { border: 1px solid var(--border); background: var(--bg-surface); color: var(--text-medium); }
.qr-btn--ghost:hover:not(:disabled) { background: var(--bg-page); color: var(--text-ink); }
.qr-btn--copied { background: var(--primary-light); border-color: var(--primary-light); color: var(--success); }

/* Animations */
@keyframes qr-fade    { from { opacity: 0; } to { opacity: 1; } }
@keyframes qr-shimmer { to { background-position: -200% 0; } }
@keyframes qr-pulse   { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }
@keyframes qr-pop     { from { transform: scale(0.6); opacity: 0; } to { transform: scale(1); opacity: 1; } }
@keyframes spin       { to { transform: rotate(360deg); } }
.spin { animation: spin 0.8s linear infinite; }

.qr-modal-enter-active, .qr-modal-leave-active { transition: opacity 0.2s ease; }
.qr-modal-enter-from, .qr-modal-leave-to { opacity: 0; }
.qr-modal-enter-active .qr-card, .qr-modal-leave-active .qr-card { transition: transform 0.2s ease; }
.qr-modal-enter-from .qr-card, .qr-modal-leave-to .qr-card { transform: scale(0.96); }

@media (prefers-reduced-motion: reduce) {
  .qr-status-dot--live, .qr-status-dot--warn, .qr-skeleton, .qr-overlay-icon--success, .spin { animation: none; }
  .qr-progress-fill { transition: none; }
}
</style>
