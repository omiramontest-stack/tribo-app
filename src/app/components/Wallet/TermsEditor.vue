<script setup lang="ts">
import { computed, ref } from 'vue'
import type { WalletType } from '@/domain/wallet/entities/Wallet'
import {
  TERMS_TEMPLATES,
  bulletLine,
  buildTemplateTerms,
  clausesForType,
  countPlaceholders,
  type TermsClause,
  type TermsTemplate,
} from '@/app/config/termsTemplates'

/**
 * Editor de términos y condiciones del negocio. Sin texto propio la wallet usa los
 * estándar de su tipo; el negocio puede partir de ellos, de una plantilla de su giro o
 * agregar cláusulas frecuentes, y completar lo que va entre [corchetes].
 */
const terms = defineModel<string>({ required: true })
const props = defineProps<{
  walletType: WalletType
  /** Términos estándar de la wallet (los arma la API); no existen antes de crearla. */
  standardTerms?: string
}>()

const editing = ref(false)
/** Texto anterior a aplicar una plantilla, para poder deshacerla. */
const undoValue = ref<string | null>(null)

const showsStandard = computed(() => !!props.standardTerms && !terms.value.trim() && !editing.value)
const clauses = computed(() => clausesForType(props.walletType))
const pendingPlaceholders = computed(() => countPlaceholders(terms.value))

function startEditing(text: string) {
  undoValue.value = terms.value
  terms.value = text
  editing.value = true
}

function applyTemplate(template: TermsTemplate) {
  startEditing(buildTemplateTerms(template, props.standardTerms))
}

function undo() {
  if (undoValue.value === null) return
  terms.value = undoValue.value
  undoValue.value = null
}

function useStandard() {
  undoValue.value = terms.value
  terms.value = ''
  editing.value = false
}

const hasClause = (clause: TermsClause) => terms.value.includes(clause.text)

/** Agrega la cláusula como una línea más, o la quita si ya está. */
function toggleClause(clause: TermsClause) {
  if (hasClause(clause)) {
    terms.value = terms.value
      .split('\n')
      .filter(line => !line.includes(clause.text))
      .join('\n')
    return
  }
  const base = terms.value.trim() || (props.standardTerms ?? '')
  terms.value = [base, bulletLine(clause.text)].filter(Boolean).join('\n')
  editing.value = true
}
</script>

<template>
  <div class="te">
    <!-- Términos estándar (sin texto propio) -->
    <div v-if="showsStandard" class="te-standard">
      <span class="te-badge">Estándar</span>
      <p class="te-text">{{ standardTerms }}</p>
    </div>
    <textarea
      v-else
      v-model="terms"
      rows="8"
      class="field-input te-input"
      :placeholder="standardTerms ? 'Escribe tus términos…' : 'Si lo dejas vacío se usan términos estándar para este tipo de wallet.'"
    />

    <p v-if="pendingPlaceholders" class="te-warn" role="status">
      Completa {{ pendingPlaceholders }} {{ pendingPlaceholders === 1 ? 'dato' : 'datos' }} entre [corchetes] antes de guardar.
    </p>

    <div class="te-actions">
      <button v-if="showsStandard" type="button" class="te-link" @click="startEditing(standardTerms ?? '')">
        Personalizar términos
      </button>
      <button v-else-if="standardTerms && terms.trim()" type="button" class="te-link" @click="useStandard">
        Volver a los términos estándar
      </button>
      <button v-if="undoValue !== null" type="button" class="te-link te-link--muted" @click="undo">Deshacer</button>
    </div>

    <div class="te-group">
      <span class="te-group-label">Plantillas por giro</span>
      <div class="te-chips">
        <button
          v-for="template in TERMS_TEMPLATES"
          :key="template.id"
          type="button"
          class="te-chip"
          @click="applyTemplate(template)"
        >{{ template.label }}</button>
      </div>
    </div>

    <div class="te-group">
      <span class="te-group-label">Agregar cláusula</span>
      <div class="te-chips">
        <button
          v-for="clause in clauses"
          :key="clause.id"
          type="button"
          class="te-chip"
          :class="{ 'te-chip--on': hasClause(clause) }"
          :aria-pressed="hasClause(clause)"
          :title="clause.text"
          @click="toggleClause(clause)"
        >{{ hasClause(clause) ? '✓ ' : '+ ' }}{{ clause.label }}</button>
      </div>
    </div>

    <p class="te-hint">
      Son una referencia: revísalas y ajústalas a tu negocio. Los términos aparecen en el reverso del pase y en la página del cliente.
    </p>
  </div>
</template>

<style scoped>
.te { display: flex; flex-direction: column; gap: 10px; }
.te-standard {
  padding: 12px 14px;
  border-radius: 10px;
  border: 1.5px dashed var(--border);
  background: var(--bg-field);
}
.te-badge {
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
.te-text { margin: 0; font-size: 12.5px; line-height: 1.55; color: var(--text-medium); white-space: pre-line; }
.te-input { resize: vertical; line-height: 1.55; }
.te-warn {
  margin: 0;
  padding: 8px 10px;
  border-radius: 8px;
  background: var(--amber-bg);
  font-size: 12px;
  color: var(--text-ink);
}

.te-actions { display: flex; gap: 14px; }
.te-link {
  padding: 0;
  border: none;
  background: none;
  font: inherit;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--primary-text);
  cursor: pointer;
}
.te-link:hover { text-decoration: underline; }
.te-link--muted { color: var(--text-muted); }

.te-group { display: flex; flex-direction: column; gap: 6px; }
.te-group-label {
  font-size: 10.5px;
  font-weight: 700;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.06em;
}
.te-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.te-chip {
  height: 28px;
  padding: 0 11px;
  border-radius: 999px;
  border: 1.5px solid var(--border);
  background: var(--bg-surface);
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-medium);
  cursor: pointer;
  transition: border-color 0.15s, background 0.15s, color 0.15s;
}
.te-chip:hover { border-color: var(--primary); }
.te-chip--on { border-color: var(--primary); background: var(--primary-bg, var(--bg-subtle)); color: var(--primary-text); }

.te-hint { margin: 0; font-size: 11px; color: var(--text-faint); line-height: 1.45; }
</style>
