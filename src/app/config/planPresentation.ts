import type { BillingPlan, BillingStatus } from '@/app/stores/billing/BillingStore'
import type { PlanUsage } from '@/domain/billing/entities/PlanUsage'
import type { SharedPlan } from '@/domain/billing/entities/SharedPlan'
import { formatBusinessCount } from '@/domain/billing/entities/SharedPlan'

/** Lo que un plan ofrece, en el orden en que se compara. */
export interface PlanFeature {
  label: string
  included: boolean
  /** Diferencia clave frente al plan anterior: se resalta. */
  highlight?: boolean
}

const PLAN_TAGLINES: Record<string, string> = {
  trial: 'Prueba todo sin compromiso.',
  base: 'Para un negocio que arranca su programa de lealtad.',
  pro: 'Para crecer: varios negocios, campañas y analítica completa.',
}

/** Plan que se recomienda a quien aún no tiene el más completo. */
export const RECOMMENDED_PLAN_SLUG = 'pro'

export function planTagline(plan: BillingPlan): string {
  return PLAN_TAGLINES[plan.slug] ?? ''
}

export function planFeatures(plan: BillingPlan): PlanFeature[] {
  const businesses = plan.maxOrganizations ?? 1
  const multiBusiness = businesses > 1
  return [
    {
      label: multiBusiness
        ? `${plan.maxWallets} wallets compartidas entre tus negocios`
        : `${plan.maxWallets} wallets`,
      included: true,
    },
    {
      label: multiBusiness ? `Hasta ${formatBusinessCount(businesses)} con un solo pago` : '1 negocio',
      included: true,
      highlight: multiBusiness,
    },
    { label: plan.maxPasses === null ? 'Clientes y pases ilimitados' : `${plan.maxPasses.toLocaleString('es-MX')} pases`, included: true },
    { label: 'Campañas por email', included: plan.emailCampaigns },
    { label: 'Campañas por SMS (con créditos)', included: plan.smsCampaigns },
    { label: plan.analyticsLevel === 'full' ? 'Analítica completa y ganancias' : 'Analítica básica', included: plan.analyticsLevel !== 'none', highlight: plan.analyticsLevel === 'full' },
    { label: 'Zonas de notificación por ubicación', included: (plan.geofencesPerWallet ?? 0) > 0 },
    { label: 'Pases sin la marca TriboWallet', included: plan.removeBranding === true },
  ]
}

export type PlanCtaKind = 'current' | 'upgrade' | 'downgrade' | 'choose' | 'managed'

export interface PlanCta {
  kind: PlanCtaKind
  label: string
  disabled: boolean
}

/** Qué puede hacer el negocio con cada plan de la comparación. */
export function planCta(plan: BillingPlan, status: BillingStatus | null, includedInSharedPlan: boolean): PlanCta {
  const current = status?.plan
  const hasPaidPlan = !!current && current.slug !== 'trial' && (status?.isActive || !!status?.gracePeriod)
  if (includedInSharedPlan) return { kind: 'managed', label: 'Lo administra el negocio que paga', disabled: true }
  if (hasPaidPlan && current?.slug === plan.slug) return { kind: 'current', label: 'Tu plan actual', disabled: true }
  if (!hasPaidPlan) return { kind: 'choose', label: `Elegir ${plan.name}`, disabled: false }
  return plan.price > (current?.price ?? 0)
    ? { kind: 'upgrade', label: `Subir a ${plan.name}`, disabled: false }
    : { kind: 'downgrade', label: `Cambiar a ${plan.name}`, disabled: false }
}

/**
 * Qué pasa al bajar a `plan` con el uso actual: nada se borra, pero si se excede el
 * nuevo límite no se podrá crear/agregar más. `null` si el uso cabe en el plan.
 */
export function downgradeImpact(plan: BillingPlan, usage: PlanUsage | undefined, sharedPlan: SharedPlan | null): string | null {
  const notes: string[] = []
  const businesses = sharedPlan?.used ?? 1
  const maxBusinesses = plan.maxOrganizations ?? 1
  if (businesses > maxBusinesses) notes.push(`tienes ${formatBusinessCount(businesses)} y ${plan.name} incluye ${maxBusinesses}`)
  const wallets = usage?.wallets.used ?? 0
  if (wallets > plan.maxWallets) notes.push(`usas ${wallets} wallets y ${plan.name} incluye ${plan.maxWallets}`)
  if (!notes.length) return null
  return `Al cambiar: ${notes.join(' y ')}. Lo que ya tienes sigue funcionando, pero no podrás crear más.`
}
