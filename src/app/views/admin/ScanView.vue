<script setup lang="ts">
import { ref, computed, onUnmounted, nextTick, watch } from 'vue'
import { usePassStore } from '@/app/stores/pass/PassStore'
import { apiClient, ApiError } from '@/infrastructure/http/ApiClient'
import type { PassWithWallet } from '@/application/pass/useCase/GetPassByTokenUseCase'
import type { StampsRules, PointsRules, MembershipRules, CashbackRules, BundleRules, GiftcardRules, CouponRules } from '@/domain/wallet/entities/WalletRules'
import type { CashbackTransaction } from '@/domain/pass/repository/PassRepository'
import { PassErrorCodes } from '@/application/pass/error/enum/PassErrorCodes'
import { walletTypeConfig } from '@/app/config/walletTypeConfig'
import { extendsOnVisit, isPassExpired, passExpiresAt, renewsOnReload } from '@/domain/pass/passExpiry'
import { giftcardAmountIssue, type GiftcardAction } from '@/domain/pass/giftcard'
import { formatMoney } from '@/application/analytics/analyticsFormat'
import { MAX_MONEY_AMOUNT, walletSettingsOf } from '@/domain/wallet/entities/WalletSettings'
import type { UpdatePassDataResult } from '@/application/pass/useCase/UpdatePassDataUseCase'
import { maxStampsForScan } from '@/domain/pass/stampsPerScan'
import { useScannerCamera } from '@/app/composables/useScannerCamera'
import { useSound } from '@/app/composables/useSound'
import passAddedSound from '@/assets/sounds/pass-added.mp3'
import rewardClaimedSound from '@/assets/sounds/reward-claimed.mp3'
import StampScanPicker from '@/app/components/Scan/StampScanPicker.vue'
import GiftcardAmountPicker from '@/app/components/Scan/GiftcardAmountPicker.vue'

type ScanStep = 'scanning' | 'confirm' | 'success' | 'error'

const PASS_ERROR_MESSAGES: Record<string, string> = {
  [PassErrorCodes.NO_USES_LEFT]:         'No quedan usos disponibles en este paquete.',
  [PassErrorCodes.INSUFFICIENT_BALANCE]: 'Saldo insuficiente.',
  [PassErrorCodes.COUPON_ALREADY_USED]:  'Este cupón ya fue canjeado.',
  [PassErrorCodes.COUPON_EXPIRED]:       'Este cupón ha expirado.',
  [PassErrorCodes.ALREADY_USED]:         'Este pase ya fue utilizado.',
  [PassErrorCodes.STAMPS_PER_SCAN_EXCEEDED]: 'Son más sellos de los que permite esta wallet por escaneo.',
  [PassErrorCodes.PURCHASE_AMOUNT_REQUIRED]: 'Esta wallet pide el monto de la compra para registrar la visita.',
}

function resolvePassError(e: unknown, fallback: string): string {
  const code = e instanceof ApiError
    ? (e.body as { error?: string } | null)?.error
    : undefined
  return PASS_ERROR_MESSAGES[code ?? ''] ?? fallback
}

const passStore = usePassStore()

const step = ref<ScanStep>('scanning')
const videoRef = ref<HTMLVideoElement | null>(null)
const scannedToken = ref<string | null>(null)
const passResult = ref<PassWithWallet | null>(null)
const errorMsg = ref('')
const pointsAmount = ref(1)

// ── Configuración de la wallet: varios sellos por escaneo y monto de compra ────
/** Tipos de pase en los que cada escaneo es una visita con posible compra. */
const VISIT_PASS_TYPES = new Set(['stamps', 'points', 'bundle', 'membership'])
const scanSettings = computed(() => walletSettingsOf(passResult.value?.wallet ?? {}))
const stampQuantity = ref(1)
const purchaseInput = ref('')

/** Máximo de sellos en este escaneo: lo que permite la wallet sin pasarse de la tarjeta. */
const maxStampsNow = computed(() => {
  const data = passResult.value?.pass.data
  if (!data || data.type !== 'stamps') return 1
  const { totalStamps } = passResult.value!.wallet.rules as StampsRules
  return maxStampsForScan(scanSettings.value.maxStampsPerScan, data.currentStamps, totalStamps)
})
const askPurchase = computed(() =>
  scanSettings.value.purchaseAmount !== 'off' && VISIT_PASS_TYPES.has(passResult.value?.pass.data.type ?? ''))
const purchaseRequired = computed(() => askPurchase.value && scanSettings.value.purchaseAmount === 'required')
const purchaseAmount = computed<number | undefined>(() => {
  const value = Number(purchaseInput.value)
  return purchaseInput.value.trim() && Number.isFinite(value) && value > 0 && value <= MAX_MONEY_AMOUNT ? value : undefined
})
/** El botón de registrar se habilita solo si el monto obligatorio es válido. */
const purchaseReady = computed(() => !purchaseRequired.value || purchaseAmount.value !== undefined)

function resetVisitInputs() {
  stampQuantity.value = 1
  purchaseInput.value = ''
}

function visitExtras() {
  return { purchaseAmount: askPurchase.value ? purchaseAmount.value : undefined }
}
const loading = ref(false)
const successMsg = ref('')

// ── Sonidos: cada escaneo registrado suena; canjear un premio tiene su propio sonido ──
const scanSound = useSound(passAddedSound)
const rewardSound = useSound(rewardClaimedSound)
/** El éxito actual es la entrega de un premio (no una visita, recarga o validación). */
const rewardClaimed = ref(false)

watch(step, (current) => {
  if (current !== 'success') return
  if (rewardClaimed.value) rewardSound.play()
  else scanSound.play()
})

// ── Caducidad: no bloquea; se avisa al negocio y la visita renueva la vigencia ──
const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' })

const expiredNotice = computed(() => {
  const pass = passResult.value?.pass
  if (!pass || !isPassExpired(pass.data)) return null
  return {
    since: fmtDate(passExpiresAt(pass.data)!),
    renewsOnVisit: extendsOnVisit(pass.data.type),
    renewsOnReload: renewsOnReload(pass.data.type),
  }
})

/** Tras registrar la visita: la API indica si reactivó un pase caducado. */
const expiryRenewal = ref<{ until: string; previous: string; wasExpired: boolean } | null>(null)
function noteExpiry(result: UpdatePassDataResult) {
  const extended = result.expiryExtended
  expiryRenewal.value = extended
    ? {
        until: fmtDate(extended.expiresAt),
        previous: fmtDate(extended.previousExpiresAt),
        wasExpired: new Date(extended.previousExpiresAt).getTime() <= Date.now(),
      }
    : null
}
// Cooldown tras un 429 en POST /passes/scan/:token
const scanRateLimitedUntil = ref<number | null>(null)
const scanRateLimitedSecs = ref(0)
let _scanCooldownTimer: ReturnType<typeof setInterval> | null = null

// Cashback modal
const showCashbackModal = ref(false)
const cashbackAction = ref<'add_cashback' | 'subtract_cashback'>('add_cashback')
const cashbackForm = ref({ purchaseAmount: '', cashbackPercent: '', amount: '', description: '' })
const cashbackModalError = ref('')
const transactions = ref<CashbackTransaction[]>([])
const loadingTx = ref(false)

// Giftcard modal
const showGiftcardModal = ref(false)
const giftcardAction = ref<GiftcardAction>('add_giftcard')
const giftcardAmount = ref<number | null>(null)
const giftcardModalError = ref('')

/** Saldo, reglas y vigencia de la gift card escaneada (null si el pase es de otro tipo). */
const giftcard = computed(() => {
  const result = passResult.value
  if (!result || result.pass.data.type !== 'giftcard') return null
  const rules = result.wallet.rules as GiftcardRules
  return { data: result.pass.data, rules, money: (value: number) => formatMoney(value, rules.currency) }
})
const giftcardCanSubmit = computed(() =>
  !!giftcard.value && !giftcardAmountIssue(giftcardAction.value, giftcardAmount.value, giftcard.value.data.currentBalance))

// Renew / claim modal (stamps, points, bundle completed)
const showRenewModal = ref(false)
const renewError = ref('')

const renewRewardLabel = computed(() => {
  if (!passResult.value) return ''
  const { type } = passResult.value.pass.data
  const rules = passResult.value.wallet.rules
  if (type === 'stamps') return (rules as StampsRules).reward
  if (type === 'points') return (rules as PointsRules).reward
  if (type === 'bundle') return (rules as BundleRules).label
  return ''
})

const walletInitials = computed(() =>
  (passResult.value?.wallet.businessName ?? '')
    .split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase()
)

const walletWt = computed(() =>
  walletTypeConfig.find(c => c.value === passResult.value?.wallet.type)
)

function cashbackPreview() {
  const purchase = parseFloat(cashbackForm.value.purchaseAmount)
  const rules = passResult.value?.wallet.rules as CashbackRules | undefined
  const pct = parseFloat(cashbackForm.value.cashbackPercent) || rules?.cashbackPercent || 0
  if (!purchase || !pct) return null
  return (purchase * pct) / 100
}

function openCashbackModal(action: 'add_cashback' | 'subtract_cashback') {
  cashbackAction.value = action
  cashbackForm.value = { purchaseAmount: '', cashbackPercent: '', amount: '', description: '' }
  cashbackModalError.value = ''
  showCashbackModal.value = true
}

async function submitCashback() {
  const rules = passResult.value?.wallet.rules as CashbackRules
  loading.value = true
  cashbackModalError.value = ''
  try {
    let dto: Parameters<typeof passStore.updatePassData>[0]
    if (cashbackAction.value === 'add_cashback') {
      const purchase = parseFloat(cashbackForm.value.purchaseAmount)
      if (!purchase || purchase <= 0) { cashbackModalError.value = 'Ingresa un monto válido'; loading.value = false; return }
      dto = {
        token: scannedToken.value!,
        action: 'add_cashback',
        purchaseAmount: purchase,
        cashbackPercent: parseFloat(cashbackForm.value.cashbackPercent) || undefined,
        description: cashbackForm.value.description || undefined,
      }
    } else {
      const amount = parseFloat(cashbackForm.value.amount)
      if (!amount || amount <= 0) { cashbackModalError.value = 'Ingresa un monto válido'; loading.value = false; return }
      dto = {
        token: scannedToken.value!,
        action: 'subtract_cashback',
        amount,
        description: cashbackForm.value.description || undefined,
      }
    }
    const result = await passStore.updatePassData(dto)
    passResult.value = result
    noteExpiry(result)
    showCashbackModal.value = false
    successMsg.value = cashbackAction.value === 'add_cashback'
      ? '¡Cashback agregado correctamente!'
      : `¡${rules.currency} canjeado correctamente!`
    step.value = 'success'
  } catch {
    cashbackModalError.value = 'Ocurrió un error, intenta de nuevo'
  } finally {
    loading.value = false
  }
}

async function useBundle() {
  if (!scannedToken.value) return
  loading.value = true
  try {
    const result = await passStore.updatePassData({ token: scannedToken.value, action: 'use_bundle', ...visitExtras() })
    passResult.value = result
    noteExpiry(result)
    successMsg.value = '¡Uso registrado correctamente!'
    step.value = 'success'
  } catch (e) {
    errorMsg.value = resolvePassError(e, 'No se pudo registrar el uso.')
    step.value = 'error'
  } finally {
    loading.value = false
  }
}

function openGiftcardModal(action: GiftcardAction) {
  giftcardAction.value = action
  giftcardAmount.value = null
  giftcardModalError.value = ''
  showGiftcardModal.value = true
}

function closeGiftcardModal() {
  if (!loading.value) showGiftcardModal.value = false
}

async function submitGiftcard() {
  const amount = giftcardAmount.value
  if (!giftcard.value || !scannedToken.value || amount === null || !giftcardCanSubmit.value || loading.value) return
  const { money } = giftcard.value
  loading.value = true
  giftcardModalError.value = ''
  try {
    const result = await passStore.updatePassData({ token: scannedToken.value, action: giftcardAction.value, amount })
    passResult.value = result
    noteExpiry(result)
    showGiftcardModal.value = false
    successMsg.value = giftcardAction.value === 'add_giftcard'
      ? `¡Recarga de ${money(amount)} lista!`
      : `¡${money(amount)} canjeados!`
    step.value = 'success'
  } catch (e) {
    giftcardModalError.value = resolvePassError(e, 'Ocurrió un error, intenta de nuevo.')
  } finally {
    loading.value = false
  }
}

async function redeemCoupon() {
  if (!scannedToken.value) return
  loading.value = true
  try {
    const result = await passStore.updatePassData({ token: scannedToken.value, action: 'redeem_coupon' })
    passResult.value = result
    noteExpiry(result)
    successMsg.value = '¡Cupón canjeado correctamente!'
    step.value = 'success'
  } catch (e) {
    errorMsg.value = resolvePassError(e, 'No se pudo canjear el cupón.')
    step.value = 'error'
  } finally {
    loading.value = false
  }
}

function _startScanCooldown(seconds: number) {
  scanRateLimitedSecs.value = seconds
  scanRateLimitedUntil.value = Date.now() + seconds * 1_000
  if (_scanCooldownTimer) clearInterval(_scanCooldownTimer)
  _scanCooldownTimer = setInterval(() => {
    const remaining = Math.ceil(((scanRateLimitedUntil.value ?? 0) - Date.now()) / 1_000)
    if (remaining <= 0) {
      scanRateLimitedSecs.value = 0
      scanRateLimitedUntil.value = null
      clearInterval(_scanCooldownTimer!)
      _scanCooldownTimer = null
    } else {
      scanRateLimitedSecs.value = remaining
    }
  }, 1_000)
}

async function markDaypassUsed() {
  if (!scannedToken.value || scanRateLimitedUntil.value) return
  loading.value = true
  try {
    await apiClient.post(`/passes/scan/${scannedToken.value}`)
    successMsg.value = '¡Pase validado correctamente!'
    step.value = 'success'
  } catch (e) {
    if (e instanceof ApiError && e.status === 429) {
      const seconds = e.retryAfter ?? 60
      errorMsg.value = `Demasiados intentos. Intenta de nuevo en ${seconds}s`
      _startScanCooldown(seconds)
      step.value = 'error'
    } else {
      errorMsg.value = resolvePassError(e, 'No se pudo validar el pase.')
      step.value = 'error'
    }
  } finally {
    loading.value = false
  }
}

async function loadTransactions(token: string) {
  loadingTx.value = true
  try {
    transactions.value = await passStore.fetchTransactions(token)
  } finally {
    loadingTx.value = false
  }
}

// ── Cámara ──────────────────────────────────────────────────────────────────
const camera = useScannerCamera(videoRef, (text) => { void handleCode(text) })

/** Captura manual: por si la cámara no lee el código (pantalla rota, poca luz…). */
const showManualEntry = ref(false)
const manualCode = ref('')

async function startScanner() {
  step.value = 'scanning'
  scannedToken.value = null
  passResult.value = null
  expiryRenewal.value = null
  rewardClaimed.value = false
  resetVisitInputs()
  errorMsg.value = ''
  showManualEntry.value = false
  manualCode.value = ''

  await nextTick()
  await camera.start()
}

async function handleCode(text: string) {
  const token = extractToken(text)
  if (!token) {
    errorMsg.value = 'Código inválido: no corresponde a un pase.'
    step.value = 'error'
    return
  }
  camera.stop()
  scannedToken.value = token
  await loadPass(token)
}

function submitManualCode() {
  if (manualCode.value.trim()) void handleCode(manualCode.value)
}

function extractToken(raw: string): string | null {
  const text = raw.trim()
  // Full URL: https://app.example.com/w/TOKEN
  const urlMatch = text.match(/\/w\/([^/?#]+)/)
  if (urlMatch) return urlMatch[1]
  // Plain token encoded directly (PDF417 / Code 128)
  if (text && !text.includes(' ') && !text.includes('/')) return text
  return null
}

async function loadPass(token: string) {
  try {
    await passStore.fetchPassByToken(token)
    passResult.value = { pass: passStore.currentPass!, wallet: passStore.currentPassWallet! }
    // Por defecto, los sellos que configuró el negocio (sin pasarse de la tarjeta).
    stampQuantity.value = maxStampsNow.value
    if (passStore.currentPassWallet?.type === 'cashback') {
      await loadTransactions(token)
    }
    step.value = 'confirm'
  } catch {
    errorMsg.value = 'Pase no encontrado. Verifica que el QR sea correcto.'
    step.value = 'error'
  }
}

async function applyAction(action: 'add_stamp' | 'add_points' | 'renew_membership') {
  if (!scannedToken.value) return
  loading.value = true
  try {
    const quantity = action === 'add_stamp' ? stampQuantity.value : undefined
    const result = await passStore.updatePassData({
      token: scannedToken.value,
      action,
      amount: action === 'add_points' ? pointsAmount.value : quantity,
      ...visitExtras(),
    })
    passResult.value = result
    noteExpiry(result)
    successMsg.value = getSuccessMessage(action, quantity)
    step.value = 'success'
  } catch (e) {
    errorMsg.value = resolvePassError(e, 'No se pudo actualizar el pase.')
    step.value = 'error'
  } finally {
    loading.value = false
  }
}

function getSuccessMessage(action: 'add_stamp' | 'add_points' | 'renew_membership', stamps = 1): string {
  if (action === 'add_stamp') return stamps > 1 ? `¡${stamps} sellos agregados!` : '¡Sello agregado correctamente!'
  if (action === 'add_points') return `¡${pointsAmount.value} ${(passResult.value!.wallet.rules as PointsRules).pointsLabel} agregados!`
  return '¡Visita registrada!'
}

function openRenewModal() {
  renewError.value = ''
  showRenewModal.value = true
}

async function claimAndReset() {
  if (!scannedToken.value || !passResult.value) return
  loading.value = true
  renewError.value = ''
  try {
    const renewedPass = await passStore.renewPass(scannedToken.value)
    passResult.value = { pass: renewedPass, wallet: passResult.value.wallet }
    showRenewModal.value = false
    // Recargar un paquete no es un premio: suena como un escaneo normal.
    rewardClaimed.value = renewedPass.data.type !== 'bundle'
    successMsg.value = rewardClaimed.value ? 'Premio entregado ✓' : 'Paquete recargado ✓'
    step.value = 'success'
  } catch (e) {
    const code = e instanceof ApiError ? (e.body as { error?: string } | null)?.error : undefined
    if (code === PassErrorCodes.NOT_COMPLETED) {
      renewError.value = 'El pase no está completo aún.'
    } else if (e instanceof ApiError && e.status === 403) {
      renewError.value = 'Sin permiso para realizar esta acción.'
    } else {
      renewError.value = 'Ocurrió un error, intenta de nuevo.'
    }
  } finally {
    loading.value = false
  }
}

async function scanAnother() {
  await startScanner()
}

onUnmounted(() => {
  if (_scanCooldownTimer) clearInterval(_scanCooldownTimer)
})

startScanner()
</script>

<template>
  <div class="scan-page">

    <!-- ── Scanning ─────────────────────────────────────────── -->
    <div v-if="step === 'scanning'" class="scan-state">
      <div class="scan-header">
        <h1 class="scan-title">Escanear pase</h1>
        <p class="scan-hint">Apunta la cámara al QR del pase de tu cliente</p>
      </div>

      <!-- Sin cámara o sin permiso -->
      <div v-if="camera.error.value" class="camera-error" role="alert">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M1 1l22 22M21 21H3a2 2 0 01-2-2V8a2 2 0 012-2h3m3-3h6l2 3h4a2 2 0 012 2v9.34"/><path d="M14.12 14.12A3 3 0 119.88 9.88"/>
        </svg>
        <p class="camera-error-title">
          {{ camera.error.value === 'permission' ? 'Permite el acceso a la cámara' : 'No encontramos una cámara' }}
        </p>
        <p class="camera-error-text">
          {{ camera.error.value === 'permission'
            ? 'Actívalo en los permisos del navegador para este sitio y vuelve a intentar. Mientras, puedes escribir el código.'
            : 'Conecta una cámara o escribe el código del pase.' }}
        </p>
        <button type="button" class="btn-action-secondary" @click="startScanner">Reintentar</button>
      </div>

      <div v-else class="viewfinder-wrap">
        <video ref="videoRef" class="viewfinder-video" autoplay muted playsinline />

        <!-- Corner brackets -->
        <div class="vf-overlay">
          <span class="corner tl" />
          <span class="corner tr" />
          <span class="corner bl" />
          <span class="corner br" />
          <div class="scan-line" />
        </div>

        <!-- Controles sobre la cámara -->
        <div class="vf-tools">
          <button
            v-if="camera.torchAvailable.value"
            type="button"
            class="vf-tool"
            :class="{ 'vf-tool--on': camera.torchOn.value }"
            :aria-pressed="camera.torchOn.value"
            aria-label="Linterna"
            @click="camera.toggleTorch()"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6l-2 4H8L6 6h12zM8 10v10a2 2 0 002 2h4a2 2 0 002-2V10M12 14v2"/></svg>
          </button>
          <button
            v-if="camera.cameras.value.length > 1"
            type="button"
            class="vf-tool"
            aria-label="Cambiar de cámara"
            @click="camera.switchCamera()"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 7h-3l-2-3H9L7 7H4a2 2 0 00-2 2v9a2 2 0 002 2h16a2 2 0 002-2V9a2 2 0 00-2-2z"/><path d="M15.5 12.5a3.5 3.5 0 01-6.2 2.2M8.5 12.5a3.5 3.5 0 016.2-2.2M14 10h1V9M10 15H9v1"/></svg>
          </button>
        </div>
      </div>

      <div v-if="!camera.error.value" class="scan-status">
        <span class="scan-dot" />
        <span class="scan-status-text">{{ camera.starting.value ? 'Abriendo la cámara…' : 'Buscando el código…' }}</span>
      </div>

      <!-- Captura manual -->
      <button v-if="!showManualEntry" type="button" class="manual-toggle" @click="showManualEntry = true">
        ¿No lee el código? Escríbelo
      </button>
      <form v-else class="manual-form" @submit.prevent="submitManualCode">
        <input
          v-model="manualCode"
          class="manual-input"
          type="text"
          placeholder="Código o enlace del pase"
          autocapitalize="none"
          autocorrect="off"
          spellcheck="false"
          aria-label="Código o enlace del pase"
        />
        <button type="submit" class="manual-submit" :disabled="!manualCode.trim()">Buscar</button>
      </form>
    </div>

    <!-- ── Confirm ─────────────────────────────────────────── -->
    <div v-else-if="step === 'confirm' && passResult" class="confirm-state">

      <!-- Pase caducado: se informa, pero no impide registrar la visita -->
      <div v-if="expiredNotice" class="expiry-alert" role="status">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>
        </svg>
        <div>
          <p class="expiry-alert-title">Pase caducado desde el {{ expiredNotice.since }}</p>
          <p class="expiry-alert-text">
            <template v-if="expiredNotice.renewsOnVisit">Puedes registrar la visita normalmente: al hacerlo, su vigencia se renovará automáticamente.</template>
            <template v-else-if="expiredNotice.renewsOnReload">Al recargar saldo su vigencia se renueva. Revisa con el cliente antes de canjear.</template>
            <template v-else>La vigencia de este pase terminó. Revisa con el cliente antes de continuar.</template>
          </p>
        </div>
      </div>

      <!-- Pass identity card -->
      <div
        class="pass-card"
        :style="{ background: `linear-gradient(135deg, ${passResult.wallet.primaryColor}, ${passResult.wallet.accentColor})` }"
      >
        <div class="pass-card-header">
          <div class="pass-avatar" :style="{ background: 'rgba(255,255,255,0.2)' }">
            <img
              v-if="passResult.wallet.logoUrl"
              :src="passResult.wallet.logoUrl"
              :alt="passResult.wallet.businessName"
              class="pass-avatar-img"
            />
            <span v-else class="pass-avatar-initials">{{ walletInitials }}</span>
          </div>
          <div class="pass-card-meta">
            <p class="pass-business">{{ passResult.wallet.businessName }}</p>
            <p class="pass-customer">{{ passResult.pass.customerName }}</p>
          </div>
          <span v-if="walletWt" class="pass-type-badge" :style="{ background: 'rgba(255,255,255,0.18)', color: '#fff' }">
            {{ walletWt.label }}
          </span>
        </div>

        <!-- Type-specific data -->
        <div class="pass-data">
          <!-- Stamps progress -->
          <template v-if="passResult.pass.data.type === 'stamps'">
            <div class="pass-progress-row">
              <span class="pass-data-value">
                {{ passResult.pass.data.currentStamps }} / {{ (passResult.wallet.rules as StampsRules).totalStamps }}
              </span>
              <span class="pass-data-label">sellos</span>
            </div>
            <div class="progress-bar-wrap">
              <div
                class="progress-bar-fill"
                :style="{
                  width: `${Math.min(100, (passResult.pass.data.currentStamps / (passResult.wallet.rules as StampsRules).totalStamps) * 100)}%`
                }"
              />
            </div>
            <p v-if="passResult.pass.status === 'completed'" class="pass-reward-hint">
              🎁 Premio listo: {{ (passResult.wallet.rules as StampsRules).reward }}
            </p>
          </template>

          <!-- Points -->
          <template v-else-if="passResult.pass.data.type === 'points'">
            <div class="pass-progress-row">
              <span class="pass-data-value">{{ passResult.pass.data.currentPoints }}</span>
              <span class="pass-data-label">{{ (passResult.wallet.rules as PointsRules).pointsLabel }}</span>
            </div>
            <div class="progress-bar-wrap">
              <div
                class="progress-bar-fill"
                :style="{
                  width: `${Math.min(100, (passResult.pass.data.currentPoints / (passResult.wallet.rules as PointsRules).rewardThreshold) * 100)}%`
                }"
              />
            </div>
            <p class="pass-data-sub">Meta: {{ (passResult.wallet.rules as PointsRules).rewardThreshold }} · {{ (passResult.wallet.rules as PointsRules).reward }}</p>
            <p v-if="passResult.pass.status === 'completed'" class="pass-reward-hint">
              🎁 Premio listo: {{ (passResult.wallet.rules as PointsRules).reward }}
            </p>
          </template>

          <!-- Membership -->
          <template v-else-if="passResult.pass.data.type === 'membership'">
            <div class="membership-info">
              <!-- Photo or initials fallback -->
              <div class="member-avatar">
                <img
                  v-if="passResult.pass.photoUrl"
                  :src="passResult.pass.photoUrl"
                  class="member-photo"
                  alt="Foto del cliente"
                />
                <span v-else class="member-initials">
                  {{ passResult.pass.firstName?.[0]?.toUpperCase() ?? '' }}{{ passResult.pass.lastName?.[0]?.toUpperCase() ?? '' }}
                </span>
              </div>
              <div>
                <p class="pass-data-value" style="font-size: 20px;">{{ passResult.pass.customerName }}</p>
                <p class="pass-data-sub" style="margin-top: 2px;">{{ (passResult.wallet.rules as MembershipRules).level }} · Membresía activa</p>
                <p v-if="passResult.pass.data.expiresAt" class="pass-data-sub">
                  Vence {{ new Date(passResult.pass.data.expiresAt).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' }) }}
                </p>
              </div>
            </div>
          </template>

          <!-- Cashback -->
          <template v-else-if="passResult.pass.data.type === 'cashback'">
            <div class="pass-progress-row">
              <span class="pass-data-value">{{ (passResult.wallet.rules as CashbackRules).currency }} {{ passResult.pass.data.balance.toFixed(2) }}</span>
              <span class="pass-data-label">saldo</span>
            </div>
            <p class="pass-data-sub">{{ (passResult.wallet.rules as CashbackRules).cashbackPercent }}% de cashback por compra</p>
          </template>

          <!-- Bundle -->
          <template v-else-if="passResult.pass.data.type === 'bundle'">
            <div class="pass-progress-row">
              <span class="pass-data-value">{{ passResult.pass.data.remainingUses }}</span>
              <span class="pass-data-label">/ {{ (passResult.wallet.rules as BundleRules).totalUses }} {{ (passResult.wallet.rules as BundleRules).label }} restantes</span>
            </div>
            <div class="progress-bar-wrap">
              <div
                class="progress-bar-fill"
                :style="{
                  width: `${Math.min(100, (passResult.pass.data.remainingUses / (passResult.wallet.rules as BundleRules).totalUses) * 100)}%`
                }"
              />
            </div>
          </template>

          <!-- Giftcard -->
          <template v-else-if="giftcard">
            <div class="pass-progress-row">
              <span class="pass-data-value">{{ giftcard.money(giftcard.data.currentBalance) }}</span>
              <span class="pass-data-label">disponibles</span>
            </div>
            <p v-if="giftcard.data.currentBalance <= 0" class="pass-data-sub">
              Sin saldo · recárgala para que el cliente la vuelva a usar
            </p>
          </template>

          <!-- Coupon -->
          <template v-else-if="passResult.pass.data.type === 'coupon'">
            <p class="pass-data-value">
              {{ (passResult.wallet.rules as CouponRules).discountType === 'percent'
                ? `${(passResult.wallet.rules as CouponRules).discount}% OFF`
                : `${(passResult.wallet.rules as CouponRules).currency ?? ''} ${(passResult.wallet.rules as CouponRules).discount} OFF` }}
            </p>
            <p class="pass-data-sub">{{ passResult.pass.data.used ? 'Ya fue canjeado' : 'Válido · listo para canjear' }}</p>
          </template>
        </div>
      </div>

      <!-- Action buttons -->
      <div class="action-group">

        <!-- Monto de la compra (si la wallet lo pide) -->
        <label v-if="askPurchase && passResult.pass.status !== 'completed'" class="purchase-field">
          <span class="purchase-label">
            Monto de la compra
            <span class="purchase-tag">{{ purchaseRequired ? 'Obligatorio' : 'Opcional' }}</span>
          </span>
          <span class="purchase-input-wrap">
            <span class="purchase-currency">{{ scanSettings.currency }}</span>
            <input
              v-model="purchaseInput"
              type="number"
              inputmode="decimal"
              min="0"
              step="0.01"
              :max="MAX_MONEY_AMOUNT"
              placeholder="0.00"
              class="purchase-input"
              :aria-required="purchaseRequired"
            />
          </span>
        </label>

        <!-- Stamps -->
        <template v-if="passResult.pass.data.type === 'stamps'">
          <div v-if="passResult.pass.status === 'completed'" class="completed-state">
            <div class="completed-banner">
              <p class="completed-title">🎁 Premio listo</p>
              <p class="completed-reward">{{ (passResult.wallet.rules as StampsRules).reward }}</p>
            </div>
            <button class="btn-action-claim" :disabled="loading" v-write @click="openRenewModal()">
              {{ loading ? 'Procesando…' : 'Reclamar premio' }}
            </button>
          </div>
          <div v-else class="stamp-visit">
            <!-- Varios sellos en un escaneo (si la wallet lo permite); arranca en lo configurado -->
            <StampScanPicker
              v-if="maxStampsNow > 1"
              v-model="stampQuantity"
              :current="passResult.pass.data.currentStamps"
              :total="(passResult.wallet.rules as StampsRules).totalStamps"
              :max="maxStampsNow"
              :stamp-icon="(passResult.wallet.rules as StampsRules).stampIcon"
              :stamp-custom-svg="(passResult.wallet.rules as StampsRules).stampCustomSvg"
              :accent="passResult.wallet.accentColor"
            />
            <button
              class="btn-action-primary"
              :disabled="loading || !purchaseReady"
              @click="applyAction('add_stamp')"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
                <path d="M12 5v14M5 12h14"/>
              </svg>
              {{ loading ? 'Agregando…' : stampQuantity > 1 ? `Agregar ${stampQuantity} sellos` : 'Agregar sello' }}
            </button>
          </div>
        </template>

        <!-- Points -->
        <template v-else-if="passResult.pass.data.type === 'points'">
          <div v-if="passResult.pass.status === 'completed'" class="completed-state">
            <div class="completed-banner">
              <p class="completed-title">🎁 Premio listo</p>
              <p class="completed-reward">{{ (passResult.wallet.rules as PointsRules).reward }}</p>
            </div>
            <button class="btn-action-claim" :disabled="loading" v-write @click="openRenewModal()">
              {{ loading ? 'Procesando…' : 'Canjear recompensa' }}
            </button>
          </div>
          <div v-else class="points-row">
            <div class="stepper-wrap">
              <button type="button" class="stepper-btn" :disabled="pointsAmount <= 1" @click="pointsAmount = Math.max(1, pointsAmount - 1)">−</button>
              <input v-model.number="pointsAmount" type="number" min="1" class="stepper-input" />
              <button type="button" class="stepper-btn" @click="pointsAmount++">+</button>
            </div>
            <button
              class="btn-action-primary"
              :disabled="loading || pointsAmount < 1 || !purchaseReady"
              @click="applyAction('add_points')"
            >
              {{ loading ? 'Agregando…' : `+ Agregar ${(passResult.wallet.rules as PointsRules).pointsLabel}` }}
            </button>
          </div>
        </template>

        <!-- Membership -->
        <button
          v-else-if="passResult.pass.data.type === 'membership'"
          class="btn-action-primary"
          :disabled="loading || !purchaseReady"
          v-write @click="applyAction('renew_membership')"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M20 6L9 17l-5-5"/>
          </svg>
          {{ loading ? 'Registrando…' : 'Registrar visita' }}
        </button>

        <!-- Daypass -->
        <button
          v-else-if="passResult.pass.data.type === 'daypass'"
          class="btn-action-primary"
          :class="{ 'btn-disabled': passResult.pass.data.used || !!scanRateLimitedUntil }"
          :disabled="loading || passResult.pass.data.used || !!scanRateLimitedUntil"
          @click="markDaypassUsed"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
            <path d="M20 6L9 17l-5-5"/>
          </svg>
          {{
            passResult.pass.data.used
              ? 'Pase ya utilizado'
              : scanRateLimitedUntil
                ? `Espera ${scanRateLimitedSecs}s…`
                : loading
                  ? 'Validando…'
                  : 'Validar pase'
          }}
        </button>

        <!-- Bundle -->
        <template v-else-if="passResult.pass.data.type === 'bundle'">
          <div v-if="passResult.pass.status === 'completed'" class="completed-state">
            <div class="completed-banner">
              <p class="completed-title">Paquete agotado</p>
              <p class="completed-reward">{{ (passResult.wallet.rules as BundleRules).label }}</p>
            </div>
            <button class="btn-action-claim" :disabled="loading" v-write @click="openRenewModal()">
              {{ loading ? 'Procesando…' : 'Recargar paquete' }}
            </button>
          </div>
          <button
            v-else
            class="btn-action-primary"
            :class="{ 'btn-disabled': passResult.pass.data.remainingUses <= 0 }"
            :disabled="loading || passResult.pass.data.remainingUses <= 0 || !purchaseReady"
            @click="useBundle"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M20 6L9 17l-5-5"/>
            </svg>
            {{ passResult.pass.data.remainingUses <= 0
              ? 'Sin usos disponibles'
              : (loading ? 'Registrando…' : `Registrar uso`) }}
          </button>
        </template>

        <!-- Giftcard -->
        <template v-else-if="giftcard">
          <button class="btn-action-primary" :disabled="loading" @click="openGiftcardModal('add_giftcard')">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
              <path d="M12 5v14M5 12h14"/>
            </svg>
            Recargar saldo
          </button>
          <button
            class="btn-action-secondary"
            :disabled="loading || giftcard.data.currentBalance <= 0"
            @click="openGiftcardModal('subtract_giftcard')"
          >
            Canjear saldo
          </button>
        </template>

        <!-- Coupon -->
        <button
          v-else-if="passResult.pass.data.type === 'coupon'"
          class="btn-action-primary"
          :class="{ 'btn-disabled': passResult.pass.data.used }"
          :disabled="loading || passResult.pass.data.used"
          @click="redeemCoupon"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
            <path d="M20 6L9 17l-5-5"/>
          </svg>
          {{ passResult.pass.data.used ? 'Cupón ya canjeado' : (loading ? 'Canjeando…' : 'Canjear cupón') }}
        </button>

        <!-- Cashback -->
        <template v-else-if="passResult.pass.data.type === 'cashback'">
          <button class="btn-action-primary" :disabled="loading" @click="openCashbackModal('add_cashback')">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
              <path d="M12 5v14M5 12h14"/>
            </svg>
            Agregar cashback
          </button>
          <button
            class="btn-action-secondary"
            :disabled="loading || passResult.pass.data.balance <= 0"
            @click="openCashbackModal('subtract_cashback')"
          >
            Canjear cashback
          </button>

          <!-- Transaction history -->
          <div class="tx-history">
            <p class="tx-title">Historial de transacciones</p>
            <div v-if="loadingTx" class="tx-empty">Cargando…</div>
            <div v-else-if="!transactions.length" class="tx-empty">Sin transacciones aún.</div>
            <div v-else class="tx-list">
              <div v-for="tx in transactions" :key="tx.id" class="tx-row">
                <div>
                  <p class="tx-detail">Compra: {{ (passResult.wallet.rules as CashbackRules).currency }} {{ tx.purchaseAmount.toFixed(2) }} · {{ tx.cashbackPercent }}%</p>
                  <p class="tx-date">{{ new Date(tx.createdAt).toLocaleDateString('es-MX') }}</p>
                </div>
                <p class="tx-amount" :class="tx.cashbackAmount >= 0 ? 'tx-amount--pos' : 'tx-amount--neg'">
                  {{ tx.cashbackAmount >= 0 ? '+' : '' }}{{ (passResult.wallet.rules as CashbackRules).currency }} {{ Math.abs(tx.cashbackAmount).toFixed(2) }}
                </p>
              </div>
            </div>
          </div>
        </template>
      </div>

      <button class="btn-cancel" @click="startScanner">
        Cancelar y escanear otro
      </button>
    </div>

    <!-- ── Success ──────────────────────────────────────────── -->
    <div v-else-if="step === 'success' && passResult" class="result-state">
      <div class="result-icon result-icon--success">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--primary-mid)" stroke-width="2.5" stroke-linecap="round">
          <path d="M20 6L9 17l-5-5"/>
        </svg>
      </div>

      <div class="result-text">
        <p class="result-title">{{ successMsg }}</p>
        <p class="result-sub">{{ passResult.pass.customerName }}</p>
      </div>

      <div v-if="expiryRenewal" class="expiry-renewed" role="status">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M23 4v6h-6"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>
        </svg>
        <div>
          <p class="expiry-renewed-title">Vigencia renovada hasta el {{ expiryRenewal.until }}</p>
          <p class="expiry-renewed-text">
            {{ expiryRenewal.wasExpired ? 'El pase estaba caducado desde el' : 'Antes vencía el' }} {{ expiryRenewal.previous }}.
          </p>
        </div>
      </div>

      <!-- Updated state pill -->
      <div
        class="result-state-card"
        :style="{ background: `linear-gradient(135deg, ${passResult.wallet.primaryColor}, ${passResult.wallet.accentColor})` }"
      >
        <p class="result-business">{{ passResult.wallet.businessName }}</p>
        <template v-if="passResult.pass.data.type === 'stamps'">
          <p class="result-state-val">
            {{ passResult.pass.data.currentStamps }} / {{ (passResult.wallet.rules as StampsRules).totalStamps }} sellos
            <span v-if="passResult.pass.status === 'completed'"> · ¡Recompensa lista!</span>
          </p>
        </template>
        <template v-else-if="passResult.pass.data.type === 'points'">
          <p class="result-state-val">{{ passResult.pass.data.currentPoints }} {{ (passResult.wallet.rules as PointsRules).pointsLabel }}</p>
        </template>
        <template v-else-if="passResult.pass.data.type === 'membership'">
          <p class="result-state-val">{{ passResult.pass.customerName }} · Membresía activa</p>
        </template>
        <template v-else-if="passResult.pass.data.type === 'cashback'">
          <p class="result-state-val">{{ (passResult.wallet.rules as CashbackRules).currency }} {{ passResult.pass.data.balance.toFixed(2) }} de saldo</p>
        </template>
        <template v-else-if="passResult.pass.data.type === 'bundle'">
          <p class="result-state-val">
            {{ passResult.pass.data.remainingUses }} / {{ (passResult.wallet.rules as BundleRules).totalUses }} {{ (passResult.wallet.rules as BundleRules).label }} restantes
          </p>
        </template>
        <template v-else-if="giftcard">
          <p class="result-state-val">{{ giftcard.money(giftcard.data.currentBalance) }} de saldo</p>
        </template>
        <template v-else-if="passResult.pass.data.type === 'coupon'">
          <p class="result-state-val">{{ passResult.pass.data.used ? 'Cupón canjeado' : 'Cupón válido' }}</p>
        </template>
      </div>

      <button class="btn-action-primary" @click="scanAnother">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
          <path d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z"/>
        </svg>
        Escanear otro pase
      </button>
    </div>

    <!-- ── Error ────────────────────────────────────────────── -->
    <div v-else-if="step === 'error'" class="result-state">
      <div class="result-icon result-icon--error">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="var(--danger)" stroke-width="2.5" stroke-linecap="round">
          <path d="M18 6L6 18M6 6l12 12"/>
        </svg>
      </div>

      <div class="result-text">
        <p class="result-title">No se pudo procesar</p>
        <p class="result-sub error-msg">{{ errorMsg }}</p>
      </div>

      <button class="btn-action-primary" @click="startScanner">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
          <path d="M23 4v6h-6M1 20v-6h6"/><path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"/>
        </svg>
        Intentar de nuevo
      </button>
    </div>

    <!-- ── Renew / Claim Modal ───────────────────────────────── -->
    <Teleport to="body">
      <Transition name="modal">
        <div v-if="showRenewModal" class="modal-backdrop" @click.self="showRenewModal = false">
          <div class="modal-card">
            <div class="modal-header">
              <p class="modal-title">
                {{ passResult?.pass.data.type === 'bundle' ? 'Recargar paquete' : 'Entregar premio' }}
              </p>
              <p class="modal-sub">
                {{ passResult?.pass.data.type === 'bundle'
                  ? `¿Recargar el paquete "${renewRewardLabel}"?`
                  : `¿Entregar el premio: ${renewRewardLabel}?` }}
              </p>
            </div>
            <p v-if="renewError" class="modal-error">{{ renewError }}</p>
            <div class="modal-actions">
              <button class="modal-btn-cancel" :disabled="loading" @click="showRenewModal = false">Cancelar</button>
              <button class="modal-btn-confirm modal-btn-confirm--claim" :disabled="loading" @click="claimAndReset()">
                {{ loading ? 'Procesando…' : 'Confirmar' }}
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- ── Giftcard Modal ───────────────────────────────────── -->
    <Teleport to="body">
      <Transition name="modal">
        <div
          v-if="showGiftcardModal && giftcard"
          class="modal-backdrop"
          @click.self="closeGiftcardModal"
          @keydown.esc="closeGiftcardModal"
        >
          <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="giftcard-modal-title">
            <div class="modal-header">
              <p id="giftcard-modal-title" class="modal-title">
                {{ giftcardAction === 'add_giftcard' ? 'Recargar saldo' : 'Canjear saldo' }}
              </p>
              <p class="modal-sub">{{ passResult?.pass.customerName }}</p>
            </div>
            <GiftcardAmountPicker
              v-model="giftcardAmount"
              :action="giftcardAction"
              :currency="giftcard.rules.currency"
              :balance="giftcard.data.currentBalance"
              :rules="giftcard.rules"
              :expires-at="giftcard.data.expiresAt"
              :validity-days="giftcard.rules.expiresInDays"
              @submit="submitGiftcard"
            />
            <p v-if="giftcardModalError" class="modal-error" role="alert">{{ giftcardModalError }}</p>
            <div class="modal-actions">
              <button class="modal-btn-cancel" :disabled="loading" @click="closeGiftcardModal">Cancelar</button>
              <button
                class="modal-btn-confirm"
                :disabled="loading || !giftcardCanSubmit"
                v-write @click="submitGiftcard"
              >
                {{ loading ? 'Procesando…' : giftcardAction === 'add_giftcard' ? 'Recargar' : 'Canjear' }}
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- ── Cashback Modal ───────────────────────────────────── -->
    <Teleport to="body">
      <Transition name="modal">
        <div v-if="showCashbackModal" class="modal-backdrop" @click.self="showCashbackModal = false">
          <div class="modal-card">
            <div class="modal-header">
              <p class="modal-title">{{ cashbackAction === 'add_cashback' ? 'Agregar cashback' : 'Canjear cashback' }}</p>
              <p v-if="cashbackAction === 'subtract_cashback'" class="modal-sub">
                Máx. {{ (passResult?.wallet.rules as CashbackRules)?.currency }} {{ (passResult?.pass.data as any)?.balance?.toFixed(2) }}
              </p>
            </div>

            <template v-if="cashbackAction === 'add_cashback'">
              <div class="modal-field">
                <label class="field-label">Monto de compra <span class="required">*</span></label>
                <input v-model="cashbackForm.purchaseAmount" type="number" min="0" step="0.01" placeholder="0.00" class="field-input" />
              </div>
              <div class="modal-field">
                <label class="field-label">
                  % Cashback
                  <span class="field-label-hint">(vacío = {{ (passResult?.wallet.rules as CashbackRules)?.cashbackPercent }}% configurado)</span>
                </label>
                <input
                  v-model="cashbackForm.cashbackPercent" type="number" min="1" max="100"
                  :placeholder="`${(passResult?.wallet.rules as CashbackRules)?.cashbackPercent ?? ''}`"
                  class="field-input"
                />
              </div>
              <div v-if="cashbackPreview() !== null" class="cashback-preview">
                <p class="cashback-preview-label">Cashback a agregar</p>
                <p class="cashback-preview-amount">
                  {{ (passResult?.wallet.rules as CashbackRules)?.currency }} {{ cashbackPreview()!.toFixed(2) }}
                </p>
              </div>
            </template>

            <template v-else>
              <div class="modal-field">
                <label class="field-label">Monto a canjear <span class="required">*</span></label>
                <input
                  v-model="cashbackForm.amount" type="number" min="0" step="0.01"
                  :max="(passResult?.pass.data as any)?.balance"
                  placeholder="0.00"
                  class="field-input"
                />
              </div>
            </template>

            <div class="modal-field">
              <label class="field-label">Descripción <span class="field-label-hint">(opcional)</span></label>
              <input
                v-model="cashbackForm.description" type="text"
                :placeholder="cashbackAction === 'add_cashback' ? 'Ej. Compra en tienda' : 'Ej. Canje en caja'"
                class="field-input"
              />
            </div>

            <p v-if="cashbackModalError" class="modal-error">{{ cashbackModalError }}</p>

            <div class="modal-actions">
              <button class="modal-btn-cancel" @click="showCashbackModal = false">Cancelar</button>
              <button class="modal-btn-confirm" :disabled="loading" v-write @click="submitCashback">
                {{ loading ? 'Procesando…' : 'Confirmar' }}
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.scan-page {
  max-width: 420px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

/* ── Scanning ──────────────────────────────────────────────── */
.scan-state { display: flex; flex-direction: column; gap: 16px; }

.scan-header { text-align: center; display: flex; flex-direction: column; gap: 4px; }
.scan-title { margin: 0; font-size: 20px; font-weight: 800; letter-spacing: -0.02em; color: var(--text-ink); }

/* Controles sobre la cámara */
.vf-tools { position: absolute; right: 14px; bottom: 14px; display: flex; gap: 8px; }
.vf-tool { width: 42px; height: 42px; display: grid; place-items: center; border-radius: 50%; border: 1px solid rgba(255, 255, 255, 0.35); background: rgba(0, 0, 0, 0.35); color: #fff; cursor: pointer; backdrop-filter: blur(6px); transition: background 0.15s, transform 0.15s; }
.vf-tool:active { transform: scale(0.94); }
.vf-tool--on { background: var(--amber); border-color: var(--amber); color: var(--primary); }

/* Sin cámara */
.camera-error { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 28px 20px; border-radius: 20px; text-align: center; background: var(--bg-surface); border: 1px dashed var(--border); color: var(--text-muted); }
.camera-error-title { margin: 4px 0 0; font-size: 15px; font-weight: 800; color: var(--text-ink); }
.camera-error-text { margin: 0 0 6px; font-size: 13px; line-height: 1.5; }

/* Captura manual */
.manual-toggle { align-self: center; padding: 6px 10px; border: none; background: none; font: inherit; font-size: 13px; font-weight: 600; color: var(--primary-text); cursor: pointer; text-decoration: underline; text-underline-offset: 3px; }
.manual-form { display: flex; gap: 8px; }
.manual-input { flex: 1; min-width: 0; height: 44px; padding: 0 12px; border-radius: 12px; border: 1.5px solid var(--border); background: var(--bg-surface); font: inherit; font-size: 14px; color: var(--text-ink); }
.manual-input:focus { outline: none; border-color: var(--amber); box-shadow: 0 0 0 3px var(--amber-bg); }
.manual-submit { height: 44px; padding: 0 16px; border: none; border-radius: 12px; background: var(--primary); color: #fff; font: inherit; font-size: 14px; font-weight: 700; cursor: pointer; }
.manual-submit:disabled { opacity: 0.5; cursor: not-allowed; }

/* Visita de sellos */
.stamp-visit { display: flex; flex-direction: column; gap: 12px; }

.scan-hint {
  font-size: 13px;
  color: var(--text-muted);
  margin: 0;
}

.viewfinder-wrap {
  position: relative;
  border-radius: 20px;
  overflow: hidden;
  background: var(--primary);
  aspect-ratio: 1;
}

.viewfinder-video {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.vf-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}

.corner {
  position: absolute;
  width: 36px;
  height: 36px;
  border-color: var(--amber);
  border-style: solid;
  border-width: 0;
}
.corner.tl { top: 28px; left: 28px; border-top-width: 3px; border-left-width: 3px; border-radius: 4px 0 0 0; }
.corner.tr { top: 28px; right: 28px; border-top-width: 3px; border-right-width: 3px; border-radius: 0 4px 0 0; }
.corner.bl { bottom: 28px; left: 28px; border-bottom-width: 3px; border-left-width: 3px; border-radius: 0 0 0 4px; }
.corner.br { bottom: 28px; right: 28px; border-bottom-width: 3px; border-right-width: 3px; border-radius: 0 0 4px 0; }

.scan-line {
  position: absolute;
  left: 28px;
  right: 28px;
  height: 2px;
  background: linear-gradient(90deg, transparent, var(--amber), transparent);
  animation: scan-sweep 2s ease-in-out infinite;
  border-radius: 2px;
}

@keyframes scan-sweep {
  0%   { top: 28px; opacity: 0; }
  10%  { opacity: 1; }
  90%  { opacity: 1; }
  100% { top: calc(100% - 28px); opacity: 0; }
}

.scan-status {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.scan-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--amber);
  animation: pulse-dot 1.4s ease-in-out infinite;
}

@keyframes pulse-dot {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.4; transform: scale(0.7); }
}

.scan-status-text {
  font-size: 12px;
  color: var(--text-muted);
  font-weight: 500;
}

/* ── Confirm ───────────────────────────────────────────────── */
.confirm-state { display: flex; flex-direction: column; gap: 16px; }

.pass-card {
  border-radius: 18px;
  padding: 18px;
  color: #fff;
}

.pass-card-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
}

.pass-avatar {
  width: 42px;
  height: 42px;
  border-radius: 12px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.pass-avatar-img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  padding: 4px;
}

.pass-avatar-initials {
  font-size: 16px;
  font-weight: 700;
  letter-spacing: -0.5px;
  color: #fff;
}

.pass-card-meta { flex: 1; min-width: 0; }

.pass-business {
  font-size: 10px;
  font-weight: 700;
  opacity: 0.75;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  margin: 0 0 2px;
}

.pass-customer {
  font-size: 17px;
  font-weight: 700;
  margin: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pass-type-badge {
  font-size: 10px;
  font-weight: 600;
  padding: 3px 8px;
  border-radius: 999px;
  white-space: nowrap;
  flex-shrink: 0;
}

.pass-data {}

.membership-info {
  display: flex;
  align-items: center;
  gap: 14px;
}

.member-avatar {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  flex-shrink: 0;
  overflow: hidden;
  border: 2px solid rgba(255,255,255,0.4);
  background: rgba(255,255,255,0.18);
  display: flex;
  align-items: center;
  justify-content: center;
}

.member-photo {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.member-initials {
  font-size: 18px;
  font-weight: 700;
  color: #fff;
  letter-spacing: -0.5px;
}

.pass-progress-row {
  display: flex;
  align-items: baseline;
  gap: 6px;
  margin-bottom: 8px;
}

.pass-data-value {
  font-size: 26px;
  font-weight: 700;
  line-height: 1;
}

.pass-data-label {
  font-size: 13px;
  opacity: 0.8;
  font-weight: 500;
}

.pass-data-sub {
  font-size: 11px;
  opacity: 0.75;
  margin: 4px 0 0;
}

.pass-reward-hint {
  font-size: 12px;
  font-weight: 600;
  background: rgba(255,255,255,0.2);
  border-radius: 6px;
  padding: 4px 10px;
  margin-top: 8px;
  display: inline-block;
}

.progress-bar-wrap {
  height: 5px;
  background: rgba(255, 255, 255, 0.25);
  border-radius: 999px;
  overflow: hidden;
}

.progress-bar-fill {
  height: 100%;
  background: rgba(255, 255, 255, 0.9);
  border-radius: 999px;
  transition: width 0.5s ease;
}

/* Action group */
.action-group { display: flex; flex-direction: column; gap: 10px; }

/* Monto de la compra */
.purchase-field { display: flex; flex-direction: column; gap: 6px; }
.purchase-label { display: flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 600; color: var(--text-ink); }
.purchase-tag { padding: 1px 8px; border-radius: 999px; background: var(--bg-subtle); font-size: 11px; font-weight: 600; color: var(--text-muted); }
.purchase-input-wrap {
  display: flex;
  align-items: center;
  height: 46px;
  border: 1.5px solid var(--border);
  border-radius: 10px;
  background: var(--bg-surface);
  overflow: hidden;
}
.purchase-input-wrap:focus-within { border-color: var(--primary-mid); }
.purchase-currency { padding: 0 12px; font-size: 13px; font-weight: 700; color: var(--text-muted); border-right: 1.5px solid var(--border); height: 100%; display: grid; place-items: center; background: var(--bg-page); }
.purchase-input { flex: 1; min-width: 0; height: 100%; padding: 0 12px; border: none; outline: none; background: transparent; font: inherit; font-size: 18px; font-weight: 700; color: var(--text-ink); }
.stepper-value { display: grid; place-items: center; }

.points-row {
  display: flex;
  gap: 10px;
  align-items: stretch;
}

/* Stepper (for points) */
.stepper-wrap {
  display: flex;
  align-items: stretch;
  border: 1.5px solid var(--border);
  border-radius: 10px;
  overflow: hidden;
  background: var(--bg-surface);
  flex-shrink: 0;
}

.stepper-btn {
  width: 36px;
  background: var(--bg-page);
  border: none;
  font-size: 17px;
  color: var(--text-medium);
  cursor: pointer;
  font-family: inherit;
  transition: background 0.12s;
}
.stepper-btn:hover:not(:disabled) { background: var(--bg-subtle); }
.stepper-btn:disabled { opacity: 0.3; cursor: default; }

.stepper-input {
  width: 52px;
  border: none;
  border-left: 1.5px solid var(--border);
  border-right: 1.5px solid var(--border);
  background: var(--bg-surface);
  text-align: center;
  font-size: 14px;
  font-weight: 700;
  color: var(--text-ink);
  font-family: inherit;
  outline: none;
}

.btn-action-primary {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  padding: 14px 20px;
  border-radius: 12px;
  background: var(--primary);
  color: #fff;
  font-size: 14px;
  font-weight: 700;
  font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
  border: none;
  cursor: pointer;
  transition: background 0.15s, opacity 0.15s;
}
.btn-action-primary:hover:not(:disabled):not(.btn-disabled) { background: var(--primary-mid); }
.btn-action-primary:disabled,
.btn-action-primary.btn-disabled { opacity: 0.45; cursor: not-allowed; }

.btn-action-secondary {
  width: 100%;
  padding: 13px 20px;
  border-radius: 12px;
  background: var(--bg-surface);
  color: var(--text-medium);
  font-size: 14px;
  font-weight: 600;
  font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
  border: 1.5px solid var(--border);
  cursor: pointer;
  transition: background 0.12s;
}
.btn-action-secondary:hover:not(:disabled) { background: var(--bg-page); }
.btn-action-secondary:disabled { opacity: 0.4; cursor: not-allowed; }

.btn-cancel {
  width: 100%;
  padding: 10px;
  font-size: 13px;
  color: var(--text-faint);
  background: none;
  border: none;
  cursor: pointer;
  font-family: inherit;
  transition: color 0.15s;
  text-align: center;
}
.btn-cancel:hover { color: var(--text-muted); }

/* Cashback tx history */
.tx-history {
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: 12px;
  overflow: hidden;
}

.tx-title {
  font-size: 10px;
  font-weight: 700;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.06em;
  padding: 10px 14px;
  border-bottom: 1px solid var(--border);
  margin: 0;
}

.tx-empty {
  padding: 16px 14px;
  font-size: 12px;
  color: var(--text-faint);
  text-align: center;
}

.tx-list {
  max-height: 180px;
  overflow-y: auto;
}

.tx-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: 9px 14px;
  border-bottom: 1px solid var(--border);
  gap: 12px;
}
.tx-row:last-child { border-bottom: none; }

.tx-detail { font-size: 12px; color: var(--text-medium); margin: 0 0 2px; }
.tx-date { font-size: 10px; color: var(--text-faint); margin: 0; }

.tx-amount {
  font-size: 12px;
  font-weight: 700;
  white-space: nowrap;
  margin: 0;
}
.tx-amount--pos { color: var(--primary-mid); }
.tx-amount--neg { color: var(--danger); }

/* ── Success / Error ───────────────────────────────────────── */
.result-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  text-align: center;
}

.result-icon {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}
.result-icon--success { background: var(--primary-light); animation: result-pop 0.45s cubic-bezier(0.2, 1.4, 0.4, 1); }
@keyframes result-pop { from { transform: scale(0.4); opacity: 0; } to { transform: scale(1); opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .result-icon--success, .scan-line, .scan-dot { animation: none; } }
.result-icon--error   { background: var(--danger-bg); }

.result-text { display: flex; flex-direction: column; gap: 4px; }

/* Caducidad */
.expiry-alert,
.expiry-renewed {
  display: flex;
  gap: 10px;
  align-items: flex-start;
  width: 100%;
  padding: 12px 14px;
  border-radius: 12px;
  text-align: left;
}
.expiry-alert   { background: var(--amber-bg); color: var(--amber); border: 1px solid color-mix(in srgb, var(--amber) 30%, transparent); margin-bottom: 12px; }
.expiry-renewed { background: var(--success-bg); color: var(--success); border: 1px solid color-mix(in srgb, var(--success) 30%, transparent); }
.expiry-alert svg, .expiry-renewed svg { flex-shrink: 0; margin-top: 1px; }
.expiry-alert-title, .expiry-renewed-title { font-size: 13px; font-weight: 700; margin: 0; }
.expiry-alert-text,  .expiry-renewed-text  { font-size: 12px; margin: 2px 0 0; color: var(--text-medium); line-height: 1.45; }

.result-title {
  font-size: 17px;
  font-weight: 700;
  color: var(--text-ink);
  margin: 0;
}

.result-sub {
  font-size: 13px;
  color: var(--text-muted);
  margin: 0;
}

.error-msg { color: var(--danger); }

.result-state-card {
  width: 100%;
  border-radius: 14px;
  padding: 14px 18px;
  color: #fff;
}

.result-business {
  font-size: 10px;
  font-weight: 700;
  opacity: 0.7;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  margin: 0 0 4px;
}

.result-state-val {
  font-size: 15px;
  font-weight: 600;
  margin: 0;
}

/* ── Modals ────────────────────────────────────────────────── */
.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 9100;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  padding: 16px;
  background: var(--overlay);
  backdrop-filter: blur(2px);
}

@media (min-width: 480px) {
  .modal-backdrop { align-items: center; }
}

.modal-card {
  width: 100%;
  max-width: 400px;
  background: var(--bg-surface);
  border-radius: 20px;
  padding: 24px;
  box-shadow: 0 20px 60px rgba(15, 27, 20, 0.2);
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.modal-header { display: flex; flex-direction: column; gap: 3px; }

.modal-title {
  font-size: 15px;
  font-weight: 700;
  color: var(--text-ink);
  margin: 0;
}

.modal-sub {
  font-size: 12px;
  color: var(--text-muted);
  margin: 0;
}

.modal-field { display: flex; flex-direction: column; gap: 6px; }

.field-label {
  font-size: 11px;
  font-weight: 700;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.field-label-hint {
  font-weight: 400;
  text-transform: none;
  letter-spacing: 0;
  color: var(--text-faint);
}

.required { color: var(--danger); }

.field-input {
  width: 100%;
  padding: 11px 13px;
  border-radius: 9px;
  border: 1.5px solid var(--border);
  background: var(--bg-surface);
  font-size: 13px;
  font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
  color: var(--text-ink);
  outline: none;
  transition: border-color 0.2s, box-shadow 0.2s;
  box-sizing: border-box;
}
.field-input::placeholder { color: var(--text-faint); }
.field-input:focus {
  border-color: var(--amber);
  box-shadow: 0 0 0 3px var(--amber-bg);
}

.cashback-preview {
  background: var(--bg-page);
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 12px 16px;
  text-align: center;
}
.cashback-preview-label { font-size: 11px; color: var(--text-muted); margin: 0 0 4px; }
.cashback-preview-amount { font-size: 20px; font-weight: 700; color: var(--text-ink); margin: 0; }

.modal-error { font-size: 11px; color: var(--danger); margin: 0; }

.modal-actions { display: flex; gap: 10px; }

.modal-btn-cancel {
  flex: 1;
  padding: 11px;
  border-radius: 10px;
  border: 1.5px solid var(--border);
  background: var(--bg-surface);
  font-size: 13px;
  font-weight: 600;
  color: var(--text-medium);
  cursor: pointer;
  font-family: inherit;
  transition: background 0.12s;
}
.modal-btn-cancel:hover { background: var(--bg-page); }

.modal-btn-confirm {
  flex: 1;
  padding: 11px;
  border-radius: 10px;
  border: none;
  background: var(--primary);
  font-size: 13px;
  font-weight: 700;
  color: #fff;
  cursor: pointer;
  font-family: inherit;
  transition: background 0.15s, opacity 0.15s;
}
.modal-btn-confirm:hover:not(:disabled) { background: var(--primary-mid); }
.modal-btn-confirm:disabled { opacity: 0.5; cursor: not-allowed; }

.modal-enter-active, .modal-leave-active { transition: opacity 0.2s ease; }
.modal-enter-from, .modal-leave-to { opacity: 0; }
.modal-enter-active .modal-card,
.modal-leave-active .modal-card { transition: transform 0.2s ease; }
.modal-enter-from .modal-card,
.modal-leave-to .modal-card { transform: translateY(16px) scale(0.98); }

.modal-btn-confirm--claim { background: #d97706; }
.modal-btn-confirm--claim:hover:not(:disabled) { background: #b45309; }

/* ── Completed state (premio listo / paquete agotado) ──── */
.completed-state { display: flex; flex-direction: column; gap: 10px; }

.completed-banner {
  background: linear-gradient(135deg, rgba(245,158,11,0.12), rgba(251,191,36,0.12));
  border: 1.5px solid rgba(245,158,11,0.3);
  border-radius: 12px;
  padding: 14px 16px;
  text-align: center;
}

.completed-title {
  font-size: 16px;
  font-weight: 700;
  color: var(--text-ink);
  margin: 0 0 4px;
}

.completed-reward {
  font-size: 13px;
  color: var(--text-medium);
  margin: 0;
}

.btn-action-claim {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  padding: 14px 20px;
  border-radius: 12px;
  background: #d97706;
  color: #fff;
  font-size: 14px;
  font-weight: 700;
  font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
  border: none;
  cursor: pointer;
  transition: background 0.15s, opacity 0.15s;
}
.btn-action-claim:hover:not(:disabled) { background: #b45309; }
.btn-action-claim:disabled { opacity: 0.5; cursor: not-allowed; }
</style>
