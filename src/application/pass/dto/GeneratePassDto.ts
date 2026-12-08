export interface GeneratePassDto {
  orgId: string
  walletId: string
  firstName: string
  lastName: string
  email?: string
  phone: string
  photoUrl?: string
  /** Solo gift cards: carga inicial elegida al emitir (si no, la sugerida de la wallet). */
  initialBalance?: number
}
