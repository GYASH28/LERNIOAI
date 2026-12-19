export const qtyError = 'Enter a whole quantity from 1 to 99.'
export type FormTrace = { outcome: 'accepted' | 'invalid'; message: string; steps: readonly string[] }

export function traceQuantity(raw: string): FormTrace {
  const normalized = raw.trim()
  // The teaching examples use ASCII integers under the supplied VB locale.
  const isIntegerInput = /^[+-]?\d+$/.test(normalized)
  const number = isIntegerInput ? Number(normalized) : Number.NaN
  const parsed = isIntegerInput && number >= -2147483648 && number <= 2147483647
  const steps = [
    'AddButton.Click fired.',
    parsed ? `Integer.TryParse returned True; quantity = ${number}.` : 'Integer.TryParse returned False.',
  ]
  if (!parsed || number < 1 || number > 99) {
    return {
      outcome: 'invalid',
      message: qtyError,
      steps: [...steps, 'Replace the old status with a validation message.', 'Return focus to QuantityBox; exit the handler.'],
    }
  }
  return {
    outcome: 'accepted',
    message: `Accepted: ${number}`,
    steps: [...steps, 'Quantity is within the 1–99 range.', 'Update StatusLabel with the accepted quantity.'],
  }
}
