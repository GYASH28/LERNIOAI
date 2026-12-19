'use client'
import { useId, useState } from 'react'
import Link from 'next/link'
import { aliasFrequency, sampleWave } from './sampling-model'

export function SamplingModule() {
  const label = useId()
  const [frequency, setFrequency] = useState(4)
  const [rate, setRate] = useState(16)
  const [bits, setBits] = useState(3)
  const x = (second: number) => 32 + 510 * second
  const y = (value: number) => 86 - 61 * value
  const samples = sampleWave(frequency, rate, bits)
  const alias = aliasFrequency(frequency, rate)
  const points = Array.from({ length: 257 }, (_, i) => `${x(i / 256)},${y(Math.sin(2 * Math.PI * frequency * i / 256))}`)
  return (
    <section aria-labelledby={label} className="border-y-2 border-primary bg-card p-4 sm:p-6">
      <p className="folio">Signal bench / Unit 3</p>
      <h3 id={label} className="mt-2 text-xl font-bold">Sample a wave, then encode it</h3>
      <p className="max-w-2xl text-sm text-muted-foreground">Lower the sampling rate below twice the signal frequency. Compare the original wave with the sample points, then change the PCM word length and inspect the resulting words.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <label className="grid gap-1 text-sm font-semibold">Signal frequency ({frequency} Hz)
          <input type="range" min={1} max={12} step={1} value={frequency} onChange={e => setFrequency(Number(e.target.value))} />
        </label>
        <label className="grid gap-1 text-sm font-semibold">Sampling rate ({rate} samples/s)
          <input type="range" min={4} max={40} step={1} value={rate} onChange={e => setRate(Number(e.target.value))} />
        </label>
        <label className="grid gap-1 text-sm font-semibold">Word length ({bits} bits)
          <input type="range" min={2} max={6} step={1} value={bits} onChange={e => setBits(Number(e.target.value))} />
        </label>
      </div>
      <div className="mt-4 flex flex-wrap gap-2 text-sm">
        <button type="button" className="min-h-11 rounded-md border px-3" onClick={() => { setFrequency(9); setRate(12); setBits(3) }}>Try undersampling</button>
        <button type="button" className="min-h-11 rounded-md border px-3" onClick={() => { setFrequency(4); setRate(16); setBits(3) }}>Reset</button>
      </div>
      <figure className="mt-4 border bg-background p-2">
        <svg viewBox="0 0 560 172" className="block w-full" aria-hidden="true">
          <path d="M32 18V150H542 M32 86H542" className="stroke-border" fill="none" />
          <polyline points={points.join(' ')} className="stroke-foreground" fill="none" strokeWidth="1.5" />
          {samples.map(s => <g key={s.second}>
            <line x1={x(s.second)} x2={x(s.second)} y1={86} y2={y(s.value)} className="stroke-primary" />
            <circle cx={x(s.second)} cy={y(s.value)} r="3" className="fill-primary" />
            <rect x={x(s.second)-2} y={y(s.quantized)-2} width="4" height="4" className="fill-foreground" />
          </g>)}
          <text x="32" y="165" className="fill-current text-[12px]">0 s</text>
          <text x="515" y="165" className="fill-current text-[12px]">1 s</text>
        </svg>
        <figcaption className="px-2 text-xs text-muted-foreground">One second of signal. Line: original. Circle: sample. Square: quantized sample.</figcaption>
      </figure>
      <p className="my-4 text-sm" role="status">
        {rate > 2*frequency ? 'Above the Nyquist threshold for this sine wave.' : rate === 2*frequency
          ? 'Exactly at the threshold. With this zero-phase sine, all samples land on zero crossings.'
          : `Below the threshold. The samples alias to a ${alias} Hz component (phase may change).`}
        {' '}Raw PCM payload: <strong>{rate*bits} bits/s</strong>, no framing overhead.
      </p>
      <table className="w-full text-left text-sm">
        <caption className="text-left font-semibold">First four samples</caption>
        <thead><tr><th className="py-1">Time (s)</th><th>Sample</th><th>Quantized</th><th>Word</th></tr></thead>
        <tbody>{samples.slice(0,4).map(s => (
          <tr key={s.second} className="border-t tabular-nums"><td className="py-1">{s.second.toFixed(3)}</td><td>{s.value.toFixed(3)}</td><td>{s.quantized.toFixed(3)}</td><td className="font-mono">{s.word}</td></tr>
        ))}</tbody>
      </table>
      <Link className="mt-3 inline-flex min-h-11 items-center font-semibold text-primary underline" href="/materials/lesson/R23CP2404/sampling-pcm-and-analog-modulation">Review the PCM notes</Link>
    </section>
  )
}
