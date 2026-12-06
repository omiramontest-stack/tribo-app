import { inject, injectable } from 'inversify'

import supportTypes from '@/infrastructure/support/di/types'
import type { SupportRepository } from '@/domain/support/repository/SupportRepository'
import type { SupportContext } from '@/domain/support/entities/SupportSession'
import type UseCase from '@/application/common/useCase/UseCase'

@injectable()
export default class GetSupportContextUseCase implements UseCase<void, SupportContext> {
  constructor(
    @inject(supportTypes.supportRepository)
    private readonly _repo: SupportRepository,
  ) {}

  run(): Promise<SupportContext> {
    return this._repo.getContext()
  }
}
