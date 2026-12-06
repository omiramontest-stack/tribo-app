<script setup lang="ts">
import type { LegalDocument } from '@/app/content/legal/types'
import { LEGAL_ENTITY, LEGAL_HAS_PLACEHOLDERS, formatLegalDate } from '@/app/config/legal'

/** Página pública de un documento legal: índice con anclas, secciones y documento relacionado. */
defineProps<{
  document: LegalDocument
  related: { label: string; routeName: string }
}>()

/** El aviso de datos pendientes solo se muestra en desarrollo. */
const showPlaceholderWarning = import.meta.env.DEV && LEGAL_HAS_PLACEHOLDERS
const effectiveDate = formatLegalDate()
</script>

<template>
  <div class="ldp">
    <header class="ldp-top">
      <RouterLink to="/" class="ldp-brand">{{ LEGAL_ENTITY.brand }}</RouterLink>
      <RouterLink :to="{ name: related.routeName }" class="ldp-related">{{ related.label }}</RouterLink>
    </header>

    <main class="ldp-main">
      <p v-if="showPlaceholderWarning" class="ldp-warning" role="note">
        Hay datos legales pendientes (valores entre corchetes). Complétalos en <code>src/app/config/legal.ts</code>.
      </p>

      <h1 class="ldp-title">{{ document.title }}</h1>
      <p class="ldp-date">Última actualización: {{ effectiveDate }}</p>
      <p class="ldp-summary">{{ document.summary }}</p>

      <nav class="ldp-toc" aria-label="Contenido">
        <p class="ldp-toc-title">Contenido</p>
        <ol>
          <li v-for="section in document.sections" :key="section.id">
            <a :href="`#${section.id}`">{{ section.title }}</a>
          </li>
        </ol>
      </nav>

      <section v-for="section in document.sections" :id="section.id" :key="section.id" class="ldp-section">
        <h2>{{ section.title }}</h2>
        <template v-for="(block, i) in section.blocks" :key="i">
          <p v-if="typeof block === 'string'">{{ block }}</p>
          <ul v-else>
            <li v-for="item in block.list" :key="item">{{ item }}</li>
          </ul>
        </template>
      </section>
    </main>
  </div>
</template>

<style scoped>
.ldp { min-height: 100dvh; background: var(--bg-page); color: var(--text-ink); }
.ldp-top {
  position: sticky;
  top: env(safe-area-inset-top, 0px);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 14px max(16px, calc((100% - 760px) / 2));
  background: var(--bg-surface);
  border-bottom: 1px solid var(--border);
  z-index: 1;
}
.ldp-brand { font-weight: 800; font-size: 16px; color: var(--primary-text); text-decoration: none; }
.ldp-related { font-size: 13px; font-weight: 600; color: var(--text-medium); }

.ldp-main { max-width: 760px; margin: 0 auto; padding: 32px 16px 64px; line-height: 1.65; font-size: 14.5px; }
.ldp-warning { padding: 10px 14px; border-radius: 10px; background: var(--amber-bg); color: var(--text-medium); font-size: 13px; }
.ldp-title { font-size: 28px; line-height: 1.2; margin: 0 0 6px; letter-spacing: -0.02em; }
.ldp-date { margin: 0 0 16px; font-size: 13px; color: var(--text-muted); }
.ldp-summary { color: var(--text-medium); }

.ldp-toc { margin: 24px 0 32px; padding: 16px 20px; border-radius: 12px; background: var(--bg-surface); border: 1px solid var(--border); }
.ldp-toc-title { margin: 0 0 6px; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-muted); }
.ldp-toc ol { margin: 0; padding-left: 0; list-style: none; columns: 2 220px; column-gap: 24px; }
.ldp-toc li { margin: 2px 0; break-inside: avoid; }
.ldp-toc a { color: var(--primary-text); text-decoration: none; font-size: 13.5px; }
.ldp-toc a:hover { text-decoration: underline; }

.ldp-section { scroll-margin-top: 72px; margin-bottom: 28px; }
.ldp-section h2 { font-size: 17px; margin: 0 0 8px; }
.ldp-section p { margin: 0 0 10px; color: var(--text-medium); }
.ldp-section ul { margin: 0 0 10px; padding-left: 20px; color: var(--text-medium); }
.ldp-section li { margin: 4px 0; }
</style>
