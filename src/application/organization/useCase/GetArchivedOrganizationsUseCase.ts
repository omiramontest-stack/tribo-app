import { inject, injectable } from 'inversify'
import organizationTypes from '@/infrastructure/organization/di/types'
import type { OrganizationRepository } from '@/domain/organization/repository/OrganizationRepository'
import type { ArchivedOrganization } from '@/domain/organization/entities/ArchivedOrganization'
import type UseCase from '@/application/common/useCase/UseCase'

@injectable()
export default class GetArchivedOrganizationsUseCase implements UseCase<void, ArchivedOrganization[]> {
  constructor(
    @inject(organizationTypes.organizationRepository)
    private readonly _repo: OrganizationRepository,
  ) {}

  run(): Promise<ArchivedOrganization[]> {
    return this._repo.getArchivedOrganizations()
  }
}
