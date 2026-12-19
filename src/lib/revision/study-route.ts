type StudyPath = '/tutor' | '/revision' | '/materials'

export function studyRoute(path: StudyPath, subject?: string, unit?: number, topic?: string) {
  const params = new URLSearchParams()
  if (subject) params.set('subject', subject)
  if (path === '/tutor' && Number.isInteger(unit) && (unit ?? 0) > 0) params.set('unit', String(unit))
  if (topic && path !== '/revision') params.set(path === '/tutor' ? 'topic' : 'q', topic)
  return params.size ? `${path}?${params}` : path
}

export function tutorStudyContext(search: string) {
  const params = new URLSearchParams(search)
  const subject = (params.get('subject') || '').trim().slice(0, 120)
  const unit = params.get('unit') || ''
  const topic = (params.get('topic') || '').trim().slice(0, 140)
  const label = [subject, /^[1-9][0-9]?$/.test(unit) ? `Unit ${unit}` : '', topic].filter(Boolean).join(' · ')
  return { subject, topic, label }
}
