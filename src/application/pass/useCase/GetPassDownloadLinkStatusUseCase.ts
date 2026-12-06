import { inject, injectable } from 'inversify'

import passTypes from '@/infrastructure/pass/di/types'
import type { PassRepository } from '@/domain/pass/repository/PassRepository'
import type { PassDownloadLinkStatus } from '@/domain/pass/entities/PassDownloadLink'
import type UseCase from '@/application/common/useCase/UseCase'

export interface GetPassDownloadLinkStatusDto {
  passToken: string
  linkToken: string
}

@injectable()
export default class GetPassDownloadLinkStatusUseCase implements UseCase<GetPassDownloadLinkStatusDto, PassDownloadLinkStatus> {
  constructor(
    @inject(passTypes.passRepository)
    private readonly _passRepository: PassRepository,
  ) {}

  async run(dto: GetPassDownloadLinkStatusDto): Promise<PassDownloadLinkStatus> {
    const { status } = await this._passRepository.getDownloadLinkStatus(dto.passToken, dto.linkToken)
    return status
  }
}
