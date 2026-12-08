import type { Router } from 'vue-router'
import { useAuthStore } from '@/app/stores/auth/AuthStore'
import { useOrganizationStore } from '@/app/stores/organization/OrganizationStore'
import { useSupportStore } from '@/app/stores/support/SupportStore'
import { isAddBusinessQuery } from '@/app/config/onboardingMode'

/** Rutas visibles para cualquiera, con o sin sesión, sin redirecciones (onboarding, org…). */
const ALWAYS_PUBLIC_ROUTES = new Set([
  'PassView',
  'LinkExpired',
  'ForgotPassword',
  'ResetPassword',
  'GoogleCallback',
  'Terms',
  'Privacy',
])

export function useAuthGuard(router: Router) {
  router.beforeEach(async (to, _from, next) => {
    if (typeof to.name === 'string' && ALWAYS_PUBLIC_ROUTES.has(to.name)) return next()

    const authStore = useAuthStore()
    const orgStore = useOrganizationStore()
    const supportStore = useSupportStore()

    if (to.meta.requiresAuth && !authStore.isAuthenticated) {
      return next({ name: 'Login' })
    }

    if (authStore.isAuthenticated) {
      if (!supportStore.loaded) await supportStore.load()

      // Panel de soporte: solo empleados de Tribo, no depende de tener organización propia.
      if (to.meta.requiresStaff) {
        return supportStore.isStaff ? next() : next({ name: 'Dashboard' })
      }

      if (!orgStore.initialized) {
        const supportSession = supportStore.session
        if (supportSession) {
          // La sesión de soporte ya trae la organización: no se llama a /auth/switch-org.
          orgStore.lockToOrganization(supportSession.organizationId)
          await orgStore.fetchMyOrganizations()
        } else {
          await orgStore.fetchMyOrganizations()
          const activeOrg = orgStore.activeOrg
          if (activeOrg) await authStore.switchOrg(activeOrg)
        }
      }

      const hasOrg = orgStore.organizations.length > 0

      if (to.name === 'Onboarding') {
        // Con negocio ya creado solo se entra para agregar otro (desde el selector de negocios).
        return hasOrg && !isAddBusinessQuery(to.query) ? next({ name: 'Dashboard' }) : next()
      }

      if (to.name === 'Login') {
        return next({ name: hasOrg ? 'Dashboard' : 'Onboarding' })
      }

      if (to.meta.requiresAuth && !hasOrg) {
        return next({ name: 'Onboarding' })
      }
    }

    next()
  })
}
