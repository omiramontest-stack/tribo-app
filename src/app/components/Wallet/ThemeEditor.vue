<script setup lang="ts">
import { computed, ref } from 'vue'
import type { WalletThemeBack, WalletThemeOverrides } from '@/domain/wallet/entities/WalletTheme'
import { SOCIAL_NETWORKS } from '@/app/config/socialNetworks'
import { SOCIAL_NETWORK_IDS, socialDisplayName } from '@/domain/wallet/socialProfiles'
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
const openSections = ref<Set<string>>(new Set(['colors']))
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

type BackField = keyof WalletThemeBack

const CONTACT_FIELDS: { key: BackField; label: string; type: string; placeholder: string; emptyText: string; icon: string }[] = [
  { key: 'website',   label: 'Sitio web',  type: 'url',  placeholder: 'https://tunegocio.com',     emptyText: 'Agrega tu sitio web',  icon: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 010 20M12 2a15 15 0 000 20"/>' },
  { key: 'phone',     label: 'Teléfono',   type: 'tel',  placeholder: '+52 81 1234 5678',          emptyText: 'Agrega tu teléfono',   icon: '<path d="M22 16.9v3a2 2 0 01-2.2 2 19.8 19.8 0 01-8.6-3.1 19.5 19.5 0 01-6-6A19.8 19.8 0 012.1 4.2 2 2 0 014.1 2h3a2 2 0 012 1.7c.1.9.4 1.8.7 2.7a2 2 0 01-.5 2.1L8 9.8a16 16 0 006 6l1.3-1.3a2 2 0 012.1-.4c.9.3 1.8.6 2.7.7a2 2 0 011.7 2z"/>' },
  { key: 'address',   label: 'Dirección',  type: 'text', placeholder: 'Av. Principal 123, Ciudad', emptyText: 'Agrega tu dirección',  icon: '<path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/>' },
  ...SOCIAL_NETWORKS.map(n => ({ key: n.id, label: n.label, type: 'text', placeholder: n.placeholder, emptyText: n.emptyText, icon: n.icon })),
]
const SOCIAL_KEYS: ReadonlySet<BackField> = new Set(SOCIAL_NETWORK_IDS)

const showAdvanced = ref(!!theme.value.barcode?.altText)

function displayBack(key: BackField): string {
  const value = theme.value.back?.[key]?.trim() ?? ''
  return value && SOCIAL_KEYS.has(key) ? socialDisplayName(value) : value
}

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

  <!-- ── Contacto (wallet): formulario + vista previa del reverso ──────────── -->
  <div v-if="mode === 'wallet'" class="te-contact">
    <div class="te-contact-form">
      <div class="te-contact-fields">
        <div v-for="f in CONTACT_FIELDS" :key="f.key" class="te-icon-field">
          <label class="field-label" :for="`te-${f.key}`">{{ f.label }}</label>
          <div class="te-icon-input">
            <svg class="te-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" v-html="f.icon" />
            <input
              :id="`te-${f.key}`"
              :type="f.type"
              class="field-input te-has-icon"
              :placeholder="f.placeholder"
              :value="theme.back?.[f.key] ?? ''"
              @input="setBack(f.key, ($event.target as HTMLInputElement).value)"
            />
          </div>
        </div>
      </div>

      <button type="button" class="te-advanced-toggle" :aria-expanded="showAdvanced" @click="showAdvanced = !showAdvanced">
        <svg class="te-chevron" :class="{ 'te-chevron--open': showAdvanced }" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg>
        Opciones avanzadas
      </button>
      <div v-if="showAdvanced" class="field">
        <label class="field-label" for="te-alt-text">Texto debajo del QR <span class="field-label-hint">(opcional)</span></label>
        <input id="te-alt-text" type="text" class="field-input" placeholder="Ej. ID del pase" :value="theme.barcode?.altText ?? ''" @input="setAltText(($event.target as HTMLInputElement).value)" />
        <p class="field-hint">Si lo dejas vacío se usa el valor por defecto.</p>
      </div>
    </div>

    <!-- Vista previa del reverso -->
    <aside class="te-back-preview" aria-label="Vista previa del reverso del pase">
      <p class="te-back-preview-label">Reverso del pase</p>
      <div class="te-back-card">
        <div class="te-back-head" :style="{ background: resolved.background, color: resolved.foreground }">
          <img v-if="resolved.assets.logoUrl" :src="resolved.assets.logoUrl" alt="" class="te-back-logo" />
          <span class="te-back-name">{{ base.businessName }}</span>
        </div>
        <ul class="te-back-rows">
          <li v-for="f in CONTACT_FIELDS" :key="f.key" class="te-back-row" :class="{ 'te-back-row--empty': !theme.back?.[f.key] }">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" v-html="f.icon" />
            <span class="te-back-row-text">
              <span class="te-back-row-label">{{ f.label }}</span>
              <span class="te-back-row-value">{{ displayBack(f.key) || f.emptyText }}</span>
            </span>
          </li>
        </ul>
      </div>
      <p class="te-preview-note">Así se verá en Apple Wallet y Google Wallet.</p>
    </aside>
  </div>
</template>

<style scoped>
/* ── Contacto (wallet) ───────────────────────────────────────────────────── */
.te-contact {
  display: grid;
  grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr);
  gap: 24px;
  align-items: start;
}
@media (max-width: 760px) { .te-contact { grid-template-columns: 1fr; } }

.te-contact-form { display: flex; flex-direction: column; gap: 16px; }
.te-contact-fields { display: grid; grid-template-columns: 1fr; gap: 14px; }
.te-icon-field { display: flex; flex-direction: column; gap: 6px; }
.te-icon-input { position: relative; }
.te-icon {
  position: absolute;
  left: 11px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--text-faint);
  pointer-events: none;
}
.field-input.te-has-icon { padding-left: 34px; }
.te-icon-input:focus-within .te-icon { color: var(--primary-text); }

.te-advanced-toggle {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  align-self: flex-start;
  padding: 0;
  border: none;
  background: none;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-muted);
  font-family: inherit;
  cursor: pointer;
}
.te-advanced-toggle:hover { color: var(--text-ink); }

.te-back-preview {
  position: sticky;
  top: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.te-back-preview-label {
  margin: 0;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--text-muted);
}
.te-back-card {
  border-radius: 14px;
  overflow: hidden;
  background: var(--bg-surface);
  border: 1px solid var(--border);
  box-shadow: 0 6px 24px var(--shadow-card, rgba(0, 0, 0, 0.08));
}
.te-back-head {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 16px;
}
.te-back-logo { width: 28px; height: 28px; border-radius: 6px; object-fit: contain; background: rgba(255, 255, 255, 0.9); }
.te-back-name { font-size: 14px; font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.te-back-rows { list-style: none; margin: 0; padding: 4px 16px; }
.te-back-row {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px 0;
  border-bottom: 1px solid var(--border);
  color: var(--primary-text);
}
.te-back-row:last-child { border-bottom: none; }
.te-back-row svg { flex-shrink: 0; margin-top: 2px; }
.te-back-row-text { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.te-back-row-label { font-size: 10.5px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; color: var(--text-muted); }
.te-back-row-value { font-size: 13px; color: var(--text-ink); overflow-wrap: anywhere; }
.te-back-row--empty { color: var(--text-faint); }
.te-back-row--empty .te-back-row-value { color: var(--text-faint); font-style: italic; }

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

.te-section-title {
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.07em;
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
</style>
