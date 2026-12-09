import 'reflect-metadata'
import { injectable } from 'inversify'

import type { WalletSettings } from '@/domain/wallet/entities/WalletSettings'
import type { StandardTermsDraft, WalletRepository } from '@/domain/wallet/repository/WalletRepository'
import type { Wallet } from '@/domain/wallet/entities/Wallet'
import type { UpdateWalletDto } from '@/application/wallet/dto/UpdateWalletDto'
import { apiClient, ApiError } from '@/infrastructure/http/ApiClient'

@injectable()
export class WalletHttpRepository implements WalletRepository {
  async findAll(orgId: string): Promise<Wallet[]> {
    return apiClient.get<Wallet[]>(`/organizations/${orgId}/wallets`)
  }

  async findById(orgId: string, id: string): Promise<Wallet | null> {
    try {
      return await apiClient.get<Wallet>(`/organizations/${orgId}/wallets/${id}`)
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) return null
      throw e
    }
  }

  async save(orgId: string, wallet: Wallet): Promise<Wallet> {
    const { id: _id, createdAt: _createdAt, ...body } = wallet
    return apiClient.post<Wallet>(`/organizations/${orgId}/wallets`, body)
  }

  async update(orgId: string, id: string, dto: UpdateWalletDto): Promise<Wallet> {
    return apiClient.put<Wallet>(`/organizations/${orgId}/wallets/${id}`, dto)
  }

  async updateSettings(orgId: string, id: string, changes: Partial<WalletSettings>): Promise<Wallet> {
    return apiClient.patch<Wallet>(`/organizations/${orgId}/wallets/${id}/settings`, changes)
  }

  async delete(orgId: string, id: string): Promise<void> {
    await apiClient.delete(`/organizations/${orgId}/wallets/${id}`)
  }

  async standardTerms(orgId: string, draft: StandardTermsDraft): Promise<string> {
    const { standardTerms } = await apiClient.post<{ standardTerms: string }>(`/organizations/${orgId}/wallets/standard-terms`, draft)
    return standardTerms
  }
}
