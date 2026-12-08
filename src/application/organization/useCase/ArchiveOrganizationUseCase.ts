import { inject, injectable } from 'inversify'
import organizationTypes from '@/infrastructure/organization/di/types'
import type { ArchiveOrganizationDto, OrganizationRepository } from '@/domain/organization/repository/OrganizationRepository'
import type UseCase from '@/application/common/useCase/UseCase'

@injectable()
export default class ArchiveOrganizationUseCase implements UseCase<ArchiveOrganizationDto, void> {
  constructor(
    @inject(organizationTypes.organizationRepository)
    private readonly _repo: OrganizationRepository,
  ) {}

  run(dto: ArchiveOrganizationDto): Promise<void> {
    return this._repo.archiveOrganization(dto)
  }
}
