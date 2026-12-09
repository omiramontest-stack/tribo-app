import { ContainerModule } from 'inversify'
import type { interfaces } from 'inversify'

import walletTypes from '@/infrastructure/wallet/di/types'
import type { WalletRepository } from '@/domain/wallet/repository/WalletRepository'
import type { Wallet } from '@/domain/wallet/entities/Wallet'
import type UseCase from '@/application/common/useCase/UseCase'
import type { CreateWalletDto } from '@/application/wallet/dto/CreateWalletDto'

import { WalletHttpRepository } from '@/infrastructure/wallet/repository/WalletHttpRepository'
import CreateWalletUseCase from '@/application/wallet/useCase/CreateWalletUseCase'
import UpdateWalletUseCase from '@/application/wallet/useCase/UpdateWalletUseCase'
import UpdateWalletSettingsUseCase from '@/application/wallet/useCase/UpdateWalletSettingsUseCase'
import GetWalletsUseCase from '@/application/wallet/useCase/GetWalletsUseCase'
import GetWalletByIdUseCase from '@/application/wallet/useCase/GetWalletByIdUseCase'
import DeleteWalletUseCase from '@/application/wallet/useCase/DeleteWalletUseCase'
import GetStandardTermsUseCase from '@/application/wallet/useCase/GetStandardTermsUseCase'

export default new ContainerModule((bind: interfaces.Bind) => {
  bind<WalletRepository>(walletTypes.walletRepository).to(WalletHttpRepository)
  bind<UseCase<CreateWalletDto, Wallet>>(walletTypes.createWalletUseCase).to(CreateWalletUseCase)
  bind(walletTypes.updateWalletUseCase).to(UpdateWalletUseCase)
  bind(walletTypes.updateWalletSettingsUseCase).to(UpdateWalletSettingsUseCase)
  bind(walletTypes.getWalletsUseCase).to(GetWalletsUseCase)
  bind(walletTypes.getWalletByIdUseCase).to(GetWalletByIdUseCase)
  bind(walletTypes.deleteWalletUseCase).to(DeleteWalletUseCase)
  bind(walletTypes.getStandardTermsUseCase).to(GetStandardTermsUseCase)
})
