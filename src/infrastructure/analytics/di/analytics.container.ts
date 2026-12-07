import { ContainerModule } from 'inversify'
import type { interfaces } from 'inversify'

import analyticsTypes from './types'
import type { ActivityRepository } from '@/domain/analytics/repository/ActivityRepository'
import { ActivityHttpRepository } from '@/infrastructure/analytics/repository/ActivityHttpRepository'
import ListActivityUseCase from '@/application/analytics/useCase/ListActivityUseCase'
import type { AnalyticsDashboardRepository } from '@/domain/analytics/repository/AnalyticsDashboardRepository'
import { AnalyticsDashboardHttpRepository } from '@/infrastructure/analytics/repository/AnalyticsDashboardHttpRepository'
import {
  GetAnalyticsOverviewUseCase, GetAnalyticsSectionsUseCase, GetAnalyticsLayoutUseCase, SaveAnalyticsLayoutUseCase,
} from '@/application/analytics/useCase/AnalyticsDashboardUseCases'

export default new ContainerModule((bind: interfaces.Bind) => {
  bind<ActivityRepository>(analyticsTypes.activityRepository).to(ActivityHttpRepository)
  bind(analyticsTypes.listActivityUseCase).to(ListActivityUseCase)
  bind<AnalyticsDashboardRepository>(analyticsTypes.dashboardRepository).to(AnalyticsDashboardHttpRepository)
  bind(analyticsTypes.getAnalyticsOverviewUseCase).to(GetAnalyticsOverviewUseCase)
  bind(analyticsTypes.getAnalyticsSectionsUseCase).to(GetAnalyticsSectionsUseCase)
  bind(analyticsTypes.getAnalyticsLayoutUseCase).to(GetAnalyticsLayoutUseCase)
  bind(analyticsTypes.saveAnalyticsLayoutUseCase).to(SaveAnalyticsLayoutUseCase)
})
