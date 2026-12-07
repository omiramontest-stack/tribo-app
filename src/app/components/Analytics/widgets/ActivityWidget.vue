<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import ActivityRow from '@/app/components/Analytics/ActivityRow.vue'
import { useActivityFeed } from '@/app/composables/useActivityFeed'
import { customerPassRoute } from '@/app/utils/customerRoute'
import type { ActivityItem } from '@/domain/analytics/entities/ActivityItem'

/** Últimos eventos en vivo; clic en uno abre el pase del cliente. */
const emit = defineEmits<{ openHistory: [] }>()

const PREVIEW_SIZE = 6
const SKELETON_ROWS = 4

const router = useRouter()
const feed = useActivityFeed({ pageSize: PREVIEW_SIZE, active: ref(true) })

function openPass(item: ActivityItem) {
  router.push(customerPassRoute({ walletId: item.walletId, name: `${item.customerFirstName} ${item.customerLastName}`.trim() }))
}
</script>

<template>
  <div class="aw">
    <button v-if="feed.newCount.value > 0" type="button" class="aw-new" @click="feed.reload">
      Hay actividad nueva · actualizar
    </button>

    <div v-if="feed.loading.value && !feed.items.value.length" class="aw-skeletons" aria-busy="true">
      <div v-for="i in SKELETON_ROWS" :key="i" class="aw-skeleton" />
    </div>
    <p v-else-if="!feed.items.value.length" class="aw-empty">Aún no hay actividad.</p>
    <div v-else class="aw-list">
      <ActivityRow v-for="item in feed.items.value" :key="item.id" :item="item" compact @open="openPass" />
    </div>

    <button type="button" class="aw-history" @click="emit('openHistory')">
      Ver historial completo →
    </button>
  </div>
</template>

<style scoped>
.aw { display: flex; flex-direction: column; gap: 8px; height: 100%; }
.aw-list { display: flex; flex-direction: column; margin: 0 -10px; }
.aw-new { align-self: flex-start; padding: 6px 12px; border: none; border-radius: 999px; background: var(--primary-light); color: var(--primary-text); font: inherit; font-size: 12px; font-weight: 700; cursor: pointer; }
.aw-empty { margin: 0; padding: 24px 0; text-align: center; font-size: 13px; color: var(--text-muted); }
.aw-skeletons { display: flex; flex-direction: column; gap: 8px; }
.aw-skeleton { height: 42px; border-radius: 10px; background: linear-gradient(90deg, var(--bg-page) 0%, var(--bg-subtle) 50%, var(--bg-page) 100%); background-size: 200% 100%; animation: aw-shimmer 1.2s linear infinite; }
.aw-history { margin-top: auto; align-self: flex-start; padding: 6px 0; border: none; background: none; font: inherit; font-size: 13px; font-weight: 700; color: var(--primary-text); cursor: pointer; }
.aw-history:hover { text-decoration: underline; }
@keyframes aw-shimmer { to { background-position: -200% 0; } }
@media (prefers-reduced-motion: reduce) { .aw-skeleton { animation: none; } }
</style>
