import { inject, injectable } from 'inversify'
import organizationTypes from '@/infrastructure/organization/di/types'
import type { OrganizationRepository } from '@/domain/organization/repository/OrganizationRepository'
import type UseCase from '@/application/common/useCase/UseCase'

@injectable()
export default class RestoreOrganizationUseCase implements UseCase<string, void> {
  constructor(
    @inject(organizationTypes.organizationRepository)
    private readonly _repo: OrganizationRepository,
  ) {}

  run(organizationId: string): Promise<void> {
    return this._repo.restoreOrganization(organizationId)
  }
}
