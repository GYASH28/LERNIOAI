'use client'

import { useRef, useState } from 'react'
import Link from 'next/link'
import { traceQuantity, type FormTrace } from './visual-basic-form-model'

const testCases = ['1', '99', '0', '100', '3.5', 'abc'] as const

export function VisualBasicFormLab() {
  const [value, setValue] = useState('')
  const [result, setResult] = useState<FormTrace | null>(null)
  const control = useRef<HTMLInputElement>(null)
  const [submission, setSubmission] = useState(0)

  function trace() {
    const next = traceQuantity(value)
    setResult(next)
    setSubmission(previous => previous + 1)
    if (next.outcome === 'invalid') control.current?.focus()
  }

  return (
    <section className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]" aria-labelledby="vb-form-lab">
      <article className="space-y-4 rounded-xl border bg-card p-5">
        <p className="folio">UIP / Unit 4</p>
        <h3 id="vb-form-lab" className="text-xl font-bold">Predict the click</h3>
        <p className="text-sm text-muted-foreground">A browser simulation of one VB.NET Windows Forms handler. It does not compile or run VB.NET. Try an input, predict the result, then inspect the trace.</p>
        <form className="space-y-3" onSubmit={event => {event.preventDefault(); trace()}} noValidate>
          <label htmlFor="vb-quantity" className="block font-semibold">QuantityBox</label>
          <input ref={control} id="vb-quantity" autoComplete="off"
            aria-describedby="vb-quantity-help" value={value} onChange={event => setValue(event.currentTarget.value)}
            className="min-h-11 w-full rounded-md border bg-background px-3" maxLength={30} />
          <p id="vb-quantity-help" className="text-xs text-muted-foreground">Use a whole number from 1 to 99, or try an invalid value.</p>
          <button type="submit" className="min-h-11 rounded-md border bg-primary px-4 font-semibold text-primary-foreground">Click AddButton</button>
        </form>
        <fieldset className="flex flex-wrap gap-2">
          <legend className="mb-2 text-sm font-semibold">Try a test value</legend>
          {testCases.map(item => (
            <button className="min-h-11 rounded-md border px-3 font-mono text-sm" type="button" key={item}
              aria-label={`Use test value ${item}`} onClick={() => {setValue(item); control.current?.focus()}}>
              {item}
            </button>
          ))}
        </fieldset>
        <Link href="/materials?q=User+Interface+Programming&semester=3" className="inline-flex min-h-11 items-center text-sm font-semibold text-primary underline">
          Find the Visual Basic notes
        </Link>
      </article>
      <article className="space-y-4 rounded-xl border bg-card p-5">
        <p className="folio">Event log</p>
        <div aria-live="polite" aria-atomic="true" className="rounded-md border bg-background p-4">
          <span className="text-xs text-muted-foreground">StatusLabel{submission > 0 && ` · Run ${submission}`}</span>
          <p className="mt-1 font-semibold">{result?.message ?? 'Waiting for AddButton.Click.'}</p>
        </div>
        {result && <ol className="list-decimal space-y-2 pl-5 text-sm">{result.steps.map(step => <li key={step}>{step}</li>)}</ol>}
        <details className="rounded-md border p-3">
          <summary className="cursor-pointer font-semibold">Recall: why use TryParse?</summary>
          <p className="mt-2 text-sm">User input can be invalid without being exceptional. TryParse tells the handler when it can safely check the range; the screen remains usable in either case.</p>
        </details>
      </article>
    </section>
  )
}
