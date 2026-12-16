'use client'
import { useState } from 'react'
import { Clock, RotateCcw, CircuitBoard } from 'lucide-react'
import { GATES, evaluateGate, gateTruthTable, mux4, jkNext, clockCounter4, invert, type Bit, type Gate } from '@/lib/digital-logic'

const gateFormula: Record<Gate,string> = { AND:'Y = A · B', OR:'Y = A + B', NOT:'Y = ¬A', NAND:'Y = ¬(A · B)', NOR:'Y = ¬(A + B)', XOR:'Y = A ⊕ B', XNOR:'Y = ¬(A ⊕ B)' }
function BitSwitch({ label, value, onChange }: { label: string; value: Bit; onChange: (value: Bit)=>void }) {
  return <button type="button" onClick={()=>onChange(invert(value))} aria-pressed={value===1} aria-label={label+' = '+value+'; toggle'} className="quest-bit-switch" data-high={value===1}><span>{label}</span><strong>{value}</strong></button>
}
export function DigitalLogicLab() {
  const [mode,setMode]=useState<'gates'|'mux'|'jk'|'counter'>('gates')
  const [gate,setGate]=useState<Gate>('AND')
  const [a,setA]=useState<Bit>(0), [b,setB]=useState<Bit>(0)
  const [inputs,setInputs]=useState<[Bit,Bit,Bit,Bit]>([0,1,0,1])
  const [s1,setS1]=useState<Bit>(0), [s0,setS0]=useState<Bit>(0)
  const [j,setJ]=useState<Bit>(0), [k,setK]=useState<Bit>(0), [q,setQ]=useState<Bit>(0)
  const [count,setCount]=useState(0), [direction,setDirection]=useState<'up'|'down'>('up')
  const y=evaluateGate(gate,a,b)
  const output=mode==='gates'?y:mode==='mux'?mux4(inputs,s1,s0):q
  return <div className="quest-circuit">
    <div className="quest-section-title"><div><p className="quest-eyebrow text-primary">BIT QUEST / INTERACTIVE BENCH</p><h2>Digital logic playground</h2></div><CircuitBoard size={28}/></div>
    <div className="quest-circuit__modes" aria-label="Circuit mode">{([{id:'gates',label:'Logic gates'},{id:'mux',label:'4:1 MUX'},{id:'jk',label:'JK flip-flop'},{id:'counter',label:'4-bit counter'}] as const).map(item=><button type="button" key={item.id} aria-pressed={mode===item.id} onClick={()=>setMode(item.id)}>{item.label}</button>)}</div>
    <div className="quest-circuit__bench">
      <section className="quest-circuit__controls">
        <p className="quest-eyebrow">01 / Controls</p>
        {mode==='gates'&&<><label className="text-sm font-semibold" htmlFor="gate-type">Gate type</label><select id="gate-type" className="rounded-lg border bg-background p-2" value={gate} onChange={e=>setGate(e.target.value as Gate)}>{GATES.map(g=><option key={g}>{g}</option>)}</select><BitSwitch label="A" value={a} onChange={setA}/>{gate!=='NOT'&&<BitSwitch label="B" value={b} onChange={setB}/>}<p className="text-sm text-muted-foreground">{gateFormula[gate]}</p></>}
        {mode==='mux'&&<>{inputs.map((value,i)=><BitSwitch key={i} label={'D'+i} value={value} onChange={next=>setInputs(prev=>prev.map((v,index)=>index===i?next:v) as [Bit,Bit,Bit,Bit])}/>)}<BitSwitch label="S1" value={s1} onChange={setS1}/><BitSwitch label="S0" value={s0} onChange={setS0}/><p className="text-sm">Selected input: D{s1*2+s0}</p></>}
        {mode==='jk'&&<><BitSwitch label="J" value={j} onChange={setJ}/><BitSwitch label="K" value={k} onChange={setK}/><button type="button" className="quest-clock" onClick={()=>setQ(old=>jkNext(old,j,k))}><Clock size={18}/> Rising clock edge</button><button type="button" className="quest-clock quest-clock--reset" onClick={()=>setQ(0)}><RotateCcw size={16}/> Reset Q</button><p className="text-sm text-muted-foreground">Q holds until the next clock edge.</p></>}
        {mode==='counter'&&<><label htmlFor="counter-direction" className="text-sm font-semibold">Direction</label><select id="counter-direction" className="rounded-lg border bg-background p-2" value={direction} onChange={e=>setDirection(e.target.value as 'up'|'down')}><option value="up">Count up</option><option value="down">Count down</option></select><button type="button" className="quest-clock" onClick={()=>setCount(old=>clockCounter4(old,direction))}><Clock size={18}/> Clock pulse</button><button type="button" className="quest-clock quest-clock--reset" onClick={()=>setCount(0)}><RotateCcw size={16}/> Reset</button></>}
      </section>
      <section className="quest-circuit__display">
        <p className="quest-eyebrow">02 / Live circuit</p>
        {mode==='counter'?<div className="quest-counter"><div className="quest-counter__digits">{count.toString(2).padStart(4,'0').split('').map((bit,i)=><span key={i} data-high={bit==='1'}>{bit}</span>)}</div><p>Decimal output: <strong>{count}</strong> / 15</p><p className="text-sm text-muted-foreground">Four bits · modulus 16</p></div>:<><svg viewBox="0 0 400 220" role="img" aria-label={(mode==='gates'?gate:mode==='mux'?'Multiplexer':'JK flip-flop')+' output '+output} className="quest-circuit__svg">
          <defs><pattern id="circuit-grid" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" fill="currentColor" opacity=".13"/></pattern></defs><rect width="400" height="220" fill="url(#circuit-grid)"/>
          {(mode==='mux'?inputs:mode==='jk'?[j,k]:gate==='NOT'?[a]:[a,b]).map((value,i,arr)=>{const ypos=110+(i-(arr.length-1)/2)*36;return <g key={i}><text x="14" y={ypos+5} fontSize="13" fill="currentColor">{mode==='mux'?'D'+i:mode==='jk'?['J','K'][i]:['A','B'][i]}={value}</text><path d={'M66 '+ypos+' H138'} stroke={value?'#269875':'#9a968b'} strokeWidth="3" fill="none"/><circle cx="138" cy={ypos} r="3.5" fill={value?'#269875':'#9a968b'}/></g>})}
          <rect x="138" y="45" width="128" height="130" rx="13" fill="#d8cbff" stroke="#282622" strokeWidth="2"/>
          <text x="202" y="105" fontSize="24" fontWeight="700" textAnchor="middle" fill="#282622">{mode==='gates'?gate:mode==='mux'?'MUX 4:1':'JK'}</text>
          <text x="202" y="130" fontSize="12" textAnchor="middle" fill="#51436f">{mode==='mux'?'S1 S0 = '+s1+s0:mode==='jk'?'Clocked':'Logic block'}</text>
          <path d="M266 110 H326" stroke={output?'#269875':'#9a968b'} strokeWidth="4"/>
          <circle cx="345" cy="110" r="18" fill={output?'#99dfb7':'#d5d1c8'} stroke="#282622" strokeWidth="2"/>
          <text x="345" y="115" fontSize="15" fontWeight="700" textAnchor="middle" fill="#282622">{output}</text>
          <text x="345" y="145" fontSize="12" textAnchor="middle" fill="currentColor">{mode==='jk'?'Q':'Y'}</text>
        </svg><p className="text-sm text-muted-foreground">Simplified functional block diagram · green wires carry logic 1.</p><div className="quest-output" role="status">Output <strong>{output}</strong></div></>}
      </section>
    </div>
    {mode==='gates'&&<section className="quest-circuit__table"><p className="quest-eyebrow">03 / Truth table</p><table><thead><tr><th>A</th>{gate!=='NOT'&&<th>B</th>}<th>Y</th></tr></thead><tbody>{gateTruthTable(gate).map(row=><tr key={row.a+':'+row.b} data-active={row.a===a&&(gate==='NOT'||row.b===b)}><td>{row.a}</td>{gate!=='NOT'&&<td>{row.b}</td>}<td>{row.y}</td></tr>)}</tbody></table></section>}
    {mode==='jk'&&<section className="quest-circuit__table"><p className="quest-eyebrow">03 / Characteristic table</p><table><thead><tr><th>J</th><th>K</th><th>Next Q</th></tr></thead><tbody>{([[0,0,'Hold'],[0,1,'Reset'],[1,0,'Set'],[1,1,'Toggle']] as const).map(row=><tr key={row[2]} data-active={row[0]===j&&row[1]===k}><td>{row[0]}</td><td>{row[1]}</td><td>{row[2]}</td></tr>)}</tbody></table></section>}
  </div>
}
