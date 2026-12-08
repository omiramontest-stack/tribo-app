<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  FEATURED_PALETTES_COUNT, GRADIENT_PALETTES, SOLID_PALETTES, isPaletteSelected, isSolidColorPair,
  type BrandPalette, type BrandPaletteStyle,
} from '@/app/config/brandPalettes'
import type { HexColor } from '@/application/wallet/utils/colorContrast'

/**
 * Paletas sugeridas para el pase (con degradado o sólidas) y un interruptor de franja
 * sólida para cuando el negocio usa sus propios colores. Solo cambia `primary` y
 * `accent`: los selectores libres de color y la vista previa viven en quien lo usa.
 */
const primary = defineModel<HexColor>('primary', { required: true })
const accent = defineModel<HexColor>('accent', { required: true })
const props = withDefaults(defineProps<{
  /** Tipos sin franja con degradado (cashback): solo se sugieren colores sólidos. */
  solidOnly?: boolean
}>(), { solidOnly: false })

interface PaletteGroup {
  style: BrandPaletteStyle
  label: string
  palettes: readonly BrandPalette[]
}

/** Muestra diagonal: fondo arriba-izquierda, acento abajo-derecha. */
const SWATCH_ANGLE_DEG = 135
const SWATCH_SPLIT_PERCENT = 55

const GROUPS: readonly PaletteGroup[] = [
  { style: 'gradient', label: 'Con degradado', palettes: GRADIENT_PALETTES },
  { style: 'solid', label: 'Sólidos', palettes: SOLID_PALETTES },
]

const visibleGroups = computed(() =>
  props.solidOnly ? GROUPS.filter(g => g.style === 'solid') : GROUPS)

const isSolid = computed(() => isSolidColorPair(primary.value, accent.value))

const isSelected = (palette: BrandPalette) => isPaletteSelected(palette, primary.value, accent.value)

/**
 * Grupos con "Ver más" abierto. Si el color actual es una paleta fuera de las destacadas
 * (p. ej. al editar una wallet), su grupo empieza abierto para que se vea elegida.
 */
const expanded = ref(new Set<BrandPaletteStyle>(
  GROUPS.filter(g => g.palettes.slice(FEATURED_PALETTES_COUNT).some(isSelected)).map(g => g.style),
))

function visiblePalettes(group: PaletteGroup): readonly BrandPalette[] {
  return expanded.value.has(group.style) ? group.palettes : group.palettes.slice(0, FEATURED_PALETTES_COUNT)
}

function hiddenCount(group: PaletteGroup): number {
  return Math.max(0, group.palettes.length - FEATURED_PALETTES_COUNT)
}

function toggleExpanded(style: BrandPaletteStyle) {
  const next = new Set(expanded.value)
  if (!next.delete(style)) next.add(style)
  expanded.value = next
}

/** Último acento distinto del fondo, para volver al degradado al apagar "sólida". */
const lastGradientAccent = ref<HexColor>(isSolid.value ? GRADIENT_PALETTES[0].accent : accent.value)
watch(accent, (value) => {
  if (!isSolidColorPair(primary.value, value)) lastGradientAccent.value = value
})

// Con franja sólida, el acento sigue al fondo cuando el usuario lo cambia a mano.
watch(primary, (next, prev) => {
  if (isSolidColorPair(prev, accent.value)) accent.value = next
})

function choose(palette: BrandPalette) {
  primary.value = palette.primary
  accent.value = palette.accent
}

function toggleSolid(on: boolean) {
  accent.value = on ? primary.value : lastGradientAccent.value
}

function swatchBackground(palette: BrandPalette): string {
  return palette.style === 'solid'
    ? palette.primary
    : `linear-gradient(${SWATCH_ANGLE_DEG}deg, ${palette.primary} ${SWATCH_SPLIT_PERCENT}%, ${palette.accent} ${SWATCH_SPLIT_PERCENT}%)`
}
</script>

<template>
  <div class="bpp">
    <div v-for="group in visibleGroups" :key="group.style" class="bpp-group">
      <span class="bpp-group-label">{{ group.label }}</span>
      <div class="bpp-grid" role="radiogroup" :aria-label="`Paletas ${group.label.toLowerCase()}`">
        <button
          v-for="p in visiblePalettes(group)"
          :key="p.name"
          type="button"
          role="radio"
          class="bpp-palette"
          :class="{ 'bpp-palette--on': isSelected(p) }"
          :aria-checked="isSelected(p)"
          :title="p.name"
          @click="choose(p)"
        >
          <span class="bpp-swatch" :style="{ background: swatchBackground(p) }" aria-hidden="true" />
          <span class="bpp-name">{{ p.name }}</span>
        </button>
      </div>
      <button
        v-if="hiddenCount(group)"
        type="button"
        class="bpp-more"
        :aria-expanded="expanded.has(group.style)"
        @click="toggleExpanded(group.style)"
      >
        {{ expanded.has(group.style) ? 'Ver menos' : `Ver más (${hiddenCount(group)})` }}
      </button>
    </div>

    <p v-if="solidOnly" class="bpp-note">
      Las wallets de cashback son de color sólido: el saldo se muestra sobre el fondo, sin franja.
    </p>
    <label v-else class="bpp-solid">
      <input type="checkbox" :checked="isSolid" @change="toggleSolid(($event.target as HTMLInputElement).checked)" />
      <span>
        <strong>Franja sólida</strong>
        <span class="bpp-solid-hint">La franja sale del mismo color que el fondo. Útil con el color de tu marca.</span>
      </span>
    </label>
  </div>
</template>

<style scoped>
.bpp { display: flex; flex-direction: column; gap: 12px; }
.bpp-group { display: flex; flex-direction: column; gap: 6px; }
.bpp-group-label { font-size: 11.5px; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; color: var(--text-faint); }
.bpp-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.bpp-palette {
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
  padding: 7px 8px;
  border-radius: 12px;
  border: 1.5px solid var(--border);
  background: var(--bg-surface);
  font: inherit;
  cursor: pointer;
  transition: border-color 0.15s, transform 0.15s, box-shadow 0.15s;
}
.bpp-palette:hover { transform: translateY(-1px); }
.bpp-palette--on { border-color: var(--primary-mid); box-shadow: 0 0 0 3px var(--primary-light); }
.bpp-swatch { width: 28px; height: 28px; border-radius: 8px; flex-shrink: 0; box-shadow: inset 0 0 0 1px rgb(0 0 0 / 0.08); }
.bpp-more {
  align-self: flex-start;
  padding: 2px 0;
  border: none;
  background: none;
  font: inherit;
  font-size: 12.5px;
  font-weight: 700;
  color: var(--primary-mid);
  cursor: pointer;
}
.bpp-more:hover { text-decoration: underline; }
.bpp-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13px; font-weight: 600; color: var(--text-medium); }

.bpp-solid { display: flex; align-items: flex-start; gap: 10px; cursor: pointer; font-size: 13px; color: var(--text-medium); }
.bpp-solid input { margin-top: 2px; accent-color: var(--primary); cursor: pointer; }
.bpp-solid strong { display: block; color: var(--text-ink); }
.bpp-solid-hint { font-size: 12px; color: var(--text-muted); }
.bpp-note { margin: 0; padding: 8px 10px; border-radius: 10px; background: var(--bg-subtle); font-size: 12.5px; color: var(--text-muted); }

@media (max-width: 520px) { .bpp-grid { grid-template-columns: repeat(2, 1fr); } }
@media (prefers-reduced-motion: reduce) { .bpp-palette { transition: none; } }
</style>
