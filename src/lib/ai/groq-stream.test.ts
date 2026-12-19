import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('server-only', () => ({}))
import { streamGroqChat } from './groq-stream'

const input={
  systemPrompt:'Ask exactly one question.',messages:[{role:'user' as const,content:'Quiz me about the JVM'}],
  maxTokens:700,profile:'fast' as const,recoverEmpty:true,
}
function sse(...events:unknown[]) {
  return new Response(events.map(event=>`data: ${JSON.stringify(event)}`).join('\n\n'),{
    headers:{'content-type':'text/event-stream'},
  })
}
async function collect(options=input){const replies:string[]=[];for await(const token of streamGroqChat(options))replies.push(token);return replies.join('')}

describe('Groq tutor stream',()=>{
  beforeEach(()=>{
    vi.stubEnv('GROQ_API_KEY','fixture')
    vi.stubEnv('GROQ_FAST_MODEL','openai/gpt-oss-20b')
    vi.stubEnv('GROQ_MODEL','openai/gpt-oss-120b')
  })
  afterEach(()=>{vi.unstubAllEnvs();vi.unstubAllGlobals()})

  it('recovers once from reasoning-only output and flushes the final line without a newline',async()=>{
    const fetcher=vi.fn<typeof fetch>()
      .mockResolvedValueOnce(sse({choices:[{delta:{reasoning:'not user-visible',content:'   '},finish_reason:'length'}]}))
      .mockResolvedValueOnce(sse({choices:[{delta:{content:'What does the JVM execute?'}}]}))
    vi.stubGlobal('fetch',fetcher)
    expect(await collect()).toBe('What does the JVM execute?')
    expect(fetcher).toHaveBeenCalledTimes(2)
    const requests=fetcher.mock.calls.map(([,init])=>JSON.parse(String(init?.body)))
    expect(requests[0]).toMatchObject({model:'openai/gpt-oss-20b',reasoning_effort:'low',include_reasoning:false,max_completion_tokens:1100})
    expect(requests[1]).toMatchObject({model:'openai/gpt-oss-120b',max_completion_tokens:1600})
  })

  it('does not retry if the response already contains an answer',async()=>{
    const fetcher=vi.fn().mockResolvedValue(sse({choices:[{delta:{content:'Which part runs bytecode?'}}]},{choices:[{finish_reason:'stop'}]}))
    vi.stubGlobal('fetch',fetcher)
    expect(await collect()).toBe('Which part runs bytecode?')
    expect(fetcher).toHaveBeenCalledTimes(1)
  })

  it('stops at one recovery attempt when both answers are empty',async()=>{
    const fetcher=vi.fn().mockImplementation(()=>sse({choices:[{finish_reason:'stop'}]}))
    vi.stubGlobal('fetch',fetcher)
    await expect(collect()).rejects.toMatchObject({code:'EMPTY_AI_RESPONSE',retryable:true})
    expect(fetcher).toHaveBeenCalledTimes(2)
  })

  it.each([[429,'too many requests'],[503,'temporarily unavailable']])('classifies provider %i correctly even if its message mentions a model',async(status,message)=>{
    const fetcher=vi.fn().mockResolvedValue(new Response('The active model could not serve this request',{status:Number(status)}))
    vi.stubGlobal('fetch',fetcher)
    await expect(collect()).rejects.toMatchObject({status,message:expect.stringContaining(String(message))})
    expect(fetcher).toHaveBeenCalledTimes(1)
  })

  it('does not send reasoning options to other model families',async()=>{
    vi.stubEnv('GROQ_FAST_MODEL','llama-3.1-8b-instant')
    const fetcher=vi.fn<typeof fetch>().mockResolvedValue(sse({choices:[{delta:{content:'Quiz question'}}]}))
    vi.stubGlobal('fetch',fetcher); await collect()
    const body=JSON.parse(String(fetcher.mock.calls[0][1]?.body))
    expect(body).not.toHaveProperty('reasoning_effort')
    expect(body).not.toHaveProperty('include_reasoning')
  })

  it('never calls the provider if the student has already stopped the request',async()=>{
    const fetcher=vi.fn()
    vi.stubGlobal('fetch',fetcher)
    const abort=new AbortController();abort.abort()
    await expect(collect({...input,signal:abort.signal} as typeof input)).rejects.toMatchObject({code:'REQUEST_ABORTED'})
    expect(fetcher).not.toHaveBeenCalled()
  })
})
