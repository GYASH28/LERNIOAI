import 'server-only'

import type { TutorMessage } from '@/lib/ai/provider'
import type { TutorModelProfile } from '@/lib/ai/tutor-runtime'

const API_URL = 'https://api.groq.com/openai/v1/chat/completions'
const DEFAULT_QUALITY_MODEL = 'llama-3.3-70b-versatile'
const DEFAULT_FAST_MODEL = 'llama-3.1-8b-instant'

export class GroqStreamError extends Error {
  constructor(
    public code: string,
    public status: number,
    public retryable: boolean,
    message: string,
  ) {
    super(message)
    this.name = 'GroqStreamError'
  }
}

export function getGroqRuntimeStatus() {
  return {
    configured: Boolean(process.env.GROQ_API_KEY?.trim()),
    qualityModel: process.env.GROQ_MODEL?.trim() || DEFAULT_QUALITY_MODEL,
    fastModel: process.env.GROQ_FAST_MODEL?.trim() || DEFAULT_FAST_MODEL,
  }
}

type StreamInput = {
  systemPrompt: string
  messages: TutorMessage[]
  maxTokens: number
  profile: TutorModelProfile
  signal?: AbortSignal
  recoverEmpty?: boolean
}

export async function* streamGroqChat(input: StreamInput): AsyncGenerator<string> {
  const apiKey = process.env.GROQ_API_KEY?.trim()
  if (!apiKey) {
    throw new GroqStreamError(
      'AI_NOT_CONFIGURED', 503, false, 'LEO is not configured on this deployment yet.',
    )
  }

  const models=getGroqRuntimeStatus()
  const model=input.profile==='quality'?models.qualityModel:models.fastModel
  // Only the tutor opts into an extra attempt, inside the same time budget.
  // The quality route is eligible only when it is explicitly configured.
  const alternate=input.profile==='fast'?process.env.GROQ_MODEL?.trim():undefined
  const attempts=input.recoverEmpty?[model,alternate||model]:[model]
  const timeoutMs = readPositiveInt(process.env.GROQ_TIMEOUT_MS, 35_000, 8_000, 55_000)
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort('timeout'), timeoutMs)
  const abortFromCaller = () => controller.abort('external_abort')
  input.signal?.addEventListener('abort', abortFromCaller, { once: true })
  if(input.signal?.aborted) abortFromCaller()

  try {
    const messages=[{role:'system',content:input.systemPrompt},...normaliseMessages(input.messages)]
    for(const [attempt,chosen] of attempts.entries()) {
      controller.signal.throwIfAborted()
      const isGptOss=/^openai\/gpt-oss-(20b|120b)$/i.test(chosen)
      const isShort=input.profile==='fast'
      const minTokens=attempt?1600:isGptOss&&isShort?1100:128
      const maxCompletionTokens=Math.max(minTokens,Math.min(input.maxTokens,4000))
      let visible=false
      for await (const token of streamAttempt({apiKey,model:chosen,messages,maxCompletionTokens,
          lowEffort:isGptOss&&(isShort||attempt>0),isGptOss,signal:controller.signal})) {
        // Discard empty leading deltas to keep failed attempts out of the transcript.
        if(!visible&&!token.trim()) continue
        visible=true
        yield token
      }
      if(visible) return
    }
    throw new GroqStreamError('EMPTY_AI_RESPONSE',502,true,'LEO couldn’t generate a reply. Your question is still here; try again.')
  } catch (error) {
    if (input.signal?.aborted) {
      throw new GroqStreamError('REQUEST_ABORTED', 499, false, 'The response was stopped.')
    }
    if (controller.signal.aborted) {
      throw new GroqStreamError('AI_TIMEOUT', 504, true, 'LEO took too long to respond. Please retry.')
    }
    if (error instanceof GroqStreamError) throw error
    throw new GroqStreamError('AI_NETWORK_ERROR', 502, true, 'LEO could not reach the learning engine. Please retry.')
  } finally {
    clearTimeout(timeout)
    input.signal?.removeEventListener('abort', abortFromCaller)
  }
}

async function* streamAttempt(input:{
  apiKey:string; model:string; messages:Array<{role:string;content:string}>; maxCompletionTokens:number;
  lowEffort:boolean; isGptOss:boolean; signal:AbortSignal
}):AsyncGenerator<string> {
  const response=await fetch(API_URL,{
    method:'POST',headers:{Authorization:`Bearer ${input.apiKey}`,'Content-Type':'application/json'},
    body:JSON.stringify({model:input.model,messages:input.messages,temperature:.3,top_p:.9,
      max_completion_tokens:input.maxCompletionTokens,stream:true,
      ...(input.isGptOss?{include_reasoning:false}:{}),
      ...(input.lowEffort?{reasoning_effort:'low'}:{})}),
    cache:'no-store',signal:input.signal,
  })
  if(!response.ok){
    const detail=(await response.text().catch(()=> '')).slice(0,400)
    throw new GroqStreamError(`GROQ_HTTP_${response.status}`,response.status,
      response.status===408||response.status===409||response.status===429||response.status>=500,
      safeProviderMessage(response.status,detail))
  }
  if(!response.body) return

  const reader=response.body.getReader()
  const decoder=new TextDecoder()
  let buffer=''
  let reachedEof=false
  try {
    while(true) {
      const {done,value}=await reader.read()
      reachedEof=done
      buffer+=done?decoder.decode():decoder.decode(value,{stream:true})
      const lines=buffer.split('\n')
      buffer=done?'':(lines.pop()??'')
      for(const raw of lines){
        const line=raw.trim()
        if(!line.startsWith('data:'))continue
        const data=line.slice(5).trim()
        if(data==='[DONE]')return
        if(!data)continue
        let event:{choices?:Array<{delta?:{content?:unknown};finish_reason?:string}>}
        try { event=JSON.parse(data) } catch { continue }
        if(!event||typeof event!=='object')continue
        const choice=event.choices?.[0]
        if(choice?.finish_reason==='content_filter'){
          throw new GroqStreamError('AI_RESPONSE_FILTERED',422,false,'The provider couldn’t return a reply for that question. Try rephrasing it.')
        }
        const token=choice?.delta?.content
        if(typeof token==='string'&&token)yield token
      }
      if(done)return
    }
  } finally {
    if(!reachedEof)await reader.cancel().catch(()=>{})
    reader.releaseLock()
  }
}

function normaliseMessages(messages: TutorMessage[]) {
  const recent = messages.slice(-14)
  const output: Array<{ role: 'user' | 'assistant'; content: string }> = []
  let totalChars = 0

  for (const message of recent.reverse()) {
    const content = message.content.trim().slice(0, 12_000)
    if (!content) continue
    if (totalChars + content.length > 42_000) break
    output.unshift({ role: message.role, content })
    totalChars += content.length
  }

  return output
}

function safeProviderMessage(status: number, detail: string) {
  if (status === 401 || status === 403) {
    return 'LEO cannot authenticate with the AI provider. Check GROQ_API_KEY on the active deployment.'
  }
  if (status === 429) return 'LEO is receiving too many requests. Please retry shortly.'
  if (status >= 500) return 'The AI provider is temporarily unavailable. Please retry.'
  if (status === 404 || (status === 400 && /model_(?:not_found|decommissioned|not_supported)|model.{0,60}(?:decommissioned|not found|does not exist)/i.test(detail))) {
    return 'LEO’s configured model is unavailable. The site owner needs to check its model settings.'
  }
  return 'LEO could not complete this request. Please try again.'
}

function readPositiveInt(value: string | undefined, fallback: number, min: number, max: number) {
  const parsed = Number.parseInt(value ?? '', 10)
  if (!Number.isFinite(parsed)) return fallback
  return Math.max(min, Math.min(max, parsed))
}
