const supportTypes = {
  supportRepository: Symbol('SupportRepository'),
  getSupportContextUseCase: Symbol('GetSupportContextUseCase'),
  searchCustomersUseCase: Symbol('SearchCustomersUseCase'),
  startSupportSessionUseCase: Symbol('StartSupportSessionUseCase'),
  endSupportSessionUseCase: Symbol('EndSupportSessionUseCase'),
  switchSupportOrganizationUseCase: Symbol('SwitchSupportOrganizationUseCase'),
  getOrganizationSupportAccessUseCase: Symbol('GetOrganizationSupportAccessUseCase'),
  updateOrganizationSupportAccessUseCase: Symbol('UpdateOrganizationSupportAccessUseCase'),
}

export default supportTypes
