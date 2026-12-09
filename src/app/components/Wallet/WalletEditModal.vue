<script setup lang="ts">
import { reactive, ref, watch, computed } from 'vue'
import { useWalletStore } from '@/app/stores/wallet/WalletStore'
import { walletTypeConfig } from '@/app/config/walletTypeConfig'
import { useImgbbUpload } from '@/app/composables/useImgbbUpload'
import { parseApiError } from '@/app/composables/useApiError'
import WalletRulesForm from '@/app/components/Wallet/WalletRulesForm.vue'
import ThemeEditor from '@/app/components/Wallet/ThemeEditor.vue'
import WalletSettingsForm from '@/app/components/Wallet/WalletSettingsForm.vue'
import { walletSettingsOf, type WalletSettings } from '@/domain/wallet/entities/WalletSettings'
import WalletPassPreview from '@/app/components/Wallet/WalletPassPreview.vue'
import TextColorField from '@/app/components/Wallet/TextColorField.vue'
import BrandPalettePicker from '@/app/components/Wallet/BrandPalettePicker.vue'
import { readTextColors, textContrastIssues } from '@/application/wallet/utils/walletTextColor'
import { buildWalletDesignUpdate, toEditableWalletDesign } from '@/application/wallet/utils/walletDesign'
import type { Wallet } from '@/domain/wallet/entities/Wallet'
import type { WalletRules } from '@/domain/wallet/entities/WalletRules'
import type { WalletThemeOverrides } from '@/domain/wallet/entities/WalletTheme'

// ─── Props / Emits ─────────────────────────────────────────────────────────────
const props = defineProps<{ modelValue: boolean; wallet: Wallet }>()

const emit = defineEmits<{
  'update:modelValue': [v: boolean]
  updated: [wallet: Wallet]
}>()

// ─── Store ──────────────────────────────────────────────────────────────────────
const walletStore = useWalletStore()

// ─── Logo upload (composable reutilizable) ──────────────────────────────────────
const logoFileInput = ref<HTMLInputElement | null>(null)
const { uploading: uploadingLogo, error: uploadError, upload: uploadImage } = useImgbbUpload()

async function handleLogoFile(file: File) {
  const url = await uploadImage(file)
  if (url) form.logoUrl = url
}

function onLogoFileChange(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (file) handleLogoFile(file)
}

function onLogoDrop(e: DragEvent) {
  const file = e.dataTransfer?.files?.[0]
  if (file) handleLogoFile(file)
}

// ─── Type config ───────────────────────────────────────────────────────────────
const wt = computed(
  () => walletTypeConfig.find(c => c.value === props.wallet.type)
    ?? { label: props.wallet.type, iconColor: 'var(--text-muted)', iconBg: 'var(--bg-page)', iconPath: '' },
)

// ─── Tab navigation ────────────────────────────────────────────────────────────
type Tab = 'brand' | 'rules' | 'design' | 'settings'
const activeTab = ref<Tab>('brand')

// ─── Form state ────────────────────────────────────────────────────────────────
interface EditForm {
  businessName: string
  logoUrl: string
  primaryColor: string
  accentColor: string
  description: string
  businessRules: string
  rules: WalletRules
  theme: WalletThemeOverrides
  settings: WalletSettings
}

/**
 * Carga lo que el cliente ve hoy (incluido un logo/color de override antiguo) y una
 * copia íntegra del theme. Al guardar solo se reemplaza lo que el usuario cambió.
 */
function buildForm(w: Wallet): EditForm {
  const design = toEditableWalletDesign(w)
  return {
    businessName:  w.businessName,
    logoUrl:       design.logoUrl,
    primaryColor:  design.primaryColor,
    accentColor:   design.accentColor,
    description:   w.description ?? '',
    businessRules: w.businessRules ?? '',
    rules:         JSON.parse(JSON.stringify(w.rules)) as WalletRules,
    theme:         design.theme,
    settings:      walletSettingsOf(w),
  }
}

const form = reactive<EditForm>(buildForm(props.wallet))

// Términos: sin texto propio la wallet usa los estándar de su tipo (los arma la API).
const editingTerms = ref(false)
const usesStandardTerms = computed(() => !form.businessRules.trim() && !!props.wallet.standardTerms && !editingTerms.value)

/** Parte de los estándar para que el negocio solo ajuste lo que necesite. */
function customizeTerms() {
  form.businessRules = props.wallet.standardTerms ?? ''
  editingTerms.value = true
}

function useStandardTerms() {
  form.businessRules = ''
  editingTerms.value = false
}

// Color del texto (null = automático) para la vista previa y para bloquear un guardado ilegible.
const textColors = computed(() => readTextColors(form.theme))
const previewText = computed(() => (textColors.value.mode === 'custom' ? textColors.value : null))
const hasTextContrastIssue = computed(() => textContrastIssues(textColors.value, form.primaryColor).length > 0)

// Base computed for ThemeEditor preview (derived from the current primary/accent being edited)
const themeBase = computed(() => ({
  primaryColor: form.primaryColor,
  accentColor:  form.accentColor,
  logoUrl:      form.logoUrl || null,
  businessName: form.businessName || props.wallet.businessName,
}))

watch(
  () => props.modelValue,
  (open) => {
    if (open) {
      Object.assign(form, buildForm(props.wallet))
      editingTerms.value = false
      uploadError.value = ''
      apiError.value    = ''
      apiSuccess.value  = false
      activeTab.value   = 'brand'
    }
  },
)

// ─── Save ──────────────────────────────────────────────────────────────────────
const saving     = ref(false)
const apiError   = ref('')
const apiSuccess = ref(false)

async function save() {
  if (!form.businessName.trim() || hasTextContrastIssue.value) return

  saving.value     = true
  apiError.value   = ''
  apiSuccess.value = false

  try {
    // Conserva todo lo que el usuario no tocó (overrides y opciones avanzadas incluidas).
    const design = buildWalletDesignUpdate(props.wallet, form)
    const updated = await walletStore.updateWallet(props.wallet.id, {
      businessName:  form.businessName.trim(),
      logoUrl:       design.logoUrl,
      primaryColor:  design.primaryColor,
      accentColor:   design.accentColor,
      description:   form.description.trim(),
      businessRules: form.businessRules.trim() || null,
      rules:         form.rules,
      theme:         design.theme,
    })
    // Escaneo y ganancias van por su propio endpoint (no reenvía los pases) y solo si cambiaron.
    const settingsChanged = JSON.stringify(form.settings) !== JSON.stringify(walletSettingsOf(props.wallet))
    const result = settingsChanged ? await walletStore.updateWalletSettings(props.wallet.id, form.settings) : updated
    apiSuccess.value = true
    emit('updated', result)
    setTimeout(() => emit('update:modelValue', false), 900)
  } catch (e) {
    apiError.value = parseApiError(e)
  } finally {
    saving.value = false
  }
}

function close() {
  if (saving.value) return
  emit('update:modelValue', false)
}
</script>

<template>
  <Teleport to="body">
    <Transition name="edit-backdrop">
      <div v-if="modelValue" class="edit-backdrop" @click.self="close" />
    </Transition>

    <Transition name="edit-drawer">
      <div v-if="modelValue" class="edit-drawer" role="dialog" aria-modal="true">

        <!-- ── Drawer header ─────────────────────────────────────────────── -->
        <div class="drawer-header">
          <div class="drawer-title-row">
            <div class="drawer-title-icon" :style="{ background: wt.iconBg }">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none"
                   stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"
                   :stroke="wt.iconColor">
                <path :d="wt.iconPath" />
              </svg>
            </div>
            <div>
              <h2 class="drawer-title">Editar wallet</h2>
              <span class="drawer-type-badge" :style="{ color: wt.iconColor, background: wt.iconBg }">
                {{ wt.label }}
              </span>
            </div>
          </div>
          <button class="drawer-close" :disabled="saving" @click="close" aria-label="Cerrar">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
              <path d="M18 6 6 18M6 6l12 12"/>
            </svg>
          </button>
        </div>

        <!-- ── Tab navigation ───────────────────────────────────────────── -->
        <div class="drawer-tabs">
          <button
            class="tab-btn"
            :class="{ 'tab-btn--active': activeTab === 'brand' }"
            @click="activeTab = 'brand'"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
              <rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>
            </svg>
            Marca
          </button>
          <button
            class="tab-btn"
            :class="{ 'tab-btn--active': activeTab === 'rules' }"
            @click="activeTab = 'rules'"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
              <path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/>
            </svg>
            Reglas
          </button>
          <button
            class="tab-btn"
            :class="{ 'tab-btn--active': activeTab === 'design' }"
            @click="activeTab = 'design'"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
              <circle cx="13.5" cy="6.5" r="2.5"/><circle cx="19" cy="17" r="2"/><circle cx="6" cy="17" r="2"/>
              <path d="M12 22s-5-2-5-10M12 22s5-2 5-10M6.5 8.5l3.5 7M17.5 8.5l-3.5 7"/>
            </svg>
            Contacto
          </button>
          <button
            class="tab-btn"
            :class="{ 'tab-btn--active': activeTab === 'settings' }"
            @click="activeTab = 'settings'"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
              <path d="M12 1v22M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/>
            </svg>
            Escaneo y ganancias
          </button>
        </div>

        <!-- ── Scrollable body ───────────────────────────────────────────── -->
        <div class="drawer-body">

          <!-- Success banner -->
          <Transition name="banner">
            <div v-if="apiSuccess" class="banner banner--success">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
                <path d="M20 6 9 17l-5-5"/>
              </svg>
              Wallet actualizada. Los dispositivos de tus clientes se actualizarán automáticamente.
            </div>
          </Transition>

          <!-- Error banner -->
          <Transition name="banner">
            <div v-if="apiError" class="banner banner--error">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
                <circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>
              </svg>
              {{ apiError }}
            </div>
          </Transition>

          <!-- ── Tab: Marca ───────────────────────────────────────────────── -->
          <template v-if="activeTab === 'brand'">
            <section class="form-section">
              <p class="section-title">Branding</p>

              <div class="field">
                <label class="field-label">Nombre del negocio <span class="required">*</span></label>
                <input
                  v-model="form.businessName"
                  type="text"
                  placeholder="Ej. Cucara Macara Espresso"
                  class="field-input"
                />
              </div>

              <!-- Logo upload -->
              <div class="field">
                <label class="field-label">Logo <span class="field-label-hint">(opcional)</span></label>
                <input ref="logoFileInput" type="file" accept="image/*" style="display:none;" @change="onLogoFileChange" />

                <div v-if="form.logoUrl && !uploadingLogo" class="image-preview-row">
                  <img :src="form.logoUrl" alt="Logo" class="image-thumb" />
                  <div class="image-preview-info">
                    <p class="image-preview-title">Logo cargado</p>
                    <p class="image-preview-url">{{ form.logoUrl }}</p>
                  </div>
                  <button type="button" class="btn-change" @click="form.logoUrl = ''">Cambiar</button>
                </div>

                <div
                  v-else
                  class="upload-zone"
                  :class="{ 'upload-zone--disabled': uploadingLogo }"
                  @click="logoFileInput?.click()"
                  @dragover.prevent
                  @drop.prevent="onLogoDrop"
                >
                  <div v-if="uploadingLogo" class="upload-state">
                    <svg class="spin" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--text-faint)" stroke-width="1.8" stroke-linecap="round">
                      <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
                    </svg>
                    <p class="upload-label">Subiendo imagen…</p>
                  </div>
                  <div v-else class="upload-state">
                    <div class="upload-icon-wrap">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12"/>
                      </svg>
                    </div>
                    <p class="upload-title">Haz clic o arrastra una imagen</p>
                    <p class="upload-label">PNG, JPG, SVG · Máx. 4 MB</p>
                  </div>
                </div>
                <p v-if="uploadError" class="field-error">{{ uploadError }}</p>
              </div>

              <!-- Colors -->
              <div class="field">
                <span class="field-label">Colores sugeridos</span>
                <BrandPalettePicker
                  v-model:primary="form.primaryColor"
                  v-model:accent="form.accentColor"
                  :solid-only="wallet.type === 'cashback'"
                />
              </div>
              <div class="form-grid-2">
                <div class="field">
                  <label class="field-label">Fondo</label>
                  <div class="color-picker-row">
                    <input v-model="form.primaryColor" type="color" class="color-swatch" />
                    <span class="color-hex">{{ form.primaryColor }}</span>
                    <span class="color-preview-dot" :style="{ background: form.primaryColor }" />
                  </div>
                </div>
                <div class="field">
                  <label class="field-label">Acento</label>
                  <div class="color-picker-row">
                    <input v-model="form.accentColor" type="color" class="color-swatch" />
                    <span class="color-hex">{{ form.accentColor }}</span>
                    <span class="color-preview-dot accent" :style="{ background: form.accentColor }" />
                  </div>
                </div>
              </div>

              <TextColorField v-model:theme="form.theme" :background="form.primaryColor" />

              <!-- Vista previa fiel al pase de Apple Wallet -->
              <div class="pass-preview-box">
                <p class="pass-preview-label">Así se verá en Apple Wallet</p>
                <WalletPassPreview
                  compact
                  :rules="form.rules"
                  :business-name="form.businessName"
                  :logo-url="form.logoUrl || null"
                  :background="form.primaryColor"
                  :accent="form.accentColor"
                  :text-color="previewText?.text ?? null"
                  :label-color="previewText?.label ?? null"
                  :alt-text="form.theme.barcode?.altText ?? null"
                />
              </div>

              <!-- Description -->
              <div class="field">
                <label class="field-label">Descripción <span class="field-label-hint">(opcional)</span></label>
                <textarea
                  v-model="form.description"
                  rows="2"
                  placeholder="Descripción breve del programa de lealtad…"
                  class="field-input"
                  style="resize: none;"
                />
              </div>

              <!-- Términos y condiciones: todos los pases los muestran (propios o estándar) -->
              <div class="field">
                <label class="field-label">Términos y condiciones</label>
                <template v-if="usesStandardTerms">
                  <div class="terms-standard">
                    <span class="terms-badge">Estándar</span>
                    <p class="terms-text">{{ wallet.standardTerms }}</p>
                  </div>
                  <button type="button" class="terms-action" @click="customizeTerms">Personalizar términos</button>
                </template>
                <template v-else>
                  <textarea
                    v-model="form.businessRules"
                    rows="6"
                    placeholder="Ej: Válido solo en sucursal principal. No acumulable con otras promociones."
                    class="field-input"
                    style="resize: vertical;"
                  />
                  <button v-if="wallet.standardTerms" type="button" class="terms-action" @click="useStandardTerms">
                    Volver a los términos estándar
                  </button>
                </template>
                <p class="field-hint">
                  Aparecen en el reverso del pase (Apple Wallet y Google Wallet) y en la página del cliente.
                  Los estándar se arman con las reglas de esta wallet y se actualizan solos.
                </p>
              </div>
            </section>
          </template>

          <!-- ── Tab: Reglas ──────────────────────────────────────────────── -->
          <template v-else-if="activeTab === 'rules'">
            <section class="form-section">
              <p class="section-title">Reglas de {{ wt.label }}</p>
              <WalletRulesForm :type="wallet.type" :rules="form.rules" />
            </section>
          </template>

          <!-- ── Tab: Diseño ──────────────────────────────────────────────── -->
          <template v-else-if="activeTab === 'design'">
            <section class="form-section">
              <p class="section-title">Personalización visual avanzada</p>
              <p class="section-hint">
                Datos de contacto que aparecen en el reverso del pase.
                Estos ajustes son opcionales — los campos vacíos usan los valores de "Marca".
              </p>
              <ThemeEditor v-model:theme="form.theme" :base="themeBase" mode="wallet" />
            </section>
          </template>

          <!-- ── Tab: Escaneo y ganancias ─────────────────────────────────── -->
          <template v-else-if="activeTab === 'settings'">
            <section class="form-section">
              <p class="section-title">Escaneo y ganancias</p>
              <p class="section-hint">Opcional. No cambia el diseño del pase ni cómo lo ven tus clientes.</p>
              <WalletSettingsForm v-model="form.settings" :wallet-type="wallet.type" />
            </section>
          </template>

        </div>

        <!-- ── Sticky footer ─────────────────────────────────────────────── -->
        <div class="drawer-footer">
          <button class="btn-cancel" :disabled="saving" @click="close">Cancelar</button>
          <button
            class="btn-save"
            :disabled="saving || !form.businessName.trim() || hasTextContrastIssue"
            v-write @click="save"
          >
            <svg v-if="saving" class="spin" width="13" height="13" viewBox="0 0 24 24"
                 fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
              <circle cx="12" cy="12" r="9" stroke-opacity="0.25"/><path d="M12 3a9 9 0 019 9"/>
            </svg>
            {{ saving ? 'Guardando…' : 'Guardar cambios' }}
          </button>
        </div>

      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
/* ── Backdrop ──────────────────────────────────────────────────────────────── */
.edit-backdrop {
  position: fixed;
  inset: 0;
  z-index: 9100;
  background: var(--overlay);
  backdrop-filter: blur(2px);
}

/* ── Drawer ────────────────────────────────────────────────────────────────── */
.edit-drawer {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  z-index: 9110;
  width: 100%;
  max-width: 560px;
  background: var(--bg-surface);
  box-shadow: -4px 0 40px rgba(0, 0, 0, 0.14);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

/* ── Header ────────────────────────────────────────────────────────────────── */
.drawer-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 18px 20px;
  border-bottom: 1px solid var(--border);
  flex-shrink: 0;
}

.drawer-title-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.drawer-title-icon {
  width: 34px;
  height: 34px;
  border-radius: 9px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.drawer-title {
  font-size: 15px;
  font-weight: 700;
  color: var(--text-ink);
  margin: 0 0 3px;
}

.drawer-type-badge {
  display: inline-block;
  font-size: 11px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 999px;
}

.drawer-close {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--bg-surface);
  color: var(--text-muted);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
  transition: background 0.12s, color 0.12s;
}
.drawer-close:hover { background: var(--bg-page); color: var(--text-ink); }
.drawer-close:disabled { opacity: 0.4; cursor: not-allowed; }

/* ── Tab navigation ────────────────────────────────────────────────────────── */
.drawer-tabs {
  display: flex;
  gap: 4px;
  padding: 10px 20px;
  border-bottom: 1px solid var(--border);
  flex-shrink: 0;
  background: var(--bg-surface);
}

.tab-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 7px 14px;
  border-radius: 8px;
  border: 1px solid transparent;
  background: none;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--text-muted);
  cursor: pointer;
  font-family: inherit;
  transition: background 0.13s, color 0.13s, border-color 0.13s;
}
.tab-btn:hover { background: var(--bg-page); color: var(--text-ink); }
.tab-btn--active {
  background: var(--primary-light);
  color: var(--primary-text);
  border-color: var(--primary-border, transparent);
}

/* ── Body ──────────────────────────────────────────────────────────────────── */
.drawer-body {
  flex: 1;
  overflow-y: auto;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 24px;
}

/* ── Banners ───────────────────────────────────────────────────────────────── */
.banner {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 11px 14px;
  border-radius: 10px;
  font-size: 13px;
  font-weight: 500;
  line-height: 1.45;
}
.banner--success {
  background: var(--primary-light);
  color: var(--primary-text);
  border: 1px solid var(--primary-border, var(--border));
}
.banner--error {
  background: var(--danger-bg);
  color: var(--danger);
  border: 1px solid var(--danger-border, var(--danger-bg));
}
.banner svg { flex-shrink: 0; margin-top: 1px; }

/* ── Form sections ─────────────────────────────────────────────────────────── */
.form-section {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.section-title {
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.07em;
  color: var(--text-faint);
  margin: 0;
}

.section-hint {
  font-size: 12.5px;
  color: var(--text-muted);
  margin: 0;
  line-height: 1.5;
}

/* ── Fields ────────────────────────────────────────────────────────────────── */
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

.required { color: var(--danger); margin-left: 1px; }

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

.terms-standard {
  padding: 12px 14px;
  border-radius: 10px;
  border: 1.5px dashed var(--border);
  background: var(--bg-field);
}
.terms-badge {
  display: inline-block;
  margin-bottom: 6px;
  padding: 1px 8px;
  border-radius: 999px;
  background: var(--bg-subtle);
  font-size: 10.5px;
  font-weight: 700;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}
.terms-text { margin: 0; font-size: 12.5px; line-height: 1.55; color: var(--text-medium); white-space: pre-line; }
.terms-action {
  align-self: flex-start;
  padding: 0;
  border: none;
  background: none;
  font: inherit;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--primary-text);
  cursor: pointer;
}
.terms-action:hover { text-decoration: underline; }

.field-hint {
  font-size: 11.5px;
  color: var(--text-faint);
  margin: 0;
  line-height: 1.5;
}

.field-error {
  font-size: 11.5px;
  color: var(--danger);
  margin: 0;
}

.form-grid-2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

/* ── Logo upload ───────────────────────────────────────────────────────────── */
.upload-zone {
  border: 2px dashed var(--border);
  border-radius: 10px;
  padding: 18px;
  cursor: pointer;
  transition: border-color 0.15s, background 0.15s;
  text-align: center;
}
.upload-zone:hover:not(.upload-zone--disabled) {
  border-color: var(--amber);
  background: var(--amber-bg);
}
.upload-zone--disabled { cursor: not-allowed; opacity: 0.6; }

.upload-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 7px;
}

.upload-icon-wrap {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: var(--bg-subtle);
  display: grid;
  place-items: center;
}

.upload-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-medium);
  margin: 0;
}

.upload-label {
  font-size: 11px;
  color: var(--text-faint);
  margin: 0;
}

.image-preview-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  border: 1.5px solid var(--border);
  border-radius: 10px;
  background: var(--bg-field, var(--bg-page));
}

.image-thumb {
  width: 42px;
  height: 42px;
  border-radius: 8px;
  object-fit: contain;
  background: var(--bg-page);
  flex-shrink: 0;
}

.image-preview-info {
  flex: 1;
  min-width: 0;
}

.image-preview-title {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-medium);
  margin: 0 0 2px;
}

.image-preview-url {
  font-size: 11px;
  color: var(--text-faint);
  margin: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.btn-change {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--primary-mid, var(--primary-text));
  background: none;
  border: none;
  cursor: pointer;
  font-family: inherit;
  white-space: nowrap;
  padding: 0;
}

/* ── Color picker ──────────────────────────────────────────────────────────── */
.color-picker-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.color-swatch {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  border: 1.5px solid var(--border);
  padding: 2px;
  cursor: pointer;
  background: none;
  flex-shrink: 0;
}

.color-hex {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--text-medium);
  font-family: 'Menlo', 'Consolas', monospace;
}

.color-preview-dot {
  display: inline-block;
  width: 18px;
  height: 18px;
  border-radius: 5px;
  border: 1px solid rgba(0, 0, 0, 0.08);
  flex-shrink: 0;
}
.color-preview-dot.accent { opacity: 0.75; }

.pass-preview-box {
  padding: 16px;
  border-radius: 12px;
  background: var(--bg-page);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}
.pass-preview-label {
  margin: 0;
  font-size: 10px;
  font-weight: 600;
  color: var(--text-faint);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

/* ── Footer ────────────────────────────────────────────────────────────────── */
.drawer-footer {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
  padding: 14px 20px;
  border-top: 1px solid var(--border);
  flex-shrink: 0;
  background: var(--bg-surface);
}

.btn-cancel {
  padding: 9px 18px;
  border-radius: 9px;
  border: 1px solid var(--border);
  background: var(--bg-surface);
  font-size: 13px;
  font-weight: 600;
  color: var(--text-medium);
  cursor: pointer;
  font-family: inherit;
  transition: background 0.12s;
}
.btn-cancel:hover:not(:disabled) { background: var(--bg-page); }
.btn-cancel:disabled { opacity: 0.5; cursor: not-allowed; }

.btn-save {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 9px 20px;
  border-radius: 9px;
  border: none;
  background: var(--primary-text);
  color: #fff;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  font-family: inherit;
  transition: opacity 0.12s;
}
.btn-save:hover:not(:disabled) { opacity: 0.88; }
.btn-save:disabled { opacity: 0.5; cursor: not-allowed; }

/* ── Transitions ───────────────────────────────────────────────────────────── */
.edit-backdrop-enter-active,
.edit-backdrop-leave-active { transition: opacity 0.22s ease; }
.edit-backdrop-enter-from,
.edit-backdrop-leave-to { opacity: 0; }

.edit-drawer-enter-active,
.edit-drawer-leave-active { transition: transform 0.26s cubic-bezier(0.4, 0, 0.2, 1); }
.edit-drawer-enter-from,
.edit-drawer-leave-to { transform: translateX(100%); }

.banner-enter-active,
.banner-leave-active { transition: opacity 0.2s, transform 0.2s; }
.banner-enter-from,
.banner-leave-to { opacity: 0; transform: translateY(-6px); }

@keyframes spin { to { transform: rotate(360deg); } }
.spin { animation: spin 0.8s linear infinite; }
</style>
