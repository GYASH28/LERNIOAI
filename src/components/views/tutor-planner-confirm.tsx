'use client'

import { useState } from 'react'

export function TutorPlannerConfirm({messageId}:{messageId:string}) {
  const [state,setState]=useState<'ready'|'saving'|'saved'|'error'>('ready')
  const [message,setMessage]=useState('')
  async function confirm() {
    if (state==='saving'||state==='saved') return
    setState('saving');setMessage('')
    try {
      const request=await fetch('/api/tutor/planner/confirm',{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({messageId,confirm:true}),signal:AbortSignal.timeout(8000),
      })
      const response=await request.json()
      if (!request.ok||!response.ok) {
        throw new Error(request.status===409?'This proposal expired. Ask LEO for a new one.':'Couldn’t confirm the planner task. Try again.')
      }
      setMessage(response.data.duplicate?'This proposal has already been confirmed.':'Added to your planner.')
      setState('saved')
    } catch (issue) {
      setMessage(issue instanceof Error&&issue.message.startsWith('This proposal')?issue.message:'Couldn’t confirm the planner task. Try again.')
      setState('error')
    }
  }
  return <div className="mt-3 flex flex-wrap items-center gap-3">
    {state!=='saved'?<button type="button" onClick={()=>void confirm()} disabled={state==='saving'}
      className="min-h-11 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground disabled:opacity-50">
      {state==='saving'?'Adding…':'Confirm and add to my planner'}
    </button>:<a href="/planner" className="rounded-md px-2 py-2 text-sm underline">Open planner</a>}
    {message?<span role={state==='error'?'alert':'status'} className="text-sm">{message}</span>:null}
  </div>
}
