import { inject, injectable } from 'inversify'

import passTypes from '@/infrastructure/pass/di/types'
import type { PassRepository } from '@/domain/pass/repository/PassRepository'
import type { PassDownloadLink } from '@/domain/pass/entities/PassDownloadLink'
import type UseCase from '@/application/common/useCase/UseCase'

/** Genera (o regenera) el link/QR de descarga de un pase. Invalida el anterior. */
@injectable()
export default class CreatePassDownloadLinkUseCase implements UseCase<string, PassDownloadLink> {
  constructor(
    @inject(passTypes.passRepository)
    private readonly _passRepository: PassRepository,
  ) {}

  async run(passToken: string): Promise<PassDownloadLink> {
    return this._passRepository.createDownloadLink(passToken)
  }
}
