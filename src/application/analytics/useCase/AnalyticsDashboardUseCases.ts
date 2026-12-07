import { inject, injectable } from 'inversify'

import analyticsTypes from '@/infrastructure/analytics/di/types'
import type {
  AnalyticsDashboardRepository, AnalyticsOverviewQuery, AnalyticsSectionsQuery,
} from '@/domain/analytics/repository/AnalyticsDashboardRepository'
import type { AnalyticsOverview } from '@/domain/analytics/entities/AnalyticsOverview'
import type { AnalyticsLayout, AnalyticsSectionsData } from '@/domain/analytics/entities/AnalyticsSections'
import type UseCase from '@/application/common/useCase/UseCase'

@injectable()
export class GetAnalyticsOverviewUseCase implements UseCase<AnalyticsOverviewQuery, AnalyticsOverview> {
  constructor(@inject(analyticsTypes.dashboardRepository) private readonly _repo: AnalyticsDashboardRepository) {}

  run(query: AnalyticsOverviewQuery): Promise<AnalyticsOverview> {
    return this._repo.getOverview(query)
  }
}

@injectable()
export class GetAnalyticsSectionsUseCase implements UseCase<AnalyticsSectionsQuery, AnalyticsSectionsData> {
  constructor(@inject(analyticsTypes.dashboardRepository) private readonly _repo: AnalyticsDashboardRepository) {}

  async run(query: AnalyticsSectionsQuery): Promise<AnalyticsSectionsData> {
    // Sin secciones pedidas no hay nada que consultar (vista clásica).
    return query.sections.length ? this._repo.getSections(query) : {}
  }
}

@injectable()
export class GetAnalyticsLayoutUseCase implements UseCase<string, AnalyticsLayout> {
  constructor(@inject(analyticsTypes.dashboardRepository) private readonly _repo: AnalyticsDashboardRepository) {}

  run(organizationId: string): Promise<AnalyticsLayout> {
    return this._repo.getLayout(organizationId)
  }
}

export interface SaveAnalyticsLayoutDto {
  organizationId: string
  layout: AnalyticsLayout
}

@injectable()
export class SaveAnalyticsLayoutUseCase implements UseCase<SaveAnalyticsLayoutDto, AnalyticsLayout> {
  constructor(@inject(analyticsTypes.dashboardRepository) private readonly _repo: AnalyticsDashboardRepository) {}

  run({ organizationId, layout }: SaveAnalyticsLayoutDto): Promise<AnalyticsLayout> {
    return this._repo.saveLayout(organizationId, layout)
  }
}
