import type { RouteLocationRaw } from 'vue-router'

/** Abre la wallet del cliente con su nombre ya buscado (su pase queda a la vista). */
export function customerPassRoute(customer: { walletId: string; name: string }): RouteLocationRaw {
  return { name: 'WalletDetail', params: { id: customer.walletId }, query: { q: customer.name } }
}
