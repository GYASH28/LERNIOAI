'use client'

import { useState } from 'react'
import { z } from 'zod'
import { memoryEntry, memoryLanguage, memoryStyle, memoryObservation, type MemoryWrite } from '@/lib/leo/memory/policy'

const stateSchema=z.object({enabled:z.boolean(),entries:z.array(memoryEntry.omit({sessionId:true}))})
type MemoryState=z.infer<typeof stateSchema>
const button='min-h-11 rounded-md border px-3 text-sm font-medium disabled:opacity-50'

export function TutorMemory() {
  const [state,setState]=useState<MemoryState|null>(null)
  const [busy,setBusy]=useState(false)
  const [notice,setNotice]=useState('')
  const [error,setError]=useState(false)
  const [confirm,setConfirm]=useState(false)
  const [edit,setEdit]=useState<{id:string;fact:MemoryState['entries'][number]['fact']}|null>(null)

  async function update(method:'GET'|'PUT'|'DELETE',operation?:MemoryWrite) {
    if (busy) return
    setBusy(true);setNotice('');setError(false)
    try {
      const response=await fetch('/api/tutor/memory',{method,cache:'no-store',
        ...(operation?{headers:{'Content-Type':'application/json'},body:JSON.stringify(operation)}:{}),
        signal:AbortSignal.timeout(8000)})
      const json=await response.json()
      if (!response.ok) throw new Error(response.status===503?'Tutor memory isn’t available on this deployment.':'The memory change could not be saved.')
      const next=stateSchema.parse(json.data)
      setState(next);setConfirm(false);setEdit(null)
      if (method==='DELETE') setNotice('Tutor memories cleared. Your chats were not deleted.')
      if (operation?.action==='forget') setNotice('Memory removed.')
      if (operation?.action==='correct') setNotice('Memory updated.')
      if (operation?.action==='set_enabled') setNotice(next.enabled?'Cross-chat memory is on.':'Cross-chat memory is off.')
    } catch (issue) {
      setError(true);setNotice(issue instanceof Error&&issue.message.startsWith('Tutor memory')?issue.message:'Couldn’t load or update tutor memory. Please try again.')
    } finally { setBusy(false) }
  }

  return (
    <details className="mb-2 rounded-xl border border-border bg-card p-3 text-sm"
      onToggle={event=>{if(event.currentTarget.open&&!state&&!busy) void update('GET')}}>
      <summary className="cursor-pointer font-medium">Tutor memory</summary>
      <p className="mt-2 text-muted-foreground">Optional and off by default. When it’s on, LEO can remember supported language preferences and study topics across chats. Relevant memories may be sent to its AI provider. Turning memory off stops new saves and use; clearing it deletes the saved memories, not your chat history.</p>
      {state ? <div className="mt-3 grid gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button className={button} disabled={busy} onClick={()=>void update('PUT',{action:'set_enabled',enabled:!state.enabled})}>
            {state.enabled?'Turn memory off':'Turn memory on'}
          </button>
          <button className={button} disabled={busy} onClick={()=>void update('GET')}>Refresh memories</button>
          {state.entries.length>0&&!confirm ? <button className={button} disabled={busy} onClick={()=>setConfirm(true)}>Clear all memories</button>:null}
        </div>
        {confirm?<div role="group" aria-label="Confirm clearing memories" className="grid gap-2 rounded-md border p-2">
          <span>Remove every saved tutor memory? This cannot be undone.</span>
          <div className="flex flex-wrap gap-2">
            <button className={button} disabled={busy} onClick={()=>void update('DELETE')}>Clear saved memories</button>
            <button className={button} disabled={busy} onClick={()=>setConfirm(false)}>Cancel</button>
          </div>
        </div>:null}
        {state.entries.length===0?<p className="text-muted-foreground">No saved memories. Try “I prefer Hinglish” or “I struggled with recursion” when memory is on.</p>:null}
        <ul className="grid max-h-52 gap-2 overflow-auto" aria-label="Saved tutor memories">
          {state.entries.map(({id,fact,source,updatedAt})=><li key={id} className="rounded-md border p-2">
            <p className="break-words font-medium">{fact.kind==='learning'?`${fact.value}: ${fact.status}`:`${fact.kind}: ${fact.value}`}</p>
            <p className="text-xs text-muted-foreground">{source==='student_chat'?'From your chat':'Edited by you'} · {updatedAt.slice(0,10)}</p>
            {edit?.id===id ? <div className="mt-1 flex flex-wrap items-center gap-2">
              <label>Change value <select aria-label="Memory value" className="min-h-11 rounded-md border bg-background px-2"
                value={edit.fact.kind==='learning'?edit.fact.status:edit.fact.value}
                onChange={(event)=>{
                  const value=event.currentTarget.value
                  const current=edit.fact
                  const next=current.kind==='language'?{...current,value:memoryLanguage.parse(value)}
                    :current.kind==='style'?{...current,value:memoryStyle.parse(value)}
                    :{...current,status:memoryObservation.parse(value)}
                  setEdit({id,fact:next})
                }}>
                {(fact.kind==='language'?memoryLanguage.options:fact.kind==='style'?memoryStyle.options:memoryObservation.options)
                  .map(value=><option key={value} value={value}>{value}</option>)}
              </select></label>
              <button className={button} disabled={busy} onClick={()=>void update('PUT',{action:'correct',...edit})}>Save correction</button>
              <button className={button} disabled={busy} onClick={()=>setEdit(null)}>Cancel</button>
            </div>:<div className="mt-1 flex flex-wrap gap-2">
              <button className={button} disabled={busy} onClick={()=>setEdit({id,fact})}>Edit</button>
              <button className={button} disabled={busy} onClick={()=>void update('PUT',{action:'forget',id})}>Forget</button>
            </div>}
          </li>)}
        </ul>
      </div>:<button className={button+' mt-2'} disabled={busy} onClick={()=>void update('GET')}>{busy?'Loading…':'Load memories'}</button>}
      {notice?<p className={error?'mt-2 text-destructive':'mt-2 text-muted-foreground'} role={error?'alert':'status'}>{notice}</p>:null}
    </details>
  )
}
