import { inject, injectable } from 'inversify'

import supportTypes from '@/infrastructure/support/di/types'
import type { SupportRepository, UpdateOrganizationSupportAccessDto } from '@/domain/support/repository/SupportRepository'
import type UseCase from '@/application/common/useCase/UseCase'

@injectable()
export default class UpdateOrganizationSupportAccessUseCase implements UseCase<UpdateOrganizationSupportAccessDto, boolean> {
  constructor(
    @inject(supportTypes.supportRepository)
    private readonly _repo: SupportRepository,
  ) {}

  run(dto: UpdateOrganizationSupportAccessDto): Promise<boolean> {
    return this._repo.updateOrganizationAccess(dto.organizationId, dto.allowed)
  }
}
