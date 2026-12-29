import { ContainerModule } from 'inversify'
import type { interfaces } from 'inversify'

import supportTypes from './types'
import type { SupportRepository } from '@/domain/support/repository/SupportRepository'
import { SupportHttpRepository } from '@/infrastructure/support/repository/SupportHttpRepository'
import GetSupportContextUseCase from '@/application/support/useCase/GetSupportContextUseCase'
import SearchCustomersUseCase from '@/application/support/useCase/SearchCustomersUseCase'
import StartSupportSessionUseCase from '@/application/support/useCase/StartSupportSessionUseCase'
import EndSupportSessionUseCase from '@/application/support/useCase/EndSupportSessionUseCase'
import SwitchSupportOrganizationUseCase from '@/application/support/useCase/SwitchSupportOrganizationUseCase'
import GetOrganizationSupportAccessUseCase from '@/application/support/useCase/GetOrganizationSupportAccessUseCase'
import UpdateOrganizationSupportAccessUseCase from '@/application/support/useCase/UpdateOrganizationSupportAccessUseCase'

export default new ContainerModule((bind: interfaces.Bind) => {
  bind<SupportRepository>(supportTypes.supportRepository).to(SupportHttpRepository)
  bind(supportTypes.getSupportContextUseCase).to(GetSupportContextUseCase)
  bind(supportTypes.searchCustomersUseCase).to(SearchCustomersUseCase)
  bind(supportTypes.startSupportSessionUseCase).to(StartSupportSessionUseCase)
  bind(supportTypes.endSupportSessionUseCase).to(EndSupportSessionUseCase)
  bind(supportTypes.switchSupportOrganizationUseCase).to(SwitchSupportOrganizationUseCase)
  bind(supportTypes.getOrganizationSupportAccessUseCase).to(GetOrganizationSupportAccessUseCase)
  bind(supportTypes.updateOrganizationSupportAccessUseCase).to(UpdateOrganizationSupportAccessUseCase)
})
