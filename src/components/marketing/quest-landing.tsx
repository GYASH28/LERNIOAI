'use client'
import Link from 'next/link'
import { useState } from 'react'
import { ArrowDown, ArrowRight, BookOpen, Brain, Braces, CircuitBoard, Code2, Compass, FlaskConical, Layers, Play, RotateCcw, Sparkles, Timer, Zap } from 'lucide-react'
import { evaluateGate, type Bit } from '@/lib/digital-logic'
import { QuestOpening } from './quest-opening'
import { PublicHeader } from './public-header'
import { PublicFooter } from './public-footer'

const chapters = [
  { href: '/materials/lesson/R23CP6404/oop-concepts', title: 'Object Quest', subtitle: 'Object-oriented programming', tag: '01 / CODE', symbol: 'C++', tone: 'lilac', description: 'Understand classes, objects and inheritance through examples, code and active recall.', icon: Braces },
  { href: '/materials/lesson/R23CI2603/logic-gates-boolean-algebra-and-logic-families', title: 'BIT Quest', subtitle: 'Digital techniques & microcontrollers', tag: '02 / BUILD', symbol: '01', tone: 'mint', description: 'Explore gates, multiplexers, registers and digital circuits in an interactive workbench.', icon: CircuitBoard },
  { href: '/materials/lesson/R23CP2402/introduction-to-data-structures', title: 'Data Structures', subtitle: 'Algorithms & logical thinking', tag: '03 / EXPLORE', symbol: '[ ]', tone: 'butter', description: 'See how searching, sorting, stacks, queues and linked structures actually work.', icon: Layers },
  { href: '/materials/lesson/R23CI2604/iot-fundamentals-architecture-and-data-flow', title: 'IoT Studio', subtitle: 'Internet of Things', tag: '04 / CONNECT', symbol: 'IoT', tone: 'peach', description: 'Study connected devices, Raspberry Pi, communication protocols and applications.', icon: FlaskConical },
] as const

const modes = [
  { name: 'Read', icon: BookOpen, desc: 'Structured chapters, examples and diagrams' },
  { name: 'Recall', icon: Brain, desc: 'Flashcards and real practice questions' },
  { name: 'Build', icon: CircuitBoard, desc: 'Explore interactive simulations' },
  { name: 'Ask LEO', icon: Sparkles, desc: 'Get AI explanations when connected' },
] as const

function DemoBench() {
  const [a, setA] = useState<Bit>(1)
  const [b, setB] = useState<Bit>(0)
  const [gate, setGate] = useState<'AND'|'OR'|'XOR'>('AND')
  const y = evaluateGate(gate, a, b)
  return <div className="ql-bench">
    <div className="ql-windowbar"><span className="ql-windowdots" aria-hidden="true"><i/><i/><i/></span><span>BIT QUEST / 01</span><span className="ql-live"><i/> Interactive</span></div>
    <div className="ql-bench-body">
      <div className="ql-bench-controls"><div className="ql-kicker">Try it yourself</div><h3>Make a signal.</h3><p>Choose a gate, toggle its inputs, and see what happens.</p>
        <div className="ql-demo-select" aria-label="Select logic gate">{(['AND','OR','XOR'] as const).map(g=><button key={g} type="button" onClick={()=>setGate(g)} aria-pressed={gate===g}>{g}</button>)}</div>
        <div className="ql-demo-bits">{([{label:'A',value:a,set:setA},{label:'B',value:b,set:setB}]).map(bit=><button type="button" key={bit.label} aria-pressed={bit.value===1} onClick={()=>bit.set(bit.value===1?0:1)}><span>{bit.label}</span><strong data-high={bit.value===1}>{bit.value}</strong></button>)}</div>
        <button type="button" className="ql-demo-reset" onClick={()=>{setA(1);setB(0);setGate('AND')}}><RotateCcw size={14}/> Reset circuit</button>
      </div>
      <div className="ql-demo-circuit">
        <svg viewBox="0 0 300 210" role="img" aria-label={gate+' gate with inputs '+a+' and '+b+' and output '+y}>
          <path d="M25 70 H85 V88 H108 M25 142 H85 V124 H108" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="3 5"/>
          <path d="M25 70 H85 V88 H108" fill="none" stroke={a?'#17856b':'#97948c'} strokeWidth="3"/>
          <path d="M25 142 H85 V124 H108" fill="none" stroke={b?'#17856b':'#97948c'} strokeWidth="3"/>
          <rect x="108" y="64" width="96" height="84" rx="16" stroke="#252320" strokeWidth="2" fill="#e4d9fb"/>
          <text x="156" y="112" textAnchor="middle" fontSize="22" fontWeight="800" fill="#252320">{gate}</text>
          <path d="M204 106 H264" stroke={y?'#17856b':'#97948c'} fill="none" strokeWidth="4"/>
          <circle cx="274" cy="106" r="14" fill={y?'#90dfae':'#e0ddd4'} stroke="#252320" strokeWidth="2"/>
          <text x="25" y="59" fontSize="12" fill="currentColor">A = {a}</text><text x="25" y="131" fontSize="12" fill="currentColor">B = {b}</text>
          <text x="274" y="141" textAnchor="middle" fontSize="12" fill="currentColor">Y</text>
        </svg>
        <p role="status" className="ql-output">Output <strong>{y}</strong></p>
      </div>
    </div>
  </div>
}
export function QuestLanding({isAuthenticated}:{isAuthenticated:boolean}) {
  const enter=isAuthenticated?'/dashboard':'/sign-up'
  const [mode,setMode]=useState(0)
  return <div className="quest-public">
    <PublicHeader isAuthenticated={isAuthenticated}/>
    <main id="main-content">
      <section className="ql-hero" id="product">
        <div className="ql-hero-copy">
          <p className="ql-kicker"><span className="ql-dot"/> LERNIO / THE STUDY STUDIO <span className="ql-edition">VOL. 01</span></p>
          <h1>Study<br/>outside<br/>the <em>lines.</em><span className="ql-asterisk" aria-hidden="true">✳</span></h1>
          <p className="ql-lede">Your engineering subjects, brought to life. Understand the concept, try it yourself, and walk into the exam ready.</p>
          <div className="ql-actions"><Link href={enter} className="ql-button">{isAuthenticated?'Open dashboard':'Start learning'} <ArrowRight size={20}/></Link><a href="#try" className="ql-text-link"><Play size={17}/> Try a live demo</a></div>
          <div className="ql-hero-foot"><span>Built for CWIT</span><span>R23 curriculum</span><span>COMP & CIoT</span></div>
        </div>
        <div className="ql-hero-art">
          <span className="ql-art-label">FIELD GUIDE / LEARNING REIMAGINED</span>
          <div className="ql-paper ql-paper-back" aria-hidden="true"/>
          <div className="ql-paper ql-paper-middle" aria-hidden="true"/>
          <div className="ql-notebook">
            <div className="ql-notebook-top"><span className="ql-kicker">Your study desk</span><span className="ql-chip">DAY ONE</span></div>
            <div className="ql-notebook-main"><div className="ql-notebook-title">Small steps.<br/>Big ideas<span>.</span></div>
              <svg className="ql-mascot" viewBox="0 0 140 140" role="img" aria-label="LEO study companion">
                <path d="M70 19V8" stroke="#292522" strokeWidth="4" strokeLinecap="round"/><circle cx="70" cy="8" r="5" fill="#f7cc6c" stroke="#292522" strokeWidth="2"/>
                <rect x="15" y="30" width="110" height="84" rx="32" fill="#d5c4f6" stroke="#292522" strokeWidth="3"/><rect x="29" y="44" width="82" height="56" rx="22" fill="#292522"/>
                <path d="M43 66 Q50 56 57 66 M83 66 Q90 56 97 66" stroke="#fff6df" fill="none" strokeWidth="4" strokeLinecap="round"/>
                <path d="M60 80 Q70 88 80 80" stroke="#fff6df" fill="none" strokeWidth="3" strokeLinecap="round"/>
                <path d="M35 114 L30 130 H52 L55 114 M85 114 L88 130 H110 L105 114" stroke="#292522" strokeWidth="2.5" fill="#f7cc6c" strokeLinejoin="round"/>
              </svg>
            </div>
            <div className="ql-notebook-tabs">{modes.map(({name,icon:Icon},i)=><button type="button" key={name} aria-pressed={mode===i} onClick={()=>setMode(i)}><Icon size={20}/><span>{name}</span></button>)}</div>
            <div className="ql-notebook-note"><span className="ql-note-number">0{mode+1}</span><div><strong>{modes[mode].name}</strong><p>{modes[mode].desc}</p></div><ArrowRight size={20}/></div>
          </div>
          <span className="ql-sticker ql-sticker-top" aria-hidden="true">✦</span><span className="ql-sticker ql-sticker-bottom" aria-hidden="true">LEVEL<br/>UP!</span>
          <span className="ql-art-caption">FIG. 01 — THE NEXT CHAPTER IS YOURS.</span>
        </div>
        <a className="ql-scroll" href="#subjects" aria-label="Explore the subject worlds"><ArrowDown size={17}/> Explore the worlds</a>
      </section>
      <div className="ql-strip" aria-label="Learning modes"><span>LEARN <i>✳</i></span><span>BUILD <i>✳</i></span><span>RECALL <i>✳</i></span><span>REPEAT <i>✳</i></span></div>
      <section className="ql-section" id="subjects">
        <div className="ql-section-head"><div><p className="ql-kicker">01 / Choose your world</p><h2>Different subjects.<br/>One adventure.</h2></div><p>Each world has its own way of making the difficult stuff click. Start with your semester, or explore the library.</p></div>
        <div className="ql-worlds">{chapters.map(chapter=><Link href={isAuthenticated?chapter.href:'/sign-up'} key={chapter.title} className="ql-world" data-tone={chapter.tone}><div className="ql-world-art"><span className="ql-kicker">{chapter.tag}</span><span className="ql-world-symbol">{chapter.symbol}</span><chapter.icon size={30}/></div><div className="ql-world-copy"><h3>{chapter.title}</h3><p className="ql-world-sub">{chapter.subtitle}</p><p>{chapter.description}</p><span className="ql-world-link">Explore the studio <ArrowRight size={18}/></span></div></Link>)}</div>
      </section>
      <section className="ql-section ql-demo-section" id="try"><div className="ql-section-head"><div><p className="ql-kicker">02 / Less theory, more doing</p><h2>Don't just read it.<br/>Make it work.</h2></div><p>This is a real mini circuit simulator. Change the controls and see the output update instantly. No account needed.</p></div><DemoBench/></section>
      <section className="ql-section" id="how-it-works"><div className="ql-section-head"><div><p className="ql-kicker">03 / A better study loop</p><h2>Learn it.<br/>Keep it.</h2></div><p>Open one lesson, switch between formats, practise what you remember, and return when it is time to revise.</p></div>
        <div className="ql-process">{[{icon:Compass,title:'Find your chapter',body:'Your department and semester guide your subject selection.'},{icon:BookOpen,title:'Make sense of it',body:'Read explanations, work through examples and experiment in the labs.'},{icon:Timer,title:'Remember it later',body:'Use flashcards, practice questions, notebooks and revision schedules.'}].map((step,i)=><article key={step.title}><span className="ql-kicker">STEP 0{i+1}</span><step.icon size={36} strokeWidth={1.7}/><h3>{step.title}</h3><p>{step.body}</p></article>)}</div>
      </section>
      <section className="ql-final" id="ai-tutor"><div><p className="ql-kicker">04 / The next chapter</p><h2>Meet your<br/>study companion.</h2><p>LEO helps you break down hard concepts, while your workspace brings lessons, exams, planning and revision together.</p><Link href={enter} className="ql-button">{isAuthenticated?'Open your workspace':'Create your student profile'} <ArrowRight size={20}/></Link></div><div className="ql-final-art" aria-hidden="true"><Code2 size={80} strokeWidth={1.4}/><Zap size={42}/><span>Good<br/>things<br/>take practice.</span></div></section>
      <section className="ql-section ql-faq" id="faq"><p className="ql-kicker">05 / Before you begin</p><h2>Good to know.</h2>{[{q:'Who is Lernio for?',a:'Lernio is designed for CWIT diploma students in Computer Engineering and Computer Engineering & IoT.'},{q:'Can I use it on my phone?',a:'Yes. The website is designed for desktop and mobile browsers.'},{q:'Do I need a new account?',a:'Existing students can sign in using their original account. New students can create a profile.'},{q:'Are all lessons and videos reviewed?',a:'Coverage varies by subject. Unreviewed study notes and external video suggestions are distinguished from reviewed curriculum material.'}].map(item=><details key={item.q}><summary>{item.q}</summary><p>{item.a}</p></details>)}</section>
    </main>
    <PublicFooter/>
    <QuestOpening/>
  </div>
}
