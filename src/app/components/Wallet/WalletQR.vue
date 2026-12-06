<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import QRCode from 'qrcode'

const props = withDefaults(defineProps<{ url: string; size?: number }>(), { size: 180 })

const canvas = ref<HTMLCanvasElement | null>(null)

async function render() {
  if (!canvas.value || !props.url) return
  await QRCode.toCanvas(canvas.value, props.url, {
    width: props.size,
    margin: 1,
    // Corrección media: tolera pantallas con reflejos o el QR un poco borroso al escanear.
    errorCorrectionLevel: 'M',
    color: { dark: '#000000', light: '#ffffff' },
  })
}

onMounted(render)
watch(() => [props.url, props.size], render)
</script>

<template>
  <canvas ref="canvas" class="rounded-lg" />
</template>
