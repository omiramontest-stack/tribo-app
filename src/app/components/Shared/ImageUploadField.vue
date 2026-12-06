<script setup lang="ts">
import { ref } from 'vue'
import { useImgbbUpload } from '@/app/composables/useImgbbUpload'

/**
 * Campo de imagen: sube el archivo (ImgBB) y expone solo la URL resultante vía v-model.
 * El usuario nunca escribe ni ve URLs.
 */
const props = withDefaults(defineProps<{
  label?: string
  hint?: string
  disabled?: boolean
}>(), {
  label: 'Imagen',
  hint: 'PNG, JPG, SVG · Máx. 4 MB',
  disabled: false,
})

const url = defineModel<string>({ required: true })

const fileInput = ref<HTMLInputElement | null>(null)
const { uploading, error, upload } = useImgbbUpload()

async function handleFile(file: File | undefined) {
  if (!file || props.disabled) return
  const uploaded = await upload(file)
  if (uploaded) url.value = uploaded
}

function onChange(e: Event) {
  const input = e.target as HTMLInputElement
  handleFile(input.files?.[0])
  input.value = '' // permite volver a elegir el mismo archivo
}

function onDrop(e: DragEvent) {
  handleFile(e.dataTransfer?.files?.[0])
}

function pick() {
  if (!props.disabled && !uploading.value) fileInput.value?.click()
}
</script>

<template>
  <div class="iuf">
    <span class="iuf-label">{{ label }}</span>
    <input ref="fileInput" type="file" accept="image/*" class="iuf-input" :disabled="disabled" @change="onChange" />

    <div v-if="url && !uploading" class="iuf-preview">
      <img :src="url" alt="" class="iuf-thumb" />
      <span class="iuf-preview-text">Imagen cargada</span>
      <template v-if="!disabled">
        <button type="button" class="iuf-btn" @click="pick">Cambiar</button>
        <button type="button" class="iuf-btn iuf-btn--ghost" @click="url = ''">Quitar</button>
      </template>
    </div>

    <button
      v-else
      type="button"
      class="iuf-zone"
      :class="{ 'iuf-zone--busy': uploading }"
      :disabled="disabled || uploading"
      @click="pick"
      @dragover.prevent
      @drop.prevent="onDrop"
    >
      <template v-if="uploading">
        <svg class="iuf-spin" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/></svg>
        <span class="iuf-zone-title">Subiendo imagen…</span>
      </template>
      <template v-else>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12"/></svg>
        <span class="iuf-zone-title">Haz clic o arrastra una imagen</span>
        <span class="iuf-zone-hint">{{ hint }}</span>
      </template>
    </button>

    <p v-if="error" class="iuf-error" role="alert">{{ error }}</p>
  </div>
</template>

<style scoped>
.iuf { display: flex; flex-direction: column; gap: 6px; }
.iuf-label { font-size: 12.5px; font-weight: 600; color: var(--text-ink); }
.iuf-input { display: none; }

.iuf-preview {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  border: 1px solid var(--border);
  border-radius: 10px;
  background: var(--bg-field);
}
.iuf-thumb {
  width: 44px;
  height: 44px;
  border-radius: 8px;
  object-fit: contain;
  background: var(--bg-surface);
  border: 1px solid var(--border);
  flex-shrink: 0;
}
.iuf-preview-text { flex: 1; min-width: 0; font-size: 13px; font-weight: 600; color: var(--text-ink); }

.iuf-btn {
  padding: 6px 12px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--bg-surface);
  color: var(--text-ink);
  font-size: 12px;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
}
.iuf-btn--ghost { background: transparent; color: var(--text-muted); }

.iuf-zone {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 18px 12px;
  border: 1.5px dashed var(--border);
  border-radius: 10px;
  background: var(--bg-field);
  color: var(--text-muted);
  font-family: inherit;
  cursor: pointer;
  transition: border-color 0.15s;
}
.iuf-zone:hover:not(:disabled) { border-color: var(--primary-text); }
.iuf-zone:disabled { cursor: not-allowed; opacity: 0.6; }
.iuf-zone--busy { cursor: progress; }
.iuf-zone-title { font-size: 13px; font-weight: 600; color: var(--text-ink); }
.iuf-zone-hint { font-size: 11.5px; color: var(--text-muted); }
.iuf-error { margin: 0; font-size: 12px; color: var(--danger); }

.iuf-spin { animation: iuf-rotate 0.9s linear infinite; }
@keyframes iuf-rotate { to { transform: rotate(360deg); } }
</style>
