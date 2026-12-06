<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useSupportStore } from '@/app/stores/support/SupportStore'

const router = useRouter()
const supportStore = useSupportStore()

const now = ref(Date.now())
const exiting = ref(false)
let timer: ReturnType<typeof setInterval> | null = null

const minutesLeft = computed(() => {
  const expiresAt = supportStore.session?.expiresAt
  if (!expiresAt) return 0
  return Math.max(0, Math.ceil((new Date(expiresAt).getTime() - now.value) / 60_000))
})

/** Recarga completa: garantiza que ningún store conserve datos del cliente. */
async function exitSupport() {
  if (exiting.value) return
  exiting.value = true
  try {
    await supportStore.end()
  } finally {
    window.location.assign(router.resolve({ name: 'Support' }).href)
  }
}

onMounted(() => {
  // Sin sesión no hay nada que expirar: nunca salir/redirigir fuera del modo soporte.
  if (!supportStore.session) return
  timer = setInterval(() => {
    now.value = Date.now()
    if (supportStore.session && minutesLeft.value === 0) exitSupport()
  }, 30_000)
})
onUnmounted(() => { if (timer) clearInterval(timer) })
</script>

<template>
  <div v-if="supportStore.session" class="support-banner" role="status">
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink: 0;">
      <circle cx="12" cy="12" r="10" /><circle cx="12" cy="12" r="4" />
      <path d="M4.93 4.93l4.24 4.24M14.83 14.83l4.24 4.24M14.83 9.17l4.24-4.24M4.93 19.07l4.24-4.24" />
    </svg>
    <span class="support-banner-text">
      <strong>Modo soporte</strong>
      · Viendo como <strong>{{ supportStore.session.targetEmail }}</strong>
      <span class="hide-sm">· {{ supportStore.session.organizationName }}</span>
      · {{ supportStore.isReadOnly ? 'Solo lectura' : 'Acceso completo' }}
      · {{ minutesLeft }} min
    </span>
    <button class="support-banner-exit" :disabled="exiting" @click="exitSupport">
      {{ exiting ? 'Saliendo…' : 'Salir' }}
    </button>
  </div>
</template>

<style scoped>
/* Por encima de los modales del layout (z-index 9500) para que siempre se pueda salir. */
.support-banner {
  position: relative;
  z-index: 9700;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 16px;
  font-size: 13px;
  background: #7c3aed;
  color: #fff;
}
.support-banner-text {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.support-banner-exit {
  flex-shrink: 0;
  padding: 5px 14px;
  border-radius: 7px;
  border: none;
  background: #fff;
  color: #5b21b6;
  font-size: 12px;
  font-weight: 700;
  font-family: inherit;
  cursor: pointer;
}
.support-banner-exit:disabled { opacity: 0.6; cursor: default; }
@media (max-width: 640px) {
  .hide-sm { display: none; }
}
</style>
