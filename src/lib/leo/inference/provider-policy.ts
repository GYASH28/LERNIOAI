import type { Engine, Prompt } from './gateway'

type Reviews={groq:boolean;geminiAdultAudience:boolean}
export function campusModels<T extends {provider:Engine}>(registry:T[],review:Reviews):T[] {
  return registry.filter(model=>model.provider==='groq'?review.groq:review.geminiAdultAudience)
}

const publicTopics = new Map([
  ['recursion','recursion and base cases'],['binary search','binary search'],['sorting','sorting algorithms'],
  ['quicksort','quicksort'],['merge sort','merge sort'],['linked lists','linked lists'],
  ['stacks','stack data structures'],['queues','queue data structures'],['flip-flops','digital flip-flops'],
  ['boolean algebra','Boolean algebra'],['karnaugh maps','Karnaugh maps'],
  ['tcp/ip','the TCP/IP networking model'],['sql joins','SQL joins'],['normalization','database normalization'],
  ['object-oriented programming','object-oriented programming'],['8086','the Intel 8086 architecture'],
  ['finite state machines','finite-state machines'],['quick revision of recursion','recursion and base cases'],
])
const publicSystem='You are LEO, Lernio’s tutor. Give clear, accurate, approachable academic explanations. Use headings only when useful. Use a worked example for deeper questions. Do not claim access to student data, Lernio notes, deadlines or official course materials.'

/**
 * No original text, conversation history, memories, uploads, scope information,
 * citations or academic records are sent to the unpaid Gemini API. A small
 * set of complete standalone prompts is rebuilt from public, server-owned text.
 */
export function prepareCampusPrompt(provider:Engine,input:Prompt):Prompt|null {
  if (provider==='groq') return input
  if (input.json||input.image||input.validate) return null
  const latest=input.messages.at(-1)
  if (latest?.role!=='user'||!latest.content||latest.content.length>100) return null
  const value=latest.content.toLowerCase().trim().replace(/[.?!]+$/u,'')
  if (/^(?:hi|hello|hey|namaste)(?: leo)?$/.test(value)&&(!input.mode||input.mode==='explain_simple')) {
    return {systemPrompt:publicSystem,messages:[{role:'user',content:'Hello LEO.'}],mode:'explain_simple',maxTokens:input.maxTokens,signal:input.signal}
  }
  const match=/^(explain|teach me about|what is|what are|give me a worked explanation of) ([a-z0-9 /-]+?)(?: in (english|hinglish|hindi|marathi))?$/.exec(value)
  if (!match) return null
  const topic=publicTopics.get(match[2])
  if (!topic) return null
  const englishByDefault=input.mode==='marathi'?'Marathi':input.mode==='hinglish'?'Hinglish':'English'
  const language=match[3]??englishByDefault
  const mode=input.mode??'explain_simple'
  if (!['explain_simple','explain_deep','hinglish','marathi'].includes(mode)) return null
  const request=mode==='explain_deep'||match[1]==='give me a worked explanation of'?
    'Explain the concept in depth and provide one worked example: ':'Explain the concept clearly: '
  return {systemPrompt:publicSystem,messages:[{role:'user',content:request+topic+'. Answer in '+language+'.'}],
    mode,maxTokens:input.maxTokens,signal:input.signal}
}
