import type { TutorMode } from '@/lib/types'

const QUIZ = /^quiz me(?: (?:on|about) .{1,180})?[.!?]?$/iu
const NOTES = /^create short revision notes[.!?]?$/iu
const CONTINUE = /^(?:ask the next question|explain the previous answer|explain with another example|give me one more hint|now show the full solution|show the corrected code|explain the time complexity|convert this into 3-mark notes|give me a diagram description)[.!?]?$/iu

export function tutorFollowUpMode(message: string): TutorMode | undefined {
  const text = message.trim()
  if (QUIZ.test(text)) return 'ask_me'
  if (NOTES.test(text)) return 'short_notes'
  return undefined
}

export function tutorRetrievalQuery(message: string, historyNewestFirst: Array<{ role: string; content: string }>) {
  const text = message.trim()
  if (!tutorFollowUpMode(text) && !CONTINUE.test(text)) return text
  if (/^quiz me (?:on|about) /iu.test(text)) return text
  const prior = historyNewestFirst.find(row => {
    const candidate = row.content.trim()
    return row.role === 'user' && candidate.length >= 18 && !tutorFollowUpMode(candidate) && !CONTINUE.test(candidate)
  })?.content.trim()
  return prior ? `${prior.slice(0, 500)}\n${text}` : text
}
