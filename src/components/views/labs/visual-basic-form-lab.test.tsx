import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { VisualBasicFormLab } from './visual-basic-form-lab'
import { qtyError, traceQuantity } from './visual-basic-form-model'

describe('VB form trace', () => {
  it.each([['1', 1], ['99', 99], [' +3 ', 3], ['000000000000003', 3]] as const)('accepts %j', (value, number) => {
    expect(traceQuantity(value)).toMatchObject({ outcome: 'accepted', message: `Accepted: ${number}` })
  })
  it.each(['0', '100', '3.5', '', 'abc', '2e1', '0x10', '2147483648'])('does not accept %j', value => {
    expect(traceQuantity(value)).toMatchObject({ outcome: 'invalid', message: qtyError })
  })
  it('validates range after parsing and distinguishes an invalid integer', () => {
    expect(traceQuantity('100').steps[1]).toBe('Integer.TryParse returned True; quantity = 100.')
    expect(traceQuantity('3.5').steps[1]).toBe('Integer.TryParse returned False.')
  })
  it('replaces old success, renders a visible error and returns focus to the field', () => {
    render(<VisualBasicFormLab />)
    const input = screen.getByRole('textbox', { name: 'QuantityBox' })
    const submit = screen.getByRole('button', { name: 'Click AddButton' })
    fireEvent.change(input, { target: { value: '3' } })
    fireEvent.click(submit)
    expect(screen.getByText('Accepted: 3')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Use test value abc' }))
    fireEvent.click(submit)
    expect(screen.queryByText('Accepted: 3')).not.toBeInTheDocument()
    expect(screen.getByText(qtyError)).toBeInTheDocument()
    expect(input).toHaveFocus()
  })
})
