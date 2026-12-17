'use client'

import Link from 'next/link'
import { useState } from 'react'
import { ArrowRight, RotateCcw } from 'lucide-react'

const gates = ['AND', 'OR', 'XOR'] as const
const rules = ['Both inputs must be on.', 'At least one input must be on.', 'Exactly one input must be on.']

export function Circuit() {
  const [a, setA] = useState(true)
  const [b, setB] = useState(false)
  const [gate, setGate] = useState(2)
  const lit = [a && b, a || b, a !== b][gate]
  return (
    <section className="circuit" aria-label="Interactive logic circuit">
      <header><span>Lab 01 / Digital logic</span>
        <button aria-label="Reset circuit" onClick={() => { setA(true); setB(false); setGate(2) }}><RotateCcw size={17}/></button>
      </header>
      <div className="wiring">
        <svg viewBox="0 0 480 272" fill="none" aria-hidden="true" strokeWidth="4" strokeLinejoin="round">
          <g stroke="#8298ce" strokeWidth="1" strokeDasharray="4 5">
            <path d="M20 136H460M240 12V260M156 56H330V216H156Z"/>
          </g>
          <path d="M60 68H115V105H210" stroke={a?'#ffda53':'#7792d2'}/>
          <path d="M60 204H115V167H210" stroke={b?'#ffda53':'#7792d2'}/>
          <g stroke={lit?'#ffda53':'#7792d2'}>
            <path d="M310 136H408"/>
            {lit && Array.from({length:12},(_,i)=><path key={i} d="M411 85V70" transform={`rotate(${i*30} 411 136)`}/>)}
            <circle cx="411" cy="136" r="37" fill={lit?'#ffda53':'#142b72'}/>
          </g>
          <g stroke="#fff" fill="#1239a7">
            <path d={gate===0?'M174 62H245A74 74 0 0 1 245 210H174Z':'M174 62Q270 62 326 136Q270 210 174 210Q235 136 174 62Z'}/>
            {gate===2 && <path d="M155 62Q216 136 155 210" fill="none"/>}
          </g>
          <g fontSize="24" textAnchor="middle" stroke="none" fontFamily="monospace">
            <text x="253" y="144" fill="white">{gates[gate]}</text>
            <text x="411" y="145" fill={lit?'#102150':'white'}>{Number(lit)}</text>
          </g>
        </svg>
        {[a,b].map((value,i)=><button key={i} aria-label={`Input ${i?'B':'A'}`} aria-pressed={value}
          onClick={()=>i?setB(!b):setA(!a)}>{i?'B':'A'} · {Number(value)}</button>)}
      </div>
      <div className="gate-select">{gates.map((name,i)=><button key={name} aria-pressed={i===gate} onClick={()=>setGate(i)}>{name}</button>)}</div>
      <output aria-live="polite"><strong>{lit?'On':'Off'}</strong> {rules[gate]}</output>
    </section>
  )
}

export function Hero({ isAuthenticated = false }: { isAuthenticated?: boolean }) {
  return (
    <section className="notebook" id="product" data-landing-hero aria-labelledby="hero-heading">
      <div className="marketing-container notebook-grid">
        <div>
          <p className="folio">CWIT Pune / Diploma engineering</p>
          <h1 id="hero-heading">Learn by<br/><em>doing.</em></h1>
          <p className="intro-copy">Work through your syllabus with lesson notes, videos and practice questions. Ask LEO when a step doesn’t click.</p>
          <div className="flex flex-wrap items-center gap-6">
            <Link className="start-study" href={isAuthenticated?'/dashboard':'/sign-up'}>{isAuthenticated?'Open dashboard':'Start learning'} <ArrowRight size={18}/></Link>
            <Link className="font-semibold underline underline-offset-4" href="#how-it-works">See how it works</Link>
          </div>
        </div>
        <div><Circuit/><p className="mt-4 text-sm text-muted-foreground">Try it here. Switch A or B, then change the gate to compare outputs.</p></div>
      </div>
    </section>
  )
}
