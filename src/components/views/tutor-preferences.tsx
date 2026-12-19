'use client'

import { useState } from 'react'
import { emptyTutorPreference, tutorPreferenceSchema, type TutorPreference } from '@/lib/leo/student/preferences'

export function TutorPreferences() {
  const [loaded,setLoaded]=useState(false)
  const [pending,setPending]=useState(false)
  const [saved,setSaved]=useState(false)
  const [preference,setPreference]=useState<TutorPreference>(emptyTutorPreference)
  const [notice,setNotice]=useState('')
  const [issue,setIssue]=useState(false)

  async function request(method:'GET'|'PUT'|'DELETE') {
    if (pending) return
    setPending(true)
    setNotice('')
    setIssue(false)
    try {
      const response=await fetch('/api/tutor/preferences',{
        method,
        cache:'no-store',
        ...(method==='PUT'?{headers:{'Content-Type':'application/json'},body:JSON.stringify(preference)}:{}),
        signal:AbortSignal.timeout(8000),
      })
      if (!response.ok) throw new Error('Preferences unavailable.')
      const payload=await response.json()
      const stored=tutorPreferenceSchema.parse(payload?.data?.preference)
      setPreference(stored)
      setSaved(payload.data.saved===true)
      setLoaded(true)
      if (method==='PUT') setNotice('Tutor preferences saved.')
      if (method==='DELETE') setNotice('Tutor preferences cleared.')
    } catch {
      setIssue(true)
      setNotice('Could not update tutor preferences. Please try again.')
    } finally {
      setPending(false)
    }
  }

  return (
    <details className="mb-2 rounded-xl border border-border bg-card p-3 text-sm"
      onToggle={event=>{if(event.currentTarget.open&&!loaded&&!pending) void request('GET')}}>
      <summary className="cursor-pointer font-medium">Tutor preferences</summary>
      {loaded ? <form className="mt-3 grid gap-3" onSubmit={event=>{event.preventDefault();void request('PUT')}}>
        <div className="grid gap-2 sm:grid-cols-3">
          <label>Default language
            <select className="mt-1 min-h-10 w-full rounded-md border bg-background p-2" value={preference.language}
              onChange={event=>setPreference({...preference,language:event.currentTarget.value as TutorPreference['language']})}>
              <option value="default">Use lesson default</option><option value="english">English</option>
              <option value="hinglish">Hinglish</option><option value="marathi">Marathi</option>
            </select>
          </label>
          <label>Explanation depth
            <select className="mt-1 min-h-10 w-full rounded-md border bg-background p-2" value={preference.depth}
              onChange={event=>setPreference({...preference,depth:event.currentTarget.value as TutorPreference['depth']})}>
              <option value="default">Use lesson default</option><option value="short">Short and direct</option><option value="worked">With a worked example</option>
            </select>
          </label>
          <label>Example style
            <select className="mt-1 min-h-10 w-full rounded-md border bg-background p-2" value={preference.example}
              onChange={event=>setPreference({...preference,example:event.currentTarget.value as TutorPreference['example']})}>
              <option value="default">Use lesson default</option><option value="engineering">Engineering</option><option value="everyday">Everyday examples</option>
            </select>
          </label>
        </div>
        <label className="flex items-start gap-2"><input className="mt-1" type="checkbox" checked={preference.useProgress}
          onChange={event=>setPreference({...preference,useProgress:event.currentTarget.checked})} />
          <span>Use my practice progress. LEO can send a short, topic-level summary to its AI provider. It won’t send my grades, name, or student ID for this setting.</span>
        </label>
        <div className="flex flex-wrap gap-2">
          <button className="min-h-10 rounded-md bg-primary px-3 font-medium text-primary-foreground disabled:opacity-50" disabled={pending}>Save preferences</button>
          {saved ? <button type="button" className="min-h-10 rounded-md border px-3 disabled:opacity-50" disabled={pending} onClick={()=>void request('DELETE')}>Clear preferences</button> : null}
        </div>
      </form> : <button type="button" className="mt-2 min-h-10" disabled={pending} onClick={()=>void request('GET')}>
        {pending?'Loading preferences…':'Load preferences'}
      </button>}
      {notice ? <p className={issue?'mt-2 text-destructive':'mt-2 text-muted-foreground'} role={issue?'alert':'status'}>{notice}</p> : null}
    </details>
  )
}
