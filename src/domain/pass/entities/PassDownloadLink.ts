/**
 * Link de descarga de un solo uso (`/dl/:token`) que se muestra al cliente como QR para
 * que agregue su pase a Apple/Google Wallet sin necesidad de WhatsApp.
 */
export interface PassDownloadLink {
  /** Token corto del link (no es el token del pase). */
  token: string
  url: string
  expiresAt: string
  /** Vigencia relativa al momento de crearlo; la cuenta regresiva usa el reloj local. */
  expiresInSeconds: number
}

/**
 *  - pending:    vigente, el cliente aún no lo descarga.
 *  - downloaded: el cliente ya agregó el pase a su wallet.
 *  - replaced:   se generó un link más nuevo (por QR, WhatsApp o SMS) y este dejó de servir.
 *  - expired:    venció sin usarse.
 */
export type PassDownloadLinkStatus = 'pending' | 'downloaded' | 'replaced' | 'expired'
