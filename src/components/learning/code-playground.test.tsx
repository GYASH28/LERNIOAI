import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CodePlayground } from './code-playground'

afterEach(() => { cleanup(); localStorage.clear(); vi.unstubAllGlobals() })

describe('coding workshop persistence and execution', () => {
  it('restores source for the same account but leaves program input and other accounts alone', () => {
    const first = render(<CodePlayground language="python" studentId="editor-test-a"/>)
    fireEvent.change(screen.getByRole('textbox', {name: 'Python source code'}), {target:{value:'print(7)'}})
    expect(screen.getByRole('status')).toHaveTextContent('Saved on this browser')
    fireEvent.click(screen.getByRole('button', {name: 'Input'}))
    fireEvent.change(screen.getByRole('textbox', {name: 'Program input'}), {target:{value:'temporary'}})
    first.unmount()

    const second = render(<CodePlayground language="python" studentId="editor-test-a"/>)
    expect(screen.getByRole('textbox', {name: 'Python source code'})).toHaveValue('print(7)')
    fireEvent.click(screen.getByRole('button', {name: 'Input'}))
    expect(screen.getByRole('textbox', {name: 'Program input'})).toHaveValue('')
    second.unmount()

    render(<CodePlayground language="python" studentId="editor-test-b"/>)
    expect(screen.getByRole('textbox', {name: 'Python source code'})).not.toHaveValue('print(7)')
  })

  it('compares the actual compiler output with the exercise expectation', async () => {
    const request = vi.fn().mockResolvedValue({ok:true,json:async () => ({output:'5! = 120\n',exitCode:0})})
    vi.stubGlobal('fetch', request)
    render(<CodePlayground language="python" studentId="editor-test-a"/>)
    fireEvent.click(screen.getByRole('button', {name: /Factorial/}))
    fireEvent.keyDown(screen.getByRole('textbox', {name: 'Python source code'}), {key:'Enter',ctrlKey:true})
    expect(await screen.findByText('Output matches the example.')).toBeInTheDocument()
    expect(request).toHaveBeenCalledOnce()
    expect(JSON.parse(request.mock.calls[0][1].body)).toMatchObject({language:'python',sendToWandbox:true})
  })
})
