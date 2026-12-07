import { format, formatDistanceToNow, isValid, parseISO } from 'date-fns'
import { es } from 'date-fns/locale'

const currencyFormatter = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
})

const percentFormatter = new Intl.NumberFormat('es-CO', {
  style: 'percent',
  minimumFractionDigits: 0,
  maximumFractionDigits: 1,
})

export function formatCurrency(amount: number, currency = 'COP'): string {
  if (currency === 'COP') {
    return currencyFormatter.format(amount)
  }
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(amount)
}

export function formatPercent(ratio: number): string {
  return percentFormatter.format(ratio)
}

export function formatDate(dateInput: string | Date, pattern = "d 'de' MMM, yyyy"): string {
  const date = typeof dateInput === 'string' ? parseISO(dateInput) : dateInput
  if (!isValid(date)) return '—'
  return format(date, pattern, { locale: es })
}

export function formatRelativeDate(dateInput: string | Date): string {
  const date = typeof dateInput === 'string' ? parseISO(dateInput) : dateInput
  if (!isValid(date)) return '—'
  return formatDistanceToNow(date, { addSuffix: true, locale: es })
}
