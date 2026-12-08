import 'reflect-metadata'
import { injectable } from 'inversify'

import type { PassRepository, PassAction, PassWithWalletRaw, CashbackTransaction, ApplyActionOptions, ApplyActionResult, PaginationMeta, PassStatusFilter } from '@/domain/pass/repository/PassRepository'
import type { PassExpiryExtension } from '@/domain/pass/passExpiry'
import type { Pass, PassStatus } from '@/domain/pass/entities/Pass'
import type { PassDownloadLink, PassDownloadLinkStatus } from '@/domain/pass/entities/PassDownloadLink'
import { apiClient, ApiError } from '@/infrastructure/http/ApiClient'

@injectable()
export class PassHttpRepository implements PassRepository {
  async findByToken(token: string, dl?: string): Promise<PassWithWalletRaw | null> {
    const url = dl ? `/passes/w/${token}?dl=${encodeURIComponent(dl)}` : `/passes/w/${token}`
    try {
      return await apiClient.get<PassWithWalletRaw>(url)
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) return null
      throw e
    }
  }

  async findByWalletId(walletId: string, page = 1, search = '', status: PassStatusFilter = 'active'): Promise<{ data: Pass[]; meta: PaginationMeta }> {
    const params = new URLSearchParams({ page: String(page), limit: '20' })
    if (status !== 'all') params.set('status', status)
    if (search.trim()) params.set('search', search.trim())
    return apiClient.get<{ data: Pass[]; meta: PaginationMeta }>(`/wallets/${walletId}/passes?${params}`)
  }

  async findScanned(walletId: string, page = 1, limit = 20): Promise<{ data: Pass[]; meta: PaginationMeta }> {
    return apiClient.get<{ data: Pass[]; meta: PaginationMeta }>(`/wallets/${walletId}/passes/scanned?page=${page}&limit=${limit}`)
  }

  async save(pass: Pass): Promise<Pass> {
    return apiClient.post<Pass>(`/wallets/${pass.walletId}/passes`, {
      firstName: pass.firstName,
      lastName: pass.lastName,
      phone: pass.phone,
      ...(pass.email ? { email: pass.email } : {}),
      ...(pass.photoUrl ? { photoUrl: pass.photoUrl } : {}),
      ...(pass.data.type === 'giftcard' ? { initialBalance: pass.data.initialBalance } : {}),
    })
  }

  async update(pass: Pass): Promise<Pass> {
    const result = await apiClient.patch<{ pass: Pass; wallet: unknown }>(`/passes/${pass.token}`, {
      action: pass.data.type === 'stamps'
        ? 'add_stamp'
        : pass.data.type === 'points'
          ? 'add_points'
          : 'renew_membership',
    })
    return result.pass
  }

  async applyAction(token: string, action: PassAction, options?: ApplyActionOptions): Promise<ApplyActionResult> {
    const result = await apiClient.patch<{ pass: Pass; wallet: unknown; expiryExtended?: PassExpiryExtension | null }>(`/passes/${token}`, {
      action,
      ...(options?.amount !== undefined ? { amount: options.amount } : {}),
      ...(options?.purchaseAmount !== undefined ? { purchaseAmount: options.purchaseAmount } : {}),
      ...(options?.cashbackPercent !== undefined ? { cashbackPercent: options.cashbackPercent } : {}),
      ...(options?.description !== undefined ? { description: options.description } : {}),
    })
    return { pass: result.pass, expiryExtended: result.expiryExtended ?? null }
  }

  async getTransactions(token: string): Promise<CashbackTransaction[]> {
    return apiClient.get<CashbackTransaction[]>(`/passes/${token}/transactions`)
  }

  async delete(token: string): Promise<void> {
    await apiClient.delete(`/passes/${token}`)
  }

  async renew(token: string): Promise<Pass> {
    return apiClient.post<Pass>(`/passes/${token}/renew`)
  }

  async unarchive(token: string): Promise<Pass> {
    return apiClient.post<Pass>(`/passes/${token}/unarchive`)
  }

  async createDownloadLink(token: string): Promise<PassDownloadLink> {
    return apiClient.post<PassDownloadLink>(`/passes/${token}/download-link`)
  }

  async getDownloadLinkStatus(token: string, linkToken: string): Promise<{ status: PassDownloadLinkStatus; expiresAt: string }> {
    return apiClient.get(`/passes/${token}/download-link/${encodeURIComponent(linkToken)}`)
  }
}
