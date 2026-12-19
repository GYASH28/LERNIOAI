'use client'

import { Children, isValidElement, useState, type ReactNode } from 'react'
import ReactMarkdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { ArrowDown, ArrowRight, BookOpen, Check, Clipboard, Code2, Lightbulb } from 'lucide-react'
import { formatTutorMarkdown, parseTutorCheck, parseTutorFlow } from '@/lib/leo/core/reply-format'

function FlowDiagram({steps}:{steps:NonNullable<ReturnType<typeof parseTutorFlow>>}) {
  return <figure className="leo-flow" aria-label="Concept flow">
    <figcaption><span>01</span> Concept flow</figcaption>
    <ol>
      {steps.map((step,i)=><li key={i}>
        <div><strong>{step.label}</strong><p>{step.detail}</p></div>
        {i<steps.length-1?<><ArrowRight aria-hidden="true" className="leo-arrow-side" size={16}/><ArrowDown aria-hidden="true" className="leo-arrow-down" size={16}/></>:null}
      </li>)}
    </ol>
  </figure>
}

function QuickCheck({item}:{item:NonNullable<ReturnType<typeof parseTutorCheck>>}) {
  const [selected,setSelected]=useState<number|null>(null)
  return <section className="leo-check" aria-label="Quick check">
    <p className="leo-card-kicker"><Lightbulb size={16} aria-hidden="true"/> Quick check</p>
    <p className="leo-question">{item.question}</p>
    <div className="leo-check-choices">
      {item.choices.map((choice,i)=><button key={i} type="button" aria-pressed={selected===i}
        onClick={()=>setSelected(i)}><span>{String.fromCharCode(65+i)}</span>{choice}</button>)}
    </div>
    {selected!==null?<p className="leo-feedback" role="status">
      <strong>{selected===item.correct?'Correct.':'Not quite.'}</strong>{' '}{item.explanation}
    </p>:null}
  </section>
}

function CodeCard({text,language}:{text:string;language:string}) {
  const [copy,setCopy]=useState<'idle'|'success'|'error'>('idle')
  return <div className="leo-code">
    <div className="leo-code-bar"><span><Code2 size={16} aria-hidden="true"/> {language||'Code'}</span>
      <button type="button" onClick={async()=>{try{await navigator.clipboard.writeText(text);setCopy('success')}catch{setCopy('error')}}}>
        {copy==='success'?<Check size={14} aria-hidden="true"/>:<Clipboard size={14} aria-hidden="true"/>}
        {copy==='success'?'Copied':copy==='error'?'Copy unavailable':'Copy code'}
      </button></div>
    <pre tabIndex={0}><code>{text}</code></pre>
  </div>
}

function PreBlock({children,streaming}:{children:ReactNode;streaming:boolean}) {
  const child=Children.toArray(children)[0]
  if(!isValidElement<{className?:string;children?:ReactNode}>(child)) return <pre>{children}</pre>
  const text=typeof child.props.children==='string'?child.props.children.replace(/\n$/,''):''
  const language=child.props.className?.match(/(?:^|\s)language-([a-z0-9+#_-]{1,36})/i)?.[1]?.toLowerCase()??''
  if(language==='leo-flow'||language==='leo-check') {
    if (streaming) return <p className="leo-rendering" aria-live="polite">Preparing a study card…</p>
    const flow=language==='leo-flow'?parseTutorFlow(text):null
    const check=language==='leo-check'?parseTutorCheck(text):null
    if(flow)return <FlowDiagram steps={flow}/>
    if(check)return <QuickCheck key={text} item={check}/>
    return <pre className="leo-card-fallback">{text}</pre>
  }
  return <CodeCard key={text} text={text} language={language}/>
}

export function TutorReply({content,streaming}:{content:string;streaming:boolean}) {
  const components:Components = {
    pre:({children})=><PreBlock streaming={streaming}>{children}</PreBlock>,
    table:({children})=><div className="leo-table-wrap" role="region" aria-label="Comparison table" tabIndex={0}><table>{children}</table></div>,
    img:()=>null,
  }
  return <div className="leo-reply">
    <ReactMarkdown components={components} remarkPlugins={[remarkGfm]}>{formatTutorMarkdown(content,streaming)}</ReactMarkdown>
    {streaming?<span className="leo-stream-caret" aria-hidden="true"/>:null}
  </div>
}

export function TutorSourceCards({citations}:{citations:{sourceId:string;title:string;location?:string;snippet?:string;subject?:string;unit?:string}[]}) {
  return <div className="leo-sources">
    <p className="leo-card-kicker"><BookOpen size={16} aria-hidden="true"/> Course sources</p>
    <div>{citations.map((source,i)=><details key={source.sourceId+'-'+i}>
      <summary><span>{String(i+1).padStart(2,'0')}</span> {source.title}</summary>
      <p>{[source.subject,source.unit,source.location].filter(Boolean).join(' · ')}</p>
      {source.snippet?<blockquote>{source.snippet}</blockquote>:null}
    </details>)}</div>
  </div>
}
