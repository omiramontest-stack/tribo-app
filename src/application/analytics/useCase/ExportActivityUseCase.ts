import { inject, injectable } from 'inversify'

import analyticsTypes from '@/infrastructure/analytics/di/types'
import type { ActivityRepository } from '@/domain/analytics/repository/ActivityRepository'
import type { ActivityExport, ActivityFilters } from '@/domain/analytics/entities/ActivityItem'
import type UseCase from '@/application/common/useCase/UseCase'

export interface ExportActivityDto {
  organizationId: string
  filters: ActivityFilters
}

@injectable()
export default class ExportActivityUseCase implements UseCase<ExportActivityDto, ActivityExport> {
  constructor(
    @inject(analyticsTypes.activityRepository)
    private readonly _repo: ActivityRepository,
  ) {}

  run(dto: ExportActivityDto): Promise<ActivityExport> {
    return this._repo.exportCsv(dto.organizationId, dto.filters)
  }
}
