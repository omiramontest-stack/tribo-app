import { inject, injectable } from 'inversify'

import supportTypes from '@/infrastructure/support/di/types'
import type { SupportRepository } from '@/domain/support/repository/SupportRepository'
import type { SupportSession } from '@/domain/support/entities/SupportSession'
import type UseCase from '@/application/common/useCase/UseCase'

/** En modo soporte: pasa a otro negocio del mismo cliente (la API abre una sesión nueva). */
@injectable()
export default class SwitchSupportOrganizationUseCase implements UseCase<string, SupportSession> {
  constructor(
    @inject(supportTypes.supportRepository)
    private readonly _repo: SupportRepository,
  ) {}

  run(organizationId: string): Promise<SupportSession> {
    return this._repo.switchOrganization(organizationId)
  }
}
