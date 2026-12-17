'use client'

import Link from 'next/link'
import { useState } from 'react'
import { ArrowRight, RotateCcw, Search, Library, Orbit, Bot, FlaskConical, ArrowUpRight, Compass } from 'lucide-react'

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

type Course = {
  code: string
  name: string
  semester: number
  lessons: Array<{ title: string; slug: string }>
}

export function Hero({isAuthenticated, courses}: {isAuthenticated:boolean; courses:Course[]}) {
  const [term, setTerm] = useState('')
  const query = term.trim().toLowerCase()
  const results = query ? courses.flatMap(course => {
    const base = { code: course.code, semester: course.semester }
    if ([course.name,course.code].some(value => value.toLowerCase().includes(query))) {
      return [{...base, title:course.name, path:'/materials?subject='+course.code}]
    }
    return course.lessons.filter(l => l.title.toLowerCase().includes(query)).map(l => ({
      ...base, title:l.title, path:'/materials/lesson/'+course.code+'/'+l.slug,
    }))
  }) : []
  function enter(path:string) {
    return isAuthenticated ? path : '/sign-in?callbackUrl='+encodeURIComponent(path)
  }
  return (
    <>
      <section className="skyline" data-landing-hero aria-labelledby="hero-heading">
        <div className="skyline-copy">
          <p><Orbit size={20}/> CWIT Pune <span/> Diploma engineering</p>
          <h1 id="hero-heading">Learn it.<br/><em>Build it.</em></h1>
          <div className="skyline-intro">Pick a topic, watch it work and test yourself. Your notes, labs and exam prep live here.</div>
          <div className="skyline-actions">
            <Link href={isAuthenticated?'/dashboard':'/sign-up'}>{isAuthenticated?'My dashboard':'Get started'} <ArrowRight size={19}/></Link>
            <a href="#directory">Find a subject</a>
          </div>
        </div>
        <div className="skyline-map">
          <a className="pin pin-lab" href="#product"><FlaskConical size={16}/>Logic lab</a>
          <a className="pin pin-leo" href="#ai-tutor"><Bot size={16}/>Ask LEO</a>
          <a className="pin pin-library" href="#directory"><Library size={16}/>Library</a>
        </div>
      </section>
      <div className="departures" id="directory">
        <div className="departure-grid">
          <div><p><Compass size={17}/> Study directory</p><h2>Where to next?</h2></div>
          <div className="departure-search">
            <form role="search" onSubmit={e=>{
              e.preventDefault()
              if (results.length) document.getElementById('first-course')?.focus()
              else if (!query) e.currentTarget.querySelector('input')?.focus()
            }}>
              <Search size={22}/>
              <input type="search" aria-label="Find a subject or lesson" placeholder="Search courses, topics or codes" value={term}
                onChange={e=>setTerm(e.target.value)} onKeyDown={e=>{if(e.key==='Escape') setTerm('')}}/>
              <button type="submit" aria-label="Go to first result"><ArrowRight size={21}/></button>
            </form>
            <div className="suggestions">
              {['Data Structures','Networks','Maths'].map(t=><button key={t} onClick={()=>setTerm(t==='Maths'?'Mathematics':t)}>{t}</button>)}
            </div>
          </div>
          <Link className="all-materials" href={enter('/materials')}>All materials <ArrowUpRight size={19}/></Link>
          {query && <div className="matches">
            <div role="status">{results.length ? results.length+' matches' : 'No matches. Try a course title or a shorter keyword.'}</div>
            {results.slice(0,6).map((r,i)=><Link key={r.path} id={!i?'first-course':undefined} href={enter(r.path)} prefetch={false}>
              <small>Sem {r.semester} · {r.code}</small><strong>{r.title}</strong><ArrowUpRight size={18}/>
            </Link>)}
            {results.length>6 && <Link href={enter('/materials?q='+encodeURIComponent(term))}>See all matches</Link>}
          </div>}
        </div>
      </div>
      <section className="workbench" id="product">
        <div>
          <p className="folio">Open lab &nbsp; / &nbsp; Digital electronics</p>
          <h2 className="marketing-h2">Light up<br/>a logic gate.</h2>
          <p>Try switching A and B. Can you get a 1 with both inputs on? Change the gate and see what happens.</p>
          <Link href={enter('/labs')}>Explore labs <ArrowRight size={18}/></Link>
        </div>
        <Circuit/>
      </section>
    </>
  )
}
