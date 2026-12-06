import { inject, injectable } from 'inversify'

import supportTypes from '@/infrastructure/support/di/types'
import type { SupportRepository } from '@/domain/support/repository/SupportRepository'
import type UseCase from '@/application/common/useCase/UseCase'

@injectable()
export default class EndSupportSessionUseCase implements UseCase<void, void> {
  constructor(
    @inject(supportTypes.supportRepository)
    private readonly _repo: SupportRepository,
  ) {}

  run(): Promise<void> {
    return this._repo.endSession()
  }
}
