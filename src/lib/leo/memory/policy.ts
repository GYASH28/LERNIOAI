import { z } from 'zod'

export const memoryLanguage = z.enum(['english','hinglish','hindi','marathi'])
export const memoryStyle = z.enum(['short','worked','everyday','engineering'])
const concept = z.enum(['recursion','base cases','pointers','arrays','binary search','stacks','queues','linked lists','sorting','flip-flops','binary arithmetic','Karnaugh maps','TCP/IP','SQL joins','normalization','object-oriented programming','8086','Boolean algebra','finite state machines'])
export const memoryObservation = z.enum(['studied','needs practice','review goal'])
export const memoryFact = z.discriminatedUnion('kind', [
  z.object({kind:z.literal('language'),value:memoryLanguage}).strict(),
  z.object({kind:z.literal('style'),value:memoryStyle}).strict(),
  z.object({kind:z.literal('learning'),value:concept,status:memoryObservation}).strict(),
])
export type MemoryFact = z.infer<typeof memoryFact>
const time = z.string().datetime({offset:true})
export const memoryEntry = z.object({
  id:z.string().uuid(), fact:memoryFact, updatedAt:time, expiresAt:time.nullable(),
  source:z.enum(['student_chat','student_settings']), sessionId:z.string().max(128).nullable(),
}).strict()
export type MemoryEntry = z.infer<typeof memoryEntry>
export const memoryWrite = z.discriminatedUnion('action', [
  z.object({action:z.literal('set_enabled'),enabled:z.boolean()}).strict(),
  z.object({action:z.literal('correct'),id:z.string().uuid(),fact:memoryFact}).strict(),
  z.object({action:z.literal('forget'),id:z.string().uuid()}).strict(),
])
export type MemoryWrite = z.infer<typeof memoryWrite>

const styleByPhrase = {
  'short explanations':'short', 'worked examples':'worked',
  'everyday examples':'everyday', 'engineering examples':'engineering',
} as const
const concepts=concept.options.map(value=>[value.toLowerCase(),value] as const)
const canonicalConcept = (phrase:string) => concepts.find(([alias])=>alias===phrase)?.[1]
const clean = (s:string) => s.toLowerCase().trim().replace(/[.!?]+$/u,'').trim().replace(/’/g,"'")

export function extractStudentMemory(message:string): {fact:MemoryFact;explicit:boolean} | null {
  if (message.length>190 || /[\r\n]/.test(message)) return null
  const t=clean(message)
  const core=t.replace(/^(?:leo,\s*)?(?:please\s+)?/,'')
  const subject=core.replace(/^remember (?:that )?/,'')
  const explicit=subject!==core
  const lang=/^(?:my preferred language is|i prefer|i prefer responses in|i prefer replies in) (english|hinglish|hindi|marathi)$/.exec(subject)
  if (lang) return {fact:{kind:'language',value:memoryLanguage.parse(lang[1])},explicit:true}
  const match=/^i prefer (short explanations|worked examples|everyday examples|engineering examples)$/.exec(subject)
  if (match) return {fact:{kind:'style',value:styleByPhrase[match[1] as keyof typeof styleByPhrase]},explicit:true}
  const experience=/^i (?:just |still )?(studied|practiced|struggle with|struggled with|need help with|want to review) (.+)$/.exec(subject)
  if (!experience) return null
  const value=canonicalConcept(experience[2])
  if (!value) return null
  const status=experience[1]==='want to review'?'review goal':['studied','practiced'].includes(experience[1])?'studied':'needs practice'
  return {fact:{kind:'learning',value,status},explicit}
}

export function memoryRecall(message:string) {
  return /^(?:leo,\s*)?(?:(?:what (?:do you remember about (?:me|my studies)|did we (?:study|cover)(?: last time)?)|continue (?:studying|from last time)|pick up where we left off))$/.test(clean(message))
}
export const memoryKey = (fact:MemoryFact) => fact.kind==='learning'?'topic:'+fact.value:fact.kind
export function activeMemories(input:unknown,now:Date):MemoryEntry[] {
  if (!Array.isArray(input)) return []
  return input.slice(0,32).flatMap(value=>{
    const row=memoryEntry.safeParse(value)
    return row.success&&(!row.data.expiresAt||Date.parse(row.data.expiresAt)>now.getTime())?[row.data]:[]
  })
}
export function saveFact(entries:MemoryEntry[],fact:MemoryFact,source:MemoryEntry['source'],sessionId:string|null,now:Date,id:string):MemoryEntry[] {
  const key=memoryKey(fact)
  const previous=entries.find(e=>memoryKey(e.fact)===key)
  if (previous && previous.updatedAt>now.toISOString()) return entries
  return [{
    id:previous?.id??id, fact, updatedAt:now.toISOString(),
    expiresAt:fact.kind==='learning'?new Date(now.getTime()+90*86400000).toISOString():null,
    source,sessionId,
  },...entries.filter(e=>memoryKey(e.fact)!==key)].slice(0,32)
}
export function learningDescription(fact:Extract<MemoryFact,{kind:'learning'}>) {
  return fact.status==='studied'? `you said you studied ${fact.value}`
    : fact.status==='needs practice'?`you said you wanted help with ${fact.value}`
    : `you set a goal to review ${fact.value}`
}
export function selectedMemory(entries:MemoryEntry[],message:string) {
  const t=clean(message)
  return entries.filter(row=>row.fact.kind==='learning'&&(memoryRecall(t)||
    new RegExp('(?:^|[^a-z0-9])'+row.fact.value.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?:$|[^a-z0-9])','i').test(t)))
    .sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)).slice(0,3)
}
export function memoryContext(entries:MemoryEntry[],message:string,mode:string) {
  const explicitLanguage=['hinglish','marathi'].includes(mode)||/\b(?:in|into|use|only) (?:english|hinglish|marathi|hindi)\b/i.test(message)
  const rows:string[]=[]
  for (const {fact} of entries) {
    if (fact.kind==='language'&&!explicitLanguage) rows.push(`Student-confirmed default language: ${fact.value}. Current explicit instructions win.`)
    if (fact.kind==='style') rows.push(`Student-confirmed default style: ${fact.value}. Use only when appropriate.`)
  }
  for (const {fact} of selectedMemory(entries,message)) if (fact.kind==='learning') {
    rows.push('Student self-report, not evidence of mastery: '+learningDescription(fact).replace(/^you /,'they ')+'.')
  }
  return rows.join('\n')
}
