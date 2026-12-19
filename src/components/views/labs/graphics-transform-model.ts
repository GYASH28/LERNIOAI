export type Point = { x: number; y: number }
export type TransformOrder = 'rotate-first' | 'translate-first'
const round = (value: number) => Number(value.toFixed(4))

export function transformPoint(point: Point, angle: number, offset: Point, order: TransformOrder) {
  const rad = angle * Math.PI / 180
  const translate = ({ x, y }: Point) => ({ x: x + offset.x, y: y + offset.y })
  const rotate = ({ x, y }: Point) => ({ x: x * Math.cos(rad) - y * Math.sin(rad), y: x * Math.sin(rad) + y * Math.cos(rad) })
  const next = order === 'rotate-first' ? translate(rotate(point)) : rotate(translate(point))
  return { x: round(next.x), y: round(next.y) }
}
