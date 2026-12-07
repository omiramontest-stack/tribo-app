import { ACTIVITY_TYPE_LABELS, isActivityEventType } from '@/app/config/activityKinds'
import type { AnalyticsOverview } from '@/domain/analytics/entities/AnalyticsOverview'

/** BOM UTF-8: Excel abre los acentos correctamente. */
const UTF8_BOM = '﻿'
const LINE_BREAK = '\r\n'
const NEEDS_QUOTES = /[",\n]/
const SECTION_PREFIX = '## '

type Cell = string | number

function escapeCell(value: Cell): string {
  const text = String(value)
  return NEEDS_QUOTES.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

function typeLabel(type: string): string {
  return isActivityEventType(type) ? ACTIVITY_TYPE_LABELS[type] : type
}

/** CSV de la analítica del periodo (mismo contenido que la exportación anterior). */
export function analyticsOverviewCsv(data: AnalyticsOverview, periodLabel: string): string {
  const rows: Cell[][] = []
  const section = (title: string) => { rows.push([], [`${SECTION_PREFIX}${title}`]) }
  const s = data.summary

  section('Resumen')
  rows.push(['Métrica', 'Valor'], ['Período', periodLabel], ['Escaneos totales', s.totalScans], ['Pases activos', s.totalPasses],
    ['Nuevos pases', s.newPassesInPeriod], ['Canjes', s.totalRedemptions], [`Retención (${periodLabel})`, `${s.retentionRate}%`],
    ['Wallets activas', s.activeWallets])

  section('Escaneos por período')
  rows.push(['Fecha', 'Escaneos'], ...(data.chart?.points ?? data.chartByDay).map(p => [p.date, p.count]))

  section('Actividad por tipo de evento')
  rows.push(['Tipo', 'Cantidad', 'Porcentaje'], ...data.eventBreakdown.map(e => [typeLabel(e.type), e.count, `${e.percent}%`]))

  if (data.topWallets.length) {
    section('Top wallets')
    rows.push(['Posición', 'Wallet', 'Tipo', 'Escaneos', 'Pases activos', 'Δ 7d'],
      ...data.topWallets.map((w, i) => [i + 1, w.walletName, w.walletType, w.totalScans, w.activeCount, `${w.delta7d}%`]))
  }

  if (data.recentActivity?.length) {
    section('Actividad reciente')
    rows.push(['Tipo', 'Nombre', 'Apellido', 'Wallet', 'Fecha/Hora (local)'],
      ...data.recentActivity.map(e => [typeLabel(e.type), e.passFirstName, e.passLastName, e.walletName, new Date(e.createdAt).toLocaleString('es-MX')]))
  }

  return UTF8_BOM + rows.map(r => r.map(escapeCell).join(',')).join(LINE_BREAK)
}

const OBJECT_URL_REVOKE_DELAY_MS = 1000

/** Descarga un texto como archivo CSV. */
export function downloadCsv(csv: string, filename: string): void {
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), OBJECT_URL_REVOKE_DELAY_MS)
}
