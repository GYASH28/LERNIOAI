export type Bit = 0 | 1
export type Gate = 'AND' | 'OR' | 'NOT' | 'NAND' | 'NOR' | 'XOR' | 'XNOR'
export const GATES: Gate[] = ['AND', 'OR', 'NOT', 'NAND', 'NOR', 'XOR', 'XNOR']
export const invert = (value: Bit): Bit => value === 1 ? 0 : 1
export function evaluateGate(gate: Gate, a: Bit, b: Bit): Bit {
  const and = (a & b) as Bit
  const or = (a | b) as Bit
  const xor = (a ^ b) as Bit
  switch (gate) {
    case 'AND': return and
    case 'OR': return or
    case 'NOT': return invert(a)
    case 'NAND': return invert(and)
    case 'NOR': return invert(or)
    case 'XOR': return xor
    case 'XNOR': return invert(xor)
  }
}
export function gateTruthTable(gate: Gate) {
  const pairs: [Bit,Bit][] = gate === 'NOT' ? [[0,0],[1,0]] : [[0,0],[0,1],[1,0],[1,1]]
  return pairs.map(([a,b]) => ({ a,b,y:evaluateGate(gate,a,b) }))
}
export function mux4(inputs: readonly [Bit,Bit,Bit,Bit], s1: Bit, s0: Bit): Bit { return inputs[s1 * 2 + s0] }
export function jkNext(q: Bit, j: Bit, k: Bit): Bit {
  if (j === 0 && k === 0) return q
  if (j === 0 && k === 1) return 0
  if (j === 1 && k === 0) return 1
  return invert(q)
}
export function clockCounter4(value: number, direction: 'up'|'down'): number {
  return ((Math.trunc(value) + (direction === 'up' ? 1 : -1)) % 16 + 16) % 16
}
