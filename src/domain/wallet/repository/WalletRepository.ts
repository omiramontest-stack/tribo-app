import type { WalletRules } from '@/domain/wallet/entities/WalletRules'
import type { Wallet } from '@/domain/wallet/entities/Wallet'
import type { UpdateWalletDto } from '@/application/wallet/dto/UpdateWalletDto'
import type { WalletSettings } from '@/domain/wallet/entities/WalletSettings'

/** Lo que necesita la API para armar los términos estándar de una wallet. */
export interface StandardTermsDraft {
  businessName: string
  rules: WalletRules
}

export interface WalletRepository {
  findAll(orgId: string): Promise<Wallet[]>
  findById(orgId: string, id: string): Promise<Wallet | null>
  save(orgId: string, wallet: Wallet): Promise<Wallet>
  update(orgId: string, id: string, dto: UpdateWalletDto): Promise<Wallet>
  delete(orgId: string, id: string): Promise<void>
  /** Solo la configuración operativa (no actualiza los pases instalados). */
  updateSettings(orgId: string, id: string, changes: Partial<WalletSettings>): Promise<Wallet>
  /** Términos estándar para un borrador (nombre + reglas), sin guardar nada. */
  standardTerms(orgId: string, draft: StandardTermsDraft): Promise<string>
}
