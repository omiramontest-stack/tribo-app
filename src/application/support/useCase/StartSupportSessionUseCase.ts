import { inject, injectable } from 'inversify'

import supportTypes from '@/infrastructure/support/di/types'
import type { StartSupportSessionDto, SupportRepository } from '@/domain/support/repository/SupportRepository'
import type { SupportSession } from '@/domain/support/entities/SupportSession'
import type UseCase from '@/application/common/useCase/UseCase'

export const MIN_REASON_LENGTH = 10

@injectable()
export default class StartSupportSessionUseCase implements UseCase<StartSupportSessionDto, SupportSession> {
  constructor(
    @inject(supportTypes.supportRepository)
    private readonly _repo: SupportRepository,
  ) {}

  run(dto: StartSupportSessionDto): Promise<SupportSession> {
    return this._repo.startSession({ ...dto, reason: dto.reason.trim() })
  }
}
