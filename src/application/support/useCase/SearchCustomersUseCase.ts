import { inject, injectable } from 'inversify'

import supportTypes from '@/infrastructure/support/di/types'
import type { SupportRepository } from '@/domain/support/repository/SupportRepository'
import type { CustomerSearchResult } from '@/domain/support/entities/SupportSession'
import type UseCase from '@/application/common/useCase/UseCase'

const MIN_QUERY_LENGTH = 2

@injectable()
export default class SearchCustomersUseCase implements UseCase<string, CustomerSearchResult[]> {
  constructor(
    @inject(supportTypes.supportRepository)
    private readonly _repo: SupportRepository,
  ) {}

  async run(query: string = ''): Promise<CustomerSearchResult[]> {
    const q = query.trim()
    if (q.length < MIN_QUERY_LENGTH) return []
    return this._repo.searchCustomers(q)
  }
}
