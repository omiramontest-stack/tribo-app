<script setup lang="ts">
import { computed, ref } from 'vue'
import type { WalletThemeOverrides } from '@/domain/wallet/entities/WalletTheme'
import { resolveTheme } from '@/application/wallet/utils/themeResolver'
import { advancedDesignFeatures, withoutAdvancedDesign } from '@/application/wallet/utils/walletDesign'

interface WalletBase {
  primaryColor: string
  accentColor: string
  logoUrl: string | null
  businessName: string
}

/**
 * Editor del diseño simplificado (ver `application/wallet/utils/walletDesign.ts`).
 *  - mode `wallet`: texto alterno del QR y datos de contacto. Los colores y el logo
 *    se editan en Branding (campos propios de la wallet).
 *  - mode `tier`:   solo Fondo y Acento del nivel.
 */
const props = withDefaults(defineProps<{
  base: WalletBase
  mode?: 'wallet' | 'tier'
  showPreview?: boolean
}>(), {
  mode: 'wallet',
  showPreview: false,
})

/** v-model:theme — cada cambio emite un objeto nuevo (sin mutar el del padre). */
const theme = defineModel<WalletThemeOverrides>('theme', { required: true })

const resolved = computed(() => resolveTheme(theme.value, props.base))

const previewStyle = computed(() => ({
  background: resolved.value.background,
  color: resolved.value.foreground,
}))

// ── Section collapse state ─────────────────────────────────────────────────
const openSections = ref<Set<string>>(new Set(props.mode === 'tier' ? ['colors'] : ['back']))
function toggleSection(key: string) {
  const s = openSections.value
  if (s.has(key)) s.delete(key)
  else s.add(key)
}

// ── Mutations ──────────────────────────────────────────────────────────────
type EditableColor = 'background' | 'accent'

function setColor(key: EditableColor, value: string) {
  theme.value = { ...theme.value, colors: { ...theme.value.colors, [key]: value } }
}

function clearColor(key: EditableColor) {
  const colors = { ...theme.value.colors }
  delete colors[key]
  theme.value = { ...theme.value, colors }
}

function setAltText(value: string) {
  // Conserva el formato existente (wallets antiguas pueden no ser QR).
  theme.value = { ...theme.value, barcode: { ...theme.value.barcode, altText: value || null } }
}

// ── Opciones avanzadas heredadas: se conservan; quitarlas es decisión del usuario ──
const advancedFeatures = computed(() => advancedDesignFeatures(theme.value))

function useSimpleDesign() {
  theme.value = withoutAdvancedDesign(theme.value)
}

type BackField = 'website' | 'phone' | 'address' | 'instagram'

function setBack(key: BackField, value: string) {
  theme.value = { ...theme.value, back: { ...theme.value.back, [key]: value || null } }
}
</script>

<template>
  <!-- ── Live preview (opt-in) ─────────────────────────────────────────────── -->
  <div v-if="showPreview" class="te-preview-wrap">
    <div class="te-preview-card" :style="previewStyle">
      <div class="te-preview-header">
        <img v-if="resolved.assets.logoUrl" :src="resolved.assets.logoUrl" alt="Logo" class="te-preview-logo" />
        <span class="te-preview-name">{{ base.businessName }}</span>
        <span class="te-preview-badge" :style="{ color: resolved.accent }">Nivel 1</span>
      </div>
      <div class="te-preview-barcode">
        <div class="te-barcode-qr">
          <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
            <rect x="2"  y="2"  width="15" height="15" rx="2" fill="currentColor" opacity="0.9"/>
            <rect x="5"  y="5"  width="9"  height="9"  rx="1" :fill="resolved.background"/>
            <rect x="23" y="2"  width="15" height="15" rx="2" fill="currentColor" opacity="0.9"/>
            <rect x="26" y="5"  width="9"  height="9"  rx="1" :fill="resolved.background"/>
            <rect x="2"  y="23" width="15" height="15" rx="2" fill="currentColor" opacity="0.9"/>
            <rect x="5"  y="26" width="9"  height="9"  rx="1" :fill="resolved.background"/>
            <rect x="23" y="23" width="4"  height="4"  fill="currentColor" opacity="0.9"/>
            <rect x="29" y="23" width="4"  height="4"  fill="currentColor" opacity="0.9"/>
            <rect x="23" y="29" width="4"  height="4"  fill="currentColor" opacity="0.9"/>
            <rect x="29" y="29" width="4"  height="4"  fill="currentColor" opacity="0.9"/>
          </svg>
        </div>
        <span class="te-barcode-label">QR</span>
      </div>
    </div>
    <p class="te-preview-note">Vista previa en tiempo real · La tarjeta real varia por dispositivo</p>
  </div>

  <!-- ── Opciones avanzadas heredadas (se conservan) ───────────────────────── -->
  <div v-if="advancedFeatures.length" class="te-legacy" role="note">
    <p class="te-legacy-text">
      {{ mode === 'tier' ? 'Este nivel' : 'Esta wallet' }} tiene opciones de diseño avanzadas
      ({{ advancedFeatures.join(', ') }}). Se conservan tal cual al guardar.
    </p>
    <button type="button" class="te-legacy-btn" @click="useSimpleDesign">Usar diseño simple</button>
  </div>

  <!-- ── Colores (solo niveles: la wallet los edita en Branding) ─────────────── -->
  <div v-if="mode === 'tier'" class="te-section te-section--last">
    <button class="te-section-toggle" type="button" @click="toggleSection('colors')">
      <span class="te-section-title">Colores del nivel</span>
      <svg class="te-chevron" :class="{ 'te-chevron--open': openSections.has('colors') }" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
        <path d="M6 9l6 6 6-6"/>
      </svg>
    </button>
    <Transition name="te-collapse">
      <div v-if="openSections.has('colors')" class="te-section-body">
        <div class="te-color-grid">
          <div class="field">
            <label class="field-label">Fondo</label>
            <div class="color-row">
              <input type="color" class="color-swatch" :value="resolved.background" @input="setColor('background', ($event.target as HTMLInputElement).value)" />
              <span class="color-hex">{{ resolved.background }}</span>
              <button v-if="theme.colors?.background" type="button" class="color-reset" title="Usar el de la wallet" @click="clearColor('background')">↩</button>
              <span v-else class="color-default-tag">wallet</span>
            </div>
          </div>
          <div class="field">
            <label class="field-label">Acento</label>
            <div class="color-row">
              <input type="color" class="color-swatch" :value="resolved.accent" @input="setColor('accent', ($event.target as HTMLInputElement).value)" />
              <span class="color-hex">{{ resolved.accent }}</span>
              <button v-if="theme.colors?.accent" type="button" class="color-reset" title="Usar el de la wallet" @click="clearColor('accent')">↩</button>
              <span v-else class="color-default-tag">wallet</span>
            </div>
          </div>
        </div>
        <p class="field-hint">El color del texto se ajusta solo para que siempre sea legible.</p>
      </div>
    </Transition>
  </div>

  <template v-if="mode === 'wallet'">
    <!-- ── Codigo QR ───────────────────────────────────────────────────────── -->
    <div class="te-section">
      <button class="te-section-toggle" type="button" @click="toggleSection('barcode')">
        <div class="te-section-title-row">
          <span class="te-section-title">Codigo QR</span>
          <span class="te-badge">Opcional</span>
        </div>
        <svg class="te-chevron" :class="{ 'te-chevron--open': openSections.has('barcode') }" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
          <path d="M6 9l6 6 6-6"/>
        </svg>
      </button>
      <Transition name="te-collapse">
        <div v-if="openSections.has('barcode')" class="te-section-body">
          <div class="field">
            <label class="field-label">Texto debajo del QR <span class="field-label-hint">(opcional)</span></label>
            <input type="text" class="field-input" placeholder="Ej. ID del pase" :value="theme.barcode?.altText ?? ''" @input="setAltText(($event.target as HTMLInputElement).value)" />
            <p class="field-hint">Vacio = valor por defecto.</p>
          </div>
        </div>
      </Transition>
    </div>

    <!-- ── Datos de contacto (reverso) ─────────────────────────────────────── -->
    <div class="te-section te-section--last">
      <button class="te-section-toggle" type="button" @click="toggleSection('back')">
        <div class="te-section-title-row">
          <span class="te-section-title">Datos de contacto</span>
          <span class="te-badge">Opcional</span>
        </div>
        <svg class="te-chevron" :class="{ 'te-chevron--open': openSections.has('back') }" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
          <path d="M6 9l6 6 6-6"/>
        </svg>
      </button>
      <Transition name="te-collapse">
        <div v-if="openSections.has('back')" class="te-section-body">
          <p class="field-hint">Se muestran en el reverso del pase en Apple Wallet y Google Wallet.</p>
          <div class="te-back-grid">
            <div class="field">
              <label class="field-label">Sitio web</label>
              <input type="url" class="field-input" placeholder="https://tunegocio.com" :value="theme.back?.website ?? ''" @input="setBack('website', ($event.target as HTMLInputElement).value)" />
            </div>
            <div class="field">
              <label class="field-label">Telefono</label>
              <input type="tel" class="field-input" placeholder="+52 81 1234 5678" :value="theme.back?.phone ?? ''" @input="setBack('phone', ($event.target as HTMLInputElement).value)" />
            </div>
            <div class="field">
              <label class="field-label">Direccion</label>
              <input type="text" class="field-input" placeholder="Av. Principal 123, Ciudad" :value="theme.back?.address ?? ''" @input="setBack('address', ($event.target as HTMLInputElement).value)" />
            </div>
            <div class="field">
              <label class="field-label">Instagram</label>
              <div class="input-prefix-wrap">
                <span class="input-prefix">@</span>
                <input type="text" class="field-input has-prefix" placeholder="tunegocio" :value="theme.back?.instagram ?? ''" @input="setBack('instagram', ($event.target as HTMLInputElement).value)" />
              </div>
            </div>
          </div>
        </div>
      </Transition>
    </div>
  </template>
</template>

<style scoped>
/* ── Aviso de opciones avanzadas heredadas ───────────────────────────────── */
.te-legacy {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  padding: 10px 12px;
  margin-bottom: 12px;
  border-radius: 10px;
  background: var(--info-bg);
  color: var(--info);
}
.te-legacy-text { flex: 1; min-width: 200px; margin: 0; font-size: 12.5px; line-height: 1.5; }
.te-legacy-btn {
  flex-shrink: 0;
  padding: 6px 12px;
  border-radius: 8px;
  border: 1px solid currentColor;
  background: transparent;
  color: inherit;
  font-size: 12px;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
}

/* ── Preview ─────────────────────────────────────────────────────────────── */
.te-preview-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.te-preview-card {
  width: 100%;
  max-width: 320px;
  border-radius: 16px;
  padding: 16px 18px 14px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.18);
  transition: background 0.2s, color 0.2s;
  min-height: 130px;
}

.te-preview-header {
  display: flex;
  align-items: center;
  gap: 8px;
}

.te-preview-logo {
  width: 28px;
  height: 28px;
  border-radius: 6px;
  object-fit: contain;
  background: rgba(255, 255, 255, 0.15);
  flex-shrink: 0;
}

.te-preview-name {
  flex: 1;
  font-size: 13px;
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  opacity: 0.95;
}

.te-preview-badge {
  font-size: 10px;
  font-weight: 700;
  padding: 2px 7px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.15);
  white-space: nowrap;
  flex-shrink: 0;
}

.te-preview-barcode {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  opacity: 0.9;
}

.te-barcode-qr,
.te-barcode-linear {
  display: flex;
  align-items: center;
  justify-content: center;
}

.te-barcode-label {
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.08em;
  opacity: 0.6;
}

.te-preview-note {
  font-size: 10.5px;
  color: var(--text-faint);
  margin: 0;
  text-align: center;
}

/* ── Section accordion ───────────────────────────────────────────────────── */
.te-section {
  border-bottom: 1px solid var(--border);
}

.te-section--last {
  border-bottom: none;
}

.te-section-toggle {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  background: none;
  border: none;
  cursor: pointer;
  font-family: inherit;
  padding: 13px 0;
  text-align: left;
  transition: opacity 0.12s;
}
.te-section-toggle:hover { opacity: 0.7; }

.te-section-title-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.te-section-title {
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.07em;
  color: var(--text-faint);
}

.te-badge {
  font-size: 9.5px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  padding: 2px 7px;
  border-radius: 999px;
  background: var(--bg-page, var(--bg-field));
  border: 1px solid var(--border);
  color: var(--text-faint);
}

.te-chevron {
  color: var(--text-faint);
  flex-shrink: 0;
  transition: transform 0.22s ease;
}
.te-chevron--open { transform: rotate(180deg); }

.te-section-body {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding-bottom: 16px;
}

/* ── Collapse transition ─────────────────────────────────────────────────── */
.te-collapse-enter-active {
  transition: max-height 0.28s ease, opacity 0.22s ease;
  overflow: hidden;
  max-height: 1000px;
}
.te-collapse-leave-active {
  transition: max-height 0.22s ease, opacity 0.18s ease;
  overflow: hidden;
  max-height: 1000px;
}
.te-collapse-enter-from,
.te-collapse-leave-to {
  max-height: 0 !important;
  opacity: 0;
}

/* ── 2x2 Color grid ──────────────────────────────────────────────────────── */
.te-color-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px 20px;
}
@media (max-width: 420px) { .te-color-grid { grid-template-columns: 1fr; } }

/* ── 2x2 Back-of-card grid ───────────────────────────────────────────────── */
.te-back-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px 20px;
}
@media (max-width: 420px) { .te-back-grid { grid-template-columns: 1fr; } }

/* ── Fields ──────────────────────────────────────────────────────────────── */
.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.field-label {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--text-medium);
}

.field-label-hint {
  font-size: 11px;
  font-weight: 400;
  color: var(--text-faint);
}

.field-hint {
  font-size: 11.5px;
  color: var(--text-faint);
  margin: 0;
  line-height: 1.5;
}

.field-input {
  width: 100%;
  padding: 9px 12px;
  border-radius: 9px;
  border: 1.5px solid var(--border);
  background: var(--bg-field, var(--bg-page));
  font-size: 13px;
  color: var(--text-ink);
  font-family: inherit;
  outline: none;
  transition: border-color 0.15s;
  box-sizing: border-box;
}
.field-input:focus { border-color: var(--primary-mid, var(--primary-text)); }

/* ── Color row ───────────────────────────────────────────────────────────── */
.color-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.color-swatch {
  width: 30px;
  height: 30px;
  border-radius: 7px;
  border: 1.5px solid var(--border);
  padding: 2px;
  cursor: pointer;
  background: none;
  flex-shrink: 0;
}

.color-hex {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-medium);
  font-family: 'Menlo', 'Consolas', monospace;
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.color-reset {
  font-size: 13px;
  color: var(--text-muted);
  background: none;
  border: none;
  cursor: pointer;
  padding: 2px 5px;
  border-radius: 5px;
  transition: background 0.12s;
  line-height: 1;
  flex-shrink: 0;
}
.color-reset:hover { background: var(--bg-page); }

.color-default-tag {
  font-size: 9.5px;
  font-weight: 700;
  color: var(--text-faint);
  background: var(--bg-page, var(--bg-field));
  border: 1px solid var(--border);
  padding: 2px 6px;
  border-radius: 999px;
  letter-spacing: 0.03em;
  flex-shrink: 0;
  white-space: nowrap;
}

/* ── Input with prefix ───────────────────────────────────────────────────── */
.input-prefix-wrap { position: relative; }

.input-prefix {
  position: absolute;
  left: 12px;
  top: 50%;
  transform: translateY(-50%);
  font-size: 13px;
  color: var(--text-muted);
  font-weight: 600;
  pointer-events: none;
}

.field-input.has-prefix { padding-left: 26px; }
</style>
