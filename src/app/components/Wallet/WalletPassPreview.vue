<script setup lang="ts">
import { computed } from 'vue'
import WalletQR from '@/app/components/Wallet/WalletQR.vue'
import { getStampIcon } from '@/app/config/stampIcons'
import type { WalletRules } from '@/domain/wallet/entities/WalletRules'
import {
  buildPassPreview, resolvePreviewColors, stampGridColumns,
} from '@/application/wallet/utils/passPreview'
import type { HexColor } from '@/application/wallet/utils/colorContrast'

/**
 * Estimado de cómo se verá el pase en Apple Wallet: mismo acomodo de campos, franja con
 * degradado fondo→acento (o sólida), sellos y QR. Usa los colores efectivos (incluye el oscurecido
 * automático del fondo cuando el texto es blanco).
 */
const props = withDefaults(defineProps<{
  rules: WalletRules
  businessName: string
  logoUrl?: string | null
  background: HexColor
  accent: HexColor
  /** `null` = automático. */
  textColor?: HexColor | null
  labelColor?: HexColor | null
  altText?: string | null
  compact?: boolean
  /** Términos del reverso (los del negocio o los estándar); sin valor no se muestran. */
  terms?: string | null
}>(), {
  logoUrl: null,
  textColor: null,
  labelColor: null,
  altText: null,
  compact: false,
  terms: null,
})

/** Contenido de ejemplo del QR (no es un pase real). */
const SAMPLE_QR_CONTENT = 'https://tribowallet.me'
const QR_SIZE_PX = { regular: 112, compact: 84 } as const

const model = computed(() => buildPassPreview(props.rules))
const colors = computed(() => resolvePreviewColors({
  background: props.background,
  accent: props.accent,
  text: props.textColor,
  label: props.labelColor,
  solidStrip: model.value.solidStrip,
}))
const qrSize = computed(() => (props.compact ? QR_SIZE_PX.compact : QR_SIZE_PX.regular))

const stampIcon = computed(() => getStampIcon(model.value.stamps?.iconId))
const stampColumns = computed(() => stampGridColumns(model.value.stamps?.total ?? 0))
const isCustomStampIcon = computed(() => model.value.stamps?.iconId === 'custom' && !!model.value.stamps.customSvg)

const cardStyle = computed(() => ({
  '--pp-bg': colors.value.background,
  '--pp-text': colors.value.text,
  '--pp-label': colors.value.label,
  '--pp-stamp-icon': colors.value.stampIcon,
  '--pp-stamp-cols': String(stampColumns.value),
}))
</script>

<template>
  <div class="pp-wrap" :class="{ 'pp-wrap--compact': compact }">
    <figure class="pp" :class="{ 'pp--compact': compact }" :style="cardStyle" aria-label="Vista previa del pase">
      <!-- Header: logo + campo de encabezado -->
      <div class="pp-header">
        <img v-if="logoUrl" :src="logoUrl" class="pp-logo" alt="" />
        <span v-else class="pp-logo-placeholder">{{ businessName || 'Tu logo' }}</span>
        <div v-if="model.header" class="pp-field pp-field--end">
          <span class="pp-label">{{ model.header.label }}</span>
          <span class="pp-value pp-value--header">{{ model.header.value }}</span>
        </div>
      </div>

      <!-- Franja -->
      <div v-if="model.hasStrip" class="pp-strip" :style="{ background: colors.stripGradient }">
        <div v-if="model.stamps" class="pp-stamps">
          <span
            v-for="i in model.stamps.total"
            :key="i"
            class="pp-stamp"
            :class="i <= model.stamps.filled ? 'pp-stamp--on' : 'pp-stamp--off'"
          >
            <span v-if="isCustomStampIcon" class="pp-stamp-icon" v-html="model.stamps.customSvg" />
            <svg v-else viewBox="0 0 24 24" class="pp-stamp-icon" v-html="stampIcon.svg" />
          </span>
        </div>
        <div v-else-if="model.primary" class="pp-field">
          <span class="pp-label">{{ model.primary.label }}</span>
          <span class="pp-value pp-value--primary">{{ model.primary.value }}</span>
        </div>
      </div>
      <div v-else-if="model.primary" class="pp-primary-plain pp-field">
        <span class="pp-label">{{ model.primary.label }}</span>
        <span class="pp-value pp-value--primary">{{ model.primary.value }}</span>
      </div>

      <!-- Campos secundarios -->
      <div class="pp-secondary">
        <div v-for="field in model.secondary" :key="field.label" class="pp-field">
          <span class="pp-label">{{ field.label }}</span>
          <span class="pp-value">{{ field.value }}</span>
        </div>
      </div>

      <!-- Código -->
      <div class="pp-barcode">
        <div class="pp-qr">
          <WalletQR :url="SAMPLE_QR_CONTENT" :size="qrSize" />
          <span v-if="altText" class="pp-alt">{{ altText }}</span>
        </div>
      </div>

      <figcaption v-if="colors.backgroundDarkened" class="pp-note">
        El fondo se oscurece un poco en Apple Wallet para que el texto blanco se lea.
      </figcaption>
    </figure>

    <!-- Reverso: como en Apple/Google Wallet y la página del cliente -->
    <details v-if="terms?.trim()" class="pp-terms">
      <summary class="pp-terms-summary">
        <span>Términos y condiciones</span>
        <svg class="pp-terms-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
      </summary>
      <p class="pp-terms-text">{{ terms }}</p>
    </details>
  </div>
</template>

<style scoped>
.pp-wrap { width: 100%; max-width: 320px; display: flex; flex-direction: column; gap: 10px; }
.pp-wrap--compact { max-width: 240px; }
.pp-terms {
  border-radius: 12px;
  border: 1px solid var(--border);
  background: var(--bg-surface);
  padding: 10px 12px;
}
.pp-terms-summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  cursor: pointer;
  list-style: none;
  font-size: 10.5px;
  font-weight: 700;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.06em;
}
.pp-terms-summary::-webkit-details-marker { display: none; }
.pp-terms-chevron { width: 14px; height: 14px; transition: transform 0.2s; }
.pp-terms[open] .pp-terms-chevron { transform: rotate(180deg); }
.pp-terms-text {
  margin: 8px 0 0;
  max-height: 220px;
  overflow-y: auto;
  font-size: 11.5px;
  line-height: 1.55;
  color: var(--text-medium);
  white-space: pre-line;
}
.pp {
  margin: 0;
  width: 100%;
  max-width: 320px;
  border-radius: 14px;
  overflow: hidden;
  background: var(--pp-bg);
  color: var(--pp-text);
  box-shadow: 0 10px 30px rgba(15, 27, 20, 0.18);
  font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, sans-serif;
  display: flex;
  flex-direction: column;
}
.pp-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 14px;
  min-height: 52px;
}
.pp-logo { max-height: 34px; max-width: 120px; object-fit: contain; }
.pp-logo-placeholder {
  font-size: 13px;
  font-weight: 600;
  opacity: 0.85;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.pp-field { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.pp-field--end { text-align: right; align-items: flex-end; }
.pp-label {
  color: var(--pp-label);
  font-size: 9.5px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}
.pp-value {
  font-size: 13px;
  line-height: 1.25;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.pp-value--header  { font-size: 16px; font-variant-numeric: tabular-nums; }
.pp-value--primary { font-size: 26px; font-weight: 300; }

.pp-strip {
  min-height: 96px;
  padding: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.pp-strip .pp-field { width: 100%; }
.pp-primary-plain { padding: 6px 14px 10px; }

.pp-stamps {
  display: grid;
  grid-template-columns: repeat(var(--pp-stamp-cols), 1fr);
  gap: 8px;
  width: 100%;
  max-width: 260px;
}
.pp-stamp {
  aspect-ratio: 1;
  border-radius: 50%;
  display: grid;
  place-items: center;
}
.pp-stamp--on  { background: #fff; color: var(--pp-stamp-icon); box-shadow: 0 2px 6px rgba(0, 0, 0, 0.18); }
.pp-stamp--off { background: rgba(255, 255, 255, 0.16); border: 1.5px solid rgba(255, 255, 255, 0.55); color: rgba(255, 255, 255, 0.45); }
.pp-stamp-icon { width: 46%; height: 46%; display: grid; place-items: center; }
.pp-stamp-icon :deep(svg) { width: 100%; height: 100%; }

.pp-secondary {
  display: flex;
  gap: 18px;
  padding: 12px 14px 4px;
}
.pp-secondary .pp-field { flex: 1; }

.pp-barcode { display: flex; justify-content: center; padding: 18px 14px 16px; margin-top: auto; }
.pp-qr {
  background: #fff;
  border-radius: 8px;
  padding: 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}
.pp-alt { font-size: 10px; color: #1a1a1a; }

.pp-note {
  font-size: 10.5px;
  line-height: 1.4;
  padding: 8px 14px 10px;
  background: rgba(0, 0, 0, 0.18);
  color: rgba(255, 255, 255, 0.9);
}

.pp--compact { max-width: 240px; }
.pp--compact .pp-header { min-height: 42px; padding: 10px 12px; }
.pp--compact .pp-strip { min-height: 76px; padding: 10px 12px; }
.pp--compact .pp-value--primary { font-size: 20px; }
.pp--compact .pp-secondary { padding: 10px 12px 2px; gap: 12px; }
.pp--compact .pp-barcode { padding: 12px; }
</style>
