import { inject, injectable } from 'inversify'

import supportTypes from '@/infrastructure/support/di/types'
import type { SupportRepository } from '@/domain/support/repository/SupportRepository'
import type { OrganizationSupportAccess } from '@/domain/support/entities/SupportSession'
import type UseCase from '@/application/common/useCase/UseCase'

@injectable()
export default class GetOrganizationSupportAccessUseCase implements UseCase<string, OrganizationSupportAccess> {
  constructor(
    @inject(supportTypes.supportRepository)
    private readonly _repo: SupportRepository,
  ) {}

  run(organizationId: string): Promise<OrganizationSupportAccess> {
    return this._repo.getOrganizationAccess(organizationId)
  }
}
