import { ContainerModule } from 'inversify'
import type { interfaces } from 'inversify'

import passTypes from '@/infrastructure/pass/di/types'
import type { PassRepository } from '@/domain/pass/repository/PassRepository'
import type { Pass } from '@/domain/pass/entities/Pass'
import type UseCase from '@/application/common/useCase/UseCase'
import type { GeneratePassDto } from '@/application/pass/dto/GeneratePassDto'
import type { PassWithWallet } from '@/application/pass/useCase/GetPassByTokenUseCase'

import { PassHttpRepository } from '@/infrastructure/pass/repository/PassHttpRepository'
import GeneratePassUseCase from '@/application/pass/useCase/GeneratePassUseCase'
import GetPassByTokenUseCase from '@/application/pass/useCase/GetPassByTokenUseCase'
import GetPassesByWalletUseCase from '@/application/pass/useCase/GetPassesByWalletUseCase'
import UpdatePassDataUseCase from '@/application/pass/useCase/UpdatePassDataUseCase'
import type { UpdatePassDataResult } from '@/application/pass/useCase/UpdatePassDataUseCase'
import DeletePassUseCase from '@/application/pass/useCase/DeletePassUseCase'
import type { UpdatePassDataDto } from '@/application/pass/dto/UpdatePassDataDto'
import type { PassDownloadLink, PassDownloadLinkStatus } from '@/domain/pass/entities/PassDownloadLink'
import CreatePassDownloadLinkUseCase from '@/application/pass/useCase/CreatePassDownloadLinkUseCase'
import GetPassDownloadLinkStatusUseCase from '@/application/pass/useCase/GetPassDownloadLinkStatusUseCase'
import type { GetPassDownloadLinkStatusDto } from '@/application/pass/useCase/GetPassDownloadLinkStatusUseCase'

export default new ContainerModule((bind: interfaces.Bind) => {
  bind<PassRepository>(passTypes.passRepository).to(PassHttpRepository)
  bind<UseCase<GeneratePassDto, Pass>>(passTypes.generatePassUseCase).to(GeneratePassUseCase)
  bind<UseCase<string, PassWithWallet>>(passTypes.getPassByTokenUseCase).to(GetPassByTokenUseCase)
  bind<UseCase<string, Pass[]>>(passTypes.getPassesByWalletUseCase).to(GetPassesByWalletUseCase)
  bind<UseCase<UpdatePassDataDto, UpdatePassDataResult>>(passTypes.updatePassDataUseCase).to(UpdatePassDataUseCase)
  bind<UseCase<string, void>>(passTypes.deletePassUseCase).to(DeletePassUseCase)
  bind<UseCase<string, PassDownloadLink>>(passTypes.createPassDownloadLinkUseCase).to(CreatePassDownloadLinkUseCase)
  bind<UseCase<GetPassDownloadLinkStatusDto, PassDownloadLinkStatus>>(passTypes.getPassDownloadLinkStatusUseCase).to(GetPassDownloadLinkStatusUseCase)
})
