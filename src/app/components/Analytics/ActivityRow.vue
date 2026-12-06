<script setup lang="ts">
import { computed } from 'vue'
import { ACTIVITY_KIND_STYLES } from '@/app/config/activityKinds'
import { formatFullDateTime, formatTime } from '@/app/utils/activityDates'
import type { ActivityItem } from '@/domain/analytics/entities/ActivityItem'

/** Un evento del historial. Clic → abre el pase del cliente en su wallet. */
const props = defineProps<{ item: ActivityItem; compact?: boolean }>()
const emit = defineEmits<{ open: [item: ActivityItem] }>()

const style = computed(() => ACTIVITY_KIND_STYLES[props.item.type])
const customer = computed(() => `${props.item.customerFirstName} ${props.item.customerLastName}`.trim())

const actorLabel = computed(() => {
  const { actor } = props.item
  if (actor.kind === 'support') return 'Soporte Tribo'
  if (actor.kind === 'system') return null
  return actor.email
})
</script>

<template>
  <button
    type="button"
    class="ar"
    :class="{ 'ar--compact': compact }"
    :title="`Ver el pase de ${customer}`"
    @click="emit('open', item)"
  >
    <span class="ar-icon" :style="{ background: style.bg, color: style.color }" aria-hidden="true">
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" v-html="style.icon" />
    </span>

    <span class="ar-body">
      <span class="ar-line">
        <span class="ar-title">{{ item.title }}</span>
        <span class="ar-customer">· {{ customer }}</span>
      </span>
      <span v-if="item.detail" class="ar-detail">{{ item.detail }}</span>
      <span v-if="!compact" class="ar-meta">
        {{ item.walletName }}<template v-if="item.tierLevel"> · Nivel {{ item.tierLevel }}</template>
        <template v-if="actorLabel">
          · <span :class="{ 'ar-support': item.actor.kind === 'support' }">{{ actorLabel }}</span>
        </template>
      </span>
    </span>

    <time class="ar-time" :datetime="item.createdAt" :title="formatFullDateTime(item.createdAt)">
      {{ formatTime(item.createdAt) }}
    </time>
  </button>
</template>

<style scoped>
.ar {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  width: 100%;
  padding: 12px 14px;
  border: none;
  border-radius: 10px;
  background: transparent;
  text-align: left;
  font-family: inherit;
  cursor: pointer;
  transition: background 0.12s;
}
.ar:hover, .ar:focus-visible { background: var(--bg-page); outline: none; }
.ar:focus-visible { box-shadow: 0 0 0 2px var(--primary-light); }

.ar-icon {
  width: 38px;
  height: 38px;
  border-radius: 11px;
  display: grid;
  place-items: center;
  flex-shrink: 0;
}
.ar-body { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.ar-line { display: flex; gap: 4px; min-width: 0; font-size: 14px; }
.ar-title { font-weight: 600; color: var(--text-ink); white-space: nowrap; }
.ar-customer { color: var(--text-medium); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ar-detail { font-size: 13px; color: var(--text-medium); }
.ar-meta { font-size: 12px; color: var(--text-faint); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ar-support { color: var(--amber); font-weight: 600; }
.ar-time { font-size: 12px; color: var(--text-faint); white-space: nowrap; flex-shrink: 0; padding-top: 2px; font-variant-numeric: tabular-nums; }

.ar--compact { padding: 8px 10px; gap: 12px; }
.ar--compact .ar-icon { width: 30px; height: 30px; border-radius: 9px; }
.ar--compact .ar-line { font-size: 13px; }
.ar--compact .ar-detail { font-size: 12px; }
.ar--compact .ar-time { font-size: 11.5px; }
</style>
