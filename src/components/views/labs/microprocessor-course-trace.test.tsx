import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { findLessonBySlug } from '@/lib/curriculum/lesson-notes-loader'
import { MicroprocessorLab } from './microprocessor-lab'

it('executes the exact taught sum in the existing 8086 subset simulator', () => {
  const example = findLessonBySlug('R23CP2403', '8086-loops-and-flags')!.lesson.codeExamples[0]
  render(<MicroprocessorLab />)
  fireEvent.change(screen.getByRole('textbox', { name: '8086 assembly source' }), { target: { value: example.code } })
  fireEvent.click(screen.getByRole('button', { name: 'Assemble' }))
  expect(screen.getByText(/Assembled OK/)).toBeInTheDocument()
  const stepButton = screen.getByRole('button', { name: 'Step' })
  for (let i = 0; i < 13; i++) fireEvent.click(stepButton)
  expect(screen.getByText('Steps: 13')).toBeInTheDocument()
  expect(stepButton).toBeDisabled()
  const registers = within(screen.getByRole('group', { name: 'General-purpose registers' }))
  expect(within(registers.getByText('AX', { exact: true }).parentElement!).getByText('0x0006')).toBeInTheDocument()
  expect(within(registers.getByText('CX', { exact: true }).parentElement!).getByText('0x0000')).toBeInTheDocument()
}, 15000)
