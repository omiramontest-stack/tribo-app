import { inject, injectable } from 'inversify'

import analyticsTypes from '@/infrastructure/analytics/di/types'
import type { ActivityQuery, ActivityRepository } from '@/domain/analytics/repository/ActivityRepository'
import type { ActivityPage } from '@/domain/analytics/entities/ActivityItem'
import type UseCase from '@/application/common/useCase/UseCase'

@injectable()
export default class ListActivityUseCase implements UseCase<ActivityQuery, ActivityPage> {
  constructor(
    @inject(analyticsTypes.activityRepository)
    private readonly _repo: ActivityRepository,
  ) {}

  run(query: ActivityQuery): Promise<ActivityPage> {
    return this._repo.list(query)
  }
}
