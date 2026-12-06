import { inject, injectable } from 'inversify'

import walletTypes from '@/infrastructure/wallet/di/types'
import type { WalletRepository } from '@/domain/wallet/repository/WalletRepository'
import type { Wallet } from '@/domain/wallet/entities/Wallet'
import type { WalletSettings } from '@/domain/wallet/entities/WalletSettings'
import type UseCase from '@/application/common/useCase/UseCase'

export interface UpdateWalletSettingsInput {
  orgId: string
  id: string
  changes: Partial<WalletSettings>
}

/** Guarda la configuración de escaneo y ganancias de una wallet. */
@injectable()
export default class UpdateWalletSettingsUseCase implements UseCase<UpdateWalletSettingsInput, Wallet> {
  constructor(
    @inject(walletTypes.walletRepository)
    private readonly _walletRepository: WalletRepository,
  ) {}

  run({ orgId, id, changes }: UpdateWalletSettingsInput): Promise<Wallet> {
    return this._walletRepository.updateSettings(orgId, id, changes)
  }
}
