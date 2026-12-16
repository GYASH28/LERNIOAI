import { describe, expect, it } from 'vitest'
import { GATES, gateTruthTable, evaluateGate, mux4, jkNext, clockCounter4 } from './digital-logic'
describe('digital logic playground', () => {
  it('computes every binary truth table correctly', () => {
    const expected = { AND:[0,0,0,1],OR:[0,1,1,1],NOT:[1,0],NAND:[1,1,1,0],NOR:[1,0,0,0],XOR:[0,1,1,0],XNOR:[1,0,0,1] }
    for (const gate of GATES) expect(gateTruthTable(gate).map(row=>row.y)).toEqual(expected[gate])
    expect(evaluateGate('NOT', 0, 1)).toBe(1)
  })
  it('selects only the addressed multiplexer input', () => {
    expect(mux4([0,1,0,1],0,1)).toBe(1)
    expect(mux4([1,1,0,0],1,0)).toBe(0)
  })
  it('handles JK hold, set, reset and toggle', () => {
    expect(jkNext(1,0,0)).toBe(1)
    expect(jkNext(1,0,1)).toBe(0)
    expect(jkNext(0,1,0)).toBe(1)
    expect(jkNext(0,1,1)).toBe(1)
    expect(jkNext(1,1,1)).toBe(0)
  })
  it('wraps a four-bit counter in both directions', () => {
    expect(clockCounter4(15,'up')).toBe(0)
    expect(clockCounter4(0,'down')).toBe(15)
  })
})
