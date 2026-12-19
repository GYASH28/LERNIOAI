const destinations = {
  sorting: { label:'Data Structures Visualizer', path:'/labs?lab=ds' },
  cpu: { label:'8086 simulator', path:'/labs?lab=mp8086' },
  sampling: { label:'Sampling and PCM lab', path:'/labs?lab=dc&experiment=sampling' },
  project: { label:'Critical Path Bench', path:'/labs?lab=project-path' },
} as const

export function resolveTutorLabLink(prompt: string) {
  const text=prompt.trim().toLowerCase()
  if (!/^(?:please )?(open|show|take me to|link me to)\b/.test(text)) return null
  if (/https?:|javascript:|\b(delete|modify|write|change|publish|deploy)\b/.test(text)) return null
  const hits = [
    [/\b(?:sorting|data structures)\b/,'sorting'],
    [/\b8086\b/,'cpu'],
    [/\b(?:sampling|pcm)\b/,'sampling'],
    [/\b(?:critical path|project path)\b/,'project'],
  ].filter(([matcher])=>(matcher as RegExp).test(text)) as [RegExp,keyof typeof destinations][]
  return hits.length===1?destinations[hits[0][1]]:null
}

export function isTutorGreeting(prompt: string): boolean {
  return /^(hi|hello|hey|namaste|good (morning|evening)|thanks|thank you)(\s+(leo|there|man))?[!. ]*$/i.test(prompt.trim())
}

export function adaptiveTeachingHint(prompt: string): string {
  return /\b(didn.t understand|don.t understand|still confused|too hard|explain another way|not getting it)\b/i.test(prompt)
    ? 'Change your approach rather than repeating the prior answer: use a simpler example or analogy, then ask one brief check.'
    : ''
}
