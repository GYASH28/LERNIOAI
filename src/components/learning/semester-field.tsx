'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAppStore } from '@/store/app-store'
import { Button } from '@/components/ui/button'

export function SemesterField({ value, onChange, disabled }: {
  value: number | null
  onChange: (semester: number) => void
  disabled: boolean
}) {
  return (
    <label className="block text-sm font-semibold" id="semester">
      Current semester
      <select className="mt-2 block min-h-12 w-full rounded-lg border border-input bg-background px-3 text-base font-medium text-foreground"
        value={value ?? ''} onChange={event => onChange(Number(event.target.value))} disabled={disabled}>
        <option value="" disabled>Select semester</option>
        {[1,2,3,4,5,6].map(n => <option key={n} value={n}>Semester {n}</option>)}
      </select>
    </label>
  )
}

export function useProfileSave() {
  const router = useRouter()
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [error, setError] = useState('')
  function clearFeedback() { setFeedback(''); setError('') }
  async function saveProfile(changes: {semesterNumber?: number; name?: string; preferredLang?: string; dailyMins?: number; examDate?: string | null}) {
    if (saving) return
    clearFeedback()
    setSaving(true)
    try {
      const response = await fetch('/api/user', {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(changes), signal: AbortSignal.timeout(20000),
      })
      const result = await response.json()
      if (!response.ok || !result.ok || !result.data?.id) {
        setError(result.error?.message || 'Could not save. Check your details and try again.')
        return
      }
      if (changes.semesterNumber && result.data.semesterNumber !== changes.semesterNumber) {
        setError('Semester was not updated. Please try again.')
        return
      }
      useAppStore.getState().setUser(result.data)
      setFeedback(changes.semesterNumber ? `Semester ${changes.semesterNumber} saved. Your previous study history is still available.` : 'Profile saved.')
      router.refresh()
    } catch {
      setError('Could not confirm the save. Check your connection and try again.')
    } finally { setSaving(false) }
  }
  return { saving, saveProfile, clearFeedback, feedback, error }
}

export function SemesterSettings({ current }: { current: number | null }) {
  const [semester, setSemester] = useState(current)
  const { saving, saveProfile, clearFeedback, feedback, error } = useProfileSave()
  return (
    <div className="space-y-3 rounded-xl border border-border bg-card p-4">
      <SemesterField value={semester} disabled={saving} onChange={n => { setSemester(n); clearFeedback() }} />
      <p className="text-sm text-muted-foreground">Changes the subjects on your dashboard and in Practice. You can still browse other semesters in Materials.</p>
      <Button disabled={saving || !semester || semester === current} onClick={() => semester && saveProfile({ semesterNumber: semester })}>
        {saving ? 'Saving…' : 'Save semester'}
      </Button>
      {feedback && <p role="status">{feedback}</p>}
      {error && <p role="alert">{error}</p>}
    </div>
  )
}
