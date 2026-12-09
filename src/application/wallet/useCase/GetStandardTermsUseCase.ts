import { inject, injectable } from 'inversify'

import walletTypes from '@/infrastructure/wallet/di/types'
import type { StandardTermsDraft, WalletRepository } from '@/domain/wallet/repository/WalletRepository'
import type UseCase from '@/application/common/useCase/UseCase'

export interface GetStandardTermsInput {
  orgId: string
  draft: StandardTermsDraft
}

/** Términos estándar de una wallet en edición (la API los arma con sus reglas). */
@injectable()
export default class GetStandardTermsUseCase implements UseCase<GetStandardTermsInput, string> {
  constructor(
    @inject(walletTypes.walletRepository)
    private readonly _walletRepository: WalletRepository,
  ) {}

  run({ orgId, draft }: GetStandardTermsInput): Promise<string> {
    return this._walletRepository.standardTerms(orgId, draft)
  }
}
