import * as React from 'react'
import { Input } from './input'

export interface CurrencyInputProps
  extends Omit<React.ComponentProps<'input'>, 'type' | 'value' | 'onChange'> {
  /** Valor numérico limpio (sin puntos de miles, ej. "1500000", "1500.50", "" o número). */
  value: string | number | null | undefined
  /** Callback que entrega el valor numérico limpio listo para guardar en estado / BD. */
  onValueChange: (rawValue: string) => void
  /** Permite valores negativos (ej. saldos en cuentas). Por defecto `false`. */
  allowNegative?: boolean
  /** Permite decimales usando coma (`,`). Por defecto `true`. */
  allowDecimals?: boolean
  /** Cantidad máxima de decimales permitidos. Por defecto `2`. */
  maxDecimals?: number
}

/**
 * Formatea un valor numérico limpio (ej. "1500000.5" o 1500000) a texto visual
 * con separador de miles por punto (`.`) y decimal por coma (`,`).
 */
export function formatCurrencyDisplay(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return ''
  const raw = String(value).trim()
  if (!raw) return ''
  if (raw === '-') return '-'

  const isNegative = raw.startsWith('-')
  const unsigned = isNegative ? raw.slice(1) : raw

  const hasDecimalDot = unsigned.includes('.')
  const [intPartRaw = '', decPartRaw = ''] = unsigned.split('.')

  const cleanInt = intPartRaw.replace(/\D/g, '')
  const formattedInt = cleanInt.replace(/\B(?=(\d{3})+(?!\d))/g, '.')

  const sign = isNegative ? '-' : ''
  if (hasDecimalDot) {
    return `${sign}${formattedInt || '0'},${decPartRaw.replace(/\D/g, '')}`
  }

  return `${sign}${formattedInt}`
}

/**
 * Convierte lo que el usuario escribe/pega en la UI a un string numérico limpio
 * sin puntos de miles y usando `.` como separador decimal estándar de JS/SQL.
 */
function parseInputToRaw(
  input: string,
  {
    allowNegative,
    allowDecimals,
    maxDecimals,
  }: { allowNegative: boolean; allowDecimals: boolean; maxDecimals: number },
): string {
  const trimmed = input.trim()
  if (!trimmed) return ''

  const isNegative = allowNegative && trimmed.startsWith('-')
  const withoutSign = trimmed.replace(/-/g, '')

  // Los puntos `.` son separadores visuales de miles; la coma `,` inicia los decimales.
  const hasComma = allowDecimals && withoutSign.includes(',')
  let intPart = ''
  let decPart = ''

  if (hasComma) {
    const firstCommaIdx = withoutSign.indexOf(',')
    intPart = withoutSign.slice(0, firstCommaIdx).replace(/\D/g, '')
    decPart = withoutSign
      .slice(firstCommaIdx + 1)
      .replace(/\D/g, '')
      .slice(0, maxDecimals)
  } else {
    intPart = withoutSign.replace(/\D/g, '')
  }

  // Normalizar ceros a la izquierda (ej. "005" -> "5", pero conservar "0" si es "0" o "0,...")
  if (intPart.length > 1) {
    intPart = intPart.replace(/^0+/, '') || '0'
  }

  if (!intPart && !hasComma) {
    return isNegative ? '-' : ''
  }

  const sign = isNegative ? '-' : ''
  if (hasComma) {
    return `${sign}${intPart || '0'}.${decPart}`
  }

  return `${sign}${intPart}`
}

/** Cuenta cuántos caracteres significativos (dígitos, coma, signo) existen antes de `caretPos`. */
function countSignificantChars(text: string, caretPos: number): number {
  let count = 0
  for (let i = 0; i < Math.min(caretPos, text.length); i++) {
    if (text[i] !== '.') count++
  }
  return count
}

/** Encuentra la posición del cursor en `formatted` que corresponde a `significantCount` caracteres. */
function findCaretPosition(formatted: string, significantCount: number): number {
  if (significantCount <= 0) return 0
  let count = 0
  for (let i = 0; i < formatted.length; i++) {
    if (formatted[i] !== '.') {
      count++
      if (count === significantCount) {
        return i + 1
      }
    }
  }
  return formatted.length
}

/**
 * Input de moneda con separador de miles automático (`.`) solo visual en la UI.
 * El valor que emite en `onValueChange` es numérico limpio (sin puntos de miles),
 * listo para ser convertido a `Number(...)` y persistido en la base de datos.
 */
function CurrencyInput({
  value,
  onValueChange,
  allowNegative = false,
  allowDecimals = true,
  maxDecimals = 2,
  onKeyDown,
  ...props
}: CurrencyInputProps) {
  const inputRef = React.useRef<HTMLInputElement>(null)
  const displayValue = formatCurrencyDisplay(value)

  const restoreCaret = (formatted: string, significantBefore: number) => {
    requestAnimationFrame(() => {
      const el = inputRef.current
      if (!el || document.activeElement !== el) return
      const nextPos = findCaretPosition(formatted, significantBefore)
      el.setSelectionRange(nextPos, nextPos)
    })
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawTyped = e.target.value
    const caret = e.target.selectionStart ?? rawTyped.length
    const significantBefore = countSignificantChars(rawTyped, caret)

    const cleanRaw = parseInputToRaw(rawTyped, { allowNegative, allowDecimals, maxDecimals })
    const nextFormatted = formatCurrencyDisplay(cleanRaw)

    onValueChange(cleanRaw)
    restoreCaret(nextFormatted, significantBefore)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(e)
    if (e.defaultPrevented) return

    const el = e.currentTarget
    const start = el.selectionStart
    const end = el.selectionEnd
    if (start === null || end === null || start !== end) return

    // Evitar que Backspace se quede atascado en un punto separador visual
    if (e.key === 'Backspace' && start > 1 && displayValue[start - 1] === '.') {
      e.preventDefault()
      const nextTyped = displayValue.slice(0, start - 2) + displayValue.slice(start)
      const significantBefore = countSignificantChars(displayValue, start - 2)
      const cleanRaw = parseInputToRaw(nextTyped, { allowNegative, allowDecimals, maxDecimals })
      const nextFormatted = formatCurrencyDisplay(cleanRaw)
      onValueChange(cleanRaw)
      restoreCaret(nextFormatted, significantBefore)
      return
    }

    // Evitar que Delete se quede atascado en un punto separador visual
    if (e.key === 'Delete' && start < displayValue.length - 1 && displayValue[start] === '.') {
      e.preventDefault()
      const nextTyped = displayValue.slice(0, start) + displayValue.slice(start + 2)
      const significantBefore = countSignificantChars(displayValue, start)
      const cleanRaw = parseInputToRaw(nextTyped, { allowNegative, allowDecimals, maxDecimals })
      const nextFormatted = formatCurrencyDisplay(cleanRaw)
      onValueChange(cleanRaw)
      restoreCaret(nextFormatted, significantBefore)
    }
  }

  return (
    <Input
      {...props}
      ref={inputRef}
      type="text"
      inputMode={allowDecimals ? 'decimal' : 'numeric'}
      autoComplete="off"
      value={displayValue}
      onChange={handleChange}
      onKeyDown={handleKeyDown}
    />
  )
}

export { CurrencyInput }
