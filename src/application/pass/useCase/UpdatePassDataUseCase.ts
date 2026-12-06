import { inject, injectable } from 'inversify'

import walletTypes from '@/infrastructure/wallet/di/types'
import passTypes from '@/infrastructure/pass/di/types'
import type { WalletRepository } from '@/domain/wallet/repository/WalletRepository'
import type { PassRepository } from '@/domain/pass/repository/PassRepository'
import type UseCase from '@/application/common/useCase/UseCase'
import type { UpdatePassDataDto } from '@/application/pass/dto/UpdatePassDataDto'
import type { PassWithWallet } from '@/application/pass/useCase/GetPassByTokenUseCase'
import { PassHandlerError } from '@/application/pass/error/PassHandlerError'
import { PassErrorCodes } from '@/application/pass/error/enum/PassErrorCodes'
import type { PassExpiryExtension } from '@/domain/pass/passExpiry'

export interface UpdatePassDataResult extends PassWithWallet {
  /** La visita reactivó un pase caducado (el escáner se lo avisa al negocio). */
  expiryExtended: PassExpiryExtension | null
}

@injectable()
export default class UpdatePassDataUseCase implements UseCase<UpdatePassDataDto, UpdatePassDataResult> {
  constructor(
    @inject(walletTypes.walletRepository)
    private readonly _walletRepository: WalletRepository,
    @inject(passTypes.passRepository)
    private readonly _passRepository: PassRepository,
  ) {}

  async run(dto: UpdatePassDataDto): Promise<UpdatePassDataResult> {
    const { pass: updatedPass, expiryExtended } = await this._passRepository.applyAction(dto.token, dto.action, {
      amount: dto.amount,
      purchaseAmount: dto.purchaseAmount,
      cashbackPercent: dto.cashbackPercent,
      description: dto.description,
    })

    const wallet = await this._walletRepository.findById(dto.orgId, updatedPass.walletId)
    if (!wallet) throw new PassHandlerError(PassErrorCodes.WALLET_NOT_FOUND, 'Wallet not found')

    return { pass: updatedPass, wallet, expiryExtended }
  }
}
