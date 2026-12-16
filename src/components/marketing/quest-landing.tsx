'use client'
import Link from 'next/link'
import { useState } from 'react'
import { ArrowDown, ArrowRight, BookOpen, Brain, Braces, CircuitBoard, Code2, Compass, FlaskConical, Layers, Play, RotateCcw, Sparkles, Timer, Zap, GraduationCap, CheckCircle2, BarChart3 } from 'lucide-react'
import { evaluateGate, type Bit } from '@/lib/digital-logic'
import { QuestOpening } from './quest-opening'
import { PublicHeader } from './public-header'
import { PublicFooter } from './public-footer'

const chapters = [
  { href: '/materials/lesson/R23CP6404/oop-concepts', title: 'OOP', subtitle: 'Object-oriented programming', tag: '01 / CODE', symbol: 'C++', tone: 'lilac', description: 'Understand classes, objects and inheritance through examples, code and active recall.', icon: Braces },
  { href: '/materials/lesson/R23CI2603/logic-gates-boolean-algebra-and-logic-families', title: 'DTM', subtitle: 'Digital techniques & microcontrollers', tag: '02 / BUILD', symbol: '01', tone: 'butter', description: 'Explore gates, multiplexers, registers and digital circuits in an interactive workbench.', icon: CircuitBoard },
  { href: '/materials/lesson/R23CP2402/introduction-to-data-structures', title: 'Data Structures', subtitle: 'Algorithms & logical thinking', tag: '03 / EXPLORE', symbol: '[ ]', tone: 'mint', description: 'See how searching, sorting, stacks, queues and linked structures actually work.', icon: Layers },
  { href: '/materials/lesson/R23CI2604/iot-fundamentals-architecture-and-data-flow', title: 'IoT', subtitle: 'Internet of Things', tag: '04 / CONNECT', symbol: 'IoT', tone: 'rose', description: 'Study connected devices, Raspberry Pi, communication protocols and applications.', icon: FlaskConical },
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
function MiniPractice(){
 const questions=[{q:'Which of these is a key feature of OOP?',options:['Encapsulation','Compilation','Linear execution','High-level syntax'],answer:0,why:'Encapsulation groups data and behavior, controlling access to an object’s internal state.'},{q:'Which structure follows last-in, first-out?',options:['Queue','Stack','Tree','Graph'],answer:1,why:'A stack removes the most recently added item first.'},{q:'When is the output of an AND gate high?',options:['Either input is 1','Both inputs are 0','Both inputs are 1','The inputs differ'],answer:2,why:'For a two-input AND gate, the output is 1 only when both inputs are 1.'}]
 const [index,setIndex]=useState(0),[answer,setAnswer]=useState<number|null>(null),[checked,setChecked]=useState(false),[score,setScore]=useState(0),[complete,setComplete]=useState(false)
 const item=questions[index]
 function next(){if(index===questions.length-1){setComplete(true);return}setIndex(index+1);setAnswer(null);setChecked(false)}
 function restart(){setIndex(0);setAnswer(null);setChecked(false);setScore(0);setComplete(false)}
 return <div className="spread-quiz"><div className="spread-quiz-top"><span>QUICK PRACTICE</span><span>{complete?'Complete':(index+1)+' / '+questions.length}</span></div>{complete?<div className="spread-quiz-result"><CheckCircle2 size={32}/><h3>{score} out of {questions.length} correct</h3><p>Nice work. Keep exploring your subjects.</p><button type="button" onClick={restart}>Try again <RotateCcw size={15}/></button></div>:<><div className="spread-quiz-progress"><span style={{width:((index+1)/questions.length*100)+'%'}}/></div><h3>{item.q}</h3><div role="group" aria-label="Choose an answer" className="spread-quiz-options">{item.options.map((o,i)=><button key={o} type="button" aria-pressed={answer===i} disabled={checked} data-result={checked?(i===item.answer?'correct':i===answer?'incorrect':undefined):undefined} onClick={()=>setAnswer(i)}><span aria-hidden="true">{String.fromCharCode(65+i)}</span>{o}</button>)}</div>{checked&&<p className="spread-quiz-explanation" role="status">{answer===item.answer?'Correct! ':'Not quite. '}{item.why}</p>}<div className="spread-quiz-actions"><button type="button" onClick={restart} className="spread-quiz-reset">Reset</button>{checked?<button type="button" onClick={next}>{index===questions.length-1?'See results':'Next question'} <ArrowRight size={16}/></button>:<button type="button" disabled={answer===null} onClick={()=>{if(answer===null||checked)return;setChecked(true);if(answer===item.answer)setScore(s=>s+1)}}>Check answer <ArrowRight size={16}/></button>}</div></>}</div>
}

export function QuestLanding({isAuthenticated}:{isAuthenticated:boolean}) {
  const enter=isAuthenticated?'/dashboard':'/sign-up'
  const [mode,setMode]=useState(0)
  return <div className="quest-public">
    <PublicHeader isAuthenticated={isAuthenticated}/>
    <main id="main-content">
      <section className="ql-hero" id="product">
        <div className="ql-hero-copy">
          <p className="ql-kicker"><span className="ql-dot"/> THE DIPLOMA STUDY CLUB <span className="ql-edition">VOL. 01</span></p>
          <h1>Study smarter.<br/>Make it <em>stick.</em></h1>
          <p className="ql-lede">Your diploma subjects, finally making sense. Clear concepts, interactive labs and exam-ready practice — all in one place.</p>
          <div className="ql-actions"><Link href={enter} className="ql-button">{isAuthenticated?'Open dashboard':'Start learning'} <ArrowRight size={20}/></Link><a href="#try" className="ql-text-link"><Play size={17}/> Try a live demo</a></div>
          <div className="spread-benefit-row"><span><GraduationCap size={23}/>Diploma<br/>focused</span><span><Zap size={23}/>Practice &<br/>revision</span><span><BarChart3 size={23}/>Exam<br/>ready</span></div>
        </div>
        <div className="spread-illustration"><span className="spread-art-tag">THE STUDY CLUB</span><img src="/brand/study-companion.svg" alt="" width="620" height="410" fetchPriority="high"/><span className="spread-art-caption">A little progress goes a long way.</span></div>
        <div className="spread-preview" aria-label="Interactive study workspace preview">
          <div className="spread-preview-toolbar"><span aria-hidden="true"><i/><i/><i/></span><span>YOUR STUDY DESK</span><BookOpen size={14}/></div>
          <div className="spread-preview-inner"><aside aria-hidden="true"><img src="/brand/lernio-wordmark-dark.svg" width="98" height="41" alt=""/><span><Compass size={14}/> Home</span><span className="spread-preview-active"><BookOpen size={14}/> Learn</span><span><Brain size={14}/> Practice</span><span><BarChart3 size={14}/> Progress</span></aside><div className="spread-preview-content"><p className="spread-preview-breadcrumb">OOP / UNIT 01</p><h2>{['What is OOP?','Check your recall','Build something','Ask a better question'][mode]}</h2><p>{['Object-oriented programming groups related data and behavior into objects.','A class is a blueprint; an object is an instance of that blueprint.','Create an instance, call a method and watch its state change.','Break a difficult concept into smaller questions.'][mode]}</p><div className="spread-concept-diagram" aria-hidden="true"><div><strong>{mode===2?'Account':'Class'}</strong><span>Attributes</span><span>Methods</span></div><span>→</span><div><strong>{mode===2?'Savings':'Object'}</strong><span>Instance</span><span>Own state</span></div></div><div className="spread-preview-tabs" aria-label="Preview study modes">{modes.map(({name,icon:Icon},i)=><button key={name} type="button" aria-pressed={mode===i} onClick={()=>setMode(i)}><Icon size={15}/>{name}</button>)}</div></div></div>
          <Link className="spread-preview-link" href={isAuthenticated?'/materials/lesson/R23CP6404/oop-concepts':'/sign-up'}>Explore a real lesson <ArrowRight size={15}/></Link>
        </div>
      </section>
      <section className="spread-subjects" id="subjects"><div className="spread-subject-title"><p className="ql-kicker">01 / LEARN</p><h2>Explore<br/>subjects<span>.</span></h2></div><div className="spread-subject-grid">{chapters.map(chapter=><Link href={isAuthenticated?chapter.href:'/sign-up'} key={chapter.title} className="spread-subject" data-tone={chapter.tone}><chapter.icon aria-hidden="true" size={32} strokeWidth={1.8}/><div><h3>{chapter.title}</h3><p>{chapter.subtitle}</p></div><ArrowRight size={18} aria-hidden="true"/></Link>)}</div></section>
      <div className="spread-lower"><section id="try" className="spread-demo"><div className="spread-section-heading"><p className="ql-kicker">02 / TRY IT</p><h2><Play size={25}/> Try a quick demo.</h2><p>Explore a real question or experiment with a logic gate. No account needed.</p></div><MiniPractice/><details className="spread-circuit" open><summary>Digital logic playground</summary><DemoBench/></details></section><section id="how-it-works" className="spread-why"><div className="spread-section-heading"><p className="ql-kicker">03 / THE STUDY LOOP</p><h2>Why Lernio?</h2></div>{[{icon:GraduationCap,title:'Built for diploma students',body:'Find curriculum-aligned explanations, examples and resources for your semester.'},{icon:Zap,title:'Learn by doing',body:'Go beyond reading with real questions and interactive engineering labs.'},{icon:BarChart3,title:'Track your progress',body:'Return to lessons, build your revision routine and see your study activity.'}].map((item,i)=><article className="spread-benefit" key={item.title} data-tone={['rose','butter','mint'][i]}><span><item.icon size={27}/></span><div><h3>{item.title}</h3><p>{item.body}</p></div></article>)}<div className="spread-note"><span aria-hidden="true">✳</span><h3>Your diploma<br/>study companion.</h3><p>Less confusion. More understanding.</p><Link href={enter}>Start your next chapter <ArrowRight size={16}/></Link></div></section></div>
      <section className="ql-final" id="ai-tutor"><div><p className="ql-kicker">04 / The next chapter</p><h2>Meet your<br/>study companion.</h2><p>LEO helps you break down hard concepts, while your workspace brings lessons, exams, planning and revision together.</p><Link href={enter} className="ql-button">{isAuthenticated?'Open your workspace':'Create your student profile'} <ArrowRight size={20}/></Link></div><div className="ql-final-art" aria-hidden="true"><Code2 size={80} strokeWidth={1.4}/><Zap size={42}/><span>Good<br/>things<br/>take practice.</span></div></section>
      <section className="ql-section ql-faq" id="faq"><p className="ql-kicker">05 / Before you begin</p><h2>Good to know.</h2>{[{q:'Who is Lernio for?',a:'Lernio is designed for CWIT diploma students in Computer Engineering and Computer Engineering & IoT.'},{q:'Can I use it on my phone?',a:'Yes. The website is designed for desktop and mobile browsers.'},{q:'Do I need a new account?',a:'Existing students can sign in using their original account. New students can create a profile.'},{q:'Are all lessons and videos reviewed?',a:'Coverage varies by subject. Unreviewed study notes and external video suggestions are distinguished from reviewed curriculum material.'}].map(item=><details key={item.q}><summary>{item.q}</summary><p>{item.a}</p></details>)}</section>
    </main>
    <PublicFooter/>
    <QuestOpening/>
  </div>
}
