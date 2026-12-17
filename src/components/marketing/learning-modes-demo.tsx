'use client'

import { useState } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Undo2, Plus, RotateCcw } from 'lucide-react'

export function LearningModesDemo() {
  const [stack, setStack] = useState(['A','B'])
  const [message, setMessage] = useState('B is on top. Try adding one more edit.')
  const [answer, setAnswer] = useState('')
  function change(next: string[], status: string) {
    setStack(next)
    setMessage(status)
    setAnswer('')
  }
  const next = String.fromCharCode(65+stack.length)
  const last = stack.at(-1)
  return (
    <div id="subjects" className="stack-desk">
      <div className="stack-screen">
        <div className="stack-pile" aria-label="Stack, newest item first">
          {stack.slice().reverse().map(key=><span key={key}>Edit {key}</span>)}
          {!last && <p>Empty stack</p>}
        </div>
        <div className="stack-buttons">
          <button disabled={stack.length===5} onClick={()=>change([...stack,next],'Added '+next+'. It is now on top.')}>
            <Plus size={17}/>{stack.length===5?'Stack full':'Push '+next}
          </button>
          <button disabled={!last} onClick={()=>change(stack.slice(0,-1),'Removed '+last+'. '+(stack.length===1?'The stack is empty.':stack.at(-2)+' is on top.'))}>
            <Undo2 size={17}/>Undo
          </button>
          <button onClick={()=>change(['A','B'],'Reset. B is on top.')}><RotateCcw size={16}/>Reset</button>
        </div>
      </div>
      <p className="stack-report" role="status">{message}</p>
      <Tabs defaultValue="Learn">
        <TabsList aria-label="Lesson examples" className="h-auto flex-wrap">
          {['Learn','Simplify','Visualise','Practise','Revise'].map(name=><TabsTrigger key={name} value={name}>{name}</TabsTrigger>)}
        </TabsList>
        <TabsContent value="Learn">A push adds one item to the top. A pop removes the top item. This order is called last in, first out (LIFO).</TabsContent>
        <TabsContent value="Simplify">Imagine a pile of plates. The last plate you put down is the easiest one to pick up.</TabsContent>
        <TabsContent value="Visualise"><code>{stack.map(s=>'push('+s+')').join(' → ') || '[]'}{last && ' → pop() would return '+last}</code></TabsContent>
        <TabsContent value="Practise">
          {last ? <>Which edit would Undo remove next?
            <div className="flex flex-wrap gap-2 py-2">{stack.map(s=><button className="h-11 w-11 rounded-md border" key={s} aria-pressed={answer===s} onClick={()=>setAnswer(s)}>{s}</button>)}</div>
            <p role="status">{answer && (answer===last?'Correct. '+last+' was added last.':'Try the edit at the top of the stack.')}</p>
          </> : 'Push an edit to start a question.'}
        </TabsContent>
        <TabsContent value="Revise"><details><summary>Which operation looks at the top without removing it?</summary><p>Peek. The number of items stays the same.</p></details></TabsContent>
      </Tabs>
    </div>
  )
}
