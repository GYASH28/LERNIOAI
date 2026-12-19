'use client'
import { useState } from 'react'
import Link from 'next/link'
import { transformPoint, type Point, type TransformOrder } from './graphics-transform-model'

const triangle: Point[] = [{ x: 1, y: 0 }, { x: 2, y: 0 }, { x: 1, y: 1 }]
const svgPoint = ({x,y}: Point) => `${160 + x*22},${125 - y*22}`

export function GraphicsTransformLab() {
  const [angle, setAngle] = useState(90)
  const [offset, setOffset] = useState(3)
  const [order, setOrder] = useState<TransformOrder>('rotate-first')
  const result = triangle.map(p => transformPoint(p, angle, {x:offset,y:0}, order))
  return <section aria-labelledby="transform-title" className="space-y-4 border-y-2 border-primary bg-card p-4 sm:p-6">
    <p className="folio">Graphics table / Unit 2</p>
    <h3 id="transform-title" className="text-xl font-bold">Same steps, different order</h3>
    <p className="text-sm text-muted-foreground">Rotate a triangle about the world origin and shift it along x. Swap the order and watch the final coordinates change. This is a coordinate simulation, not an OpenGL runtime.</p>
    <div className="grid gap-3 sm:grid-cols-3">
      <label className="grid gap-1 text-sm font-semibold">Rotation ({angle}°)
        <input type="range" min="-180" max="180" step="15" value={angle} onChange={e=>setAngle(Number(e.target.value))} />
      </label>
      <label className="grid gap-1 text-sm font-semibold">Shift along x ({offset})
        <input type="range" min="-3" max="3" step="1" value={offset} onChange={e=>setOffset(Number(e.target.value))} />
      </label>
      <label className="grid gap-1 text-sm font-semibold">Operation order
        <select value={order} onChange={e=>setOrder(e.target.value === 'translate-first' ? 'translate-first' : 'rotate-first')} className="min-h-11 rounded-md border bg-background px-2">
          <option value="rotate-first">Rotate → translate</option><option value="translate-first">Translate → rotate</option>
        </select>
      </label>
    </div>
    <figure className="border bg-background p-2">
      <svg viewBox="0 0 320 250" className="mx-auto block max-h-72 w-full" aria-hidden="true">
        <path d="M15 125H305 M160 12V238" className="stroke-border" />
        <polygon points={triangle.map(svgPoint).join(' ')} className="stroke-foreground" fill="none" strokeDasharray="4 3" />
        <polygon points={result.map(svgPoint).join(' ')} className="fill-primary/15 stroke-primary" strokeWidth="2" />
        {result.map((p, i) => <circle key={i} cx={160+p.x*22} cy={125-p.y*22} r="3" className="fill-primary" />)}
      </svg>
      <figcaption className="p-2 text-xs text-muted-foreground">Dashed: original triangle. Solid: result. Positive y points upward.</figcaption>
    </figure>
    <p role="status" className="font-mono text-sm">Vertex A: (1, 0) → ({result[0].x}, {result[0].y})</p>
    <div className="flex flex-wrap gap-3">
      <button type="button" className="min-h-11 rounded-md border px-4 font-semibold" onClick={()=>{setAngle(90);setOffset(3);setOrder('rotate-first')}}>Reset example</button>
      <Link href="/materials?semester=3&q=Animation+Techniques" className="inline-flex min-h-11 items-center font-semibold text-primary underline">Review Animation Techniques</Link>
    </div>
  </section>
}
