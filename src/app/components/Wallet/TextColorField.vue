<script setup lang="ts">
import { computed } from 'vue'
import type { WalletThemeOverrides } from '@/domain/wallet/entities/WalletTheme'
import {
  readTextColors, withTextColors, textContrastIssues,
  type TextColorMode, type TextColorState,
} from '@/application/wallet/utils/walletTextColor'
import {
  MIN_TEXT_CONTRAST, WHITE, contrastRatio, formatContrastRatio, needsDarkeningForWhiteText, type HexColor,
} from '@/application/wallet/utils/colorContrast'

/**
 * Color del texto del pase: Automático (blanco, el fondo se oscurece si hace falta) o
 * Personalizado (texto y etiquetas). Solo escribe en el theme cuando el usuario cambia
 * algo, así abrir y guardar no altera wallets existentes.
 */
const theme = defineModel<WalletThemeOverrides>('theme', { required: true })
const props = defineProps<{ background: HexColor }>()

const BLACK: HexColor = '#000000'
const PRESETS: readonly { name: string; value: HexColor }[] = [
  { name: 'Blanco', value: WHITE },
  { name: 'Negro', value: BLACK },
]
const FIELD_NAMES = { text: 'El texto', label: 'Las etiquetas' } as const

const state = computed<TextColorState>(() => readTextColors(theme.value))
const labelsLinked = computed(() => state.value.text.toUpperCase() === state.value.label.toUpperCase())
const issues = computed(() => textContrastIssues(state.value, props.background))
const textRatio = computed(() => contrastRatio(state.value.text, props.background))
const autoWillDarken = computed(() => state.value.mode === 'auto' && needsDarkeningForWhiteText(props.background))

function update(next: Partial<TextColorState>) {
  theme.value = withTextColors(theme.value, { ...state.value, ...next })
}

function setMode(mode: TextColorMode) {
  if (mode === state.value.mode) return
  update({ mode })
}

function setText(color: HexColor) {
  update(labelsLinked.value ? { text: color, label: color } : { text: color })
}

function setLinked(linked: boolean) {
  if (linked) update({ label: state.value.text })
}

function useDarkText() {
  update({ mode: 'custom', text: BLACK, label: BLACK })
}
</script>

<template>
  <div class="tcf">
    <div class="tcf-head">
      <span class="tcf-title">Color del texto</span>
      <div class="tcf-segment" role="radiogroup" aria-label="Color del texto">
        <button
          type="button"
          role="radio"
          class="tcf-seg-btn"
          :class="{ 'tcf-seg-btn--on': state.mode === 'auto' }"
          :aria-checked="state.mode === 'auto'"
          @click="setMode('auto')"
        >Automático</button>
        <button
          type="button"
          role="radio"
          class="tcf-seg-btn"
          :class="{ 'tcf-seg-btn--on': state.mode === 'custom' }"
          :aria-checked="state.mode === 'custom'"
          @click="setMode('custom')"
        >Personalizado</button>
      </div>
    </div>

    <!-- Automático -->
    <template v-if="state.mode === 'auto'">
      <p class="tcf-hint">Texto blanco. Recomendado para fondos oscuros.</p>
      <div v-if="autoWillDarken" class="tcf-callout">
        <p>Con este fondo claro, Apple Wallet oscurecerá el fondo para que el texto blanco se lea.</p>
        <button type="button" class="tcf-link" @click="useDarkText">Usar texto oscuro y conservar mi fondo</button>
      </div>
    </template>

    <!-- Personalizado -->
    <template v-else>
      <div class="tcf-rows">
        <div class="tcf-row">
          <label class="tcf-label" for="tcf-text">Texto</label>
          <input id="tcf-text" type="color" class="tcf-swatch" :value="state.text" @input="setText(($event.target as HTMLInputElement).value)" />
          <span class="tcf-hex">{{ state.text }}</span>
          <div class="tcf-presets">
            <button
              v-for="p in PRESETS"
              :key="p.value"
              type="button"
              class="tcf-preset"
              :style="{ background: p.value }"
              :title="p.name"
              :aria-label="`Texto ${p.name.toLowerCase()}`"
              @click="setText(p.value)"
            />
          </div>
        </div>

        <label class="tcf-check">
          <input type="checkbox" :checked="labelsLinked" @change="setLinked(($event.target as HTMLInputElement).checked)" />
          Etiquetas del mismo color que el texto
        </label>

        <div v-if="!labelsLinked" class="tcf-row">
          <label class="tcf-label" for="tcf-label">Etiquetas</label>
          <input id="tcf-label" type="color" class="tcf-swatch" :value="state.label" @input="update({ label: ($event.target as HTMLInputElement).value })" />
          <span class="tcf-hex">{{ state.label }}</span>
        </div>
      </div>

      <p v-if="!issues.length" class="tcf-ok">
        Buen contraste ({{ formatContrastRatio(textRatio) }})
      </p>
      <template v-else>
        <p v-for="issue in issues" :key="issue.field" class="tcf-error" role="alert">
          {{ FIELD_NAMES[issue.field] }} casi no se lee sobre el fondo ({{ formatContrastRatio(issue.ratio) }};
          mínimo {{ formatContrastRatio(MIN_TEXT_CONTRAST) }}). Elige un color más claro u oscuro.
        </p>
      </template>
    </template>

    <p class="tcf-footnote">En Google Wallet, Google ajusta el color del texto automáticamente.</p>
  </div>
</template>

<style scoped>
.tcf { display: flex; flex-direction: column; gap: 8px; }
.tcf-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.tcf-title { font-size: 12px; font-weight: 700; color: var(--text-medium); }

.tcf-segment {
  display: inline-flex;
  padding: 2px;
  border-radius: 9px;
  background: var(--bg-page);
  border: 1px solid var(--border);
}
.tcf-seg-btn {
  border: none;
  background: transparent;
  padding: 5px 12px;
  border-radius: 7px;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-muted);
  cursor: pointer;
  font-family: inherit;
}
.tcf-seg-btn--on { background: var(--bg-surface); color: var(--text-ink); box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08); }

.tcf-hint, .tcf-footnote { font-size: 11.5px; color: var(--text-muted); margin: 0; }
.tcf-footnote { color: var(--text-faint); }

.tcf-callout {
  padding: 10px 12px;
  border-radius: 10px;
  background: var(--amber-bg);
  color: var(--text-medium);
  font-size: 12px;
  line-height: 1.45;
}
.tcf-callout p { margin: 0 0 6px; }
.tcf-link {
  border: none;
  background: none;
  padding: 0;
  font: inherit;
  font-weight: 700;
  color: var(--amber);
  cursor: pointer;
  text-decoration: underline;
}

.tcf-rows { display: flex; flex-direction: column; gap: 8px; }
.tcf-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.tcf-label { width: 64px; font-size: 12px; color: var(--text-muted); }
.tcf-swatch { width: 34px; height: 28px; border: 1px solid var(--border); border-radius: 7px; padding: 2px; background: var(--bg-surface); cursor: pointer; }
.tcf-hex { font-family: monospace; font-size: 12px; color: var(--text-medium); min-width: 64px; }
.tcf-presets { display: flex; gap: 6px; margin-left: auto; }
.tcf-preset { width: 22px; height: 22px; border-radius: 50%; border: 1px solid var(--border); cursor: pointer; }

.tcf-check { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--text-medium); cursor: pointer; }

.tcf-ok    { font-size: 11.5px; color: var(--success); margin: 0; font-weight: 600; }
.tcf-error { font-size: 11.5px; color: var(--danger); margin: 0; font-weight: 600; line-height: 1.45; }
</style>
