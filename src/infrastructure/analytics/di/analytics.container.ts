import { ContainerModule } from 'inversify'
import type { interfaces } from 'inversify'

import analyticsTypes from './types'
import type { ActivityRepository } from '@/domain/analytics/repository/ActivityRepository'
import { ActivityHttpRepository } from '@/infrastructure/analytics/repository/ActivityHttpRepository'
import ListActivityUseCase from '@/application/analytics/useCase/ListActivityUseCase'

export default new ContainerModule((bind: interfaces.Bind) => {
  bind<ActivityRepository>(analyticsTypes.activityRepository).to(ActivityHttpRepository)
  bind(analyticsTypes.listActivityUseCase).to(ListActivityUseCase)
})
