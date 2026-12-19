export type Engine = 'groq' | 'gemini'
export type Tier = 'instant' | 'standard' | 'deep'
export type FailureKind = 'configuration' | 'authentication' | 'model' | 'capability' | 'quota' | 'outage' | 'network' | 'timeout' | 'invalid_output' | 'cancelled'
export type Turn = { role: 'user' | 'assistant'; content: string }
export type InlineImage = { mimeType: 'image/jpeg' | 'image/png' | 'image/webp'; base64: string }
export type Prompt = {
  systemPrompt: string; messages: Turn[]; mode?: string; maxTokens?: number;
  signal?: AbortSignal; image?: InlineImage; json?: boolean; validate?: (text: string) => boolean;
}
export type Model = {
  provider: Engine; id: string; tier: Tier; supportsImage: boolean; supportsJson: boolean;
  contextTokens: number; maxOutputTokens: number; rpm: number; rpd: number; tpm: number;
}
export type ProviderKeys = Partial<Record<Engine, string>>
export type Result = { content: string; provider: Engine; model: string; attempts: number; tier: Tier; tokens: number | null }
export class GatewayFailure extends Error {
  readonly kind: FailureKind
  readonly retryAfterMs: number
  constructor(kind: FailureKind, retryAfterMs = 0) {
    super(kind)
    this.name = 'GatewayFailure'
    this.kind = kind
    this.retryAfterMs = retryAfterMs
  }
}

const DEEP_MODES = new Set(['explain_deep','debug_code','check_answer','exam_answer','review_weak_topics'])
const ranks: Record<Tier, number> = { instant: 0, standard: 1, deep: 2 }
const hosts = { groq: 'https://api.groq.com/openai/v1', gemini: 'https://generativelanguage.googleapis.com/v1beta' }
const MIN_OUTPUT = 80

export function classify(input: Prompt): Tier {
  const text = input.messages.slice().reverse().find(m => m.role === 'user')?.content.trim() ?? ''
  if (input.image || DEEP_MODES.has(input.mode ?? '')) return 'deep'
  if (/^\s*(hi|hello|hey|namaste|good (morning|evening)|thanks|thank you)(\s+(leo|there|man))?[!. ]*$/i.test(text)) return 'instant'
  if (/^(what (is|are)|define|meaning of)\b/i.test(text) &&
      !/\b(prove|derive|compare|debug|calculate|solve|step by step)\b/i.test(text)) return 'instant'
  if (/\b(prove|derive|integrate|differentiate|debug|calculate|solve|trace|complexity|stack trace|misconception|didn.t understand|still confused)\b/i.test(text) ||
       /\d\s*(?:[=×÷*^]|\s[+\-/]\s)\s*\d/.test(text) || /```/.test(text) || text.includes('∫')) return 'deep'
  return 'standard'
}

export function parseRegistry(value: string | undefined): Model[] {
  if (!value?.trim()) return []
  const decoded: unknown = JSON.parse(value)
  if (!Array.isArray(decoded) || decoded.length < 1 || decoded.length > 12) throw new GatewayFailure('configuration')
  const models: Model[] = []
  const seen = new Set<string>()
  for (const item of decoded) {
    if (!item || typeof item !== 'object') throw new GatewayFailure('configuration')
    const m = item as Model
    if ((m.provider !== 'gemini' && m.provider !== 'groq') ||
      typeof m.id !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9_.-]*(?:\/[a-zA-Z0-9][a-zA-Z0-9_.-]*)?$/.test(m.id) ||
      !(m.tier === 'instant' || m.tier === 'standard' || m.tier === 'deep') ||
      typeof m.supportsImage !== 'boolean' || typeof m.supportsJson !== 'boolean' ||
      !Number.isSafeInteger(m.contextTokens) || m.contextTokens < 2048 || m.contextTokens > 2_000_000 ||
      !Number.isSafeInteger(m.maxOutputTokens) || m.maxOutputTokens < MIN_OUTPUT || m.maxOutputTokens > 32_768 ||
      m.maxOutputTokens >= m.contextTokens ||
      !Number.isSafeInteger(m.rpm) || m.rpm < 1 ||
      !Number.isSafeInteger(m.rpd) || m.rpd < 1 ||
      !Number.isSafeInteger(m.tpm) || m.tpm < m.maxOutputTokens) throw new GatewayFailure('configuration')
    const key = m.provider + ':' + m.id
    if (seen.has(key)) throw new GatewayFailure('configuration')
    seen.add(key)
    models.push(m)
  }
  return models
}

export function retryAfterMs(header: string | null, now: number): number {
  if (!header) return 0
  const seconds = Number(header)
  const value = Number.isFinite(seconds) ? seconds * 1000 : Date.parse(header) - now
  return Number.isFinite(value) ? Math.max(0, Math.min(value, 24 * 60 * 60 * 1000)) : 0
}

function classifyStatus(status: number, retry: number, raw: unknown): GatewayFailure {
  const err = (raw && typeof raw === 'object' ? (raw as { error?: { code?: string; status?: string } }).error : null)
  if (status === 401 || status === 403 || err?.code === 'API_KEY_INVALID') return new GatewayFailure('authentication')
  if (status === 404 || err?.code === 'model_decommissioned' || err?.code === 'model_not_found') return new GatewayFailure('model')
  if (status === 429) return new GatewayFailure('quota', retry || 60_000)
  if (status === 408 || status === 504) return new GatewayFailure('timeout')
  if (status >= 500 || status === 409) return new GatewayFailure('outage', retry)
  return new GatewayFailure('capability')
}

const encoder = new TextEncoder()
function estimate(text: string): number {
  // Conservative byte-based estimate, not a provider-reported usage value.
  return encoder.encode(text).byteLength
}
function budgetPrompt(input: Prompt, model: Model): { messages: Turn[]; output: number; reserved: number } | null {
  const imageReserve = input.image ? 4_096 : 0
  const output = Math.min(model.maxOutputTokens, input.maxTokens ?? (classify(input) === 'instant' ? 500 : 1800))
  const capacity = Math.min(model.contextTokens, model.tpm)
  const fixed = estimate(input.systemPrompt) + imageReserve + output + 48
  let used = fixed
  const selected: Turn[] = []
  for (const t of input.messages.slice(-14).reverse()) {
    if (!t.content.trim()) continue
    const cost = estimate(t.content) + 12
    if (used + cost > capacity) {
      if (!selected.length) return null
      break
    }
    selected.unshift(t)
    used += cost
  }
  while (selected[0]?.role === 'assistant') selected.shift()
  if (selected.at(-1)?.role !== 'user') return null
  return {messages:selected, output, reserved:used}
}

type QuotaDecision = {allowed:boolean; retryAfterMs?:number}
export type GatewayDeps = {
  prepare?: (provider:Engine,input:Prompt) => Prompt|null;
  config: Model[]; keys: ProviderKeys; fetcher?: typeof fetch; now?: () => number;
  reserve: (model: Model, estimatedTokens: number) => Promise<QuotaDecision>;
  deadlineMs?: number; attemptMs?: number;
}
type Health = { blockedUntil: number; failures: number }
type CacheEntry = { expires: number; models: Set<string> }
type GroqPayload = { choices?: Array<{ message?: { content?: string }; finish_reason?: string }>; usage?: {total_tokens?:number} }
type GeminiPayload = { candidates?: Array<{ content?: { parts?: Array<{ text?: string; thought?: boolean }> }; finishReason?: string }>; usageMetadata?: {totalTokenCount?:number} }

export function createGateway(deps: GatewayDeps) {
  const health = new Map<string, Health>()
  const catalog = new Map<Engine, CacheEntry>()
  const inFlightCatalog = new Map<Engine, Promise<Set<string> | null>>()
  const request = deps.fetcher ?? fetch
  const now = deps.now ?? Date.now
  const deadlineMs = deps.deadlineMs ?? 34_000
  const attemptMs = deps.attemptMs ?? 14_000

  async function call(url: URL, init: RequestInit, abort: AbortSignal) {
    const response = await request(url, { ...init, signal: abort, cache: 'no-store', redirect: 'error' })
    const raw: unknown = await response.json().catch(() => null)
    if (!response.ok) throw classifyStatus(response.status, retryAfterMs(response.headers.get('retry-after'), now()), raw)
    return raw
  }

  function headers(provider: Engine, key: string): Record<string,string> {
    return provider === 'groq'
      ? { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key }
      : { 'Content-Type': 'application/json', 'x-goog-api-key': key }
  }

  async function discover(provider: Engine, key: string): Promise<Set<string> | null> {
    const entry = catalog.get(provider)
    if (entry && entry.expires > now()) return entry.models
    const pending = inFlightCatalog.get(provider)
    if (pending) return pending
    const next = (async () => {
      const url = new URL(hosts[provider] + '/models')
      const signal = AbortSignal.timeout(2_500)
      const names = new Set<string>()
      for (let i = 0; i < 4; i += 1) {
        const raw = await call(url, { method:'GET', headers:headers(provider,key) }, signal)
        const data = raw as { data?: Array<{ id?: string }>; models?: Array<{ name?:string; supportedGenerationMethods?:string[] }>; nextPageToken?:string } | null
        if (provider === 'groq') {
          if (!Array.isArray(data?.data)) return null
          for (const m of data.data) if (m?.id) names.add(m.id)
        } else {
          if (!Array.isArray(data?.models)) return null
          for (const m of data.models) if (m?.name && m.supportedGenerationMethods?.includes('generateContent')) names.add(m.name.replace(/^models\//,''))
        }
        if (!data?.nextPageToken) break
        // Do not treat a truncated listing as definitive model unavailability.
        if (i === 3) return null
        url.searchParams.set('pageToken', data.nextPageToken)
      }
      catalog.set(provider,{models:names,expires:now()+5*60_000})
      return names
    })().catch(() => null).finally(() => inFlightCatalog.delete(provider))
    inFlightCatalog.set(provider,next)
    return next
  }

  function checkBlock(key: string) { return (health.get(key)?.blockedUntil ?? 0) > now() }

  function recordFailure(model: Model, error: GatewayFailure) {
    if (error.kind === 'cancelled' || error.kind === 'invalid_output') return
    const modelKey = model.provider + ':' + model.id
    const key = error.kind === 'authentication' ? model.provider : modelKey
    const failures = (health.get(key)?.failures ?? 0) + 1
    let cooldown = 0
    if (error.kind === 'authentication' || error.kind === 'model') cooldown = 5 * 60_000
    else if (error.kind === 'quota') cooldown = error.retryAfterMs
    else if (error.kind === 'capability') cooldown = 0
    else if (failures >= 2) cooldown = Math.max(error.retryAfterMs, 30_000)
    health.set(key,{failures,blockedUntil:now()+cooldown})
  }

  async function inferStream(model: Model, key: string, input: Prompt, budget: NonNullable<ReturnType<typeof budgetPrompt>>, signal: AbortSignal, onDelta: (text: string) => void) {
    if (input.json) throw new GatewayFailure('capability')
    const { messages, output } = budget
    const url = model.provider==='groq'
      ? new URL(hosts.groq+'/chat/completions')
      : new URL(hosts.gemini+'/models/'+encodeURIComponent(model.id)+':streamGenerateContent?alt=sse')
    const body = model.provider==='groq'
      ? { model:model.id, stream:true, stream_options:{include_usage:true}, max_completion_tokens:output, temperature:.32,
        messages:[{role:'system',content:input.systemPrompt}, ...messages.map((m,i)=>i===messages.length-1&&input.image
          ? {role:'user',content:[{type:'text',text:m.content},{type:'image_url',image_url:{url:'data:'+input.image.mimeType+';base64,'+input.image.base64}}]} : m)] }
      : { system_instruction:{parts:[{text:input.systemPrompt}]},
        contents:messages.map((m,i)=>({role:m.role==='assistant'?'model':'user',parts:[{text:m.content},
          ...(i===messages.length-1&&input.image?[{inline_data:{mime_type:input.image.mimeType,data:input.image.base64}}]:[])]})),
        generationConfig:{maxOutputTokens:output,temperature:.32} }
    const response = await request(url,{method:'POST',headers:headers(model.provider,key),body:JSON.stringify(body),
      signal,cache:'no-store',redirect:'error'})
    if (!response.ok) throw classifyStatus(response.status,retryAfterMs(response.headers.get('retry-after'),now()),await response.json().catch(()=>null))
    if (!response.body || !response.headers.get('content-type')?.toLowerCase().includes('text/event-stream')) throw new GatewayFailure('invalid_output')
    let content = ''
    let tokens: number | undefined
    let finished = false
    for await (const data of readSse(response.body,signal)) {
      if (data==='[DONE]') { finished=true; break }
      let value: unknown
      try { value=JSON.parse(data) } catch { throw new GatewayFailure('invalid_output') }
      if (!value || typeof value!=='object' || 'error' in value) throw new GatewayFailure('outage')
      let delta = ''
      if (model.provider==='groq') {
        const event=value as {choices?:Array<{delta?:{content?:string};finish_reason?:string}>;usage?:{total_tokens?:number}}
        delta=event.choices?.[0]?.delta?.content ?? ''
        if (event.choices?.[0]?.finish_reason==='content_filter') throw new GatewayFailure('invalid_output')
        if (event.usage?.total_tokens!==undefined) tokens=event.usage.total_tokens
      } else {
        const event=value as GeminiPayload
        const candidate=event.candidates?.[0]
        delta=candidate?.content?.parts?.filter(p=>!p.thought).map(p=>p.text ?? '').join('') ?? ''
        if (candidate?.finishReason && candidate.finishReason!=='STOP') throw new GatewayFailure('invalid_output')
        if (candidate?.finishReason==='STOP') finished=true
        if (event.usageMetadata?.totalTokenCount!==undefined) tokens=event.usageMetadata.totalTokenCount
      }
      if (delta) {
        if (content.length+delta.length>60_000) throw new GatewayFailure('invalid_output')
        content+=delta
        if (content.trim()) onDelta(delta)
      }
    }
    if (!finished || !content.trim()) throw new GatewayFailure('invalid_output')
    return {text:content,tokens}
  }

  async function infer(model: Model, key: string, input: Prompt, budget: NonNullable<ReturnType<typeof budgetPrompt>>, signal: AbortSignal) {
    const rankedTier = classify(input)
    const { messages, output } = budget
    if (model.provider === 'groq') {
      const value = await call(new URL(hosts.groq + '/chat/completions'), {
        method:'POST', headers:headers('groq',key), body:JSON.stringify({
          model:model.id, max_completion_tokens:output, temperature:input.json ? .15 : .32,
          messages:[{role:'system',content:input.systemPrompt},
            ...messages.map((m,i)=>i===messages.length-1&&input.image ? {
              role:'user',content:[{type:'text',text:m.content},{type:'image_url',image_url:{url:'data:'+input.image.mimeType+';base64,'+input.image.base64}}]
            } : m)],
          ...(input.json ? { response_format:{type:'json_object'} } : {}),
        }),
      },signal) as GroqPayload | null
      if (value?.choices?.[0]?.finish_reason === 'length' && input.json) throw new GatewayFailure('invalid_output')
      return { text: value?.choices?.[0]?.message?.content, tokens: value?.usage?.total_tokens }
    }
    const value = await call(new URL(hosts.gemini + '/models/' + encodeURIComponent(model.id) + ':generateContent'), {
      method:'POST', headers:headers('gemini',key), body:JSON.stringify({
        system_instruction:{parts:[{text:input.systemPrompt}]},
        contents:messages.map((m,i)=>({role:m.role === 'assistant' ? 'model' : 'user',
          parts:[{text:m.content}, ...(i===messages.length-1&&input.image ? [{inline_data:{mime_type:input.image.mimeType,data:input.image.base64}}] : [])]})),
        generationConfig:{maxOutputTokens:output, temperature:input.json ? .15 : .32,
          ...(input.json ? {responseMimeType:'application/json'} : {}),
          // Thinking controls differ by model; never send an unverified setting.
        },
      }),
    },signal) as GeminiPayload | null
    if (value?.candidates?.[0]?.finishReason === 'MAX_TOKENS' && (input.json || rankedTier === 'deep')) throw new GatewayFailure('invalid_output')
    return {text:value?.candidates?.[0]?.content?.parts?.filter(p=>!p.thought).map(p=>p.text ?? '').join(''), tokens:value?.usageMetadata?.totalTokenCount }
  }

  return {
    async generate(input: Prompt, onDelta?: (text: string) => void): Promise<Result> {
      if (input.signal?.aborted) throw new GatewayFailure('cancelled')
      if (input.image && (input.image.base64.length > 2_800_000 || !/^image\/(jpeg|png|webp)$/.test(input.image.mimeType))) throw new GatewayFailure('capability')
      const tier = classify(input)
      const genericBudget = tier === 'instant' && !input.json ? Math.min(input.maxTokens ?? 550, 550) : input.maxTokens
      input = {...input,maxTokens:genericBudget}
      const preferred:Engine = tier === 'deep' ? 'gemini' : 'groq'
      const prepared=new Map<Engine,Prompt|null>()
      for (const provider of ['groq','gemini'] as const) if (deps.keys[provider]) {
        prepared.set(provider,deps.prepare?deps.prepare(provider,input):input)
      }
      const all = deps.config.filter(m=>Boolean(prepared.get(m.provider)) && ranks[m.tier]>=ranks[tier] &&
        (!input.image||m.supportsImage) && (!input.json||m.supportsJson))
      const score = (m:Model) => ((m.provider===preferred)?0:10) + (ranks[m.tier]-ranks[tier])
      all.sort((a,b)=>score(a)-score(b))
      const end = now()+deadlineMs
      const requestDeadline = AbortSignal.timeout(deadlineMs)
      const shared = input.signal ? AbortSignal.any([input.signal,requestDeadline]) : requestDeadline
      const tried = new Set<string>()
      let last = new GatewayFailure(all.length?'model':'capability')
      let attempts = 0
      let visibleOutput = false
      let lastProvider: Engine | null = null
      while (attempts<3 && !shared.aborted) {
        const eligible = all.filter(m=>!tried.has(m.provider+':'+m.id) && !checkBlock(m.provider) && !checkBlock(m.provider+':'+m.id))
        const model: Model | undefined = lastProvider ? (eligible.find(m=>m.provider!==lastProvider) ?? eligible[0]) : eligible[0]
        if (!model) break
        const id = model.provider+':'+model.id
        tried.add(id)
        const providerInput = prepared.get(model.provider)!
        const budget = budgetPrompt(providerInput,model)
        if (!budget) { last = new GatewayFailure('capability'); continue }
        const key = deps.keys[model.provider]!
        try {
          if (shared.aborted) break
          const visible = await abortable(discover(model.provider,key),shared)
          if (visible && !visible.has(model.id)) {
            last = new GatewayFailure('model')
            recordFailure(model,last)
            continue
          }
          if (now()>=end || shared.aborted) break
          const quota = await abortable(deps.reserve(model,budget.reserved),shared)
          if (!quota.allowed) {
            last = new GatewayFailure('quota',quota.retryAfterMs ?? 60_000)
            recordFailure(model,last)
            continue
          }
          if (now()>=end || shared.aborted) break
          const timeout = AbortSignal.timeout(Math.max(1,Math.min(attemptMs,end-now())))
          const signal = AbortSignal.any([shared,timeout])
          lastProvider = model.provider
          attempts+=1
          const run = onDelta ? inferStream(model,key,providerInput,budget,signal,delta=>{
            if (signal.aborted) return
            visibleOutput = true
            onDelta(delta)
          }) : infer(model,key,providerInput,budget,signal)
          const {text,tokens} = await abortable(run,signal)
          const output = text?.trim()
          if (!output || (input.json && !validJsonObject(output)) || (input.validate && !input.validate(output))) throw new GatewayFailure('invalid_output')
          health.delete(id)
          return {content:output, provider:model.provider,model:model.id,tier,attempts,tokens:typeof tokens==='number'&&Number.isSafeInteger(tokens)&&tokens>=0?tokens:null}
        } catch (error) {
          if (input.signal?.aborted) throw new GatewayFailure('cancelled')
          if (requestDeadline.aborted) throw new GatewayFailure('timeout')
          last = error instanceof GatewayFailure ? error : new GatewayFailure(error instanceof Error && error.name==='TimeoutError'?'timeout':'network')
          recordFailure(model,last)
          if (visibleOutput) throw last
        }
      }
      if (input.signal?.aborted) throw new GatewayFailure('cancelled')
      if (requestDeadline.aborted) throw new GatewayFailure('timeout')
      throw last
    },
  }
}

async function* readSse(stream: ReadableStream<Uint8Array>, signal: AbortSignal): AsyncGenerator<string> {
  const reader=stream.getReader()
  const decoder=new TextDecoder()
  let buffer=''
  let event:string[]=[]
  try {
    while (true) {
      const {value,done}=await abortable(reader.read(),signal)
      buffer+=done?decoder.decode():decoder.decode(value,{stream:true})
      if (buffer.length>131_072) throw new GatewayFailure('invalid_output')
      const lines=buffer.split('\n')
      buffer=lines.pop() ?? ''
      if (done && buffer) { lines.push(buffer); buffer='' }
      for (const raw of lines) {
        const line=raw.replace(/\r$/,'')
        if (line.startsWith('data:')) {
          const data=line.slice(5)
          event.push(data.startsWith(' ')?data.slice(1):data)
          if (event.length>64) throw new GatewayFailure('invalid_output')
        } else if (!line && event.length) {
          yield event.join('\n')
          event=[]
        }
      }
      if (done) {
        if (event.length) yield event.join('\n')
        return
      }
    }
  } finally {
    // The request is already bounded by the shared abort signal. Cancel without hanging on a provider.
    void reader.cancel().catch(()=>{})
    reader.releaseLock()
  }
}

function abortable<T>(pending: Promise<T>, signal: AbortSignal): Promise<T> {
  return new Promise((resolve,reject)=>{
    const stop = () => reject(signal.reason)
    if (signal.aborted) stop()
    else signal.addEventListener('abort',stop,{once:true})
    pending.then(resolve,reject).finally(()=>signal.removeEventListener('abort',stop))
  })
}

function validJsonObject(value:string):boolean {
  try {
    const p:unknown = JSON.parse(value)
    return typeof p==='object' && p!==null && !Array.isArray(p)
  } catch { return false }
}
