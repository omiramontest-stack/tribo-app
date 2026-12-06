import type { Pass, PassStatus } from '@/domain/pass/entities/Pass'
import type { Wallet } from '@/domain/wallet/entities/Wallet'
import type { PassDownloadLink, PassDownloadLinkStatus } from '@/domain/pass/entities/PassDownloadLink'

export type PassAction = 'add_stamp' | 'add_points' | 'renew_membership' | 'add_cashback' | 'subtract_cashback' | 'use_bundle' | 'add_giftcard' | 'subtract_giftcard' | 'redeem_coupon'

export interface CashbackTransaction {
  id: string
  passId: string
  purchaseAmount: number
  cashbackPercent: number
  cashbackAmount: number
  description: string | null
  createdAt: string
}

export interface ApplyActionOptions {
  amount?: number
  purchaseAmount?: number
  cashbackPercent?: number
  description?: string
}

export interface PassWithWalletRaw {
  pass: Pass
  wallet: Wallet
}

export interface PaginationMeta {
  total: number
  page: number
  limit: number
  totalPages: number
}

export interface PassRepository {
  findByToken(token: string, dl?: string): Promise<PassWithWalletRaw | null>
  findByWalletId(walletId: string, page?: number, search?: string, status?: PassStatus): Promise<{ data: Pass[]; meta: PaginationMeta }>
  findScanned(walletId: string, page?: number): Promise<{ data: Pass[]; meta: PaginationMeta }>
  save(pass: Pass): Promise<Pass>
  update(pass: Pass): Promise<Pass>
  applyAction(token: string, action: PassAction, options?: ApplyActionOptions): Promise<Pass>
  getTransactions(token: string): Promise<CashbackTransaction[]>
  delete(token: string): Promise<void>
  renew(token: string): Promise<Pass>
  unarchive(token: string): Promise<Pass>
  createDownloadLink(token: string): Promise<PassDownloadLink>
  getDownloadLinkStatus(token: string, linkToken: string): Promise<{ status: PassDownloadLinkStatus; expiresAt: string }>
}

export type { PassStatus }
