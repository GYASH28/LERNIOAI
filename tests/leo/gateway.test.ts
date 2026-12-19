import { describe, expect, it, vi } from 'vitest'
import { prepareCampusPrompt } from '@/lib/leo/inference/provider-policy'
import { classify, createGateway, parseRegistry, retryAfterMs, type Model, type Prompt } from '@/lib/leo/inference/gateway'

const groq:Model={provider:'groq',id:'fast-in-test',tier:'standard',supportsImage:false,supportsJson:true,contextTokens:40_000,maxOutputTokens:4000,rpm:15,rpd:100,tpm:20_000}
const gemini:Model={provider:'gemini',id:'deep-in-test',tier:'deep',supportsImage:true,supportsJson:true,contextTokens:60_000,maxOutputTokens:4000,rpm:5,rpd:50,tpm:20_000}
const deepGroq:Model={...groq,tier:'deep'}
const json = (body:unknown,status=200,headers?:Record<string,string>)=>Response.json(body,{status,headers})
const greeting: Prompt={systemPrompt:'LEO; use the student’s scoped academic context.',messages:[{role:'user',content:'Hey Leo!'}]}
const deep: Prompt={...greeting,messages:[{role:'user',content:'Explain why 8086 pipelining helps.'},{role:'assistant',content:'Think about the queue.'},{role:'user',content:'Derive the full penalty after a branch.'}]}

function fixture(options?:{groqStatus?:number;geminiStatus?:number;stream?:'ok'|'interrupted'|'gemini'; registry?:Model[]; quota?:'groq'|'gemini'; groqCode?:string; listMissing?:boolean;invalidJson?:boolean; campus?:boolean}) {
  const post:Array<{provider:'groq'|'gemini';raw:Record<string,unknown>;headers:Headers}>=[]
  const reserve=vi.fn(async (m:Model)=>({allowed:m.provider!==options?.quota,retryAfterMs:6000}))
  const fetcher=vi.fn(async (url:URL, init?:RequestInit)=>{
    const provider=url.hostname==='api.groq.com'?'groq':'gemini'
    if (init?.method==='GET') {
      return provider==='groq'?json({data:options?.listMissing?[]:[{id:groq.id}]}):json({models:[{name:'models/'+gemini.id,supportedGenerationMethods:['generateContent']}]})
    }
    const raw=JSON.parse(String(init?.body))
    post.push({provider,raw,headers:new Headers(init?.headers)})
    const status=provider==='groq'?options?.groqStatus:options?.geminiStatus
    if (status) return json({error:{code:options?.groqCode}},status,{'Retry-After':'6'})
    if (options?.stream && provider==='groq') {
      return new Response('data: {"choices":[{"delta":{"content":"Partial thought"}}]}\r\n\r\n' +
        (options.stream==='interrupted'?'':'data: [DONE]\r\n\r\n'),{headers:{'content-type':'text/event-stream'}})
    }
    if (options?.stream && provider==='gemini') {
      return new Response('data: {"candidates":[{"content":{"parts":[{"thought":true,"text":"ignored"},{"text":"Actual answer"}]},"finishReason":"STOP"}],"usageMetadata":{"totalTokenCount":74}}\n\n',{headers:{'content-type':'text/event-stream'}})
    }
    if (provider==='groq') return json({choices:[{message:{content:options?.invalidJson?'not JSON':'Fast answer'}}],usage:{total_tokens:33}})
    return json({candidates:[{content:{parts:[{thought:true,text:'internal note'},{text:options?.invalidJson?'{"marks":3}':'Deep answer'}]},finishReason:'STOP'}],usageMetadata:{totalTokenCount:99}})
  })
  return {gateway:createGateway({config:options?.registry??[groq,gemini],prepare:options?.campus?prepareCampusPrompt:undefined,keys:{groq:'fixture-key-g',gemini:'fixture-key-m'},fetcher:fetcher as unknown as typeof fetch,reserve}),post,reserve,fetcher}
}

describe('LEO 3 inference boundary',()=>{
  it('routes greetings to fast and preserves genuine measured token use',async()=>{
    const m=fixture(); expect(await m.gateway.generate(greeting)).toMatchObject({provider:'groq', attempts:1,content:'Fast answer',tokens:33,tier:'instant'})
    expect(m.post[0].raw.max_completion_tokens).toBe(550)
  })
  it('routes short hard reasoning to Gemini without sending Groq a speculative request',async()=>{
    const m=fixture(); expect(await m.gateway.generate(deep)).toMatchObject({provider:'gemini',attempts:1,content:'Deep answer',tokens:99})
    expect(m.post.map(x=>x.provider)).toEqual(['gemini'])
  })
  it('falls from Gemini to a verified-capability Groq model on 429, with the same context',async()=>{
    const m=fixture({registry:[deepGroq,gemini],geminiStatus:429}); expect(await m.gateway.generate(deep)).toMatchObject({provider:'groq',attempts:2})
    expect(m.post[1].raw.messages).toEqual([{role:'system',content:deep.systemPrompt},...deep.messages])
    expect(m.post[0].headers.get('x-goog-api-key')).toBe('fixture-key-m')
    expect(m.post[0].headers.has('Authorization')).toBe(false)
    expect(m.post[1].headers.get('Authorization')).toBe('Bearer fixture-key-g')
  })
  it('does not silently downgrade a deep question to a standard model',async()=>{
    const m=fixture({geminiStatus:429})
    await expect(m.gateway.generate(deep)).rejects.toMatchObject({kind:'quota'})
    expect(m.post.map(x=>x.provider)).toEqual(['gemini'])
  })
  it('falls from Groq to Gemini on retired model and does not retry that model in the cooldown',async()=>{
    const m=fixture({groqStatus:400,groqCode:'model_decommissioned'})
    expect(await m.gateway.generate(greeting)).toMatchObject({provider:'gemini',attempts:2})
    expect(await m.gateway.generate(greeting)).toMatchObject({provider:'gemini',attempts:1})
    expect(m.post.map(x=>x.provider)).toEqual(['groq','gemini','gemini'])
  })
  it('does not send imagery to a text-only model',async()=>{
    const m=fixture({registry:[deepGroq,gemini],geminiStatus:429})
    await expect(m.gateway.generate({...deep,image:{mimeType:'image/png',base64:'not-a-live-image'}})).rejects.toMatchObject({kind:'quota'})
    expect(m.post.map(x=>x.provider)).toEqual(['gemini'])
  })
  it('does not reserve or send a model excluded by the authenticated catalog',async()=>{
    const m=fixture({listMissing:true})
    expect(await m.gateway.generate(greeting)).toMatchObject({provider:'gemini',attempts:1})
    expect(m.reserve).toHaveBeenCalledTimes(1)
  })
  it('does not contact inference when the durable quota rejects the reservation',async()=>{
    const m=fixture({quota:'groq'})
    expect(await m.gateway.generate(greeting)).toMatchObject({provider:'gemini',attempts:1})
    expect(m.post.map(x=>x.provider)).toEqual(['gemini'])
  })
  it('tries the other model when structured validation rejects a response',async()=>{
    const m=fixture({invalidJson:true})
    expect(await m.gateway.generate({...greeting,json:true,validate:text=>JSON.parse(text).marks===3})).toMatchObject({provider:'gemini',attempts:2})
    expect(m.post[1].raw.generationConfig).toMatchObject({responseMimeType:'application/json'})
  })
  it('streams across providers only before visible content',async()=>{
    const m=fixture({stream:'gemini',groqStatus:503});const seen:string[]=[]
    expect(await m.gateway.generate(greeting,t=>seen.push(t))).toMatchObject({provider:'gemini',tokens:74,attempts:2})
    expect(seen).toEqual(['Actual answer'])
  })
  it('keeps a partial answer true to its provider and does not append a second answer',async()=>{
    const m=fixture({stream:'interrupted'});const seen:string[]=[]
    await expect(m.gateway.generate(greeting,t=>seen.push(t))).rejects.toMatchObject({kind:'invalid_output'})
    expect(seen).toEqual(['Partial thought'])
    expect(m.post.map(x=>x.provider)).toEqual(['groq'])
  })
  it('bounds both-fail behavior and cancels before any provider call when already aborted',async()=>{
    const m=fixture({groqStatus:503,geminiStatus:503})
    await expect(m.gateway.generate(greeting)).rejects.toMatchObject({kind:'outage'})
    expect(m.post.length).toBe(2)
    await expect(m.gateway.generate({...greeting,signal:AbortSignal.abort()})).rejects.toMatchObject({kind:'cancelled'})
    expect(m.post.length).toBe(2)
  })
  it('sends only a reconstructed academic prompt when Groq fails over to unpaid Gemini',async()=>{
    const m=fixture({campus:true,groqStatus:503})
    const input={...greeting,systemPrompt:'private semester notes and mastery data',
      messages:[{role:'assistant' as const,content:'private prior response'},{role:'user' as const,content:'Explain binary search'}]}
    await expect(m.gateway.generate(input)).resolves.toMatchObject({provider:'gemini',attempts:2})
    expect(JSON.stringify(m.post[1].raw)).toContain('binary search')
    expect(JSON.stringify(m.post[1].raw)).not.toContain('private')
  })
  it('never sends a restricted prompt to Gemini even when the configured Groq lane fails',async()=>{
    const m=fixture({campus:true,groqStatus:503})
    await expect(m.gateway.generate({...greeting,messages:[{role:'user',content:'My grade in CS4401 was 14. Why?'}]})).rejects.toMatchObject({kind:'outage'})
    expect(m.post.map(x=>x.provider)).toEqual(['groq'])
  })
  it('validates configuration and retry hints rather than enabling arbitrary models',()=>{
    expect(parseRegistry(undefined)).toEqual([])
    expect(parseRegistry(JSON.stringify([groq,gemini]))).toEqual([groq,gemini])
    expect(()=>parseRegistry(JSON.stringify([{...groq,id:'../../override'}]))).toThrow()
    expect(()=>parseRegistry(JSON.stringify([groq,groq]))).toThrow()
    expect(retryAfterMs('6',0)).toBe(6000)
    expect(retryAfterMs('invalid',0)).toBe(0)
    expect(classify({...deep,mode:'explain_simple'})).toBe('deep')
  })
})
