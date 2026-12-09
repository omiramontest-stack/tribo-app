import { ref, watch, type Ref } from 'vue'
import type { WalletRules } from '@/domain/wallet/entities/WalletRules'
import { useWalletStore } from '@/app/stores/wallet/WalletStore'

/** Espera tras el último cambio antes de pedir los términos (se escribe rápido). */
const STANDARD_TERMS_DEBOUNCE_MS = 400

/**
 * Términos estándar de la wallet que se está creando o editando, actualizados al
 * cambiar el nombre o las reglas. Si la API falla se conserva el último valor.
 */
export function useStandardTerms(businessName: Ref<string>, rules: Ref<WalletRules>, initial?: string) {
  const walletStore = useWalletStore()
  const standardTerms = ref<string | undefined>(initial)
  let timer: ReturnType<typeof setTimeout> | null = null
  let request = 0

  async function refresh() {
    const name = businessName.value.trim()
    if (!name) return
    const current = ++request
    try {
      const terms = await walletStore.standardTerms({ businessName: name, rules: rules.value })
      if (current === request) standardTerms.value = terms
    } catch {
      // Sin red o reglas incompletas: la vista previa sigue con los términos anteriores.
    }
  }

  watch([businessName, rules], () => {
    if (timer) clearTimeout(timer)
    timer = setTimeout(refresh, STANDARD_TERMS_DEBOUNCE_MS)
  }, { deep: true, immediate: !initial })

  return { standardTerms }
}
